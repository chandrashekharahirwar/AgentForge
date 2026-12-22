import test from 'node:test';
import assert from 'node:assert/strict';
import {template,validate,execute} from '../dist/engine.js';
test('assistant demo executes connected nodes in order and labels demo output',async()=>{
 const graph=template();const events=[];const r=await execute(graph,{input:'Hello',onEvent:e=>events.push(e)});
 assert.equal(r.outputs.length,1);assert.match(r.outputs[0].value,/Demo response/);assert.match(r.outputs[0].value,/Hello/);
 assert.deepEqual(events.filter(e=>e.status==='success').map(e=>e.id),['a','b','c','d']);
});
test('condition routes the matching branch and skips inactive nodes',async()=>{
 const r=await execute(template('classifier'),{input:'yes please'});
 assert.equal(r.outputs.length,1);assert.equal(r.outputs[0].title,'Needs support');
 assert.ok(r.events.some(e=>e.id==='d'&&e.status==='skipped'));
});
test('condition false branch transforms data before output',async()=>{
 const r=await execute(template('classifier'),{input:'no thanks'});
 assert.equal(r.outputs.length,1);assert.equal(r.outputs[0].value,'No match: no thanks');
});
test('a live agent uses the provider response, not simulated content',async()=>{
 let called=false;const r=await execute(template(),{mode:'live',input:'Question',agent:async v=>{called=true;assert.match(v.prompt,/Question/);return 'Real adapter result'}});
 assert.ok(called);assert.equal(r.outputs[0].value,'Real adapter result');
});
test('invalid ports and duplicate edges are rejected',()=>{
 const g=template();assert.throws(()=>validate({...g,edges:[...g.edges,g.edges[0]]}),/Duplicate/);
 assert.throws(()=>validate({...g,edges:[...g.edges,{from:'d',to:'a',port:'out'}]}),/Invalid connection/);
});
test('cycle detection rejects a graph with a loop',()=>{
 const g=template();g.edges.push({from:'c',to:'b',port:'out'});assert.throws(()=>validate(g),/cycles/);
});
test('requires an input node',async()=>{await assert.rejects(execute(template('blank')),/Input node/)});
test('live mode requires a model adapter',async()=>{await assert.rejects(execute(template(),{mode:'live'}),/No live model/);});
