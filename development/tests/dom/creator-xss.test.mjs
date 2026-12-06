import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { creatorEnvironment } from '../helpers/environment.mjs';

// Untrusted markup must never be parsed by an element owned by the live document: in a real
// browser a detached <div> still loads <img src> and fires onerror before any sanitiser runs.
// jsdom neither loads images nor fires those handlers, so checking the final innerHTML (or a
// "stolen" global) proves nothing. Instead, spy on every HTML-parsing entry point of live
// elements and record any call that receives an active payload.
const ACTIVE = /onerror|onload\s*=|<script|javascript:/i;
function spyOnLiveParsing(w) {
  const calls = [];
  let proto = w.HTMLDivElement.prototype; let owner; let descriptor;
  while (proto && !descriptor) { descriptor = Object.getOwnPropertyDescriptor(proto, 'innerHTML'); owner = proto; proto = Object.getPrototypeOf(proto); }
  assert.ok(descriptor?.set, 'innerHTML setter found');
  Object.defineProperty(owner, 'innerHTML', { ...descriptor, set(value) {
    // <template> parses into an inert content document, which is the safe pattern.
    if (this.localName !== 'template' && this.ownerDocument === w.document && ACTIVE.test(String(value))) calls.push({ via: 'innerHTML', tag: this.localName, html: String(value).slice(0, 120) });
    return descriptor.set.call(this, value);
  } });
  const insertAdjacent = w.Element.prototype.insertAdjacentHTML;
  w.Element.prototype.insertAdjacentHTML = function (position, value) {
    if (this.ownerDocument === w.document && ACTIVE.test(String(value))) calls.push({ via: 'insertAdjacentHTML', tag: this.localName });
    return insertAdjacent.call(this, position, value);
  };
  return calls;
}
async function maliciousEpub(w) {
  const zip = new w.JSZip();
  zip.file('mimetype', 'application/epub+zip');
  zip.file('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  zip.file('OEBPS/content.opf', '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">x</dc:identifier><dc:title>X</dc:title><dc:language>en</dc:language></metadata><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>');
  zip.file('OEBPS/c1.xhtml', '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Imported chapter</title></head><body><h1>Imported</h1><p>Body text</p><img src="x" onerror="window.stolen=sessionStorage" alt="A picture"/><script>window.stolen=1</script><a href="javascript:alert(1)">link</a><p onclick="window.stolen=2">Click</p></body></html>');
  return zip.generateAsync({ type: 'uint8array' });
}
async function blobText(w, blob) {
  return new Promise((resolve, reject) => { const reader = new w.FileReader(); reader.onload = () => resolve(Buffer.from(reader.result)); reader.onerror = reject; reader.readAsArrayBuffer(blob); });
}

test('EPUB import → editor → source sync → export never parses active markup in the live document', async () => {
  const ctx = await creatorEnvironment(); const { w, api } = ctx;
  try {
    const live = spyOnLiveParsing(w);
    const before = api.state.chapters.length;
    await api.importEpub({ target: { files: [await maliciousEpub(w)] } });
    assert.equal(api.state.chapters.length, before + 1, 'chapter imported');
    const imported = api.state.chapters.at(-1);
    assert.equal(imported.kind, 'xhtml');
    assert.match(imported.content, /Body text/);
    assert.match(imported.content, /alt="A picture"/);
    assert.doesNotMatch(imported.content, ACTIVE, 'stored chapter is sanitised on entry');
    assert.doesNotMatch(api.els.visualEditor.innerHTML, ACTIVE);

    // Source editor: pasted active markup is cleaned when it is synced back to the chapter.
    api.setMode('source');
    api.els.sourceEditor.value = '<h1>Pasted</h1><img src="y" onerror="window.stolen=3" alt="b"><script>window.stolen=4</script>';
    api.setMode('visual');
    assert.doesNotMatch(api.state.chapters.find(c => c.id === imported.id).content, ACTIVE);
    assert.match(api.state.chapters.find(c => c.id === imported.id).content, /Pasted/);

    // Export: the XHTML written into the EPUB contains no handlers or scripts.
    api.state.meta.creator = 'Author'; api.els.bookCreator.value = 'Author';
    api.state.meta.title = 'XSS fixture'; api.els.bookTitle.value = 'XSS fixture';
    await api.performExportEpub();
    assert.ok(w.__downloads.length, 'EPUB exported');
    const zip = await JSZip.loadAsync(await blobText(w, w.__downloads.at(-1).blob));
    for (const file of Object.values(zip.files).filter(f => !f.dir && f.name.endsWith('.xhtml'))) assert.doesNotMatch(await file.async('string'), ACTIVE, file.name);

    assert.deepEqual(live, [], 'no live-document parsing of active markup');
    assert.equal(w.stolen, undefined);
  } finally { ctx.close(); }
});

test('project JSON import sanitises XHTML chapters before they reach the editor', async () => {
  const ctx = await creatorEnvironment(); const { w, api } = ctx;
  try {
    const live = spyOnLiveParsing(w);
    const project = { state: { meta: { ...api.state.meta }, chapters: [
      { id: 'c1', title: 'One', kind: 'xhtml', content: '<h1>One</h1><img src="z" onerror="window.stolen=5" alt="c">' },
      { id: 'c2', title: 'Two', kind: 'html', content: '<!doctype html><html><body><button onclick="go()">Go</button></body></html>', fallback: 'Text' },
    ], assets: [] } };
    await api.loadProjectJson({ target: { files: [{ text: async () => JSON.stringify(project) }] } });
    const [one, two] = api.state.chapters;
    assert.equal(one.id, 'c1');
    assert.doesNotMatch(one.content, ACTIVE);
    // Interactive HTML chapters are kept verbatim: they are only shown in the sandboxed preview.
    assert.equal(two.kind, 'html'); assert.match(two.content, /onclick/);
    assert.deepEqual(live, []);
  } finally { ctx.close(); }
});

test('the Creator CSP blocks inline event handlers and limits local connections to Ollama', async () => {
  const { CSP } = await import('../../epub-creator/server.js');
  assert.match(CSP, /script-src-attr 'none'/);
  assert.doesNotMatch(CSP, /127\.0\.0\.1:\*|localhost:\*/);
  assert.match(CSP, /http:\/\/127\.0\.0\.1:11434/);
});
