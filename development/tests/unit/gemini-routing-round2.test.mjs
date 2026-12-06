import test from 'node:test';
import assert from 'node:assert/strict';
import { complete,listModels,getProviders,usesLocalProxy } from '../../shared/ai-providers.js';
import { environment,approveRequest } from '../helpers/environment.mjs';
const options={provider:'gemini',model:'test-model',apiKey:'FAKEKEY',messages:[{role:'user',content:'Explain bonds.'}]};
test('Gemini sends native generateContent directly with only JSON and x-goog-api-key headers',async()=>{
  const dom=await environment(),old=globalThis.fetch,calls=[];
  globalThis.fetch=async(url,init)=>{calls.push({url,init});return Response.json({candidates:[{content:{parts:[{text:'Answer'}]}}]});};
  try{
    assert.equal(getProviders().gemini.browserCors,'conditional');assert.equal(usesLocalProxy('gemini'),false);
    assert.equal((await approveRequest(complete(options))).text,'Answer');
    assert.equal(calls.length,1);assert.equal(calls[0].url,'https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent');
    assert.deepEqual(calls[0].init.headers,{'Content-Type':'application/json','x-goog-api-key':'FAKEKEY'});
    assert.equal(calls[0].init.credentials,'omit');assert.equal(calls[0].init.referrerPolicy,'no-referrer');
  }finally{globalThis.fetch=old;dom.window.close();}
});
test('Gemini never replays a failed generateContent POST; read-only models GET may fall back',async()=>{
  const dom=await environment(),old=globalThis.fetch,calls=[];
  globalThis.fetch=async(url,init)=>{
    calls.push({url,init});if(url.startsWith('https:'))throw new TypeError('CORS');
    return Response.json(url.endsWith('/models')?{models:[{name:'models/test-model',supportedGenerationMethods:['generateContent']}]}:{candidates:[{content:{parts:[{text:'Fallback answer'}]}}]});
  };
  try{
    const pending=complete(options),rejected=assert.rejects(pending,error=>error.code==='network_or_cors');
    await approveRequest(pending.catch(()=>{}));await rejected;
    assert.equal(calls.length,1,'POST must not be repeated after an ambiguous failure');
    assert.deepEqual((await listModels(options)).map(m=>m.id),['test-model']);
    assert.equal(calls.length,3);assert.equal(calls[1].url,'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000');assert.equal(calls[2].url,'/api/ai-proxy/gemini/models');
    assert.deepEqual(JSON.parse(calls[2].init.body).headers,{'x-goog-api-key':'FAKEKEY'});
    assert.equal(calls.filter(c=>c.init.method==='POST' && c.url.includes('generateContent')).length,1);
    assert.ok(!calls.some(c=>c.url==='/api/ai-proxy/gemini/complete'));
  }finally{globalThis.fetch=old;dom.window.close();}
});
