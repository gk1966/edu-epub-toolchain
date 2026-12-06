import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
test('offline shell precaches every browser import and i18n/font resource and excludes API traffic',async()=>{
  const source=await fs.readFile('epub-creator/service-worker.js','utf8');const list=JSON.parse(source.match(/const APP_SHELL = (\[[\s\S]*?\]);/)[1]);
  for(const file of list)if(file!=='./')await fs.access('epub-creator/'+file.slice(2));
  for(const file of ['app.js','creator-ui.js',...list.filter(f=>f.startsWith('./shared/')&&f.endsWith('.js')).map(f=>f.slice(2))]){
    const code=await fs.readFile('epub-creator/'+file,'utf8');
    for(const match of code.matchAll(/from ['"](\.\.?\/[^'"]+)['"]/g)){const path=new URL(match[1],new URL(file,'https://local/')).pathname.slice(1);assert.ok(list.includes('./'+path),path);}
  }
  for(const file of ['shared/i18n/en.json','shared/i18n/el.json','i18n/en.json','i18n/el.json','shared/fonts/OpenDyslexic-Regular.otf'])assert.ok(list.includes('./'+file));
  const listeners={};vm.runInNewContext(source,{self:{addEventListener:(name,fn)=>{listeners[name]=fn;},location:{origin:'http://127.0.0.1:4184'},registration:{scope:'http://127.0.0.1:4184/'}},URL});
  for(const url of ['http://127.0.0.1:4184/api/ai-proxy/groq/models','https://api.groq.com/openai/v1/models','http://127.0.0.1:4184/private-book.epub']){
    let intercepted=false;listeners.fetch({request:{method:'GET',url},respondWith:()=>{intercepted=true;}});assert.equal(intercepted,false,url);
  }
});
