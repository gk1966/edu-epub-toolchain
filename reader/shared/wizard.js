// GENERATED COPY — edit app/shared/ and run npm run sync-shared
import { openDialog } from './dialog.js';
import { t } from './i18n.js';
// Enter in a single-line field moves to the next step, like submitting a form.
const ENTER_ADVANCES = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file])';
export function createWizard({ title, steps, onFinish = () => {}, startIndex = 0 }) {
  let index = Math.min(Math.max(0, Number(startIndex) || 0), steps.length - 1);
  const content = document.createElement('div');
  const progress = document.createElement('p'); progress.setAttribute('role', 'status');
  const heading = document.createElement('h3'); heading.tabIndex = -1;
  const body = document.createElement('div');
  const error = document.createElement('p'); error.setAttribute('role', 'alert');
  const back = document.createElement('button'); back.type = 'button'; back.textContent = t('back');
  content.append(progress, heading, body, error, back);
  const modal = openDialog({ title, content, accept: t('next'), cancel: t('close'), validate: async () => {
    error.textContent = '';
    try {
      if (steps[index].validate && !await steps[index].validate(body)) return false;
      if (index === steps.length - 1) { await onFinish(); return true; }
      index++; render(); return false;
    } catch (reason) { error.textContent = reason.message; return false; }
  } });
  function render() {
    progress.textContent = t('step', { n: index + 1, total: steps.length });
    heading.textContent = steps[index].title; body.replaceChildren(); error.textContent = '';
    steps[index].render(body); back.disabled = index === 0;
    modal.yes.textContent = index === steps.length - 1 ? t('finish') : t('next'); heading.focus();
  }
  back.addEventListener('click', () => { if (index) { index--; render(); } });
  modal.dialog.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || event.defaultPrevented || !body.contains(event.target) || !event.target.matches?.(ENTER_ADVANCES)) return;
    event.preventDefault(); modal.yes.click();
  });
  render();
  // refresh() re-renders the current step, e.g. after another dialog changed the data it shows.
  return { ...modal, refresh: () => { if (modal.dialog.isConnected) render(); }, get index() { return index; } };
}
