import {storage,withAccount,workflows,reject,CloudError} from '../lib/library.js';
import {cookies,passkey,options,flowTTL,sessionTTL} from '../lib/cloud-auth.js';
import {providers,beginSocial,finishSocial} from '../lib/social.js';

const production='https://agentforge-black.vercel.app';
const methods=new Set(['list','open','create','update','remove']);
const publicUser=({owner,method})=>owner?{key:owner.slice(0,24),method}:null;

export function handler({env=process.env,store=storage,verify,social=finishSocial}={}){
  return async function cloud(req,res){
    const reply=(status,data)=>{
      res.statusCode=status;
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.end(JSON.stringify(data));
    };
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
    try{
      const origin=env.AGENTFORGE_ORIGIN||production;
      const host=new URL(origin);
      if(host.protocol!=='https:'||host.origin!==origin||req.headers.host!==host.host)
        reject(403,'Open the production workspace to use Cloud.');
      const url=new URL(req.url,origin);
      if(url.origin!==origin)reject(400,'Invalid request.');
      const password=env.AGENTFORGE_SESSION_SECRET;
      if(!(password?.length>=32&&(env.BLOB_READ_WRITE_TOKEN||env.BLOB_STORE_ID)))reject(503,'Cloud is not configured.');
      const jar=cookies(req,res,password,origin);
      const session=await jar.read('session');
      const signIn=async(owner,method)=>{
        const account={owner,method};
        await jar.set('session',account,sessionTTL);
        return publicUser(account);
      };
      if(req.method==='GET'){
        if(url.searchParams.has('callback')){
          const flow=await jar.read('flow');
          jar.clear('flow');
          let location='/#cloud';
          try{
            const owner=await social(url,flow,env);
            await withAccount(store,owner,'oauth',()=>{});
            await signIn(owner,flow.name);
          }catch{location='/#cloud-error'}
          res.statusCode=303;res.setHeader('Location',location);return res.end();
        }
        return reply(200,{user:publicUser(session),providers:providers(env)});
      }
      if(req.method!=='POST')reject(405,'Method not allowed.');
      if(req.headers.origin!==origin||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))
        reject(403,'Open the original AgentForge workspace.');
      if(Number(req.headers['content-length'])>130000)reject(413,'Request too large.');
      let data;
      try{data=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{reject(400,'Invalid JSON.')}
      if(!data||typeof data!=='object'||Buffer.byteLength(JSON.stringify(data))>130000)reject(400,'Invalid request.');
      const {op}=data;
      if(op==='logout'){
        jar.clear('session');jar.clear('flow');
        return reply(200,{user:null});
      }
      if(op==='oauth'){
        const {flow,url}=await beginSocial(data.provider,origin,env);
        await jar.set('flow',flow,flowTTL);
        return reply(200,{url});
      }
      if(op==='options'){
        const value=await options(data.type,host.hostname);
        await jar.set('flow',{type:data.type,challenge:value.challenge},flowTTL);
        return reply(200,{options:value});
      }
      if(op==='verify'){
        const flow=await jar.read('flow');
        jar.clear('flow');
        const owner=await passkey(store,data.response,flow,origin,verify);
        return reply(200,{user:await signIn(owner,'passkey')});
      }
      if(!session.owner)reject(401,'Sign in to open your private library.');
      if(data.account!==publicUser(session).key)reject(409,'Your account changed in another tab. Reopen Cloud.');
      if(!methods.has(op))reject(400,'Unknown operation.');
      const mode=op==='list'||op==='open'?'read':'write';
      const result=await withAccount(store,session.owner,mode,db=>workflows(db,data));
      return reply(200,result);
    }catch(error){
      if(error instanceof CloudError)return reply(error.status,{error:error.message});
      console.error('Cloud request failed',error?.name);
      return reply(503,{error:'Cloud unavailable. Your local workflows are safe. Please try again.'});
    }
  };
}
export default handler();
