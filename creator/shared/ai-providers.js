// GENERATED COPY — edit app/shared/ and run npm run sync-shared
import config from './providers.config.json' with { type: 'json' };
import { requireConsent } from './consent.js';
import { t, getLanguage } from './i18n.js';
import { FILE_MODE } from './file-mode.js';
// One rule for model IDs, shared with the local proxy (server-runtime.cjs keeps an identical copy).
export const MODEL_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,180}$/;
export const OLLAMA_PORT = '11434';
const PROXY_PREFIX = '/api/ai-proxy/';
const GEMINI_MAX_PAGES = 20;
export class AIError extends Error {
  constructor(code, { status, provider, retryAfterSec } = {}) {
    super(t('error_' + code)); this.name = 'AIError';
    Object.assign(this, { code, status, provider, retryAfterSec });
  }
}
export function getProviders() { return structuredClone(config.providers); }
function providerConfig(provider) {
  const found = config.providers[provider];
  if (!found) throw new AIError('bad_request', { provider });
  return found;
}
function requireAvailableContext(provider) {
  if (FILE_MODE && (provider === 'ollama' || providerConfig(provider).browserCors === 'no')) throw new AIError('needs_local_server', { provider });
}
function baseFor(provider, host) {
  const settings = providerConfig(provider);
  if (!host) return settings.baseUrl;
  let url;
  try { url = new URL(host); } catch { throw new AIError('bad_request', { provider }); }
  // Only the default local Ollama endpoint is accepted; the page CSP allows no other local port.
  if (provider !== 'ollama' || url.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname) || url.port !== OLLAMA_PORT || url.username || url.password || !['/', '/v1', '/v1/'].includes(url.pathname) || url.search || url.hash) throw new AIError('bad_request', { provider });
  return url.origin + '/v1';
}
export function isValidModelId(provider, model) {
  return MODEL_ID_PATTERN.test(model || '') && !model.includes('..') && !(provider === 'ollama' && /(?:cloud|https?:)/i.test(model));
}
function runningOnLocalLauncher() {
  return Boolean(globalThis.location && location.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(location.hostname));
}
/** True when calls for this provider go straight to the bundled same-origin proxy. */
export function usesLocalProxy(provider, host) {
  return !host && providerConfig(provider).browserCors === 'no' && runningOnLocalLauncher();
}
export function buildRequest({ provider, model, messages, apiKey = '', temperature = 0.3, maxTokens = 1024, host }) {
  const settings = providerConfig(provider); const base = baseFor(provider, host);
  if (!isValidModelId(provider, model)) throw new AIError('model_not_found', { provider });
  if (!Array.isArray(messages) || !messages.length || messages.some(m => !['system', 'user', 'assistant'].includes(m.role) || typeof m.content !== 'string')) throw new AIError('bad_request', { provider });
  if (messages.reduce((n, m) => n + m.content.length, 0) > settings.maxInputChars) throw new AIError('too_large', { provider });
  if (settings.requiresKey && !apiKey.trim()) throw new AIError('unauthorized', { provider });
  const headers = { 'Content-Type': 'application/json' };
  let url, body;
  if (provider === 'gemini') {
    headers['x-goog-api-key'] = apiKey;
    url = base + '/models/' + encodeURIComponent(model) + ':generateContent';
    const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n');
    body = {
      contents: messages.filter(m => m.role !== 'system').map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { temperature, maxOutputTokens: maxTokens }
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
  } else {
    if (provider !== 'ollama') headers.Authorization = 'Bearer ' + apiKey;
    if (provider === 'openrouter') headers['X-Title'] = 'Edu EPUB tools';
    url = base + '/chat/completions';
    body = { model, messages, temperature, max_tokens: maxTokens, stream: false };
    if (provider === 'groq') body.n = 1;
    if (provider === 'openrouter') body.provider = { allow_fallbacks: true };
  }
  return { url, headers, body };
}
export function parseRetryAfter(value, now = Date.now()) {
  if (!value) return undefined;
  const numeric = Number(value);
  const seconds = Number.isFinite(numeric) ? numeric : (Date.parse(value) - now) / 1000;
  return Number.isFinite(seconds) ? Math.max(0, Math.ceil(seconds)) : undefined;
}
function statusError(response, provider) {
  const status = response.status;
  const code = status === 401 || status === 403 ? 'unauthorized' : status === 402 ? 'payment_required' : status === 404 ? 'model_not_found' : status === 413 ? 'too_large' : status === 429 ? 'rate_limited' : status >= 500 ? 'server' : 'bad_request';
  return new AIError(code, { status, provider, retryAfterSec: parseRetryAfter(response.headers.get('Retry-After')) });
}
function proxyInit(init, extra, signal) {
  return {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ headers: init.headers, body: init.body ? JSON.parse(init.body) : undefined, ...extra }),
    signal, credentials: 'omit', cache: 'no-store', redirect: 'error'
  };
}
/**
 * Sends one request. `route` = { action, extra } names the proxy route used when the provider
 * blocks browser CORS (direct proxy), or for read-only GET network/CORS fallback.
 * A failed POST may already have executed upstream: never replay it automatically.
 */
async function request(provider, url, init, signal, host, route) {
  const controller = new AbortController(); let timedOut = false;
  const onAbort = () => controller.abort(signal.reason);
  if (signal?.aborted) throw new AIError('aborted', { provider });
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 60000);
  const viaProxy = () => fetch(PROXY_PREFIX + provider + '/' + route.action, proxyInit(init, route.extra, controller.signal));
  try {
    let response;
    if (usesLocalProxy(provider, host)) response = await viaProxy();
    else {
      try { response = await fetch(url, { ...init, signal: controller.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error' }); }
      catch (error) {
        if (init.method !== 'GET' || !(error instanceof TypeError) || !runningOnLocalLauncher() || host || controller.signal.aborted) throw error;
        response = await viaProxy();
      }
    }
    if (!response.ok) throw statusError(response, provider);
    return await response.json();
  } catch (error) {
    if (error instanceof AIError) throw error;
    if (controller.signal.aborted) throw new AIError(timedOut ? 'timeout' : 'aborted', { provider });
    throw new AIError(provider === 'ollama' ? 'local_unavailable' : 'network_or_cors', { provider });
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
}
/** Plain-language data-processing note shown before the first send to a provider. */
export function privacyNote(provider) {
  const settings = providerConfig(provider);
  return settings.privacyNote?.[getLanguage()] || settings.privacyNote?.en || '';
}
export async function complete(options) {
  const { provider, model, messages, signal, host } = options;
  requireAvailableContext(provider);
  const built = buildRequest(options);
  const settings = providerConfig(provider);
  const disclosure = privacyNote(provider) + (settings.trainsOnFreeTier ? ' ' + t('training') : '');
  const proxied = usesLocalProxy(provider, host);
  const destination = new URL(built.url).origin;
  if (!await requireConsent({ provider, model, messages, destination, disclosure, viaProxy: proxied })) throw new AIError('consent_required', { provider });
  const data = await request(provider, built.url, { method: 'POST', headers: built.headers, body: JSON.stringify(built.body) }, signal, host, { action: 'complete', extra: provider === 'gemini' ? { model } : {} });
  const result = provider === 'gemini' ? (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('') : data.choices?.[0]?.message?.content;
  if (typeof result !== 'string' || !result.trim()) throw new AIError('empty_response', { provider });
  return { text: result, provider, model, usage: data.usageMetadata || data.usage, finishReason: data.candidates?.[0]?.finishReason || data.choices?.[0]?.finish_reason };
}
function authHeaders(provider, apiKey) {
  if (provider === 'gemini') return { 'x-goog-api-key': apiKey };
  if (provider === 'ollama') return {};
  return { Authorization: 'Bearer ' + apiKey };
}
export async function listModels({ provider, apiKey = '', signal, host } = {}) {
  requireAvailableContext(provider);
  const base = baseFor(provider, host);
  let items = [];
  if (provider === 'gemini') {
    // models.list is paginated; follow nextPageToken so a valid default model is never "missing".
    let pageToken = '';
    for (let page = 0; page < GEMINI_MAX_PAGES; page++) {
      const query = '?pageSize=1000' + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
      const data = await request(provider, base + '/models' + query, { method: 'GET', headers: authHeaders(provider, apiKey) }, signal, host, { action: 'models', extra: pageToken ? { pageToken } : {} });
      items.push(...(data.models || []));
      pageToken = typeof data.nextPageToken === 'string' ? data.nextPageToken : '';
      if (!pageToken) break;
    }
  } else {
    const url = provider === 'ollama' ? base.replace(/\/v1$/, '') + '/api/tags' : base + '/models';
    // OpenRouter's model list is public, so no key is sent with it (use verifyKey for the key).
    const headers = provider === 'openrouter' ? {} : authHeaders(provider, apiKey);
    const data = await request(provider, url, { method: 'GET', headers }, signal, host, { action: 'models', extra: {} });
    items = (provider === 'ollama' ? data.models : data.data) || [];
  }
  return items.filter(m => provider === 'gemini' ? m.supportedGenerationMethods?.includes('generateContent') : provider === 'openrouter' ? m.id?.endsWith(':free') || m.id === 'openrouter/free' || m.pricing && Number(m.pricing.prompt) === 0 && Number(m.pricing.completion) === 0 : provider === 'ollama' ? !m.remote_host && !/cloud/i.test(m.name) : true).map(m => ({ id: (m.id || m.name).replace(/^models\//, ''), label: m.displayName || m.name || m.id, free: provider === 'openrouter' || provider === 'ollama' }));
}
/**
 * Checks that the key itself is accepted. Needed for OpenRouter, whose model list is public
 * and would otherwise report "connected" for any key. Other providers authenticate models.list.
 */
export async function verifyKey({ provider, apiKey = '', signal, host } = {}) {
  requireAvailableContext(provider);
  const settings = providerConfig(provider);
  if (!settings.requiresKey) return true;
  if (!apiKey.trim()) throw new AIError('unauthorized', { provider });
  if (provider !== 'openrouter') return true;
  await request(provider, baseFor(provider, host) + '/key', { method: 'GET', headers: authHeaders(provider, apiKey) }, signal, host, { action: 'key', extra: {} });
  return true;
}
export async function testConnection(options) {
  const start = Date.now();
  try {
    await verifyKey(options);
    const models = await listModels(options);
    return { ok: !options.model || models.some(m => m.id === options.model), latencyMs: Date.now() - start, models };
  } catch (error) { return { ok: false, latencyMs: Date.now() - start, error }; }
}
