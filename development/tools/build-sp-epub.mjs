// Rebuilds the sp-hybridization 1.1.0 EPUB from the published v1.0.2 EPUB.
//
// Source (never modified): sp-hybridization/legacy/demo-sp-hybridization-v1.0.2.epub
//   (SHA-256 checked), or SP_LEGACY_SOURCE=<extracted folder or .epub> to override.
// Output: by default sp-hybridization/src + sp-hybridization/dist and the Reader
//   sample copy. With SP_OUT_DIR=<dir> (or --out <dir>) everything is written below
//   <dir> only, so tests can rebuild without touching the repository.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { JSDOM } from 'jsdom';

const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=path.join(repo,'sp-hybridization');
const LEGACY_EPUB=path.join(root,'legacy','demo-sp-hybridization-v1.0.2.epub');
const LEGACY_SHA256='b44e0732f7943e9ba7757a8816434d3f00096f745a365b2e417b5796276f0c56';
const legacySource=process.env.SP_LEGACY_SOURCE?path.resolve(process.env.SP_LEGACY_SOURCE):LEGACY_EPUB;
const outFlag=process.argv.indexOf('--out');
const outDir=process.env.SP_OUT_DIR||(outFlag>0?process.argv[outFlag+1]:'');
const work=outDir?path.resolve(outDir):root;
const src=path.join(work,'src');
const distDir=path.join(work,'dist');

const sha256=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
// Every textual patch must change something; a silent no-op would ship an
// EPUB without the accessibility fix it is supposed to contain.
function must(text,pattern,replacement,label,{min=1,max=Infinity}={}){
 let count=0;
 const result=text.replace(pattern,(...args)=>{count++;return typeof replacement==='function'?replacement(...args):replacement.replace(/\$&/g,args[0]);});
 if(count<min||count>max)throw new Error(`build-sp-epub: patch "${label}" matched ${count} time(s), expected ${min}${max===Infinity?'+':'–'+max}`);
 return result;
}
async function files(dir,prefix=''){let result=[];for(const entry of await fs.readdir(dir,{withFileTypes:true})){const rel=prefix+entry.name;if(entry.isDirectory())result.push(...await files(path.join(dir,entry.name),rel+'/'));else result.push(rel);}return result.sort();}
async function legacyFiles(){
 let stat;
 try{stat=await fs.stat(legacySource);}catch{throw new Error(`build-sp-epub: the v1.0.2 source was not found at ${legacySource}. Restore sp-hybridization/legacy/ or set SP_LEGACY_SOURCE.`);}
 const result=new Map();
 if(stat.isDirectory()){for(const rel of await files(legacySource))result.set(rel,await fs.readFile(path.join(legacySource,rel)));return result;}
 const bytes=await fs.readFile(legacySource);
 if(!process.env.SP_LEGACY_SOURCE&&sha256(bytes)!==LEGACY_SHA256)throw new Error('build-sp-epub: legacy EPUB checksum mismatch; the published v1.0.2 file must not be edited.');
 const zip=await JSZip.loadAsync(bytes);
 for(const [name,entry]of Object.entries(zip.files))if(!entry.dir)result.set(name,await entry.async('nodebuffer'));
 return result;
}

// Start from a clean copy of v1.0.2 so the output does not depend on earlier builds.
await fs.rm(src,{recursive:true,force:true});
for(const [rel,data]of await legacyFiles()){
 const target=path.resolve(src,rel);
 if(!target.startsWith(src+path.sep))throw new Error('build-sp-epub: unsafe path in legacy source: '+rel);
 await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,data);
}
const read=relative=>fs.readFile(path.join(src,relative),'utf8');
const write=(relative,text)=>fs.writeFile(path.join(src,relative),text);
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const xhtml=(title,body)=>`<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en"><head><meta charset="utf-8"/><title>${title}</title><link rel="stylesheet" href="../styles/ebook.css"/></head><body><main><h1>${title}</h1>${body}</main></body></html>`;
const descriptions=[
 ['02-ethyne-structure-3d','Linear ethyne structure','The molecule is H–C≡C–H. All four atoms lie on one line. Each carbon is sp hybridized and is bonded to one hydrogen. The carbon–carbon triple bond contains one sigma bond along the molecular axis and two mutually perpendicular pi bonds.'],
 ['04-sp-orbital-viewer','sp orbital geometry','On each carbon, mixing one s and one p orbital produces two sp hybrid orbitals pointing in opposite directions, 180 degrees apart. Each hybrid has a large and a small lobe. The two remaining p orbitals are perpendicular to the molecular axis and to each other. The colours distinguish orbital groups, not measured charge.'],
 ['06-axes-pi-symmetry','Axes and pi symmetry','Take the carbon–carbon line as the x axis. End-on sp–sp overlap forms the sigma bond along x. Side-on overlap of p orbitals in the xy plane forms one pi bond; overlap in the xz plane forms the other. The two pi systems are perpendicular. A single side projection can hide one system; rotate to reveal both.'],
 ['07-complete-sigma-pi-explorer','Complete sigma and pi bonding','There are three sigma bonds in ethyne: one C–C sp–sp bond and two C–H sp–1s bonds. Two perpendicular p–p overlaps add two pi bonds between the carbons. The carbon–carbon triple bond therefore consists of one sigma and two pi bonds. Toggle the orbital groups to separate the contributions without changing the linear nuclear arrangement.']
];
// Documented model keys, including the legacy A/C/S/F/P/Escape shortcuts.
const KEYS_EN='Focus the model with Tab. Arrow keys rotate; + / − zoom; 1–4 change view; R resets; A shows the bond angle; C (compare) and S (symmetry planes) where available; F toggles full screen; P saves a PNG image of the model — may not work inside readers that block downloads (e.g. the eBook Reader). Escape closes help or shows/hides the control panel. Tab leaves the model. Model shortcuts only work while the model has focus and can be switched off below. Screen-reader users: the model is an application region; if arrows are not passed through, switch to focus/forms mode (NVDA: Insert+Space; JAWS: Enter).';
const KEYS_EL='Με Tab εστιάστε στον καμβά. Τα βέλη περιστρέφουν, + και − αλλάζουν τη μεγέθυνση, 1–4 αλλάζουν όψη και R επαναφέρει την κάμερα. A: γωνία δεσμού· C (σύγκριση) και S (επίπεδα συμμετρίας) όπου υπάρχουν· F: πλήρης οθόνη· P: αποθήκευση εικόνας PNG — μπορεί να μην λειτουργεί μέσα σε αναγνώστες που μπλοκάρουν τις λήψεις (π.χ. στον eBook Reader). Το Escape κλείνει τη βοήθεια ή εμφανίζει/κρύβει τον πίνακα χειριστηρίων. Το Tab βγαίνει από τον καμβά. Με αναγνώστη οθόνης, αν τα βέλη δεν φτάνουν στο μοντέλο, περάστε σε λειτουργία εστίασης (NVDA: Insert+Space· JAWS: Enter).';
// Names for colour-only background buttons, taken from the labelled 02 viewer.
const SWATCH_NAMES={'#070810':'Dark navy','#0d1117':'Deep black','#0f172a':'Slate','#1a0a2e':'Purple','#0a1628':'Midnight blue','#f8f9fa':'White','#e8f4f8':'Light blue','#1a1a1a':'Pure dark'};
const table=`<table><caption>Geometry and bonding (values retained from the original educational model)</caption><thead><tr><th scope="col">Property</th><th scope="col">Description</th></tr></thead><tbody><tr><th scope="row">Atoms</th><td>2 carbon atoms and 2 hydrogen atoms; H–C≡C–H</td></tr><tr><th scope="row">Carbon hybridization</th><td>sp; two opposite hybrids on each carbon</td></tr><tr><th scope="row">H–C–C angle</th><td>180 degrees</td></tr><tr><th scope="row">C≡C bond</th><td>1 sigma + 2 pi bonds; approximately 120 pm</td></tr><tr><th scope="row">Each C–H bond</th><td>1 sigma bond; approximately 106 pm</td></tr></tbody></table>`;
const views=`<h2>Reading the views</h2><p>Front and side views show the linear atom arrangement, with different orbital planes visible. The top view shows the perpendicular system from above. An isometric view reveals both pi planes at once. Looking directly along the molecular axis can superimpose atoms and hide the linear arrangement. Colour and apparent lobe size are schematic; the drawings and models are not to scale.</p>`;
const diagrams=[['ethyne-linear.svg','Side schematic: H–C≡C–H in a straight line, with a 180 degree H–C–C angle.'],['ethyne-pi.svg','End-on schematic: two perpendicular pi orbital planes cross at the carbon–carbon axis; the nuclei overlap in this projection.']];
await write('OEBPS/images/ethyne-linear.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="230" viewBox="0 0 800 230" role="img" aria-labelledby="t d"><title id="t">Linear ethyne, schematic</title><desc id="d">H–C≡C–H; all four nuclei are collinear. The angle H–C–C is 180 degrees. Not to scale.</desc><rect width="800" height="230" fill="white"/><g stroke="#111" stroke-width="5"><path d="M130 105H310M355 93H445M355 105H445M355 117H445M490 105H670"/></g><g fill="white" stroke="#111" stroke-width="3"><circle cx="110" cy="105" r="29"/><circle cx="330" cy="105" r="29"/><circle cx="470" cy="105" r="29"/><circle cx="690" cy="105" r="29"/></g><g font-family="sans-serif" font-size="28" fill="#111" text-anchor="middle"><text x="110" y="115">H</text><text x="330" y="115">C</text><text x="470" y="115">C</text><text x="690" y="115">H</text><text x="400" y="185">180° · schematic, not to scale</text></g></svg>`);
await write('OEBPS/images/ethyne-pi.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="350" viewBox="0 0 600 350" role="img" aria-labelledby="t d"><title id="t">Perpendicular pi planes, end-on schematic</title><desc id="d">The carbon–carbon axis points towards the viewer. Two pi systems lie at right angles. Carbon nuclei superimpose at the centre.</desc><rect width="600" height="350" fill="white"/><ellipse cx="300" cy="155" rx="160" ry="35" fill="none" stroke="#00559c" stroke-width="6"/><ellipse cx="300" cy="155" rx="35" ry="125" fill="none" stroke="#9c3400" stroke-width="6"/><circle cx="300" cy="155" r="12" fill="#111"/><g font-family="sans-serif" font-size="22" fill="#111"><text x="470" y="160">π plane 1</text><text x="345" y="45">π plane 2</text><text x="30" y="325">End-on view · schematic, not to scale</text></g></svg>`);
for(const [id,title,description]of descriptions){
 const imageHtml=diagrams.map(([file,alt])=>`<figure><img src="../images/${file}" alt="${alt}"/><figcaption>${alt}</figcaption></figure>`).join('');
 await write(`OEBPS/chapters/${id}-fallback.xhtml`,xhtml(title,`<p>${description}</p>${table}${views}${imageHtml}<p><a href="../interactive/${id}.html">Open interactive model</a></p><section lang="el" xml:lang="el"><h2>Σύντομη περιγραφή</h2><p>Το αιθίνιο έχει γραμμική δομή H–C≡C–H και γωνία 180°. Κάθε άνθρακας έχει υβριδισμό sp. Ο τριπλός δεσμός αποτελείται από έναν δεσμό σ και δύο κάθετους μεταξύ τους δεσμούς π. Οι εικόνες είναι σχηματικές, όχι υπό κλίμακα.</p></section>`));
 let html=await read(`OEBPS/interactive/${id}.html`);
 // Both legacy document key handlers: ignore browser chords (Ctrl/Alt/Meta) and
 // act only while the canvas has focus and model shortcuts are on. Escape stays
 // available everywhere so the help modal and info card can still be closed.
 html=must(html,/document\.addEventListener\((['"])keydown\1,\s*function\(e\)\s*\{/g,match=>match+`\n  var canvas=document.getElementById('renderCanvas');\n  if(e.ctrlKey||e.metaKey||e.altKey)return;\n  if(window.eduShortcutsEnabled === false)return;\n  if(e.key!=='Escape' && document.activeElement !== canvas)return;\n`,`${id}: key handlers`,{min:2,max:2});
 html=must(html,/scene\.render\(\);/g,'if(window.eduSyncMotion)window.eduSyncMotion(scene);scene.render();',`${id}: render loop`);
 // Freeze legacy camera easing timers when the user pauses motion (some files have none).
 html=html.replace(/setInterval\(function\(\)\s*\{/g,match=>match+'if(window.eduMotionPaused)return;');
 // Error text is inserted as text, never as markup (boot error and model-load error).
 html=must(html,/document\.getElementById\("loading"\)\.innerHTML\s*=\s*['"]<p[^>]*>Error:\s*['"]\s*\+\s*(err|e2)\.message\s*\+\s*['"]<\/p>['"];/g,(match,variable)=>`document.getElementById("loading").textContent='Error: '+${variable}.message;`,`${id}: error messages`,{min:2,max:2});
 // The EPUB reset block made the author credit absolute with no offsets, so it sat on top of
 // the first bottom-bar label. Left out of that rule it stays a flex item at the right end.
 html=must(html,'  .pulse-ring,\n  .credit-badge,\n  .gk-btn {','  .pulse-ring,\n  .gk-btn {',`${id}: credit badge position`,{max:1});
 const dom=new JSDOM(html);const doc=dom.window.document;
 doc.documentElement.lang='en';
 doc.querySelectorAll('link[href^="http"],script[src^="http"]').forEach(el=>el.remove());
 const css=doc.createElement('link');css.rel='stylesheet';css.href='../styles/viewer-a11y.css';doc.head.append(css);
 // role=application lets screen readers pass arrow keys to the model in focus mode.
 const canvas=doc.getElementById('renderCanvas');canvas.setAttribute('role','application');canvas.setAttribute('aria-roledescription','3D model');canvas.setAttribute('tabindex','0');canvas.setAttribute('aria-label',title+'; use arrow keys to rotate and plus or minus to zoom');canvas.setAttribute('aria-describedby','model-description keyboard-instructions');
 // Orbital-group and symmetry switches become real keyboard-operable checkboxes.
 for(const row of doc.querySelectorAll('.grp-row,.sym-row')){
   const name=row.querySelector('.grp-name,.sym-name');const toggle=row.querySelector('.grp-switch,.sym-switch');
   if(!name?.id||!toggle)throw new Error(`build-sp-epub: ${id}: toggle row without a named label or switch`);
   row.setAttribute('role','checkbox');row.setAttribute('tabindex','0');row.setAttribute('aria-checked',String(toggle.classList.contains('on')));row.setAttribute('aria-labelledby',name.id);row.setAttribute('data-edu-toggle','');
   row.removeAttribute('onkeydown'); // Space/Enter are handled once by viewer-a11y.js.
 }
 for(const swatch of doc.querySelectorAll('button.bg-swatch')){
   if(swatch.getAttribute('aria-label'))continue;
   const hex=((swatch.getAttribute('style')||'').match(/#[0-9a-f]{6}/i)||[''])[0].toLowerCase();
   if(!SWATCH_NAMES[hex])throw new Error(`build-sp-epub: ${id}: no accessible name for background swatch ${hex}`);
   swatch.setAttribute('aria-label',SWATCH_NAMES[hex]);
 }
 for(const group of doc.querySelectorAll('.swatches')){group.setAttribute('role','group');if(!group.getAttribute('aria-label'))group.setAttribute('aria-label','Background colour');}
 const panel=doc.getElementById('panel');const panelToggle=doc.getElementById('panel-toggle');
 if(panel&&panelToggle){panelToggle.setAttribute('aria-controls','panel');panelToggle.setAttribute('aria-expanded',String(!panel.classList.contains('collapsed')));if(!panelToggle.getAttribute('aria-label'))panelToggle.setAttribute('aria-label','Controls');}
 // Visible text labels that were not programmatically associated with their slider.
 for(const input of doc.querySelectorAll('input:not([type=hidden]),select,textarea')){
   if(input.closest('label')||input.getAttribute('aria-label')||input.getAttribute('aria-labelledby')||(input.id&&doc.querySelector(`label[for="${input.id}"]`)))continue;
   const label=input.parentElement?.querySelector('label:not([for])');
   if(!label||!input.id)throw new Error(`build-sp-epub: ${id}: unlabelled form control ${input.outerHTML.slice(0,80)}`);
   label.setAttribute('for',input.id);
 }
 // aria-label on a generic div is not reliably exposed; give such regions a group role.
 for(const region of doc.querySelectorAll('div[aria-label]:not([role])'))region.setAttribute('role','group');
 const controls=doc.createElement('section');controls.id='viewer-accessibility';controls.setAttribute('aria-label','Accessible model controls');
 controls.innerHTML=`<label><span data-v-i18n="language">Language</span> <select id="viewer-language"><option value="en">English</option><option value="el">Ελληνικά</option></select></label><p id="model-description">${escape(description)}</p><p id="keyboard-instructions" data-v-i18n="keys">${escape(KEYS_EN)}</p><label><input id="viewer-shortcuts" type="checkbox" checked="checked"/><span data-v-i18n="shortcuts">Enable model keyboard shortcuts</span></label><button id="pause-motion" type="button" aria-pressed="false" data-v-i18n="pause">Pause motion</button><a href="../chapters/${id}-fallback.xhtml" data-v-i18n="description">Full text description and diagrams</a><p id="viewer-status" role="status" aria-live="polite"></p>`;
 doc.body.append(controls);
 doc.getElementById('model-description').setAttribute('lang','en');
 const statements=[];let bindingId=0;
 for(const el of doc.querySelectorAll('[onclick],[oninput],[onkeydown]')){
   const bid=String(bindingId++);el.setAttribute('data-a11y-binding',bid);
   for(const attr of ['onclick','oninput','onkeydown'])if(el.hasAttribute(attr)){
     const code=el.getAttribute(attr);el.removeAttribute(attr);
     statements.push(`document.querySelector('[data-a11y-binding="${bid}"]').addEventListener('${attr.slice(2)}',function(event){${code}\n});`);
   }
 }
 // Static listener bodies: compatible with the Reader CSP (no eval/new Function).
 const bindings=doc.createElement('script');bindings.id='edu-a11y-bindings';bindings.textContent=statements.join('\n');
 doc.body.append(bindings);
 const script=doc.createElement('script');script.src='../scripts/viewer-a11y.js';doc.body.append(script);
 await write(`OEBPS/interactive/${id}.html`,'<!doctype html>\n'+doc.documentElement.outerHTML+'\n');dom.window.close();
}
await fs.copyFile(path.join(repo,'tools/sp-viewer-a11y.js'),path.join(src,'OEBPS/scripts/viewer-a11y.js'));
await write('OEBPS/styles/viewer-a11y.css',`#viewer-accessibility{position:relative;background:#fff;color:#111;z-index:500;padding:1rem;margin:1rem;line-height:1.6;border:2px solid #111}body{height:auto!important;overflow:auto!important}#viewer-accessibility label,#viewer-accessibility a{display:block;margin:.5rem}#viewer-accessibility button,#viewer-accessibility select{font:inherit;padding:.5rem}button,[role=button],[role=checkbox],input[type=checkbox]{min-width:24px;min-height:24px}:focus-visible{outline:3px solid #005fcc!important;outline-offset:3px!important}[aria-pressed=true]{border:3px solid currentColor!important}.edu-reduced-motion *{animation:none!important;transition:none!important;scroll-behavior:auto!important}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}@media(forced-colors:active){:focus-visible{outline-color:Highlight!important}}\n/* Thorium (Readium) fixed-layout page: the page scrolls inside its own box. */\n:root.r2-fixed-layout:root:root > body{height:100vh!important;overflow-x:hidden!important;overflow-y:auto!important}\n`);
await write('OEBPS/chapters/00-how-to-use.xhtml',xhtml('How to use this book',`<ol><li>Read the chapters in table-of-contents order. Use the reading system’s Previous and Next buttons.</li><li>At a model, read the description first. ${escape(KEYS_EN)}</li><li>Orbital groups and symmetry planes are checkboxes: Tab to one and press Space or Enter to show or hide it.</li><li>Choose Pause motion to stop automatic rotation and scene animations. Reduced-motion preferences are respected. Open Full text description and diagrams for a version without WebGL.</li><li>Use the viewer language selector for English or Greek controls. Scientific chapters remain in English.</li><li>In Edu Ebook Reader, set text size, contrast, spacing or the dyslexia font, then choose Read aloud. Pause, Resume, Stop, voice and speed are in the sidebar. Press ? outside text fields for Reader shortcuts.</li><li>AI help is available only in the Reader, never inside this book. It is optional and requires confirmation for each passage.</li></ol><p>The videos have no sound. English and Greek subtitles describe what is shown on screen, and the nearby descriptions explain the learning points. An automated frame-by-frame check found no flashing; a formal flash test has not been done, so avoid playback if you need verified hazard clearance.</p><section lang="el" xml:lang="el"><h2>Χρήση του μοντέλου</h2><p>${escape(KEYS_EL)} Οι ομάδες τροχιακών και τα επίπεδα συμμετρίας είναι πλαίσια επιλογής: φτάστε σε αυτά με Tab και πατήστε Space ή Enter. Επιλέξτε Παύση κίνησης ή την πλήρη περιγραφή κειμένου για ανάγνωση χωρίς 3D.</p></section>`));
// Fix quiz semantics without changing its questions or answer keys.
{
 const dom=new JSDOM(await read('OEBPS/chapters/09-quiz.xhtml'),{contentType:'application/xhtml+xml'});const d=dom.window.document;
 const cards=d.querySelectorAll('.quiz-card');if(cards.length!==8)throw new Error(`build-sp-epub: expected 8 quiz cards, found ${cards.length}`);
 for(const card of cards){const options=card.querySelector('.quiz-options');const field=d.createElementNS('http://www.w3.org/1999/xhtml','fieldset');const legend=d.createElementNS('http://www.w3.org/1999/xhtml','legend');legend.textContent=card.querySelector('p').textContent;field.append(legend);while(options.firstChild)field.append(options.firstChild);options.replaceWith(field);}
 const script=d.querySelector('script');
 const label=d.createElementNS('http://www.w3.org/1999/xhtml','label');label.setAttribute('for','quiz-language');label.textContent='Interface language / Γλώσσα διεπαφής: ';
 const select=d.createElementNS('http://www.w3.org/1999/xhtml','select');select.id='quiz-language';for(const [value,text]of [['en','English'],['el','Ελληνικά']]){const opt=d.createElementNS('http://www.w3.org/1999/xhtml','option');opt.value=value;opt.textContent=text;select.append(opt);}label.append(select);d.querySelector('h1').after(label);
 let code=script.textContent;
 code=must(code,"  const cards =",()=>`  let language='en';
  const words={en:{score:'Score',choose:'Choose an answer first.',correct:'Correct.',retry:'Not quite. Read the explanation and try the model again.',reset:'Quiz reset.',check:'Check answer',restart:'Reset quiz'},el:{score:'Βαθμολογία',choose:'Επιλέξτε πρώτα απάντηση.',correct:'Σωστά.',retry:'Δεν είναι σωστό. Διαβάστε την εξήγηση και δοκιμάστε ξανά.',reset:'Το κουίζ επαναφέρθηκε.',check:'Έλεγχος απάντησης',restart:'Επαναφορά κουίζ'}};
  const q=id=>words[language][id];
  document.getElementById('quiz-language').addEventListener('change',event=>{language=event.target.value;document.querySelectorAll('.check-answer').forEach(b=>{b.textContent=q('check');b.lang=language;});document.querySelector('.reset-quiz').textContent=q('restart');document.querySelector('.reset-quiz').lang=language;score.lang=language;updateScore();document.querySelectorAll('.quiz-feedback').forEach(p=>{p.textContent='';p.lang=language;});});
  const cards =`,'quiz: language table');
 code=must(code,'Score: ${correct}',()=>"${q('score')}: ${correct}",'quiz: score');
 code=must(code,"'Choose an answer first.';",()=>"q('choose');",'quiz: choose');
 code=must(code,"isCorrect ? 'Correct.' : 'Not quite. Read the explanation and try the model again.'",()=>"isCorrect ? q('correct') : q('retry')",'quiz: feedback');
 code=must(code,'    updateScore();\n  });',()=>'    updateScore();\n    score.textContent += " — " + q("reset"); // Quiz reset announcement\n  });','quiz: reset');
 script.textContent=code;
 // XMLSerializer writes '>' in the script as '&gt;'. Reading systems that parse the chapter as HTML
 // (including Edu Ebook Reader) then see '=&gt;' and the whole quiz script fails. A raw '>' is valid XML.
 const quizXml=new dom.window.XMLSerializer().serializeToString(d).replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g,(all,open,body,close)=>{
  const raw=body.replace(/&gt;/g,'>');if(/[<&]/.test(raw))throw new Error('build-sp-epub: quiz script needs escaping that HTML parsing cannot undo');return open+raw+close;});
 await write('OEBPS/chapters/09-quiz.xhtml',quizXml);dom.window.close();
}
// Preserve the two videos and supply clearly labelled descriptions. The videos have no audio
// track; English and Greek WebVTT subtitles describe what is shown on screen.
const SUBTITLES={
 'sp-overview':{
  en:[['00:00.000','00:01.500','x, y and z axes at a carbon atom.'],['00:01.500','00:04.500','An s orbital (green sphere) and a p orbital (blue lobes) move to the centre.'],['00:04.500','00:08.000','The s and p orbitals mix.'],['00:08.000','00:12.067','Result: two equivalent sp hybrid orbitals, 180° apart.']],
  el:[['00:00.000','00:01.500','Άξονες x, y, z σε ένα άτομο άνθρακα.'],['00:01.500','00:04.500','Ένα τροχιακό s (πράσινη σφαίρα) και ένα p (μπλε λοβοί) έρχονται στο κέντρο.'],['00:04.500','00:08.000','Τα τροχιακά s και p αναμειγνύονται.'],['00:08.000','00:12.067','Αποτέλεσμα: δύο ισοδύναμα υβριδικά τροχιακά sp, σε γωνία 180°.']]},
 'sp-energy':{
  en:[['00:00.000','00:01.600','Carbon: 1s² 2s² 2p²'],['00:01.600','00:03.367','2s + 2px → two sp orbitals (one electron each); 2py¹, 2pz¹']],
  el:[['00:00.000','00:01.600','Άνθρακας: 1s² 2s² 2p²'],['00:01.600','00:03.367','2s + 2px → δύο τροχιακά sp (ένα ηλεκτρόνιο το καθένα)· 2py¹, 2pz¹']]}};
for(const [video,langs]of Object.entries(SUBTITLES))for(const [lang,cues]of Object.entries(langs))
 await write(`OEBPS/media/${video}.${lang}.vtt`,'WEBVTT\n\n'+cues.map(([start,end,text])=>`${start} --> ${end}\n${text}\n`).join('\n'));
{
 const dom=new JSDOM(await read('OEBPS/chapters/04-videos.xhtml'),{contentType:'application/xhtml+xml'});const d=dom.window.document;
 const videos=[...d.querySelectorAll('video')];if(videos.length!==2)throw new Error(`build-sp-epub: expected 2 videos, found ${videos.length}`);
 for(const [i,video]of videos.entries()){video.setAttribute('aria-label',i?'Energy and orbital character':'sp hybridization overview');const name=i?'sp-energy':'sp-overview';const source=video.querySelector('source');if(!source||!source.getAttribute('src').endsWith(name+'.mp4'))throw new Error(`build-sp-epub: video ${i} is not ${name}.mp4`);
 let last=source;for(const [lang,label]of [['en','English'],['el','Ελληνικά']]){const track=d.createElementNS('http://www.w3.org/1999/xhtml','track');track.setAttribute('kind','subtitles');track.setAttribute('src',`../media/${name}.${lang}.vtt`);track.setAttribute('srclang',lang);track.setAttribute('label',label);if(lang==='en')track.setAttribute('default','default');last.after(track);last=track;}
 const note=d.createElementNS('http://www.w3.org/1999/xhtml','details');note.id='video-description-'+i;const summary=d.createElementNS('http://www.w3.org/1999/xhtml','summary');summary.textContent='Text description and media accessibility';const p=d.createElementNS('http://www.w3.org/1999/xhtml','p');p.textContent=(i?'The learning point is that sp hybrid orbitals have energy intermediate between the original s and p orbitals; neither hybrid is a pure s or pure p orbital.':'The learning point is that one s and one p orbital mix into two directional sp hybrids on each carbon, aligned in opposite directions.')+' The video has no sound. English and Greek subtitles describe what is shown on screen. An automated frame-by-frame check found no flashing; a formal flash test has not been done.';note.append(summary,p);video.after(note);video.setAttribute('aria-describedby',note.id);}
 await write('OEBPS/chapters/04-videos.xhtml',new dom.window.XMLSerializer().serializeToString(d));dom.window.close();
}
let nav=await read('OEBPS/nav.xhtml');
nav=must(nav,'<li><a href="chapters/00-title.xhtml">Title</a></li>','<li><a href="chapters/00-title.xhtml">Title</a></li><li><a href="chapters/00-how-to-use.xhtml">How to use this book</a></li>','nav: how-to entry',{max:1});
nav=must(nav,'<nav epub:type="toc" id="toc">','<nav epub:type="toc" role="doc-toc" id="toc">','nav: doc-toc role',{max:1});
nav=must(nav,'</body>',`<nav epub:type="landmarks" role="navigation" title="Landmarks"><h2 id="landmarks-title">Landmarks</h2><ol><li><a epub:type="bodymatter" href="chapters/00-title.xhtml">Start reading</a></li></ol></nav><section aria-labelledby="alternatives-title"><h2 id="alternatives-title">Text alternatives to 3D</h2><ol>${descriptions.map(([id,title])=>`<li><a href="chapters/${id}-fallback.xhtml">${title}: text description</a></li>`).join('')}</ol></section></body>`,'nav: landmarks',{max:1});
await write('OEBPS/nav.xhtml',nav);
let opf=await read('OEBPS/package.opf');
opf=must(opf,'unique-identifier="bookid"','unique-identifier="bookid" xml:lang="en" prefix="schema: http://schema.org/ a11y: http://www.idpf.org/epub/vocab/package/a11y/#"','opf: prefixes',{max:1});
opf=must(opf,/<meta property="dcterms:modified">[^<]+/,'<meta property="dcterms:modified">2026-12-05T00:00:00Z','opf: modified',{max:1});
// No content has sound (the two videos have no audio track), so auditory is not an access
// mode. Textual sufficiency alone is still not claimed.
opf=must(opf,/    <meta property="schema:[\s\S]*?(?=  <\/metadata>)/,`    <meta property="schema:accessMode">textual</meta>\n    <meta property="schema:accessMode">visual</meta>\n    <meta property="schema:accessModeSufficient">textual,visual</meta>\n${['structuralNavigation','tableOfContents','readingOrder','alternativeText','longDescription','displayTransformability','ARIA'].map(feature=>`    <meta property="schema:accessibilityFeature">${feature}</meta>`).join('\n')}\n    <meta property="schema:accessibilityHazard">motionSimulation</meta>\n    <meta property="schema:accessibilityHazard">unknownFlashingHazard</meta>\n    <meta property="schema:accessibilityHazard">noSoundHazard</meta>\n    <meta property="schema:accessibilitySummary">Version 1.1.0 adds keyboard-focused 3D controls, keyboard-operable orbital and symmetry toggles, named controls, motion pause, reduced-motion support, long descriptions and schematic diagrams for all four models, landmarks and a beginner guide. Text alternatives explain 3D geometry. The two original videos have no sound; English and Greek subtitles describe what is shown, and each video has a text description. An automated frame-by-frame check found no flashing; a formal flash test has not been done. Full textual sufficiency and WCAG/EPUB Accessibility conformance have not been attested. Third-party viewer dialogs and all media require manual assistive-technology testing.</meta>\n`,'opf: accessibility metadata',{max:1});
opf=must(opf,'</manifest>',`<item id="how-to" href="chapters/00-how-to-use.xhtml" media-type="application/xhtml+xml"/><item id="viewer-a11y" href="scripts/viewer-a11y.js" media-type="text/javascript"/><item id="viewer-css" href="styles/viewer-a11y.css" media-type="text/css"/>${diagrams.map(([file],i)=>`<item id="diagram-${i}" href="images/${file}" media-type="image/svg+xml"/>`).join('')}</manifest>`,'opf: manifest',{max:1});
opf=must(opf,'</manifest>',`${Object.keys(SUBTITLES).flatMap(video=>['en','el'].map(lang=>`<item id="subtitles-${video}-${lang}" href="media/${video}.${lang}.vtt" media-type="text/vtt"/>`)).join('')}</manifest>`,'opf: subtitle tracks',{max:1});
opf=must(opf,'<itemref idref="item00" />','<itemref idref="item00" /><itemref idref="how-to" />','opf: spine how-to',{max:1});
// Thorium (Readium) applies its reflowable reading styles (columns, narrow lines) to every
// reflowable page, which breaks the four full-screen 3D viewer pages. Marking only these four
// spine items as pre-paginated makes Thorium show each viewer as one whole page; readers that
// ignore the property (such as Edu Ebook Reader) are unaffected.
for(const ref of['item02','item04','item07','item08'])opf=must(opf,`<itemref idref="${ref}" />`,`<itemref idref="${ref}" properties="rendition:layout-pre-paginated rendition:page-spread-center" />`,'opf: viewer page layout '+ref,{max:1});
opf=must(opf,'</spine>',`${['fallback02','fallback04','fallback07','fallback08'].map(ref=>`<itemref idref="${ref}" linear="no"/>`).join('')}</spine>`,'opf: fallback spine',{max:1});
// Foreign text/html resources keep XHTML fallbacks. EPUBCheck forbids the
// scripted manifest property on foreign media types (OPF-012).
await write('OEBPS/package.opf',opf);
// Keep the legacy NCX synchronized with the EPUB 3 contents, including the guide.
{
 const dom=new JSDOM(await read('OEBPS/toc.ncx'),{contentType:'application/xml'});const d=dom.window.document;const ns=d.documentElement.namespaceURI;
 const point=d.createElementNS(ns,'navPoint');point.innerHTML='<navLabel xmlns="'+ns+'"><text>How to use this book</text></navLabel><content xmlns="'+ns+'" src="chapters/00-how-to-use.xhtml"/>';
 d.querySelector('navPoint').after(point);
 [...d.querySelectorAll('navPoint')].forEach((entry,index)=>{entry.id='navpoint-'+(index+1);entry.setAttribute('playOrder',index+1);});
 await write('OEBPS/toc.ncx',new dom.window.XMLSerializer().serializeToString(d));dom.window.close();
}
await write('OEBPS/chapters/00-title.xhtml',must(must(await read('OEBPS/chapters/00-title.xhtml'),'<p class="eyebrow">Interactive Chemistry EPUB</p>','<p class="eyebrow">Interactive Chemistry EPUB · Version 1.1.0</p>','title: version',{max:1}),
 '  [department withheld for peer review]<br />\n  [school withheld for peer review]<br />\n  [affiliation withheld for peer review]</p>',
 '  Department of Graphic Design and Visual Communication<br />\n  School of Applied Arts and Culture<br />\n  University of West Attica</p>','title: affiliation (placeholders left from the anonymous review copy)',{max:1}));
await write('OEBPS/chapters/10-accessibility-references.xhtml',must(await read('OEBPS/chapters/10-accessibility-references.xhtml'),'Videos include nearby text summaries.','Videos have no sound; they include nearby text summaries and English and Greek subtitles.','accessibility chapter: videos',{max:1}));
await write('OEBPS/images/cover.svg',must(await read('OEBPS/images/cover.svg'),/\n[ \t]*<text [^>]*>\[affiliation withheld for peer review\]<\/text>/,'','cover: remove the placeholder line (the cover shows the title and the author only; the module is not a university publication)',{max:1}));
await write('OEBPS/styles/ebook.css',(await read('OEBPS/styles/ebook.css'))+'\n:focus-visible{outline:3px solid #005fcc;outline-offset:3px}img{max-width:100%;height:auto}button,input[type=radio]{min-width:24px;min-height:24px}fieldset{margin:1rem 0}legend{font-weight:bold}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}\n/* Paginated readers: keep each box in one column. */\n.module-card,.concept-card,.quiz-card,.note-box,.bond-row,figure,table{break-inside:avoid;page-break-inside:avoid}\n');
const zip=new JSZip();const date=new Date('2026-12-05T00:00:00Z');zip.file('mimetype','application/epub+zip',{compression:'STORE',date,createFolders:false});
for(const file of(await files(src)).filter(f=>f!=='mimetype'))zip.file(file,await fs.readFile(path.join(src,file)),{compression:'DEFLATE',date,createFolders:false});
await fs.mkdir(distDir,{recursive:true});
const output=path.join(distDir,'demo-sp-hybridization-v1.1.0.epub');await fs.writeFile(output,await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:9}}));
if(!outDir){await fs.copyFile(output,path.join(repo,'ebook-reader/demo-sp-hybridization-v1.1.0.epub'));console.log('Packaged sp-hybridization 1.1.0 and synchronised the Reader sample.');}
else console.log('Packaged sp-hybridization 1.1.0 into '+work+' (repository files untouched).');
