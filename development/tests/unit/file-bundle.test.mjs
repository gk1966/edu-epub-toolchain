import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { buildBundles } from '../../tools/build-file-bundle.mjs';

async function bundleFixture(run) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edu-bundle-regression-'));
  try {
    for (const app of ['ebook-reader', 'epub-creator']) {
      for (const directory of ['shared/i18n', 'i18n', 'shared/fonts', 'vendor']) await fs.mkdir(path.join(root, app, directory), { recursive: true });
      for (const directory of ['shared/i18n', 'i18n']) for (const lang of ['en', 'el']) await fs.writeFile(path.join(root, app, directory, lang + '.json'), '{}');
      for (const file of ['OpenDyslexic-Regular.otf', 'AtkinsonHyperlegible-Regular.ttf']) await fs.writeFile(path.join(root, app, 'shared/fonts', file), 'fixture');
      await fs.writeFile(path.join(root, app, 'shared/frame.js'), 'globalThis.frameFixture=true;');
      for (const stem of ['pdf', 'pdf.worker']) await fs.writeFile(path.join(root, app, 'vendor', stem + '.min.mjs'), 'const version="fixture";export {version};');
    }
    await run(root);
  } finally {
    assert.ok(path.resolve(root).startsWith(path.resolve(os.tmpdir()) + path.sep));
    await fs.rm(root, { recursive: true, force: true });
  }
}

test('Bundler preserves literal replacement tokens in embedded provider JSON', async () => {
  await bundleFixture(async root => {
    const literal = '$& $$ $\' $` <$10';
    await fs.writeFile(path.join(root, 'epub-creator/providers.json'), JSON.stringify({ literal }));
    await fs.writeFile(path.join(root, 'epub-creator/app.js'), 'import config from "./providers.json" with {type:"json"};\nglobalThis.providerFixture=config.literal;');
    const outputs = await buildBundles({ root, app: 'epub-creator' });
    const document = { currentScript: { src: 'file:///fixture/app.bundle.js' }, documentElement: { dataset: {} }, querySelectorAll: () => [] };
    const context = vm.createContext({ document, URL, location: { href: 'file:///fixture/' } });
    vm.runInContext(outputs['epub-creator/app.bundle.js'], context);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(context.providerFixture, literal);
    assert.equal(document.documentElement.dataset.eduReady, 'true');
  });
});

test('Bundler rejects a Reader entry that no longer matches its awaited initializer', async () => {
  await bundleFixture(async root => {
    await fs.writeFile(path.join(root, 'ebook-reader/app.js'), 'globalThis.initialised=false;');
    await assert.rejects(buildBundles({ root, app: 'ebook-reader' }), /Reader async entry was not found/);
  });
});

test('Reader readiness waits for initialization and clears a premature startup failure', async () => {
  await bundleFixture(async root => {
    await fs.writeFile(path.join(root, 'ebook-reader/app.js'), '(async function () {\nawait globalThis.startupGate;globalThis.initialised=true;\n})();');
    const outputs = await buildBundles({ root, app: 'ebook-reader' });
    let finishStartup, removed = false;
    const startupGate = new Promise(resolve => { finishStartup = resolve; });
    const document = { currentScript: { src: 'file:///fixture/app.bundle.js' }, documentElement: { dataset: {} }, querySelectorAll: selector => {
      assert.equal(selector, '[data-startup-failure]');
      return [{ remove() { removed = true; } }];
    } };
    const context = vm.createContext({ document, startupGate, URL, location: { href: 'file:///fixture/' } });
    vm.runInContext(outputs['ebook-reader/app.bundle.js'], context);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(document.documentElement.dataset.eduReady, undefined);
    finishStartup();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(context.initialised, true);
    assert.equal(document.documentElement.dataset.eduReady, 'true');
    assert.equal(removed, true);
  });
});

test('Reader classic bundles match their sources and parse without module support', async () => {
  const outputs = await buildBundles({ app: 'ebook-reader' });
  for (const [file, source] of Object.entries(outputs)) {
    assert.equal(await fs.readFile(file, 'utf8'), source, 'Bundle is stale: run npm run build:bundle (' + file + ')');
    if (file.endsWith('.js')) new vm.Script(source, { filename: file });
    assert.doesNotMatch(source, /import\.meta/);
  }
  const html = await fs.readFile('ebook-reader/index.html', 'utf8');
  assert.doesNotMatch(html, /type\s*=\s*["']?module/i);
  assert.match(html, /src="\.\/app\.bundle\.js"/);
  assert.match(await fs.readFile('ebook-reader/sandbox-frame.html', 'utf8'), /connect-src blob:;/);
  assert.doesNotMatch(await fs.readFile('ebook-reader/sandbox-frame.html', 'utf8'), /script-src[^;]*file:/);
  assert.match(html, /id="readerFrame"[^>]*src="about:blank"/);
});

test('Creator classic bundles match their sources and check:bundle fails when a source file changes', async () => {
  const outputs = await buildBundles({ app: 'epub-creator' });
  assert.ok(outputs['epub-creator/app.bundle.js']);
  for (const [file, source] of Object.entries(outputs)) {
    assert.equal(await fs.readFile(file, 'utf8'), source, 'Bundle is stale: run npm run build:bundle (' + file + ')');
    if (file.endsWith('.js')) new vm.Script(source, { filename: file });
    assert.doesNotMatch(source, /import\.meta/);
  }
  const html = await fs.readFile('epub-creator/index.html', 'utf8');
  assert.doesNotMatch(html, /type\s*=\s*["']?module/i);
  assert.match(html, /src="\.\/app\.bundle\.js"/);
  assert.match(html, /id="previewFrame"[^>]*src="about:blank"/);
  const frameHtml = await fs.readFile('epub-creator/sandbox-frame.html', 'utf8');
  assert.match(frameHtml, /connect-src blob:;/);
  assert.doesNotMatch(frameHtml, /script-src[^;]*file:/);

  // Verify check:bundle actually detects a modified source file in an isolated temp copy.
  await bundleFixture(async root => {
    await fs.writeFile(path.join(root, 'epub-creator/app.js'), 'globalThis.creatorFixture="v1";\n');
    await buildBundles({ write: true, root, app: 'epub-creator' });
    const toolPath = path.resolve('tools/build-file-bundle.mjs');
    const clean = await promisify(execFile)(process.execPath, [toolPath, '--check', '--app=epub-creator'], { cwd: root, windowsHide: true });
    assert.match(clean.stdout, /Verified 3 classic runtime artifacts/);
    await fs.writeFile(path.join(root, 'epub-creator/app.js'), 'globalThis.creatorFixture="v2";\n');
    await assert.rejects(
      promisify(execFile)(process.execPath, [toolPath, '--check', '--app=epub-creator'], { cwd: root, windowsHide: true }),
      err => /Bundle is stale: run npm run build:bundle \(epub-creator\/app\.bundle\.js\)/.test(String(err.stderr || err.message))
    );
  });
});
