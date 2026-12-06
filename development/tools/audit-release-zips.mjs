import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { releases } from './release-check.mjs';

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const sums = await fs.readFile('dist/SHA256SUMS.txt', 'utf8');
const report = [];
for (const { dir, version } of releases) {
  const file = `${dir}-v${version}.zip`;
  const bytes = await fs.readFile(path.join('dist', file));
  const digest = sha(bytes);
  assert.ok(sums.includes(`${digest}  ${file}`), `Checksum mismatch: ${file}`);
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
  const names = Object.keys(zip.files);
  const forbidden = /(?:^|\/)(?:node_modules|\.npm-cache|\.release-check)(?:\/|$)|(?:^|\/)IMPLEMENTATION_|validation\/(?:s4-|s6-|ace-s6|epubcheck-s6|archive-round1\/)|fix1-cmp\.sh/;
  assert.deepEqual(names.filter(name => forbidden.test(name)), [], `Development residue in ${file}`);
  for (const relative of ['RELEASE_VALIDATION.md', 'validation/round2/epubcheck.json', 'validation/round2/ace-summary.json']) {
    const entry = zip.file(`${dir}/${relative}`);
    assert.ok(entry, `Missing ${relative}: ${file}`);
    assert.ok((await entry.async('nodebuffer')).equals(await fs.readFile(relative)), `Stale ${relative}: ${file}`);
  }
  const validations = names.filter(name => name.includes('/validation/'));
  assert.equal(validations.length, 2, `Only the current two validator summaries belong in ${file}`);
  const epub = dir === 'ebook-reader' ? 'demo-sp-hybridization-v1.1.0.epub' : dir === 'sp-hybridization' ? 'dist/demo-sp-hybridization-v1.1.0.epub' : null;
  if (epub) assert.ok((await zip.file(`${dir}/${epub}`).async('nodebuffer')).equals(await fs.readFile('sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub')), `Stale EPUB: ${file}`);
  report.push({ file, sha256: digest, bytes: bytes.length, modifiedUtc: (await fs.stat(path.join('dist', file))).mtime.toISOString(), files: names.length, forbiddenEntries: 0, entries: names });
}
const output = process.argv[2];
if (output) await fs.writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report.map(({ entries, ...summary }) => summary), null, 2));
