import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
for(const name of ['static-smoke-test','preview-security-test'])test('preserved legacy regression suite: '+name,()=>{const result=spawnSync(process.execPath,[`epub-creator/tools/${name}.cjs`],{encoding:'utf8'});assert.equal(result.status,0,result.stdout+result.stderr);});
