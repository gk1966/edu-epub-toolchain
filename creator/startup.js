// Classic startup fallback; no modules or local fetch.
(function(){
window.__eduShowStartupFailure=function(){
 if(document.querySelector('[data-startup-failure]'))return;
 const alert=document.createElement('div');alert.dataset.startupFailure='';alert.setAttribute('role','alert');
 const texts={en:'The app could not start. Use a current Edge, Chrome or Firefox with JavaScript enabled. Re-extract the complete ZIP. If it still does not start, use start-windows.cmd.',el:'Η εφαρμογή δεν μπόρεσε να ξεκινήσει. Χρησιμοποιήστε πρόσφατο Edge, Chrome ή Firefox με ενεργή JavaScript. Αποσυμπιέστε ολόκληρο το ZIP. Αν πάλι δεν ξεκινά, χρησιμοποιήστε το start-windows.cmd.'};
 for(const lang of ['en','el']){const p=document.createElement('p');p.lang=lang;p.textContent=texts[lang];alert.append(p);}document.body.prepend(alert);
};
if(document.querySelector('script[src$="app.bundle.js"]'))setTimeout(()=>{if(document.documentElement.dataset.eduReady!=='true')window.__eduShowStartupFailure();},20000);
if(location.protocol!=='file:'){const link=document.createElement('link');link.rel='manifest';link.href='./manifest.webmanifest';document.head.append(link);}
if('serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:')window.addEventListener('load',()=>{navigator.serviceWorker.register('./service-worker.js').catch(()=>{});});
})();
