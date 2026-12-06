import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import { shortcutAction,nextPosition } from '../../ebook-reader/navigation.js';
import { dictionaries } from '../helpers/environment.mjs';
import { createServer } from '../../ebook-reader/server.js';
test('Reader position bounds, modifier shortcuts and input exclusions',()=>{
 assert.equal(nextPosition(-5,12),0);assert.equal(nextPosition(99,12),11);assert.equal(nextPosition(5,12),5);assert.equal(nextPosition(0,0),0);
 for(const [key,expected]of [['o','open'],['f','search'],['t','toc'],['b','bookmark'],['m','bookmarks'],['ArrowLeft','previous'],['ArrowRight','next']])assert.equal(shortcutAction({key,altKey:true}),expected);
 assert.equal(shortcutAction({key:'?'}),'help');assert.equal(shortcutAction({key:'?',ctrlKey:true}),null);assert.equal(shortcutAction({key:'ArrowRight',target:{matches:()=>true}}),null);
 assert.equal(shortcutAction({key:'ArrowRight',target:{closest:s=>s.includes('canvas')?{}:null}}),null);
});
test('Reader Alt shortcuts use the physical key and work with a Greek keyboard layout',()=>{
 for(const [code,key,expected]of [['KeyO','ο','open'],['KeyF','φ','search'],['KeyT','τ','toc'],['KeyB','β','bookmark'],['KeyM','μ','bookmarks'],['ArrowLeft','ArrowLeft','previous'],['ArrowRight','ArrowRight','next']])assert.equal(shortcutAction({code,key,altKey:true}),expected,code);
 assert.equal(shortcutAction({code:'Digit1',key:'1',altKey:true}),null);assert.equal(shortcutAction({code:'KeyQ',key:'o',altKey:true}),null,'a present code wins over a remapped key');
 assert.equal(shortcutAction({code:'KeyO',key:'ο',altKey:true,ctrlKey:true}),null);
});
test('Reader dictionaries have matching keys and interpolation placeholders',async()=>{
 const {en,el}=await dictionaries('ebook-reader/i18n');assert.deepEqual(Object.keys(en).sort(),Object.keys(el).sort());for(const key of Object.keys(en)){assert.ok(en[key]&&el[key],key);assert.deepEqual(en[key].match(/\{\w+\}/g)||[],el[key].match(/\{\w+\}/g)||[],key);}
});
test('Reader local server serves correct modules, blocks malformed URLs and serves the new sample',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{for(const file of ['app.js','reader-ui.js','shared/providers.config.json','vendor/pdf.min.mjs','demo-sp-hybridization-v1.1.0.epub']){const r=await fetch(base+'/'+file);assert.equal(r.status,200,file);assert.ok(r.headers.get('Content-Security-Policy'));}assert.equal((await fetch(base+'/%E0%A4%A')).status,400);assert.equal((await fetch(base+'/api/ai-proxy/evil/complete',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:'{}'})).status,403);}finally{await new Promise(r=>server.close(r));}
});
test('Reader offline shell includes all module, font and language dependencies',async()=>{
 const sw=await fs.readFile('ebook-reader/service-worker.js','utf8');const list=JSON.parse(sw.match(/const APP_SHELL = (\[[\s\S]*?\]);/)[1]);for(const file of list)if(file!=='./')await fs.access('ebook-reader/'+file.slice(2));
 for(const file of ['app.js','reader-ui.js','reader-dom.js','navigation.js']){const s=await fs.readFile('ebook-reader/'+file,'utf8');for(const m of s.matchAll(/from ['"]\.\/([^'"]+)['"]/g))assert.ok(list.includes('./'+m[1]),m[1]);}assert.match(sw,/pathname.startsWith\('\/api\/'\)/);assert.match(sw,/url.search/);
});
