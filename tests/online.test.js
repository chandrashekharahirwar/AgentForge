import test from 'node:test';
import assert from 'node:assert/strict';
import {MODEL,runOnline,onlineAgent,authorizationUrl,finishAuthorization,disconnect,connected,demoTools} from '../dist/online.js';
import {template,execute} from '../dist/engine.js';
const input = {system:'Be concise.',prompt:'Multiply 137 by 29.',tools:'math + clock'};
const frames = records => new Response(records.map(r=>'data: '+JSON.stringify({choices:[{delta:r}]})+'\n\n').join('')+'data: [DONE]\n\n');
const call = (name,args,index=0) => ({index,id:'tool-'+index,type:'function',function:{name,arguments:JSON.stringify(args)}});
const math = call('calculate',{left:137,operator:'*',right:29});
const result = () => frames([{content:'3,'},{content:'973'}]);
async function simulate(rounds,options={},body=input) {
  const events=[],posts=[];
  const fetchImpl = async(url,request)=>{
    assert.equal(url,'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(request.headers.Authorization,'Bearer mock-identity');
    posts.push(JSON.parse(request.body));
    return rounds.shift();
  };
  await runOnline(body,{fetchImpl,token:'mock-identity',emit:e=>events.push(e),...options});
  return {events,posts};
}
test('online uses a pinned model and discards reasoning and arbitrary request options',async()=>{
  const {events,posts}=await simulate([frames([{reasoning:'private'},{content:'Answer'}])],{},{
    ...input,model:'other/model',token:'from-browser',tools:'off',temperature:99,endpoint:'https://example.org'
  });
  assert.equal(posts[0].model,MODEL);
  assert.equal(posts[0].temperature,1);
  assert.equal(posts[0].tools,undefined);
  assert.deepEqual(events,[{delta:'Answer'},{done:true,model:MODEL,toolCount:0}]);
});
test('all rounds require zero prices, fixed model and no provider fallback list',async()=>{
  const {posts}=await simulate([frames([{tool_calls:[math]}]),result()]);
  for(const body of posts){
    assert.equal(body.model,'openrouter/free');
    assert.deepEqual(body.provider.max_price,{prompt:0,completion:0,request:0});
    assert.equal(body.models,undefined);
  }
});
test('fragmented tool call is applied to the next model turn',async()=>{
  const request=frames([{tool_calls:[{index:0,id:'t',function:{name:'calculate',arguments:'{"left":137,'}}]},
    {tool_calls:[{index:0,function:{arguments:'"operator":"*","right":29}'}}]}]);
  const {posts,events}=await simulate([request,result()]);
  assert.equal(posts.length,2);
  assert.deepEqual(posts[1].messages.at(-1),{role:'tool',tool_call_id:'t',content:'137 * 29 = 3973'});
  assert.equal(events[1].tool.result,'137 * 29 = 3973');
  assert.equal(events.at(-1).toolCount,1);
  assert.doesNotMatch(JSON.stringify(events),/mock-identity/);
});
test('clock and calculator are independent tool calls in one round',async()=>{
  const {events}=await simulate([frames([{tool_calls:[math,call('current_time',{timezone:'Asia/Kolkata'},1)]}]),result()],{now:()=>new Date('2026-01-01T00:00:00Z')});
  assert.match(events[3].tool.result,/05:30:00/);
  assert.equal(events.at(-1).toolCount,2);
});
test('Wikipedia only runs when selected, using a short query and three results',async()=>{
  const wiki=()=>frames([{tool_calls:[call('wikipedia',{query:'solar cell'})]}]);
  let invoked=0;
  const search=async q=>{invoked++;assert.equal(q.query,'solar cell');assert.equal(q.limit,3);return 'Solar cell data'};
  await assert.rejects(simulate([wiki()],{search}),/Unapproved/);assert.equal(invoked,0);
  const {posts}=await simulate([wiki(),result()],{search},{...input,tools:'math + clock + Wikipedia'});
  assert.equal(invoked,1);assert.equal(posts[1].messages.at(-1).content,'Solar cell data');
});
test('agent refuses arbitrary functions and malformed tool sets',async()=>{
  await assert.rejects(simulate([frames([{tool_calls:[call('post_request',{url:'https://example.org'})]}])]),/Unapproved/);
  await assert.rejects(simulate([],{}, {...input,tools:['wikipedia']}),/Unknown agent tool set/);
  await assert.rejects(simulate([],{}, {...input,prompt:'x'.repeat(24001)}),/24,000/);
});
test('calculator rejects invalid math and passes the failure to the model',async()=>{
  const {events}=await simulate([frames([{tool_calls:[call('calculate',{left:12,operator:'/',right:0})]}]),result()]);
  assert.equal(events[1].tool.status,'error');assert.match(events[1].tool.result,/finite/);
});
test('three calls remove further tool access and bound model requests',async()=>{
  const round=()=>frames([{tool_calls:[math]}]);
  const {posts,events}=await simulate([round(),round(),round(),result()]);
  assert.equal(posts[3].tools,undefined);assert.equal(events.at(-1).toolCount,3);
  await assert.rejects(simulate([round(),round(),round(),round()]),/three-tool limit/);
});
test('provider failure does not leak upstream details or simulate a reply',async()=>{
  await assert.rejects(simulate([new Response('secret details',{status:429})]),/wait a minute/);
  await assert.rejects(simulate([new Response('data: {"choices":[]}\n\n')]),/Incomplete/);
  await assert.rejects(simulate([frames([{content:'x'}])],{signal:AbortSignal.abort()}),{name:'AbortError'});
});
test('workflow history includes trace events without changing output',async()=>{
  const graph=template('autonomous');
  const r=await execute(graph,{mode:'live',agent:async args=>{
    assert.equal(args.tools,'math + clock');args.onTool({name:'calculate',step:1,status:'success',result:'3973'});return 'Answer';
  }});
  assert.equal(r.outputs[0].value,'Answer');
  assert.equal(r.events.find(e=>e.status==='tool').tool.result,'3973');
});
function newStorage() {
  const bag = new Map();
  return {bag,setItem:(k,v)=>bag.set(k,v),getItem:k=>bag.get(k),removeItem:k=>bag.delete(k)};
}
test('OAuth connection uses one-time state, a verifier, expiry and a clean callback URL',async()=>{
  const store=newStorage();
  const url=new URL(await authorizationUrl('https://studio.example/?keep=private#hash',store,'playground'));
  assert.equal(url.origin,'https://openrouter.ai');
  assert.equal(url.searchParams.get('callback_url'),'https://studio.example/');
  assert.equal(url.searchParams.get('code_challenge_method'),'S256');
  assert.equal(url.searchParams.get('expiration'),'1-hour');
  const params = new URLSearchParams({code:'mock',state:url.searchParams.get('state')});
  try{
    const view=await finishAuthorization(params,store,async(endpoint,request)=>{
      assert.equal(endpoint,'https://openrouter.ai/api/v1/auth/keys');
      const body=JSON.parse(request.body);
      assert.equal(body.code,'mock');
      assert.equal(body.code_verifier.length,43);
      assert.ok(!url.href.includes(body.code_verifier));
      assert.equal(request.redirect,'error');
      return Response.json({key:'mock-key'});
    });
    assert.equal(view,'playground');assert.equal(connected(),true);assert.equal(store.bag.size,0);
    await assert.rejects(finishAuthorization(params,store),/expired/);
    const chunks=[],tools=[];
    let round=0;
    const text=await onlineAgent({...input,onTool:t=>tools.push(t),onDelta:d=>chunks.push(d)},async(endpoint,request)=>{
      assert.equal(endpoint,'https://openrouter.ai/api/v1/chat/completions');
      assert.equal(request.headers.Authorization,'Bearer mock-key');
      assert.equal(request.credentials,'omit');
      if(!round++)return frames([{tool_calls:[math]}]);
      const bytes=new TextEncoder().encode('data: {"choices":[{"delta":{"content":"उत्तर 3973"}}]}\n\ndata: [DONE]\n');
      return new Response(new ReadableStream({start(c){for(const byte of bytes)c.enqueue(Uint8Array.of(byte));c.close()}}));
    });
    assert.equal(text,'उत्तर 3973');assert.deepEqual(chunks,[text]);assert.equal(tools[1].result,'137 * 29 = 3973');
  }finally{disconnect()}
  assert.equal(connected(),false);
  await assert.rejects(onlineAgent(input),/Connect your OpenRouter/);
});
test('unmatched state cannot connect or submit a code',async()=>{
  const store=newStorage();await authorizationUrl('https://studio.example/',store);
  await assert.rejects(finishAuthorization(new URLSearchParams({state:'wrong',code:'test'}),store,()=>assert.fail('Unexpected network access')),/did not match/);
  assert.equal(store.bag.size,0);
  await assert.rejects(authorizationUrl('http://unsafe.example',store),/HTTPS/);
});
test('local demonstration runs the sample without credentials and clearly labels the output',async()=>{
  const r=await execute(template('autonomous'),{demoStreaming:true});
  assert.match(r.outputs[0].value,/no AI model called/);
  assert.match(r.outputs[0].value,/3973/);
  assert.match(r.outputs[0].value,/Asia\/(Kolkata|Calcutta)/);
  assert.equal(r.events.filter(e=>e.tool?.status==='success').length,2);
  assert.equal(await demoTools({prompt:'3 * 7',tools:'off'}),'');
});
