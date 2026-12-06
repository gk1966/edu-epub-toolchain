// GENERATED COPY — edit app/shared/ and run npm run sync-shared
import { openDialog } from './dialog.js';
import { t } from './i18n.js';
export function payloadPreview(messages) {
  return messages.map(message => `[${message.role}]\n${message.content}`).join('\n\n');
}
export async function requireConsent({ provider, model, messages, destination, disclosure = '', viaProxy = false }) {
  const flag = 'edu-ai:disclosure:' + provider + ':v1';
  let acknowledged = false;
  try { acknowledged = localStorage.getItem(flag) === 'yes'; } catch { /* Storage is optional. */ }
  if (!acknowledged) {
    const content = document.createElement('div');
    const note = document.createElement('p'); note.textContent = t('disclaimer') + ' ' + disclosure;
    const label = document.createElement('label');
    const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.required = true;
    label.append(checkbox, document.createTextNode(t('understand')));
    content.append(note, label);
    const modal = openDialog({ title: t('aiDisclosure'), content, validate: () => checkbox.reportValidity() });
    if (!await modal.result) return false;
    try { localStorage.setItem(flag, 'yes'); } catch { /* No persistent acknowledgement. */ }
  }
  const preview = payloadPreview(messages);
  const content = document.createElement('div');
  const summary = document.createElement('ul');
  const lines = [`${provider} / ${model}`, destination, t('characters', { n: preview.length })];
  // Say so when the request is relayed by the local launcher (it does not store or log anything).
  if (viaProxy) lines.push(t('viaLocalProxy'));
  for (const line of lines) { const item = document.createElement('li'); item.textContent = line; summary.append(item); }
  const label = document.createElement('label'); label.textContent = t('exactPayload');
  const textarea = document.createElement('textarea'); textarea.readOnly = true; textarea.value = preview; textarea.rows = 10;
  label.append(textarea);
  const warning = document.createElement('p');
  warning.textContent = provider === 'ollama' ? t('localOnly') : t('sentToProvider');
  if (/[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d[\d ()-]{8,}\d/i.test(preview)) warning.textContent += ' ' + t('personalData');
  content.append(summary, warning, label);
  return openDialog({ title: t('sendPreview'), content, accept: t('send') }).result;
}
