import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {execute,template,validate} from '../dist/engine.js';
import {runOnline} from '../dist/online.js';
import {localDraft,buildPlan,parsePlan,generationRequest,encodeLink,decodeLink,portableGraph,stepGate} from '../dist/builder.js';
import {sourceCode} from '../dist/exporter.js';
const plan={name:'Brief',input:'Solar power',steps:[{type:'search',title:'Wikipedia'},{type:'agent',title:'Writer',instruction:'Summarize with citations'}]};
test('compact online request stays free, disables tools and accepts a streamed plan',async()=>{
 let reply='';
 await runOnline(generationRequest('Explain solar power'),{
   token:'example',emit:event=>{reply+=event.delta||''},
   fetchImpl:async(url,config)=>{
     const body=JSON.parse(config.body);
     assert.equal(body.model,'openrouter/free');assert.equal(body.max_tokens,3500);
     assert.equal(body.tools,undefined);assert.deepEqual(body.provider.max_price,{prompt:0,completion:0,request:0});
     return new Response('data: '+JSON.stringify({choices:[{delta:{content:JSON.stringify(plan)}}]})+'\n\ndata: [DONE]\n\n');
   }
 });
 const graph=buildPlan(parsePlan(reply));
 assert.deepEqual(graph.nodes.map(n=>n.type),['input','search','agent','output']);
 assert.equal(graph.nodes[2].config.tools,'off');
});
test('local fallback makes a comparison branch, joins both sides and applies formatting',async()=>{
 const g=buildPlan(localDraft('Compare two choices and format in uppercase'));
 const order=validate(g);assert.equal(order.length,7);
 const {outputs}=await execute(g,{mode:'live',agent:async({prompt,system})=>system.startsWith('Compare')?prompt:system.slice(0,8)});
 assert.match(outputs[0].value,/DESCRIBE/);assert.match(outputs[0].value,/EXAMINE/);
});
test('generator rejects unknown operations, arbitrary URLs as steps, excessive plans and malformed data',()=>{
 for(const steps of [[],[{type:'api',url:'https://example.org'}],[{type:'agent'}],[{type:'memory'}],Array(5).fill({type:'compare',instruction:'a',alternative:'b'}),[plan.steps[1],plan.steps[0]]]){
    assert.throws(()=>buildPlan({...plan,steps}));
 }
 assert.throws(()=>parsePlan('Here is '+JSON.stringify(plan)));
 assert.deepEqual(parsePlan('```json\n'+JSON.stringify(plan)+'\n```'),plan);
 assert.throws(()=>generationRequest(' '));
});
test('plan configuration never accepts extra model settings or tool capabilities',()=>{
 const g=buildPlan({...plan,steps:[{...plan.steps[1],config:{tools:'math + clock + Wikipedia'},endpoint:'example',id:'x'}]});
 assert.equal(g.nodes[1].config.tools,'off');assert.equal(g.nodes[1].id,'n2');
 assert.ok(!JSON.stringify(g).includes('endpoint'));
});
test('share links preserve Unicode, omit input by default, and strip private app state',()=>{
 const g=template('coding');g.name='शुरुआत ✨';g.nodes[0].config.prompt='Private text';g.nodes[2].config.token='test-token';g.key='key-value';g.history=['test-history'];
 const safe=decodeLink(encodeLink(g));
 assert.equal(safe.name,g.name);assert.equal(safe.nodes[0].config.prompt,'');assert.doesNotMatch(JSON.stringify(safe),/test-token|Private text|key-value|test-history/);
 assert.equal(decodeLink(encodeLink(g,true)).nodes[0].config.prompt,'Private text');
 assert.equal(g.nodes[0].config.prompt,'Private text');
 assert.ok(!/[+/=]/.test(encodeLink(g).slice(7)));
});
test('shared memory is isolated from existing keys but preserves connections in a copy',()=>{
 const g=template('memory'),copy=decodeLink(encodeLink(g,true));
 assert.notEqual(copy.nodes[1].config.key,g.nodes[1].config.key);
 assert.equal(copy.nodes[1].config.key,copy.nodes[3].config.key);
 assert.notEqual(copy.nodes[1].config.key,decodeLink(encodeLink(g)).nodes[1].config.key);
});
test('sharing blocks recognizable secrets, invalid graphs and huge links',()=>{
 const g=template('assistant');g.nodes[1].config.template='Authorization: Bearer abcdefghijklmnop';
 assert.throws(()=>encodeLink(g),/credential/);
 g.nodes[1].config.template='x'.repeat(20000);assert.throws(()=>encodeLink(g),/large/);
 for(const hash of ['#share=','invalid','#share=ZZZ','#share='+btoa('{"version":1,"graph":{}}').replaceAll('=','')])assert.throws(()=>decodeLink(hash));
});
test('debug step pauses before side effects and continue never replays nodes',async()=>{
 const controller=new AbortController(),paused=[],events=[];let calls=0;
 const gate=stepGate(controller.signal,step=>paused.push(step));
 const result=execute(template('autonomous'),{mode:'live',agent:async()=>{calls++;return 'ok'},beforeStep:gate.beforeStep,onEvent:e=>events.push(e),signal:controller.signal});
 assert.equal(paused[0].id,'a');assert.equal(events.length,0);
 gate.resume();await new Promise(setImmediate);
 assert.equal(paused[1].id,'b');assert.equal(calls,0);assert.match(paused[1].input,/137/);
 gate.resume(true);assert.equal((await result).outputs[0].value,'ok');assert.equal(calls,1);assert.equal(paused.length,2);
});
test('debugger skips inactive branches and stops cleanly while paused',async()=>{
 const active=[],controller=new AbortController(),gate=stepGate(controller.signal,info=>{active.push(info.id);queueMicrotask(()=>gate.resume())});
 await execute(template('classifier'),{beforeStep:gate.beforeStep,signal:controller.signal});assert.deepEqual(active,['a','b','c']);
 const stopped=stepGate(controller.signal,()=>controller.abort());
 await assert.rejects(execute(template('autonomous'),{beforeStep:stopped.beforeStep,signal:controller.signal}),/cancelled/);
});
function runSource(g,lang,env={}){
 const source=sourceCode(g,lang);
 const run=spawnSync(lang==='py'?'python3':process.execPath,['-'],{input:source,encoding:'utf8',env:{PATH:process.env.PATH,...env},timeout:7000});
 assert.equal(run.status,0,run.stderr);
 return JSON.parse(run.stdout);
}
for(const lang of ['js','py']){
 for(const id of ['coding','memory','team','classifier'])test(lang+' offline export matches '+id+' graph outputs',async()=>{
    const graph=template(id);const input="नमस्ते ' \" \\ $& </script>\nKeep this as data";
    const expected=(await execute(graph,{input})).outputs.map(({title,value})=>({title,value}));
    assert.deepEqual(runSource(graph,lang,{AF_INPUT:input}),expected);
 });
 test(lang+' supports deterministic external fixtures and large escaped input',()=>{
   const g=template('api');g.nodes[0].config.prompt='x'.repeat(30000);
   assert.equal(runSource(g,lang,{AF_FIXTURES:JSON.stringify({n2:'result'})})[0].value,'result');
   assert.equal(portableGraph(g).nodes[1].id,'n2');
 });
 test(lang+' runs the sample local calculator',()=>assert.match(runSource(template('autonomous'),lang)[0].value,/3973/));
}
