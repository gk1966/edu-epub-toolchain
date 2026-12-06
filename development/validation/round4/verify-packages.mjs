// Release diagnostic: verify and safely extract the three round-4 archives.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import JSZip from 'jszip';
import { JSDOM } from 'jsdom';

const expectedEpub = 'f55567506b05992fc089f73c025e32febc999bcee710367deef8699372bdebab';
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const releases = [['epub-creator', '0.6.0'], ['ebook-reader', '1.2.0'], ['sp-hybridization', '1.1.0']];
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edu-round4-release-'));
const manifest = await fs.readFile('dist/SHA256SUMS.txt', 'utf8');
const artifacts = [];
for (const [app, version] of releases) {
  const file = `${app}-v${version}.zip`;
  const bytes = await fs.readFile(path.join('dist', file));
  assert.ok(manifest.includes(`${sha(bytes)}  ${file}`));
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
  let sourceFilesCompared = 0;
  for (const entry of Object.values(zip.files).filter(entry => !entry.dir)) {
    const target = path.resolve(root, entry.name);
    assert.ok(target.startsWith(root + path.sep), `Unsafe archive entry: ${entry.name}`);
    const contents = await entry.async('nodebuffer');
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, contents);
    // The packager removes the development test command from package.json.
    if (entry.name === `${app}/package.json`) continue;
    let source = entry.name;
    if (source.startsWith(`${app}/article-support/`)) source = source.slice(app.length + 1);
    else if (source === `${app}/RELEASE_VALIDATION.md` || source.startsWith(`${app}/validation/`)) source = source.slice(app.length + 1);
    assert.ok(contents.equals(await fs.readFile(source)), `Archive/source mismatch: ${entry.name}`);
    sourceFilesCompared++;
  }
  const result = { file, sha256: sha(bytes), entries: Object.keys(zip.files).length, sourceFilesCompared };
  if (app !== 'sp-hybridization') {
    const dom = new JSDOM(await fs.readFile(path.join(root, app, 'index.html'), 'utf8'));
    const scripts = [...dom.window.document.scripts];
    assert.equal(scripts.some(script => script.type.toLowerCase() === 'module'), false, `${app}: ES module in index.html`);
    const urls = scripts.map(script => script.getAttribute('src')).filter(Boolean).map(url => url.replace(/^\.\//, ''));
    const appBundle = await fs.readFile(path.join(root, app, 'app.bundle.js'), 'utf8');
    assert.ok(urls.includes('app.bundle.js'), `${app}: app.bundle.js is not loaded`);
    assert.match(appBundle, /loadClassicScript\(['"]\.\/fonts\.bundle\.js['"]\)/, `${app}: embedded font loader is missing`);
    for (const name of ['app.bundle.js', 'fonts.bundle.js']) {
      new vm.Script(await fs.readFile(path.join(root, app, name), 'utf8'), { filename: `${app}/${name}` });
    }
    await fs.access(path.join(root, app, 'sandbox-file.html'));
    result.classicBundles = ['app.bundle.js', 'fonts.bundle.js'];
    result.moduleScripts = 0;
    dom.window.close();
  }
  const epub = app === 'ebook-reader' ? 'demo-sp-hybridization-v1.1.0.epub' : app === 'sp-hybridization' ? 'dist/demo-sp-hybridization-v1.1.0.epub' : null;
  if (epub) {
    result.epubSha256 = sha(await fs.readFile(path.join(root, app, epub)));
    assert.equal(result.epubSha256, expectedEpub);
  }
  artifacts.push(result);
}
const report = { root, artifacts };
await fs.writeFile(process.argv[2], JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
