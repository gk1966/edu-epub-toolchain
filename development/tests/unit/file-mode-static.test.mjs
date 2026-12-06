import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { buildBundles } from '../../tools/build-file-bundle.mjs';

const APPS = ['ebook-reader', 'epub-creator'];

test('neither application HTML uses type="module" and every script src parses as classic JS', async () => {
  for (const app of APPS) {
    for (const page of ['index.html', 'install.html', 'sandbox-frame.html', 'sandbox-file.html']) {
      const file = path.join(app, page);
      const html = await fs.readFile(file, 'utf8');
      assert.doesNotMatch(html, /type\s*=\s*["']?module\b/i, `${file} must not load ES modules`);

      const dom = new JSDOM(html);
      try {
        for (const script of dom.window.document.querySelectorAll('script[src]')) {
          const src = script.getAttribute('src');
          assert.ok(src && !/^(?:https?:)?\/\//i.test(src), `${file}: script must be local (${src})`);
          const target = path.resolve(app, src);
          const code = await fs.readFile(target, 'utf8');
          assert.doesNotThrow(() => new vm.Script(code, { filename: target }), `${target} must parse as classic JS`);
        }
      } finally {
        dom.window.close();
      }
    }
    const indexHtml = await fs.readFile(path.join(app, 'index.html'), 'utf8');
    assert.match(indexHtml, /<script\b[^>]*src="\.\/app\.bundle\.js"/, `${app}/index.html must load ./app.bundle.js`);
    assert.doesNotMatch(indexHtml, /<link\b[^>]*rel=["']manifest["']/i, `${app}/index.html must inject manifest only outside file://`);
  }
});

test('classic bundles match source files and never fetch local JSON or fonts in file:// mode', async () => {
  const expected = await buildBundles({ write: false });
  assert.ok(expected['ebook-reader/app.bundle.js']);
  assert.ok(expected['epub-creator/app.bundle.js']);

  for (const [relPath, source] of Object.entries(expected)) {
    const actual = await fs.readFile(relPath, 'utf8');
    assert.equal(actual, source, `Bundle is stale: run npm run build:bundle (${relPath})`);
    if (relPath.endsWith('.js')) {
      assert.doesNotThrow(() => new vm.Script(source, { filename: relPath }), `${relPath} must parse as classic JS`);
      assert.doesNotMatch(source, /\bimport\.meta\b/, `${relPath} must not contain import.meta`);
    }
  }

  for (const app of APPS) {
    const bundlePath = path.join(app, 'app.bundle.js');
    const bundle = await fs.readFile(bundlePath, 'utf8');

    // Embedded dictionaries and providers must be present inside the classic bundle.
    assert.match(bundle, /globalThis\.__EDU_EMBEDDED__\s*=\s*Object\.freeze\(/, `${bundlePath} must embed i18n catalogs`);
    assert.match(bundle, /"shared\/i18n\/"/, `${bundlePath} must embed shared/i18n/`);
    assert.match(bundle, /"i18n\/"/, `${bundlePath} must embed app i18n/`);
    assert.doesNotMatch(bundle, /providers\.config\.json/, `${bundlePath} must embed providers.config.json rather than importing/fetching it`);

    // Fast static source check for literal local JSON/font fetch() calls in the bundle.
    // Note: regex lookbehind cannot trace arbitrary variable URLs (e.g. fetch(url));
    // runtime instrumentation (__eduFileFetchViolations + CDP Network.requestWillBeSent
    // in tools/test-file-mode.mjs / tests/browser/file-mode.test.mjs) is the authoritative guard.
    const fetchMatches = [...bundle.matchAll(/\bfetch\s*\(([^)\n]{0,160})/g)];
    for (const match of fetchMatches) {
      const snippet = match[1];
      const before = bundle.slice(Math.max(0, match.index - 520), match.index);
      if (/\.json\b|i18n/i.test(snippet)) {
        assert.match(
          before,
          /globalThis\.__EDU_EMBEDDED__\?\.i18n[\s\S]*protocol\s*===\s*['"]file:['"]\)\s*throw/,
          `${bundlePath}: local JSON fetch must be unreachable in file:// mode (${snippet})`
        );
      } else if (/fonts\//i.test(snippet)) {
        assert.match(
          before,
          /if\s*\(\s*FILE_MODE\s*\)/,
          `${bundlePath}: local font fetch must be guarded by FILE_MODE (${snippet})`
        );
      } else {
        assert.doesNotMatch(snippet, /file:|['"]\.\/|\.json\b/i, `${bundlePath}: unexpected local fetch (${snippet})`);
      }
    }

    // Verify embedded catalogs can be extracted cleanly with zero fetch() calls under file://.
    const embeddedMatch = bundle.match(/globalThis\.__EDU_EMBEDDED__\s*=\s*Object\.freeze\((\{[\s\S]*?\})\);/);
    assert.ok(embeddedMatch, `${bundlePath} must define __EDU_EMBEDDED__ JSON literal`);
    const embedded = JSON.parse(embeddedMatch[1]);
    for (const key of ['shared/i18n/', 'i18n/']) {
      assert.ok(embedded.i18n?.[key]?.en && Object.keys(embedded.i18n[key].en).length > 0, `${bundlePath}: missing embedded ${key} en`);
      assert.ok(embedded.i18n?.[key]?.el && Object.keys(embedded.i18n[key].el).length > 0, `${bundlePath}: missing embedded ${key} el`);
    }
  }
});

test('startup fallback and file:// CSP boundaries are intact for both apps', async () => {
  for (const app of APPS) {
    const startup = await fs.readFile(path.join(app, 'startup.js'), 'utf8');
    assert.doesNotMatch(startup, /ES modules require/i, `${app}/startup.js must not warn that ES modules require HTTP`);
    assert.match(startup, /window\.__eduShowStartupFailure\s*=/, `${app}/startup.js must define __eduShowStartupFailure`);
    assert.match(startup, /eduReady/, `${app}/startup.js must check eduReady`);
    assert.match(startup, /location\.protocol\s*!==\s*['"]file:['"]/, `${app}/startup.js must skip SW and manifest on file://`);

    for (const page of ['index.html', 'install.html']) {
      const html = await fs.readFile(path.join(app, page), 'utf8');
      const dom = new JSDOM(html);
      try {
        const csp = dom.window.document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || '';
        assert.ok(csp, `${app}/${page} must declare meta CSP`);
        const directives = Object.fromEntries(
          csp.split(';').map(part => part.trim()).filter(Boolean).map(part => {
            const [name, ...rest] = part.split(/\s+/);
            return [name.toLowerCase(), rest.join(' ')];
          })
        );
        assert.match(directives['script-src'] || '', /\bfile:/, `${app}/${page} script-src must allow file:`);
        assert.doesNotMatch(directives['connect-src'] || '', /\bfile:/, `${app}/${page} connect-src must never allow file:`);
        assert.match(directives['script-src-attr'] || '', /'none'/, `${app}/${page} must keep script-src-attr 'none'`);
      } finally {
        dom.window.close();
      }
    }

    for (const framePage of ['sandbox-frame.html', 'sandbox-file.html']) {
      const html = await fs.readFile(path.join(app, framePage), 'utf8');
      const dom = new JSDOM(html);
      try {
        const csp = dom.window.document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || '';
        assert.match(csp, /connect-src blob:;/, `${app}/${framePage} must allow only blob: connections (3D models inside books load from blob: URLs), never network or file:`);
        assert.match(csp, /script-src-attr 'none'/, `${app}/${framePage} must keep script-src-attr 'none'`);
        assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/, `${app}/${framePage} must never allow unsafe-inline scripts`);
        if (framePage === 'sandbox-file.html') {
          const script = dom.window.document.querySelector('script');
          assert.ok(script && !script.src, `${app}/sandbox-file.html must embed the trusted frame runtime`);
          const digest = crypto.createHash('sha256').update(script.textContent).digest('base64');
          assert.ok(csp.includes(`'sha256-${digest}'`), `${app}/sandbox-file.html CSP hash must match inline runtime`);
        }
      } finally {
        dom.window.close();
      }
    }
  }
});
