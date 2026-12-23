/** Server-side model adapters. No credentials enter browser storage. */
export class ProviderError extends Error {
  constructor(status,message){super(message);this.status=status;}
}
const cleanBase=raw=>String(raw).replace(/\/+$/,'');
const modelIsCloud=name=>/(?:^|[-:])cloud(?:$|[-:])/i.test(name);
function ollamaBase(env){
  try{
    const url=new URL(env.OLLAMA_BASE_URL||'http://127.0.0.1:11434');
    if(!['http:','https:'].includes(url.protocol)||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error();
    return cleanBase(url.origin);
  }catch{throw new ProviderError(503,'OLLAMA_BASE_URL must point to a loopback Ollama server (for example http://127.0.0.1:11434).');}
}
async function fetchJson(url,options,fetchImpl,unavailable){
  let response;
  try{response=await fetchImpl(url,options)}catch{throw new ProviderError(502,unavailable);}
  let data;
  try{data=await response.json()}catch{throw new ProviderError(502,'Model provider returned an invalid response.');}
  return {response,data};
}
export async function listOllamaModels({env=process.env,fetchImpl=fetch}={}){
  const base=ollamaBase(env);
  const {response,data}=await fetchJson(base+'/api/tags',{signal:AbortSignal.timeout(5000)},fetchImpl,'Ollama is not running. Start Ollama, then try again.');
  if(!response.ok||!Array.isArray(data?.models))throw new ProviderError(502,'Unable to list Ollama models.');
  return data.models.map(m=>m?.name||m?.model).filter(n=>typeof n==='string'&&n.trim()&&!modelIsCloud(n));
}
export async function generateChat(data,{env=process.env,fetchImpl=fetch}={}){
  if(typeof data?.prompt!=='string'||typeof data?.model!=='string'||typeof data?.system!=='string'||!data.model.trim())throw new ProviderError(400,'Expected model, system and prompt strings.');
  const provider=data.provider??'openai';
  const temperature=Number.isFinite(data.temperature)?Math.max(0,Math.min(2,data.temperature)):.7;
  const messages=[{role:'system',content:data.system},{role:'user',content:data.prompt}];
  if(provider==='ollama'){
    if(modelIsCloud(data.model))throw new ProviderError(400,'Select a downloaded local model instead of an Ollama Cloud model.');
    const base=ollamaBase(env);
    const {response,data:result}=await fetchJson(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:data.model,messages,stream:false,options:{temperature}}),signal:AbortSignal.timeout(180000)},fetchImpl,'Unable to reach Ollama. Start Ollama and download a local model.');
    if(!response.ok)throw new ProviderError(502,response.status===404?'Ollama model not found. Run ollama pull for the selected model.':'Ollama request failed (HTTP '+response.status+').');
    if(typeof result?.message?.content!=='string')throw new ProviderError(502,'Ollama did not return a text response.');
    return result.message.content;
  }
  if(provider!=='openai')throw new ProviderError(400,'Unknown model provider.');
  if(!env.OPENAI_API_KEY)throw new ProviderError(503,'Set OPENAI_API_KEY before starting the local server.');
  const base=cleanBase(env.OPENAI_BASE_URL||'https://api.openai.com/v1');
  const {response,data:result}=await fetchJson(base+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+env.OPENAI_API_KEY},body:JSON.stringify({model:data.model,messages,temperature,stream:false}),signal:AbortSignal.timeout(90000)},fetchImpl,'Unable to connect to the configured model provider.');
  if(!response.ok)throw new ProviderError(502,'Provider request failed (HTTP '+response.status+'). Check your model and API configuration.');
  const text=result?.choices?.[0]?.message?.content;
  if(typeof text!=='string')throw new ProviderError(502,'Provider did not return a text response.');
  return text;
}

/** Decode streaming provider records without buffering the complete response. */
export async function* streamChat(data,{env=process.env,fetchImpl=fetch,signal}={}){
 if(typeof data?.prompt!=='string'||typeof data?.model!=='string'||typeof data?.system!=='string'||!data.model.trim())throw new ProviderError(400,'Expected model, system and prompt strings.');
 const provider=data.provider??'openai',temperature=Number.isFinite(data.temperature)?Math.max(0,Math.min(2,data.temperature)):.7;
 const messages=[{role:'system',content:data.system},{role:'user',content:data.prompt}];
 let url,headers={'Content-Type':'application/json'},body;
 if(provider==='ollama'){
  if(modelIsCloud(data.model))throw new ProviderError(400,'Select a downloaded local model.');
  url=ollamaBase(env)+'/api/chat';body={model:data.model,messages,stream:true,options:{temperature}};
 }else if(provider==='openai'){
  if(!env.OPENAI_API_KEY)throw new ProviderError(503,'Set OPENAI_API_KEY before starting the local server.');
  url=cleanBase(env.OPENAI_BASE_URL||'https://api.openai.com/v1')+'/chat/completions';
  headers.Authorization='Bearer '+env.OPENAI_API_KEY;body={model:data.model,messages,temperature,stream:true};
 }else throw new ProviderError(400,'Unknown model provider.');
 const timeout=AbortSignal.timeout(provider==='ollama'?180000:90000);
 let response;
 try{response=await fetchImpl(url,{method:'POST',headers,body:JSON.stringify(body),signal:signal?AbortSignal.any([signal,timeout]):timeout});}
 catch(e){if(signal?.aborted)throw e;throw new ProviderError(502,'Unable to reach the configured model provider.');}
 if(!response.ok||!response.body)throw new ProviderError(502,'Model provider failed (HTTP '+response.status+').');
 const reader=response.body.getReader(),decoder=new TextDecoder();let pending='',length=0,finished=false;
 function parse(line){
  line=line.trim();
  if(provider==='openai'){if(!line.startsWith('data:'))return {};line=line.slice(5).trim();if(line==='[DONE]')return {done:true};}
  if(!line)return {};
  let record;try{record=JSON.parse(line)}catch{throw new ProviderError(502,'Invalid model streaming response.')}
  if(record.error)throw new ProviderError(502,'Model provider reported a streaming error.');
  return {delta:provider==='ollama'?record.message?.content:record.choices?.[0]?.delta?.content,done:provider==='ollama'&&record.done===true};
 }
 try{while(!finished){
  const {done,value}=await reader.read();pending+=done?decoder.decode():decoder.decode(value,{stream:true});
  if(pending.length>2000000)throw new ProviderError(502,'Model streaming response too large.');
  const lines=pending.split('\n');pending=lines.pop()||'';if(done&&pending){lines.push(pending);pending='';}
  for(const line of lines){const result=parse(line);if(typeof result.delta==='string'&&result.delta){length+=result.delta.length;if(length>100000)throw new ProviderError(502,'Model response exceeded the streaming limit.');yield result.delta;}if(result.done){finished=true;break;}}
  if(done){if(!finished)throw new ProviderError(502,'Model stream ended unexpectedly.');break;}
 }}finally{await reader.cancel().catch(()=>{});}
}

export async function searchBrave(data,{env=process.env,fetchImpl=fetch,signal}={}){
 if(!env.BRAVE_SEARCH_API_KEY)throw new ProviderError(503,'Set BRAVE_SEARCH_API_KEY on the local server, or use the free Wikipedia search.');
 const query=String(data?.query||'').trim().slice(0,600);
 if(!query)throw new ProviderError(400,'Search query is empty.');
 const url=new URL('https://api.search.brave.com/res/v1/web/search');
 url.searchParams.set('q',query);url.searchParams.set('count',String(Math.max(1,Math.min(5,Number(data.limit)||3))));
 const timeout=AbortSignal.timeout(15000);
 const {response,data:result}=await fetchJson(url,{headers:{Accept:'application/json','X-Subscription-Token':env.BRAVE_SEARCH_API_KEY},signal:signal?AbortSignal.any([signal,timeout]):timeout},fetchImpl,'Unable to reach Brave Search.');
 if(!response.ok||!Array.isArray(result?.web?.results))throw new ProviderError(502,'Brave Search failed. Check your key and plan.');
 const {formatResults}=await import('./dist/tools.js');
 return formatResults(result.web.results.slice(0,5),query,'Brave Search');
}
