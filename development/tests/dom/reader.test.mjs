import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import axe from 'axe-core';
import JSZip from 'jszip';
import { readerEnvironment } from '../helpers/reader-environment.mjs';
import { tick,approveRequest } from '../helpers/environment.mjs';
import { readableText,highlightText } from '../../ebook-reader/reader-dom.js';
async function check(w){w.eval(axe.source);const result=await w.axe.run(w.document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},rules:{'color-contrast':{enabled:false}}});assert.equal(result.violations.length,0,JSON.stringify(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))));}
async function until(predicate){for(let i=0;i<100;i++){if(predicate())return;await new Promise(r=>setTimeout(r,10));}assert.fail('Reader did not complete navigation');}
test('axe: Reader initial state, real file buttons and bilingual interface',async()=>{
 const ctx=await readerEnvironment();try{await check(ctx.w);for(const id of ['openFileButton','openEmptyButton'])assert.equal(document.getElementById(id).localName,'button');ctx.api.setLanguage('el');assert.equal(document.documentElement.lang,'el');assert.equal(document.querySelector('.reader-actions button').textContent,'Οδηγός αρχαρίων');await check(ctx.w);}finally{ctx.close();}
});
test('axe: all four Reader beginner guide steps and Escape restores focus',async()=>{
 const ctx=await readerEnvironment();try{const opener=document.querySelector('.reader-actions button');opener.focus();const modal=ctx.api.tools.guide();for(let i=0;i<4;i++){assert.equal(document.activeElement.localName,'h3');await check(ctx.w);if(i<3){modal.yes.click();await tick();}}modal.dialog.dispatchEvent(new ctx.w.Event('cancel',{cancelable:true}));await tick();assert.equal(document.activeElement,opener);assert.equal(localStorage.getItem('edu-ebook-reader:guide:v1'),'done');}finally{ctx.close();}
});
test('first Reader launch opens the guide and Close remembers that it was seen',async()=>{
 const ctx=await readerEnvironment({firstRun:true});try{await tick();assert.equal(document.querySelector('.edu-dialog h3').textContent,'1. Open a book');document.querySelector('.edu-dialog > .edu-actions button').click();await tick();assert.equal(document.querySelector('dialog[open]'),null);assert.equal(localStorage.getItem('edu-ebook-reader:guide:v1'),'done');}finally{ctx.close();}
});

test('choosing a file closes the Reader guide and remembers it across launches',async()=>{
 const ctx=await readerEnvironment({firstRun:true});try{
  await tick();const modal=document.querySelector('dialog[open]');assert.ok(modal);
  const input=ctx.api.els.input;
  const file=new ctx.w.File(['Hello reader'],'hello.txt',{type:'text/plain'});
  Object.defineProperty(input,'files',{configurable:true,value:[file]});
  input.dispatchEvent(new ctx.w.Event('change',{bubbles:true}));await tick();
  assert.equal(modal.isConnected,false);assert.equal(localStorage.getItem('edu-ebook-reader:guide:v1'),'done');
 }finally{ctx.close();}
});
test('axe: Reader shortcuts, settings and AI help dialogs; settings update book state',async()=>{
 const ctx=await readerEnvironment();try{const help=ctx.api.tools.shortcuts();await check(ctx.w);assert.match(help.body.textContent,/Alt\+O/);help.close(true);const settings=ctx.api.tools.settings();await check(ctx.w);const checkbox=settings.body.querySelector('input[type=checkbox]');checkbox.checked=true;checkbox.dispatchEvent(new ctx.w.Event('change'));assert.equal(ctx.api.state.accessibility.dyslexia,true);settings.close(true);const ai=ctx.api.tools.aiPanel();await check(ctx.w);ai.close(false);}finally{ctx.close();}
});
test('Reader navigation, TOC, search, bookmarks and notes retain v1.1.2 behavior on the packaged EPUB',async()=>{
 const ctx=await readerEnvironment();try{
 const {api,w}=ctx;api.state.format='epub';api.state.zip=await JSZip.loadAsync(await fs.readFile('sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub'));api.state.bookKey='fixture';api.loadLearningRecord();await api.readPackageDocument();await api.buildTableOfContents();api.state.searchIndex=await api.buildEpubSearchIndex();await api.goToChapter(0);assert.equal(api.state.spine.length,12);await check(w);
 api.els.nextButton.click();await until(()=>api.state.currentIndex===1&&!api.els.prevButton.disabled);assert.equal(api.state.currentIndex,1);api.els.prevButton.click();await until(()=>api.state.currentIndex===0&&api.els.prevButton.disabled);assert.equal(api.state.currentIndex,0);api.renderTableOfContents();[...api.els.tocList.querySelectorAll('button')].find(b=>b.textContent==='How to use this book').click();await until(()=>api.els.frame.title==='How to use this book');assert.equal(api.state.currentIndex,1);
 api.els.searchInput.value='ethyne';api.runSearch();assert.ok(api.els.searchResults.querySelector('button'));api.els.searchResults.querySelector('button').click();await tick();
 api.addBookmark();assert.equal(api.state.learning.bookmarks.length,1);api.els.noteInput.value='Fixture note';api.saveNote();assert.equal(api.state.learning.notes.length,1);api.renderBookAccessibility();assert.match(api.els.bookA11y.textContent,/motionSimulation|motion/i);assert.match(api.els.bookA11y.textContent,/English and Greek subtitles/);await check(w);
 }finally{ctx.close();}
});
test('Reader shortcuts ignore editable controls and dialogs and reach navigation/search/bookmarks',async()=>{
 const ctx=await readerEnvironment();try{
 const {api,w}=ctx;document.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'?',bubbles:true}));assert.ok(document.querySelector('dialog[open]'));document.querySelector('.edu-dialog').dispatchEvent(new w.Event('cancel',{cancelable:true}));
 api.state.searchIndex=[{text:'fixture'}];api.updateReaderState();document.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'f',altKey:true,bubbles:true}));assert.equal(document.activeElement,api.els.searchInput);api.els.searchInput.dispatchEvent(new w.KeyboardEvent('keydown',{key:'?',bubbles:true}));assert.equal(document.querySelector('dialog[open]'),null);
 const help=api.tools.shortcuts();const enabled=help.body.querySelector('input[type=checkbox]');enabled.checked=false;enabled.dispatchEvent(new w.Event('change'));help.close(true);document.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'?',bubbles:true}));assert.equal(document.querySelector('dialog[open]'),null);assert.equal(api.tools.helpEnabled(),false);
 }finally{ctx.close();}
});
test('TTS bridge reads all DOM text, highlights across markup and clears without destroying links',async()=>{
 const ctx=await readerEnvironment();try{
 const root=document.createElement('article');root.innerHTML='<p>Hello <em>careful</em> reader.</p><script>doNotRead()</script><p hidden>hidden</p><p><a href="#next">Next</a> sentence.</p>';document.body.append(root);
 assert.equal(readableText(root),'Hello careful reader. Next sentence.');highlightText(root,'Hello careful reader.');assert.equal(root.querySelectorAll('mark.edu-speech').length,3);assert.equal(root.querySelector('em').textContent,'careful');highlightText(root,'');assert.equal(root.querySelectorAll('mark').length,0);assert.equal(root.querySelector('a').getAttribute('href'),'#next');
 ctx.api.openTextDocument('<p>First sentence. Second sentence.</p>','First sentence. Second sentence.','Fixture');await ctx.api.tools.read();const u=ctx.synth.utterances[0];assert.equal(u.text,'First sentence. ');u.onstart();assert.match(document.getElementById('spokenSentence').textContent,/First sentence/);assert.ok(ctx.api.els.textViewer.querySelector('mark.edu-speech'));u.onend();assert.equal(ctx.synth.utterances[1].text,'Second sentence.');ctx.api.tools.stop();assert.equal(ctx.api.els.textViewer.querySelector('mark'),null);
 }finally{ctx.close();}
});
test('opaque-origin bridge accepts messages only from current frame and embeds a safe fragment',async()=>{
 const ctx=await readerEnvironment();try{
 const {api,w}=ctx;api.state.format='html';const html=api.prepareChapterDocument('<h1>Title</h1><p>Text</p>','local.html','</script><img src=x onerror=bad()>');assert.doesNotMatch(html,/<script|onerror/);assert.match(await fs.readFile('shared/frame.js','utf8'),/const readableText = function readableText/);api.els.frame.__renderId=1;
 api.handleFrameMessage({source:w,data:{source:'edu-ebook-reader',type:'selection',text:'spoof'}});const panel=api.tools.aiPanel();assert.equal(panel.body.querySelector('textarea').value,'');panel.close(false);
 // Positive path: the current frame window with the right source string is accepted.
 const frameWindow=api.els.frame.contentWindow;assert.ok(frameWindow,'jsdom exposes the Reader iframe window');
 api.handleFrameMessage({source:frameWindow,data:{source:'other',type:'selection',text:'wrong source'}});
 api.handleFrameMessage({origin:'https://evil.example',source:frameWindow,data:{source:'edu-ebook-reader',type:'selection',text:'spoof'}});
 api.handleFrameMessage({origin:'null',source:frameWindow,data:{source:'edu-ebook-reader',renderId:api.els.frame.__renderId,type:'selection',text:'Real passage'}});
 const accepted=api.tools.aiPanel();assert.equal(accepted.body.querySelector('textarea').value,'Real passage');accepted.close(false);
 // Book content cannot open the file picker; Alt+O only moves focus to the real button.
 let pickerOpened=0;api.els.input.click=()=>{pickerOpened++;};
 api.handleFrameMessage({origin:'null',source:frameWindow,data:{source:'edu-ebook-reader',renderId:api.els.frame.__renderId,type:'shortcut',key:'ο',code:'KeyO',altKey:true}});
 assert.equal(pickerOpened,0);assert.equal(document.activeElement,document.getElementById('openFileButton'));
 // Reduced motion is forwarded into the sandboxed content document.
 api.setAccessibility({reduceMotion:true},{render:false});assert.match(api.prepareChapterDocument('<p>x</p>','local.html',''),/data-reduced-motion="true"/);
 api.setAccessibility({reduceMotion:false},{render:false});assert.doesNotMatch(api.prepareChapterDocument('<p>x</p>','local.html',''),/data-reduced-motion="true"/);
 }finally{ctx.close();}
});

test('Reader mediates area/SVG links, preserves MathML and rejects same-window messages outside its port',async()=>{
 const ctx=await readerEnvironment();try{
   const {api}=ctx;api.state.format='html';
   const html=api.prepareChapterDocument('<map><area href="https://tracker.example/area" alt="Area"></map><svg xmlns:xlink="http://www.w3.org/1999/xlink"><a xlink:href="#formula"><text>Formula</text></a></svg><math id="formula"><mi>x</mi></math>','local.html','');
   const doc=new ctx.w.DOMParser().parseFromString(html,'text/html');
   assert.equal(doc.querySelectorAll('[data-epub-href]').length,2);assert.equal(doc.querySelector('math mi').textContent,'x');
   assert.equal(doc.querySelector('area').getAttribute('href'),'#');assert.equal(doc.querySelector('svg a').getAttribute('data-epub-href'),'#formula');
   const frame=api.els.frame;frame.__renderId=1;frame.__messagePort={close(){}};
   const data={source:'edu-ebook-reader',renderId:1,type:'selection',text:'Forged replacement'};
   api.handleFrameMessage({origin:'null',source:frame.contentWindow,data});
   const rejected=api.tools.aiPanel();assert.equal(rejected.body.querySelector('textarea').value,'');rejected.close(false);
   api.handleFrameMessage({origin:'null',source:frame.contentWindow,data,port:frame.__messagePort});
   const accepted=api.tools.aiPanel();assert.equal(accepted.body.querySelector('textarea').value,data.text);accepted.close(false);
 }finally{ctx.close();}
});
test('Reader keeps Sepia and a sub-100 % text size after a restart and after using the shared panel',async()=>{
 const first=await readerEnvironment();let saved;
 try{first.api.setAccessibility({theme:'sepia',fontScale:0.8},{render:false});saved={'edu-ebook-reader:accessibility':localStorage.getItem('edu-ebook-reader:accessibility'),'edu-a11y:v1':localStorage.getItem('edu-a11y:v1')};assert.ok(saved['edu-a11y:v1'],'shared profile is also written');}finally{first.close();}
 const second=await readerEnvironment({storage:saved});
 try{
  assert.equal(second.api.state.accessibility.theme,'sepia');assert.equal(second.api.state.accessibility.fontScale,0.8);assert.equal(second.api.els.themeSelect.value,'sepia');
  const panel=second.api.tools.settings();const checkbox=panel.body.querySelector('input[type=checkbox]');checkbox.checked=true;checkbox.dispatchEvent(new second.w.Event('change'));
  assert.equal(second.api.state.accessibility.dyslexia,true);assert.equal(second.api.state.accessibility.theme,'sepia');assert.equal(second.api.state.accessibility.fontScale,0.8);panel.close(true);
 }finally{second.close();}
 // Without Reader settings, the shared profile still provides the starting point.
 const sharedOnly=await readerEnvironment({storage:{'edu-a11y:v1':JSON.stringify({theme:'contrast',size:150,dyslexia:true})}});
 try{assert.equal(sharedOnly.api.state.accessibility.theme,'highContrast');assert.equal(sharedOnly.api.state.accessibility.fontScale,1.5);}finally{sharedOnly.close();}
});
test('Reader starts in English like v1.1.2 in a Greek browser and honours a saved language',async()=>{
 const ctx=await readerEnvironment({language:null,navigatorLanguage:'el-GR'});
 try{assert.equal(ctx.api.state.language,'en');assert.equal(document.documentElement.lang,'en');}finally{ctx.close();}
 const saved=await readerEnvironment({language:'el',navigatorLanguage:'en-US'});
 try{assert.equal(saved.api.state.language,'el');}finally{saved.close();}
});
test('Escape keeps focus when the sidebar is closed; TTS errors reset the speech controls',async()=>{
 const ctx=await readerEnvironment();try{
 const {api,w}=ctx;const button=document.querySelector('.reader-actions button');button.focus();assert.equal(api.els.sidebar.classList.contains('open'),false);
 button.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(document.activeElement,button);
 api.els.menuButton.click();assert.equal(api.els.sidebar.classList.contains('open'),true);api.els.searchButton.focus();
 document.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(api.els.sidebar.classList.contains('open'),false);assert.equal(document.activeElement,api.els.menuButton);
 api.openTextDocument('<p>One sentence. Two sentences.</p>','One sentence. Two sentences.','Fixture');await api.tools.read();assert.equal(api.els.stopSpeechButton.disabled,false);
 ctx.synth.utterances[0].onerror();assert.equal(api.els.stopSpeechButton.disabled,true);assert.equal(ctx.synth.utterances.length,1);
 }finally{ctx.close();}
});
test('AI help previews only the chosen passage, cancels without network, and displays plain text',async()=>{
 const oldFetch=globalThis.fetch;
 const configured=await readerEnvironment();try{
 // Configure through the real wizard, including its nonpersistent key step.
 document.querySelectorAll('.reader-actions button')[3].click();let dialog=document.querySelector('.edu-dialog');let select=dialog.querySelector('select');select.value='groq';select.dispatchEvent(new configured.w.Event('change'));dialog.querySelector('.edu-actions button:last-child').click();await tick();dialog.querySelector('.edu-actions button:last-child').click();await tick();dialog.querySelector('input[type=password]').value='sk-test-LEAKCHECK-123';dialog.querySelector('input[type=password]').dispatchEvent(new configured.w.Event('input'));dialog.querySelector('.edu-actions button:last-child').click();await tick();dialog.querySelector('.edu-actions button:last-child').click();await tick();
 const panel=configured.api.tools.aiPanel();panel.body.querySelector('textarea').value='Only this passage';let calls=[];globalThis.fetch=async(url,init)=>{calls.push({url,init});return new Response(JSON.stringify({choices:[{message:{content:'<img src=x onerror=bad()> AI generated explanation'}}]}));};
 panel.body.querySelector('button').click();await tick();let disclosure=document.querySelectorAll('.edu-dialog')[1];disclosure.querySelector('.edu-actions button').click();await tick();assert.equal(calls.length,0);
 panel.body.querySelector('button').click();await tick();disclosure=document.querySelectorAll('.edu-dialog')[1];disclosure.querySelector('input[type=checkbox]').checked=true;disclosure.querySelector('.edu-actions button:last-child').click();await tick();const preview=document.querySelectorAll('.edu-dialog')[1];assert.match(preview.querySelector('textarea').value,/Only this passage/);assert.doesNotMatch(preview.querySelector('textarea').value,/sk-test/);preview.querySelector('.edu-actions button:last-child').click();await tick();await tick();assert.equal(calls.length,1);assert.equal(calls[0].url,'/api/ai-proxy/groq/complete','Groq blocks browser CORS, so the launcher proxy is used directly');assert.equal(JSON.parse(calls[0].init.body).body.messages[1].content,'Only this passage');assert.match(panel.body.querySelector('.ai-output').textContent,/<img/);assert.equal(panel.body.querySelector('.ai-output img'),null);panel.close(false);
 }finally{globalThis.fetch=oldFetch;configured.close();}
});
