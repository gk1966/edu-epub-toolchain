import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { JSDOM } from 'jsdom';

// Set the execution context before importing the modules, as the browser does.
globalThis.location = { protocol: 'file:' };
const { complete, listModels, verifyKey } = await import('../../shared/ai-providers.js');
const { loadDictionaries, configureI18n } = await import('../../shared/i18n.js');
const { setKey, getKey } = await import('../../shared/key-storage.js');
const { providerWizard } = await import('../../shared/provider-wizard.js');
const { sanitizePublicationHTML } = await import('../../shared/sanitize.js');
const { renderSandbox } = await import('../../shared/frame-client.js');

test('file-mode navigation guard clears book data and resets to about:blank', () => {
  const dom = new JSDOM('<iframe sandbox="allow-scripts"></iframe>', { url: 'http://localhost/' });
  const frame = dom.window.document.querySelector('iframe');
  try {
    renderSandbox(frame, '<p>Private book</p>');
    assert.match(frame.src, /sandbox-file\.html\?render=/);
    for (let i = 0; i < 3; i++) frame.dispatchEvent(new dom.window.Event('load'));
    assert.equal(frame.__sandboxBlocked, true);
    assert.equal(frame.__payload, null);
    assert.equal(frame.src, 'about:blank');
  } finally { clearTimeout(frame.__handshakeTimer); dom.window.close(); }
});

test('file mode rejects proxy/Ollama before consent or network access', async () => {
  const original = globalThis.fetch; let requests = 0;
  globalThis.fetch = () => { requests++; throw new Error('Unexpected request'); };
  try {
    for (const provider of ['groq', 'mistral', 'ollama']) {
      for (const action of [complete, listModels, verifyKey]) await assert.rejects(action({ provider }), { code: 'needs_local_server' });
    }
    assert.equal(requests, 0);
  } finally { globalThis.fetch = original; }
});

test('embedded dictionaries are cloned without fetching local JSON', async () => {
  globalThis.__EDU_EMBEDDED__ = { i18n: { 'shared/i18n/': { en: { hello: 'Hello' }, el: { hello: 'Γεια' } } } };
  try {
    const data = await loadDictionaries(new URL('file:///app/shared/i18n/'));
    assert.equal(data.el.hello, 'Γεια'); data.en.hello = 'Changed';
    assert.equal(globalThis.__EDU_EMBEDDED__.i18n['shared/i18n/'].en.hello, 'Hello');
    await assert.rejects(loadDictionaries(new URL('file:///app/i18n/')), /Re-extract/);
  } finally { delete globalThis.__EDU_EMBEDDED__; }
});

test('file mode never reads or writes persistent API keys and explains provider restrictions', async () => {
  const dom = new JSDOM('', { url: 'http://localhost/' }); const w = dom.window;
  Object.assign(globalThis, { document: w.document, window: w, localStorage: w.localStorage, sessionStorage: w.sessionStorage, CustomEvent: w.CustomEvent });
  w.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  w.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new w.Event('close')); };
  configureI18n(Object.fromEntries(await Promise.all(['en', 'el'].map(async lang => [lang, JSON.parse(await fs.readFile('shared/i18n/' + lang + '.json', 'utf8'))]))));
  try {
    localStorage.setItem('edu-ai:key:gemini', 'old-persistent-key'); assert.equal(getKey('gemini'), '');
    setKey('gemini', 'session-key', { remember: true, consent: true });
    assert.equal(localStorage.getItem('edu-ai:key:gemini'), null); assert.equal(sessionStorage.getItem('edu-ai:key:gemini'), 'session-key');
    const modal = providerWizard({ provider: 'groq' });
    assert.ok(modal.body.querySelector('[data-file-mode-notice="proxy"] p[lang="el"]'));
    modal.yes.click(); await new Promise(resolve => setTimeout(resolve, 0));
    modal.yes.click(); await new Promise(resolve => setTimeout(resolve, 0));
    const remember = modal.body.querySelector('input[type="checkbox"]'); assert.ok(remember.disabled); assert.equal(remember.checked, false);
    assert.ok(modal.body.querySelector('[data-file-mode-notice="keys"]')); modal.close(false);
  } finally { dom.window.close(); for (const key of ['document', 'window', 'localStorage', 'sessionStorage', 'CustomEvent']) delete globalThis[key]; }
});

test('generated file shell admits only its exact trusted runtime and retains inert model data', async () => {
  const html = await fs.readFile('ebook-reader/sandbox-file.html', 'utf8');
  const dom = new JSDOM(html);
  try {
    const script = dom.window.document.querySelector('script');
    const policy = dom.window.document.querySelector('meta[http-equiv]').content;
    const digest = crypto.createHash('sha256').update(script.textContent).digest('base64');
    assert.match(policy, new RegExp("script-src 'sha256-" + digest.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "' blob:;"));
    assert.match(policy, /connect-src blob:;/); assert.match(policy, /script-src-attr 'none'/); assert.doesNotMatch(policy, /script-src[^;]*unsafe-inline/);
    const clean = sanitizePublicationHTML('<script id="glb-02" type="application/octet-stream">QUJDRA==</script>', dom.window.document);
    const parsed = new JSDOM(clean); const data = parsed.window.document.getElementById('glb-02');
    assert.equal(data.type, 'application/octet-stream'); assert.equal(data.textContent, 'QUJDRA=='); parsed.window.close();
  } finally { dom.window.close(); }
});
