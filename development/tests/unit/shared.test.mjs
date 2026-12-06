import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { environment, dictionaries, tick } from '../helpers/environment.mjs';
import { getKey,setKey,clearAllKeys,maskKey } from '../../shared/key-storage.js';
import { setLanguage,t } from '../../shared/i18n.js';
import { sanitizeHTML,safeUrl } from '../../shared/sanitize.js';
import { chunkSentences,TTS } from '../../shared/tts.js';
import { normaliseSettings,applySettings } from '../../shared/a11y-settings.js';
import { requireConsent,payloadPreview } from '../../shared/consent.js';
test('key storage defaults to session, persistence needs explicit consent, clearAll preserves unrelated data',async()=>{
  const dom=await environment();
  setKey('groq','sk-test-LEAKCHECK-123');assert.equal(localStorage.length,0);assert.equal(getKey('groq'),'sk-test-LEAKCHECK-123');
  assert.throws(()=>setKey('groq','secret',{remember:true}));
  setKey('groq','persist',{remember:true,consent:true});assert.equal(sessionStorage.length,0);assert.equal(localStorage.getItem('edu-ai:key:groq'),'persist');
  setKey('mistral','session');localStorage.setItem('other','keep');clearAllKeys();assert.equal(getKey('groq'),'');assert.equal(getKey('mistral'),'');assert.equal(localStorage.getItem('other'),'keep');assert.equal(maskKey('abcdef'),'••••cdef');dom.window.close();
});
test('Greek and English catalogs have identical nonempty keys and placeholders',async()=>{
  for(const base of ['shared/i18n','epub-creator/i18n']){
    const {en,el}=await dictionaries(base);assert.deepEqual(Object.keys(en).sort(),Object.keys(el).sort());
    for(const key of Object.keys(en)){assert.ok(en[key].trim()&&el[key].trim(),key);assert.deepEqual(en[key].match(/\{\w+\}/g)||[],el[key].match(/\{\w+\}/g)||[],key);}
  }
  const dom=await environment();setLanguage('el');assert.equal(document.documentElement.lang,'el');assert.equal(t('step',{n:2,total:6}),'Βήμα 2 από 6');dom.window.close();
});
test('sanitizer rejects active HTML, obfuscated protocols, SVG and srcdoc but preserves semantic alternatives',async()=>{
  const dom=await environment();
  const clean=sanitizeHTML('<script>evil()</script><img src=x onerror="evil()" alt="diagram" aria-describedby="long" lang="el"><a href="java&#x09;script:evil()">bad</a><iframe srcdoc="evil"></iframe><svg onload="evil()"></svg><section epub:type="chapter"><h1>Title</h1></section>');
  assert.doesNotMatch(clean,/onerror|javascript:|<script|<iframe|<svg|srcdoc/);assert.match(clean,/alt="diagram"/);assert.match(clean,/epub:type="chapter"/);assert.match(clean,/aria-describedby="long"/);
  assert.equal(safeUrl('jav\nascript:x'),false);assert.equal(safeUrl('//evil.example'),false);assert.equal(safeUrl('../chapter.xhtml#part'),true);dom.window.close();
});
test('sanitizer preserves safe column styles and strips CSS resource loading',async()=>{
  const dom=await environment();const clean=sanitizeHTML('<div style="grid-template-columns:40% 60%;position:fixed;background-image:url(https://evil.example/x);text-align:center">Columns</div>');assert.match(clean,/grid-template-columns/);assert.match(clean,/text-align/);assert.doesNotMatch(clean,/position|url|evil.example|background-image/);dom.window.close();
});
test('TTS never truncates text, chunks long sentences, queues safely and supports pause/resume/stop',()=>{
  const text='First sentence. '+ 'word '.repeat(4000)+'End.';const chunks=chunkSentences(text);assert.equal(chunks.join(''),text);assert.ok(chunks.every(c=>c.length<=200));
  for(const sample of ['Hello.World.','Dr.X: 3.14! Ελληνικά;終。次！','  ...???  ','no punctuation',''])assert.equal(chunkSentences(sample).join(''),sample);
  const calls=[];const utterances=[];const synth={getVoices:()=>[],speak:u=>utterances.push(u),cancel:()=>calls.push('stop'),pause:()=>calls.push('pause'),resume:()=>calls.push('resume')};
  class Utterance{constructor(text){this.text=text;}}
  const highlights=[];const speech=new TTS({synth,Utterance,onHighlight:r=>highlights.push(r)});speech.speak('First. Second.',{rate:1.2});utterances[0].onstart();assert.equal(highlights.at(-1).text,'First. ');utterances[0].onend();assert.equal(utterances[1].text,'Second.');speech.pause();speech.resume();speech.stop();assert.deepEqual(calls,['stop','pause','resume','stop']);
});
test('settings clamp ranges and apply CSS variables and reduced motion',async()=>{
  const dom=await environment();globalThis.matchMedia=()=>({matches:true});const value=normaliseSettings({size:900,lineHeight:0,letterSpacing:2});assert.equal(value.size,200);assert.equal(value.lineHeight,1.4);assert.equal(value.letterSpacing,.2);assert.equal(value.reduceMotion,true);applySettings(value);assert.equal(document.documentElement.style.getPropertyValue('--edu-size'),'200%');assert.equal(document.documentElement.dataset.reducedMotion,'true');dom.window.close();
});
test('consent preview displays exact messages and count, cancelling sends no approval and restores focus',async()=>{
  const dom=await environment();localStorage.setItem('edu-ai:disclosure:groq:v1','yes');
  const opener=document.createElement('button');document.body.append(opener);opener.focus();
  const messages=[{role:'system',content:'Exact system.'},{role:'user',content:'name@example.com'}];const promise=requireConsent({provider:'groq',model:'test',messages,destination:'https://api.groq.com'});await tick();
  assert.equal(document.querySelector('textarea').value,payloadPreview(messages));assert.ok(document.querySelector('dialog').textContent.includes(String(payloadPreview(messages).length)));assert.equal(document.activeElement,document.querySelector('.edu-actions button'));
  document.querySelector('.edu-actions button').click();assert.equal(await promise,false);assert.equal(document.activeElement,opener);dom.window.close();
});
test('provider configuration uses five allow-listed destinations, no placeholders and locally shipped OFL font',async()=>{
  const config=JSON.parse(await fs.readFile('shared/providers.config.json'));assert.deepEqual(Object.keys(config.providers),['gemini','openrouter','groq','mistral','ollama']);assert.match(config.verifiedOn,/^\d{4}-\d{2}-\d{2}$/);assert.doesNotMatch(JSON.stringify(config),/<S2/);
  assert.ok((await fs.stat('shared/fonts/AtkinsonHyperlegible-Regular.ttf')).size>30000);assert.match(await fs.readFile('shared/fonts/OFL.txt','utf8'),/SIL OPEN FONT LICENSE/);
});
