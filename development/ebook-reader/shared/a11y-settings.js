// GENERATED COPY — edit app/shared/ and run npm run sync-shared
import { registerFileModeFonts } from './file-mode.js';
const id = 'edu-a11y:v1';
const clamp = (n, low, high, fallback) => Number.isFinite(Number(n)) ? Math.min(high, Math.max(low, Number(n))) : fallback;
export function normaliseSettings(value = {}) {
  return {
    theme: ['default', 'contrast', 'dark'].includes(value.theme) ? value.theme : 'default',
    dyslexia: Boolean(value.dyslexia), size: clamp(value.size, 100, 200, 100),
    lineHeight: clamp(value.lineHeight, 1.4, 2.5, 1.65), letterSpacing: clamp(value.letterSpacing, 0, 0.2, 0),
    wordSpacing: clamp(value.wordSpacing, 0, 0.5, 0),
    paragraphSpacing: value.paragraphSpacing == null ? null : clamp(value.paragraphSpacing, 0, 3, null),
    reduceMotion: value.reduceMotion ?? Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  };
}
export function loadSettings() { try { return normaliseSettings(JSON.parse(localStorage.getItem(id) || '{}')); } catch { return normaliseSettings(); } }
export function applySettings(value, root = document.documentElement, persist = true) {
  const settings = normaliseSettings(value);
  if (settings.dyslexia) registerFileModeFonts(['OpenDyslexic']).catch(() => {});
  root.dataset.theme = settings.theme; root.dataset.dyslexia = String(settings.dyslexia); root.dataset.reducedMotion = String(settings.reduceMotion);
  root.dataset.paragraphSpacing = String(settings.paragraphSpacing !== null);
  for (const [name, val] of Object.entries({ 'edu-size': settings.size + '%', 'edu-line': settings.lineHeight, 'edu-letter': settings.letterSpacing + 'em', 'edu-word': settings.wordSpacing + 'em' })) root.style.setProperty('--' + name, val);
  if(settings.paragraphSpacing === null)root.style.removeProperty('--edu-paragraph');
  else root.style.setProperty('--edu-paragraph',settings.paragraphSpacing+'em');
  if (persist) { try { localStorage.setItem(id, JSON.stringify(settings)); } catch { /* Settings still apply. */ } }
  root.ownerDocument?.dispatchEvent(new root.ownerDocument.defaultView.CustomEvent('edu-settings', {detail:settings}));
  return settings;
}
