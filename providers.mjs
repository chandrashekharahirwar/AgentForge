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
