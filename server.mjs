/**
 * Local AgentForge server with optional Ollama and OpenAI-compatible adapters.
 * Starts on loopback; never expose this unauthenticated server publicly.
 */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {generateChat,streamChat,searchBrave,listOllamaModels,ProviderError} from './providers.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'dist');
const port=Number(process.env.PORT)||8787;
const host='127.0.0.1';
const allowedHosts=new Set(['localhost:'+port,'127.0.0.1:'+port]);
const allowedOrigins=new Set([...allowedHosts].map(h=>'http://'+h));
const types={'.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const files=new Set(['cloud.js','cloud.css','passkeys.js','passkeys-LICENSE.txt','index.html','preview.html','builder.js','pro.js','exporter.js','pro.css','recipes.js','layout.js','launch.js','launch.css','logo.svg','style.css','app.js','engine.js','tools.js','online.js','dashboard.js','dashboard.css','workspace.js','document-ui.js','documents.js','pdf.min.mjs','pdf.worker.min.mjs','pdfjs-LICENSE.txt']);
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))};
async function readBody(req){let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>64*1024)throw Error('Request too large');chunks.push(chunk)}return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
http.createServer(async(req,res)=>{
  // Protect both local model execution and cloud credentials from cross-origin requests.
  if(!allowedHosts.has(req.headers.host))return json(res,403,{error:'Use the local AgentForge address.'});
  const url=new URL(req.url,'http://localhost:'+port);
  if(url.pathname.startsWith('/api/')){
    if(req.headers.origin&&!allowedOrigins.has(req.headers.origin)||req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'Open the local AgentForge app to use the local model proxy.'});
    try{
      if(url.pathname==='/api/models'&&req.method==='GET')return json(res,200,{models:await listOllamaModels()});
      if(['/api/chat','/api/chat/stream','/api/search'].includes(url.pathname)&&req.method==='POST'){
        if(!req.headers['content-type']?.startsWith('application/json'))return json(res,415,{error:'Send application/json.'});
        let data;try{data=await readBody(req)}catch{return json(res,400,{error:'Invalid JSON or request too large.'})}
        if(url.pathname==='/api/search')return json(res,200,{text:await searchBrave(data)});
        if(url.pathname==='/api/chat/stream'){
          const controller=new AbortController();res.on('close',()=>controller.abort());
          res.writeHead(200,{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
          try{for await(const delta of streamChat(data,{signal:controller.signal})){if(res.destroyed)break;res.write(JSON.stringify({delta})+'\n')}if(!res.destroyed)res.end(JSON.stringify({done:true})+'\n')}
          catch(e){if(!res.destroyed)res.end(JSON.stringify({error:e instanceof ProviderError?e.message:'Model stream interrupted.'})+'\n')}
          return;
        }
        return json(res,200,{text:await generateChat(data)});
      }
      return json(res,404,{error:'API route not found.'});
    }catch(e){return json(res,e instanceof ProviderError?e.status:502,{error:e instanceof ProviderError?e.message:'Unexpected model provider error.'});}
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'Method not allowed.'});
  const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(!files.has(name))return json(res,404,{error:'Not found.'});
  try{const content=await fs.readFile(path.join(root,name));res.writeHead(200,{'Content-Type':types[path.extname(name)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:content)}catch{return json(res,404,{error:'Not found.'})}
}).listen(port,host,()=>console.log('AgentForge running at http://localhost:'+port+' (local only)'));
