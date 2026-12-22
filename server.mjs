/**
 * Optional local development server with a server-side OpenAI-compatible proxy.
 * Starts on loopback; never place this unauthenticated server on the public internet.
 */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'dist');
const port=Number(process.env.PORT)||8787;
const host='127.0.0.1';
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};
const files=new Set(['index.html','style.css','app.js','engine.js']);
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))};
async function readBody(req){let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>64*1024)throw Error('Request too large');chunks.push(chunk)}return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost:'+port);
  if(url.pathname==='/api/chat'&&req.method==='POST'){
    // Reject other web origins to avoid cross-site use of the user's API key.
    if(req.headers.origin&&!['http://localhost:'+port,'http://127.0.0.1:'+port].includes(req.headers.origin))return json(res,403,{error:'Open the local AgentForge app to use the local model proxy.'});
    if(!process.env.OPENAI_API_KEY)return json(res,503,{error:'Set OPENAI_API_KEY before starting the local server.'});
    let data;try{data=await readBody(req)}catch{return json(res,400,{error:'Invalid JSON or request too large.'})}
    if(typeof data?.prompt!=='string'||typeof data?.model!=='string'||typeof data?.system!=='string'||!data.model.trim())return json(res,400,{error:'Expected model, system and prompt strings.'});
    try{
      const base=(process.env.OPENAI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'');
      const response=await fetch(base+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+process.env.OPENAI_API_KEY},body:JSON.stringify({model:data.model,messages:[{role:'system',content:data.system},{role:'user',content:data.prompt}],temperature:Number.isFinite(data.temperature)?Math.max(0,Math.min(2,data.temperature)):.7}),signal:AbortSignal.timeout(90000)});
      const result=await response.json();
      if(!response.ok)return json(res,502,{error:'Provider request failed (HTTP '+response.status+'). Check your model and API configuration.'});
      const text=result?.choices?.[0]?.message?.content;
      if(typeof text!=='string')return json(res,502,{error:'Provider did not return a text response.'});
      return json(res,200,{text});
    }catch(e){return json(res,502,{error:'Unable to connect to the configured model provider.'})}
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'Method not allowed.'});
  const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(!files.has(name))return json(res,404,{error:'Not found.'});
  try{const content=await fs.readFile(path.join(root,name));res.writeHead(200,{'Content-Type':types[path.extname(name)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:content)}catch{return json(res,404,{error:'Not found.'})}
}).listen(port,host,()=>console.log('AgentForge running at http://localhost:'+port+' (local only)'));
