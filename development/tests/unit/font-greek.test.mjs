import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { checkFont, unicodeCmap } from '../../tools/check-font-greek.mjs';

test('the actual dyslexia font in CSS covers all assigned Greek U+0386–U+03CE and Basic Latin',async()=>{
  const css=await fs.readFile('shared/a11y-settings.css','utf8');
  const family=css.match(/\[data-dyslexia=true\][^{]*\{font-family:([^,;]+)/)[1];
  const face=[...css.matchAll(/@font-face\{([^}]+)\}/g)].find(m=>m[1].includes('font-family:'+family+';'))[1];
  const file='shared/'+face.match(/url\('\.\/(.*?)'\)/)[1];
  const result=await checkFont(file);
  assert.deepEqual(result.missing,[],JSON.stringify(result));assert.equal(result.greek,70);assert.equal(result.latin,95);
  assert.equal(result.greekTypography,9);assert.equal(result.greekTypographyRequired,9);
  const provenance=JSON.parse(await fs.readFile('shared/fonts/PROVENANCE.json','utf8'));
  assert.equal(provenance.license,'OFL-1.1');
  assert.equal(createHash('sha256').update(await fs.readFile(file)).digest('hex'),provenance.sha256);
  assert.match(await fs.readFile('shared/fonts/OFL.txt','utf8'),/SIL OPEN FONT LICENSE Version 1\.1/);
});

// Small, deterministic sfnt fixtures exercise both branches independently of
// the bundled font's choice of cmap encoding. No external font is necessary.
function sfntCmap(subtable,encoding){
  const b=Buffer.alloc(40+subtable.length);b.writeUInt32BE(0x00010000,0);b.writeUInt16BE(1,4);
  b.write('cmap',12);b.writeUInt32BE(28,20);b.writeUInt32BE(12+subtable.length,24);
  b.writeUInt16BE(1,30);b.writeUInt16BE(3,32);b.writeUInt16BE(encoding,34);b.writeUInt32BE(12,36);subtable.copy(b,40);return b;
}
test('cmap format 4 applies idRangeOffset and idDelta, rejecting raw glyph zero and sentinel',()=>{
  const b=Buffer.alloc(38);b.writeUInt16BE(4,0);b.writeUInt16BE(b.length,2);b.writeUInt16BE(4,6);
  b.writeUInt16BE(0x43,14);b.writeUInt16BE(0xffff,16);b.writeUInt16BE(0x41,20);b.writeUInt16BE(0xffff,22);
  b.writeInt16BE(2,24);b.writeInt16BE(1,26);b.writeUInt16BE(4,28);
  b.writeUInt16BE(7,32);b.writeUInt16BE(0,34);b.writeUInt16BE(0xfffe,36);
  assert.deepEqual([...unicodeCmap(sfntCmap(b,1))],[0x41]);
});
test('cmap format 12 covers supplementary-plane groups and excludes glyph zero',()=>{
  const b=Buffer.alloc(40);b.writeUInt16BE(12,0);b.writeUInt32BE(b.length,4);b.writeUInt32BE(2,12);
  b.writeUInt32BE(0x41,16);b.writeUInt32BE(0x42,20);b.writeUInt32BE(0,24);
  b.writeUInt32BE(0x1f600,28);b.writeUInt32BE(0x1f601,32);b.writeUInt32BE(50,36);
  assert.deepEqual([...unicodeCmap(sfntCmap(b,10))],[0x42,0x1f600,0x1f601]);
});
test('cmap checker rejects the previous Latin readability font for Greek dyslexia use',async()=>{
  const result=await checkFont('shared/fonts/AtkinsonHyperlegible-Regular.ttf');
  assert.ok(result.missing.includes('U+03C2'));assert.ok(result.missing.includes('U+0386'));
});
