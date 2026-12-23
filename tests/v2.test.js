import test from 'node:test';
import assert from 'node:assert/strict';
import {execute,template,snapshotMemory} from '../dist/engine.js';
import {wikipediaSearch,requestAPI} from '../dist/tools.js';
import {streamChat,searchBrave} from '../providers.mjs';
const mockResponse=(body,status=200)=>new Response(body,{status});
test('multi-agent template combines both specialists and uses synthesizer',async()=>{
 const prompts=[];
 const r=await execute(template('team'),{mode:'live',agent:async a=>{prompts.push(a.prompt);return 'Response '+prompts.length}});
 assert.equal(prompts.length,3);assert.match(prompts[2],/Research specialist/);assert.match(prompts[2],/Critical reviewer/);assert.equal(r.outputs[0].value,'Response 3');
});
test('memory persists across executions without mutating original',async()=>{
 const graph=template('memory'),memory={assistant:['Earlier context']};
 const first=await execute(graph,{input:'First message',memory});assert.match(first.outputs[0].value,/Earlier context/);
 const next=await execute(graph,{input:'Second message',memory:first.memory});assert.match(next.outputs[0].value,/First message/);assert.deepEqual(memory,{assistant:['Earlier context']});assert.equal(next.memory.assistant.length,5);
});
test('memory bounds keys, entries and characters',()=>{
 const huge=Object.fromEntries(Array.from({length:45},(_,i)=>['key'+i,Array(15).fill('a'.repeat(2000))]));const result=snapshotMemory(huge);
 assert.equal(result.size,40);assert.equal(result.get('key44').length,12);assert.equal(result.get('key44')[0].length,1800);
});
test('merge JSON keeps branch labels and values',async()=>{
 const g=template('team');g.nodes.find(n=>n.type==='merge').config.format='json';
 const r=await execute(g,{mode:'live',agent:async({prompt})=>prompt});const merged=JSON.parse(r.values.d);assert.equal(merged.length,2);assert.equal(merged[0].title,'Research specialist');
});
test('research template forwards retrieved source text',async()=>{
 const r=await execute(template('research'),{input:'AI search',search:async({query,provider})=>{assert.equal(query,'AI search');assert.equal(provider,'wikipedia');return 'Source: https://example.com'}});assert.match(r.outputs[0].value,/https:\/\/example.com/);
});
test('API template forwards tool results',async()=>{const r=await execute(template('api'),{api:async({config,input})=>{assert.equal(config.method,'GET');assert.equal(input,'AgentForge');return 'owner/repo'}});assert.equal(r.outputs[0].value,'owner/repo')});
test('Wikipedia adapter uses anonymous CORS search and preserves links',async()=>{
 const result=await wikipediaSearch({query:'Agent workflows',fetchImpl:async(url,opts)=>{assert.equal(url.hostname,'en.wikipedia.org');assert.equal(url.searchParams.get('origin'),'*');assert.equal(opts.credentials,'omit');return Response.json({query:{search:[{title:'Agents',pageid:123,snippet:'A <b>source</b>.'}]}});}});assert.match(result,/curid=123/);assert.match(result,/A source/);
});
test('HTTP API supports encoded input and JSON path without credentials',async()=>{
 const r=await requestAPI({config:{url:'https://example.com/?q={{input}}',method:'GET',path:'items.0.name'},input:'hello & world',fetchImpl:async(url,opts)=>{assert.equal(url.searchParams.get('q'),'hello & world');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');return Response.json({items:[{name:'Result'}]});}});assert.equal(r,'Result');
});
test('HTTP API rejects local URLs and non-HTTPS URLs',async()=>{
 for(const url of ['http://example.com','https://127.0.0.1','https://service.internal','https://user:pass@example.com'])await assert.rejects(requestAPI({config:{url},input:'',fetchImpl:()=>assert.fail('should not fetch')}),/public HTTPS/);
});
test('HTTP POST passes explicit body and JSON content type',async()=>{
 await requestAPI({config:{url:'https://example.com',method:'POST',body:'{"data":"{{input}}"}'},input:'hello',fetchImpl:async(_,opts)=>{assert.equal(opts.headers['Content-Type'],'application/json');assert.deepEqual(JSON.parse(opts.body),{data:'hello'});return mockResponse('ok')}});
});
test('provider streams Ollama NDJSON with fragmented records',async()=>{
 const chunks=['{"message":{"content":"Hel','lo"},"done":false}\n','{"message":{"content":"!"},"done":false}\n{"done":true}\n'];
 const results=[];for await(const delta of streamChat({provider:'ollama',model:'local',prompt:'Hi',system:'Assistant'},{env:{},fetchImpl:async(url,opts)=>{assert.match(url,/127\.0\.0\.1/);assert.equal(JSON.parse(opts.body).stream,true);return new Response(new ReadableStream({start(c){for(const chunk of chunks)c.enqueue(new TextEncoder().encode(chunk));c.close()}}));}}))results.push(delta);assert.deepEqual(results,['Hello','!']);
});
test('provider streams OpenAI SSE and stops at DONE',async()=>{
 const results=[];for await(const delta of streamChat({model:'test',prompt:'Hi',system:'Assistant'},{env:{OPENAI_API_KEY:'test-key'},fetchImpl:async(_,opts)=>{assert.equal(opts.headers.Authorization,'Bearer test-key');return mockResponse('data: {"choices":[{"delta":{"content":"First"}}]}\n\ndata: {"choices":[{"delta":{"content":" second"}}]}\n\ndata: [DONE]\n\n')}}))results.push(delta);assert.equal(results.join(''),'First second');
});
test('stream rejects incomplete responses',async()=>{await assert.rejects(async()=>{for await(const _ of streamChat({provider:'ollama',model:'local',prompt:'Hi',system:'Assistant'},{env:{},fetchImpl:async()=>mockResponse('{"message":{"content":"partial"}}\n')})){}},/ended unexpectedly/)});
test('Brave search uses server-side key and fixed endpoint',async()=>{
 const result=await searchBrave({query:'AI',limit:2},{env:{BRAVE_SEARCH_API_KEY:'test'},fetchImpl:async(url,opts)=>{assert.equal(url.hostname,'api.search.brave.com');assert.equal(url.searchParams.get('count'),'2');assert.equal(opts.headers['X-Subscription-Token'],'test');return Response.json({web:{results:[{title:'Result',url:'https://example.com',description:'Text'}]}})}});assert.match(result,/Brave Search/);
});
test('engine forwards streaming chunks',async()=>{
 let chunks=[];const r=await execute(template(),{mode:'live',agent:async({onDelta})=>{onDelta('Hi');onDelta('!');return 'Hi!'},onChunk:x=>chunks.push(x.delta)});assert.deepEqual(chunks,['Hi','!']);assert.equal(r.outputs[0].value,'Hi!');
});
