import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import axe from 'axe-core';
import { creatorEnvironment,tick } from '../helpers/environment.mjs';
import { providerWizard } from '../../shared/provider-wizard.js';
import { requireConsent } from '../../shared/consent.js';
import { settingsPanel } from '../../shared/settings-panel.js';
async function check(w){w.eval(axe.source);const result=await w.axe.run(w.document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},rules:{'color-contrast':{enabled:false}}});assert.equal(result.violations.length,0,JSON.stringify(result.violations.map(v=>({id:v.id,help:v.help,nodes:v.nodes.map(n=>n.target)}))));}
test('axe: initial Creator has no machine-detectable WCAG A/AA violations',async()=>{const ctx=await creatorEnvironment();try{await check(ctx.w);}finally{ctx.close();}});
test('axe: all six beginner guide states, keyboard focus and Escape return',async()=>{
  const ctx=await creatorEnvironment();try{
    ctx.api.state.meta.creator='Fixture author';ctx.api.els.bookCreator.value='Fixture author';const opener=ctx.w.document.querySelector('nav.edu-actions button');opener.focus();opener.click();
    for(let i=0;i<6;i++){
      assert.equal(document.activeElement.localName,'h3');await check(ctx.w);
      if(i<5){document.querySelector('.edu-dialog .edu-actions button:last-child').click();await tick();}
    }
    const dialog=document.querySelector('.edu-dialog');dialog.dispatchEvent(new ctx.w.Event('cancel',{cancelable:true}));await tick();assert.equal(document.activeElement,opener);
  }finally{ctx.close();}
});
test('axe: provider wizard steps, consent preview and accessibility settings',async()=>{
  const ctx=await creatorEnvironment();try{
    const wizard=providerWizard({provider:'groq',model:'test'});
    for(let i=0;i<4;i++){if(i===2){document.querySelector('.edu-dialog input[type=password]').value='FAKEKEY';document.querySelector('.edu-dialog input[type=password]').dispatchEvent(new ctx.w.Event('input'));}await check(ctx.w);if(i<3){wizard.yes.click();await tick();}}
    wizard.close(false);localStorage.setItem('edu-ai:disclosure:groq:v1','yes');
    const pending=requireConsent({provider:'groq',model:'test',messages:[{role:'user',content:'Short passage'}],destination:'https://api.groq.com'});await tick();await check(ctx.w);document.querySelector('.edu-dialog .edu-actions button').click();await pending;
    const settings=settingsPanel();await check(ctx.w);settings.close(false);
  }finally{ctx.close();}
});
test('file controls are real buttons; tabs handle Arrow/Home/End and language changes html lang',async()=>{
  const ctx=await creatorEnvironment();try{
    for(const id of ['openProjectButton','coverButton','addAssetsButton'])assert.equal(document.getElementById(id).localName,'button');
    const {visualTab,sourceTab,previewTab}=ctx.api.els;
    visualTab.dispatchEvent(new ctx.w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));assert.equal(document.activeElement,sourceTab);assert.equal(sourceTab.getAttribute('aria-selected'),'true');assert.equal(visualTab.tabIndex,-1);
    sourceTab.dispatchEvent(new ctx.w.KeyboardEvent('keydown',{key:'End',bubbles:true}));assert.equal(document.activeElement,previewTab);
    previewTab.dispatchEvent(new ctx.w.KeyboardEvent('keydown',{key:'Home',bubbles:true}));assert.equal(document.activeElement,visualTab);
    ctx.api.state.uiLanguage='el';ctx.api.applyLanguage();assert.equal(document.documentElement.lang,'el');assert.equal(document.querySelector('nav.edu-actions button').textContent,'Οδηγός αρχαρίων');
    const css=await fs.readFile('shared/a11y-settings.css','utf8');assert.match(css,/min-width:24px;min-height:24px/);assert.match(css,/:focus-visible/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/scroll-padding-top/);
  }finally{ctx.close();}
});
test('malicious imported and pasted HTML cannot execute in the Creator origin',async()=>{
  const ctx=await creatorEnvironment();try{
    ctx.api.state.chapters[0].content='<h1>Test</h1><img src=x onerror="window.stolen=localStorage"><a href="javascript:alert(1)">x</a><script>window.stolen=1</script><iframe srcdoc="evil"></iframe>';
    ctx.api.loadCurrentChapterIntoEditor();assert.doesNotMatch(ctx.api.els.visualEditor.innerHTML,/onerror|javascript:|<script|<iframe/);
    ctx.api.insertHtmlIntoVisualEditor('<img src=x onerror="bad()"><script>bad()</script>');assert.doesNotMatch(ctx.api.els.visualEditor.innerHTML,/onerror|<script/);assert.equal(ctx.w.stolen,undefined);
  }finally{ctx.close();}
});

test('Creator visual/source round trip retains safe MathML and its superscript structure',async()=>{
  const ctx=await creatorEnvironment();try{
    const formula='<math display="block"><msup><mi>x</mi><mn>2</mn></msup><mo>+</mo><mi>y</mi></math>';
    ctx.api.state.chapters[0].content='<h1>Formula</h1>'+formula;
    ctx.api.loadCurrentChapterIntoEditor();
    assert.ok(ctx.api.els.visualEditor.querySelector('math msup mi'));
    ctx.api.els.visualEditor.querySelector('h1').textContent='Updated formula';
    ctx.api.els.sourceTab.click();
    assert.match(ctx.api.state.chapters[0].content,/<math display="block"><msup><mi>x<\/mi><mn>2<\/mn><\/msup>/);
    ctx.api.els.visualTab.click();assert.equal(ctx.api.els.visualEditor.querySelector('math msup mn').textContent,'2');
  }finally{ctx.close();}
});
test('image alt errors block export and content edits clear conformance attestation',async()=>{
  const ctx=await creatorEnvironment();try{
    ctx.api.state.meta.creator='Author';ctx.api.els.bookCreator.value='Author';ctx.api.state.chapters[0].content='<h1>Test</h1><img src="data:image/png;base64,AAAA" alt="">';ctx.api.loadCurrentChapterIntoEditor();
    assert.ok(ctx.api.validateProject().errors.length);await ctx.api.exportEpub();assert.equal(ctx.w.__downloads.length,0);assert.equal(ctx.api.els.validationExportButton.hidden,true);
    ctx.api.state.meta.a11y={attested:true};ctx.api.markDirty();assert.equal(ctx.api.state.meta.a11y.attested,false);
  }finally{ctx.close();}
});
