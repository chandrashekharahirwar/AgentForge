/** Browser-side tools. Real public search and HTTP fetches happen only when a user runs the graph. */
const MAX_RESPONSE=24000;
const decodeEntities=s=>String(s??'').replace(/<[^>]*>/g,'').replace(/&(?:amp|lt|gt|quot|apos|#39|#160|nbsp);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'",'&#160;':' ','&nbsp;':' '}[m]));
function signalWithTimeout(signal,ms=15000){return signal?AbortSignal.any([signal,AbortSignal.timeout(ms)]):AbortSignal.timeout(ms)}
export async function wikipediaSearch({query,limit=3,signal,fetchImpl=fetch}){
 const q=String(query||'').trim().slice(0,600);if(!q)throw Error('Search query is empty.');
 const url=new URL('https://en.wikipedia.org/w/api.php');
 Object.entries({action:'query',list:'search',srsearch:q,srlimit:String(Math.max(1,Math.min(5,limit))),srprop:'snippet',format:'json',formatversion:'2',origin:'*'}).forEach(([k,v])=>url.searchParams.set(k,v));
 const res=await fetchImpl(url,{signal:signalWithTimeout(signal),credentials:'omit',referrerPolicy:'no-referrer'});
 if(!res.ok)throw Error('Wikipedia search failed (HTTP '+res.status+').');
 const data=await res.json();
 if(!Array.isArray(data?.query?.search))throw Error('Invalid Wikipedia response.');
 return formatResults(data.query.search.map(x=>({title:x.title,url:'https://en.wikipedia.org/?curid='+encodeURIComponent(x.pageid),description:decodeEntities(x.snippet)})),q,'Wikipedia');
}
export const formatResults=(results,query,provider)=>'Search: '+query+' ('+provider+')\n\n'+(results.length?results.map((r,i)=>(i+1)+'. '+decodeEntities(r.title)+'\n'+String(r.url)+'\n'+decodeEntities(r.description).slice(0,700)).join('\n\n'):'No results found.');
function publicHttps(raw){const url=new URL(raw);const h=url.hostname.toLowerCase();if(url.protocol!=='https:'||url.username||url.password||url.port||h==='localhost'||h.endsWith('.local')||h.endsWith('.localhost')||h.endsWith('.internal')||!h.includes('.')||/^\d+(?:\.\d+){3}$/.test(h)||h.includes(':'))throw Error('Use a public HTTPS hostname without credentials or a custom port.');return url;}
async function limitedText(response){
 if(!response.body)return String(await response.text()).slice(0,MAX_RESPONSE);
 const reader=response.body.getReader(),decoder=new TextDecoder();let value='';
 try{while(value.length<MAX_RESPONSE){const {done,value:chunk}=await reader.read();if(done){value+=decoder.decode();break;}value+=decoder.decode(chunk,{stream:true});}}finally{await reader.cancel().catch(()=>{})}
 return value.length>MAX_RESPONSE?value.slice(0,MAX_RESPONSE)+'\n[Response truncated]':value;
}
export async function requestAPI({config,input,signal,fetchImpl=fetch}){
 const url=publicHttps(String(config.url||'').replaceAll('{{input}}',encodeURIComponent(String(input))));
 const method=String(config.method||'GET').toUpperCase();if(!['GET','POST'].includes(method))throw Error('HTTP API supports GET and POST only.');
 const options={method,signal:signalWithTimeout(signal),mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{Accept:'application/json, text/plain, */*'}};
 if(method==='POST'){const body=String(config.body||'{{input}}').replaceAll('{{input}}',String(input));if(body.length>24000)throw Error('Request body is too large.');options.body=body;options.headers['Content-Type']='text/plain;charset=UTF-8';try{JSON.parse(body);options.headers['Content-Type']='application/json'}catch{}}
 const response=await fetchImpl(url,options);if(!response.ok)throw Error('HTTP API returned '+response.status+'.');
 const text=await limitedText(response);
 const path=String(config.path||'').trim();if(!path)return text;
 let value;try{value=JSON.parse(text)}catch{throw Error('Response path requires a valid JSON response.')}
 for(const key of path.split('.')){if(!key||!value||!Object.hasOwn(value,key))throw Error('JSON path not found: '+path);value=value[key];}
 return typeof value==='string'?value:JSON.stringify(value,null,2);
}
