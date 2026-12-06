// GENERATED COPY — edit app/shared/ and run npm run sync-shared
import createDOMPurify from './vendor/purify.es.mjs';

const tags = ('a abbr address article aside audio b bdi bdo blockquote br button caption cite code col colgroup data dd del details dfn div dl dt em fieldset figcaption figure footer h1 h2 h3 h4 h5 h6 header hr i img input kbd label legend li main mark ol optgroup option p picture pre q rp rt ruby s samp section select small source span strong sub summary sup table tbody td textarea tfoot th thead time tr track u ul var video').split(' ');
const attrs = ('id class title lang dir alt src href type controls loop muted preload width height poster kind srclang label colspan rowspan scope headers start reversed open value name min max step checked disabled selected required for datetime cite role epub:type xmlns xmlns:epub xml:lang data-asset data-asset-id data-epub-src data-decorative rel target style').split(' ');
const safeStyles = new Set(['text-align','font-weight','font-style','color','background-color','text-decoration','width','max-width','grid-template-columns','column-gap','column-count','flex-basis','border','padding','margin']);
// Core presentation MathML only; DOMPurify still applies namespace/mXSS checks.
const mathTags = 'math menclose merror mfenced mfrac mglyph mi mlabeledtr mmultiscripts mn mo mover mpadded mphantom mroot mrow ms mspace msqrt mstyle msub msup msubsup mtable mtd mtext mtr munder munderover mprescripts'.split(' ');
const mathAttrs = 'accent accentunder align bevelled close columnalign columnlines columnspacing columnspan denomalign depth display displaystyle fence frame largeop length linethickness lquote lspace mathbackground mathcolor mathsize mathvariant maxsize minsize movablelimits notation numalign rowalign rowlines rowspacing rspace rquote scriptlevel scriptminsize scriptsizemultiplier separator separators stretchy subscriptshift superscriptshift symmetric voffset'.split(' ');

export function safeUrl(value, { image = false } = {}) {
  const cleaned = String(value).replace(/[\u0000-\u0020\u007f-\u009f]/g, '');
  if (/^(?:https?:|mailto:|tel:|blob:)/i.test(cleaned)) return true;
  if (image && /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=]+$/i.test(cleaned)) return true;
  return !/^(?:[a-z][a-z0-9+.-]*:|\/\/|\\)/i.test(cleaned);
}

function purifier(doc, publication = false) {
  // Use the supplied document's realm, including in Node/jsdom tests.
  const clean = createDOMPurify(doc.defaultView || doc.ownerDocument?.defaultView || globalThis.window);
  clean.addHook('uponSanitizeAttribute', (node, data) => {
    const name = data.attrName;
    if (name.startsWith('on')) data.keepAttr = false;
    if (['href','src','poster','cite','xlink:href'].includes(name)) {
      const mediaResource = ['src','href','xlink:href','poster'].includes(name) && (
        (['img','image','audio','video','source'].includes(node.localName) && /^data:(?:image|audio|video)\/[\w.+-]+;base64,[a-z0-9+/=\s]*$/i.test(data.attrValue)) ||
        (node.localName === 'track' && name === 'src' && /^data:text\/vtt[;,]/i.test(data.attrValue))
      );
      const localResource = publication && (mediaResource || /^(?:blob:|data:(?:text\/css|font\/|application\/(?:font|vnd\.ms-fontobject)))/i.test(data.attrValue) || (['img','image'].includes(node.localName) && /^data:image\/svg\+xml[;,]/i.test(data.attrValue)));
      if (localResource) data.forceKeepAttr = true;
      else if (!safeUrl(data.attrValue, { image: node.localName === 'img' || name === 'poster' })) data.keepAttr = false;
    }
    if (name === 'style' && !publication) {
      const kept = [];
      for (const property of Array.from({length:node.style.length}, (_, i) => node.style[i])) {
        const value = node.style.getPropertyValue(property);
        if (safeStyles.has(property) && /^[a-z0-9\s#%,.()\-+]+$/i.test(value) && !/(?:url|expression|var|attr)\s*\(/i.test(value)) kept.push(property + ':' + value);
      }
      data.attrValue = kept.join(';');
      if (!data.attrValue) data.keepAttr = false;
    }
  });
  clean.addHook('afterSanitizeAttributes', node => {
    if (node.localName === 'a') {
      node.setAttribute('rel', 'noopener noreferrer');
      if (node.getAttribute('target') !== '_blank') node.removeAttribute('target');
    }
    if (node.localName === 'button') node.setAttribute('type', 'button');
  });
  return clean;
}

const forbidden = ['script','iframe','frame','frameset','object','embed','base','meta','template','noscript'];

// This is the only profile permitted in the editor or any other parent DOM.
export function sanitizeHTML(html, doc = document) {
  const fragment = purifier(doc).sanitize(String(html), {
    ALLOWED_TAGS: [...tags, ...mathTags], ALLOWED_ATTR: [...attrs, ...mathAttrs], ALLOW_ARIA_ATTR: true,
    ALLOW_DATA_ATTR: false, FORBID_TAGS: [...forbidden, 'style','link','form','svg'],
    RETURN_DOM_FRAGMENT: true
  });
  const template = doc.createElement('template');
  template.content.append(fragment);
  return template.innerHTML;
}

// Publication code is preserved ONLY for transfer to the opaque sandbox. Never
// assign this result to a parent innerHTML. DOMPurify parses the markup; scripts
// are extracted in an inert document and restored after sanitisation.
export function sanitizePublicationHTML(html, doc = document) {
  const inert = new (doc.defaultView || window).DOMParser().parseFromString(String(html), 'text/html');
  const code = [];
  inert.querySelectorAll('script').forEach(node => {
    const src = node.getAttribute('src');
    if (!src || /^(?:blob:|data:(?:text|application)\/(?:x-javascript|(?:java|ecma)script)[;,])/i.test(src)) {
      code.push({src, text:node.textContent, type:node.getAttribute('type') || '', id:node.id});
      const slot = inert.createElement('span');
      slot.setAttribute('data-publication-script', String(code.length - 1));
      node.replaceWith(slot);
    } else node.remove();
  });
  // Legacy EPUB controls use event attributes. Move their code to local script
  // listeners inside the sandbox, allowing script-src-attr 'none' in the frame.
  const listeners = [];
  inert.querySelectorAll('*').forEach(node => {
    for (const attr of [...node.attributes]) if (/^on[a-z]+$/i.test(attr.name)) {
      const key = String(listeners.length);
      node.setAttribute('data-publication-handler-' + key, '');
      listeners.push(`document.querySelector('[data-publication-handler-${key}]')?.addEventListener(${JSON.stringify(attr.name.slice(2))},function(event){const result=(function(event){${attr.value}\n}).call(this,event);if(result===false)event.preventDefault();});`);
      node.removeAttribute(attr.name);
    }
  });
  const clean = purifier(doc, true).sanitize(inert.documentElement.outerHTML, {
    WHOLE_DOCUMENT: true, RETURN_DOM: true, ALLOW_DATA_ATTR: true,
    USE_PROFILES: {html:true, svg:true, svgFilters:true, mathMl:true}, SANITIZE_DOM: false,
    ADD_TAGS: ['style','link'], ADD_ATTR: ['epub:type','xml:lang','target','rel'],
    FORBID_TAGS: forbidden, FORBID_ATTR: ['srcdoc','nonce','integrity']
  });
  // Cover HTML image maps and SVG links as well as ordinary anchors in both apps.
  clean.querySelectorAll('a,area').forEach(node => {
    const href = node.getAttribute('href') || node.getAttributeNS('http://www.w3.org/1999/xlink','href');
    if (!href) return;
    if (!node.hasAttribute('data-epub-href')) node.setAttribute('data-epub-href',href);
    node.removeAttributeNS('http://www.w3.org/1999/xlink','href');
    node.setAttribute('href','#');
    node.removeAttribute('target');
  });
  clean.querySelectorAll('[data-publication-script]').forEach(slot => {
    const script = code[Number(slot.getAttribute('data-publication-script'))];
    if (!script) {slot.remove();return;}
    const node = clean.ownerDocument.createElement('script');
    if (script.src) node.setAttribute('src', script.src);
    if (script.type) node.setAttribute('type', script.type);
    if (script.id) node.id = script.id;
    node.textContent = script.text;
    slot.replaceWith(node);
  });
  if (listeners.length) {
    // Separate scripts isolate a malformed legacy handler from other controls.
    for (const listener of listeners) {
      const node = clean.ownerDocument.createElement('script');
      node.textContent = `document.addEventListener('DOMContentLoaded',()=>{${listener}\n});`;
      clean.querySelector('body').append(node);
    }
  }
  return '<!doctype html>\n' + clean.outerHTML;
}
