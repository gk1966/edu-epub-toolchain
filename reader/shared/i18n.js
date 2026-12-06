// GENERATED COPY — edit app/shared/ and run npm run sync-shared
let language = 'en';
let catalogs = { en: {}, el: {} };
export async function loadDictionaries(baseUrl) {
  const key = new URL(baseUrl).pathname.endsWith('/shared/i18n/') ? 'shared/i18n/' : 'i18n/';
  const embedded = globalThis.__EDU_EMBEDDED__?.i18n?.[key];
  if (embedded) return structuredClone(embedded);
  if (globalThis.location?.protocol === 'file:') throw new Error('Language data missing. Re-extract the ZIP. / Λείπουν οι μεταφράσεις. Αποσυμπιέστε ξανά το ZIP.');
  const pairs = await Promise.all(['en', 'el'].map(async lang => {
    const response = await fetch(new URL(lang + '.json', baseUrl));
    if (!response.ok) throw new Error('Could not load interface language');
    return [lang, await response.json()];
  }));
  return Object.fromEntries(pairs);
}
export function configureI18n(data, initial = 'en') { catalogs = data; setLanguage(initial); }
export function getLanguage() { return language; }
export function setLanguage(lang) {
  language = lang === 'el' ? 'el' : 'en';
  if (globalThis.document) {
    document.documentElement.lang = language;
    document.dispatchEvent(new CustomEvent('edu-language', { detail: language }));
  }
}
export function t(key, params = {}) {
  const value = catalogs[language]?.[key] ?? catalogs.en?.[key] ?? key;
  return String(value).replace(/\{(\w+)\}/g, (match, id) => params[id] ?? match);
}
