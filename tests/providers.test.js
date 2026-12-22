import test from 'node:test';
import assert from 'node:assert/strict';
import {generateChat,listOllamaModels,ProviderError} from '../providers.mjs';
import {execute,template} from '../dist/engine.js';
const request={provider:'ollama',model:'llama3.2:1b',system:'Be helpful',prompt:'Hello',temperature:.5};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
test('Ollama inference calls local chat API without an API key',async()=>{
 let calls=0;
 const text=await generateChat(request,{env:{},fetchImpl:async(url,options)=>{
   calls++;assert.equal(url,'http://127.0.0.1:11434/api/chat');
   assert.equal(options.headers.Authorization,undefined);
   let body=JSON.parse(options.body);assert.equal(body.model,request.model);assert.equal(body.stream,false);assert.equal(body.messages[1].content,'Hello');assert.equal(body.options.temperature,.5);
   return json({message:{content:'Hello from local AI'}});
 }});
 assert.equal(text,'Hello from local AI');assert.equal(calls,1);
});
test('Ollama discovery returns installed local models and filters cloud names',async()=>{
 const models=await listOllamaModels({env:{},fetchImpl:async(url)=>{assert.equal(url,'http://127.0.0.1:11434/api/tags');return json({models:[{name:'llama3.2:1b'},{model:'qwen2.5:1.5b'},{name:'example:cloud'}]})}});
 assert.deepEqual(models,['llama3.2:1b','qwen2.5:1.5b']);
});
test('Ollama connection failure surfaces a useful message without cloud fallback',async()=>{
 let calls=0;
 await assert.rejects(generateChat(request,{env:{},fetchImpl:async()=>{calls++;throw Error('connection refused')}}),e=>e instanceof ProviderError&&/Start Ollama/.test(e.message));
 assert.equal(calls,1);
});
test('Ollama rejects remote hosts and cloud model names',async()=>{
 await assert.rejects(generateChat(request,{env:{OLLAMA_BASE_URL:'https://ollama.com'},fetchImpl:async()=>assert.fail('No request should occur')}),/loopback/);
 await assert.rejects(generateChat({...request,model:'example:cloud'},{env:{},fetchImpl:async()=>assert.fail('No request should occur')}),/downloaded local model/);
});
test('OpenAI mode requires credentials, and forwards them only to the configured provider',async()=>{
 const req={...request,provider:'openai',model:'model'};
 await assert.rejects(generateChat(req,{env:{},fetchImpl:async()=>assert.fail('No request should occur')}),/OPENAI_API_KEY/);
 const value=await generateChat(req,{env:{OPENAI_API_KEY:'test-placeholder',OPENAI_BASE_URL:'https://example.test/v1'},fetchImpl:async(url,opts)=>{assert.equal(url,'https://example.test/v1/chat/completions');assert.equal(opts.headers.Authorization,'Bearer test-placeholder');return json({choices:[{message:{content:'cloud response'}}]})}});
 assert.equal(value,'cloud response');
});
test('workflow engine passes per-agent Ollama model override to adapter',async()=>{
 const g=template();g.nodes.find(n=>n.type==='agent').config.ollamaModel='llama3.2:1b';
 const result=await execute(g,{mode:'live',agent:async args=>{assert.equal(args.ollamaModel,'llama3.2:1b');return 'Local answer'}});
 assert.equal(result.outputs[0].value,'Local answer');
});
