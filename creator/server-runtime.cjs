const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const providers = require('./shared/providers.config.json').providers;
const mime = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.mp4':'video/mp4','.vtt':'text/vtt','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf','.epub':'application/epub+zip','.md':'text/plain; charset=utf-8' };
// Parent scripts are local files only. Publication code runs in an opaque frame.
const CSP = "default-src 'self'; script-src 'self'; script-src-attr 'none'; style-src 'self' 'unsafe-inline' blob: data:; img-src 'self' blob: data:; media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' blob: data: https://generativelanguage.googleapis.com https://openrouter.ai https://api.groq.com https://api.mistral.ai http://127.0.0.1:11434 http://localhost:11434; frame-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const FRAME_CSP = "default-src 'none'; script-src 'self' blob:; script-src-attr 'none'; style-src 'self' 'unsafe-inline' blob: data:; img-src blob: data:; media-src blob: data:; font-src blob: data:; connect-src blob:; worker-src blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
// Same rule as the browser client (shared/ai-providers.js MODEL_ID_PATTERN).
const MODEL_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,180}$/;
function createServer({ fetchImpl = globalThis.fetch } = {}) {
  return http.createServer(async (req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',CSP);res.setHeader('Cache-Control','no-store');
    const finish=(status,text)=>{res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8'});res.end(text);};
    if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return finish(403,'Local requests only');
    const host=req.headers.host||'';
    if(!/^(?:127\.0\.0\.1|localhost):\d+$/.test(host))return finish(403,'Invalid host');
    let pathname;
    try {pathname=decodeURIComponent(new URL(req.url,'http://'+host).pathname);} catch {return finish(400,'Malformed URL');}
    if(pathname.includes('\\')||pathname.includes('\0')||pathname.split('/').includes('..'))return finish(403,'Forbidden');
    if(pathname.startsWith('/api/')){
      if(req.method!=='POST'||req.headers.origin!=='http://'+host||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return finish(403,'Same-origin JSON requests only');
      const match=pathname.match(/^\/api\/ai-proxy\/(gemini|openrouter|groq|mistral|ollama)\/(complete|models|key)$/);
      if(!match)return finish(403,'Unknown proxy route');
      const [,provider,action]=match;
      if(action==='key'&&provider!=='openrouter')return finish(403,'Unknown proxy route');
      const chunks=[];let size=0;
      try {
        for await(const chunk of req){size+=chunk.length;if(size>262144)return finish(413,'Request too large');chunks.push(chunk);}
        let payload;try{payload=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return finish(400,'Malformed JSON');}
        if(!payload||typeof payload!=='object'||Array.isArray(payload))return finish(400,'Invalid payload');
        const base=providers[provider].baseUrl;const headers={};
        if(provider==='gemini'){if(typeof payload.headers?.['x-goog-api-key']!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(payload.headers['x-goog-api-key']))return finish(400,'Invalid key');headers['x-goog-api-key']=payload.headers['x-goog-api-key'];}
        else if(provider!=='ollama'&&payload.headers?.Authorization){if(!/^Bearer [^\r\n]+$/.test(payload.headers.Authorization))return finish(400,'Invalid key');headers.Authorization=payload.headers.Authorization;}
        if(provider==='openrouter')headers['X-Title']='Edu EPUB tools';
        let target;
        if(action==='key')target=base+'/key';
        else if(action==='models'){
          target=provider==='ollama'?base.replace(/\/v1$/,'')+'/api/tags':base+'/models';
          if(provider==='gemini'){
            const token=payload.pageToken===undefined?'':payload.pageToken;
            if(typeof token!=='string'||!/^[A-Za-z0-9_\-=.]{0,512}$/.test(token))return finish(400,'Invalid page token');
            target+='?pageSize=1000'+(token?'&pageToken='+encodeURIComponent(token):'');
          }
        }
        else {
          if(!payload.body||typeof payload.body!=='object')return finish(400,'Missing payload');
          if(provider==='gemini'){
            if(!MODEL_ID_PATTERN.test(payload.model||'')||payload.model.includes('..'))return finish(400,'Invalid model');
            target=base+'/models/'+encodeURIComponent(payload.model)+':generateContent';
          }else target=base+'/chat/completions';
          if(provider==='ollama'&&/cloud|https?:/i.test(payload.body.model||''))return finish(400,'Local models only');
          headers['Content-Type']='application/json';
        }
        // Destination comes only from the bundled allow-list. No request or key logging.
        const upstream=await fetchImpl(target,{method:action==='complete'?'POST':'GET',headers,body:action==='complete'?JSON.stringify(payload.body):undefined,redirect:'error',signal:AbortSignal.timeout(60000)});
        const retry=upstream.headers.get('Retry-After');if(retry)res.setHeader('Retry-After',retry);
        res.writeHead(upstream.status,{'Content-Type':'application/json'});
        res.end(upstream.ok?await upstream.text():JSON.stringify({error:'Provider rejected request'}));
      }catch{if(!res.headersSent)finish(502,'Provider connection failed');else res.end();}
      return;
    }
    if(!['GET','HEAD'].includes(req.method))return finish(405,'Method not allowed');
    if(pathname.split('/').some(part=>part.startsWith('.'))||/\.(?:cjs|cmd)$/.test(pathname)||pathname==='/server.js')return finish(403,'Forbidden');
    let file=path.resolve(root,'.'+pathname);
    if(file!==root&&!file.startsWith(root+path.sep))return finish(403,'Forbidden');
    try {
      if((await fs.promises.stat(file)).isDirectory())file=path.join(file,'index.html');
      let data=await fs.promises.readFile(file);
      if(path.basename(file)==='sandbox-frame.html'){
        res.setHeader('Content-Security-Policy',FRAME_CSP+"; sandbox allow-scripts; frame-ancestors 'self'");
      }
      res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:data);
    }catch{finish(404,'Not found');}
  });
}
module.exports={createServer,CSP,FRAME_CSP,MODEL_ID_PATTERN};
// Tries the requested port and, if it is busy, the next nine ports.
function listenWithFallback(server,firstPort,{attempts=10,host='127.0.0.1',onListening=()=>{}}={}){
  if(!Number.isInteger(firstPort) || firstPort<1 || firstPort>65535 || !Number.isInteger(attempts) || attempts<1){
    console.error('Invalid PORT. Choose a whole number from 1 to 65535 (for example: set PORT=5000).');
    process.exitCode=1;
    return server;
  }
  let port=firstPort;
  const tryListen=()=>server.listen(port,host);
  server.on('error',error=>{
    if(error&&['EADDRINUSE','EACCES'].includes(error.code)&&port<Math.min(65535,firstPort+attempts-1)){port+=1;setTimeout(tryListen,10);return;}
    console.error(`Could not start the local server (ports ${firstPort}-${port} are busy or blocked). Close the other program or run: set PORT=5000 && start-windows.cmd`);
    process.exitCode=1;
  });
  server.on('listening',()=>onListening(server.address().port));
  tryListen();
  return server;
}
module.exports.listenWithFallback=listenWithFallback;
if(require.main===module){listenWithFallback(createServer(),Number(process.env.PORT||4184),{onListening:port=>console.log(`Edu EPUB Creator: http://127.0.0.1:${port}/`)});}
