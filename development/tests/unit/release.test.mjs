import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import JSZip from 'jszip';
import { JSDOM } from 'jsdom';
import { packageRelease } from '../../tools/package-release.mjs';
import { checkRelease } from '../../tools/release-check.mjs';
import { scanText, scanBuffer } from '../../tools/scan-secrets.mjs';
import { readerEnvironment } from '../helpers/reader-environment.mjs';
import { createServer } from '../../epub-creator/server.js';

test('release versions, licences, machine metadata and HTML language bindings are consistent', async () => {
  assert.equal((await checkRelease()).length, 3);
});

test('Reader search submission announces its purpose in both interface languages', async () => {
  const ctx = await readerEnvironment();
  try {
    assert.equal(ctx.api.els.searchButton.textContent, 'Search');
    ctx.api.setLanguage('el');
    assert.equal(ctx.api.els.searchButton.textContent, 'Αναζήτηση');
  } finally { ctx.close(); }
});

test('secret scanner detects credentials inside nested ZIP/EPUB and reports no secret values', async () => {
  const secret = 'AIza' + 'x'.repeat(35);
  const secret2 = 'gsk_' + 'y'.repeat(40);
  const inner = new JSZip(); inner.file('chapter.xhtml', `<p>${secret}</p>`);
  const outer = new JSZip(); outer.file('book.epub', await inner.generateAsync({ type: 'nodebuffer' }));
  outer.file('settings.js', `const api_key = "${secret2}";`);
  const result = await scanBuffer(await outer.generateAsync({ type: 'nodebuffer' }), 'release.zip');
  assert.equal(result.archives, 2);
  assert.ok(result.findings.some(f => f.file === 'release.zip!book.epub!chapter.xhtml' && f.rule === 'Google API key'));
  assert.ok(result.findings.some(f => f.rule === 'Groq API key'));
  assert.ok(!JSON.stringify(result).includes(secret));
  assert.equal(scanText('const apiKey = ""; const sample = "sk-test-LEAKCHECK-123";').length, 0);
});

test('malformed proxy payloads return 400 and never call a provider', async () => {
  let calls = 0;
  const server = createServer({ fetchImpl: async () => { calls++; return Response.json({}); } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const body of ['null', '[]', '1', '"text"', '{']) {
      const response = await fetch(base + '/api/ai-proxy/groq/complete', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body });
      assert.equal(response.status, 400, body);
    }
    assert.equal(calls, 0);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

test('three ZIPs are reproducible, contain no credentials/dev files and run as isolated folders', async () => {
  const workspace = path.resolve(os.tmpdir());
  const temporary = await fs.mkdtemp(path.join(workspace, 'edu-release-test-'));
  try {
    const output = path.join(temporary, 'dist');
    const first = await packageRelease({ output });
    const second = await packageRelease({ output });
    assert.equal(first.length, 3);
    assert.deepEqual(first, second);
    for (const artifact of first) {
      const zip = await JSZip.loadAsync(await fs.readFile(path.join(temporary, 'dist', artifact.name)), { checkCRC32: true });
      const names = Object.keys(zip.files);
      assert.equal(names.filter(n => /(?:^|\/)(?:node_modules|tests|tools|\.npm-cache|\.release-check)(?:\/|$)|(?:^|\/)IMPLEMENTATION_|validation\/(?:s4-|s6-|epubcheck-s6|ace-s6|archive-round1\/)|fix1-cmp\.sh|\.env(?:\.|$)|\.log$/.test(n)).length, 0);
      const app = names[0].split('/')[0];
      for (const required of ['index.html', '.zenodo.json', 'CITATION.cff', 'LICENSE', 'article-support/README.md']) assert.ok(zip.file(app + '/' + required), required);
      const extracted = path.join(temporary, 'extracted');
      for (const entry of Object.values(zip.files).filter(f => !f.dir)) {
        const target = path.resolve(extracted, entry.name);
        assert.ok(target.startsWith(path.resolve(extracted) + path.sep));
        await fs.mkdir(path.dirname(target), { recursive: true });
        await fs.writeFile(target, await entry.async('nodebuffer'));
      }
      const appRoot = path.join(extracted, app);
      const html = new JSDOM(await fs.readFile(path.join(appRoot, 'index.html'), 'utf8'));
      for (const el of html.window.document.querySelectorAll('script[src],link[href],a[href]')) {
        const file = el.getAttribute('src') || el.getAttribute('href');
        if (/^(?:https?:|#)/.test(file)) continue;
        await fs.access(path.resolve(appRoot, file.split('#')[0]));
      }
      html.window.close();
      if (app === 'sp-hybridization') continue;
      // Import from an extracted package with no parent shared directory or dependencies.
      const { createServer: isolatedServer } = await import(pathToFileURL(path.join(appRoot, 'server.js')).href);
      const server = isolatedServer();
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
      try {
        const base = `http://127.0.0.1:${server.address().port}`;
        const sw = await fs.readFile(path.join(appRoot, 'service-worker.js'), 'utf8');
        const shell = JSON.parse(sw.match(/const APP_SHELL = (\[[\s\S]*?\]);/)[1]);
        for (const file of shell) assert.equal((await fetch(base + '/' + file.replace(/^\.\//, ''))).status, 200, app + '/' + file);
        const pkg = JSON.parse(await fs.readFile(path.join(appRoot, 'package.json'), 'utf8'));
        assert.equal(pkg.scripts.test, undefined);
      } finally { await new Promise(resolve => server.close(resolve)); }
    }
    // Detect drift in the integrity manifest itself, without modifying any shipped module.
    const manifest = 'ebook-reader/shared/SYNCED_FROM.json';
    const original = await fs.readFile(manifest);
    try {
      await fs.writeFile(manifest, '{}');
      assert.throws(() => execFileSync(process.execPath, ['tools/sync-shared.mjs', '--check'], { stdio: 'pipe' }));
    } finally { await fs.writeFile(manifest, original); }
  } finally {
    const resolved = path.resolve(temporary);
    if (!resolved.startsWith(workspace + path.sep)) throw new Error('Invalid test cleanup target');
    await fs.rm(resolved, { recursive: true, force: true });
  }
});
