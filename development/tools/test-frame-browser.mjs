// Optional real-browser security regression. Uses installed Chrome/Edge via CDP;
// no downloaded browser, API credentials or additional npm packages are needed.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer as creatorServer } from '../epub-creator/server.js';
import { createServer as readerServer } from '../ebook-reader/server.js';
import { greekPoints, latinPoints, greekTypographyPoints } from './check-font-greek.mjs';

const candidates=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].filter(Boolean);
let executable;
for(const candidate of candidates)try{await fs.access(candidate);executable=candidate;break;}catch{}
if(!executable)throw new Error('Set CHROME_PATH to an installed Chromium-based browser.');
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'edu-frame-browser-'));
// Software rendering avoids dependence on a physical GPU on test machines.
// The OS process sandbox cannot start inside some managed Windows workspaces.
// This test-only flag does not change iframe sandboxing, CSP or origin checks.
const chrome=spawn(executable,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader','--use-angle=swiftshader','--in-process-gpu','--no-sandbox','about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let browserLog='';chrome.stderr.on('data',chunk=>{browserLog+=chunk;});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const servers=[];const results=[];
let ws;
try {
  let port;
  for(let i=0;i<100;i++){try{port=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);break;}catch{await delay(100);}}
  assert.ok(port,'Browser CDP startup');
  const targets=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let sequence=0;const pending=new Map();const contexts=new Map();const errors=[];
  ws.onclose=event=>{for(const p of pending.values())p.reject(new Error('CDP connection closed: '+event.code+' '+event.reason+'\n'+browserLog));pending.clear();};
  ws.onerror=event=>{for(const p of pending.values())p.reject(new Error('CDP socket error: '+event.message));pending.clear();};
  ws.onmessage=event=>{
    const data=JSON.parse(event.data);
    if(data.id){const p=pending.get(data.id);if(p){pending.delete(data.id);data.error?p.reject(new Error(JSON.stringify(data.error))):p.resolve(data.result);}return;}
    if(data.method==='Runtime.executionContextCreated')contexts.set(data.params.context.id,data.params.context);
    if(data.method==='Runtime.executionContextDestroyed')contexts.delete(data.params.executionContextId);
    if(data.method==='Runtime.executionContextsCleared')contexts.clear();
    if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails.exception?.description || data.params.exceptionDetails.text);
  };
  const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++sequence;const timer=setTimeout(()=>{pending.delete(id);reject(new Error('CDP timeout: '+method+'\n'+browserLog));},15000);pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value);},reject:error=>{clearTimeout(timer);reject(error);}});ws.send(JSON.stringify({id,method,params,sessionId}));});
  await call('Page.enable');await call('Runtime.enable');
  const evaluate=async(expression,contextId,sessionId)=>{
    const result=await call('Runtime.evaluate',{expression,contextId,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
    if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const frameSession=async base=>{
    const {targetInfos}=await call('Target.getTargets');
    const target=targetInfos.find(t=>t.type==='iframe'&&t.url.startsWith(base+'sandbox-frame.html'));
    if(target){const {sessionId}=await call('Target.attachToTarget',{targetId:target.targetId,flatten:true});await call('Runtime.enable',{},sessionId);return {sessionId};}
    const tree=await call('Page.getFrameTree');const childId=tree.frameTree.childFrames?.[0]?.frame.id;
    const context=[...contexts.values()].find(c=>c.auxData?.frameId===childId&&c.auxData.isDefault);
    assert.ok(context,'Sandbox runtime context');return {contextId:context.id};
  };
  const until=async(expression,description)=>{for(let i=0;i<200;i++){if(await evaluate(expression))return;await delay(100);}throw new Error('Timed out: '+description+'\n'+errors.join('\n'));};
  const start=async factory=>{const server=factory();servers.push(server);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));return `http://127.0.0.1:${server.address().port}/`;};
  const creator=await start(creatorServer);
  await call('Page.navigate',{url:creator});
  await until(`!!document.querySelector('.creator-actions,.edu-actions') && !!document.querySelector('#previewFrame')`,'Creator startup');
  await evaluate(`window.__probe=[];window.addEventListener('message',e=>{if(e.source===document.querySelector('#previewFrame').contentWindow&&e.origin==='null')window.__probe.push(e.data);});document.querySelector('#previewFrame').addEventListener('edu-sandbox-message',e=>window.__probe.push(e.detail));`);
  const runProbe=async n=>{
    const html=`<html><head><title>Probe ${n}</title></head><body><p id="text">Hello careful reader. Next sentence.</p><button id="control" onclick="this.textContent='Changed'">Control</button><script>window.probe=${n};document.addEventListener("DOMContentLoaded",async()=>{let blocked=false,network=false;try{localStorage.getItem("x")}catch{blocked=true}try{await fetch("https://example.com/security-probe")}catch{network=true}parent.postMessage({type:"probe",n:${n},blocked,network},"*");});</script></body></html>`;
    await evaluate(`(async()=>{
      const {renderSandbox}=await import('./shared/frame-client.js');
      const {sanitizePublicationHTML}=await import('./shared/sanitize.js');
      renderSandbox(document.querySelector('#previewFrame'),sanitizePublicationHTML(${JSON.stringify(html)}),{fragment:'</script><img src=x onerror=bad()>'});
    })()`);
    await until(`window.__probe.some(x=>x.type==='probe'&&x.n===${n})`,'opaque frame probe '+n);
    const probe=await evaluate(`window.__probe.find(x=>x.type==='probe'&&x.n===${n})`);
    assert.equal(probe.blocked,true);assert.equal(probe.network,true);
  };
  await runProbe(1);await runProbe(2);
  results.push('Creator: repeated frame navigation, inline publication scripts, storage isolation and external fetch blocking passed.');
  const context=await frameSession(creator);
  assert.equal(await evaluate(`document.getElementById('control').click();document.getElementById('control').textContent`,context.contextId,context.sessionId),'Changed');
  await evaluate(`window.__probe=[];const f=document.querySelector('#previewFrame');f.contentWindow.postMessage({source:'edu-ebook-reader',renderId:f.__renderId,type:'readable-request',id:10},'*')`);
  await until(`window.__probe.some(x=>x.type==='readable-response'&&x.id===10)`,'TTS readable bridge');
  const text=await evaluate(`window.__probe.find(x=>x.type==='readable-response').text`);assert.match(text,/Hello careful reader/);
  await evaluate(`document.querySelector('#previewFrame').contentWindow.postMessage({source:'edu-ebook-reader',renderId:document.querySelector('#previewFrame').__renderId,type:'speech-highlight',text:'Hello careful reader.'},'*')`);
  await delay(100);
  assert.ok(await evaluate(`CSS.highlights.has('edu-speech')||!!document.querySelector('mark.edu-speech')`,context.contextId,context.sessionId));
  assert.equal(await evaluate(`new Promise(resolve=>{document.addEventListener('securitypolicyviolation',e=>{if(e.blockedURI==='https://example.com/remote-script-probe')resolve(true)},{once:true});const script=document.createElement('script');script.nonce=document.querySelector('script[nonce]')?.nonce||'';script.src='https://example.com/remote-script-probe';document.body.append(script);setTimeout(()=>resolve(false),1500);})`,context.contextId,context.sessionId),true);
  await evaluate(`const script=document.createElement('script');script.textContent='window.__parentInjection=true';document.body.append(script)`);
  assert.equal(await evaluate(`window.__parentInjection===true`),false);
  results.push('Blob-script event controls, safe fragment transfer, readable-text/TTS highlighting and parent inline-script blocking passed.');

  // The trusted shell + document.write have completed. A subsequent navigation
  // must invalidate the old channel, even when it targets the same local shell.
  await delay(150);
  await evaluate(`window.__oldRender=document.querySelector('#previewFrame').__renderId`);
  await evaluate(`location.href=${JSON.stringify(creator+'sandbox-frame.html?render=999999')}`,context.contextId,context.sessionId);
  await until(`document.querySelector('#previewFrame').__sandboxBlocked===true`,'unexpected navigation guard');
  assert.equal(await evaluate(`document.querySelector('#previewFrame').__payload===null && document.querySelector('#previewFrame').__renderId>window.__oldRender && !!document.querySelector('[role=alert]')`),true);
  results.push('Creator: unexpected sandbox navigation stops the view, invalidates the render/payload and announces an accessible warning.');

  const reader=await start(readerServer);
  await call('Page.navigate',{url:reader});
  await until(`!!document.querySelector('.reader-actions')`,'Reader startup');
  await evaluate(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());window.__readerMessages=[];document.querySelector('#readerFrame').addEventListener('edu-sandbox-message',e=>window.__readerMessages.push(e.detail));`);
  const dom=await call('DOM.getDocument');const input=await call('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'#epubInput'});
  await call('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[path.resolve('ebook-reader/demo-sp-hybridization-v1.1.0.epub')]});
  await until(`window.__readerMessages.some(x=>x.type==='ready')`,'Reader sample opening');
  const firstReaderContext=await frameSession(reader);
  await evaluate(`parent.postMessage({source:'edu-ebook-reader',renderId:window.__eduRenderId,type:'selection',text:'Forged raw window message'},'*')`,firstReaderContext.contextId,firstReaderContext.sessionId);
  await delay(100);
  await evaluate(`document.querySelectorAll('.reader-actions button')[4].click()`);
  assert.equal(await evaluate(`document.querySelector('dialog[open] textarea').value`),'','Raw WindowProxy messages must not enter the AI passage field');
  await evaluate(`document.querySelector('dialog[open]').close()`);
  results.push('Reader: a forged raw window reply with the current renderId is rejected; publication replies require the per-document MessagePort.');
  const toc=await evaluate(`[...document.querySelectorAll('#tocList button')].map(b=>b.textContent)`);
  const viewers=['Ethyne Structure and 3D Model','sp Hybrid Orbitals in 3D','Pi Bonds and Symmetry Planes','Complete Sigma/Pi Explorer'];
  for(const viewer of viewers){
    assert.ok(toc.includes(viewer),'Sample viewer TOC entry: '+viewer);
    await evaluate(`window.__readerMessages=[];[...document.querySelectorAll('#tocList button')].find(b=>b.textContent===${JSON.stringify(viewer)}).click()`);
    await until(`window.__readerMessages.some(x=>x.type==='ready')`,'Reader 3D viewer bridge: '+viewer);
    const frameContext=await frameSession(reader);
    // Babylon must execute and create a WebGL scene, rather than merely showing a canvas.
    const viewerState=await evaluate(`({canvas:!!document.querySelector('canvas'),babylon:typeof BABYLON,scenes:typeof BABYLON==='undefined'?0:BABYLON.Engine.Instances.reduce((n,e)=>n+e.scenes.length,0)})`,frameContext.contextId,frameContext.sessionId);
    assert.equal(viewerState.canvas,true);assert.equal(viewerState.babylon,'object');assert.ok(viewerState.scenes>0,viewer+': '+JSON.stringify(viewerState)+'\n'+errors.join('\n'));
    // A scene alone is not enough: the molecule model itself must load (the book reads it from a blob: URL).
    await evaluate(`document.querySelector('canvas').scrollIntoView({block:'center'})`,frameContext.contextId,frameContext.sessionId);
    const modelDeadline=Date.now()+30000;let meshes=0;
    while(Date.now()<modelDeadline){meshes=await evaluate(`BABYLON.Engine.Instances.reduce((n,e)=>n+e.scenes.reduce((m,s)=>m+s.meshes.length,0),0)`,frameContext.contextId,frameContext.sessionId);if(meshes>0)break;await new Promise(r=>setTimeout(r,200));}
    assert.ok(meshes>0,viewer+': the 3D model did not load (0 meshes)\n'+errors.join('\n'));
    assert.equal(await evaluate(`/Unable to load|LoadFileError/.test(document.body.innerText)`,frameContext.contextId,frameContext.sessionId),false,viewer+': the 3D model reported a load error');
    assert.equal(await evaluate(`window.__readerMessages.some(x=>x.type==='runtime-error')`),false,viewer+' reported a runtime error');
  }
  results.push('Reader: bundled sp EPUB opens; all four interactive Babylon viewers create real WebGL scenes inside opaque frames and their molecule models load.');
  await evaluate(`window.__readerMessages=[];[...document.querySelectorAll('#tocList button')].find(b=>/video/i.test(b.textContent)).click()`);
  await until(`window.__readerMessages.some(x=>x.type==='ready')`,'Reader video chapter');
  const mediaContext=await frameSession(reader);
  const media=await evaluate(`Promise.all([...document.querySelectorAll('video')].map(v=>new Promise(resolve=>{const done=()=>resolve({readyState:v.readyState,currentSrc:v.currentSrc,sources:[...v.querySelectorAll('source')].map(s=>s.getAttribute('src')),error:v.error?.code||0});if(v.readyState>0||v.error)done();else{v.addEventListener('loadedmetadata',done,{once:true});v.addEventListener('error',done,{once:true});setTimeout(done,10000)}})))`,mediaContext.contextId,mediaContext.sessionId);
  assert.equal(media.length,2,'Both demo videos are present');
  for(const video of media){assert.ok(video.readyState>0||video.currentSrc,'Video selects an embedded source');assert.ok(video.sources.every(s=>s?.startsWith('data:video/')),'Embedded video URLs survive sanitisation');}
  results.push('Reader: both demo video sources survive; metadata loaded for '+media.filter(v=>v.readyState>0).length+'/2 videos (source selection required for both).');
  // Wait for installation, then exercise the cached shell with networking disabled.
  await evaluate(`navigator.serviceWorker.ready`);
  await until(`!!navigator.serviceWorker.controller`,'Reader service-worker control');
  await call('Network.enable');await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await evaluate(`window.__readerMessages=[];document.querySelector('#prevButton').click()`);
  await until(`window.__readerMessages.some(x=>x.type==='ready')`,'offline sandbox navigation');
  await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  results.push('Reader: sandbox frame and runtime still load from the service-worker cache when offline.');
  // Exercise actual layout, font loading and the complete settings/snapshot/reload
  // round trip. jsdom has no layout and cannot substantiate scroll preservation.
  const fixture=path.join(profile,'reading-position.html');
  await fs.writeFile(fixture,'<!doctype html><html lang="el"><head><title>Reading position</title><style>p{margin:0;text-indent:2em}</style></head><body>'+Array.from({length:100},(_,i)=>`<p id="p${i}">Paragraph ${i}. Άέήίόύώς Ελληνικά. ${'Readable passage. '.repeat(20)}</p>`).join('')+'</body></html>');
  await evaluate(`window.__readerMessages=[]`);
  await call('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[fixture]});
  await until(`window.__readerMessages.some(x=>x.type==='ready')`,'long HTML opening');
  let readingFrame=await frameSession(reader);
  const originalMargin=await evaluate(`getComputedStyle(document.getElementById('p45')).marginBlockStart`,readingFrame.contextId,readingFrame.sessionId);
  assert.equal(originalMargin,'0px','Default spacing preserves publisher CSS');
  results.push('Reader: default paragraph spacing preserves the publisher margin:0 in real computed layout.');
  await evaluate(`window.scrollTo(0,document.getElementById('p45').getBoundingClientRect().top+scrollY+20)`,readingFrame.contextId,readingFrame.sessionId);
  const original=await evaluate(`document.getElementById('p45').getBoundingClientRect().top`,readingFrame.contextId,readingFrame.sessionId);
  await evaluate(`document.querySelectorAll('.reader-actions button')[1].click();const s=document.querySelector('[data-setting=paragraphSpacing]');s.focus();window.__readerMessages=[];s.value=2.3;s.dispatchEvent(new Event('input',{bubbles:true}))`);
  await until(`window.__readerMessages.some(x=>x.type==='ready')`,'paragraph spacing re-render');
  readingFrame=await frameSession(reader);
  for(let i=0;i<100;i++){
    const top=await evaluate(`document.getElementById('p45').getBoundingClientRect().top`,readingFrame.contextId,readingFrame.sessionId);
    if(Math.abs(top-original)<2)break;
    if(i===99)assert.fail('Reading anchor moved: '+original+' -> '+top);
    await delay(50);
  }
  assert.equal(await evaluate(`document.activeElement===document.querySelector('[data-setting=paragraphSpacing]')`),true,'Slider keeps keyboard focus');
  const spacing=await evaluate(`(()=>{const s=getComputedStyle(document.getElementById('p45'));return parseFloat(s.marginBlockStart)/parseFloat(s.fontSize)})()`,readingFrame.contextId,readingFrame.sessionId);
  assert.ok(Math.abs(spacing-2.3)<.01,'Paragraph margin is 2.3 times the font size');
  await evaluate(`const c=document.querySelector('dialog[open] input[type=checkbox]');c.focus();window.__readerMessages=[];c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))`);
  await until(`window.__readerMessages.some(x=>x.type==='ready')`,'dyslexia font re-render');
  readingFrame=await frameSession(reader);
  const font=await evaluate(`(async()=>{const fonts=await document.fonts.load('16px OpenDyslexic','Άέήίόύώς');return {loaded:fonts.length,family:getComputedStyle(document.getElementById('p45')).fontFamily}})()`,readingFrame.contextId,readingFrame.sessionId);
  assert.equal(font.loaded,1);assert.match(font.family,/OpenDyslexic/);
  const outlinePoints=[...new Set([...greekPoints,...latinPoints,...greekTypographyPoints])].filter(cp=>cp!==0x20);
  // cmap coverage alone cannot prove that a mapped glyph paints anything.
  // The loaded local face must also rasterise every required non-space glyph.
  const outlines=await evaluate(`(()=>{const canvas=document.createElement('canvas');canvas.width=160;canvas.height=160;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.font='64px OpenDyslexic';ctx.textBaseline='middle';const points=${JSON.stringify(outlinePoints)};return {checked:points.length,empty:points.filter(cp=>{ctx.clearRect(0,0,160,160);ctx.fillText(String.fromCodePoint(cp),30,80);const rgba=ctx.getImageData(0,0,160,160).data;return !rgba.some((n,i)=>i%4===3&&n>0)})}})()`,readingFrame.contextId,readingFrame.sessionId);
  assert.deepEqual(outlines.empty,[],'Every required non-space glyph has visible outlines');
  results.push('OpenDyslexic: '+outlines.checked+' required non-space glyphs paint visible outlines on canvas, in addition to the cmap coverage test.');
  for(let i=0;i<100;i++){
    const top=await evaluate(`document.getElementById('p45').getBoundingClientRect().top`,readingFrame.contextId,readingFrame.sessionId);
    if(Math.abs(top-original)<2)break;
    if(i===99)assert.fail('Dyslexia font moved reading anchor: '+original+' -> '+top);
    await delay(50);
  }
  assert.equal(await evaluate(`document.activeElement===document.querySelector('dialog[open] input[type=checkbox]')`),true,'Font checkbox keeps keyboard focus');
  results.push('Reader: paragraph spacing 2.3em and local OpenDyslexic Greek font load in the opaque frame; both re-renders preserve the visible paragraph within 2px and keep keyboard focus on settings.');
  await evaluate(`document.querySelector('dialog[open]').close()`);
  await evaluate(`window.__pdfWorkers=[];const NativeWorker=globalThis.Worker;globalThis.Worker=class extends NativeWorker{constructor(url,options){super(url,options);window.__pdfWorkers.push({url:String(url),type:options?.type});}}`);
  const pdfDom=await call('DOM.getDocument');
  const pdfInput=await call('DOM.querySelector',{nodeId:pdfDom.root.nodeId,selector:'#epubInput'});
  await call('DOM.setFileInputFiles',{nodeId:pdfInput.nodeId,files:[path.resolve('tests/fixtures/sample-file-mode.pdf')]});
  await until(`!document.querySelector('#pdfViewer').hidden && document.querySelector('#pdfText').textContent.includes('Hello file mode PDF fixture.')`,'HTTP PDF render and text');
  assert.equal(await evaluate(`typeof globalThis.pdfjsWorker`),'undefined','HTTP mode must use a real worker rather than the file-mode main-thread fallback');
  assert.ok((await evaluate('window.__pdfWorkers')).some(worker=>worker.type==='module'&&worker.url.includes('pdf.worker.classic.js')),'HTTP PDF must construct a real module Worker from the classic worker file');
  assert.ok(await evaluate(`document.querySelector('#pdfCanvas').width>0 && document.querySelector('#pdfCanvas').height>0`));
  results.push('Reader: synthetic one-page PDF renders and extracts text over HTTP using pdf.worker.classic.js as a real module Worker, without the .mjs assets.');
  console.log(JSON.stringify({browser:await call('Browser.getVersion'),results,runtimeErrors:errors},null,2));
} finally {
  ws?.close();chrome.kill();
  for(const server of servers)await new Promise(resolve=>server.close(resolve));
  // Chrome can hold its profile briefly after process exit. Never remove any
  // user profile; this absolute path was created under the system temp folder.
  if(profile.startsWith(path.resolve(os.tmpdir())+path.sep))for(let i=0;i<20;i++){try{await fs.rm(profile,{recursive:true,force:true});break;}catch{await delay(100);}}
}
