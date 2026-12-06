export function nextPosition(index, total) {
  return Math.min(Math.max(0, total - 1), Math.max(0, Math.trunc(index) || 0));
}
// Alt shortcuts are matched on event.code (physical key), so they work with
// Greek and other non-Latin keyboard layouts; event.key is a fallback for
// synthetic events that carry no code.
const ALT_BY_CODE = { ArrowRight: 'next', ArrowLeft: 'previous', KeyO: 'open', KeyF: 'search', KeyT: 'toc', KeyB: 'bookmark', KeyM: 'bookmarks' };
const ALT_BY_KEY = { arrowright: 'next', arrowleft: 'previous', o: 'open', f: 'search', t: 'toc', b: 'bookmark', m: 'bookmarks' };
// Character-only shortcuts are limited to ? outside editable controls. All
// application commands use Alt; the original arrows remain outside the sidebar.
export function shortcutAction(event) {
  const target=event.target;
  if(event.defaultPrevented || event.ctrlKey || event.metaKey || target?.closest?.('dialog[open]')) return null;
  if(target?.matches?.('input,textarea,select,iframe') || target?.isContentEditable || target?.closest?.('[contenteditable=true]'))return null;
  if(event.key==='?' && !event.altKey)return 'help';
  if(event.key==='Escape')return 'escape';
  if(event.altKey)return ALT_BY_CODE[event.code] || (event.code ? null : ALT_BY_KEY[String(event.key || '').toLowerCase()]) || null;
  if(event.shiftKey || target?.closest?.('.sidebar,button,a,[role=application],canvas'))return null;
  return ({ArrowRight:'next',ArrowLeft:'previous'})[event.key]||null;
}
