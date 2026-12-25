import * as oauth from 'oauth4webapi';
import {reject,identity} from './library.js';

const servers={
  github:{
    issuer:'https://github.com',
    authorization_endpoint:'https://github.com/login/oauth/authorize',
    token_endpoint:'https://github.com/login/oauth/access_token'
  },
  google:{
    issuer:'https://accounts.google.com',
    authorization_endpoint:'https://accounts.google.com/o/oauth2/v2/auth',
    token_endpoint:'https://oauth2.googleapis.com/token',
    jwks_uri:'https://www.googleapis.com/oauth2/v3/certs'
  }
};
const config=(name,env)=>{
  if(!Object.hasOwn(servers,name))return null;
  const prefix='AF_'+name.toUpperCase();
  const client_id=env[prefix+'_CLIENT_ID'],secret=env[prefix+'_CLIENT_SECRET'];
  return client_id&&secret?{as:servers[name],client:{client_id},secret}:null;
};
export const providers=env=>Object.keys(servers).filter(name=>config(name,env));
const redirect=(origin,name)=>origin+'/api/cloud?callback='+name;

export async function beginSocial(name,origin,env){
  const provider=config(name,env);
  if(!provider)reject(400,'This sign-in provider is unavailable.');
  const {as,client}=provider;
  const flow={type:'oauth',name,state:oauth.generateRandomState(),verifier:oauth.generateRandomCodeVerifier()};
  const url=new URL(as.authorization_endpoint);
  url.search=new URLSearchParams({client_id:client.client_id,redirect_uri:redirect(origin,name),
    response_type:'code',state:flow.state,code_challenge:await oauth.calculatePKCECodeChallenge(flow.verifier),
    code_challenge_method:'S256'}).toString();
  if(name==='google'){
    flow.nonce=oauth.generateRandomNonce();
    url.searchParams.set('nonce',flow.nonce);
    url.searchParams.set('scope','openid');
  }else url.searchParams.set('scope','');
  return {flow,url:url.href};
}

export async function finishSocial(url,flow,env,request=fetch){
  const name=url.searchParams.get('callback');
  const provider=config(name,env);
  if(!provider||flow.type!=='oauth'||flow.name!==name||!flow.state||!flow.verifier)reject(401,'Start sign-in again.');
  const {as,client,secret}=provider;
  const params=oauth.validateAuthResponse(as,client,url,flow.state);
  const options={signal:AbortSignal.timeout(12000),[oauth.customFetch]:request};
  const result=await oauth.authorizationCodeGrantRequest(as,client,oauth.ClientSecretPost(secret),
    params,redirect(url.origin,name),flow.verifier,options);
  const tokens=await oauth.processAuthorizationCodeResponse(as,client,result,
    name==='google'?{expectedNonce:flow.nonce,requireIdToken:true}:{});
  if(name==='google'){
    await oauth.validateApplicationLevelSignature(as,result,options);
    const {sub}=oauth.getValidatedIdTokenClaims(tokens);
    if(!sub)reject(401,'Could not verify the Google account.');
    return identity(name,sub);
  }
  const res=await oauth.protectedResourceRequest(tokens.access_token,'GET',new URL('https://api.github.com/user'),
    new Headers({'User-Agent':'AgentForge','Accept':'application/vnd.github+json'}),null,options);
  if(!res.ok)reject(401,'Could not verify the GitHub account.');
  const {id}=await res.json();
  if(!Number.isSafeInteger(id)||id<1)reject(401,'Invalid GitHub account.');
  return identity(name,String(id));
}
