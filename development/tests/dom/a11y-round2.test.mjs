import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { environment,creatorEnvironment,tick } from '../helpers/environment.mjs';
import { readerEnvironment } from '../helpers/reader-environment.mjs';
import { normaliseSettings,loadSettings,applySettings } from '../../shared/a11y-settings.js';
import { renderSandbox,updateSandboxSettings } from '../../shared/frame-client.js';

test('paragraph spacing migrates old settings, clamps, persists and exposes a CSS variable',async()=>{
  const dom=await environment();try{
    localStorage.setItem('edu-a11y:v1',JSON.stringify({dyslexia:true,size:140}));
    assert.equal(loadSettings().paragraphSpacing,null);assert.equal(loadSettings().size,140);
    assert.equal(normaliseSettings({paragraphSpacing:-1}).paragraphSpacing,0);assert.equal(normaliseSettings({paragraphSpacing:99}).paragraphSpacing,3);
    assert.equal(normaliseSettings({paragraphSpacing:'invalid'}).paragraphSpacing,null);
    applySettings({...loadSettings(),paragraphSpacing:2.4});assert.equal(loadSettings().paragraphSpacing,2.4);
    assert.equal(document.documentElement.style.getPropertyValue('--edu-paragraph'),'2.4em');
    applySettings({...loadSettings(),paragraphSpacing:null});assert.equal(loadSettings().paragraphSpacing,null);
    assert.equal(document.documentElement.dataset.paragraphSpacing,'false');assert.equal(document.documentElement.style.getPropertyValue('--edu-paragraph'),'');
  }finally{dom.window.close();}
});
test('Creator paragraph slider has a label, spoken value, storage and sandbox settings channel',async()=>{
  const ctx=await creatorEnvironment();try{
    [...document.querySelectorAll('.edu-actions button')].find(b=>b.textContent==='Reading and accessibility settings').click();
    const slider=document.querySelector('[data-setting=paragraphSpacing]');assert.ok(slider.closest('label'));assert.equal(slider.type,'range');assert.equal(slider.max,'3');
    const stored=localStorage.getItem('edu-a11y:v1');
    slider.value=2;slider.dispatchEvent(new ctx.w.Event('input'));assert.equal(slider.getAttribute('aria-valuetext'),'2.0 times the font size');assert.equal(localStorage.getItem('edu-a11y:v1'),stored,'input only previews');
    slider.dispatchEvent(new ctx.w.Event('change'));assert.equal(loadSettings().paragraphSpacing,2);
    ctx.api.setMode('preview');assert.equal(document.getElementById('previewFrame').__payload.settings.paragraphSpacing,2);
    slider.value=2.5;slider.dispatchEvent(new ctx.w.Event('input'));assert.equal(document.getElementById('previewFrame').__payload.settings.paragraphSpacing,2.5);
  }finally{ctx.close();}
});
test('Reader settings preserve current frame anchor, pass paragraph spacing and leave keyboard focus unchanged',async()=>{
  const ctx=await readerEnvironment();try{
    const {api,w}=ctx,frame=api.els.frame;api.state.format='html';api.state.textRaw='<p id="visible">Visible paragraph</p>';frame.hidden=false;frame.__renderId=1;
    frame.contentWindow.postMessage=data=>{if(data.type==='position-request')api.handleFrameMessage({origin:'null',source:frame.contentWindow,data:{source:'edu-ebook-reader',renderId:frame.__renderId,type:'position-response',id:data.id,position:{index:4,id:'visible',offset:-12,ratio:.55}}});};
    const panel=api.tools.settings(),slider=panel.body.querySelector('[data-setting=paragraphSpacing]');slider.focus();slider.value=2.3;slider.dispatchEvent(new w.Event('input'));await tick();
    assert.equal(document.activeElement,slider);assert.equal(api.state.accessibility.paragraphSpacing,2.3);
    assert.equal(frame.__payload.settings.paragraphSpacing,2.3);assert.equal(frame.__payload.position.id,'visible');assert.equal(frame.__payload.position.offset,-12);assert.equal(frame.__payload.position.ratio,.55);
    assert.equal(localStorage.getItem('edu-ebook-reader:accessibility'),null,'Reader input does not write storage');
    slider.dispatchEvent(new w.Event('change'));assert.equal(JSON.parse(localStorage.getItem('edu-ebook-reader:accessibility')).paragraphSpacing,2.3);panel.close(true);
  }finally{ctx.close();}
});
test('sandbox runtime captures first visible block and restores anchor or scroll ratio without focus',async()=>{
  const source=await fs.readFile('shared/frame.js','utf8');
  for(const anchor of [true,false]){
    const dom=new JSDOM('<script src="http://localhost/shared/frame.js"></script><p id="before">Before</p><p id="visible">Visible</p><button>Keep focus</button>',{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/'}),w=dom.window;
    try{
      Object.defineProperty(w.document,'currentScript',{value:w.document.querySelector('script')});
      Object.defineProperty(w.document.documentElement,'scrollHeight',{value:2400});
      w.innerHeight=400;w.scrollY=200;const positions=[],messages=[];w.scrollTo=options=>positions.push(options.top);w.postMessage=data=>messages.push(data);w.requestAnimationFrame=fn=>fn();
      w.__eduRendered=true;w.__eduRenderId=1;w.__eduSettings={paragraphSpacing:2};
      w.__eduPosition={id:anchor?'visible':'missing',index:anchor?1:-1,offset:-10,ratio:.4};
      w.document.getElementById('before').getBoundingClientRect=()=>({top:-200,bottom:-50,height:150});
      w.document.getElementById('visible').getBoundingClientRect=()=>({top:50,bottom:200,height:150});
      const focused=w.document.querySelector('button');focused.focus();w.eval(source);await tick();
      assert.equal(positions.at(-1),anchor?260:800);assert.equal(w.document.activeElement,focused);
      w.dispatchEvent(new w.MessageEvent('message',{source:w,data:{source:'edu-ebook-reader',renderId:1,type:'position-request',id:7}}));
      const result=messages.find(m=>m.type==='position-response');assert.equal(result.id,7);assert.equal(result.position.id,'visible');assert.equal(result.position.index,1);assert.equal(result.position.ratio,.1);
      assert.match(w.document.getElementById('edu-frame-preferences').textContent,/margin-block:2em/);
      w.dispatchEvent(new w.Event('scroll'));await new Promise(resolve=>setTimeout(resolve,130));
      assert.equal(messages.find(m=>m.type==='position-update').position.id,'visible');
      w.dispatchEvent(new w.MessageEvent('message',{source:w,data:{source:'edu-sandbox',renderId:0,type:'settings',settings:{paragraphSpacing:3}}}));
      assert.match(w.document.getElementById('edu-frame-preferences').textContent,/margin-block:2em/);
    }finally{w.close();}
  }
});

test('default spacing preserves book CSS and never overrides dialog or guide paragraphs',async()=>{
  const css=await fs.readFile('shared/a11y-settings.css','utf8');
  const dom=new JSDOM('<style>p{margin-block-start:0px;margin-block-end:0px;text-indent:24px}</style><div id="editor"><p>Book</p></div><div class="edu-dialog"><p>Dialog</p></div><style>'+css+'</style>',{runScripts:'outside-only'});
  try{
    applySettings(normaliseSettings(),dom.window.document.documentElement,false);
    assert.equal(dom.window.getComputedStyle(dom.window.document.querySelector('#editor p')).marginBlockStart,'0px');
    applySettings({paragraphSpacing:2},dom.window.document.documentElement,false);
    assert.equal(dom.window.getComputedStyle(dom.window.document.querySelector('.edu-dialog p')).marginBlockStart,'0px');
    assert.doesNotMatch(css,/^p\s*\{/m);
  }finally{dom.window.close();}
  const frameSource=await fs.readFile('shared/frame.js','utf8');
  const frame=new JSDOM('<head><script src="http://localhost/shared/frame.js"></script><style>p{margin-block-start:0px;margin-block-end:0px}</style></head><body><p>Book</p></body>',{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/'});
  try{
    const w=frame.window;Object.defineProperty(w.document,'currentScript',{value:w.document.querySelector('script')});w.__eduRendered=true;w.__eduSettings={paragraphSpacing:null};w.eval(frameSource);
    assert.doesNotMatch(w.document.getElementById('edu-frame-preferences').textContent,/margin-block/);
    assert.equal(w.getComputedStyle(w.document.querySelector('p')).marginBlockStart,'0px');
  }finally{frame.window.close();}
});

test('Reader accepts a frame snapshot delayed by 500ms and uses cached scroll on timeout',async()=>{
  for(const delayed of [true,false]){
    const ctx=await readerEnvironment();try{
      const {api,w}=ctx,frame=api.els.frame;api.state.format='html';api.state.bookKey='same-book';api.state.textRaw='<p id="visible">Visible</p>';frame.hidden=false;frame.__renderId=1;
      const reply=(type,id,ratio)=>api.handleFrameMessage({origin:'null',source:frame.contentWindow,data:{source:'edu-ebook-reader',renderId:1,type,id,position:{index:0,id:'visible',offset:-14,ratio}}});
      reply('position-update',undefined,.4);
      frame.contentWindow.postMessage=data=>{if(delayed && data.type==='position-request')w.setTimeout(()=>reply('position-response',data.id,.6),500);};
      api.setAccessibility({paragraphSpacing:2});
      await new Promise(resolve=>setTimeout(resolve,delayed?650:1350));
      assert.equal(frame.__payload.position.ratio,delayed?.6:.4);assert.equal(frame.__payload.position.id,'visible');
    }finally{ctx.close();}
  }
});

test('Reader discards text snapshots across book changes even after render:false',async()=>{
  const ctx=await readerEnvironment();try{
    const {api}=ctx,pane=api.els.textViewer;api.state.format='text';api.state.bookKey='first';api.openTextDocument('<p>First</p>','First','Text');
    pane.scrollTop=500;Object.defineProperty(pane,'scrollHeight',{value:1000});Object.defineProperty(pane,'clientHeight',{value:200});
    api.setAccessibility({paragraphSpacing:2},{render:false});
    api.state.bookKey='second';pane.scrollTop=80;
    api.setAccessibility({paragraphSpacing:2.5});await tick();
    assert.equal(pane.scrollTop,80,'old book ratio must not be restored');
  }finally{ctx.close();}
});

test('font bytes are fetched once and transferred only once per sandbox document',async()=>{
  const dom=await environment('<iframe></iframe>'),oldFetch=globalThis.fetch,oldReader=globalThis.FileReader;let fetches=0;const messages=[];
  globalThis.fetch=async()=>{fetches++;return {ok:true,blob:async()=>({})};};
  globalThis.FileReader=class{readAsDataURL(){this.result='data:font/otf;base64,AA==';queueMicrotask(()=>this.onload());}};
  try{
    const frame=document.querySelector('iframe');renderSandbox(frame,'<p>Text</p>');frame.contentWindow.postMessage=data=>messages.push(data);
    updateSandboxSettings(frame,{dyslexia:true});await tick();
    updateSandboxSettings(frame,{dyslexia:true,paragraphSpacing:2});await tick();
    updateSandboxSettings(frame,{dyslexia:false});updateSandboxSettings(frame,{dyslexia:true});await tick();
    assert.equal(fetches,1);assert.equal(messages.filter(m=>m.font).length,1);assert.ok(messages.at(-1).settings.dyslexia);
    renderSandbox(frame,'<p>New document</p>');frame.contentWindow.postMessage=data=>messages.push(data);
    updateSandboxSettings(frame,{dyslexia:true});await tick();
    assert.equal(fetches,1);assert.equal(messages.filter(m=>m.font).length,2,'a new opaque document needs its own font');
  }finally{globalThis.fetch=oldFetch;globalThis.FileReader=oldReader;dom.window.close();}
});
test('Reader text reflow restores its visible paragraph and a pending frame snapshot cannot undo navigation',async()=>{
  const ctx=await readerEnvironment();try{
    const {api,w}=ctx,pane=api.els.textViewer;api.state.format='text';
    api.openTextDocument('<p>Before</p><p>Visible</p>','Before Visible','Text');
    pane.scrollTop=500;pane.getBoundingClientRect=()=>({top:100,bottom:500});
    let before=api.els.textViewer.querySelectorAll('p');
    before[0].getBoundingClientRect=()=>({top:-100,bottom:50,height:150});before[1].getBoundingClientRect=()=>({top:90,bottom:190,height:100});
    const focus=document.querySelector('.reader-actions button');focus.focus();
    api.setAccessibility({paragraphSpacing:2.5});
    const after=api.els.textViewer.querySelectorAll('p');after[1].getBoundingClientRect=()=>({top:290,bottom:390,height:100});
    await tick();assert.equal(pane.scrollTop,700);assert.equal(document.activeElement,focus);
    api.state.format='html';api.state.textRaw='<p>Current</p>';api.els.frame.hidden=false;api.els.frame.__renderId=1;
    let snapshot;api.els.frame.contentWindow.postMessage=data=>{snapshot=data;};
    api.setAccessibility({paragraphSpacing:2});assert.equal(snapshot.type,'position-request');
    api.state.currentDocPath='new-chapter.html';
    api.handleFrameMessage({origin:'null',source:api.els.frame.contentWindow,data:{source:'edu-ebook-reader',renderId:1,type:'position-response',id:snapshot.id,position:{id:'',index:-1,offset:0,ratio:.5}}});
    await tick();assert.equal(api.els.frame.__renderId,1,'obsolete snapshot must not trigger a render');
  }finally{ctx.close();}
});

test('sandbox applyPreferences applies theme and reduceMotion while leaving omitted Reader attributes untouched',async()=>{
  const frameSource=await fs.readFile('shared/frame.js','utf8');
  const dom=new JSDOM('<head><script src="http://localhost/shared/frame.js"></script></head><body><p>Preview</p><a href="#">Link</a></body>',{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/'});
  try{
    const w=dom.window;Object.defineProperty(w.document,'currentScript',{value:w.document.querySelector('script')});
    w.requestAnimationFrame=fn=>fn();w.scrollTo=()=>{};
    w.__eduRendered=true;w.__eduRenderId=1;w.__eduSettings={theme:'dark',reduceMotion:true};
    w.eval(frameSource);
    assert.equal(w.document.documentElement.dataset.theme,'dark');
    assert.equal(w.document.documentElement.dataset.reducedMotion,'true');
    const style=w.document.getElementById('edu-frame-preferences');
    assert.match(style.textContent,/background:#17211f!important/);
    assert.match(style.textContent,/animation:none!important;transition:none!important;scroll-behavior:auto!important/);
    w.dispatchEvent(new w.MessageEvent('message',{source:w,data:{source:'edu-sandbox',renderId:1,type:'settings',settings:{theme:'contrast',reduceMotion:false}}}));
    assert.equal(w.document.documentElement.dataset.theme,'contrast');
    assert.equal(w.document.documentElement.dataset.reducedMotion,'false');
    assert.match(style.textContent,/background-color:#000!important/);
    assert.doesNotMatch(style.textContent,/animation:none/);
    w.dispatchEvent(new w.MessageEvent('message',{source:w,data:{source:'edu-sandbox',renderId:1,type:'settings',settings:{theme:'default',reduceMotion:false}}}));
    assert.equal(w.document.documentElement.dataset.theme,'default');
    assert.doesNotMatch(style.textContent,/background-color:#000|background:#17211f/);
    await tick();
  }finally{dom.window.close();}
  const readerDom=new JSDOM('<html data-theme="dark" data-reduced-motion="true"><head><script src="http://localhost/shared/frame.js"></script></head><body><p>Book</p></body></html>',{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/'});
  try{
    const w=readerDom.window;Object.defineProperty(w.document,'currentScript',{value:w.document.querySelector('script')});
    w.__eduRendered=true;w.__eduRenderId=1;w.__eduSettings={paragraphSpacing:null,dyslexia:false};
    w.eval(frameSource);
    assert.equal(w.document.documentElement.dataset.theme,'dark');
    assert.equal(w.document.documentElement.dataset.reducedMotion,'true');
    assert.equal(w.document.getElementById('edu-frame-preferences').textContent,'');
  }finally{readerDom.window.close();}
});
