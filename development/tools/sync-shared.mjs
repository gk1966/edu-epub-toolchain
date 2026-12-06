import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
const check = process.argv.includes('--check');
const source = path.resolve('shared');
async function files(dir, prefix='') {
  const result=[];
  for(const entry of await fs.readdir(dir,{withFileTypes:true})) {
    const name=prefix+entry.name;
    if(entry.isDirectory()) result.push(...await files(path.join(dir,entry.name),name+'/'));
    else result.push(name);
  }
  return result.sort();
}
const excludedByApp={
  'epub-creator':new Set([
    'fonts/AtkinsonHyperlegible-Regular.ttf',
    'fonts/Atkinson-PROVENANCE.json',
    'fonts/OFL-Atkinson.txt'
  ])
};
const names=await files(source);
const manifest={};
for(const name of names)manifest[name]=crypto.createHash('sha256').update(await fs.readFile(path.join(source,name))).digest('hex');
let mismatch=false;
for(const app of ['epub-creator','ebook-reader']) {
  try {await fs.access(app);}catch{continue;}
  const excluded=excludedByApp[app]||new Set();
  const appNames=names.filter(name=>!excluded.has(name));
  const appManifest=Object.fromEntries(appNames.map(name=>[name,manifest[name]]));
  const target=path.resolve(app,'shared');
  if(!target.startsWith(path.resolve(app)+path.sep))throw new Error('Invalid sync destination');
  if(!check)await fs.mkdir(target,{recursive:true});
  for(const name of appNames){
    const original=await fs.readFile(path.join(source,name));
    const header=name.endsWith('.css')?'/* GENERATED COPY — edit app/shared/ and run npm run sync-shared */\n':'// GENERATED COPY — edit app/shared/ and run npm run sync-shared\n';
    const expected=/\.(?:js|css)$/.test(name)?Buffer.concat([Buffer.from(header),original]):original;
    if(check){try{if(!expected.equals(await fs.readFile(path.join(target,name))))mismatch=true;}catch{mismatch=true;}}
    else{await fs.mkdir(path.dirname(path.join(target,name)),{recursive:true});await fs.writeFile(path.join(target,name),expected);}
  }
  if(check){try{
    const actual=await files(target);
    if(JSON.stringify(actual.filter(n=>n!=='SYNCED_FROM.json'))!==JSON.stringify(appNames))mismatch=true;
    if(JSON.stringify(JSON.parse(await fs.readFile(path.join(target,'SYNCED_FROM.json'),'utf8')))!==JSON.stringify(appManifest))mismatch=true;
  }catch{mismatch=true;}}
  else{
    for(const stale of (await files(target)).filter(n=>n!=='SYNCED_FROM.json'&&!appNames.includes(n)))await fs.unlink(path.join(target,stale));
    await fs.writeFile(path.join(target,'SYNCED_FROM.json'),JSON.stringify(appManifest,null,2)+'\n');
  }
}
if(mismatch){console.error('Shared modules differ. Run npm run sync-shared.');process.exitCode=1;}
else console.log(check?'Shared modules match.':'Shared modules synchronised.');
