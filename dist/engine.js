/** AgentForge — dependency-free directed workflow executor. */
export const TYPES = {
  input: { label:'Input', category:'Core', icon:'play', color:'emerald', description:'Start a workflow with user input.', defaults:{prompt:'Explain a concept in three short points.'} },
  prompt: { label:'Prompt', category:'AI', icon:'text', color:'violet', description:'Construct a reusable prompt.', defaults:{template:'You are a helpful assistant.\n\nUser request: {{input}}'} },
  agent: { label:'AI Agent', category:'AI', icon:'spark', color:'blue', description:'Generate a response using a language model.', defaults:{model:'gpt-4o-mini',system:'Be concise, practical and accurate.',temperature:0.7} },
  condition: { label:'Condition', category:'Logic', icon:'branch', color:'orange', description:'Route the result by a text condition.', defaults:{operator:'contains',value:'yes'} },
  transform: { label:'Transform', category:'Logic', icon:'code', color:'pink', description:'Format or manipulate incoming text.', defaults:{operation:'uppercase',prefix:'Result: '} },
  output: { label:'Output', category:'Core', icon:'output', color:'cyan', description:'Return a final workflow result.', defaults:{title:'Final answer'} }
};
const base=(id,type,x,y,title,config={})=>({id,type,x,y,title,config:{...TYPES[type].defaults,...config}});
export function template(name='assistant'){
  if(name==='classifier') return {name:'Intent router',nodes:[base('a','input',80,160,'Incoming request',{prompt:'yes, I need help'}),base('b','condition',360,160,'Needs assistance?',{value:'yes'}),base('c','output',660,55,'Matched',{title:'Needs support'}),base('d','transform',660,280,'Format fallback',{operation:'prefix',prefix:'No match: '}),base('e','output',940,280,'Fallback')],edges:[{from:'a',to:'b',port:'out'},{from:'b',to:'c',port:'true'},{from:'b',to:'d',port:'false'},{from:'d',to:'e',port:'out'}]};
  if(name==='blank')return {name:'Untitled workflow',nodes:[],edges:[]};
  return {name:'Research assistant',nodes:[base('a','input',65,180,'User input',{prompt:'What are the practical benefits of reusable AI workflows?'}),base('b','prompt',320,180,'System prompt',{template:'You are a research assistant. Give a structured, useful response.\n\nQuestion: {{input}}'}),base('c','agent',575,180,'Research agent'),base('d','output',830,180,'Final response')],edges:[{from:'a',to:'b',port:'out'},{from:'b',to:'c',port:'out'},{from:'c',to:'d',port:'out'}]};
}
const str=v=>typeof v==='string'?v:JSON.stringify(v??'');
export function validate(graph){
  if(!graph||!Array.isArray(graph.nodes)||!Array.isArray(graph.edges))throw Error('Invalid workflow file.');
  const ids=new Set();
  for(const n of graph.nodes){
    if(!n||typeof n.id!=='string'||ids.has(n.id)||!Object.hasOwn(TYPES,n.type)||typeof n.title!=='string'||!Number.isFinite(n.x)||!Number.isFinite(n.y)||!n.config||typeof n.config!=='object') throw Error('Invalid or duplicate node.');
    ids.add(n.id);
  }
  const edgeIds=new Set();
  for(const e of graph.edges){
    if(!e||!ids.has(e.from)||!ids.has(e.to)||e.from===e.to)throw Error('Connection references an invalid node.');
    const source=graph.nodes.find(n=>n.id===e.from), target=graph.nodes.find(n=>n.id===e.to);
    if(source.type==='output'||target.type==='input'||(source.type==='condition'?!['true','false'].includes(e.port):e.port!=='out')) throw Error('Invalid connection port.');
    const key=JSON.stringify([e.from,e.to,e.port]); if(edgeIds.has(key))throw Error('Duplicate connection.'); edgeIds.add(key);
  }
  const indegree=new Map(graph.nodes.map(n=>[n.id,0]));
  for(const e of graph.edges)indegree.set(e.to,indegree.get(e.to)+1);
  const queue=graph.nodes.filter(n=>!indegree.get(n.id)).map(n=>n.id),order=[];
  while(queue.length){const id=queue.shift();order.push(id);for(const e of graph.edges.filter(e=>e.from===id)){indegree.set(e.to,indegree.get(e.to)-1);if(!indegree.get(e.to))queue.push(e.to);}}
  if(order.length!==graph.nodes.length)throw Error('Workflows cannot contain cycles.');
  return order;
}
export async function execute(graph,{input,mode='demo',agent,signal,stepDelay=0,onEvent=()=>{}}={}){
  const order=validate(graph); if(!graph.nodes.some(n=>n.type==='input'))throw Error('Add an Input node before running.');
  const values=new Map(),routes=new Map(),outputs=[],events=[];
  const event=(id,status,result,error)=>{const entry={id,status,result,error,time:new Date().toISOString()};events.push(entry);onEvent(entry)};
  for(const id of order){
    if(signal?.aborted)throw Error('Run cancelled.');
    const n=graph.nodes.find(n=>n.id===id),incoming=graph.edges.filter(e=>e.to===id);
    const active=incoming.filter(e=>values.has(e.from)&&(routes.has(e.from)?routes.get(e.from)===e.port:true));
    if(n.type!=='input'&&!active.length){event(id,'skipped');continue;}
    const received=active.map(e=>str(values.get(e.from))).join('\n\n'),c=n.config;
    event(id,'running');
    if(stepDelay>0){await new Promise(resolve=>setTimeout(resolve,stepDelay));if(signal?.aborted)throw Error('Run cancelled.');}
    try{
      let result=received;
      if(n.type==='input')result=input??c.prompt??'';
      else if(n.type==='prompt')result=str(c.template).replaceAll('{{input}}',received);
      else if(n.type==='agent'){
        if(mode==='live'){
          if(!agent)throw Error('No live model provider configured.');
          result=await agent({model:c.model,ollamaModel:c.ollamaModel,system:c.system,prompt:received,temperature:Number(c.temperature)||0,signal});
        }else{
          result='[Demo response — no model was called]\n\nWorkflow received this prompt:\n'+received+'\n\nThe agent node successfully processed the prompt. Switch to Live mode with a configured local API to generate an AI response.';
        }
      }else if(n.type==='condition'){
        const left=received.toLowerCase(),right=str(c.value).toLowerCase();
        const matches=c.operator==='equals'?left.trim()===right.trim():c.operator==='not contains'?!left.includes(right):left.includes(right);
        routes.set(id,matches?'true':'false');
      }else if(n.type==='transform'){
        result=c.operation==='uppercase'?received.toUpperCase():c.operation==='lowercase'?received.toLowerCase():c.operation==='trim'?received.trim():c.operation==='prefix'?str(c.prefix)+received:received;
      }else if(n.type==='output')outputs.push({nodeId:id,title:c.title||n.title,value:result});
      values.set(id,result);event(id,'success',result);
    }catch(e){event(id,'error',undefined,e.message);throw e;}
  }
  return {outputs,events,values:Object.fromEntries(values)};
}
