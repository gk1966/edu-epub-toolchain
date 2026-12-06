import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const excluded=new Set(['node_modules','.git','.npm-cache','.release-check','dist']);
async function files(dir='.'){
  const out=[];
  for(const entry of await fs.readdir(dir,{withFileTypes:true})){
    if(excluded.has(entry.name))continue;
    const file=path.join(dir,entry.name);
    if(entry.isDirectory())out.push(...await files(file));
    else if(/\.(md|cmd|json|cff|html|js|cjs)$/i.test(file))out.push(file);
  }
  return out;
}
const obsoleteVersion=/Node(?:\.js)?[\s*`]*(?:v|LTS[\s*`]*)?(?:1\d|20|21)\b/i;
test('project documents, UI and launchers have no obsolete Node requirement',async()=>{
  const obsolete=[];
  for(const file of await files()){
    const text=await fs.readFile(file,'utf8');
    const lines=text.split(/\r?\n/).filter(line=>!(path.basename(file)==='MANUAL_TEST_CHECKLIST.md' && /^\| A2\s*\|/.test(line)));
    if(lines.some(line=>obsoleteVersion.test(line)))obsolete.push(file);
    if(/(?:^|[\\/])package(?:-lock)?\.json$/.test(file)){
      const pkg=JSON.parse(text);
      const engine=pkg.engines?.node ?? pkg.packages?.['']?.engines?.node;
      if(engine && engine!=='>=22')obsolete.push(file+': engines.node');
    }
  }
  assert.deepEqual(obsolete,[]);
});
test('obsolete Node detection covers older major versions and v-prefixed requirements',()=>{
  for(const text of ['Node 18+','Node.js 20','Node v16','Node.js LTS 21'])assert.ok(obsoleteVersion.test(text),text);
  assert.equal(obsoleteVersion.test('Node.js 22 LTS or newer'),false);
});
test('Node 22 minimum is enforced by packages, launchers and version selector',async()=>{
  assert.equal((await fs.readFile('.nvmrc','utf8')).trim(),'22');
  for(const dir of ['.','epub-creator','ebook-reader','sp-hybridization']){
    const pkg=JSON.parse(await fs.readFile(path.join(dir,'package.json'),'utf8'));
    assert.equal(pkg.engines.node,'>=22',dir);
  }
  for(const app of ['epub-creator','ebook-reader']){
    const cmd=await fs.readFile(app+'/start-windows.cmd','utf8');
    assert.match(cmd,/process\.versions\.node/);assert.match(cmd,/>= 22/);assert.match(cmd,/if errorlevel 1/);
  }
});
