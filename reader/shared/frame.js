// GENERATED COPY — edit app/shared/ and run npm run sync-shared
// Shared opaque-origin runtime. Publication code never runs in the parent.
(() => {
  const loader = document.currentScript;
  // An opaque file:// frame cannot fetch a neighbouring script in Chromium.
  // The generated file shell authorises this exact inline runtime with a hash.
  const runtimeUrl = loader.src || URL.createObjectURL(new Blob([loader.textContent], {type:'text/javascript'}));
  if (window.__eduRendered) {
    (() => {
  const source = 'edu-ebook-reader';
  const fragment = window.__eduFragment || "";
  const readableText = function readableText(root) {
  const walker=root.ownerDocument.createTreeWalker(root,4);
  let node;let text='';
  while((node=walker.nextNode())) {
    if(node.parentElement?.closest('script,style,noscript,[hidden],[aria-hidden=true]'))continue;
    text+=node.data+' ';
  }
  return text.replace(/\s+/g,' ').trim();
};
  const highlightText = function highlightText(root, text) {
  const doc=root.ownerDocument;
  for(const old of root.querySelectorAll('mark.edu-speech'))old.replaceWith(doc.createTextNode(old.textContent));
  root.normalize();
  const css=doc.defaultView.CSS;css?.highlights?.delete('edu-speech');
  if(!text){root.__speechOffset=0;return;}
  const nodes=[];let flat='';const walker=doc.createTreeWalker(root,4);let node;
  while((node=walker.nextNode())){
    if(node.parentElement?.closest('script,style,noscript,[hidden],[aria-hidden=true]'))continue;
    // Keep an offset map after collapsing whitespace, including node boundaries.
    for(let i=0;i<node.data.length;i++){
      const char=/\s/.test(node.data[i])?' ':node.data[i];
      if(char===' '&&flat.endsWith(' '))continue;
      flat+=char;nodes.push([node,i]);
    }
    if(!flat.endsWith(' ')){flat+=' ';nodes.push([node,node.length]);}
  }
  const needle=String(text).replace(/\s+/g,' ').trim();
  let start=flat.indexOf(needle,root.__speechOffset||0);
  if(start<0)start=flat.indexOf(needle);
  if(start<0||!needle)return;
  root.__speechOffset=start+needle.length;
  const [first,from]=nodes[start];const [last,to]=nodes[start+needle.length-1];
  const range=doc.createRange();range.setStart(first,from);range.setEnd(last,Math.min(last.length,to+1));
  if(css?.highlights && doc.defaultView.Highlight){css.highlights.set('edu-speech',new doc.defaultView.Highlight(range));first.parentElement?.scrollIntoView?.({block:'nearest'});return;}
  // Fallback wraps individual text fragments and preserves links and controls.
  const parts=[];const walk=doc.createTreeWalker(root,4);let item;
  while((item=walk.nextNode()))if(range.intersectsNode(item))parts.push(item);
  for(const part of parts.reverse()){
    const sub=doc.createRange();sub.selectNodeContents(part);
    if(part===first)sub.setStart(part,from);
    if(part===last)sub.setEnd(part,Math.min(part.length,to+1));
    if(!sub.toString())continue;
    const mark=doc.createElement('mark');mark.className='edu-speech';sub.surroundContents(mark);
  }
  root.querySelector('mark.edu-speech')?.scrollIntoView?.({block:'nearest'});
};
  const send = (payload) => (window.__eduSend || (data=>parent.postMessage(data,"*")))(Object.assign({ source, renderId:window.__eduRenderId }, payload));

  const blocks=()=>[...document.body.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,figure,table')];
  const capturePosition=()=>{
    const all=blocks();
    const index=all.findIndex(node=>{const r=node.getBoundingClientRect();return r.height>0 && r.bottom>0 && r.top<innerHeight;});
    const node=all[index],height=document.documentElement.scrollHeight-innerHeight;
    return {index,id:node?.id||'',offset:node?.getBoundingClientRect().top||0,ratio:height>0?scrollY/height:0};
  };
  const restorePosition=position=>{
    if(!position || !Number.isFinite(position.ratio))return;
    const node=(typeof position.id==='string' && document.getElementById(position.id)) || (Number.isSafeInteger(position.index) && blocks()[position.index]);
    const top=node && Number.isFinite(position.offset) ? scrollY+node.getBoundingClientRect().top-position.offset : Math.max(0,document.documentElement.scrollHeight-innerHeight)*Math.max(0,Math.min(1,position.ratio));
    window.scrollTo({top,behavior:'instant'});
  };
  let fontUrl='';
  const applyPreferences=(settings={},font='')=>{
    let style=document.getElementById('edu-frame-preferences');
    if(!style){style=document.createElement('style');style.id='edu-frame-preferences';document.head.append(style);}
    const safe=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback;
    let css=settings.paragraphSpacing == null ? '' : `p,li,dd,blockquote{margin-block:${safe(settings.paragraphSpacing,0,3,1)}em!important;}`;
    if(settings.size!==undefined)css+=`html{font-size:${safe(settings.size,100,200,100)}%!important;}`;
    for(const [key,property,unit,min,max]of [['lineHeight','line-height','',1.4,2.5],['letterSpacing','letter-spacing','em',0,.2],['wordSpacing','word-spacing','em',0,.5]]){
      if(settings[key]!==undefined)css+=`body,body :is(p,li,h1,h2,h3,h4,h5,h6,td,th){${property}:${safe(settings[key],min,max,min)}${unit}!important;}`;
    }
    if(settings.theme!==undefined){
      const theme=['default','contrast','dark'].includes(settings.theme)?settings.theme:'default';
      document.documentElement.dataset.theme=theme;
      if(theme==='contrast')css+=`html[data-theme=contrast],html[data-theme=contrast] body,html[data-theme=contrast] body *:not(img):not(video):not(canvas){background-color:#000!important;color:#fff!important;border-color:#fff!important;}html[data-theme=contrast] a{color:#ffeb3b!important;}html[data-theme=contrast] :focus-visible{outline-color:#ffeb3b!important;}html[data-theme=contrast] [role=alert]{color:#ffeb3b!important;}`;
      else if(theme==='dark')css+=`html[data-theme=dark]{color-scheme:dark;}html[data-theme=dark],html[data-theme=dark] body,html[data-theme=dark] main,html[data-theme=dark] section,html[data-theme=dark] aside,html[data-theme=dark] header,html[data-theme=dark] input,html[data-theme=dark] textarea,html[data-theme=dark] select{background:#17211f!important;color:#fff!important;}html[data-theme=dark] :focus-visible{outline-color:#8ab4ff!important;}html[data-theme=dark] [role=alert]{color:#ff9e9e!important;}html[data-theme=dark] a{color:#8ab4ff!important;}`;
    }
    if(settings.reduceMotion!==undefined){
      const reduced=Boolean(settings.reduceMotion);
      document.documentElement.dataset.reducedMotion=String(reduced);
      if(reduced)css+=`[data-reduced-motion=true] *,[data-reduced-motion=true] *::before,[data-reduced-motion=true] *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;}`;
    }
    // Transfer bytes once per document. Make the blob in this opaque origin so
    // font loading does not depend on access to a parent's cross-origin blob.
    if(!fontUrl && settings.dyslexia && /^data:[a-z0-9.+/-]+;base64,[a-z0-9+/=]+$/i.test(font)){
      const bytes=Uint8Array.from(atob(font.slice(font.indexOf(',')+1)),char=>char.charCodeAt(0));
      fontUrl=URL.createObjectURL(new Blob([bytes],{type:'font/otf'}));
    }
    if(settings.dyslexia && fontUrl)css+=`@font-face{font-family:OpenDyslexic;src:url("${fontUrl}") format('opentype');}body,body :is(p,li,h1,h2,h3,h4,h5,h6,td,th,input,button,select,textarea){font-family:OpenDyslexic,Verdana,sans-serif!important;}`;
    style.textContent=css;
  };
  applyPreferences(window.__eduSettings,window.__eduFont);
  // Keep a snapshot even when a later WebGL task delays position-request.
  let positionTimer;
  window.addEventListener('scroll',()=>{
    if(positionTimer)return;
    positionTimer=setTimeout(()=>{positionTimer=null;send({type:'position-update',position:capturePosition()});},100);
  },{passive:true});
  window.addEventListener('pagehide',()=>{if(fontUrl)URL.revokeObjectURL(fontUrl);});

  const focusTarget = (target, atTop) => {
    if (!target) return;
    if (!target.hasAttribute("tabindex") && !/^(a|button|input|select|textarea)$/i.test(target.tagName)) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    if (atTop) window.scrollTo(0, 0);
    else if (target.scrollIntoView) target.scrollIntoView({ block: "start" });
  };
  document.addEventListener("click", (event) => {
    const anchor = event.target.closest && event.target.closest("[data-epub-href]");
    if (!anchor) return;
    event.preventDefault();
    const href = anchor.getAttribute("data-epub-href") || "";
    if (href.startsWith("#") && href.length > 1) {
      let id = href.slice(1);
      try { id = decodeURIComponent(id); } catch (_) {}
      const target = document.getElementById(id) || document.getElementsByName(id)[0];
      if (target) { focusTarget(target); return; }
    }
    send({ type: "navigate", href });
  });
  let selectionTimer;
  document.addEventListener('selectionchange',()=>{
    clearTimeout(selectionTimer);
    selectionTimer=setTimeout(()=>send({type:'selection',text:String(getSelection()||'').slice(0,24000)}),150);
  });
  document.addEventListener('keydown',event=>{
    const editing=event.target?.matches('input,textarea,select,[contenteditable=true]');
    // event.code is layout-independent: Alt+O also works with a Greek keyboard layout.
    if(!editing && (event.key==='?' || (event.altKey && (['ArrowRight','ArrowLeft','KeyO','KeyF','KeyT','KeyB','KeyM'].includes(event.code) || ['ArrowRight','ArrowLeft'].includes(event.key))))){
      event.preventDefault(); send({type:'shortcut',key:event.key,code:event.code,altKey:event.altKey,ctrlKey:event.ctrlKey,metaKey:event.metaKey,shiftKey:event.shiftKey});
    }
  });
  window.addEventListener("message", (event) => {
    if (event.source !== parent) return;
    const data = event.data || {};
    if(data.renderId!==window.__eduRenderId)return;
    if(data.source==='edu-sandbox' && data.type==='settings'){
      const position=capturePosition();applyPreferences(data.settings,data.font);
      Promise.resolve(document.fonts?.ready).then(()=>requestAnimationFrame(()=>restorePosition(position)));
      return;
    }
    if (data.source !== source) return;
    if(data.type==='position-request')send({type:'position-response',id:data.id,position:capturePosition()});
    if(data.type==='speech-highlight')highlightText(document.body,data.text||'');
    if(data.type==='readable-request')send({type:'readable-response',id:data.id,text:readableText(document.body)});
    if (data.type === "focus-content") {
      const target = (fragment && (document.getElementById(fragment) || document.getElementsByName(fragment)[0]))
        || ["main h1", "h1", "[role=main]", "main"].map((s) => document.querySelector(s)).find(Boolean) || document.body;
      focusTarget(target, !fragment);
    }
  });

  window.addEventListener("error", (event) => {
    send({ type: "runtime-error", message: event.message || "Script error" });
  });

  const jumpToFragment = async () => {
    if(window.__eduPosition){
      const pending=[...document.images].filter(img=>!img.complete).map(img=>new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});}));
      await Promise.race([Promise.all([document.fonts?.ready,...pending]),new Promise(resolve=>setTimeout(resolve,1500))]);
      requestAnimationFrame(()=>restorePosition(window.__eduPosition));
      return;
    }
    if (!fragment) return;
    const target = document.getElementById(fragment) || document.getElementsByName(fragment)[0];
    if (target && target.scrollIntoView) target.scrollIntoView();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", jumpToFragment, { once: true });
  } else {
    jumpToFragment();
  }
  send({ type: "ready", lang: document.documentElement.lang || "", title: document.title || "" });
})();

    return;
  }
  const renderId = new URLSearchParams(location.search).get('render');
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.source !== 'edu-sandbox' || event.data.type !== 'render' || String(event.data.renderId) !== renderId) return;
    const data = event.data;
    const port = event.ports?.[0];
    if (!port) return;
    // The port stays private to this closure across document.write and is lost
    // on navigation. A replacement page cannot reuse its WindowProxy to reply.
    window.__eduSend = payload => port.postMessage(payload);
    const doc = new DOMParser().parseFromString(String(data.html), 'text/html');
    doc.querySelectorAll('base,meta[http-equiv]').forEach(node => node.remove());
    // Blob scripts keep parser execution order without permitting inline code,
    // eval, data: scripts or remote script destinations in the frame CSP.
    const scriptUrl = text => URL.createObjectURL(new Blob([text], {type:'text/javascript'}));
    doc.querySelectorAll('script').forEach(node => {
      // These scripts are data containers (for example embedded GLB models),
      // not executable code. Preserve their ID and bytes for publication code.
      if (/^(?:application\/(?:octet-stream|json|ld\+json)|text\/plain)$/i.test(node.getAttribute('type') || '')) return;
      const src = node.getAttribute('src');
      if (src?.startsWith('data:')) {
        const comma = src.indexOf(',');
        const header = src.slice(0,comma);
        const raw = src.slice(comma+1);
        const bytes = /;base64$/i.test(header) ? Uint8Array.from(atob(raw), char=>char.charCodeAt(0)) : decodeURIComponent(raw);
        node.src = URL.createObjectURL(new Blob([bytes], {type:'text/javascript'}));
      } else if (!src) node.src = scriptUrl(node.textContent);
      node.textContent = '';
      node.removeAttribute('nonce');
    });
    const bootstrap = doc.createElement('script');
    bootstrap.src=scriptUrl('window.__eduRendered=true;window.__eduRenderId='+JSON.stringify(data.renderId)+';window.__eduFragment='+JSON.stringify(data.fragment||'')+';window.__eduSettings='+JSON.stringify(data.settings||{})+';window.__eduFont='+JSON.stringify(data.font||'')+';window.__eduPosition='+JSON.stringify(data.position||null)+';');
    doc.head.prepend(bootstrap);
    const runtime = doc.createElement('script');
    runtime.src=runtimeUrl;
    doc.body.append(runtime);
    document.open();document.write('<!doctype html>\n'+doc.documentElement.outerHTML);document.close();
  });
  parent.postMessage({source:'edu-sandbox',type:'frame-ready',renderId,nonce:new URLSearchParams(location.search).get('nonce')},'*');
})();
