const CACHE_NAME = 'edu-ebook-reader-v30-1.2.0';
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./app.bundle.js",
  "./fonts.bundle.js",
  "./shared/file-mode.js",
  "./sandbox-frame.html",
  "./shared/frame.js",
  "./shared/frame-client.js",
  "./shared/vendor/purify.es.mjs",
  "./shared/vendor/DOMPurify-PROVENANCE.json",
  "./shared/vendor/DOMPurify-LICENSE.txt",
  "./reader-ui.js",
  "./reader-ui.css",
  "./reader-dom.js",
  "./navigation.js",
  "./startup.js",
  "./install.html",
  "./install.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./vendor/jszip.min.js",
  "./vendor/pdf.classic.js",
  "./vendor/pdf.worker.classic.js",
  "./demo-sp-hybridization-v1.1.0.epub",
  "./i18n/en.json",
  "./i18n/el.json",
  "./shared/a11y-settings.css",
  "./shared/a11y-settings.js",
  "./shared/ai-providers.js",
  "./shared/consent.js",
  "./shared/dialog.js",
  "./shared/fonts/AtkinsonHyperlegible-Regular.ttf",
  "./shared/fonts/OpenDyslexic-Regular.otf",
  "./shared/fonts/OFL.txt",
  "./shared/fonts/OFL-Atkinson.txt",
  "./shared/fonts/Atkinson-PROVENANCE.json",
  "./shared/fonts/PROVENANCE.json",
  "./shared/i18n/el.json",
  "./shared/i18n/en.json",
  "./shared/i18n.js",
  "./shared/key-storage.js",
  "./shared/provider-wizard.js",
  "./shared/providers.config.json",
  "./shared/sanitize.js",
  "./shared/settings-panel.js",
  "./shared/SYNCED_FROM.json",
  "./shared/tts.js",
  "./shared/wizard.js"
];
self.addEventListener('install', event => {event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate', event => {event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('edu-ebook-reader-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch', event => {
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  const relative='./'+url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if(!APP_SHELL.includes(relative)||(url.search&&relative!=='./sandbox-frame.html'))return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
    const cached=await cache.match(relative==='./sandbox-frame.html'?new URL(relative,self.registration.scope).href:event.request);if(cached)return cached;
    const response=await fetch(event.request);if(response.ok)await cache.put(relative==='./sandbox-frame.html'?new URL(relative,self.registration.scope).href:event.request,response.clone());return response;
  }));
});
