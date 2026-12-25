import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,randomBytes,sign} from 'node:crypto';
import {isoCBOR} from '@simplewebauthn/server/helpers';
import {handler} from '../api/cloud.js';
import {beginSocial,finishSocial} from '../lib/social.js';
import {identity,CloudError,withAccount,workflows} from '../lib/library.js';
import {template} from '../dist/engine.js';
import {cloudLink} from '../dist/cloud.js';
import {revise,activeItem,loadBook} from '../dist/workspace.js';

const host='agentforge.test',origin='https://'+host;
const env={AGENTFORGE_ORIGIN:origin,AGENTFORGE_SESSION_SECRET:randomBytes(48).toString('hex'),BLOB_READ_WRITE_TOKEN:'test'};
function memoryStore(){
  const rows=new Map();
  return {
    read:async path=>rows.get(path),
    async write(path,bytes,expected){
      const tag=rows.get(path)?.tag;
      if(expected!==tag)throw new CloudError(409,'stale snapshot');
      rows.set(path,{bytes,tag:(tag||0)+1});
    }
  };
}
function client(store,config=env){
  const serve=handler({store,env:config});
  const jar=new Map();
  return async (body,headers={},url='/api/cloud')=>{
    const req={body,method:body?'POST':'GET',url,headers:{host,origin,'content-type':'application/json',
      cookie:[...jar.entries()].map(([k,v])=>k+'='+v).join('; '),...headers}};
    const res={headers:{},setHeader(k,v){this.headers[k]=v},end(text){if(text)this.data=JSON.parse(text)}};
    await serve(req,res);
    for(const cookie of res.headers['Set-Cookie']||[]){
      assert.match(cookie,/Path=\/; Max-Age=\d+; Secure; HttpOnly; SameSite=Lax/);
      const [key,value]=cookie.split(';')[0].split('=');
      if(value)jar.set(key,value);else jar.delete(key);
    }
    return {status:res.statusCode,...res.data,headers:res.headers};
  };
}
const sha=bytes=>createHash('sha256').update(bytes).digest();
const encode=v=>Buffer.from(v).toString('base64url');
// Software fixture for a new credential used only by this in-process test server.
function testDevice(){
  const pair=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
  const {x,y}=pair.publicKey.export({format:'jwk'});
  const key=isoCBOR.encode(new Map([[1,2],[3,-7],[-1,1],[-2,Buffer.from(x,'base64url')],[-3,Buffer.from(y,'base64url')]]));
  const identifier=randomBytes(32),id=encode(identifier);
  let counter=0;
  return async (call,type)=>{
    const register=type==='register';
    const {options}=await call({op:'options',type});
    const data=Buffer.from(JSON.stringify({origin,challenge:options.challenge,type:register?'webauthn.create':'webauthn.get'}));
    const auth=Buffer.concat([sha(host),Buffer.from([register?69:5,0,0,0,counter++])]);
    const response={clientDataJSON:encode(data)};
    if(register){
      const authData=Buffer.concat([auth,Buffer.alloc(16),Buffer.from([0,32]),identifier,key]);
      response.attestationObject=encode(isoCBOR.encode(new Map([['fmt','none'],['attStmt',new Map()],['authData',authData]])));
    }else{
      response.authenticatorData=encode(auth);
      response.signature=encode(sign('sha256',Buffer.concat([auth,sha(data)]),pair.privateKey));
    }
    return call({op:'verify',response:{id,rawId:id,response,type:'public-key',clientExtensionResults:{}}});
  };
}

test('registered passkey opens the same private SQLite library in a new browser session',async()=>{
  const store=memoryStore(),device=testDevice(),first=client(store),next=client(store);
  const joined=await device(first,'register');
  assert.equal(joined.status,200);
  const account=joined.user.key;
  const local=template('team');
  const created=await first({op:'create',account,graph:local});
  assert.equal(created.version,1);
  assert.equal((await first({op:'logout'})).user,null);
  assert.equal((await first({op:'list',account})).status,401);
  const signed=await device(next,'login');
  assert.deepEqual(signed.user,joined.user);
  const list=await next({op:'list',account});
  assert.equal(list.items.length,1);
  assert.equal(list.items[0].nodes,local.nodes.length);
  assert.equal(list.items[0].name,local.name);
  assert.equal(list.items[0].data,undefined);
  const reopened=await next({op:'open',account,id:created.id});
  assert.equal(reopened.graph.nodes[0].config.prompt,local.nodes[0].config.prompt);
  assert.equal((await next()).user.key,account);
});

test('two accounts cannot list, open or replace one another’s workflows',async()=>{
  const store=memoryStore(),alice=client(store),bob=client(store);
  const a=(await testDevice()(alice,'register')).user.key;
  const b=(await testDevice()(bob,'register')).user.key;
  const {id}=await alice({op:'create',account:a,graph:template()});
  assert.deepEqual((await bob({op:'list',account:b})).items,[]);
  assert.equal((await bob({op:'open',id,account:a})).status,409);
  for(const op of ['open','update','remove']){
    assert.equal((await bob({op,id,version:1,account:b,graph:template()})).status,404);
  }
  assert.equal((await alice({op:'list',account:a})).items.length,1);
});

test('wrong origin, missing session and unsupported requests fail before storage',async()=>{
  const call=client(memoryStore());
  assert.equal((await call({op:'list'})).status,401);
  assert.equal((await call({op:'options',type:'register'},{origin:'https://other.test'})).status,403);
  assert.equal((await call({op:'options',type:'register'},{'content-type':'text/plain'})).status,403);
  assert.equal((await call(null,{host:'other.test'})).status,403);
  assert.equal((await call({op:'verify'})).status,401);
  assert.equal((await call({op:'options',type:'invalid'})).status,400);
  const result=await call();
  assert.equal(result.user,null);
  assert.deepEqual(result.providers,[]);
  assert.equal(result.headers['Cache-Control'],'private, no-store');
  assert.equal((await client(memoryStore(),{AGENTFORGE_ORIGIN:origin})()).status,503);
});

test('only the latest version may update or remove a private workflow',async()=>{
  const call=client(memoryStore()),account=(await testDevice()(call,'register')).user.key;
  const {id}=await call({op:'create',account,graph:template()});
  const edit={op:'update',id,version:1,account,graph:template('team')};
  assert.equal((await call(edit)).version,2);
  assert.equal((await call(edit)).status,409);
  assert.equal((await call({...edit,op:'remove'})).status,409);
  assert.equal((await call({op:'open',account,id})).graph.name,'Research team');
  assert.equal((await call({op:'remove',id,version:2,account})).removed,true);
  assert.equal((await call({op:'open',account,id})).status,404);
});

test('concurrent writes with the same storage revision preserve the first commit',async()=>{
  const store=memoryStore(),owner=identity('passkey','sample');
  await withAccount(store,owner,'register',()=>{});
  const save=async name=>withAccount(store,owner,'write',db=>workflows(db,{op:'create',graph:{...template(),name}}));
  const writes=await Promise.allSettled([save('A'),save('B')]);
  assert.equal(writes.filter(w=>w.status==='fulfilled').length,1);
  assert.equal(writes.find(w=>w.status==='rejected').reason.status,409);
});

test('storage excludes settings, credentials and history and enforces the size cap',async()=>{
  const call=client(memoryStore()),account=(await testDevice()(call,'register')).user.key;
  const graph={...template(),history:[1],endpoint:'example'};
  graph.nodes[0].config.unrelated='remove me';
  const {id}=await call({op:'create',graph,account});
  const opened=(await call({op:'open',id,account})).graph;
  assert.equal(opened.history,undefined);
  assert.equal(opened.endpoint,undefined);
  assert.equal(opened.nodes[0].config.unrelated,undefined);
  graph.nodes[0].config.prompt='password=example-value';
  assert.equal((await call({op:'create',graph,account})).status,400);
  graph.nodes[0].config.prompt='z'.repeat(100000);
  assert.equal((await call({op:'create',graph,account})).status,413);
  assert.equal((await call({op:'list',account})).items.length,1);
});

test('local edits retain a cloud link, independent duplicates and other accounts do not',()=>{
  const cloud={account:'test',id:'source',version:1};
  const original=loadBook(null,template());
  const linked=revise(original,{type:'link',cloud});
  const edited=revise(linked,{type:'edit',graph:template('team')});
  assert.deepEqual(activeItem(edited).cloud,cloud);
  assert.equal(activeItem(revise(edited,{type:'duplicate'})).cloud,undefined);
  const items=[{id:'source',version:2}];
  assert.equal(cloudLink(activeItem(edited),{key:'test'},items).conflict,true);
  assert.deepEqual(cloudLink(activeItem(edited),{key:'second'},items),{});
  assert.equal(activeItem(revise(edited,{type:'create',graph:template(),cloud})).cloud.id,'source');
});

const socialEnv={...env,AF_GITHUB_CLIENT_ID:'app',AF_GITHUB_CLIENT_SECRET:'client-secret',AF_GOOGLE_CLIENT_ID:'google',AF_GOOGLE_CLIENT_SECRET:'secret'};
test('OAuth buttons require both settings and authorization uses PKCE, state and provider-specific callbacks',async()=>{
  const call=client(memoryStore(),socialEnv);
  assert.deepEqual((await call()).providers,['github','google']);
  for(const name of ['google','github']){
    const login=await call({op:'oauth',provider:name});
    const query=new URL(login.url).searchParams;
    assert.equal(query.get('code_challenge_method'),'S256');
    assert.equal(query.get('redirect_uri'),origin+'/api/cloud?callback='+name);
    assert.ok(query.get('state'));
    assert.equal(query.has('nonce'),name==='google');
    assert.ok(!login.url.includes('secret'));
    const failed=await call(null,{},'/api/cloud?callback='+name+'&error=access_denied');
    assert.equal(failed.headers.Location,'/#cloud-error');
    assert.equal((await call()).user,null);
  }
});

test('GitHub sign-in uses the immutable account ID and never links by name or email',async()=>{
  const {flow}=await beginSocial('github',origin,socialEnv);
  const url=new URL(origin+'/api/cloud?callback=github&code=test&state='+flow.state);
  let count=0;
  const account=await finishSocial(url,flow,socialEnv,async(u,init)=>{
    count++;
    if(count===1){
      assert.equal(String(u),'https://github.com/login/oauth/access_token');
      assert.equal(new URLSearchParams(init.body).get('code_verifier'),flow.verifier);
      return Response.json({access_token:'test-access',token_type:'bearer',scope:''});
    }
    assert.equal(String(u),'https://api.github.com/user');
    return Response.json({id:124,login:'display-name'});
  });
  assert.equal(count,2);
  assert.equal(account,identity('github','124'));
  assert.notEqual(account,identity('google','124'));
});
