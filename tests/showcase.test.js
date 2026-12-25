import test from 'node:test';
import assert from 'node:assert/strict';
import {arrange} from '../dist/layout.js';
import {execute,template,validate} from '../dist/engine.js';
import {runExample} from '../dist/launch.js';
import {recipes} from '../dist/recipes.js';

test('site demo sends changed numbers through the actual local calculator',async()=>{
 const steps=[];
 assert.equal(await runExample(25,16,event=>{if(event.status==='success')steps.push(event.id)}),'400');
 assert.deepEqual(steps,['a','b','c']);
 assert.equal(await runExample(137,29),'3973');
 assert.equal(await runExample(9999,9999),'99980001');
});
test('site demo validates both fields',async()=>{
 for(const n of [0,-1,1.5,10000,NaN,Infinity,'1']) {
   await assert.rejects(runExample(n,2),/whole numbers/);
   await assert.rejects(runExample(2,n),/whole numbers/);
 }
});
for(const r of recipes)test(r.title+' runs an independent workflow with one model call',async()=>{
 const g=template(r.id),calls=[],lookups=[];
 assert.equal(g.name,r.title);
 assert.equal(validate(g).length,4);
 assert.equal(Boolean(g.nodes[2].config.reviewPersonalData),r.id==='resume');
 const input='Sample $& $1 {{input}}';
 const {outputs}=await execute(g,{mode:'live',input,
   agent:async args=>{calls.push(args);return 'A test answer'},
   search:async args=>{lookups.push(args);return 'Example extract https://en.wikipedia.org/?curid=123'}
 });
 assert.equal(calls.length,1);
 assert.equal(calls[0].tools,'off');
 assert.equal(calls[0].system,r.system);
 assert.equal(lookups.length,r.search?1:0);
 if(r.search){
    assert.equal(lookups[0].query,input);
    assert.equal(lookups[0].provider,'wikipedia');
    assert.match(calls[0].prompt,/Example extract/);
 }else assert.ok(calls[0].prompt.endsWith(input));
 assert.equal(outputs[0].title,r.output);
 assert.equal(outputs[0].value,'A test answer');
 g.nodes[0].config.prompt='';
 assert.equal(template(r.id).nodes[0].config.prompt,r.sample);
});
test('auto arrange keeps siblings apart, leaves edges intact and places parents first',()=>{
 for(const key of ['team','classifier','blank','memory','coding','writer','autonomous']){
   const g=template(key),original=structuredClone(g);
   const nodes=arrange(g),byId=new Map(nodes.map(n=>[n.id,n]));
   assert.deepEqual(g,original);
   assert.deepEqual(arrange({...g,nodes}),nodes);
   for(const e of g.edges)assert.ok(byId.get(e.from).x+216<byId.get(e.to).x);
   for(const a of nodes)for(const b of nodes)if(a!==b&&a.x===b.x)assert.ok(Math.abs(a.y-b.y)>=200);
 }
});
test('auto arrange rejects a cycle without changing the graph',()=>{
 const graph=template('coding');
 graph.edges.push({from:'c',to:'b',port:'out'});
 const snapshot=structuredClone(graph);
 assert.throws(()=>arrange(graph),/cycles/);
 assert.deepEqual(graph,snapshot);
});
