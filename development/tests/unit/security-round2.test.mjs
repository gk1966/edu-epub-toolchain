import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { JSDOM } from 'jsdom';
import { createServer, listenWithFallback } from '../../ebook-reader/server.js';
import { sanitizeHTML, sanitizePublicationHTML } from '../../shared/sanitize.js';
import { renderSandbox, acceptSandboxReady } from '../../shared/frame-client.js';
import { readableText, highlightText } from '../../ebook-reader/reader-dom.js';

for (const app of ['epub-creator','ebook-reader']) test(`${app}: strict parent CSP, independent opaque sandbox and local assets`, async () => {
  const {createServer} = await import(`../../${app}/server.js`);
  const server = createServer();
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const file of ['index.html','install.html']) {
      const response = await fetch(base+'/'+file);
      const policy = response.headers.get('content-security-policy');
      assert.match(policy, /(?:^|; )script-src 'self';/);
      assert.match(policy, /script-src-attr 'none'/);
      const dom = new JSDOM(await response.text());
      const doc = dom.window.document;
      const metaPolicy=doc.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
      // Local HTML also permits file resources in five directives. HTTP retains
      // the stricter response policy; connect-src never permits file requests.
      assert.equal(metaPolicy.replace(/ file:/g,''), policy.replace("; frame-ancestors 'none'",''));
      for(const directive of metaPolicy.split(';').filter(value=>value.includes('file:')))assert.match(directive.trim(),/^(?:script|style|img|font|frame)-src /);
      assert.doesNotMatch(metaPolicy.match(/connect-src[^;]+/)[0],/file:/);
      for (const node of doc.querySelectorAll('script')) assert.ok(node.src);
      for (const node of doc.querySelectorAll('*')) for (const attr of node.attributes) assert.ok(!/^on/i.test(attr.name));
      if(file==='index.html') {
        const frame=doc.querySelector('iframe');assert.equal(frame.getAttribute('sandbox'),'allow-scripts');
        assert.equal(frame.getAttribute('src'),'about:blank');assert.equal(frame.hasAttribute('srcdoc'),false);
      }
      dom.window.close();
    }
    const response=await fetch(base+'/sandbox-frame.html');
    const policy=response.headers.get('content-security-policy');
    assert.match(policy,/sandbox allow-scripts/);assert.match(policy,/default-src 'none'/);assert.match(policy,/frame-src 'none'/);
    assert.doesNotMatch(policy,/allow-same-origin|connect-src[^;]*https?:/);
    assert.equal(policy.match(/(?:^|; )script-src ([^;]+)/)[1],"'self' blob:");
    assert.match(policy,/script-src-attr 'none'/);
    assert.match(policy,/connect-src blob:;/);
    const html=await response.text();assert.match(html,/src="shared\/frame.js"/);
    assert.doesNotMatch(html,/nonce=|__FRAME_NONCE__/);
    for(const asset of ['shared/frame.js','shared/frame-client.js','shared/vendor/purify.es.mjs']) assert.equal((await fetch(base+'/'+asset)).status,200);
    assert.doesNotMatch(await fs.readFile(app+'/app.js','utf8'),/\.srcdoc\s*=/);
  } finally {await new Promise(resolve=>server.close(resolve));}
});

test('Reader falls back from an occupied port and reports eBook Reader with the actual port',{timeout:15000},async()=>{
  const blocker=createServer();await new Promise((resolve,reject)=>{blocker.once('error',reject);blocker.listen(0,'127.0.0.1',resolve);});
  const base=blocker.address().port;
  const server=createServer();
  try {
    const port=await new Promise(resolve=>listenWithFallback(server,base,{onListening:resolve}));
    assert.ok(port>base&&port<=Math.min(65535,base+9));
    await new Promise(resolve=>server.close(resolve));
    const child=spawn(process.execPath,['ebook-reader/server.js'],{env:{...process.env,PORT:String(base)},windowsHide:true,stdio:['ignore','pipe','pipe']});
    try {
      const output=await new Promise((resolve,reject)=>{
        let output='';const timer=setTimeout(()=>reject(new Error('Launcher timed out: '+output)),10000);
        child.stdout.on('data',chunk=>{output+=chunk;if(/eBook Reader: http:\/\/127\.0\.0\.1:\d+\//.test(output)){clearTimeout(timer);resolve(output);}});
        child.once('error',error=>{clearTimeout(timer);reject(error);});
      });
      assert.doesNotMatch(output,/Creator/);
      const actual=Number(output.match(/eBook Reader: http:\/\/127\.0\.0\.1:(\d+)/)[1]);
      assert.ok(actual>base&&actual<=Math.min(65535,base+9));
      const response=await fetch(`http://127.0.0.1:${actual}/`,{signal:AbortSignal.timeout(5000)});assert.equal(response.status,200);await response.arrayBuffer();
    } finally {if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}}
  } finally {if(server.listening)await new Promise(resolve=>server.close(resolve));await new Promise(resolve=>blocker.close(resolve));}
});

test('vendored DOMPurify version and license match the installed dependency',async()=>{
  const provenance=JSON.parse(await fs.readFile('shared/vendor/DOMPurify-PROVENANCE.json','utf8'));
  const pkg=JSON.parse(await fs.readFile('node_modules/dompurify/package.json','utf8'));
  assert.equal(provenance.version,pkg.version);
  assert.deepEqual(await fs.readFile('shared/vendor/purify.es.mjs'),await fs.readFile('node_modules/dompurify/dist/purify.es.mjs'));
  assert.equal(provenance.sha256,createHash('sha256').update(await fs.readFile('shared/vendor/purify.es.mjs')).digest('hex'));
  assert.match(await fs.readFile('shared/vendor/DOMPurify-LICENSE.txt','utf8'),/Apache License/);
  assert.match(await fs.readFile('shared/vendor/DOMPurify-LICENSE.txt','utf8'),/Mozilla Public License/);
  const greek=JSON.parse(await fs.readFile('shared/i18n/el.json','utf8'));
  assert.match(greek.sandboxNavigationBlocked,/[\u0370-\u03ff]/,'Navigation warning includes actual Greek characters');
  const bridge=await fs.readFile('shared/frame.js','utf8');
  assert.ok(bridge.includes('const readableText = '+readableText.toString()));
  assert.ok(bridge.includes('const highlightText = '+highlightText.toString()));
  const creatorRuntime=await fs.readFile('epub-creator/server-runtime.cjs','utf8');
  const readerRuntime=await fs.readFile('ebook-reader/server-runtime.cjs','utf8');
  assert.equal(readerRuntime.replace('process.env.PORT||4173','process.env.PORT||4184').replace('eBook Reader:','Edu EPUB Creator:'),creatorRuntime);
});

test('DOMPurify blocks XSS, mXSS and namespace tricks after repeated parsing while retaining safe MathML',()=>{
  const dom=new JSDOM('');const doc=dom.window.document;
  const fixtures=[
    '<img src=x onerror="alert(1)">',
    '<svg><style><img src=x onerror=alert(1)></style></svg>',
    '<math><mtext><table><mglyph><style><!--</style><img title="--><img src=x onerror=alert(1)>">',
    '<a href="java&#x09;script:alert(1)">link</a>',
    '<noscript><p title="</noscript><img src=x onerror=alert(1)>">',
    '<svg></p><style><a id="</style><img src=x onerror=alert(1)>">',
    '<form><input name="innerHTML"><iframe srcdoc="<script>alert(1)</script>"></iframe></form>',
    '<img src="data:text/html;base64,AAAA"><a href="data:image/svg+xml;base64,AAAA">bad</a>'
  ];
  try {for(const fixture of fixtures){
    let clean=sanitizeHTML(fixture,doc);
    for(let i=0;i<3;i++) {
      const template=doc.createElement('template');template.innerHTML=clean;
      assert.equal(template.content.querySelector('script,iframe,object,embed,svg,noscript,style,form'),null,fixture);
      for(const node of template.content.querySelectorAll('*')) for(const attr of node.attributes){assert.ok(!/^on/i.test(attr.name));if(['src','href'].includes(attr.name))assert.doesNotMatch(attr.value,/^(?:javascript:|data:text|data:image\/svg)/i);}
      clean=template.innerHTML;
    }
  }
  const semantic=sanitizeHTML('<section epub:type="chapter" lang="el"><img alt="Diagram" aria-describedby="long" src="data:image/png;base64,AAAA"><a href="https://example.com" target="_blank">link</a></section>',doc);
  assert.match(semantic,/epub:type="chapter"/);assert.match(semantic,/rel="noopener noreferrer"/);assert.match(semantic,/data:image\/png/);
  let formula='<math display="block"><msup><mi>x</mi><mn>2</mn></msup><mo>+</mo><mi>y</mi></math>';
  for(let i=0;i<3;i++)formula=sanitizeHTML(formula,doc);
  assert.match(formula,/<math display="block"><msup><mi>x<\/mi><mn>2<\/mn><\/msup>/);
  }finally{dom.window.close();}
});

test('publication-only profile keeps local script order and controls, blocks remote script and active embeddings',()=>{
  const dom=new JSDOM('');
  try {
    const html=sanitizePublicationHTML('<html lang="el"><head><style>body{color:black}</style><script src="data:text/javascript;base64,AAAA"></script></head><body><canvas id="viewer"></canvas><button onclick="this.textContent=\'changed\'">Run</button><script>window.book=true</script><script src="https://evil.example/x.js"></script><iframe src="https://evil.example"></iframe><math><mi>x</mi></math></body></html>',dom.window.document);
    assert.match(html,/canvas/);assert.match(html,/window.book=true/);assert.match(html,/addEventListener\("click"/);
    assert.doesNotMatch(html,/onclick=|evil\.example|<iframe/);
    assert.match(html,/<math><mi>x<\/mi><\/math>/);
    assert.ok(html.indexOf('data:text/javascript')<html.indexOf('window.book=true'));
  } finally{dom.window.close();}
});

test('sandbox channel rejects forged source, origin and obsolete render IDs and sends only publication data',()=>{
  const dom=new JSDOM('<iframe></iframe>',{url:'http://127.0.0.1:4173/'});
  try {
    const frame=dom.window.document.querySelector('iframe');renderSandbox(frame,'<p>First</p>');
    const old=frame.__renderId;renderSandbox(frame,'<p>Second</p>',{fragment:'</script><img onerror=bad()>'});
    const sent=[];frame.contentWindow.postMessage=(...args)=>sent.push(args);
    const data={source:'edu-sandbox',type:'frame-ready',renderId:frame.__renderId,nonce:frame.__handshakeNonce};
    assert.equal(acceptSandboxReady({origin:'https://evil.example',source:frame.contentWindow,data},frame),false);
    assert.equal(acceptSandboxReady({origin:'null',source:dom.window,data},frame),false);
    acceptSandboxReady({origin:'null',source:frame.contentWindow,data:{...data,nonce:'guessed'}},frame);assert.equal(sent.length,0);
    acceptSandboxReady({origin:'null',source:frame.contentWindow,data:{...data,renderId:old}},frame);assert.equal(sent.length,0);
    assert.equal(acceptSandboxReady({origin:'null',source:frame.contentWindow,data},frame),true);assert.equal(sent.length,1);
    acceptSandboxReady({origin:'null',source:frame.contentWindow,data},frame);assert.equal(sent.length,1,'Handshake is consumed exactly once');
    assert.equal(sent[0][0].html,'<p>Second</p>');assert.equal(sent[0][1],'*');assert.doesNotMatch(JSON.stringify(sent),/apiKey|Authorization|localStorage/);
    assert.equal(frame.getAttribute('sandbox'),'allow-scripts');assert.equal(frame.hasAttribute('srcdoc'),false);
  }finally{dom.window.close();}
});

test('publication retains embedded video, audio, captions, SVG images and reserved IDs without allowing HTML data URLs',()=>{
  const dom=new JSDOM('');
  try{
    const html=sanitizePublicationHTML(`<video poster="data:image/png;base64,AAAA"><source src="data:video/mp4;base64,AAAA"><track kind="captions" src="data:text/vtt;base64,AAAA"></video>
      <audio src="data:audio/ogg;base64,AAAA"></audio><svg><image href="data:image/png;base64,AAAA"/></svg>
      <p id="title">Title</p><p id="images">Images</p><a href="#title">Jump</a><img src="data:text/html;base64,AAAA">`,dom.window.document);
    const doc=new dom.window.DOMParser().parseFromString(html,'text/html');
    assert.equal(doc.querySelector('source').getAttribute('src'),'data:video/mp4;base64,AAAA');
    assert.equal(doc.querySelector('track').getAttribute('src'),'data:text/vtt;base64,AAAA');
    assert.equal(doc.querySelector('audio').getAttribute('src'),'data:audio/ogg;base64,AAAA');
    assert.equal(doc.querySelector('video').getAttribute('poster'),'data:image/png;base64,AAAA');
    assert.equal(doc.querySelector('image').getAttribute('href'),'data:image/png;base64,AAAA');
    assert.ok(doc.getElementById('title'));assert.ok(doc.getElementById('images'));
    assert.equal(doc.querySelector('a').getAttribute('data-epub-href'),'#title');
    assert.equal(doc.querySelector('img').hasAttribute('src'),false);
    assert.doesNotMatch(sanitizeHTML('<video src="data:video/mp4;base64,AAAA"></video>',dom.window.document),/data:video/,'Embedded media is permitted only in the opaque publication profile');
  }finally{dom.window.close();}
});

test('HTML image-map and SVG links are mediated in publication previews',()=>{
  const dom=new JSDOM('');
  try{
    const html=sanitizePublicationHTML('<map><area href="https://tracker.example/area" alt="Area"></map><svg xmlns:xlink="http://www.w3.org/1999/xlink"><a xlink:href="https://tracker.example/svg"><text>SVG</text></a></svg>',dom.window.document);
    const doc=new dom.window.DOMParser().parseFromString(html,'text/html');
    for(const node of doc.querySelectorAll('area,a')){
      assert.equal(node.getAttribute('href'),'#');assert.match(node.getAttribute('data-epub-href'),/^https:\/\/tracker.example\//);
      assert.equal(node.hasAttributeNS('http://www.w3.org/1999/xlink','href'),false);
    }
    assert.equal(doc.querySelectorAll('[data-epub-href]').length,2);
  }finally{dom.window.close();}
});

test('legacy x-javascript survives and a malformed handler cannot invalidate other handler scripts',()=>{
  const dom=new JSDOM('');
  try{
    const html=sanitizePublicationHTML('<script src="data:application/x-javascript;base64,AAAA"></script><button onclick="return x;}{">Bad</button><button onclick="this.textContent=\'OK\'">Good</button>',dom.window.document);
    const doc=new dom.window.DOMParser().parseFromString(html,'text/html');
    assert.match(doc.querySelector('script[src]').src,/application\/x-javascript/);
    const handlers=[...doc.querySelectorAll('script:not([src])')];assert.equal(handlers.length,2);
    assert.throws(()=>new vm.Script(handlers[0].textContent),SyntaxError);
    assert.doesNotThrow(()=>new vm.Script(handlers[1].textContent));
  }finally{dom.window.close();}
});

test('unexpected frame navigation invalidates the payload, rejects replay and announces the stopped view',()=>{
  const dom=new JSDOM('<iframe></iframe>',{url:'http://127.0.0.1:4173/'});
  try{
    const frame=dom.window.document.querySelector('iframe');renderSandbox(frame,'<p>Private book</p>');
    const old=frame.__renderId;
    frame.dispatchEvent(new dom.window.Event('load')); // Shell.
    frame.dispatchEvent(new dom.window.Event('load')); // Controlled document.write.
    assert.equal(frame.__sandboxBlocked,false);
    frame.dispatchEvent(new dom.window.Event('load')); // A replacement page.
    assert.equal(frame.__sandboxBlocked,true);assert.ok(frame.__renderId>old);assert.equal(frame.__payload,null);
    assert.match(frame.src,/sandbox-frame.html\?blocked=/);assert.ok(dom.window.document.querySelector('[role=alert]'));
    let sent=0;frame.contentWindow.postMessage=()=>sent++;
    for(const renderId of [old,frame.__renderId])acceptSandboxReady({origin:'null',source:frame.contentWindow,data:{source:'edu-sandbox',type:'frame-ready',renderId}},frame);
    assert.equal(sent,0);
    renderSandbox(frame,'<p>New chapter</p>');assert.equal(frame.__sandboxBlocked,false);assert.equal(dom.window.document.querySelector('[role=alert]'),null);
  }finally{dom.window.close();}
});

test('publication replies use a per-document port that cannot be replayed after replacement',()=>{
  const dom=new JSDOM('<iframe></iframe>',{url:'http://127.0.0.1:4173/'});
  try{
    dom.window.MessageChannel=class {constructor(){this.port1={close(){this.closed=true;}};this.port2={close(){this.closed=true;}};}};
    const frame=dom.window.document.querySelector('iframe'),received=[];
    renderSandbox(frame,'<p>First</p>',{onMessage:event=>received.push(event)});
    const port=frame.__messagePort;let transfer;
    frame.contentWindow.postMessage=(data,origin,ports)=>transfer=ports;
    acceptSandboxReady({origin:'null',source:frame.contentWindow,data:{source:'edu-sandbox',type:'frame-ready',renderId:frame.__renderId,nonce:frame.__handshakeNonce}},frame);
    assert.equal(transfer.length,1);assert.equal(typeof frame.__payload.onMessage,'undefined');
    port.onmessage({data:{type:'ready'}});assert.equal(received[0].port,port);
    renderSandbox(frame,'<p>Second</p>',{onMessage:event=>received.push(event)});
    assert.equal(port.closed,true);port.onmessage({data:{type:'navigate',href:'forged'}});assert.equal(received.length,1);
  }finally{dom.window.close();}
});

test('invalid PORT produces a friendly error without a synchronous stack trace in both launchers',async()=>{
  for(const app of ['ebook-reader','epub-creator'])for(const launcher of ['server.js','server-runtime.cjs'])for(const port of ['abc','-1','65536','3.5']){
    const child=spawn(process.execPath,[`${app}/${launcher}`],{env:{...process.env,PORT:port},windowsHide:true,stdio:['ignore','pipe','pipe']});
    let output='';child.stdout.on('data',chunk=>output+=chunk);child.stderr.on('data',chunk=>output+=chunk);
    const [exit]=await once(child,'exit');assert.equal(exit,1);assert.match(output,/Invalid PORT/);assert.doesNotMatch(output,/ERR_SOCKET_BAD_PORT|\n\s+at /);
  }
});

test('sandbox selection messages debounce at 150ms and retain the existing payload limit',async()=>{
  const dom=new JSDOM('<script src="http://localhost/shared/frame.js"></script><p>Selection</p>',{runScripts:'outside-only',url:'http://localhost/'}),w=dom.window;
  try{
    Object.defineProperty(w.document,'currentScript',{value:w.document.querySelector('script')});
    const timers=new Map(),messages=[];let id=0;
    w.setTimeout=(fn,ms)=>{timers.set(++id,{fn,ms});return id;};w.clearTimeout=id=>timers.delete(id);
    w.__eduRendered=true;w.__eduRenderId=1;w.__eduSend=data=>messages.push(data);w.getSelection=()=> 'x'.repeat(30000);
    w.eval(await fs.readFile('shared/frame.js','utf8'));
    for(let i=0;i<20;i++)w.document.dispatchEvent(new w.Event('selectionchange'));
    assert.equal(timers.size,1);const timer=[...timers.values()][0];assert.equal(timer.ms,150);
    assert.equal(messages.filter(m=>m.type==='selection').length,0);timer.fn();
    assert.equal(messages.filter(m=>m.type==='selection').length,1);assert.equal(messages.at(-1).text.length,24000);
  }finally{w.close();}
});
