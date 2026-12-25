import {generateAuthenticationOptions,generateRegistrationOptions,
  verifyAuthenticationResponse,verifyRegistrationResponse} from '@simplewebauthn/server';
import {randomBytes} from 'node:crypto';
import {sealData,unsealData} from 'iron-session';
import {CloudError,identity,reject,withAccount} from './library.js';

export const sessionTTL=7*86400,flowTTL=300;
export function cookies(req,res,password,origin){
  const values=new Map((req.headers.cookie||'').split(';').map(part=>part.trim().split(/=(.*)/s)));
  const updates=[];
  function send(key,value,ttl){
    updates.push('__Host-af-'+key+'='+value+'; Path=/; Max-Age='+ttl+'; Secure; HttpOnly; SameSite=Lax');
    res.setHeader('Set-Cookie',updates);
  }
  return {
    clear:key=>send(key,'',0),
    async set(key,data,ttl){
      const value=await sealData({key,origin,until:Date.now()+ttl*1000,data},{password,ttl});
      send(key,value,ttl);
    },
    async read(key){
      const value=values.get('__Host-af-'+key);
      if(!value||value.length>4096)return {};
      try{
        const record=await unsealData(value,{password,ttl:key==='session'?sessionTTL:flowTTL});
        if(record.key===key&&record.origin===origin&&record.until>Date.now())return record.data;
      }catch{}
      return {};
    }
  };
}

export async function options(type,rpID){
  if(type==='register'){
    const name='AgentForge '+randomBytes(4).toString('hex').toUpperCase();
    return generateRegistrationOptions({rpID,rpName:'AgentForge',userName:name,userDisplayName:name,
      attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}});
  }
  if(type==='login')return generateAuthenticationOptions({rpID,userVerification:'required'});
  reject(400,'Choose a sign-in method.');
}
export const verifier={register:verifyRegistrationResponse,login:verifyAuthenticationResponse};
export async function passkey(store,response,flow,origin,verify=verifier){
  if(!flow.challenge||!['register','login'].includes(flow.type))reject(401,'Request expired. Start again.');
  if(typeof response?.id!=='string'||!/^[a-zA-Z0-9_-]{1,1500}$/.test(response.id)||response.id!==response.rawId)
    reject(400,'Invalid passkey response.');
  const owner=identity('passkey',response.id);
  const args={response,expectedChallenge:flow.challenge,expectedOrigin:origin,expectedRPID:new URL(origin).hostname,
    requireUserVerification:true,requireUserPresence:true};
  const invalid=()=>reject(401,'Passkey verification failed. Try again.');
  if(flow.type==='register'){
    const registration=await verify.register(args).catch(invalid);
    if(!registration.verified||!registration.registrationInfo?.userVerified)invalid();
    const {id,publicKey,counter}=registration.registrationInfo.credential;
    if(id!==response.id)invalid();
    const record={id,publicKey:Buffer.from(publicKey).toString('base64url'),counter};
    await withAccount(store,owner,'register',db=>{
      db.prepare('UPDATE account SET passkey=? WHERE id=1').run(JSON.stringify(record));
    });
  }else{
    await withAccount(store,owner,'write',async db=>{
      const row=db.prepare('SELECT passkey,used FROM account WHERE id=1').get();
      const stored=JSON.parse(row.passkey),used=JSON.parse(row.used).filter(item=>item.until>Date.now());
      if(!stored||stored.id!==response.id||used.some(item=>item.id===flow.challenge))invalid();
      const credential={...stored,publicKey:new Uint8Array(Buffer.from(stored.publicKey,'base64url'))};
      const result=await verify.login({...args,credential}).catch(invalid);
      if(!result.verified||!result.authenticationInfo?.userVerified)invalid();
      if(used.length>=100)throw new CloudError(429,'Too many sign-ins. Wait a few minutes.');
      stored.counter=result.authenticationInfo.newCounter;
      used.push({id:flow.challenge,until:Date.now()+flowTTL*1000});
      db.prepare('UPDATE account SET passkey=?,used=? WHERE id=1').run(JSON.stringify(stored),JSON.stringify(used));
    });
  }
  return owner;
}
