import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// tests/index.js imports the complete suite into one realm. Browser protocol is
// fixed at module evaluation, so isolate file:// cases from the HTTP fixtures.
test('isolated file:// provider, key storage, embedded data and CSP regressions', async () => {
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const { stdout, stderr } = await promisify(execFile)(process.execPath, ['--test', '--test-reporter=spec', 'tests/helpers/file-mode-cases.mjs'], { env, windowsHide: true, timeout: 30000 });
  assert.match(stdout, /tests 5/); assert.match(stdout, /fail 0/); assert.equal(stderr, '');
});
