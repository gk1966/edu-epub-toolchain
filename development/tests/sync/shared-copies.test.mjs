import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
test('standalone copies match shared source byte for byte',()=>{const result=spawnSync(process.execPath,['tools/sync-shared.mjs','--check'],{encoding:'utf8'});assert.equal(result.status,0,result.stdout+result.stderr);});
