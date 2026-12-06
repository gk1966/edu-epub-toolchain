// Self-contained functions are also embedded in the opaque-origin book bridge.
// They process DOM text only; publication markup never enters the app document.
export function readableText(root) {
  const walker=root.ownerDocument.createTreeWalker(root,4);
  let node;let text='';
  while((node=walker.nextNode())) {
    if(node.parentElement?.closest('script,style,noscript,[hidden],[aria-hidden=true]'))continue;
    text+=node.data+' ';
  }
  return text.replace(/\s+/g,' ').trim();
}
export function highlightText(root, text) {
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
}
