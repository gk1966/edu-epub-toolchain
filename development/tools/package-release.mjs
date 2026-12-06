import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import JSZip from 'jszip';
import { checkRelease, releases } from './release-check.mjs';
import { scanBuffer } from './scan-secrets.mjs';

const stamp = new Date('2026-12-05T00:00:00Z');
const omitted = new Set(['node_modules', '.git', '.npm-cache', '.release-check', 'tests', 'tools', '.DS_Store', 'Thumbs.db', 'fix1-cmp.sh', 'archive-round1']);
export async function collectFiles(root, prefix = '') {
  const files = [];
  for (const entry of await fs.readdir(root, { withFileTypes: true })) {
    if (omitted.has(entry.name) || /^IMPLEMENTATION_|^(?:\.env(?:\.|$)|\.gitignore$)|\.(?:log|bak|tmp)$/i.test(entry.name)) continue;
    const name = prefix + entry.name;
    if (entry.isSymbolicLink()) throw new Error('Cannot package a symlink: ' + name);
    if (entry.isDirectory()) files.push(...await collectFiles(path.join(root, entry.name), name + '/'));
    else if (entry.isFile()) files.push(name);
  }
  return files.sort();
}
export async function packageRelease({ root = '.', output = 'dist' } = {}) {
  await checkRelease(root);
  const destination = path.resolve(root, output);
  const workspace = path.resolve(root);
  if (![workspace, path.resolve(os.tmpdir())].some(base => destination.startsWith(base + path.sep))) throw new Error('Release output must stay inside workspace or system temporary directory');
  const artifacts = [];
  // Build and inspect all archives in memory before writing any release output.
  for (const release of releases) {
    const zip = new JSZip();
    const files = (await collectFiles(path.join(root, release.dir))).filter(file => release.dir !== 'ebook-reader' || !/^vendor\/pdf(?:\.worker)?\.min\.mjs$/.test(file));
    for (const file of files) {
      let bytes = await fs.readFile(path.join(root, release.dir, file));
      if (file === 'package.json') {
        const pkg = JSON.parse(bytes);
        if (pkg.scripts) delete pkg.scripts.test; // Tests belong to the development workspace.
        bytes = Buffer.from(JSON.stringify(pkg, null, 2) + '\n');
      }
      zip.file(`${release.dir}/${file}`, bytes, { date: stamp, createFolders: false });
    }
    for (const file of await collectFiles(path.join(root, 'article-support'))) {
      zip.file(`${release.dir}/article-support/${file}`, await fs.readFile(path.join(root, 'article-support', file)), { date: stamp, createFolders: false });
    }
    for (const file of ['RELEASE_VALIDATION.md', 'validation/round2/epubcheck.json', 'validation/round2/ace-summary.json']) {
      try { zip.file(`${release.dir}/${file}`, await fs.readFile(path.join(root, file)), { date: stamp, createFolders: false }); }
      catch (error) { if (file === 'RELEASE_VALIDATION.md' || error.code !== 'ENOENT') throw error; }
    }
    const bytes = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 }, platform: 'DOS' });
    const name = `${release.dir}-v${release.version}.zip`;
    const scan = await scanBuffer(bytes, name);
    if (scan.findings.length) throw new Error('Secret scan failed: ' + JSON.stringify(scan.findings));
    artifacts.push({ name, bytes, sha256: crypto.createHash('sha256').update(bytes).digest('hex'), files: Object.keys(zip.files).length });
  }
  await fs.mkdir(destination, { recursive: true });
  for (const artifact of artifacts) await fs.writeFile(path.join(destination, artifact.name), artifact.bytes);
  await fs.writeFile(path.join(destination, 'SHA256SUMS.txt'), artifacts.map(a => `${a.sha256}  ${a.name}`).join('\n') + '\n');
  return artifacts.map(({ bytes, ...artifact }) => ({ ...artifact, size: bytes.length }));
}
/**
 * Test-count placeholders ([N] passed, [F] failed, [M] DOM tests) are written into the article-support
 * texts while a round is in progress. A real release must not ship them, so `npm run package` refuses
 * to write archives until they are replaced with the numbers of the final run (see RELEASE_VALIDATION.md).
 * The unit tests call packageRelease() directly and are not affected.
 */
export const COUNT_PLACEHOLDER = /\[(?:N|F|M)\]/;
export async function findCountPlaceholders(root = '.') {
  const found = [];
  for (const file of ['RELEASE_VALIDATION.md', ...(await collectFiles(path.join(root, 'article-support'))).map(name => `article-support/${name}`)]) {
    if (!file.endsWith('.md')) continue;
    const lines = (await fs.readFile(path.join(root, file), 'utf8')).split(/\r?\n/);
    lines.forEach((line, index) => { if (COUNT_PLACEHOLDER.test(line)) found.push(`${file}:${index + 1}`); });
  }
  return found;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const placeholders = await findCountPlaceholders();
  if (placeholders.length) throw new Error('Fill in the final test counts ([N]/[F]/[M]) before packaging: ' + placeholders.join(', '));
  console.log(JSON.stringify(await packageRelease(), null, 2));
}
