import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import JSZip from 'jszip';
import { readerEnvironment } from '../helpers/reader-environment.mjs';import { tick } from '../helpers/environment.mjs';

test('Reader reset uses about:blank under file:// and revokes its book payload',async()=>{
 const ctx=await readerEnvironment();try{
  ctx.w.FILE_MODE=true;
  ctx.api.els.frame.__payload={html:'Private book'};
  ctx.api.resetBook();
  assert.equal(ctx.api.els.frame.src,'about:blank');
  assert.equal(ctx.api.els.frame.__payload,null);
 }finally{ctx.close();}
});

test('Reader text and Markdown imports never create executable local script elements',async()=>{
 const ctx=await readerEnvironment();try{
  for(const name of ['unsafe.txt','unsafe.md']){
   const bytes=Buffer.from('<p>Safe text</p><script src="file:///private/inject.js"></script>');
   Object.assign(bytes,{name,type:'',size:bytes.length,text:async()=>bytes.toString('utf8')});
   await ctx.api.handleFileInput({target:{files:[bytes],value:name}});
   assert.match(ctx.api.els.textViewer.textContent,/Safe text/);
   assert.equal(ctx.api.els.textViewer.querySelector('script'),null,name);
  }
 }finally{ctx.close();}
});
test('Reader continues to open supplied text, Markdown, HTML, FB2, ODT and CBZ samples',async()=>{
 const ctx=await readerEnvironment();try{
 for(const name of ['sample-text.txt','sample-note.md','sample-page.html','sample-book.fb2','sample-document.odt','sample-comic.cbz']){
   const bytes=await fs.readFile('ebook-reader/'+name);bytes.name=name;bytes.type='';bytes.size=bytes.length;bytes.text=async()=>bytes.toString('utf8');
   await ctx.api.handleFileInput({target:{files:[bytes],value:name}});assert.ok(ctx.api.state.format,name);assert.ok(ctx.api.state.toc.length,name);assert.ok(ctx.api.state.learning,name);assert.equal(ctx.api.els.bookmarkButton.disabled,false,name);
 }
 const zip=new JSZip();zip.file('word/document.xml','<w:document xmlns:w="urn:test"><w:body><w:p><w:r><w:t>DOCX fixture</w:t></w:r></w:p></w:body></w:document>');const docx=await zip.generateAsync({type:'nodebuffer'});Object.assign(docx,{name:'test.docx',type:'',size:docx.length});await ctx.api.handleFileInput({target:{files:[docx],value:'test.docx'}});assert.equal(ctx.api.state.format,'docx');assert.match(ctx.api.els.textViewer.textContent,/DOCX fixture/);
 }finally{ctx.close();}
});
test('Reader keeps PDF and CBZ page navigation bounded',async()=>{
 const ctx=await readerEnvironment();try{
 const {api}=ctx;api.state.format='cbz';api.state.bookKey='cbz-fixture';api.loadLearningRecord();api.state.imagePages=[{label:'one',url:'data:image/png;base64,AAAA'},{label:'two',url:'data:image/png;base64,AAAA'}];api.renderCbzPage(0);api.goRelative(-1);assert.equal(api.state.currentImagePage,0);api.goRelative(1);assert.equal(api.state.currentImagePage,1);api.goRelative(1);assert.equal(api.state.currentImagePage,1);assert.equal(api.els.nextButton.disabled,true);
 api.els.pdfCanvas.getContext=()=>({setTransform(){},fillRect(){},clearRect(){}});let extracted=0;
 api.state.format='pdf';api.state.pdfPageCount=2;api.state.pdfDoc={getPage:async()=>({getViewport:({scale})=>({width:600*scale,height:800*scale}),render:()=>({promise:Promise.resolve()}),getTextContent:async()=>{extracted++;return {items:[{str:'PDF fixture'}]};}})};
 await api.renderPdfPage(-5);assert.equal(api.state.pdfPage,1);await api.renderPdfPage(999);assert.equal(api.state.pdfPage,2);assert.equal(api.els.nextButton.disabled,true);assert.match(api.els.pdfText.textContent,/PDF fixture/);
 api.state.pdfTextAllowed=false;const before=extracted;await api.renderPdfPage(1);assert.equal(extracted,before);assert.match(api.els.pdfText.textContent,/does not permit/);
 }finally{ctx.close();}
});
test('Delete local Reader data erases legacy positions, learning and keys while preserving unrelated storage',async()=>{
 const ctx=await readerEnvironment();try{
 localStorage.setItem('edu-ebook:private-book:123','{"index":2}');localStorage.setItem('edu-ebook-reader:learning:private-book','{"notes":["private"]}');localStorage.setItem('edu-ai:key:groq','SECRET');sessionStorage.setItem('edu-ai:key:gemini','SESSION_SECRET');localStorage.setItem('unrelated','keep');
 [...document.querySelectorAll('.reader-actions button')].find(b=>b.textContent==='Delete local data').click();await tick();document.querySelector('.edu-dialog .edu-actions button:last-child').click();await tick();assert.equal(localStorage.getItem('edu-ebook:private-book:123'),null);assert.equal(localStorage.getItem('edu-ebook-reader:learning:private-book'),null);assert.equal(localStorage.getItem('edu-ai:key:groq'),null);assert.equal(sessionStorage.getItem('edu-ai:key:gemini'),null);assert.equal(localStorage.getItem('unrelated'),'keep');assert.equal(ctx.api.state.format,null);
 }finally{ctx.close();}
});
test('notes export contains learning records and no stored API keys',async()=>{
 const ctx=await readerEnvironment();try{
 const {api,w}=ctx;api.state.format='text';api.state.bookKey='fixture';api.state.bookTitle='Fixture';api.loadLearningRecord();api.els.noteInput.value='A useful note';api.saveNote();localStorage.setItem('edu-ai:key:groq','sk-test-LEAKCHECK-123');let payload;
 w.Blob=class{constructor(parts){payload=parts.join('');}};w.HTMLAnchorElement.prototype.click=function(){};api.exportLearning();assert.match(payload,/A useful note/);assert.doesNotMatch(payload,/sk-test-LEAKCHECK-123|Authorization|apiKey/);
 }finally{ctx.close();}
});
