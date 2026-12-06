import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const RUNNER = path.resolve('tools/test-file-mode.mjs');

test('real headless browser opens Reader and Creator from file:// with zero errors', t => {
  const result = spawnSync(process.execPath, [RUNNER], {
    encoding: 'utf8',
    timeout: 240000,
    windowsHide: true,
    env: process.env
  });

  if (result.error) throw result.error;
  assert.equal(
    result.status,
    0,
    `tools/test-file-mode.mjs exited with code ${result.status}\nSTDERR:\n${result.stderr}\nSTDOUT:\n${result.stdout}`
  );

  const summary = JSON.parse(result.stdout);
  if (summary.skipped) {
    t.skip(summary.reason || 'No headless browser installed');
    return;
  }

  const chromiumRan = summary.chromium && summary.chromium.skipped === false;
  const firefoxRan = summary.firefox && summary.firefox.skipped === false;
  assert.ok(chromiumRan || firefoxRan, 'At least one real browser must execute when not skipped');

  if (chromiumRan) {
    assert.ok(summary.chromium.checksCount >= 20, `Expected comprehensive Chromium checks (got ${summary.chromium.checksCount})`);
    for (const [metric, count] of Object.entries(summary.chromium.errors || {})) {
      assert.equal(count, 0, `Chromium reported non-zero ${metric}: ${count}`);
    }
  }
  if (firefoxRan) {
    assert.ok(summary.firefox.checksCount >= 18, `Expected comprehensive Firefox checks (got ${summary.firefox.checksCount})`);
    assert.deepEqual(summary.firefox.errors, [], 'Firefox reported errors');
  }
});

test('explicit invalid CHROME_PATH or FIREFOX_PATH exits with failure instead of skipping', () => {
  const badChrome = spawnSync(process.execPath, [RUNNER], {
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true,
    env: { ...process.env, CHROME_PATH: '__nonexistent_chrome_executable__' }
  });
  if (badChrome.error) throw badChrome.error;
  assert.equal(badChrome.status, 1, 'Invalid CHROME_PATH must exit with code 1');
  assert.match(badChrome.stderr, /CHROME_PATH/, 'Invalid CHROME_PATH must explain the error');

  const badFirefox = spawnSync(process.execPath, [RUNNER, '--firefox'], {
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true,
    env: { ...process.env, FIREFOX_PATH: '__nonexistent_firefox_executable__' }
  });
  if (badFirefox.error) throw badFirefox.error;
  assert.equal(badFirefox.status, 1, 'Invalid FIREFOX_PATH must exit with code 1');
  assert.match(badFirefox.stderr, /FIREFOX_PATH/, 'Invalid FIREFOX_PATH must explain the error');
});
