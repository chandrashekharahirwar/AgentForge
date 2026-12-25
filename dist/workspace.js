import {validate,template} from './engine.js';

export const BOOK_KEY='agentforge-library-v31';
const duplicate=value=>JSON.parse(JSON.stringify(value));
export const activeItem=book=>book.items.find(item=>item.id===book.active);
function validGraph(graph){
  try{validate(graph);return typeof graph.name==='string'}catch{return false}
}
function item(graph,id,now){
  if(!validGraph(graph))throw Error('Invalid workflow');
  return {id,updated:now,graph:duplicate(graph)};
}
export function loadBook(saved,legacy,fallback='autonomous',id=()=>crypto.randomUUID(),now=Date.now()){
  const seen=new Set();
  const items=(Array.isArray(saved?.items)?saved.items:[]).filter(entry=>{
    if(!entry || typeof entry.id!=='string'||!entry.id||seen.has(entry.id)||!validGraph(entry.graph))return false;
    seen.add(entry.id);return true;
  });
  if(!items.length)items.push(item(validGraph(legacy)?legacy:template(fallback),id(),now));
  return {active:seen.has(saved?.active)?saved.active:items[0].id,items,revision:Number(saved?.revision)||0};
}
// Each mutation is committed as a single storage update. Never replace the previous workflow on a failed save.
export function revise(book,action,id=()=>crypto.randomUUID(),now=Date.now()){
  let {active,items}=book;
  const target=action.id||active;
  const found=items.find(entry=>entry.id===target);
  if(!found)throw Error('Workflow no longer exists.');
  switch(action.type){
    case 'edit':
      items=items.map(entry=>entry.id===target?{...entry,...item(action.graph,target,now)}:entry);
      break;
    case 'link':
      items=items.map(entry=>entry.id===target?{...entry,cloud:duplicate(action.cloud)}:entry);
      break;
    case 'create':
    case 'duplicate': {
      const graph=action.type==='duplicate'?{...found.graph,name:found.graph.name+' copy'}:action.graph;
      active=id();
      const created=item(graph,active,now);
      if(action.type==='create'&&action.cloud)created.cloud=duplicate(action.cloud);
      items=[created,...items];break;
    }
    case 'switch':active=target;break;
    case 'delete':
      items=items.filter(entry=>entry.id!==target);
      if(!items.length)items=[item(template('blank'),id(),now)];
      if(active===target)active=items[0].id;
      break;
    default:throw Error('Unknown workspace operation.');
  }
  return {active,items,revision:book.revision+1};
}
export function commitBook(storage,book,action){
  const existing=JSON.parse(storage.getItem(BOOK_KEY)||'null');
  if((existing?.revision||0)!==book.revision)throw Error('Another tab saved changes. Export edits and reload.');
  const next=revise(book,action);
  storage.setItem(BOOK_KEY,JSON.stringify(next));
  return next;
}
export function activity(runs){
  const completed=runs.filter(r=>r.status==='Completed').length;
  const times=runs.map(r=>r.duration).filter(t=>Number.isFinite(t)&&t>=0);
  return {total:runs.length,completed,success:runs.length?Math.round(completed*100/runs.length):null,
    average:times.length?Math.round(times.reduce((sum,n)=>sum+n,0)/times.length):null,
    calls:runs.flatMap(r=>r.events||[]).filter(e=>e.tool?.status==='success').length};
}
