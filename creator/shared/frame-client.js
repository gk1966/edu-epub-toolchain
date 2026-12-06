// GENERATED COPY — edit app/shared/ and run npm run sync-shared
// No credentials or application settings containing keys enter this channel.
import { loadSettings } from './a11y-settings.js';
import { t } from './i18n.js';
import { FILE_MODE, fontDataUrl, fileModeNotice } from './file-mode.js';
let fontPromise;
function dyslexiaFont() {
  if (FILE_MODE) return fontDataUrl('OpenDyslexic');
  return fontPromise ||= fetch('./shared/fonts/OpenDyslexic-Regular.otf').then(response=>{
    if(!response.ok)throw new Error('Font unavailable');
    return response.blob();
  }).then(blob=>new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);
  })).catch(()=>{fontPromise=null;return '';});
}
export function updateSandboxSettings(frame, settings) {
  if(!frame.__payload)return;
  frame.__payload.settings=settings;
  const renderId=frame.__renderId;
  const send=font=>{
    if(frame.__renderId===renderId && frame.__payload.settings===settings){
      const payload={source:'edu-sandbox',type:'settings',renderId,settings};
      if(font && !frame.__fontSent){payload.font=font;frame.__fontSent=true;}
      frame.contentWindow?.postMessage(payload,'*');
    }
  };
  if(settings.dyslexia && !frame.__fontSent)dyslexiaFont().then(send);else send('');
}
export function renderSandbox(frame, html, options = {}) {
  const {onMessage, ...payloadOptions} = options;
  const renderId = (frame.__renderId || 0) + 1;
  frame.__renderId = renderId;
  frame.__handshakeNonce = frame.ownerDocument.defaultView.crypto.randomUUID();
  frame.__messagePort?.close();
  frame.__transferPort?.close();
  const Channel = frame.ownerDocument.defaultView.MessageChannel;
  // A port is bound to this document's lifetime, unlike a reusable WindowProxy.
  // jsdom has no MessageChannel; the browser integration verifies this boundary.
  const channel = Channel ? new Channel() : null;
  frame.__messagePort = channel?.port1;
  frame.__transferPort = channel?.port2;
  if (channel) channel.port1.onmessage = event => {
    if (frame.__renderId !== renderId || frame.__sandboxBlocked) return;
    const data = event.data;
    frame.dispatchEvent(new frame.ownerDocument.defaultView.CustomEvent('edu-sandbox-message',{detail:data}));
    onMessage?.({origin:'null',source:frame.contentWindow,data,port:channel.port1});
  };
  frame.__payload = {source:'edu-sandbox', type:'render', html, renderId, settings:loadSettings(), ...payloadOptions};
  frame.__sandboxBlocked = false;
  frame.__payloadSent = false;
  frame.__fontSent = false;
  frame.__navigationAlert?.remove();
  clearTimeout(frame.__handshakeTimer);
  if (FILE_MODE) frame.__handshakeTimer = setTimeout(() => {
    if (frame.__renderId === renderId && !frame.__payloadSent) frame.__navigationAlert = fileModeNotice('frame', frame.parentElement);
  }, 6000);
  if (frame.__sandboxLoad) frame.removeEventListener('load', frame.__sandboxLoad);
  let loads = 0;
  frame.__sandboxLoad = () => {
    // Chromium emits one load for the shell and one for document.open/write.
    // Neither additional navigation nor a repeated handshake may get book data.
    if (++loads <= 2 || frame.__renderId !== renderId) return;
    frame.removeEventListener('load', frame.__sandboxLoad);
    frame.__sandboxBlocked = true;
    frame.__messagePort?.close();
    frame.__transferPort?.close();
    frame.__renderId++;
    frame.__payload = null;
    const alert = frame.ownerDocument.createElement('p');
    alert.setAttribute('role','alert');
    alert.textContent = t('sandboxNavigationBlocked');
    frame.after(alert);
    frame.__navigationAlert = alert;
    frame.src = FILE_MODE ? 'about:blank' : 'sandbox-frame.html?blocked=' + frame.__renderId;
  };
  frame.addEventListener('load', frame.__sandboxLoad);
  frame.setAttribute('sandbox', 'allow-scripts');
  // Navigate for each publication: old book timers, scripts and DOM are discarded.
  frame.src = (FILE_MODE ? 'sandbox-file.html' : 'sandbox-frame.html') + '?render=' + renderId + '&nonce=' + frame.__handshakeNonce;
}

export function acceptSandboxReady(event, frame) {
  if (event.origin !== 'null' || event.source !== frame.contentWindow) return false;
  if (event.data?.source !== 'edu-sandbox' || event.data.type !== 'frame-ready') return false;
  if (String(event.data.renderId) !== String(frame.__renderId)) return true;
  if (event.data.nonce !== frame.__handshakeNonce) return true;
  if (frame.__sandboxBlocked || frame.__payloadSent || !frame.__payload) return true;
  frame.__payloadSent = true;
  clearTimeout(frame.__handshakeTimer);
  const renderId=frame.__renderId;
  const send=font=>{
    if(frame.__renderId!==renderId || !frame.__payload)return;
    frame.contentWindow.postMessage({...frame.__payload,font},'*',frame.__transferPort?[frame.__transferPort]:[]);
    frame.__fontSent=Boolean(font);
    frame.__transferPort=null;
  };
  if(frame.__payload?.settings?.dyslexia)dyslexiaFont().then(send);else send('');
  return true;
}
