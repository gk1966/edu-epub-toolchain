// GENERATED COPY — edit app/shared/ and run npm run sync-shared
import { getProviders, listModels, testConnection, privacyNote } from './ai-providers.js';
import { getKey, setKey } from './key-storage.js';
import { createWizard } from './wizard.js';
import { t, getLanguage } from './i18n.js';
import { FILE_MODE, fileModeNotice } from './file-mode.js';
export function field(root, title, { type = 'text', value = '', checked = false, ...attributes } = {}) {
  const label = document.createElement('label'); label.append(document.createTextNode(title));
  const input = document.createElement('input'); input.type = type; input.value = value; input.checked = checked;
  for (const [key, val] of Object.entries(attributes)) input.setAttribute(key, val);
  label.append(input); root.append(label); return input;
}
export function paragraph(root, text) { const p = document.createElement('p'); p.textContent = text; root.append(p); return p; }
export function selectField(root, title, options, value) {
  const label = document.createElement('label'); label.append(document.createTextNode(title));
  const select = document.createElement('select');
  for (const [id, text] of options) { const option = document.createElement('option'); option.value = id; option.textContent = text; select.append(option); }
  select.value = value; label.append(select); root.append(label); return select;
}
export function button(root, label, action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', action); root.append(b); return b; }
export function providerWizard(current = {}, onSave = () => {}) {
  const providers = getProviders();
  const draft = { provider: current.provider || 'ollama', model: current.model || providers.ollama.defaultModel, apiKey: '', remember: false };
  let modal;
  const fail = (root, error) => { let alert = root.querySelector('[role=alert]'); if (!alert) { alert = paragraph(root, ''); alert.setAttribute('role','alert'); } alert.textContent = error.message; };
  modal = createWizard({ title: t('aiSetup'), steps: [
    { title: t('provider'), render(root) {
      paragraph(root, t('providerChoice'));
      const select = selectField(root, t('provider'), Object.entries(providers).map(([id,p])=>[id,p.label]), draft.provider);
      const notice = document.createElement('div'); root.append(notice);
      const showNotice = () => { notice.replaceChildren(); if (FILE_MODE && (draft.provider === 'ollama' || providers[draft.provider].browserCors === 'no')) fileModeNotice(draft.provider === 'ollama' ? 'ollama' : 'proxy', notice); };
      select.addEventListener('change', () => { draft.provider = select.value; draft.model = providers[draft.provider].defaultModel; draft.apiKey = ''; draft.remember = false; });
      select.addEventListener('change', showNotice); showNotice();
    } },
    { title: t('keySteps'), render(root) {
      const p = providers[draft.provider];
      const list = document.createElement('ol');
      for (const step of p.keySteps[getLanguage()]) { const item = document.createElement('li'); item.textContent = step; list.append(item); }
      root.append(list);
      const link = document.createElement('a'); link.href = p.keyUrl; link.textContent = t('visitProvider'); link.target = '_blank'; link.rel = 'noopener noreferrer'; root.append(link);
      const heading = document.createElement('h3'); heading.textContent = t('providerPrivacy'); root.append(heading);
      paragraph(root, privacyNote(draft.provider));
      paragraph(root,t('sessionDefault'));
    } },
    { title: t('key'), render(root) {
      if (providers[draft.provider].requiresKey) {
        const key = field(root,t('key'),{ type:'password', value: draft.apiKey || getKey(draft.provider), autocomplete:'off', spellcheck:'false', required:'' });
        draft.apiKey = key.value;
        key.addEventListener('input',()=>{draft.apiKey=key.value;});
        const remember = field(root,t('remember'),{ type:'checkbox', checked:draft.remember });
        if (FILE_MODE) { remember.disabled = true; remember.checked = false; draft.remember = false; fileModeNotice('keys', root); }
        remember.addEventListener('change',()=>{draft.remember=remember.checked;});
      } else paragraph(root,t('localOnly'));
      paragraph(root,t('sessionDefault'));
    }, validate(root) { return !providers[draft.provider].requiresKey || root.querySelector('input[type=password]').reportValidity(); } },
    { title: t('model'), render(root) {
      const model = field(root,t('model'),{value:draft.model,required:''}); model.addEventListener('input',()=>{draft.model=model.value.trim();});
      const list = document.createElement('datalist'); list.id = 'edu-model-options'; model.setAttribute('list',list.id); root.append(list);
      const status = paragraph(root,''); status.setAttribute('role','status');
      const refresh = button(root,t('refresh'),async()=>{
        refresh.disabled=true;
        try { const models = await listModels(draft); list.replaceChildren(); for(const m of models){const option=document.createElement('option');option.value=m.id;option.label=m.label;list.append(option);} status.textContent=t('modelsLoaded'); }
        catch(error){ fail(root,error); } finally {refresh.disabled=false;}
      });
      const test = button(root,t('connection'),async()=>{
        test.disabled=true;
        try { const result=await testConnection(draft); if(result.error) throw result.error; status.textContent=t(result.ok?'connected':'modelMissing'); }
        catch(error){fail(root,error);} finally {test.disabled=false;}
      });
      paragraph(root,t('sessionDefault'));
    }, validate(root){return root.querySelector('input').reportValidity();} }
  ], onFinish() {
    setKey(draft.provider, draft.apiKey, {remember:draft.remember,consent:draft.remember});
    onSave({provider:draft.provider,model:draft.model});
    draft.apiKey='';
  } });
  modal.result.finally(()=>{ draft.apiKey=''; });
  return modal;
}
