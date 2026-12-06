import { configureI18n, loadDictionaries, t, setLanguage } from './shared/i18n.js';
import { applySettings, loadSettings } from './shared/a11y-settings.js';
import { settingsPanel } from './shared/settings-panel.js';
import { providerWizard, field, paragraph, selectField, button } from './shared/provider-wizard.js';
import { createWizard } from './shared/wizard.js';
import { openDialog, confirmDialog } from './shared/dialog.js';
import { clearAllKeys, getKey } from './shared/key-storage.js';
import { complete } from './shared/ai-providers.js';
import { TTS } from './shared/tts.js';

export async function initialiseShared() {
  configureI18n(await loadDictionaries(new URL('./shared/i18n/', import.meta.url)), 'en');
  applySettings(loadSettings(),document.documentElement,false);
}
export function setupCreator(api) {
  const { state, els, syncEditorToChapter, syncMetaFromForm, renderAll, markDirty, setStatus, validateProject, performExportEpub, saveProjectJson } = api;
  let ai = {}; try { ai=JSON.parse(localStorage.getItem('edu-ai:settings')||'{}'); } catch { /* Optional preferences. */ }
  let selectedImage = null;
  const region=document.createElement('nav'); region.setAttribute('aria-label',t('creatorTools')); region.className='edu-actions';
  document.querySelector('.topbar').after(region);
  if(globalThis.ResizeObserver){const header=document.querySelector('.topbar');new ResizeObserver(()=>document.documentElement.style.setProperty('--topbar-height',(header.getBoundingClientRect().height+16)+'px')).observe(header);}
  const actions=[];
  const add=(id,fn)=>{const b=button(region,t(id),fn);actions.push([b,id]);return b;};
  let guideModal;
  add('guide',()=>{guideModal=beginnerGuide();});
  add('settings',()=>settingsPanel());
  add('aiSetup',()=>providerWizard(ai,settings=>{ai=settings;try{localStorage.setItem('edu-ai:settings',JSON.stringify(ai));}catch{}setStatus(t('savedSetup'));}));
  add('aiHelp',()=>aiPanel());
  add('read',()=>readPanel());
  add('eraseKeys',()=>{clearAllKeys();setStatus(t('keysErased'));});
  add('eraseData',async()=>{
    if(!await confirmDialog(t('eraseQuestion')))return;
    api.clearAutosaveTimer(); clearAllKeys();
    for(const store of [localStorage,sessionStorage])for(let i=store.length-1;i>=0;i--){const key=store.key(i);if(/^(?:edu-ai:|edu-a11y:|eduEpubCreator:|edu-epub-creator:)/.test(key))store.removeItem(key);}
    api.createInitialProject();renderAll();ai={};applySettings({},document.documentElement,false);setStatus(t('erased'));
  });
  document.addEventListener('edu-language',()=>{
    for(const [b,id]of actions)b.textContent=t(id);
    region.setAttribute('aria-label',t('creatorTools'));
    document.querySelector('.skip-link').textContent=t('skip');
    els.visualEditor.setAttribute('aria-label',api.legacyT('visual'));
    els.sourceEditor.setAttribute('aria-label',api.legacyT('source'));
    els.snippetSearch.setAttribute('aria-label',api.legacyT('librarySearch'));
    document.getElementById('validationDialogTitle').textContent=api.legacyT('checkTitle');
    document.getElementById('installAppLink').textContent=api.legacyT('install');
    document.getElementById('aboutButton').setAttribute('aria-label',api.legacyT('about'));
    document.getElementById('addAssetsButton').setAttribute('aria-label',api.legacyT('assets'));
    document.querySelector('.sidebar').setAttribute('aria-label',api.legacyT('chapters'));
    document.querySelector('.code-library').setAttribute('aria-label',api.legacyT('libraryTitle'));
    document.querySelector('.metadata-band').setAttribute('aria-label',t('metadata'));
    document.querySelector('.workspace').setAttribute('aria-label',api.legacyT('visual'));
    document.querySelector('.chapter-editor').setAttribute('aria-label',api.legacyT('chapterTitle'));
    document.querySelector('.assets-panel').setAttribute('aria-label',api.legacyT('assets'));
    for(const button of document.querySelectorAll('.toolbar [data-command]')){
      const command=button.dataset.command;const value=button.dataset.value;
      const key={bold:'toolbarBold',italic:'toolbarItalic',insertUnorderedList:'toolbarList'}[command];
      if(key)button.setAttribute('aria-label',api.legacyT(key));
      if(command==='formatBlock')button.setAttribute('aria-label',button.textContent.trim()+' — '+api.legacyT(value==='p'?'toolbarParagraph':'toolbarHeading',{n:value.slice(1)}));
    }
  });
  function updateToolbar(){for(const b of document.querySelectorAll('.toolbar [data-command]')){try{let pressed=false;if(b.dataset.command==='formatBlock')pressed=String(document.queryCommandValue?.('formatBlock')).toLowerCase()===b.dataset.value;else pressed=Boolean(document.queryCommandState?.(b.dataset.command));b.setAttribute('aria-pressed',String(pressed));}catch{b.setAttribute('aria-pressed','false');}}}
  document.addEventListener('selectionchange',updateToolbar);els.visualEditor.addEventListener('input',updateToolbar);updateToolbar();
  setLanguage(state.uiLanguage);
  for(const [tab,panel]of [[els.visualTab,els.visualEditor],[els.sourceTab,els.sourceEditor],[els.previewTab,els.previewFrame]]){
    tab.setAttribute('aria-controls',panel.parentElement.id);
    tab.tabIndex=tab.getAttribute('aria-selected')==='true'?0:-1;
    tab.addEventListener('keydown',event=>{
      const tabs=[els.visualTab,els.sourceTab,els.previewTab];let index=tabs.indexOf(tab);
      if(event.key==='ArrowRight')index=(index+1)%3;else if(event.key==='ArrowLeft')index=(index+2)%3;else if(event.key==='Home')index=0;else if(event.key==='End')index=2;else return;
      event.preventDefault();tabs[index].click();tabs[index].focus();
    });
  }
  function a11y() {return state.meta.a11y ||= {summary:'',hazard:'unknown',sufficient:false,attested:false};}
  function changed(preserve=false){markDirty({preserveAttestation:preserve});const control=document.querySelector('[data-attestation]');if(control)control.checked=Boolean(a11y().attested);}
  function textarea(root,label,value,onChange){const l=document.createElement('label');l.textContent=label;const input=document.createElement('textarea');input.value=value;input.rows=5;l.append(input);root.append(l);input.addEventListener('input',()=>onChange(input.value));return input;}
  function beginnerGuide(){
    syncEditorToChapter();syncMetaFromForm();
    return createWizard({title:t('guide'),steps:[
      {title:t('metadata'),render(root){
        paragraph(root,t('metadataHint'));
        for(const [key,label]of [['title','title'],['creator','creator'],['description','description']]){
          const input=field(root,api.legacyT(label),{value:state.meta[key],...(key==='description'?{}:{required:''})});
          input.addEventListener('input',()=>{state.meta[key]=input.value;changed();api.renderMeta();});
        }
        for(const [key,original,label]of [['language',els.bookLanguage,'language'],['license',els.bookLicense,'license']]){
          const select=selectField(root,api.legacyT(label),[...original.options].map(o=>[o.value,o.textContent]),state.meta[key]);select.addEventListener('change',()=>{state.meta[key]=select.value;changed();api.renderMeta();});
        }
      },validate(root){const valid=[...root.querySelectorAll('input[required]')].every(i=>i.reportValidity());if(!valid)throw new Error(t('requiredMeta'));return valid;}},
      {title:t('chaptersStep'),render(root){
        paragraph(root,t('chaptersHint'));
        const list=document.createElement('ol');for(const chapter of state.chapters){const item=document.createElement('li');item.textContent=chapter.title;list.append(item);if(chapter.kind==='html')textarea(item,t('fallbackText'),chapter.fallback||'',value=>{chapter.fallback=value;changed();});}root.append(list);
        button(root,api.legacyT('addChapter'),()=>{api.addChapter();const item=document.createElement('li');item.textContent=state.chapters.at(-1).title;list.append(item);});
      }},
      {title:t('imagesStep'),render(root){
        paragraph(root,t('imagesHint'));let count=0;
        for(const chapter of state.chapters){
          const doc=new DOMParser().parseFromString(chapter.content,'text/html');
          for(const [index,image]of [...doc.querySelectorAll('img')].entries()){
            count++;
            const group=document.createElement('fieldset');const legend=document.createElement('legend');legend.textContent=`${chapter.title} — ${index+1}`;group.append(legend);root.append(group);
            const src=image.getAttribute('src')||'';
            const asset=state.assets.find(a=>src.includes(api.assetPath(a)));
            const preview=document.createElement('img');preview.alt='';preview.src=asset?.dataUrl||src;preview.style.maxWidth='12rem';group.append(preview);
            const input=field(group,api.legacyT('altButton'),{value:image.getAttribute('alt')||''});
            const decorative=field(group,t('decorative'),{type:'checkbox',checked:image.getAttribute('data-decorative')==='true'});
            const update=()=>{
              input.disabled=decorative.checked;image.setAttribute('alt',decorative.checked?'':input.value);image.toggleAttribute('data-decorative',decorative.checked);if(decorative.checked){image.setAttribute('data-decorative','true');image.setAttribute('role','presentation');}else image.removeAttribute('role');
              chapter.content=chapter.kind==='html'?doc.documentElement.outerHTML:doc.body.innerHTML;changed();api.loadCurrentChapterIntoEditor();
            };
            input.disabled=decorative.checked;input.addEventListener('input',update);decorative.addEventListener('change',update);
            // The AI dialog opens on top of the guide; the guide stays on this step and
            // re-renders when the AI dialog closes, so a beginner never loses their place.
            button(group,t('altTask'),()=>{selectedImage={chapterId:chapter.id,index};const guide=guideModal;aiPanel('alt',{onClose:()=>guide?.refresh?.()});});
          }
        }
        if(state.cover){
          count++;const input=field(root,api.legacyT('cover')+' — '+api.legacyT('altButton'),{value:state.cover.alt||''});input.addEventListener('input',()=>{state.cover.alt=input.value;changed();});
        }
        if(!count)paragraph(root,t('noImages'));
      },validate(){
        for(const chapter of state.chapters){const doc=new DOMParser().parseFromString(chapter.content,'text/html');for(const img of doc.querySelectorAll('img'))if(!img.getAttribute('alt')?.trim()&&img.getAttribute('data-decorative')!=='true')throw new Error(t('requiredAlt'));}
        if(state.cover&&!state.cover.alt?.trim())throw new Error(t('requiredAlt'));return true;
      }},
      {title:t('accessibilityStep'),render(root){
        paragraph(root,t('conformanceNote'));
        textarea(root,t('summary'),a11y().summary,value=>{a11y().summary=value;changed();});
        const hazard=selectField(root,t('hazard'),['unknown','none','flashing','motion','sound','flashing-motion','flashing-sound','motion-sound','flashing-motion-sound'].map(v=>[v,t(v)]),a11y().hazard);
        hazard.addEventListener('change',()=>{a11y().hazard=hazard.value;changed();});
        const sufficient=field(root,t('sufficient'),{type:'checkbox',checked:a11y().sufficient});sufficient.addEventListener('change',()=>{a11y().sufficient=sufficient.checked;changed();});
        const attest=field(root,t('attest'),{type:'checkbox',checked:a11y().attested,'data-attestation':''});attest.addEventListener('change',()=>{a11y().attested=attest.checked;changed(true);});
      },validate(){if(a11y().attested&&(!a11y().sufficient||a11y().hazard==='unknown'||!a11y().summary.trim()))throw new Error(t('conformanceNote'));return true;}},
      {title:t('checkStep'),render(root){
        const report=validateProject();const list=document.createElement('ul');for(const issue of [...report.errors,...report.warnings]){const li=document.createElement('li');li.textContent=issue;list.append(li);}root.append(list);if(!list.children.length)paragraph(root,t('checksClean'));
      },validate(){if(validateProject().errors.length)throw new Error(t('checkErrors'));return true;}},
      {title:t('exportStep'),render(root){paragraph(root,t('exportHint'));button(root,api.legacyT('saveProject'),saveProjectJson);button(root,api.legacyT('exportEpub'),async()=>{if(validateProject().errors.length){paragraph(root,t('checkErrors')).setAttribute('role','alert');return;}await performExportEpub();});}}
    ]});
  }
  function aiPanel(initial='simplify',{onClose=()=>{}}={}){
    if(!ai.provider){setStatus(t('aiNotConfigured'));providerWizard(ai,settings=>{ai=settings;try{localStorage.setItem('edu-ai:settings',JSON.stringify(ai));}catch{}}).result.finally(onClose);return;}
    syncEditorToChapter();
    const root=document.createElement('div');paragraph(root,t('disclaimer'));
    const task=selectField(root,t('aiTask'),[['alt',t('altTask')],['summary',t('summaryTask')],['simplify',t('simplifyTask')]],initial);
    const chapter=api.currentChapter();const doc=new DOMParser().parseFromString(chapter?.content||'','text/html');
    const input=textarea(root,t('prompt'),initial==='alt'?'':doc.body.textContent.slice(0,10000),()=>{});
    const status=paragraph(root,'');status.setAttribute('role','status');
    const output=textarea(root,t('aiLabel'),'',()=>{});output.readOnly=true;
    let responseTask;let controller;
    const apply=button(root,t('applySuggestion'),()=>{
      if(!output.value)return;
      if(responseTask==='summary'){a11y().summary=output.value;changed();}
      else if(responseTask==='alt'){
        const target=state.chapters.find(c=>c.id===selectedImage?.chapterId);if(!target){status.textContent=t('selectImage');return;}
        const parsed=new DOMParser().parseFromString(target.content,'text/html');const image=parsed.querySelectorAll('img')[selectedImage.index];if(!image){status.textContent=t('selectImage');return;}
        image.setAttribute('alt',output.value);image.removeAttribute('data-decorative');image.removeAttribute('role');target.content=target.kind==='html'?parsed.documentElement.outerHTML:parsed.body.innerHTML;changed();api.loadCurrentChapterIntoEditor();
      }else if(chapter){const paragraph=document.createElement('p');paragraph.textContent=output.value;chapter.content+='<section>'+paragraph.outerHTML+'</section>';changed();api.loadCurrentChapterIntoEditor();}
      setStatus(t('applied'));modal.close(true);
    });apply.disabled=true;
    const generate=button(root,t('generate'),async()=>{
      if(!input.value.trim())return;
      generate.disabled=true;apply.disabled=true;status.textContent=t('generating');controller=new AbortController();
      const requestedTask=task.value;
      const instructions={alt:'Suggest concise alt text from the user description. Do not invent visual details.',summary:'Draft a factual EPUB accessibility summary. Do not claim compliance or infer unverified features.',simplify:'Rewrite the passage in plain language without changing its facts.'};
      try{
        const result=await complete({...ai,apiKey:getKey(ai.provider),signal:controller.signal,messages:[{role:'system',content:instructions[requestedTask]+` Answer in the book language: ${state.meta.language}.`},{role:'user',content:input.value}]});
        output.value=result.text;responseTask=requestedTask;apply.disabled=false;status.textContent=t('aiLabel');
      }catch(error){status.setAttribute('role','alert');status.textContent=error.message+(error.retryAfterSec?' ('+error.retryAfterSec+' s)':'');}
      finally{generate.disabled=false;}
    });
    const modal=openDialog({title:t('aiHelp'),content:root,accept:t('close')});modal.result.finally(()=>{controller?.abort();onClose();});
  }
  function readPanel(){
    syncEditorToChapter();const chapter=api.currentChapter();if(!chapter)return;
    const doc=new DOMParser().parseFromString(chapter.content,'text/html');doc.querySelectorAll('script,style').forEach(n=>n.remove());const text=doc.body.textContent;
    const root=document.createElement('div');paragraph(root,t('remoteVoice'));
    const speech=new TTS();if(!globalThis.speechSynthesis){paragraph(root,t('speechUnavailable'));openDialog({title:t('read'),content:root});return;}
    let voices=[];
    const voice=selectField(root,t('voice'),[], '');const rate=field(root,t('rate'),{type:'number',value:1,min:.5,max:2,step:.1});
    const preview=paragraph(root,'');preview.style.whiteSpace='pre-wrap';
    function highlight(range){preview.replaceChildren();if(!range){preview.textContent=text;return;}preview.append(document.createTextNode(text.slice(0,range.start)));const mark=document.createElement('mark');mark.className='edu-highlight';mark.textContent=text.slice(range.start,range.end);preview.append(mark,document.createTextNode(text.slice(range.end)));}
    speech.onHighlight=highlight;highlight(null);
    const update=()=>{voices=speech.voices();voice.replaceChildren();for(const [i,v]of voices.entries()){const o=document.createElement('option');o.value=i;o.textContent=`${v.name} (${v.lang}${v.localService?', local':''})`;voice.append(o);}const local=voices.findIndex(v=>v.localService&&v.lang.startsWith(state.meta.language));if(local>=0)voice.value=local;};
    update();speechSynthesis.addEventListener('voiceschanged',update);
    button(root,t('read'),()=>{try{speech.speak(text,{voice:voices[voice.value],rate:rate.value,lang:state.meta.language});}catch{setStatus(t('speechUnavailable'));}});
    button(root,t('pause'),()=>speech.pause());button(root,t('resume'),()=>speech.resume());button(root,t('stop'),()=>speech.stop());
    const modal=openDialog({title:t('read'),content:root,accept:t('close')});modal.result.finally(()=>{speech.stop();speechSynthesis.removeEventListener('voiceschanged',update);});
  }
  return { beginnerGuide:()=>{guideModal=beginnerGuide();return guideModal;}, aiPanel };
}
