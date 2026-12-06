import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const before = JSON.parse((await fs.readFile('validation/round4/sp-before.json', 'utf8')).replace(/^\uFEFF/, ''));
const current = (await fs.readdir('sp-hybridization', { recursive: true, withFileTypes: true })).filter(file => file.isFile());
assert.equal(current.length, before.length, 'sp file count changed');
const changes = [];
for (const file of before) {
  const actual = crypto.createHash('sha256').update(await fs.readFile(file.path)).digest('hex');
  if (actual !== file.sha256) changes.push(file.path);
}
const result = { files: before.length, changed: changes.length, changes };
await fs.writeFile('validation/round4/sp-integrity.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
assert.equal(changes.length, 0, 'sp file bytes changed');
