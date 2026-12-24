import test from 'node:test';
import assert from 'node:assert/strict';
import {MODEL,runOnline,verifyFreeModel} from '../lib/online.mjs';
import {onlineAgent} from '../dist/online.js';
import {template,execute} from '../dist/engine.js';
import {POST} from '../api/agent.mjs';

const endpoint = {provider_name:'nvidia',pricing:{prompt:'0',completion:'0',internal_reasoning:'0',discount:0}};
const input = {system:'Be concise.',prompt:'Multiply 137 by 29.',tools:'math + clock'};
const frames = records => new Response(records.map(r=>'data: '+JSON.stringify({choices:[{delta:r}]})+'\n\n').join('')+'data: [DONE]\n\n');
const call = (name,args,index=0) => ({index,id:'tool-'+index,type:'function',function:{name,arguments:JSON.stringify(args)}});
const math = call('calculate',{left:137,operator:'*',right:29});
const result = () => frames([{content:'3,'},{content:'973'}]);
async function simulate(rounds,options={},body=input) {
  const events=[],posts=[];
  const fetchImpl = async(url,request)=>{
    if (url.endsWith('/endpoints')) return Response.json({data:{endpoints:[endpoint]}});
    assert.equal(url,'https://ai-gateway.vercel.sh/v1/chat/completions');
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
test('free model gate fails closed for missing or nonzero pricing, including cached tokens',async()=>{
  for(const pricing of [{},{prompt:'0',completion:null},{prompt:1,completion:0},{prompt:'0',completion:'0',input_cache_read:'0.002'}]){
    await assert.rejects(verifyFreeModel({fetchImpl:async()=>Response.json({endpoints:[{...endpoint,pricing}]})}),/No paid/);
  }
  let calls=0;
  await assert.rejects(runOnline(input,{token:'mock',fetchImpl:async()=>{calls++;return new Response(null,{status:404})}}),/pricing/);
  assert.equal(calls,1);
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
test('Playground and workflow online client only sends input to same origin and streams UTF-8',async()=>{
  let trace;const chunks=[];
  const value=await onlineAgent({...input,model:'ignored',onTool:t=>trace=t,onDelta:t=>chunks.push(t)},async(url,req)=>{
    assert.equal(url,'/api/agent');assert.equal(JSON.parse(req.body).model,undefined);
    const data=new TextEncoder().encode('{"tool":{"name":"calculate"}}\n{"delta":"उत्तर"}\n{"done":true}');
    return new Response(new ReadableStream({start(c){for(const byte of data)c.enqueue(Uint8Array.of(byte));c.close()}}),{headers:{'Content-Type':'application/x-ndjson'}});
  });
  assert.equal(trace.name,'calculate');assert.equal(value,'उत्तर');assert.deepEqual(chunks,[value]);
});
test('workflow history includes trace events without changing output',async()=>{
  const graph=template('autonomous');
  const r=await execute(graph,{mode:'live',agent:async args=>{
    assert.equal(args.tools,'math + clock');args.onTool({name:'calculate',step:1,status:'success',result:'3973'});return 'Answer';
  }});
  assert.equal(r.outputs[0].value,'Answer');
  assert.equal(r.events.find(e=>e.status==='tool').tool.result,'3973');
});
test('same-origin API rejects cross-site, malformed and oversized requests before model access',async()=>{
  const make=(origin,body,kind='application/json')=>new Request('https://studio.example/api/agent',{method:'POST',headers:{origin,'content-type':kind},body});
  assert.equal((await POST(make('https://another.example','{}'))).status,403);
  assert.equal((await POST(make('https://studio.example','{}','text/plain'))).status,415);
  assert.equal((await POST(make('https://studio.example','{}'))).status,400);
  assert.equal((await POST(make('https://studio.example','x'.repeat(120001)))).status,413);
});
