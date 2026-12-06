import fs from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { configureI18n, setLanguage, t } from '../../shared/i18n.js';
import { sanitizeHTML, safeUrl, sanitizePublicationHTML } from '../../shared/sanitize.js';
import { renderSandbox, acceptSandboxReady, updateSandboxSettings } from '../../shared/frame-client.js';
import { confirmDialog, promptDialog } from '../../shared/dialog.js';
import { setupCreator } from '../../epub-creator/creator-ui.js';
import * as childI18n from '../../epub-creator/shared/i18n.js';
export async function dictionaries(path='shared/i18n') { return Object.fromEntries(await Promise.all(['en','el'].map(async lang=>[lang,JSON.parse(await fs.readFile(`${path}/${lang}.json`,'utf8'))]))); }
export async function environment(html='<!doctype html><html lang="en"><head><title>Test</title></head><body><main><h1>Test</h1></main></body></html>') {
  const dom=new JSDOM(html,{url:'http://127.0.0.1:4184/',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window;
  for(const key of ['window','document','localStorage','sessionStorage','CustomEvent','DOMParser','XMLSerializer','Node','HTMLElement','HTMLDialogElement','location'])globalThis[key]=w[key];
  globalThis.matchMedia=()=>({matches:false});
  w.matchMedia=globalThis.matchMedia;
  w.setImmediate=globalThis.setImmediate;
  w.clearImmediate=globalThis.clearImmediate;
  w.HTMLCanvasElement.prototype.getContext=()=>null;
  w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
  w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'));};
  const catalogs=await dictionaries();configureI18n(catalogs);childI18n.configureI18n(catalogs);
  return dom;
}
export async function creatorEnvironment() {
  const dom=await environment(await fs.readFile('epub-creator/index.html','utf8'));const w=dom.window;
  Object.assign(w,{setLanguage:childI18n.setLanguage,uiT:childI18n.t,sanitizeHTML,safeUrl,sanitizePublicationHTML,renderSandbox,acceptSandboxReady,updateSandboxSettings,confirmDialog,promptDialog,setupCreator,initialiseShared:async()=>{},loadDictionaries:async()=>dictionaries('epub-creator/i18n')});
  w.URL.createObjectURL=()=> 'blob:test';w.URL.revokeObjectURL=()=>{};w.document.execCommand=()=>true;
  w.eval(await fs.readFile('epub-creator/vendor/jszip.min.js','utf8'));
  let source=await fs.readFile('epub-creator/app.js','utf8');
  source=source.replace(/^import .*;\r?\n/gm,'').replace("new URL('./i18n/', import.meta.url)","'unused'");
  const api=await w.eval(`(async()=>{${source}\nreturn {state,els,validateProject,performExportEpub,projectSnapshot,saveProjectJson,saveLocal,setMode,applyLanguage,loadCurrentChapterIntoEditor,insertHtmlIntoVisualEditor,markDirty,importEpub,loadProjectJson,accessibilityMeta,renderAssets,syncEditorToChapter,addChapter,packageOpf,navXhtml,xhtmlDocument,setImageAltText,exportEpub,downloadBlobs:[],capture:()=>{downloadBlob=(blob,name)=>{window.__downloads.push({blob,name});};},cancelAutosave:()=>clearTimeout(autosaveTimer)};})()`);
  w.__downloads=[];api.capture();return {dom,w,api,close(){api.cancelAutosave();dom.window.close();}};
}
export async function tick(){await new Promise(resolve=>setTimeout(resolve,0));}
export async function approveRequest(promise,{disclosure=true}={}) {
  await tick();
  let dialog=document.querySelector('dialog.edu-dialog');
  if(disclosure&&dialog?.querySelector('input[type=checkbox]')){
    dialog.querySelector('input[type=checkbox]').checked=true;
    dialog.querySelector('.edu-actions button:last-child').click();await tick();
  }
  dialog=document.querySelector('dialog.edu-dialog');
  if(!dialog)throw new Error('Expected consent preview');
  dialog.querySelector('.edu-actions button:last-child').click();
  return promise;
}
