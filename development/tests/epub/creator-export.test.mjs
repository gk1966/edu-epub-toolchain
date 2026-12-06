import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {creatorEnvironment} from '../helpers/environment.mjs';
test('real Creator export produces first STORED mimetype, consistent OPF/nav/XHTML and accessibility metadata without keys',async()=>{
  const ctx=await creatorEnvironment();try{
    const {api,w}=ctx;api.state.meta.creator='Example Author';api.els.bookCreator.value='Example Author';api.state.meta.title='Accessible fixture';api.els.bookTitle.value='Accessible fixture';
    api.state.meta.a11y={summary:'A text-only book with structured navigation.',hazard:'none',sufficient:true,attested:false};
    w.sessionStorage.setItem('edu-ai:key:groq','sk-test-LEAKCHECK-123');w.localStorage.setItem('edu-ai:key:gemini','sk-test-LEAKCHECK-123');api.state.apiKey='sk-test-LEAKCHECK-123';
    await api.performExportEpub();assert.equal(w.__downloads.length,1);
    const blob=w.__downloads[0].blob;const bytes=await new Promise((resolve,reject)=>{const reader=new w.FileReader();reader.onload=()=>resolve(Buffer.from(reader.result));reader.onerror=reject;reader.readAsArrayBuffer(blob);});
    assert.equal(bytes.readUInt32LE(0),0x04034b50);assert.equal(bytes.readUInt16LE(8),0);assert.equal(bytes.subarray(30,38).toString(),'mimetype');
    const zip=await JSZip.loadAsync(bytes);assert.equal(await zip.file('mimetype').async('string'),'application/epub+zip');
    assert.equal(zip.files['OEBPS/assets/'],undefined,'text-only export must not emit an empty assets directory (PKG-014)');
    const parse=source=>{const doc=new w.DOMParser().parseFromString(source,'application/xml');assert.equal(doc.querySelector('parsererror'),null,source.slice(0,200));return doc;};
    const container=parse(await zip.file('META-INF/container.xml').async('string'));const opfPath=container.querySelector('rootfile').getAttribute('full-path');const opfText=await zip.file(opfPath).async('string');const opf=parse(opfText);
    for(const item of opf.querySelectorAll('manifest>item'))assert.ok(zip.file('OEBPS/'+item.getAttribute('href')),item.outerHTML);
    for(const itemref of opf.querySelectorAll('spine>itemref'))assert.ok([...opf.querySelectorAll('manifest>item')].some(item=>item.id===itemref.getAttribute('idref')));
    for(const property of ['accessMode','accessModeSufficient','accessibilityFeature','accessibilityHazard','accessibilitySummary'])assert.match(opfText,new RegExp('schema:'+property));
    assert.doesNotMatch(opfText,/dcterms:conformsTo/);api.state.meta.a11y.attested=true;const attested=api.packageOpf([], 'test');assert.match(attested,/EPUB Accessibility 1.1 - WCAG 2.2 Level AA/);assert.match(attested,/a11y:certifiedBy/);assert.match(attested,/>Example Author<\/meta>/);
    const navText=await zip.file('OEBPS/nav.xhtml').async('string');parse(navText);assert.match(navText,/epub:type="toc"/);assert.match(navText,/epub:type="landmarks"/);assert.doesNotMatch(navText,/hidden=/);
    for(const file of Object.values(zip.files).filter(f=>!f.dir)){
      const source=await file.async('string');assert.ok(!source.includes('sk-test-LEAKCHECK-123'),file.name);if(file.name.endsWith('.xhtml'))parse(source);
    }
    api.saveLocal();await api.saveProjectJson();assert.ok(!JSON.stringify(api.projectSnapshot()).includes('sk-test-LEAKCHECK-123'));assert.ok(!w.localStorage.getItem('eduEpubCreator:autosave').includes('sk-test-LEAKCHECK-123'));
    const json=await new Promise(resolve=>{const reader=new w.FileReader();reader.onload=()=>resolve(reader.result);reader.readAsText(w.__downloads.at(-1).blob);});assert.ok(!json.includes('sk-test-LEAKCHECK-123'));assert.equal(JSON.parse(json).state.meta.creator,'Example Author');
    assert.equal(api.projectSnapshot().meta.creator,'Example Author');
  }finally{ctx.close();}
});
