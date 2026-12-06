// GENERATED COPY — edit app/shared/ and run npm run sync-shared
import { t } from './i18n.js';
let sequence = 0;
export function openDialog({ title, content, accept = t('accept'), cancel = t('cancel'), validate = () => true }) {
  const opener = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'edu-dialog';
  const heading = document.createElement('h2');
  heading.id = 'edu-dialog-' + ++sequence;
  heading.textContent = title;
  dialog.setAttribute('aria-labelledby', heading.id);
  const body = document.createElement('div');
  if (typeof content === 'string') body.textContent = content;
  else if (content) body.append(content);
  const actions = document.createElement('div');
  actions.className = 'edu-actions';
  const no = document.createElement('button');
  no.type = 'button'; no.textContent = cancel;
  const yes = document.createElement('button');
  yes.type = 'button'; yes.textContent = accept;
  actions.append(no, yes); dialog.append(heading, body, actions);
  document.body.append(dialog);
  let finish;
  const result = new Promise(resolve => { finish = resolve; });
  let done = false;
  function close(value) {
    if (done) return;
    done = true;
    if (dialog.open && dialog.close) dialog.close();
    dialog.remove();
    if (opener?.isConnected) opener.focus();
    finish(value);
  }
  no.addEventListener('click', () => close(false));
  yes.addEventListener('click', async () => { if (await validate()) close(true); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(false); });
  dialog.addEventListener('close', () => close(false));
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
  no.focus();
  return { dialog, body, yes, no, result, close };
}
export async function confirmDialog(message) { return openDialog({ title: t('confirm'), content: message }).result; }
export async function promptDialog(message, initial = '') {
  const label = document.createElement('label'); label.textContent = message;
  const input = document.createElement('input'); input.type = 'text'; input.value = initial;
  label.append(input);
  const dialog = openDialog({ title: t('edit'), content: label });
  return await dialog.result ? input.value : null;
}
