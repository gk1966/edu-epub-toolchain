import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createServer} from '../../epub-creator/server.js';
function rawRequest(port,path,headers={}){return new Promise((resolve,reject)=>{const req=http.get({hostname:'127.0.0.1',port,path,headers},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);});}
test('local server handles malformed paths, traversal, MIME and CSP; proxy has no arbitrary destination and no key logs',async()=>{
  const forwarded=[];const server=createServer({fetchImpl:async(url,init)=>{forwarded.push({url,init});return Response.json({choices:[{message:{content:'ok'}}]});}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const port=server.address().port;const base=`http://127.0.0.1:${port}`;
  try{
    assert.equal(await rawRequest(port,'/%E0%A4%A'),400);assert.equal(await rawRequest(port,'/..%2fsecret'),403);assert.equal(await rawRequest(port,'/server-runtime.cjs'),403);
    for(const [file,mime]of [['app.js','text/javascript'],['shared/providers.config.json','application/json'],['manifest.webmanifest','application/manifest+json'],['shared/fonts/OpenDyslexic-Regular.otf','font/otf']]){const r=await fetch(base+'/'+file);assert.equal(r.status,200);assert.ok(r.headers.get('content-type').includes(mime));assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.match(r.headers.get('content-security-policy'),/object-src 'none'/);}
    const payload={headers:{Authorization:'Bearer sk-test-LEAKCHECK-123'},body:{model:'test',messages:[{role:'user',content:'test'}]},url:'https://evil.example'};
    assert.equal((await fetch(base+'/api/ai-proxy/groq/complete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})).status,403);
    assert.equal((await fetch(base+'/api/ai-proxy/evil/complete',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(payload)})).status,403);
    const logs=[];const old=console.log;console.log=(...args)=>logs.push(args);
    try{const r=await fetch(base+'/api/ai-proxy/groq/complete',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(payload)});assert.equal(r.status,200);assert.ok(!(await r.text()).includes('sk-test-LEAKCHECK-123'));}finally{console.log=old;}
    assert.equal(forwarded.length,1);assert.equal(forwarded[0].url,'https://api.groq.com/openai/v1/chat/completions');assert.equal(forwarded[0].init.redirect,'error');assert.equal(logs.length,0);
    assert.equal(await rawRequest(port,'/',{Host:'evil.example'}),403);
  }finally{await new Promise(resolve=>server.close(resolve));}
});

for(const app of ['epub-creator','ebook-reader'])test(`${app} proxy rejects malformed Gemini API keys before forwarding`,async()=>{
  const {createServer}=await import(`../../${app}/server.js`);let forwarded=0;
  const server=createServer({fetchImpl:async()=>{forwarded++;return Response.json({models:[]});}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${server.address().port}`;
  try{
    for(const key of [undefined,'short','a'.repeat(201),'abcdefghij\r\nInjected: yes','abcdefghij space',123]){
      const response=await fetch(base+'/api/ai-proxy/gemini/models',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({headers:{'x-goog-api-key':key}})});
      assert.equal(response.status,400);assert.equal(await response.text(),'Invalid key');
    }
    assert.equal(forwarded,0);
    assert.equal((await fetch(base+'/api/ai-proxy/gemini/models',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({headers:{'x-goog-api-key':'test_key_12345'}})})).status,200);
    assert.equal(forwarded,1);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
test('proxy: Gemini model pages, OpenRouter key check and model IDs with slashes, all to fixed destinations',async()=>{
  const forwarded=[];const server=createServer({fetchImpl:async(url,init)=>{forwarded.push({url,init});return Response.json({models:[]});}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${server.address().port}`;
  const post=(route,payload)=>fetch(base+'/api/ai-proxy/'+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(payload)});
  try{
    assert.equal((await post('gemini/models',{headers:{'x-goog-api-key':'test_key_12345'}})).status,200);
    assert.equal((await post('gemini/models',{headers:{'x-goog-api-key':'test_key_12345'},pageToken:'NEXT_1'})).status,200);
    assert.equal(forwarded[0].url,'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000');
    assert.equal(forwarded[1].url,'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&pageToken=NEXT_1');
    assert.equal((await post('gemini/models',{headers:{'x-goog-api-key':'test_key_12345'},pageToken:'a&key=evil'})).status,400);
    assert.equal((await post('openrouter/key',{headers:{Authorization:'Bearer k'}})).status,200);
    assert.equal(forwarded[2].url,'https://openrouter.ai/api/v1/key');assert.equal(forwarded[2].init.method,'GET');assert.equal(forwarded[2].init.headers.Authorization,'Bearer k');
    assert.equal((await post('groq/key',{headers:{Authorization:'Bearer k'}})).status,403);
    assert.equal((await post('gemini/complete',{headers:{'x-goog-api-key':'test_key_12345'},model:'tunedModels/my-model',body:{contents:[]}})).status,200);
    assert.equal(forwarded[3].url,'https://generativelanguage.googleapis.com/v1beta/models/tunedModels%2Fmy-model:generateContent');
    assert.equal((await post('gemini/complete',{headers:{'x-goog-api-key':'test_key_12345'},model:'../x',body:{contents:[]}})).status,400);
    assert.equal(forwarded.length,4);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
test('launcher moves to the next port when the first one is busy',async()=>{
  const {listenWithFallback}=await import('../../epub-creator/server.js');
  const blocker=createServer();await new Promise(resolve=>blocker.listen(0,'127.0.0.1',resolve));const busy=blocker.address().port;
  const server=createServer();
  try{
    const port=await new Promise(resolve=>{listenWithFallback(server,busy,{attempts:3,onListening:resolve});});
    assert.notEqual(port,busy);assert.ok(port>busy&&port<=busy+2);
  }finally{await new Promise(r=>server.close(()=>r()));await new Promise(r=>blocker.close(()=>r()));}
});
