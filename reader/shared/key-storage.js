// GENERATED COPY — edit app/shared/ and run npm run sync-shared
import { FILE_MODE } from './file-mode.js';
const PREFIX = 'edu-ai:key:';
const providers = new Set(['gemini', 'openrouter', 'groq', 'mistral', 'ollama']);
function name(provider) {
  if (!providers.has(provider)) throw new TypeError('Unknown provider');
  return PREFIX + provider;
}
export function setKey(provider, key, { remember = false, consent = false } = {}) {
  const id = name(provider);
  if (remember && !consent) throw new Error('Persistent storage requires explicit opt-in');
  if (FILE_MODE) remember = false;
  sessionStorage.removeItem(id);
  localStorage.removeItem(id);
  if (key) (remember ? localStorage : sessionStorage).setItem(id, String(key).trim());
}
export function getKey(provider) {
  const id = name(provider);
  return sessionStorage.getItem(id) || (!FILE_MODE && localStorage.getItem(id)) || '';
}
export function clearAllKeys() {
  for (const storage of [sessionStorage, localStorage]) {
    for (let i = storage.length - 1; i >= 0; i--) {
      const id = storage.key(i);
      if (id?.startsWith(PREFIX)) storage.removeItem(id);
    }
  }
}
export const clearAll = clearAllKeys;
export function maskKey(key) { return key ? '••••' + String(key).slice(-4) : ''; }
