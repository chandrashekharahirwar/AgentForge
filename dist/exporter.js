import {portableGraph} from './builder.js';
import {validate} from './engine.js';

// The graph is base64-encoded JSON data. No node settings are interpolated as source code.
export function sourceCode(source,language){
 const graph=portableGraph(source);
 const byId=new Map(graph.nodes.map(n=>[n.id,n]));
 graph.nodes=validate(graph).map(id=>byId.get(id));
 if(!graph.nodes.some(n=>n.type==='input')||!graph.nodes.some(n=>n.type==='output'))throw Error('Connect an input and output before exporting code.');
 if(!['js','py'].includes(language))throw Error('Unsupported export format.');
 const bytes=new TextEncoder().encode(JSON.stringify(graph));
 let data='';
 for(let offset=0;offset<bytes.length;offset+=12288)data+=btoa(String.fromCharCode(...bytes.subarray(offset,offset+12288)));
 return (language==='js'?javascript:python).replace('__WORKFLOW__',data);
}

const javascript=String.raw`// AgentForge 3.3 • Node 22+ • node workflow.mjs
// Optional AF_INPUT overrides the input. AF_OLLAMA_MODEL enables local Ollama.
// HTTP and search nodes read text from AF_FIXTURES, a JSON object keyed by node ID.
// No API keys, network tools or previous memory are embedded. Memory is run-local.
const graph=JSON.parse(Buffer.from('__WORKFLOW__','base64').toString('utf8'));
const env=process.env,fixtures=JSON.parse(env.AF_FIXTURES||'{}');
const values=new Map(),branches=new Map(),memory=new Map(),outputs=[];
const titles=new Map(graph.nodes.map(n=>[n.id,n.title]));
async function agent(text,c){
  if(env.AF_OLLAMA_MODEL){
    const response=await fetch('http://127.0.0.1:11434/api/chat',{
      method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(90000),
      body:JSON.stringify({model:env.AF_OLLAMA_MODEL,stream:false,options:{temperature:Number(c.temperature)||0},
      messages:[{role:'system',content:c.system},{role:'user',content:text}]})
    });
    if(!response.ok)throw Error('Ollama HTTP '+response.status);
    const reply=(await response.json()).message?.content;
    if(typeof reply!=='string')throw Error('No Ollama reply');
    return reply;
  }
  if(c.tools&&c.tools!=='off'){
    const match=text.match(/\bmultiply\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)/i);
    const answers=[];
    if(match)answers.push(match[1]+' * '+match[2]+' = '+Number(match[1])*Number(match[2]));
    if(/time in (India|Bhopal|Delhi|Kolkata|Mumbai)\b/i.test(text))answers.push(new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST');
    if(answers.length)return '[Local tool demo]\n'+answers.join('\n');
  }
  return '[Demo response — no model was called]\n\nWorkflow received this prompt:\n'+text.slice(0,12000)+'\n\nFor real responses, enable online AI on the hosted site or connect a local model.';
}
for(const n of graph.nodes){
  const items=graph.edges.filter(e=>e.to===n.id&&values.has(e.from)&&(!branches.has(e.from)||branches.get(e.from)===e.port))
    .map(e=>({title:titles.get(e.from)||e.from,value:values.get(e.from)}));
  if(n.type!=='input'&&!items.length)continue;
  const text=items.map(i=>i.value).join('\n\n'),c=n.config;
  let value=text;
  switch(n.type){
    case 'input': value=env.AF_INPUT??c.prompt??'';break;
    case 'prompt': value=String(c.template).replaceAll('{{input}}',()=>text);break;
    case 'agent': value=await agent(text,c);break;
    case 'condition': {
      const a=text.toLowerCase(),b=String(c.value??'').toLowerCase();
      const ok=c.operator==='equals'?a.trim()===b.trim():c.operator==='not contains'?!a.includes(b):a.includes(b);
      branches.set(n.id,ok?'true':'false');break;
    }
    case 'transform':value=c.operation==='uppercase'?text.toUpperCase():c.operation==='lowercase'?text.toLowerCase():c.operation==='trim'?text.trim():c.operation==='prefix'?(c.prefix||'')+text:text;break;
    case 'merge':value=c.format==='json'?JSON.stringify(items,null,2):items.map(i=>c.format==='plain'?i.value:'['+i.title+']\n'+i.value).join(c.separator||'\n\n');break;
    case 'memory': {
      const key=(c.key||'conversation').trim(),past=memory.get(key)||[],op=c.operation||'recall and remember';
      if(op.includes('recall'))value=(past.length?'Remembered context:\n'+past.map((t,i)=>'['+(i+1)+'] '+t).join('\n')+'\n\n':'')+'Current input:\n'+text;
      if(op.includes('remember'))memory.set(key,[...past,text.slice(0,1800)].slice(-12));break;
    }
    case 'search': case 'api':
      if(!Object.hasOwn(fixtures,n.id))throw Error('Provide AF_FIXTURES text for '+n.id+' ('+n.title+'). No request was sent.');
      value=String(fixtures[n.id]);break;
    case 'output':outputs.push({title:c.title||n.title,value});break;
    default:throw Error('Unsupported node '+n.type);
  }
  values.set(n.id,String(value));
}
console.log(JSON.stringify(outputs,null,2));
`;

const python=String.raw`# AgentForge 3.3 • Python 3.9+ • python3 workflow.py
# AF_INPUT overrides the input. AF_OLLAMA_MODEL enables local Ollama.
# AF_FIXTURES supplies search and HTTP results as JSON keyed by node ID.
# External tools never make requests. Memory is local to this run.
import base64, datetime, http.client, json, os, re

graph = json.loads(base64.b64decode('__WORKFLOW__'))
fixtures = json.loads(os.getenv('AF_FIXTURES', '{}'))
values, routes, memory, outputs = {}, {}, {}, []
titles = {n['id']: n['title'] for n in graph['nodes']}

def agent(text, c):
    model = os.getenv('AF_OLLAMA_MODEL')
    if model:
        payload = {'model': model, 'stream': False,
                   'options': {'temperature': float(c.get('temperature') or 0)},
                   'messages': [{'role':'system', 'content':c.get('system','')},
                                {'role':'user', 'content':text}]}
        conn = http.client.HTTPConnection('127.0.0.1', 11434, timeout=90)
        try:
            conn.request('POST','/api/chat',json.dumps(payload),{'Content-Type':'application/json'})
            reply = conn.getresponse()
            if reply.status != 200:
                raise RuntimeError('Ollama HTTP ' + str(reply.status))
            return json.load(reply)['message']['content']
        finally:
            conn.close()
    if c.get('tools') and c['tools'] != 'off':
        m = re.search(r'\bmultiply\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)',text,re.I)
        answers = []
        if m:
            product = float(m[1]) * float(m[2])
            answers.append(f'{m[1]} * {m[2]} = {int(product) if product.is_integer() else product}')
        if re.search(r'time in (India|Bhopal|Delhi|Kolkata|Mumbai)\b',text,re.I):
            zone = datetime.timezone(datetime.timedelta(minutes=330))
            answers.append(datetime.datetime.now(zone).isoformat()+' IST')
        if answers:
            return '[Local tool demo]\n'+'\n'.join(answers)
    return '[Demo response — no model was called]\n\nWorkflow received this prompt:\n'+text[:12000]+'\n\nFor real responses, enable online AI on the hosted site or connect a local model.'

for node in graph['nodes']:
    key, kind, c = node['id'], node['type'], node['config']
    items = [{'title':titles[e['from']] or e['from'], 'value':values[e['from']]}
             for e in graph['edges'] if e['to']==key and e['from'] in values
             and routes.get(e['from'],e['port'])==e['port']]
    if kind!='input' and not items:
        continue
    value = text = '\n\n'.join(i['value'] for i in items)
    if kind=='input':
        value = os.getenv('AF_INPUT',c.get('prompt',''))
    elif kind=='prompt':
        value = c['template'].replace('{{input}}', text)
    elif kind=='agent':
        value = agent(text,c)
    elif kind=='condition':
        a,b,op = text.lower(),str(c.get('value','')).lower(),c.get('operator')
        ok = a.strip()==b.strip() if op=='equals' else b not in a if op=='not contains' else b in a
        routes[key] = 'true' if ok else 'false'
    elif kind=='transform':
        op=c.get('operation')
        value = {'uppercase':text.upper(),'lowercase':text.lower(),'trim':text.strip(),'prefix':c.get('prefix','')+text}.get(op,text)
    elif kind=='merge':
        fmt=c.get('format')
        value = json.dumps(items,ensure_ascii=False,indent=2) if fmt=='json' else (c.get('separator') or '\n\n').join(
            i['value'] if fmt=='plain' else '['+i['title']+']\n'+i['value'] for i in items)
    elif kind=='memory':
        slot,op = (c.get('key') or 'conversation').strip(),c.get('operation') or 'recall and remember'
        past = memory.get(slot,[])
        if 'recall' in op:
            value = ('Remembered context:\n'+'\n'.join(f'[{i+1}] {t}' for i,t in enumerate(past))+'\n\n' if past else '')+'Current input:\n'+text
        if 'remember' in op:
            memory[slot] = (past+[text[:1800]])[-12:]
    elif kind in ('search','api'):
        if key not in fixtures:
            raise ValueError('Supply AF_FIXTURES text for '+key+' ('+node['title']+'). No request was sent.')
        value=fixtures[key]
    elif kind=='output':
        outputs.append({'title':c.get('title') or node['title'],'value':value})
    else:
        raise ValueError('Unknown node type')
    values[key]=str(value)
print(json.dumps(outputs,ensure_ascii=False,indent=2))
`;
