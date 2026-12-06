// GENERATED COPY — edit app/shared/ and run npm run sync-shared
export const FILE_MODE = globalThis.location?.protocol === 'file:';
export const FILE_MODE_TEXT = {
  install: {
    en: 'Installing as an app needs the optional local server. To install, double-click start-windows.cmd (requires Node.js 22 or newer), then choose Install. You can already read and create books from index.html.',
    el: 'Η εγκατάσταση ως εφαρμογή χρειάζεται τον προαιρετικό τοπικό διακομιστή. Κάντε διπλό κλικ στο start-windows.cmd (χρειάζεται Node.js 22 ή νεότερο) και επιλέξτε Εγκατάσταση. Μπορείτε ήδη να διαβάζετε και να δημιουργείτε βιβλία από το index.html.'
  },
  proxy: {
    en: 'Groq and Mistral need the optional local server. Use Gemini or OpenRouter, or start the app with start-windows.cmd. Nothing was sent.',
    el: 'Τα Groq και Mistral χρειάζονται τον προαιρετικό τοπικό διακομιστή. Επιλέξτε Gemini ή OpenRouter, ή ξεκινήστε με το start-windows.cmd. Δεν στάλθηκε τίποτα.'
  },
  ollama: {
    en: 'Ollama does not accept requests from a page opened by double-click. Start with start-windows.cmd, or choose Gemini or OpenRouter. Nothing was sent.',
    el: 'Το Ollama δεν δέχεται αιτήματα από σελίδα που άνοιξε με διπλό κλικ. Ξεκινήστε με το start-windows.cmd, ή επιλέξτε Gemini ή OpenRouter. Δεν στάλθηκε τίποτα.'
  },
  keys: {
    en: 'Keys are kept only until this tab closes. Other local files could read permanently saved keys, so Remember needs start-windows.cmd.',
    el: 'Τα κλειδιά κρατιούνται μόνο μέχρι να κλείσει η καρτέλα. Άλλα τοπικά αρχεία θα μπορούσαν να διαβάσουν μόνιμα αποθηκευμένα κλειδιά, γι’ αυτό η Απομνημόνευση χρειάζεται το start-windows.cmd.'
  },
  frame: {
    en: 'This browser blocked the protected reading area. Try a current Edge, Chrome or Firefox, or start with start-windows.cmd.',
    el: 'Ο browser μπλόκαρε την προστατευμένη περιοχή ανάγνωσης. Δοκιμάστε πρόσφατο Edge, Chrome ή Firefox, ή ξεκινήστε με το start-windows.cmd.'
  },
  pdf: {
    en: 'This PDF could not be opened here. Try start-windows.cmd, or open it in your browser’s PDF viewer.',
    el: 'Αυτό το PDF δεν άνοιξε εδώ. Δοκιμάστε το start-windows.cmd ή ανοίξτε το στον προβολέα PDF του browser.'
  }
};
const scripts = new Map();
export function loadClassicScript(src) {
  const url = new URL(src, document.baseURI).href;
  if (!scripts.has(url)) scripts.set(url, new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.onload = () => resolve();
    script.onerror = () => { scripts.delete(url); script.remove(); reject(new Error('Could not load ' + src)); };
    document.head.append(script);
  }));
  return scripts.get(url);
}
export async function fontDataUrl(name) {
  if (!FILE_MODE) return '';
  await loadClassicScript('./fonts.bundle.js');
  return globalThis.__EDU_FONTS__?.[name] || '';
}
const fonts = new Map();
export async function registerFileModeFonts(names) {
  if (!FILE_MODE || !globalThis.FontFace) return;
  await Promise.all(names.map(name => {
    if (!fonts.has(name)) fonts.set(name, (async () => {
      const data = await fontDataUrl(name);
      if (!data) return;
      const face = await new FontFace(name, 'url(' + data + ')').load();
      document.fonts.add(face);
    })().catch(error => { fonts.delete(name); throw error; }));
    return fonts.get(name);
  }));
}
export function fileModeNotice(id, root) {
  const node = document.createElement('div'); node.setAttribute('role', 'note'); node.dataset.fileModeNotice = id;
  for (const lang of ['en', 'el']) {
    const p = document.createElement('p'); p.lang = lang; p.textContent = FILE_MODE_TEXT[id][lang]; node.append(p);
  }
  root?.append(node); return node;
}
