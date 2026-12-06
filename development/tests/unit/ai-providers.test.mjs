import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { complete,buildRequest,getProviders,listModels,parseRetryAfter,testConnection,verifyKey,usesLocalProxy,privacyNote,isValidModelId,MODEL_ID_PATTERN } from '../../shared/ai-providers.js';
import { environment,approveRequest,tick } from '../helpers/environment.mjs';
const messages=[{role:'system',content:'Be accurate.'},{role:'user',content:'Explain bonds.'},{role:'assistant',content:'A bond…'},{role:'user',content:'More.'}];
for(const provider of Object.keys(getProviders()))test(`${provider}: request URL, headers, payload and response parsing`,async()=>{
  const dom=await environment();const model=getProviders()[provider].defaultModel;const savedFetch=globalThis.fetch;let captured;
  globalThis.fetch=async(url,init)=>{captured={url,init};return Response.json(provider==='gemini'?{candidates:[{content:{parts:[{text:'Answer'}]}}]}:{choices:[{message:{content:'Answer'}}]});};
  try{
    const result=await approveRequest(complete({provider,model,messages,apiKey:'FAKEKEY'}));assert.equal(result.text,'Answer');
    // Providers that block browser CORS go straight to the same-origin proxy on the local launcher.
    const proxied=getProviders()[provider].browserCors==='no';
    let body=JSON.parse(captured.init.body);let headers=captured.init.headers;
    if(proxied){assert.equal(captured.url,`/api/ai-proxy/${provider}/complete`);headers=body.headers;if(provider==='gemini')assert.equal(body.model,model);body=body.body;}
    else assert.doesNotMatch(captured.url,/^\/api\//);
    assert.ok(captured.init.signal instanceof AbortSignal);assert.equal(captured.init.cache,'no-store');assert.doesNotMatch(captured.url,/FAKEKEY|\?key=/);
    if(provider==='gemini'){assert.equal(headers['x-goog-api-key'],'FAKEKEY');assert.equal(body.systemInstruction.parts[0].text,'Be accurate.');assert.equal(body.contents[1].role,'model');assert.equal(body.generationConfig.maxOutputTokens,1024);assert.match(buildRequest({provider,model,messages,apiKey:'FAKEKEY'}).url,/:generateContent$/);}
    else{assert.equal(body.model,model);assert.deepEqual(body.messages,messages);assert.equal(headers.Authorization,provider==='ollama'?undefined:'Bearer FAKEKEY');assert.equal(body.stream,false);}
  }finally{globalThis.fetch=savedFetch;dom.window.close();}
});
for(const [status,code]of [[400,'bad_request'],[401,'unauthorized'],[402,'payment_required'],[403,'unauthorized'],[404,'model_not_found'],[413,'too_large'],[429,'rate_limited'],[500,'server']])test(`HTTP ${status} maps to ${code} without exposing provider response or key`,async()=>{
  const dom=await environment();const old=globalThis.fetch;globalThis.fetch=async()=>new Response('FAKEKEY sensitive upstream body',{status,headers:{'Retry-After':'7'}});
  try{const pending=complete({provider:'groq',model:'test',messages,apiKey:'FAKEKEY'});const rejected=assert.rejects(pending,error=>error.code===code&&!error.message.includes('FAKEKEY')&&(status!==429||error.retryAfterSec===7));await approveRequest(pending.catch(()=>{}));await rejected;}finally{globalThis.fetch=old;dom.window.close();}
});
test('cancellation prevents fetch and invalid destinations/models fail before transmission',async()=>{
  const dom=await environment();const old=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;return Response.json({});};
  try{localStorage.setItem('edu-ai:disclosure:groq:v1','yes');const pending=complete({provider:'groq',model:'test',messages,apiKey:'fake'});const rejected=assert.rejects(pending,{code:'consent_required'});await tick();document.querySelector('.edu-actions button').click();await rejected;assert.equal(calls,0);
    assert.throws(()=>buildRequest({provider:'groq',host:'https://evil.example',model:'test',messages,apiKey:'fake'}));assert.throws(()=>buildRequest({provider:'ollama',host:'http://127.0.0.1.evil.example:11434',model:'test',messages}));assert.throws(()=>buildRequest({provider:'ollama',model:'test:cloud',messages}));assert.throws(()=>buildRequest({provider:'gemini',model:'../../escape',messages,apiKey:'fake'}));
  }finally{globalThis.fetch=old;dom.window.close();}
});
test('Retry-After accepts seconds and HTTP dates',()=>{assert.equal(parseRetryAfter('7'),7);assert.equal(parseRetryAfter(new Date(1700000010000).toUTCString(),1700000000000),10);assert.equal(parseRetryAfter('bad'),undefined);});
test('model listing filters free OpenRouter and installed local Ollama models',async()=>{
  const dom=await environment();const old=globalThis.fetch;
  try{globalThis.fetch=async()=>Response.json({data:[{id:'one:free'},{id:'paid',pricing:{prompt:'1',completion:'1'}},{id:'zero',pricing:{prompt:'0',completion:'0'}}]});assert.deepEqual((await listModels({provider:'openrouter'})).map(m=>m.id),['one:free','zero']);
    globalThis.fetch=async()=>Response.json({models:[{name:'llama3.2:3b'},{name:'model:cloud',remote_host:'cloud.example'}]});assert.deepEqual((await listModels({provider:'ollama'})).map(m=>m.id),['llama3.2:3b']);
  }finally{globalThis.fetch=old;dom.window.close();}
});
test('CORS-capable provider: read-only GET failure falls back once to the fixed model route',async()=>{
  const dom=await environment();const old=globalThis.fetch;const calls=[];
  globalThis.fetch=async(url,init)=>{calls.push({url,init});if(calls.length===1)throw new TypeError('CORS');return Response.json({data:[{id:'one:free'}]});};
  try{assert.deepEqual((await listModels({provider:'openrouter'})).map(m=>m.id),['one:free']);assert.equal(calls.length,2);assert.match(calls[0].url,/^https:\/\/openrouter\.ai\//);assert.equal(calls[0].init.method,'GET');assert.equal(calls[1].url,'/api/ai-proxy/openrouter/models');assert.deepEqual(JSON.parse(calls[1].init.body).headers,{});}finally{globalThis.fetch=old;dom.window.close();}
});

test('OpenRouter generation POST is never automatically replayed after an ambiguous failure',async()=>{
  const dom=await environment(),old=globalThis.fetch;let calls=0;
  globalThis.fetch=async()=>{calls++;throw new TypeError('CORS');};
  try{
    const pending=complete({provider:'openrouter',model:'test',messages,apiKey:'fake'}),rejected=assert.rejects(pending,error=>error.code==='network_or_cors');
    await approveRequest(pending.catch(()=>{}));await rejected;assert.equal(calls,1);
  }finally{globalThis.fetch=old;dom.window.close();}
});
test('providers that block browser CORS use the local proxy directly (one request, no doomed preflight) and the preview says so',async()=>{
  const dom=await environment();const old=globalThis.fetch;const calls=[];
  globalThis.fetch=async(url,init)=>{calls.push({url,init});return Response.json({choices:[{message:{content:'OK'}}]});};
  try{
    for(const provider of ['groq','mistral'])assert.equal(usesLocalProxy(provider),true,provider);
    assert.equal(usesLocalProxy('openrouter'),false);assert.equal(usesLocalProxy('ollama'),false);
    const pending=complete({provider:'groq',model:'test',messages,apiKey:'fake'});
    await tick();const disclosure=document.querySelector('dialog.edu-dialog');assert.match(disclosure.textContent,/Groq \(USA\)/,'provider privacy note, not key steps');assert.doesNotMatch(disclosure.textContent,/Create API Key/);
    disclosure.querySelector('input[type=checkbox]').checked=true;disclosure.querySelector('.edu-actions button:last-child').click();await tick();
    assert.match(document.querySelector('dialog.edu-dialog').textContent,/local launcher/);
    document.querySelector('dialog.edu-dialog .edu-actions button:last-child').click();await pending;
    assert.equal(calls.length,1);assert.equal(calls[0].url,'/api/ai-proxy/groq/complete');
  }finally{globalThis.fetch=old;dom.window.close();}
});
test('every provider has a privacy note in both languages',()=>{
  for(const [id,p]of Object.entries(getProviders())){assert.ok(p.privacyNote?.en?.length>40,id);assert.ok(p.privacyNote?.el?.length>40,id);assert.ok(privacyNote(id).length>40,id);}
});
test('Gemini model listing follows nextPageToken so the default model is found on a later page',async()=>{
  const dom=await environment();const old=globalThis.fetch;const calls=[];
  globalThis.fetch=async(url,init)=>{
    calls.push({url,init});
    if(!new URL(url).searchParams.has('pageToken'))return Response.json({models:[{name:'models/other',supportedGenerationMethods:['generateContent']},{name:'models/embed',supportedGenerationMethods:['embedContent']}],nextPageToken:'PAGE2'});
    return Response.json({models:[{name:'models/'+getProviders().gemini.defaultModel,supportedGenerationMethods:['generateContent']}]});
  };
  try{
    const result=await testConnection({provider:'gemini',apiKey:'FAKEKEY',model:getProviders().gemini.defaultModel});
    assert.equal(result.ok,true);assert.deepEqual(result.models.map(m=>m.id),['other',getProviders().gemini.defaultModel]);
    assert.equal(calls.length,2);assert.equal(calls[0].url,'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000');assert.equal(new URL(calls[1].url).searchParams.get('pageToken'),'PAGE2');assert.deepEqual(calls[1].init.headers,{'x-goog-api-key':'FAKEKEY'});
  }finally{globalThis.fetch=old;dom.window.close();}
});
test('Gemini direct listing (outside the launcher) requests large pages',async()=>{
  const dom=await environment();const old=globalThis.fetch;const urls=[];const savedLocation=globalThis.location;
  globalThis.location=new URL('https://example.org/');
  globalThis.fetch=async url=>{urls.push(url);return Response.json({models:[]});};
  try{await listModels({provider:'gemini',apiKey:'FAKEKEY'});assert.match(urls[0],/\/models\?pageSize=1000$/);assert.doesNotMatch(urls[0],/FAKEKEY/);}
  finally{globalThis.location=savedLocation;globalThis.fetch=old;dom.window.close();}
});
test('OpenRouter connection test verifies the key with /key instead of the public model list',async()=>{
  const dom=await environment();const old=globalThis.fetch;const calls=[];
  try{
    globalThis.fetch=async(url,init)=>{calls.push({url,init});return /\/key$/.test(url)?new Response('{}',{status:401}):Response.json({data:[{id:'openrouter/free'}]});};
    const bad=await testConnection({provider:'openrouter',apiKey:'WRONG',model:'openrouter/free'});
    assert.equal(bad.ok,false);assert.equal(bad.error.code,'unauthorized');assert.equal(calls[0].url,'https://openrouter.ai/api/v1/key');assert.equal(calls[0].init.headers.Authorization,'Bearer WRONG');
    calls.length=0;globalThis.fetch=async(url,init)=>{calls.push({url,init});return /\/key$/.test(url)?Response.json({data:{label:'k'}}):Response.json({data:[{id:'openrouter/free'}]});};
    const good=await testConnection({provider:'openrouter',apiKey:'RIGHT',model:'openrouter/free'});
    assert.equal(good.ok,true);assert.equal(calls.length,2);assert.equal(calls[1].init.headers.Authorization,undefined,'public model list is fetched without the key');
    const empty=await testConnection({provider:'openrouter',apiKey:'',model:'openrouter/free'});assert.equal(empty.ok,false);assert.equal(empty.error.code,'unauthorized');
    assert.equal(await verifyKey({provider:'ollama'}),true);
  }finally{globalThis.fetch=old;dom.window.close();}
});
test('Ollama host must be the default local port allowed by the CSP; model ID rule matches the proxy',async()=>{
  assert.throws(()=>buildRequest({provider:'ollama',host:'http://127.0.0.1:8080',model:'llama3.2:3b',messages}));
  assert.doesNotThrow(()=>buildRequest({provider:'ollama',host:'http://localhost:11434',model:'llama3.2:3b',messages}));
  const runtime=createRequire(import.meta.url)('../../epub-creator/server-runtime.cjs');
  assert.equal(runtime.MODEL_ID_PATTERN.source,MODEL_ID_PATTERN.source,'proxy uses the same model ID rule');
  const reader=await fs.readFile('ebook-reader/server-runtime.cjs','utf8');assert.ok(reader.includes(MODEL_ID_PATTERN.source),'reader proxy uses the same model ID rule');
  assert.equal(isValidModelId('gemini','tunedModels/my-model'),true);assert.equal(isValidModelId('gemini','../../escape'),false);
});
test('caller abort cancels the active request and maps to aborted',async()=>{
  const dom=await environment();const old=globalThis.fetch;const controller=new AbortController();let activeSignal;
  globalThis.fetch=async(url,init)=>new Promise((resolve,reject)=>{activeSignal=init.signal;init.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});});
  try{const pending=listModels({provider:'groq',apiKey:'fake',signal:controller.signal});const rejected=assert.rejects(pending,{code:'aborted'});controller.abort();await rejected;assert.equal(activeSignal.aborted,true);}finally{globalThis.fetch=old;dom.window.close();}
});
test('60 second timeout aborts transport and maps to timeout',async context=>{
  const dom=await environment();const old=globalThis.fetch;
  context.mock.timers.enable({apis:['setTimeout']});
  globalThis.fetch=async(url,init)=>new Promise((resolve,reject)=>init.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}));
  try{const pending=listModels({provider:'groq',apiKey:'fake'});const rejected=assert.rejects(pending,{code:'timeout'});context.mock.timers.tick(60001);await rejected;}finally{context.mock.timers.reset();globalThis.fetch=old;dom.window.close();}
});
