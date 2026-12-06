// Firefox backend of test-file-mode.mjs. Uses native WebDriver BiDi, no driver
// download and no preferences that relax file origins, CSP or iframe isolation.
// Protocol: https://developer.mozilla.org/en-US/docs/Web/WebDriver/How_to/Create_BiDi_connection
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const nodeMajor = Number(process.versions.node.split('.')[0]);
if (!Number.isFinite(nodeMajor) || nodeMajor < 22 || typeof globalThis.WebSocket !== 'function' || typeof globalThis.fetch !== 'function') {
  console.error(`Node.js 22 or newer is required to run file:// browser tests (current: ${process.version}).`);
  process.exit(1);
}

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_APP_ROOT = path.resolve(SCRIPT_DIR, '..');
const DEFAULT_FIXTURES_DIR = path.resolve(DEFAULT_APP_ROOT, 'tests/fixtures');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export function parseRootArg(argv = process.argv.slice(2), env = process.env) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root' && argv[i + 1]) return path.resolve(argv[i + 1]);
    if (argv[i].startsWith('--root=')) return path.resolve(argv[i].slice('--root='.length));
  }
  if (env.FILE_TEST_ROOT) return path.resolve(env.FILE_TEST_ROOT);
  return DEFAULT_APP_ROOT;
}

async function findFirefox(explicitPath) {
  if (explicitPath) {
    try {
      await fs.access(explicitPath);
      return explicitPath;
    } catch {
      throw new Error(`FIREFOX_PATH points to a missing or inaccessible executable: ${explicitPath}`);
    }
  }
  const candidates = [
    'C:/Program Files/Mozilla Firefox/firefox.exe',
    'C:/Program Files (x86)/Mozilla Firefox/firefox.exe',
    '/usr/bin/firefox',
    '/Applications/Firefox.app/Contents/MacOS/firefox'
  ];
  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {}
  }
  return null;
}

// Helper expression embedded in evaluations: looks up a localized button inside a
// container using the app's own embedded i18n catalog (immune to button order & locale).
const CLICK_EMBEDDED_BUTTON_FN = `(containerSelector, catalogKey, stringKey, fallbackPattern) => {
  const root = document.querySelector(containerSelector);
  if (!root) throw new Error('Container not found: ' + containerSelector);
  const lang = document.documentElement.lang || 'en';
  const embedded = globalThis.__EDU_EMBEDDED__?.i18n?.[catalogKey];
  const expected = embedded?.[lang]?.[stringKey] || embedded?.en?.[stringKey] || '';
  const buttons = [...root.querySelectorAll('button')];
  const match = buttons.find(b => expected && b.textContent.trim() === expected.trim())
    || (fallbackPattern ? buttons.find(b => fallbackPattern.test(b.textContent.trim())) : null);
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

export async function runFirefoxFileTest(options = {}) {
  try {
    return await runFirefoxFileTestOnce(options);
  } catch (error) {
    // Retry only the Windows broker's startup failure, before any app navigation.
    // An explicit FILE_TEST_NO_SANDBOX=0 keeps the OS sandbox mandatory.
    if (!error.firefoxSandboxStartupFailure || process.env.FILE_TEST_NO_SANDBOX !== undefined || process.env.MOZ_DISABLE_CONTENT_SANDBOX) throw error;
    console.error('Firefox Windows sandbox could not create a tab process; retrying once with the test-only content OS sandbox disabled. CSP, file origins and iframe sandbox remain enabled.');
    const result = await runFirefoxFileTestOnce({ ...options, disableContentSandbox: true });
    result.startupRetry = 'Windows sandbox broker failed to spawn a tab process (Error:-2147024809)';
    return result;
  }
}

async function runFirefoxFileTestOnce({
  appRoot = parseRootArg(),
  fixturesDir = DEFAULT_FIXTURES_DIR,
  readerOnly = process.argv.includes('--reader-only'),
  creatorOnly = process.argv.includes('--creator-only'),
  requireFirefox = process.env.REQUIRE_FIREFOX === '1' || (process.argv.includes('--firefox') && (process.env.REQUIRE_BROWSER === '1' || process.argv.includes('--require-browser'))),
  firefoxPath = process.env.FIREFOX_PATH || '',
  disableContentSandbox = process.env.FILE_TEST_NO_SANDBOX === '1'
} = {}) {
  const readerDir = path.resolve(appRoot, 'ebook-reader');
  const creatorDir = path.resolve(appRoot, 'epub-creator');
  if (!creatorOnly) await fs.access(path.join(readerDir, 'index.html'));
  if (!readerOnly) await fs.access(path.join(creatorDir, 'index.html'));

  const executable = await findFirefox(firefoxPath);
  if (!executable) {
    const reason = 'Firefox not installed; set FIREFOX_PATH to run WebDriver BiDi checks.';
    if (requireFirefox) throw new Error(reason);
    return { browser: 'Firefox', skipped: true, status: 'not tested', reason };
  }

  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'edu-file-firefox-'));
  // Pin UI locale to en-US for deterministic checks without relaxing any origin, CSP or sandbox rules.
  await fs.writeFile(path.join(profile, 'user.js'), 'user_pref("intl.locale.requested", "en-US");\n', 'utf8');

  const browser = spawn(
    executable,
    ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port', '0', 'about:blank'],
    {
      windowsHide: true,
      stdio: ['ignore', 'ignore', 'pipe'],
      // Test-only OS sandbox workaround, matching Chromium's --no-sandbox.
      // Web origin checks, CSP and the HTML iframe sandbox remain enabled.
      env: { ...process.env, ...(disableContentSandbox ? { MOZ_DISABLE_CONTENT_SANDBOX: '1' } : {}) }
    }
  );

  let log = '';
  let spawnError = null;
  let ws = null;
  let cleaned = false;
  let applicationNavigationStarted = false;
  browser.stderr.on('data', chunk => { log += chunk; });
  browser.on('error', error => { spawnError = error; log += String(error); });
  const exited = new Promise(resolve => {
    browser.once('exit', resolve);
    browser.once('error', resolve);
  });

  const cleanup = async () => {
    if (cleaned) return;
    cleaned = true;
    try { ws?.close(); } catch {}
    ws = null;
    if (browser.pid && browser.exitCode === null) {
      if (process.platform === 'win32') {
        await promisify(execFile)('taskkill', ['/PID', String(browser.pid), '/T', '/F'], {
          windowsHide: true,
          timeout: 5000
        }).catch(() => { try { browser.kill('SIGKILL'); } catch {} });
      } else {
        try { browser.kill('SIGKILL'); } catch {}
      }
      await Promise.race([exited, delay(3000)]);
    }
    try { browser.stderr.destroy(); } catch {}
    try { browser.unref(); } catch {}
    const resolved = path.resolve(profile);
    if (!resolved.startsWith(path.resolve(os.tmpdir()) + path.sep)) {
      throw new Error('Temporary profile escaped system temp directory');
    }
    for (let i = 0; i < 20; i++) {
      try { await fs.rm(resolved, { recursive: true, force: true }); break; } catch { await delay(100); }
    }
  };

  const watchdog = setTimeout(() => {
    console.error('Firefox file:// test timed out');
    cleanup().finally(() => process.exit(1));
  }, Math.max(30000, Number(process.env.FILE_TEST_TIMEOUT_MS) || 240000));
  watchdog.unref?.();

  const stop = () => {
    clearTimeout(watchdog);
    cleanup().finally(() => process.exit(1));
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);

  const fixturePath = name => path.resolve(fixturesDir, name);
  const readerFile = name => path.resolve(readerDir, name);
  const creatorFile = name => path.resolve(creatorDir, name);

  try {
    let endpoint;
    for (let i = 0; i < 200; i++) {
      if (spawnError) throw spawnError;
      endpoint = /WebDriver BiDi listening on (ws:\/\/[^\s]+)/.exec(log)?.[1];
      if (endpoint) break;
      if (browser.exitCode !== null) throw new Error('Firefox exited during startup: ' + log);
      await delay(100);
    }
    assert.ok(endpoint, 'Firefox BiDi startup: ' + log);
    await delay(1000);

    ws = new WebSocket(endpoint.replace(/\/$/, '') + '/session');
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let sequence = 0;
    const pending = new Map();
    const errors = [];
    const checks = [];
    const events = [];

    const call = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('BiDi timeout: ' + method));
      }, 20000);
      pending.set(id, {
        resolve: value => { clearTimeout(timer); resolve(value); },
        reject: error => { clearTimeout(timer); reject(error); }
      });
      ws.send(JSON.stringify({ id, method, params }));
    });

    ws.onmessage = event => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const request = pending.get(message.id);
        if (!request) return;
        pending.delete(message.id);
        if (message.type === 'error') request.reject(new Error(JSON.stringify(message)));
        else request.resolve(message.result);
      } else {
        events.push(message);
        if (message.method === 'log.entryAdded' && message.params.level === 'error') {
          errors.push({
            context: message.params.source?.context || 'unknown',
            text: message.params.text
          });
        }
      }
    };
    ws.onclose = () => {
      for (const request of pending.values()) request.reject(new Error('BiDi connection closed'));
      pending.clear();
    };

    const session = await call('session.new', { capabilities: {} });
    await call('session.subscribe', { events: ['log.entryAdded', 'input.fileDialogOpened'] });

    const evaluate = async (expression, targetContext) => {
      const result = await call('script.evaluate', {
        expression,
        target: { context: targetContext },
        awaitPromise: true,
        userActivation: true
      });
      if (result.type === 'exception') throw new Error(JSON.stringify(result.exceptionDetails));
      return result.result;
    };

    const until = async (expression, label, targetContext) => {
      const deadline = Date.now() + 30000;
      while (Date.now() < deadline) {
        if ((await evaluate(expression, targetContext)).value === true) return;
        await delay(100);
      }
      throw new Error('Firefox timeout: ' + label + '\n' + JSON.stringify(errors));
    };

    const pointerClick = async (buttonExpr, targetContext, label) => {
      const rectRes = await evaluate(
        `(() => {
          const el = (${buttonExpr});
          if (!el) throw new Error('Clickable element not found: ' + ${JSON.stringify(label)});
          el.scrollIntoView({ block: 'center', inline: 'center' });
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) throw new Error('Element has zero size: ' + ${JSON.stringify(label)});
          return JSON.stringify({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) });
        })()`,
        targetContext
      );
      const pos = JSON.parse(rectRes.value);
      await call('input.performActions', {
        context: targetContext,
        actions: [{
          type: 'pointer',
          id: 'mouse',
          parameters: { pointerType: 'mouse' },
          actions: [
            { type: 'pointerMove', x: pos.x, y: pos.y },
            { type: 'pointerDown', button: 0 },
            { type: 'pointerUp', button: 0 }
          ]
        }]
      });
    };

    const waitForFileDialog = async (buttonExpr, targetContext, label) => {
      const before = events.length;
      await pointerClick(buttonExpr, targetContext, label);
      for (let i = 0; i < 60; i++) {
        const found = events.slice(before).find(e => e.method === 'input.fileDialogOpened' && e.params?.context === targetContext);
        if (found) return found.params;
        await delay(100);
      }
      throw new Error('Firefox file dialog did not open: ' + label);
    };

    const chooseFileViaButton = async (buttonExpr, filePath, targetContext, label) => {
      const dialog = await waitForFileDialog(buttonExpr, targetContext, label);
      assert.ok(dialog.element?.sharedId, `Firefox fileDialogOpened must provide element.sharedId (${label})`);
      await call('input.setFiles', {
        context: targetContext,
        element: { sharedId: dialog.element.sharedId },
        files: [path.resolve(filePath)]
      });
      return dialog;
    };

    const clickEmbeddedButton = (containerSelector, catalogKey, stringKey, fallbackPattern, targetContext) =>
      evaluate(
        `(${CLICK_EMBEDDED_BUTTON_FN})(${JSON.stringify(containerSelector)}, ${JSON.stringify(catalogKey)}, ${JSON.stringify(stringKey)}, ${fallbackPattern || 'null'})`,
        targetContext
      );

    // =========================================================================
    // 1. eBook Reader in Firefox via file://
    // =========================================================================
    if (!creatorOnly) {
      const { context } = await call('browsingContext.create', { type: 'tab' });
      const url = pathToFileURL(readerFile('index.html')).href;
      applicationNavigationStarted = true;
      await call('browsingContext.navigate', { context, url, wait: 'complete' });
      await until('document.documentElement.dataset.eduReady === "true"', 'Reader eduReady', context);
      await until('!!document.querySelector("dialog[open]")', 'Reader guide', context);
      checks.push('Reader: file:// eduReady and beginner guide');

      await evaluate(`window.__readerMessages=[];document.querySelector('#readerFrame').addEventListener('edu-sandbox-message',e=>window.__readerMessages.push(e.detail));`, context);

      // End-to-end: guide Open file button -> input.fileDialogOpened -> input.setFiles(element.sharedId) -> demo v1.1.0 opens & guide closes.
      await chooseFileViaButton(
        `(() => {
          const root = document.querySelector('dialog[open] > div > div');
          const lang = document.documentElement.lang || 'en';
          const expected = globalThis.__EDU_EMBEDDED__?.i18n?.['i18n/']?.[lang]?.openFile || 'Open file';
          return [...(root?.querySelectorAll('button') || [])].find(b => b.textContent.trim() === expected.trim());
        })()`,
        readerFile('demo-sp-hybridization-v1.1.0.epub'),
        context,
        'Reader guide Open file'
      );
      await until('window.__readerMessages.some(m=>m.type==="ready")', 'demo v1.1.0 iframe ready', context);
      assert.equal((await evaluate('!!document.querySelector("dialog[open]")', context)).value, false, 'Beginner guide must close after choosing a file');
      assert.equal((await evaluate('localStorage.getItem("edu-ebook-reader:guide:v1")', context)).value, 'done', 'Guide seen flag must be stored');
      assert.equal((await evaluate('document.querySelector("#bookTitle").textContent.includes("sp Hybridization in Ethyne")', context)).value, true, 'Demo v1.1.0 title must appear');
      {
        const tree = await call('browsingContext.getTree', { root: context });
        const frame = tree.contexts[0].children.find(c => c.url.includes('sandbox-file.html'));
        assert.ok(frame, 'Opaque file sandbox must load');
        await until(`(document.body?.innerText || '').includes('sp Hybridization in Ethyne')`, 'demo v1.1.0 expected text', frame.context);
      }
      checks.push('Reader: guide Open file chooser opens demo-sp-hybridization-v1.1.0.epub, closes guide and renders expected text');

      // Toolbar #openFileButton -> chooser element.sharedId -> TXT fixture.
      await evaluate('window.__readerMessages=[]', context);
      await chooseFileViaButton(
        `document.querySelector('#openFileButton')`,
        fixturePath('sample-file-mode.txt'),
        context,
        'Reader toolbar #openFileButton'
      );
      await until('!document.querySelector("#textViewer").hidden && document.querySelector("#textViewer").textContent.includes("Hello file mode TXT fixture.")', 'Reader TXT fixture via #openFileButton', context);
      checks.push('Reader: toolbar #openFileButton chooser opens TXT fixture and displays text');

      const openReader = async file => {
        await evaluate('window.__readerMessages=[]', context);
        const element = await evaluate(`document.querySelector('#epubInput')`, context);
        await call('input.setFiles', { context, element: { sharedId: element.sharedId }, files: [path.resolve(file)] });
      };

      // Demo EPUB v3.0.
      await openReader(readerFile('demo-sp-hybridization-v3.0.epub'));
      await until('window.__readerMessages.some(m=>m.type==="ready")', 'demo v3.0 iframe ready', context);
      assert.equal((await evaluate('document.querySelector("#bookTitle").textContent.includes("sp hybridisation in ethyne")', context)).value, true, 'Demo v3.0 title must appear');
      {
        const tree = await call('browsingContext.getTree', { root: context });
        const frame = tree.contexts[0].children.find(c => c.url.includes('sandbox-file.html'));
        assert.ok(frame, 'Opaque file sandbox must load for v3.0');
        await until(`(document.body?.innerText || '').includes('sp hybridisation in ethyne')`, 'demo v3.0 expected text', frame.context);
      }
      checks.push('Reader: demo-sp-hybridization-v3.0.epub MessagePort ready and expected text in opaque frame');

      // All remaining formats with sample-specific assertions (cannot false-pass on stale content).
      for (const [file, expression] of [
        [fixturePath('sample-file-mode.md'), '!document.querySelector("#textViewer").hidden && document.querySelector("#textViewer").textContent.includes("Hello file mode Markdown fixture.")'],
        [fixturePath('sample-file-mode.docx'), '!document.querySelector("#textViewer").hidden && document.querySelector("#textViewer").textContent.includes("Hello file mode DOCX fixture.")'],
        [fixturePath('sample-file-mode.pdf'), '!document.querySelector("#pdfViewer").hidden && document.querySelector("#pdfText").textContent.includes("Hello file mode PDF fixture.")'],
        [readerFile('sample-document.odt'), '!document.querySelector("#textViewer").hidden && document.querySelector("#textViewer").textContent.includes("Demo ODT σημειώσεις")'],
        [readerFile('sample-book.fb2'), '!document.querySelector("#textViewer").hidden && document.querySelector("#textViewer").textContent.includes("Demo FB2 βιβλίου")'],
        [readerFile('sample-comic.cbz'), '!document.querySelector("#textViewer").hidden && document.querySelector("#chapterIndicator").textContent.trim() === "1 / 2" && [...document.querySelectorAll("#textViewer img")].some(i=>i.complete&&i.naturalWidth>0)']
      ]) {
        await openReader(file);
        await until('!!(' + expression + ')', path.basename(file), context);
        checks.push('Reader: ' + path.basename(file) + ' displayed with expected content');
      }

      // Packaged HTML sample inside opaque sandbox frame.
      await openReader(readerFile('sample-page.html'));
      await until('window.__readerMessages.some(m=>m.type==="ready")', 'sample-page.html ready', context);
      {
        const tree = await call('browsingContext.getTree', { root: context });
        const frame = tree.contexts[0].children.find(c => c.url.includes('sandbox-file.html'));
        assert.ok(frame, 'sample-page.html sandbox frame must load');
        await until(`(document.body?.innerText || '').includes('Demo HTML μαθήματος')`, 'sample-page.html expected text', frame.context);
      }
      checks.push('Reader: sample-page.html displayed with expected content');

      // OpenDyslexic inside opaque sandbox frame.
      await clickEmbeddedButton('.reader-actions', 'i18n/', 'settings', null, context);
      await evaluate(`window.__readerMessages=[]; const cb=(${CHECKBOX_BY_LABEL_FN})('dialog[open]', 'shared/i18n/', 'dyslexia'); cb.checked=true; cb.dispatchEvent(new Event('change',{bubbles:true}));`, context);
      await until('window.__readerMessages.some(m=>m.type==="ready")', 'dyslexia re-render', context);
      {
        const tree = await call('browsingContext.getTree', { root: context });
        const frame = tree.contexts[0].children.find(c => c.url.includes('sandbox-file.html'));
        assert.equal((await evaluate(`document.fonts.load('16px OpenDyslexic').then(f=>f.length>0)`, frame.context)).value, true);
      }
      await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'close', null, context);
      checks.push('Reader: embedded OpenDyslexic loads in opaque frame');

      // Guide dismissal persists across reload.
      await call('browsingContext.reload', { context, wait: 'complete' });
      await until('document.documentElement.dataset.eduReady === "true"', 'Reader reload', context);
      assert.equal((await evaluate('!!document.querySelector("dialog[open]")', context)).value, false);
      checks.push('Reader: guide dismissal persists after reload');
    }

    // =========================================================================
    // 2. EPUB Creator in Firefox via file://
    // =========================================================================
    if (!readerOnly) {
      const { context: creatorCtx } = await call('browsingContext.create', { type: 'tab' });
      const creatorUrl = pathToFileURL(creatorFile('index.html')).href;
      applicationNavigationStarted = true;
      await call('browsingContext.navigate', { context: creatorCtx, url: creatorUrl, wait: 'complete' });
      await until('document.documentElement.dataset.eduReady === "true"', 'Creator eduReady', creatorCtx);
      checks.push('Creator: file:// eduReady in Firefox');

      // Language switch EN -> EL -> EN.
      await evaluate(`(() => { const s = document.querySelector('#languageSelect'); s.value = 'el'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`, creatorCtx);
      await until(`document.documentElement.lang === 'el' && document.querySelector('#chaptersTitle').textContent.trim() === 'Κεφάλαια'`, 'Creator EL switch', creatorCtx);
      await evaluate(`(() => { const s = document.querySelector('#languageSelect'); s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`, creatorCtx);
      await until(`document.documentElement.lang === 'en' && document.querySelector('#chaptersTitle').textContent.trim() === 'Chapters'`, 'Creator EN switch', creatorCtx);
      checks.push('Creator: EN/EL embedded i18n works in Firefox');

      // Open JSON button -> fileDialogOpened -> input.setFiles(element.sharedId) -> verify editor AND preview!
      await chooseFileViaButton(
        `document.querySelector('#openProjectButton')`,
        fixturePath('sample-file-mode.project.json'),
        creatorCtx,
        'Creator #openProjectButton'
      );
      await until(`document.querySelectorAll('#chapterList li').length === 2 && document.querySelector('#bookTitle').value === 'File Mode Fixture Project' && document.querySelector('#visualEditor').textContent.includes('Hello file mode JSON project fixture.') && document.querySelector('#statusMessage').textContent.includes('Project loaded')`, 'Creator Open JSON load', creatorCtx);

      await evaluate(`window.__previewMessages=[];document.querySelector('#previewFrame').addEventListener('edu-sandbox-message',e=>window.__previewMessages.push(e.detail));document.querySelector('#previewTab').click();`, creatorCtx);
      await until('window.__previewMessages.some(m=>m.type==="ready")', 'Creator JSON preview ready', creatorCtx);
      {
        const creatorTree = await call('browsingContext.getTree', { root: creatorCtx });
        const previewFrame = creatorTree.contexts[0].children.find(c => c.url.includes('sandbox-file.html'));
        assert.ok(previewFrame, 'Creator preview frame must load JSON project in Firefox');
        await until(`(document.body?.innerText || '').includes('Hello file mode JSON project fixture.')`, 'Creator JSON preview text', previewFrame.context);
      }
      await evaluate(`document.querySelector('#visualTab').click()`, creatorCtx);
      checks.push('Creator: Open JSON button chooser loads project into editor and preview in Firefox');

      // Import Markdown, PNG, and Word via real buttons + file chooser.
      await chooseFileViaButton(
        `(() => { const d = document.querySelector('.import-menu'); if (!d.open) d.querySelector('#importMenuSummary').click(); return document.querySelector('#importDocButton'); })()`,
        fixturePath('sample-file-mode.md'),
        creatorCtx,
        'Creator #importDocButton'
      );
      await until(`document.querySelectorAll('#chapterList li').length === 3 && document.querySelector('#visualEditor').textContent.includes('Hello file mode Markdown fixture.')`, 'Creator Markdown import', creatorCtx);

      await chooseFileViaButton(
        `document.querySelector('#insertAssetButton')`,
        fixturePath('sample-file-mode.png'),
        creatorCtx,
        'Creator #insertAssetButton'
      );
      await until(`document.querySelector('#assetList').textContent.includes('sample-file-mode.png') && [...document.querySelectorAll('#visualEditor img')].some(img => img.complete && img.naturalWidth > 0)`, 'Creator PNG insert', creatorCtx);

      await chooseFileViaButton(
        `(() => { const d = document.querySelector('.import-menu'); if (!d.open) d.querySelector('#importMenuSummary').click(); return document.querySelector('#importWordButton'); })()`,
        fixturePath('sample-file-mode.docx'),
        creatorCtx,
        'Creator #importWordButton'
      );
      await until(`document.querySelector('#visualEditor').textContent.includes('Hello file mode DOCX fixture.')`, 'Creator DOCX import via #importWordButton', creatorCtx);
      checks.push('Creator: Markdown, PNG and DOCX button choosers work in Firefox');

      // Preview tab with DOCX text + OpenDyslexic.
      await evaluate(`window.__previewMessages=[];document.querySelector('#previewTab').click();`, creatorCtx);
      await until('window.__previewMessages.some(m=>m.type==="ready")', 'Creator preview ready', creatorCtx);
      {
        const creatorTree = await call('browsingContext.getTree', { root: creatorCtx });
        const previewFrame = creatorTree.contexts[0].children.find(c => c.url.includes('sandbox-file.html'));
        assert.ok(previewFrame, 'Creator opaque sandbox-file.html must load in Firefox');
        await until(`(document.body?.innerText || '').includes('Hello file mode DOCX fixture.')`, 'Creator preview text', previewFrame.context);
        await clickEmbeddedButton('.edu-actions', 'shared/i18n/', 'settings', null, creatorCtx);
        await evaluate(`const cb=(${CHECKBOX_BY_LABEL_FN})('dialog[open]', 'shared/i18n/', 'dyslexia'); cb.checked=true; cb.dispatchEvent(new Event('change',{bubbles:true}));`, creatorCtx);
        await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'close', null, creatorCtx);
        await until(`document.fonts.load('16px OpenDyslexic').then(f=>f.length>0)`, 'Creator preview OpenDyslexic', previewFrame.context);
      }
      checks.push('Creator: preview sandbox-file.html (CSP hash, nonce, MessagePort, OpenDyslexic) works in Firefox');

      // Export EPUB completes cleanly in Firefox.
      await evaluate(`document.querySelector('#exportButton').click()`, creatorCtx);
      await delay(250);
      await evaluate(`(() => { const dlg = document.querySelector('#validationDialog[open]'); const btn = document.querySelector('#validationExportButton:not([hidden])'); if (dlg && btn) btn.click(); })()`, creatorCtx);
      await until(`document.querySelector('#statusMessage').textContent.includes('EPUB exported')`, 'Creator EPUB export', creatorCtx);
      checks.push('Creator: EPUB export completes cleanly in Firefox');

      // AI notices in file:// mode.
      await clickEmbeddedButton('.edu-actions', 'shared/i18n/', 'aiSetup', null, creatorCtx);
      await until(`!!document.querySelector('[data-file-mode-notice="ollama"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="ollama"] p[lang="el"]')`, 'Creator Ollama notice', creatorCtx);
      await evaluate(`(() => { const s = document.querySelector('dialog[open] select'); s.value = 'groq'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`, creatorCtx);
      await until(`!!document.querySelector('[data-file-mode-notice="proxy"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="proxy"] p[lang="el"]')`, 'Creator proxy notice', creatorCtx);
      await clickEmbeddedButton('dialog[open] > .edu-actions', 'shared/i18n/', 'close', null, creatorCtx);
      checks.push('Creator: bilingual AI file:// notices appear in Firefox');

      // Creator install.html in a separate tab (avoids beforeunload on dirty editor).
      const { context: installCtx } = await call('browsingContext.create', { type: 'tab' });
      await call('browsingContext.navigate', { context: installCtx, url: pathToFileURL(creatorFile('install.html')).href, wait: 'complete' });
      await until(`!!document.querySelector('[data-file-mode-notice="install"] p[lang="en"]') && !!document.querySelector('[data-file-mode-notice="install"] p[lang="el"]')`, 'Creator install.html notice', installCtx);
      assert.equal((await evaluate(`document.querySelector('#installAppButton').disabled`, installCtx)).value, true, 'Creator install button must be disabled in Firefox file:// mode');
      assert.match((await evaluate(`document.querySelector('#installStatus').textContent`, installCtx)).value, /start-windows\.cmd/);
      checks.push('Creator: install.html displays consistent bilingual file:// notice in Firefox');
    }

    assert.deepEqual(errors, [], 'Firefox must have zero runtime, console or blocked local-resource errors');
    const result = {
      skipped: false,
      executable,
      root: appRoot,
      protocol: 'WebDriver BiDi',
      contentOsSandboxDisabled: disableContentSandbox || Boolean(process.env.MOZ_DISABLE_CONTENT_SANDBOX),
      browser: session.capabilities,
      checksCount: checks.length,
      checks,
      errors
    };
    await call('browser.close').catch(() => {});
    await Promise.race([exited, delay(3000)]);
    return result;
  } catch (error) {
    error.firefoxSandboxStartupFailure = process.platform === 'win32' && !applicationNavigationStarted && !disableContentSandbox
      && /Failed to launch tab subprocess @SB::LA::SpawnTarget \(Error:-2147024809\)/.test(log);
    console.error('Firefox diagnostics: ' + log);
    throw error;
  } finally {
    clearTimeout(watchdog);
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    await cleanup();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await runFirefoxFileTest();
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}
