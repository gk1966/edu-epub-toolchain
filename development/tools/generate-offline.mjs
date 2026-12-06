import fs from 'node:fs/promises';
import path from 'node:path';
async function walk(dir,prefix=''){const result=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){if(e.isDirectory())result.push(...await walk(path.join(dir,e.name),prefix+e.name+'/'));else result.push(prefix+e.name);}return result;}
const shared=(await walk('epub-creator/shared')).filter(n=>/\.(?:js|json|css|ttf|woff2)$/.test(n)).map(n=>'./shared/'+n);
const shell=['./','./index.html','./styles.css','./app.js','./creator-ui.js','./startup.js','./install.html','./install.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./vendor/jszip.min.js','./vendor/mammoth.browser.min.js','./vendor/marked.umd.js','./i18n/en.json','./i18n/el.json',...shared];
const source=`const CACHE_NAME = 'edu-epub-creator-v7-0.6.0';
const APP_SHELL = ${JSON.stringify(shell,null,2)};
self.addEventListener('install', event => {event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate', event => {event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('edu-epub-creator-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch', event => {
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  const relative='./'+url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if(!APP_SHELL.includes(relative)||url.search)return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
    const cached=await cache.match(event.request);if(cached)return cached;
    const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response;
  }));
});
`;
await fs.writeFile('epub-creator/service-worker.js',source);
