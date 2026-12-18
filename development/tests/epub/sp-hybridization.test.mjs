import test, { after } from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import crypto from 'node:crypto';import os from 'node:os';
import { execFileSync } from 'node:child_process';
import JSZip from 'jszip';import { JSDOM } from 'jsdom';import axe from 'axe-core';
import vm from 'node:vm';
// The tests rebuild the EPUB into a temporary folder from the v1.0.2 EPUB kept in
// the repository, so `npm test` never rewrites tracked files and does not depend
// on any folder outside the project. The committed artifact must match that build.
const committed='sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub';
const legacy='sp-hybridization/legacy/demo-sp-hybridization-v1.0.2.epub';
const EPUB_NAME='dist/demo-sp-hybridization-v1.1.0.epub';
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const legacyAvailable=await fs.access(legacy).then(()=>true,()=>false);
const NO_LEGACY=!legacyAvailable&&'sp-hybridization/legacy/demo-sp-hybridization-v1.0.2.epub is missing; restore it to rebuild';
const temporary=[];
async function build(){const dir=await fs.mkdtemp(path.join(os.tmpdir(),'sp-build-'));temporary.push(dir);execFileSync(process.execPath,['tools/build-sp-epub.mjs'],{env:{...process.env,SP_OUT_DIR:dir},stdio:'pipe'});return dir;}
const committedHashBefore=sha(await fs.readFile(committed));
const fresh=legacyAvailable?await build():null;
const artifact=fresh?path.join(fresh,EPUB_NAME):committed;
after(async()=>{for(const dir of temporary)await fs.rm(dir,{recursive:true,force:true});});
async function load(){return JSZip.loadAsync(await fs.readFile(artifact));}
async function viewers(){const zip=await load();return {zip,files:Object.keys(zip.files).filter(f=>f.includes('/interactive/')&&f.endsWith('.html')).sort()};}
test('sp EPUB has first STORED mimetype, valid container/manifest/spine and explicit a11y discovery metadata',async()=>{
 const bytes=await fs.readFile(artifact);assert.equal(bytes.readUInt32LE(0),0x04034b50);assert.equal(bytes.readUInt16LE(8),0);assert.equal(bytes.subarray(30,38).toString(),'mimetype');
 const zip=await load();assert.equal(await zip.file('mimetype').async('text'),'application/epub+zip');
 const container=new JSDOM(await zip.file('META-INF/container.xml').async('text'),{contentType:'application/xml'});const opfPath=container.window.document.querySelector('rootfile').getAttribute('full-path');container.window.close();
 const dom=new JSDOM(await zip.file(opfPath).async('text'),{contentType:'application/xml'});const d=dom.window.document;const base=path.posix.dirname(opfPath);
 for(const item of d.querySelectorAll('manifest item'))assert.ok(zip.file(path.posix.join(base,item.getAttribute('href'))),item.outerHTML);
 for(const item of d.querySelectorAll('spine itemref'))assert.ok(d.querySelector(`manifest item[id="${item.getAttribute('idref')}"]`));
 for(const prop of ['accessMode','accessModeSufficient','accessibilityFeature','accessibilityHazard','accessibilitySummary'])assert.ok(d.querySelector(`meta[property="schema:${prop}"]`),prop);
 assert.match(d.querySelector('meta[property="schema:accessibilitySummary"]').textContent,/no sound; English and Greek subtitles/);assert.match(d.querySelector('meta[property="schema:accessibilitySummary"]').textContent,/formal flash test has not been done/);assert.equal(d.querySelector('meta[property="dcterms:conformsTo"]'),null);
 assert.equal(d.querySelector('meta[property="schema:accessModeSufficient"]').textContent,'textual,visual');
 assert.deepEqual([...d.querySelectorAll('meta[property="schema:accessMode"]')].map(m=>m.textContent),['textual','visual']);
 const hazards=[...d.querySelectorAll('meta[property="schema:accessibilityHazard"]')].map(m=>m.textContent);for(const hazard of ['motionSimulation','unknownFlashingHazard','noSoundHazard'])assert.ok(hazards.includes(hazard),hazard);
 for(const video of ['sp-overview','sp-energy'])for(const lang of ['en','el']){const item=d.querySelector(`manifest item[href="media/${video}.${lang}.vtt"]`);assert.equal(item?.getAttribute('media-type'),'text/vtt',`${video}.${lang}.vtt`);assert.match(await zip.file(path.posix.join(base,item.getAttribute('href'))).async('text'),/^WEBVTT\n\n00:00\.000 --> /);}
 const features=[...d.querySelectorAll('meta[property="schema:accessibilityFeature"]')].map(m=>m.textContent);for(const feature of ['ARIA','alternativeText','longDescription','tableOfContents'])assert.ok(features.includes(feature),feature);
 assert.equal(d.documentElement.getAttribute('xml:lang'),'en');
 const foreign=d.querySelectorAll('item[media-type="text/html"]');assert.equal(foreign.length,4);
 for(const item of foreign){assert.ok(!item.getAttribute('properties')?.split(/\s+/).includes('scripted'),'scripted is invalid on foreign text/html (OPF-012)');const fallback=d.querySelector(`item[id="${item.getAttribute('fallback')}"]`);assert.ok(fallback);const fallbackDoc=new JSDOM(await zip.file(path.posix.join(base,fallback.getAttribute('href'))).async('text'),{contentType:'application/xhtml+xml'});assert.ok(fallbackDoc.window.document.querySelector('table caption'));assert.equal(fallbackDoc.window.document.querySelectorAll('figure img[alt]').length,2);fallbackDoc.window.close();}
 dom.window.close();
});
test('sp EPUB XHTML is well formed, every image has alt, videos have honest descriptions, quiz uses legends, nav has landmarks',async()=>{
 const zip=await load();for(const file of Object.keys(zip.files).filter(f=>f.endsWith('.xhtml'))){const dom=new JSDOM(await zip.file(file).async('text'),{contentType:'application/xhtml+xml'});const d=dom.window.document;assert.ok(d.documentElement.getAttribute('lang'),file);for(const img of d.querySelectorAll('img'))assert.ok(img.hasAttribute('alt'),file);for(const video of d.querySelectorAll('video')){assert.ok(video.getAttribute('aria-label'));assert.ok(d.getElementById(video.getAttribute('aria-describedby')));const tracks=[...video.querySelectorAll('track')];assert.deepEqual(tracks.map(t=>[t.getAttribute('kind'),t.getAttribute('srclang')]),[['subtitles','en'],['subtitles','el']],file);assert.ok(tracks[0].hasAttribute('default'));assert.match(d.getElementById(video.getAttribute('aria-describedby')).textContent,/no sound/);}
 if(file.endsWith('09-quiz.xhtml')){assert.equal(d.querySelectorAll('fieldset legend').length,8);assert.match(d.querySelector('script').textContent,/Quiz reset/);}
 if(file.endsWith('nav.xhtml')){const landmarks=d.querySelector('nav[epub\\:type="landmarks"]');assert.ok(landmarks);const opf=new JSDOM(await zip.file('OEBPS/package.opf').async('text'),{contentType:'application/xml'});try{const p=opf.window.document;const spineTargets=[...p.querySelectorAll('spine itemref')].map(ref=>p.querySelector('manifest item[id="'+ref.getAttribute('idref')+'"]').getAttribute('href'));for(const link of landmarks.querySelectorAll('a[href]'))assert.ok(spineTargets.includes(link.getAttribute('href').split('#')[0]),'landmark must target the spine: '+link.getAttribute('href'));}finally{opf.window.close();}assert.ok(landmarks.querySelector('a[epub\\:type="bodymatter"]'));assert.ok(d.querySelector('a[href="chapters/00-how-to-use.xhtml"]'));}
 if(file.endsWith('00-how-to-use.xhtml')){for(const key of ['A shows the bond angle','F toggles full screen','P saves a PNG image','Space or Enter'])assert.ok(d.body.textContent.includes(key),key);}
 dom.window.close();}
});

test('sp TOC order matches all primary spine items including foreign HTML viewers',async()=>{
 const zip=await load();const opf=new JSDOM(await zip.file('OEBPS/package.opf').async('text'),{contentType:'application/xml'});const nav=new JSDOM(await zip.file('OEBPS/nav.xhtml').async('text'),{contentType:'application/xhtml+xml'});
 try{
   const d=opf.window.document;
   const spine=[...d.querySelectorAll('spine itemref:not([linear="no"])')].map(ref=>d.querySelector(`manifest item[id="${ref.getAttribute('idref')}"]`).getAttribute('href'));
   const links=[...nav.window.document.querySelectorAll('nav[epub\\:type="toc"] a')].map(a=>a.getAttribute('href'));
   assert.deepEqual(links,spine);assert.equal(spine.filter(h=>h.endsWith('.html')).length,4);assert.equal(d.querySelectorAll('spine itemref[linear="no"]').length,4);
   assert.equal(nav.window.document.querySelector('#toc').getAttribute('role'),'doc-toc');
   const ncx=new JSDOM(await zip.file('OEBPS/toc.ncx').async('text'),{contentType:'application/xml'});
   try{assert.deepEqual([...ncx.window.document.querySelectorAll('navPoint content')].map(n=>n.getAttribute('src')),links);}finally{ncx.window.close();}
 }finally{opf.window.close();nav.window.close();}
});
test('sp quiz retains eight answer keys and switches feedback/control language',async()=>{
 const zip=await load();const dom=new JSDOM(await zip.file('OEBPS/chapters/09-quiz.xhtml').async('text'),{contentType:'application/xhtml+xml',runScripts:'outside-only'});const w=dom.window;
 try{w.eval(w.document.querySelector('script').textContent);assert.equal(w.document.querySelectorAll('input[data-correct="true"]').length,8);const language=w.document.getElementById('quiz-language');language.value='el';language.dispatchEvent(new w.Event('change'));const first=w.document.querySelector('.quiz-card');first.querySelector('.check-answer').click();assert.equal(first.querySelector('.quiz-feedback').textContent,'Επιλέξτε πρώτα απάντηση.');first.querySelector('input[data-correct="true"]').checked=true;first.querySelector('.check-answer').click();assert.equal(first.querySelector('.quiz-feedback').textContent,'Σωστά.');assert.equal(w.document.getElementById('quiz-score').textContent,'Βαθμολογία: 1 / 8');w.document.querySelector('.reset-quiz').click();assert.match(w.document.getElementById('quiz-score').textContent,/Το κουίζ επαναφέρθηκε/);assert.equal(w.document.querySelectorAll('input:checked').length,0);}finally{w.close();}
});
test('Reader and sp release metadata use their new versions and retain the correct licenses',async()=>{
 for(const [dir,version,license]of [['ebook-reader','1.2.0','MIT'],['sp-hybridization','1.1.0','cc-by-nc-4.0']]){const zenodo=JSON.parse(await fs.readFile(dir+'/.zenodo.json','utf8'));const cff=await fs.readFile(dir+'/CITATION.cff','utf8');const log=await fs.readFile(dir+'/CHANGELOG.md','utf8');assert.equal(zenodo.version,version);assert.equal(zenodo.license.toLowerCase(),license.toLowerCase());assert.match(cff,new RegExp('version: "'+version.replaceAll('.','\\.')+'"'));assert.match(cff,new RegExp('license: '+license,'i'));assert.ok(log.includes(version));}
});
test('all four sp viewers restrict legacy shortcuts, expose model descriptions, and retain offline Babylon licenses',async()=>{
 const {zip,files}=await viewers();assert.equal(files.length,4);
 for(const file of files){const text=await zip.file(file).async('text');const dom=new JSDOM(text);const d=dom.window.document;const canvas=d.querySelector('canvas');
  assert.equal(canvas.getAttribute('tabindex'),'0');assert.equal(canvas.getAttribute('role'),'application');assert.equal(canvas.getAttribute('aria-roledescription'),'3D model');assert.ok(canvas.getAttribute('aria-label'));
  assert.ok(d.getElementById('model-description'));assert.match(d.getElementById('keyboard-instructions').textContent,/P saves a PNG image/);assert.ok(d.querySelector('#pause-motion[aria-pressed]'));assert.ok(d.querySelector('script[src="../scripts/viewer-a11y.js"]'));assert.equal(d.querySelector('[onclick],[oninput],[onkeydown]'),null);
  // Both legacy document handlers ignore browser chords and act only on the focused canvas (Escape excepted).
  assert.equal(text.split("if(e.ctrlKey||e.metaKey||e.altKey)return;\n  if(window.eduShortcutsEnabled === false)return;\n  if(e.key!=='Escape' && document.activeElement !== canvas)return;").length-1,2,file);
  assert.doesNotMatch(text,/Error: ['"]?\s*\+\s*(err|e2)\.message\s*\+/);assert.doesNotMatch(text,/getElementById\("loading"\)\.innerHTML/);assert.equal(d.querySelector('script[src^="http"],link[href^="http"]'),null);
  for(const button of d.querySelectorAll('button'))assert.ok(button.textContent.trim()||button.getAttribute('aria-label'),`${file}: unnamed button ${button.outerHTML.slice(0,80)}`);
  for(const swatch of d.querySelectorAll('button.bg-swatch'))assert.ok(swatch.getAttribute('aria-label'),file);
  const toggle=d.getElementById('panel-toggle');assert.equal(toggle.getAttribute('aria-controls'),'panel');assert.ok(['true','false'].includes(toggle.getAttribute('aria-expanded')));
  for(const script of d.querySelectorAll('script:not([src]):not([type="text/plain"])')){assert.doesNotThrow(()=>new vm.Script(script.textContent),file);assert.doesNotMatch(script.textContent,/new Function\(/);}dom.window.close();}
 for(const file of ['BabylonJS-LICENSE.txt','BabylonJS-NOTICE.txt'])assert.equal(await zip.file('OEBPS/licenses/'+file).async('text'),await fs.readFile('sp-hybridization/licenses/'+file,'utf8'));
});
test('axe: the four sp 3D viewers have no WCAG 2.x A/AA violations in their static markup',async()=>{
 const {zip,files}=await viewers();
 for(const file of files){const dom=new JSDOM(await zip.file(file).async('text'),{runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;
  try{w.eval(axe.source);const result=await w.axe.run(w.document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},rules:{'color-contrast':{enabled:false}}});
  assert.equal(result.violations.length,0,file+': '+JSON.stringify(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))));}finally{w.close();}}
});
test('sp orbital-group and symmetry toggles are named checkboxes operable with Space and Enter',async()=>{
 const {zip,files}=await viewers();const script=await zip.file('OEBPS/scripts/viewer-a11y.js').async('text');
 const expected={'04-sp-orbital-viewer':6,'06-axes-pi-symmetry':3,'07-complete-sigma-pi-explorer':9};
 for(const file of files){const id=path.posix.basename(file,'.html');if(!expected[id])continue;
  const dom=new JSDOM(await zip.file(file).async('text'),{runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;const d=w.document;
  try{
   const rows=[...d.querySelectorAll('.grp-row,.sym-row')];assert.equal(rows.length,expected[id],id);
   for(const row of rows){assert.equal(row.getAttribute('role'),'checkbox');assert.equal(row.getAttribute('tabindex'),'0');assert.equal(row.getAttribute('aria-checked'),'true');assert.ok(d.getElementById(row.getAttribute('aria-labelledby'))?.textContent.trim(),id);}
   // Stand-ins for the Babylon-dependent legacy functions: they only flip the visual switch.
   w.toggleGroup=i=>d.getElementById('gs-'+i).classList.toggle('on');w.toggleSym=i=>d.getElementById('sym-sw-'+i).classList.toggle('on');w.togglePanel=()=>d.getElementById('panel').classList.toggle('collapsed');
   w.matchMedia=()=>({matches:false,addEventListener(){}});
   w.eval(d.getElementById('edu-a11y-bindings').textContent);w.eval(script);
   assert.equal(d.getElementById('viewer-status').textContent,'','nothing is announced at start-up');
   const row=rows[0];row.focus();assert.equal(d.activeElement,row);
   row.dispatchEvent(new w.KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true}));assert.equal(row.getAttribute('aria-checked'),'false',id+' Space');
   row.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));assert.equal(row.getAttribute('aria-checked'),'true',id+' Enter');
   row.dispatchEvent(new w.KeyboardEvent('keydown',{key:' ',ctrlKey:true,bubbles:true,cancelable:true}));assert.equal(row.getAttribute('aria-checked'),'true','browser chords are ignored');
   const toggle=d.getElementById('panel-toggle');const before=toggle.getAttribute('aria-expanded');toggle.click();assert.notEqual(toggle.getAttribute('aria-expanded'),before,'panel toggle state is exposed');
  }finally{w.close();}}
});
test('sp viewer keyboard rotation, zoom shortcuts opt-out, pause and reduced-motion behavior execute',async()=>{
 const {zip,files}=await viewers();const file=files[0];const dom=new JSDOM(await zip.file(file).async('text'),{runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;
 try{w.matchMedia=()=>({matches:true,addEventListener(){}});w.cam={alpha:0,beta:1,radius:5,keysUp:[38],keysDown:[40],keysLeft:[37],keysRight:[39]};w.autoRotating=true;w.scene={animationsEnabled:true,animationGroups:[]};let oldViews=0;w.setView=()=>oldViews++;w.eval(await zip.file('OEBPS/scripts/viewer-a11y.js').async('text'));
 assert.equal(w.eduMotionPaused,true);assert.equal(w.autoRotating,false);assert.equal(w.scene.animationsEnabled,false);assert.equal(w.document.getElementById('viewer-status').textContent,'');const canvas=w.document.querySelector('canvas');canvas.focus();canvas.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));assert.equal(w.cam.alpha,0.1);assert.equal(w.document.activeElement,canvas);
 const toggle=w.document.getElementById('viewer-shortcuts');toggle.checked=false;toggle.dispatchEvent(new w.Event('change'));canvas.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));assert.equal(w.cam.alpha,0.1);
 w.setView('front');assert.equal(oldViews,0);assert.equal(w.cam.alpha,0);w.document.getElementById('pause-motion').click();assert.equal(w.eduMotionPaused,false);assert.equal(w.scene.animationsEnabled,true);assert.ok(w.document.getElementById('viewer-status').textContent,'user action is announced');w.setView('iso');assert.equal(oldViews,1);
 const language=w.document.getElementById('viewer-language');language.value='el';language.dispatchEvent(new w.Event('change'));assert.equal(w.document.documentElement.lang,'el');assert.equal(w.document.getElementById('pause-motion').textContent,'Παύση κίνησης');assert.equal(canvas.getAttribute('aria-roledescription'),'τρισδιάστατο μοντέλο');
 }finally{w.close();}
});
test('sp packaging is reproducible, leaves tracked files untouched, and the committed artifact and Reader sample are current',{skip:NO_LEGACY},async()=>{
 const second=await build();
 const a=await fs.readFile(artifact);const b=await fs.readFile(path.join(second,EPUB_NAME));
 assert.equal(sha(a),sha(b),'two builds are byte-identical');
 const current=await fs.readFile(committed);assert.equal(sha(current),committedHashBefore,'SP_OUT_DIR builds must not rewrite sp-hybridization/dist');
 assert.equal(sha(current),sha(a),'sp-hybridization/dist is stale: run npm run pack:sp');
 assert.ok(current.equals(await fs.readFile('ebook-reader/demo-sp-hybridization-v1.1.0.epub')),'Reader sample differs: run npm run pack:sp');
});
