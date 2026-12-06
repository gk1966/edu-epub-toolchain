// Real headless browser file:// test for both eBook Reader and EPUB Creator.
// Opens index.html and install.html directly from file:// without an HTTP server,
// without --allow-file-access-from-files, and without extra npm dependencies.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import JSZip from 'jszip';
import { runFirefoxFileTest, parseRootArg } from './test-file-firefox.mjs';

const nodeMajor = Number(process.versions.node.split('.')[0]);
if (!Number.isFinite(nodeMajor) || nodeMajor < 22 || typeof globalThis.WebSocket !== 'function' || typeof globalThis.fetch !== 'function') {
  console.error(`Node.js 22 or newer is required to run file:// browser tests (current: ${process.version}).`);
  process.exit(1);
}

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.resolve(SCRIPT_DIR, '../tests/fixtures');
const execFileAsync = promisify(execFile);
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const WATCHDOG_MS = Math.max(30000, Number(process.env.FILE_TEST_TIMEOUT_MS) || 240000);
const WAIT_TIMEOUT_MS = 30000;

const argv = process.argv.slice(2);
const appRoot = parseRootArg(argv, process.env);
const readerOnly = argv.includes('--reader-only');
const creatorOnly = argv.includes('--creator-only');
const firefoxOnly = argv.includes('--firefox');
const chromiumOnly = argv.includes('--chromium-only');
const requireBrowser = process.env.REQUIRE_BROWSER === '1' || argv.includes('--require-browser');

const readerDir = path.resolve(appRoot, 'ebook-reader');
const creatorDir = path.resolve(appRoot, 'epub-creator');
const readerFile = name => path.resolve(readerDir, name);
const creatorFile = name => path.resolve(creatorDir, name);
const fixturePath = name => path.resolve(FIXTURES_DIR, name);

// Verify target application root exists up front (important when testing extracted ZIPs via --root).
if (!creatorOnly) await fs.access(readerFile('index.html'));
if (!readerOnly) await fs.access(creatorFile('index.html'));

if (firefoxOnly) {
  try {
    const firefox = await runFirefoxFileTest({
      appRoot,
      fixturesDir: FIXTURES_DIR,
      readerOnly,
      creatorOnly,
      requireFirefox: requireBrowser || process.env.REQUIRE_FIREFOX === '1'
    });
    console.log(JSON.stringify({ skipped: Boolean(firefox.skipped), root: appRoot, firefox }, null, 2));
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

async function findBrowser() {
  if (process.env.CHROME_PATH) {
    try {
      await fs.access(process.env.CHROME_PATH);
      return process.env.CHROME_PATH;
    } catch {
      throw new Error(`CHROME_PATH points to a missing or inaccessible executable: ${process.env.CHROME_PATH}`);
    }
  }
  const localAppData = process.env.LOCALAPPDATA || '';
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    localAppData ? path.join(localAppData, 'Google/Chrome/Application/chrome.exe') : '',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/microsoft-edge',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {}
  }
  return null;
}

let executable;
try {
  executable = await findBrowser();
} catch (error) {
  console.error(error.message || error);
  process.exit(1);
}

if (!executable) {
  const chromiumSkipped = {
    browser: 'Chromium',
    skipped: true,
    reason: 'No headless Chrome or Edge executable found (set CHROME_PATH to run).'
  };
  if (requireBrowser) {
    console.error('REQUIRE_BROWSER is set: ' + chromiumSkipped.reason);
    process.exit(1);
  }
  let firefox = { browser: 'Firefox', skipped: true, status: 'not tested', reason: 'Skipped (--chromium-only)' };
  if (!chromiumOnly) {
    try {
      firefox = await runFirefoxFileTest({ appRoot, fixturesDir: FIXTURES_DIR, readerOnly, creatorOnly });
    } catch (error) {
      console.error(error);
      process.exit(1);
    }
  }
  const allSkipped = Boolean(chromiumSkipped.skipped && firefox.skipped);
  console.log(JSON.stringify({
    skipped: allSkipped,
    reason: allSkipped ? 'No headless Chrome, Edge or Firefox executable found.' : undefined,
    root: appRoot,
    chromium: chromiumSkipped,
    firefox
  }, null, 2));
  process.exit(0);
}

const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'edu-file-mode-test-'));
const profileDir = path.join(tempRoot, 'profile');
const downloadDir = path.join(tempRoot, 'downloads');
await fs.mkdir(profileDir, { recursive: true });
await fs.mkdir(downloadDir, { recursive: true });

// Intentionally do NOT pass --allow-file-access-from-files or --disable-web-security,
// so the test mirrors a user double-clicking index.html in Chrome or Edge.
const browserArgs = [
  '--headless=new',
  '--lang=en-US',
  '--remote-debugging-port=0',
  '--user-data-dir=' + profileDir,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-crash-reporter',
  '--disable-breakpad',
  '--enable-unsafe-swiftshader',
  '--use-angle=swiftshader',
  '--in-process-gpu',
  '--no-sandbox',
  'about:blank'
];

const browser = spawn(executable, browserArgs, {
  detached: true,
  windowsHide: true,
  stdio: 'ignore'
});

let spawnError = null;
browser.on('error', err => { spawnError = err; });

let ws = null;
let browserWsUrl = null;
let cleaned = false;
const browserExited = new Promise(resolve => {
  browser.once('exit', () => resolve(true));
  browser.once('close', () => resolve(true));
  browser.once('error', () => resolve(true));
});

async function killBrowser() {
  if (cleaned) return;
  cleaned = true;
  try { ws?.close(); } catch {}
  ws = null;
  if (browser.exitCode === null && !spawnError && browserWsUrl) {
    await Promise.race([
      new Promise(resolve => {
        let bws;
        try {
          bws = new WebSocket(browserWsUrl);
          bws.onopen = () => {
            bws.send(JSON.stringify({ id: 1, method: 'Browser.close', params: {} }));
          };
          bws.onmessage = () => { try { bws.close(); } catch {} };
          bws.onclose = () => resolve();
          bws.onerror = () => resolve();
        } catch {
          resolve();
        }
      }),
      delay(4000)
    ]);
    await Promise.race([browserExited, delay(5000)]);
  }
  if (browser.pid && browser.exitCode === null && !spawnError) {
    if (process.platform === 'win32') {
      await execFileAsync('taskkill', ['/PID', String(browser.pid), '/T', '/F'], {
        windowsHide: true,
        timeout: 5000
      }).catch(() => {
        try { browser.kill('SIGKILL'); } catch {}
      });
    } else {
      try { browser.kill('SIGKILL'); } catch {}
    }
    await Promise.race([browserExited, delay(2000)]);
  }
  try { browser.unref(); } catch {}
}

async function cleanupTemp() {
  const resolved = path.resolve(tempRoot);
  const tmpBase = path.resolve(os.tmpdir());
  if (!resolved.startsWith(tmpBase + path.sep)) return;
  for (let i = 0; i < 25; i++) {
    try {
      await fs.rm(resolved, { recursive: true, force: true });
      return;
    } catch {
      await delay(100);
    }
  }
}

const watchdog = setTimeout(() => {
  console.error(`file:// browser test timed out after ${WATCHDOG_MS}ms`);
  killBrowser().then(cleanupTemp).finally(() => process.exit(1));
}, WATCHDOG_MS);
watchdog.unref?.();

const handleSignal = () => {
  clearTimeout(watchdog);
  killBrowser().then(cleanupTemp).finally(() => process.exit(1));
};
process.once('SIGINT', handleSignal);
process.once('SIGTERM', handleSignal);

// Resilient UI helpers backed by the app's own embedded i18n catalogs.
const CLICK_EMBEDDED_BUTTON_FN = `(containerSelector, catalogKey, stringKey) => {
  const root = document.querySelector(containerSelector);
  if (!root) throw new Error('Container not found: ' + containerSelector);
  const lang = document.documentElement.lang || 'en';
  const embedded = globalThis.__EDU_EMBEDDED__?.i18n?.[catalogKey];
  const expected = embedded?.[lang]?.[stringKey] || embedded?.en?.[stringKey] || '';
  const buttons = [...root.querySelectorAll('button')];
  const match = buttons.find(b => expected && b.textContent.trim() === expected.trim());
  if (!match) throw new Error('Button not found for ' + catalogKey + '.' + stringKey + ' (expected ' + JSON.stringify(expected) + ') inside ' + containerSelector);
  match.click();
  return match.textContent.trim();
}`;

const CHECKBOX_BY_LABEL_FN = `(containerSelector, catalogKey, stringKey) => {
  const root = document.querySelector(containerSelector);
  if (!root) throw new Error('Container not found: ' + containerSelector);
  const lang = document.documentElement.lang || 'en';
  const embedded = globalThis.__EDU_EMBEDDED__?.i18n?.[catalogKey];
  const expected = embedded?.[lang]?.[stringKey] || embedded?.en?.[stringKey] || '';
  const label = [...root.querySelectorAll('label')].find(l => expected && l.textContent.includes(expected));
  const input = label?.querySelector('input[type="checkbox"]');
  if (!input) throw new Error('Checkbox not found for ' + catalogKey + '.' + stringKey + ' inside ' + containerSelector);
  return input;
}`;

const checks = [];
const runtimeErrors = [];
const consoleErrors = [];
const cspOrLogErrors = [];
// Known, harmless messages from the demo book's OWN interactive pages (not from the Reader): the book draws
// SVG labels over its 3D canvas and, before the canvas has a size, some label coordinates are NaN. The same
// messages appear with the original Reader v1.1.2. They are reported (not hidden) but do not fail the run.
// CSP violations are never treated this way.
const bookContentWarnings = [];
const BOOK_SVG_NAN = /^Error: <(?:text|line|rect|circle|path|polyline|polygon|g)> attribute [a-z0-9-]+: Expected (?:length|number), "NaN"\.$/;
const fileFetchRequests = [];
const jsFileFetchViolations = [];
const externalRequests = [];
const unexpectedDialogs = [];
let allowBeforeUnload = false;
let chromiumResult = null;

try {
  let port = 0;
  for (let i = 0; i < 150; i++) {
    if (spawnError) throw spawnError;
    if (browser.exitCode !== null) throw new Error(`Browser exited before CDP became ready (code ${browser.exitCode})`);
    try {
      const content = await fs.readFile(path.join(profileDir, 'DevToolsActivePort'), 'utf8');
      port = Number(content.split(/\r?\n/)[0]);
      if (port > 0) break;
    } catch {
      await delay(100);
    }
  }
  assert.ok(port > 0, 'Browser CDP failed to start');

  const versionInfo = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  browserWsUrl = versionInfo.webSocketDebuggerUrl || null;
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const pageTarget = targets.find(t => t.type === 'page');
  assert.ok(pageTarget?.webSocketDebuggerUrl, 'No page target exposed by CDP');

  ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  let seq = 0;
  const pending = new Map();
  const contexts = new Map();
  const attachedTargets = new Map(); // sessionId -> targetInfo
  const eventListeners = new Set();
  const downloads = new Map();

  const call = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timeout: ${method}`));
    }, 20000);
    pending.set(id, {
      resolve: value => { clearTimeout(timer); resolve(value); },
      reject: error => { clearTimeout(timer); reject(error); }
    });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

  ws.onclose = event => {
    for (const p of pending.values()) p.reject(new Error(`CDP closed (${event.code} ${event.reason})`));
    pending.clear();
  };

  ws.onmessage = event => {
    const msg = JSON.parse(event.data);
    if (msg.id) {
      const p = pending.get(msg.id);
      if (p) {
        pending.delete(msg.id);
        if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
        else p.resolve(msg.result);
      }
      return;
    }
    for (const listener of eventListeners) listener(msg);

    const sessionKey = msg.sessionId || 'page';
    const targetUrl = msg.sessionId ? (attachedTargets.get(msg.sessionId)?.url || null) : null;

    if (msg.method === 'Target.attachedToTarget') {
      const { sessionId, targetInfo } = msg.params;
      attachedTargets.set(sessionId, targetInfo);
      // Monitor both Runtime exceptions/console errors and Log/CSP diagnostics inside every attached child frame.
      call('Runtime.enable', {}, sessionId).catch(() => {});
      call('Log.enable', {}, sessionId).catch(() => {});
    } else if (msg.method === 'Target.detachedFromTarget') {
      attachedTargets.delete(msg.params.sessionId);
    } else if (msg.method === 'Runtime.executionContextCreated') {
      if (!msg.sessionId) contexts.set(msg.params.context.id, msg.params.context);
    } else if (msg.method === 'Runtime.executionContextDestroyed') {
      if (!msg.sessionId) contexts.delete(msg.params.executionContextId);
    } else if (msg.method === 'Runtime.executionContextsCleared') {
      if (!msg.sessionId) contexts.clear();
    } else if (msg.method === 'Runtime.exceptionThrown') {
      runtimeErrors.push({
        sessionId: sessionKey,
        targetUrl,
        message: msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text
      });
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push({
        sessionId: sessionKey,
        targetUrl,
        message: msg.params.args.map(a => a.value ?? a.description ?? '').join(' ')
      });
    } else if (msg.method === 'Log.entryAdded') {
      const entry = msg.params.entry;
      const text = entry.text || '';
      // Every CSP violation counts as an error. (An earlier version ignored blocked blob: connections as
      // "intentional"; that hid the fact that the 3D models of the demo book could not load.)
      if (entry.source === 'rendering' && BOOK_SVG_NAN.test(text) && !/Content Security Policy/i.test(text)) {
        if (!bookContentWarnings.some(e => e.text === text)) bookContentWarnings.push({ source: entry.source, text });
      } else if (entry.level === 'error' || /Content Security Policy/i.test(text)) {
        const record = { sessionId: sessionKey, targetUrl, source: entry.source || 'log', text };
        if (!cspOrLogErrors.some(e => e.sessionId === record.sessionId && e.text === record.text)) {
          cspOrLogErrors.push(record);
        }
      }
    } else if (msg.method === 'Network.requestWillBeSent') {
      const url = msg.params.request?.url || '';
      const type = msg.params.type || '';
      if ((type === 'Fetch' || type === 'XHR') && url.startsWith('file:')) {
        fileFetchRequests.push({ sessionId: sessionKey, type, url });
      }
      if (url && !/^(file:|data:|blob:|about:)/.test(url)) {
        externalRequests.push({ sessionId: sessionKey, type, url });
      }
    } else if (msg.method === 'Page.javascriptDialogOpening') {
      const { type, message, url } = msg.params;
      if (type === 'beforeunload' && allowBeforeUnload) {
        call('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
      } else {
        unexpectedDialogs.push({ type, message, url });
        call('Page.handleJavaScriptDialog', { accept: false }).catch(() => {});
      }
    } else if (msg.method === 'Browser.downloadWillBegin') {
      downloads.set(msg.params.guid, {
        guid: msg.params.guid,
        suggestedFilename: msg.params.suggestedFilename,
        state: 'inProgress'
      });
    } else if (msg.method === 'Browser.downloadProgress') {
      const current = downloads.get(msg.params.guid) || { guid: msg.params.guid };
      current.state = msg.params.state;
      downloads.set(msg.params.guid, current);
    }
  };

  const evaluate = async (expression, contextId, sessionId) => {
    const res = await call('Runtime.evaluate', {
      expression,
      contextId,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true
    }, sessionId);
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result.value;
  };

  const until = async (expression, label, timeoutMs = WAIT_TIMEOUT_MS, contextId, sessionId) => {
    const deadline = Date.now() + timeoutMs;
    let lastEvaluationError = '';
    while (Date.now() < deadline) {
      // Right after Page.navigate the new document may not exist yet (documentElement is null);
      // treat such evaluation errors as "not yet" and keep waiting instead of failing at once.
      try {
        if (await evaluate(expression, contextId, sessionId)) return;
      } catch (error) {
        lastEvaluationError = String(error && error.message || error);
      }
      await delay(100);
    }
    throw new Error(
      `Timed out waiting for: ${label}\n` +
      (lastEvaluationError ? `lastEvaluationError: ${lastEvaluationError}\n` : '') +
      `runtimeErrors: ${JSON.stringify(runtimeErrors)}\n` +
      `consoleErrors: ${JSON.stringify(consoleErrors)}\n` +
      `cspOrLogErrors: ${JSON.stringify(cspOrLogErrors)}\n` +
      `unexpectedDialogs: ${JSON.stringify(unexpectedDialogs)}`
    );
  };

  const waitForEvent = (predicate, label, timeoutMs = 15000) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      eventListeners.delete(handler);
      reject(new Error(`Timed out waiting for event: ${label}`));
    }, timeoutMs);
    const handler = msg => {
      if (predicate(msg)) {
        clearTimeout(timer);
        eventListeners.delete(handler);
        resolve(msg.params);
      }
    };
    eventListeners.add(handler);
  });

  const chooseFileViaButton = async (clickExpr, filePath, label) => {
    const chooserPromise = waitForEvent(m => m.method === 'Page.fileChooserOpened', label);
    await evaluate(clickExpr);
    const chooser = await chooserPromise;
    assert.ok(chooser && chooser.backendNodeId, `${label}: Page.fileChooserOpened must provide backendNodeId`);
    await call('DOM.setFileInputFiles', {
      backendNodeId: chooser.backendNodeId,
      files: [path.resolve(filePath)]
    });
    return chooser;
  };

  const clickEmbeddedButton = (containerSelector, catalogKey, stringKey) =>
    evaluate(`(${CLICK_EMBEDDED_BUTTON_FN})(${JSON.stringify(containerSelector)}, ${JSON.stringify(catalogKey)}, ${JSON.stringify(stringKey)})`);

  const collectJsFetchViolations = async pageLabel => {
    const list = await evaluate('Array.isArray(window.__eduFileFetchViolations) ? window.__eduFileFetchViolations : []').catch(() => []);
    for (const item of list) jsFileFetchViolations.push({ page: pageLabel, ...item });
  };

  const frameSession = async () => {
    const { targetInfos } = await call('Target.getTargets');
    const liveTargets = targetInfos.filter(t => t.type === 'iframe' && t.url.includes('/sandbox-file.html'));
    const target = liveTargets[liveTargets.length - 1];
    if (target) {
      // Reuse the auto-attached session so Runtime/Log monitoring of the iframe stays uninterrupted.
      for (const [sessionId, info] of attachedTargets.entries()) {
        if (info.targetId === target.targetId) return { sessionId };
      }
      const { sessionId } = await call('Target.attachToTarget', { targetId: target.targetId, flatten: true });
      attachedTargets.set(sessionId, target);
      await call('Runtime.enable', {}, sessionId);
      await call('Log.enable', {}, sessionId);
      return { sessionId };
    }
    const tree = await call('Page.getFrameTree');
    const childId = tree.frameTree.childFrames?.[0]?.frame.id;
    const context = [...contexts.values()].find(c => c.auxData?.frameId === childId && c.auxData.isDefault);
    assert.ok(context, 'Sandbox iframe runtime context not found');
    return { contextId: context.id };
  };

  await call('Page.enable');
  await call('Runtime.enable');
  await call('Network.enable');
  await call('Log.enable');
  await call('DOM.enable');
  await call('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });

  // Instrument fetch() and XMLHttpRequest before any page script executes, so even
  // browser-blocked file:// fetch attempts are caught deterministically.
  await call('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => {
      window.__eduFileFetchViolations = [];
      const checkUrl = (kind, raw) => {
        try {
          const href = typeof raw === 'string' ? raw : (raw && raw.url ? raw.url : String(raw || ''));
          const resolved = new URL(href, location.href);
          if (resolved.protocol === 'file:') {
            window.__eduFileFetchViolations.push({ kind, url: resolved.href });
          }
        } catch {}
      };
      if (typeof window.fetch === 'function') {
        const origFetch = window.fetch.bind(window);
        window.fetch = function(input, init) {
          checkUrl('fetch', input);
          return origFetch(input, init);
        };
      }
      const origOpen = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        checkUrl('xhr', url);
        return origOpen.call(this, method, url, ...rest);
      };
    })();`
  });

  await call('Page.setInterceptFileChooserDialog', { enabled: true });

  // =========================================================================
  // 1. eBook Reader v1.2.0 via file://
  // =========================================================================
  if (!creatorOnly) {
    const readerUrl = pathToFileURL(readerFile('index.html')).href;
    await call('Page.navigate', { url: readerUrl });
    await until('document.documentElement.dataset.eduReady === "true"', 'Reader eduReady', 15000);
    await until('!!document.querySelector("dialog[open]")', 'Reader beginner guide open on first launch', 15000);
    checks.push('Reader: opens from file:// (eduReady=true) and shows beginner guide on first launch');

    await evaluate(`
      window.__readerMessages = [];
      document.querySelector('#readerFrame').addEventListener('edu-sandbox-message', e => window.__readerMessages.push(e.detail));
    `);

    // End-to-end M1: guide Open file button -> chooser backendNodeId -> demo v1.1.0 opens, guide closes, expected title/text + 4 WebGL viewers.
    await chooseFileViaButton(
      `(${CLICK_EMBEDDED_BUTTON_FN})('dialog[open] > div > div', 'i18n/', 'openFile')`,
      readerFile('demo-sp-hybridization-v1.1.0.epub'),
      'Reader guide Open file chooser'
    );
    await until('window.__readerMessages.some(m => m.type === "ready")', 'Reader demo v1.1.0 ready');
    assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), false, 'Beginner guide must close when a file is chosen');
    assert.equal(await evaluate('localStorage.getItem("edu-ebook-reader:guide:v1")'), 'done', 'Guide seen flag must be stored');
    assert.equal(await evaluate('document.querySelector("#bookTitle").textContent.includes("sp Hybridization in Ethyne")'), true, 'Demo v1.1.0 book title must appear');
    {
      const ctx = await frameSession();
      const bookText = await evaluate('document.body?.innerText?.trim() || ""', ctx.contextId, ctx.sessionId);
      assert.ok(bookText.includes('sp Hybridization in Ethyne'), 'Demo v1.1.0 expected chapter text must be visible in sandbox frame');
      const viewers = ['Ethyne Structure and 3D Model', 'sp Hybrid Orbitals in 3D', 'Pi Bonds and Symmetry Planes', 'Complete Sigma/Pi Explorer'];
      for (const viewer of viewers) {
        await evaluate(`window.__readerMessages = []; [...document.querySelectorAll('#tocList button')].find(b => b.textContent === ${JSON.stringify(viewer)}).click()`);
        await until('window.__readerMessages.some(m => m.type === "ready")', `Demo v1.1.0 viewer: ${viewer}`);
        const vctx = await frameSession();
        await until(`typeof BABYLON === "object" && BABYLON.Engine.Instances.some(e => e.scenes.length > 0)`, `WebGL scene: ${viewer}`, 20000, vctx.contextId, vctx.sessionId);
        // A scene alone is not enough: the molecule model itself must load (it is read from a blob: URL inside the book).
        await evaluate(`document.querySelector('canvas') && document.querySelector('canvas').scrollIntoView({ block: 'center' })`, vctx.contextId, vctx.sessionId);
        await until(`BABYLON.Engine.Instances.some(e => e.scenes.some(s => s.meshes.length > 0))`, `3D model loaded (meshes > 0): ${viewer}`, 30000, vctx.contextId, vctx.sessionId);
        assert.equal(await evaluate(`/Unable to load|LoadFileError/.test(document.body.innerText)`, vctx.contextId, vctx.sessionId), false, `${viewer}: 3D model reported a load error`);
        assert.equal(await evaluate('window.__readerMessages.some(m => m.type === "runtime-error")'), false, `${viewer} reported runtime-error`);
      }
    }
    checks.push('Reader: beginner guide Open file chooser opens demo-sp-hybridization-v1.1.0.epub, closes guide, renders expected text and 4 WebGL 3D viewers with their molecule models actually loaded');

    // End-to-end M1: toolbar #openFileButton -> chooser backendNodeId -> TXT fixture displays expected text.
    await evaluate('window.__readerMessages = []');
    await chooseFileViaButton(
      `document.querySelector('#openFileButton').click()`,
      fixturePath('sample-file-mode.txt'),
      'Reader toolbar #openFileButton chooser'
    );
    await until(`!document.querySelector('#textViewer').hidden && document.querySelector('#textViewer').textContent.includes('Hello file mode TXT fixture.')`, 'Reader TXT fixture via #openFileButton');
    checks.push('Reader: toolbar #openFileButton chooser opens TXT fixture and displays book text');

    const setReaderFile = async filePath => {
      const doc = await call('DOM.getDocument');
      const input = await call('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#epubInput' });
      assert.ok(input.nodeId, 'Reader #epubInput missing');
      await evaluate('window.__readerMessages = []');
      await call('DOM.setFileInputFiles', { nodeId: input.nodeId, files: [path.resolve(filePath)] });
    };

    // Demo EPUB 2: sp-hybridization v3.0 + expected title/text + 5 WebGL viewers.
    await setReaderFile(readerFile('demo-sp-hybridization-v3.0.epub'));
    await until('window.__readerMessages.some(m => m.type === "ready")', 'Reader demo v3.0 ready');
    assert.equal(await evaluate('document.querySelector("#bookTitle").textContent.includes("sp hybridisation in ethyne")'), true, 'Demo v3.0 book title must appear');
    {
      const ctx = await frameSession();
      const bookText = await evaluate('document.body?.innerText?.trim() || ""', ctx.contextId, ctx.sessionId);
      assert.ok(bookText.includes('sp hybridisation in ethyne'), 'Demo v3.0 expected chapter text must be visible in sandbox frame');
      const v3Viewers = await evaluate(`[...document.querySelectorAll('#tocList button')].map(b => b.textContent).filter(t => /^3D:/.test(t))`);
      assert.equal(v3Viewers.length, 5, 'Demo v3.0 must list 5 3D viewers');
      for (const viewer of v3Viewers) {
        await evaluate(`window.__readerMessages = []; [...document.querySelectorAll('#tocList button')].find(b => b.textContent === ${JSON.stringify(viewer)}).click()`);
        await until('window.__readerMessages.some(m => m.type === "ready")', `Demo v3.0 viewer: ${viewer}`);
        const vctx = await frameSession();
        await until(`window.__ready === true && !!document.querySelector('canvas') && document.documentElement.classList.contains('ready3d')`, `v3.0 WebGL scene: ${viewer}`, 20000, vctx.contextId, vctx.sessionId);
        assert.equal(await evaluate('window.__readerMessages.some(m => m.type === "runtime-error")'), false, `${viewer} reported runtime-error`);
      }
    }
    checks.push('Reader: demo-sp-hybridization-v3.0.epub opens, renders expected text and 5 WebGL 3D viewers');

    // Remaining fixtures: MD, DOCX, PDF from tests/fixtures/.
    await setReaderFile(fixturePath('sample-file-mode.md'));
    await until(`!document.querySelector('#textViewer').hidden && document.querySelector('#textViewer').textContent.includes('Hello file mode Markdown fixture.')`, 'Reader MD fixture');
    checks.push('Reader: MD fixture from tests/fixtures opens and displays book text');

    await setReaderFile(fixturePath('sample-file-mode.docx'));
    await until(`!document.querySelector('#textViewer').hidden && document.querySelector('#textViewer').textContent.includes('Hello file mode DOCX fixture.')`, 'Reader DOCX fixture');
    checks.push('Reader: DOCX fixture from tests/fixtures opens and displays book text');

    await setReaderFile(fixturePath('sample-file-mode.pdf'));
    await until(`!document.querySelector('#pdfViewer').hidden && document.querySelector('#pdfText').textContent.includes('Hello file mode PDF fixture.')`, 'Reader PDF fixture text');
    const pdfHasPixels = await evaluate(`(() => {
      const c = document.querySelector('#pdfCanvas');
      if (!c || !c.width || !c.height) return false;
      const data = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) return true;
      return false;
    })()`);
    assert.equal(pdfHasPixels, true, 'PDF canvas must render non-transparent pixels');
    checks.push('Reader: PDF fixture from tests/fixtures renders on canvas and extracts text via main-thread worker');

    // Packaged HTML, ODT, FB2 and CBZ samples with format-specific content checks (no stale-text false positives).
    await setReaderFile(readerFile('sample-page.html'));
    await until('window.__readerMessages.some(m => m.type === "ready")', 'Reader sample-page.html ready');
    {
      const ctx = await frameSession();
      const htmlText = await evaluate('document.body?.innerText || ""', ctx.contextId, ctx.sessionId);
      assert.ok(htmlText.includes('Demo HTML μαθήματος') && htmlText.includes('Αυτό το HTML ανοίγει μέσα σε sandbox.'), 'sample-page.html expected text must render inside sandbox frame');
    }

    await setReaderFile(readerFile('sample-document.odt'));
    await until(`!document.querySelector('#textViewer').hidden && document.querySelector('#textViewer').textContent.includes('Demo ODT σημειώσεις') && document.querySelector('#textViewer').textContent.includes('Αυτό είναι ένα μικρό ODT για δοκιμή.')`, 'Reader sample-document.odt expected text');

    await setReaderFile(readerFile('sample-book.fb2'));
    await until(`!document.querySelector('#textViewer').hidden && document.querySelector('#textViewer').textContent.includes('Demo FB2 βιβλίου') && document.querySelector('#textViewer').textContent.includes('Αυτό είναι ένα μικρό FictionBook αρχείο για δοκιμή.')`, 'Reader sample-book.fb2 expected text');

    await setReaderFile(readerFile('sample-comic.cbz'));
    await until(`!document.querySelector('#textViewer').hidden && document.querySelector('#chapterIndicator').textContent.trim() === '1 / 2' && [...document.querySelectorAll('#textViewer img')].some(img => img.complete && img.naturalWidth > 0)`, 'Reader sample-comic.cbz page 1 of 2');
    checks.push('Reader: packaged HTML, ODT, FB2 and CBZ samples display sample-specific content in file:// mode');

    // Imported TXT/Markdown/HTML must never turn a file: script URL into an executable element.
    const attackScript = pathToFileURL(path.join(tempRoot, 'injected.js')).href;
    await fs.writeFile(path.join(tempRoot, 'injected.js'), 'globalThis.__fileScriptInjected=true;');
    for (const extension of ['txt', 'md', 'html']) {
      const attackFile = path.join(tempRoot, 'injected.' + extension);
      await fs.writeFile(attackFile, `<p>Safe text ${extension}</p><script src="${attackScript}"></script>`);
      await setReaderFile(attackFile);
      if (extension === 'html') {
        await until('window.__readerMessages.some(m => m.type === "ready")', 'sanitized HTML');
        const ctx = await frameSession();
        assert.equal(await evaluate(`!!document.querySelector('script[src^="file:"]') || globalThis.__fileScriptInjected === true`, ctx.contextId, ctx.sessionId), false);
      } else {
        await until(`!document.querySelector('#textViewer').hidden && document.querySelector('#textViewer').textContent.includes('Safe text ${extension}')`, 'sanitized ' + extension);
      }
      assert.equal(await evaluate(`!!document.querySelector('#textViewer script') || globalThis.__fileScriptInjected === true`), false);
    }
    checks.push('Reader: TXT/Markdown/HTML cannot inject a file: script into the main DOM or sandbox');

    // Dyslexia font loads inside the opaque sandbox frame without local fetch.
    await setReaderFile(readerFile('sample-page.html'));
    await until('window.__readerMessages.some(m => m.type === "ready")', 'Reader HTML before dyslexia toggle');
    await clickEmbeddedButton('.reader-actions', 'i18n/', 'settings');
    await evaluate(`(() => {
      window.__readerMessages = [];
      const cb = (${CHECKBOX_BY_LABEL_FN})('dialog[open]', 'shared/i18n/', 'dyslexia');
      cb.checked = true;
      cb.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await until('window.__readerMessages.some(m => m.type === "ready")', 'Reader dyslexia re-render');
    {
      const ctx = await frameSession();
      const faces = await evaluate(`document.fonts.load('16px OpenDyslexic').then(f => f.length)`, ctx.contextId, ctx.sessionId);
      assert.ok(faces >= 1, 'OpenDyslexic font must load inside Reader sandbox frame');
    }
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'close');
    checks.push('Reader: OpenDyslexic loads via fonts.bundle.js in opaque sandbox frame');

    // AI provider notices in file:// mode (Ollama + Groq/Mistral proxy + disabled Remember key).
    await clickEmbeddedButton('.reader-actions', 'i18n/', 'aiSetup');
    await until(`!!document.querySelector('[data-file-mode-notice="ollama"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="ollama"] p[lang="el"]')`, 'Reader Ollama file:// notice');
    await evaluate(`(() => { const s = document.querySelector('dialog[open] select'); s.value = 'groq'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await until(`!!document.querySelector('[data-file-mode-notice="proxy"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="proxy"] p[lang="el"]')`, 'Reader Groq proxy file:// notice');
    await evaluate(`(() => { const s = document.querySelector('dialog[open] select'); s.value = 'mistral'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await until(`!!document.querySelector('[data-file-mode-notice="proxy"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="proxy"] p[lang="el"]')`, 'Reader Mistral proxy file:// notice');
    await evaluate(`(() => { const s = document.querySelector('dialog[open] select'); s.value = 'gemini'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'next');
    await delay(100);
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'next');
    await until(`!!document.querySelector('[data-file-mode-notice="keys"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="keys"] p[lang="el"]')`, 'Reader keys file:// notice');
    assert.equal(await evaluate(`(${CHECKBOX_BY_LABEL_FN})('dialog[open]', 'shared/i18n/', 'remember').disabled`), true, 'Remember key checkbox must be disabled in file://');
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'close');
    checks.push('Reader: bilingual file:// notices appear for Ollama, Groq/Mistral proxy and disabled Remember key');

    // Reload remembers guide dismissal (after choosing a file), and Close also remembers dismissal.
    await collectJsFetchViolations('ebook-reader/index.html');
    await call('Page.reload');
    await until('document.documentElement.dataset.eduReady === "true"', 'Reader reload after file open');
    await delay(250);
    assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), false, 'Guide must stay closed after reload');

    await evaluate('localStorage.removeItem("edu-ebook-reader:guide:v1")');
    await call('Page.reload');
    await until('document.documentElement.dataset.eduReady === "true"', 'Reader reload for Close test');
    await until('!!document.querySelector("dialog[open]")', 'Reader guide reopens when flag cleared');
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'close');
    await until('!document.querySelector("dialog[open]")', 'Reader guide closes on Close click');
    assert.equal(await evaluate('localStorage.getItem("edu-ebook-reader:guide:v1")'), 'done', 'Close button must store guide seen flag');
    await call('Page.reload');
    await until('document.documentElement.dataset.eduReady === "true"', 'Reader reload after Close');
    await delay(250);
    assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), false, 'Guide must stay closed after Close + reload');
    await collectJsFetchViolations('ebook-reader/index.html (reloaded)');
    checks.push('Reader: guide dismissal persists after both file selection and Close button');

    // Reader install.html file:// notice.
    await call('Page.navigate', { url: pathToFileURL(readerFile('install.html')).href });
    await until(`!!document.querySelector('[data-file-mode-notice="install"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="install"] p[lang="el"]')`, 'Reader install.html file:// notice');
    const readerInstallState = await evaluate(`({
      disabled: document.querySelector('#installAppButton').disabled,
      buttonText: document.querySelector('#installAppButton').textContent,
      statusText: document.querySelector('#installStatus').textContent
    })`);
    assert.equal(readerInstallState.disabled, true, 'Reader install button must be disabled in file:// mode');
    assert.match(readerInstallState.statusText, /start-windows\.cmd/, 'Reader install status must reference start-windows.cmd');
    assert.doesNotMatch(readerInstallState.buttonText + ' ' + readerInstallState.statusText, /online link|HTTPS link/i, 'Reader install page must not give contradictory online/HTTPS link instructions in file:// mode');
    await collectJsFetchViolations('ebook-reader/install.html');
    checks.push('Reader: install.html displays consistent bilingual file:// install notice and disables install button');
  }

  // =========================================================================
  // 2. EPUB Creator v0.6.0 via file://
  // =========================================================================
  if (!readerOnly) {
    const creatorUrl = pathToFileURL(creatorFile('index.html')).href;
    await call('Page.navigate', { url: creatorUrl });
    await until('document.documentElement.dataset.eduReady === "true"', 'Creator eduReady', 15000);
    checks.push('Creator: opens from file:// (eduReady=true)');

    // Language switch EN -> EL -> EN proves embedded i18n works without fetch().
    await evaluate(`(() => {
      const s = document.querySelector('#languageSelect');
      s.value = 'el';
      s.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await until(`document.documentElement.lang === 'el' && document.querySelector('#chaptersTitle').textContent.trim() === 'Κεφάλαια'`, 'Creator switch to EL');
    await evaluate(`(() => {
      const s = document.querySelector('#languageSelect');
      s.value = 'en';
      s.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await until(`document.documentElement.lang === 'en' && document.querySelector('#chaptersTitle').textContent.trim() === 'Chapters'`, 'Creator switch back to EN');
    checks.push('Creator: EN/EL language switching works via embedded catalogs');

    await evaluate(`
      window.__previewMessages = [];
      document.querySelector('#previewFrame').addEventListener('edu-sandbox-message', e => window.__previewMessages.push(e.detail));
    `);

    // End-to-end M2: #openProjectButton -> chooser backendNodeId -> JSON project loads in editor AND preview.
    await chooseFileViaButton(
      `document.querySelector('#openProjectButton').click()`,
      fixturePath('sample-file-mode.project.json'),
      'Creator #openProjectButton chooser'
    );
    await until(
      `document.querySelectorAll('#chapterList li').length === 2 && document.querySelector('#bookTitle').value === 'File Mode Fixture Project' && document.querySelector('#visualEditor').textContent.includes('Hello file mode JSON project fixture.') && document.querySelector('#statusMessage').textContent.includes('Project loaded')`,
      'Creator Open JSON loads project'
    );
    await evaluate(`window.__previewMessages = []; document.querySelector('#previewTab').click();`);
    await until('window.__previewMessages.some(m => m.type === "ready")', 'Creator JSON project preview ready');
    {
      const ctx = await frameSession();
      const previewText = await evaluate('document.body?.innerText || ""', ctx.contextId, ctx.sessionId);
      assert.ok(previewText.includes('Fixture Chapter One') && previewText.includes('Hello file mode JSON project fixture.'), 'Creator preview must render loaded JSON project title and text');
    }
    await evaluate(`document.querySelector('#visualTab').click()`);
    checks.push('Creator: Open JSON button chooser loads project JSON into editor and preview');

    // Beginner guide opens and closes cleanly.
    await clickEmbeddedButton('.edu-actions', 'shared/i18n/', 'guide');
    await until('!!document.querySelector("dialog[open]")', 'Creator beginner guide open');
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'close');
    await until('!document.querySelector("dialog[open]")', 'Creator beginner guide closed');
    checks.push('Creator: beginner guide button opens and closes wizard');

    // AI provider notices in file:// mode (Ollama + Groq/Mistral proxy + disabled Remember key).
    await clickEmbeddedButton('.edu-actions', 'shared/i18n/', 'aiSetup');
    await until(`!!document.querySelector('[data-file-mode-notice="ollama"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="ollama"] p[lang="el"]')`, 'Creator Ollama file:// notice');
    await evaluate(`(() => { const s = document.querySelector('dialog[open] select'); s.value = 'groq'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await until(`!!document.querySelector('[data-file-mode-notice="proxy"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="proxy"] p[lang="el"]')`, 'Creator Groq proxy file:// notice');
    await evaluate(`(() => { const s = document.querySelector('dialog[open] select'); s.value = 'mistral'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await until(`!!document.querySelector('[data-file-mode-notice="proxy"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="proxy"] p[lang="el"]')`, 'Creator Mistral proxy file:// notice');
    await evaluate(`(() => { const s = document.querySelector('dialog[open] select'); s.value = 'gemini'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'next');
    await delay(100);
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'next');
    await until(`!!document.querySelector('[data-file-mode-notice="keys"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="keys"] p[lang="el"]')`, 'Creator keys file:// notice');
    assert.equal(await evaluate(`(${CHECKBOX_BY_LABEL_FN})('dialog[open]', 'shared/i18n/', 'remember').disabled`), true, 'Creator Remember key checkbox must be disabled in file://');
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'close');
    await until('!document.querySelector("dialog[open]")', 'Creator AI dialog closed');
    checks.push('Creator: bilingual file:// notices appear for Ollama, Groq/Mistral proxy and disabled Remember key');

    // Import Markdown via #importDocButton chooser and insert PNG via #insertAssetButton chooser.
    await chooseFileViaButton(
      `(() => { const d = document.querySelector('.import-menu'); if (!d.open) d.querySelector('#importMenuSummary').click(); document.querySelector('#importDocButton').click(); })()`,
      fixturePath('sample-file-mode.md'),
      'Creator #importDocButton chooser'
    );
    await until(`document.querySelectorAll('#chapterList li').length === 3 && document.querySelector('#visualEditor').textContent.includes('Hello file mode Markdown fixture.') && document.querySelector('#statusMessage').textContent.includes('Markdown imported')`, 'Creator Markdown import');

    await chooseFileViaButton(
      `document.querySelector('#insertAssetButton').click()`,
      fixturePath('sample-file-mode.png'),
      'Creator #insertAssetButton chooser'
    );
    await until(`document.querySelector('#assetList').textContent.includes('sample-file-mode.png') && [...document.querySelectorAll('#visualEditor img')].some(img => img.complete && img.naturalWidth > 0) && document.querySelector('#statusMessage').textContent.includes('Asset inserted')`, 'Creator PNG asset insert');
    checks.push('Creator: Markdown import (#importDocButton) and PNG insertion (#insertAssetButton) work via file chooser');

    // Add chapter button reacts and DOCX import via #importWordButton chooser populates editor via mammoth.
    const chaptersBeforeAdd = await evaluate(`document.querySelectorAll('#chapterList li').length`);
    await evaluate(`document.querySelector('#addChapterButton').click()`);
    await until(`document.querySelectorAll('#chapterList li').length === ${chaptersBeforeAdd + 1}`, 'Creator add chapter');

    await chooseFileViaButton(
      `(() => { const d = document.querySelector('.import-menu'); if (!d.open) d.querySelector('#importMenuSummary').click(); document.querySelector('#importWordButton').click(); })()`,
      fixturePath('sample-file-mode.docx'),
      'Creator #importWordButton chooser'
    );
    await until(`document.querySelector('#visualEditor').textContent.includes('Hello file mode DOCX fixture.')`, 'Creator DOCX import via #importWordButton');
    checks.push('Creator: Add chapter button reacts and Import Word button chooser populates editor via mammoth');

    // Preview tab renders DOCX content inside sandbox-file.html and loads embedded OpenDyslexic font.
    await evaluate(`window.__previewMessages = []; document.querySelector('#previewTab').click();`);
    await until('window.__previewMessages.some(m => m.type === "ready")', 'Creator preview sandbox ready');
    {
      const ctx = await frameSession();
      const previewText = await evaluate('document.body?.innerText || ""', ctx.contextId, ctx.sessionId);
      assert.match(previewText, /Hello file mode DOCX fixture\./, 'Creator preview must render imported chapter text');
    }
    await clickEmbeddedButton('.edu-actions', 'shared/i18n/', 'settings');
    await evaluate(`(() => {
      const cb = (${CHECKBOX_BY_LABEL_FN})('dialog[open]', 'shared/i18n/', 'dyslexia');
      cb.checked = true;
      cb.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'close');
    {
      const ctx = await frameSession();
      await until(`document.fonts.load('16px OpenDyslexic').then(f => f.length > 0)`, 'Creator preview OpenDyslexic', 10000, ctx.contextId, ctx.sessionId);
    }
    checks.push('Creator: Preview tab renders chapter content inside sandbox-file.html with embedded OpenDyslexic');

    // Export EPUB and verify ZIP structure (mimetype first, container.xml, OEBPS/package.opf).
    await evaluate(`(() => {
      const title = document.querySelector('#bookTitle');
      const author = document.querySelector('#bookCreator');
      title.value = 'File Mode Test Book';
      title.dispatchEvent(new Event('input', { bubbles: true }));
      author.value = 'Test Author';
      author.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await call('Browser.setDownloadBehavior', {
      behavior: 'allowAndName',
      downloadPath: downloadDir,
      eventsEnabled: true
    });
    await evaluate(`document.querySelector('#exportButton').click()`);
    await delay(250);
    const exportAnywayClicked = await evaluate(`(() => {
      const dlg = document.querySelector('#validationDialog[open]');
      const btn = document.querySelector('#validationExportButton:not([hidden])');
      if (dlg && btn) { btn.click(); return true; }
      return false;
    })()`);
    let epubFile = null;
    let epubBytes = null;
    const exportDeadline = Date.now() + 20000;
    while (Date.now() < exportDeadline) {
      const completed = [...downloads.values()].find(d => d.state === 'completed');
      const filesInDownload = (await fs.readdir(downloadDir)).filter(f => !f.endsWith('.crdownload') && !f.endsWith('.tmp'));
      const candidate = completed && filesInDownload.includes(completed.guid) ? completed.guid : filesInDownload[0];
      if (candidate) {
        const data = await fs.readFile(path.join(downloadDir, candidate));
        if (data.length >= 64 && data.subarray(0, 4).toString('binary') === 'PK\x03\x04') {
          try {
            await JSZip.loadAsync(data, { checkCRC32: true });
            epubFile = candidate;
            epubBytes = data;
            break;
          } catch {}
        }
      }
      await delay(100);
    }
    assert.ok(epubBytes, `Export EPUB did not produce a valid EPUB in ${downloadDir} (exportAnywayClicked=${exportAnywayClicked})`);
    const dlInfo = [...downloads.values()].find(d => d.guid === epubFile);
    assert.equal(epubBytes.subarray(0, 4).toString('binary'), 'PK\x03\x04', 'Exported file must start with ZIP signature');
    const epubZip = await JSZip.loadAsync(epubBytes, { checkCRC32: true });
    const entryNames = Object.keys(epubZip.files);
    assert.equal(entryNames[0], 'mimetype', 'First EPUB ZIP entry must be mimetype');
    assert.equal((await epubZip.file('mimetype').async('string')).trim(), 'application/epub+zip');
    assert.ok(epubZip.file('META-INF/container.xml'), 'Exported EPUB must contain META-INF/container.xml');
    assert.ok(epubZip.file('OEBPS/package.opf'), 'Exported EPUB must contain OEBPS/package.opf');
    checks.push(`Creator: Export EPUB produces valid EPUB (${epubBytes.length} bytes, ${entryNames.length} entries, ${dlInfo?.suggestedFilename || epubFile})`);

    // Round-trip Import EPUB via #importEpubButton chooser using the just-exported EPUB.
    {
      const roundtripPath = path.join(tempRoot, 'roundtrip-exported.epub');
      await fs.writeFile(roundtripPath, epubBytes);
      const chaptersBeforeImport = await evaluate(`document.querySelectorAll('#chapterList li').length`);
      await chooseFileViaButton(
        `(() => { const d = document.querySelector('.import-menu'); if (!d.open) d.querySelector('#importMenuSummary').click(); document.querySelector('#importEpubButton').click(); })()`,
        roundtripPath,
        'Creator #importEpubButton chooser'
      );
      await until(
        `document.querySelectorAll('#chapterList li').length > ${chaptersBeforeImport} && document.querySelector('#statusMessage').textContent.includes('EPUB chapters imported')`,
        'Creator round-trip Import EPUB'
      );
    }
    checks.push('Creator: Import EPUB (#importEpubButton) round-trips the exported EPUB via file chooser');

    await collectJsFetchViolations('epub-creator/index.html');

    // Creator install.html file:// notice (allow only the expected beforeunload prompt when leaving dirty editor).
    allowBeforeUnload = true;
    try {
      await call('Page.navigate', { url: pathToFileURL(creatorFile('install.html')).href });
      await until(`!!document.querySelector('[data-file-mode-notice="install"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="install"] p[lang="el"]')`, 'Creator install.html file:// notice');
    } finally {
      allowBeforeUnload = false;
    }
    const installState = await evaluate(`({
      disabled: document.querySelector('#installAppButton').disabled,
      buttonText: document.querySelector('#installAppButton').textContent,
      statusText: document.querySelector('#installStatus').textContent
    })`);
    assert.equal(installState.disabled, true, 'Creator install button must be disabled in file:// mode');
    assert.match(installState.statusText, /start-windows\.cmd/, 'Creator install status must reference start-windows.cmd');
    assert.doesNotMatch(installState.buttonText + ' ' + installState.statusText, /online link|HTTPS link/i, 'Creator install page must not give contradictory online/HTTPS link instructions in file:// mode');
    await collectJsFetchViolations('epub-creator/install.html');
    checks.push('Creator: install.html displays consistent bilingual file:// install notice and disables install button');
  }

  // =========================================================================
  // 3. Zero-error, zero-file-fetch & zero-unexpected-dialog assertions
  // =========================================================================
  assert.deepEqual(runtimeErrors, [], 'Uncaught runtime JS exceptions detected (main page or iframe)');
  assert.deepEqual(consoleErrors, [], 'Console error messages detected (main page or iframe)');
  assert.deepEqual(cspOrLogErrors, [], 'CSP or browser error log entries detected (main page or iframe)');
  assert.deepEqual(fileFetchRequests, [], 'Network Fetch/XHR requests to file:// detected');
  assert.deepEqual(jsFileFetchViolations, [], 'JS fetch()/XHR calls targeting file:// detected');
  assert.deepEqual(externalRequests, [], 'Unexpected external network requests detected');
  assert.deepEqual(unexpectedDialogs, [], 'Unexpected alert/confirm/prompt/beforeunload JS dialog(s) detected');

  const browserVersion = await call('Browser.getVersion');
  chromiumResult = {
    skipped: false,
    executable,
    root: appRoot,
    browser: browserVersion,
    checksCount: checks.length,
    checks,
    errors: {
      runtime: runtimeErrors.length,
      console: consoleErrors.length,
      cspOrLog: cspOrLogErrors.length,
      fileFetchNetwork: fileFetchRequests.length,
      fileFetchJs: jsFileFetchViolations.length,
      externalRequests: externalRequests.length,
      unexpectedDialogs: unexpectedDialogs.length
    },
    bookContentWarnings: {
      count: bookContentWarnings.length,
      note: 'Harmless SVG label messages from the demo book\'s own interactive pages (also present with Reader v1.1.2); not Reader errors.',
      samples: bookContentWarnings.slice(0, 4)
    }
  };
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  clearTimeout(watchdog);
  process.removeListener('SIGINT', handleSignal);
  process.removeListener('SIGTERM', handleSignal);
  await killBrowser();
  await cleanupTemp();
}

let firefoxResult = { browser: 'Firefox', skipped: true, status: 'not tested', reason: 'Skipped (--chromium-only)' };
if (!process.exitCode && !chromiumOnly) {
  try {
    firefoxResult = await runFirefoxFileTest({
      appRoot,
      fixturesDir: FIXTURES_DIR,
      readerOnly,
      creatorOnly,
      requireFirefox: process.env.REQUIRE_FIREFOX === '1'
    });
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

if (!process.exitCode) {
  console.log(JSON.stringify({
    skipped: false,
    root: appRoot,
    chromium: chromiumResult,
    firefox: firefoxResult
  }, null, 2));
}

process.exit(process.exitCode ?? 0);
