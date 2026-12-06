import fs from 'node:fs/promises';
import { environment,dictionaries } from './environment.mjs';
import { setupReader,initialiseShared } from '../../ebook-reader/reader-ui.js';
import { setLanguage as sharedLanguage } from '../../ebook-reader/shared/i18n.js';
import { shortcutAction,nextPosition } from '../../ebook-reader/navigation.js';
import { readableText,highlightText } from '../../ebook-reader/reader-dom.js';
import JSZip from 'jszip';
import { sanitizePublicationHTML } from '../../shared/sanitize.js';
import { renderSandbox, acceptSandboxReady } from '../../shared/frame-client.js';
// language:null leaves no saved preference; storage pre-seeds localStorage to
// simulate a restart; navigatorLanguage overrides the browser language.
export async function readerEnvironment({firstRun=false,language='en',storage={},navigatorLanguage=null}={}){
 const dom=await environment(await fs.readFile('ebook-reader/index.html','utf8'));const w=dom.window;
 if(navigatorLanguage){Object.defineProperty(w.navigator,'language',{configurable:true,get:()=>navigatorLanguage});Object.defineProperty(w.navigator,'languages',{configurable:true,get:()=>[navigatorLanguage]});}
 for(const [key,value]of Object.entries(storage))w.localStorage.setItem(key,value);
 if(!firstRun)w.localStorage.setItem('edu-ebook-reader:guide:v1','done');
 if(language!==null)w.localStorage.setItem('edu-ebook-reader:language',language);
 const catalogs=await dictionaries();const readerStrings=await dictionaries('ebook-reader/i18n');
 const synth={utterances:[],getVoices:()=>[],speak(u){this.utterances.push(u);},cancel(){},pause(){},resume(){}};
 class Utterance{constructor(text){this.text=text;}}
 Object.assign(globalThis,{speechSynthesis:synth,SpeechSynthesisUtterance:Utterance});
 Object.assign(w,{speechSynthesis:synth,SpeechSynthesisUtterance:Utterance,setupReader,initialiseShared:()=>initialiseShared({catalogs,readerStrings}),loadDictionaries:async()=>readerStrings,sharedLanguage,shortcutAction,nextPosition,readableText,highlightText});
 w.URL.createObjectURL=()=> 'blob:test';w.URL.revokeObjectURL=()=>{};
 Object.assign(w,{JSZip,sanitizePublicationHTML,renderSandbox,acceptSandboxReady,FILE_MODE:false});
 let source=await fs.readFile('ebook-reader/app.js','utf8');source=source.replace(/^import .*;\r?\n/gm,'').replace('new URL("./i18n/", import.meta.url)',"'unused'");
 source=source.replace(/\}\)\(\);\s*$/,'return {state,els,tools,goRelative,goToChapter,renderTableOfContents,renderPdfPage,renderCbzPage,runSearch,addBookmark,saveNote,exportLearning,setLanguage,handleShortcut,readAccessibilityMetadata,renderBookAccessibility,prepareChapterDocument,handleFileInput,handleFrameMessage,resetBook,revokeResourceUrls,openTextDocument,updateReaderState,buildEpubSearchIndex,buildTableOfContents,readPackageDocument,openEpub,loadLearningRecord,setAccessibility};})();');
 const api=await w.eval(source);
 return {dom,w,api,synth,close(){api.tools.stop();w.close();}};
}
