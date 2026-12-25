import {installCloud} from './cloud.js';
import {installStudio} from './pro.js';
import {stepGate} from './builder.js';
import {arrange} from './layout.js';
import {recipes} from './recipes.js';
import {mountLaunch} from './launch.js';
import {mountDashboard} from './dashboard.js';
import {loadBook,activeItem,commitBook,BOOK_KEY} from './workspace.js';
import {onlineAgent,authorizationUrl,finishAuthorization,connected,disconnect,demoTools,AgentError} from './online.js';
const localHost = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const hostedModel = 'OpenRouter Free';
const toolSets = ['off','math + clock','math + clock + Wikipedia'];
const toolName = name => ({calculate:'Calculator',current_time:'Clock',wikipedia:'Wikipedia'})[name] || 'Tool';
import {TYPES,template,validate,execute,demoResponse,snapshotMemory} from './engine.js';
import {wikipediaSearch,requestAPI} from './tools.js';
const $=id=>document.getElementById(id), all=(sel,root=document)=>[...root.querySelectorAll(sel)];
const paths={
 cloud:'<path d="M6.3 18.5h11A4.7 4.7 0 1 0 17 9.1 6.5 6.5 0 0 0 4.4 10.6 4.1 4.1 0 0 0 6.3 18.5Z"/>',
 step:'<path d="M5 5v14l10-7z M19 5v14"/>',
 arrange:'<rect x="2" y="8" width="6" height="8" rx="1.4"/><rect x="16" y="2" width="6" height="7" rx="1.4"/><rect x="16" y="15" width="6" height="7" rx="1.4"/><path d="M8 12h4M16 5.5h-4v13h4"/>',
 play:'<path d="m8 5 12 7-12 7V5Z"/>',text:'<path d="M4 7V4h16v3M12 4v16M8 20h8"/>',spark:'<path d="M12 2 14.5 9.5 22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/><path d="M19 3v4M17 5h4"/>',branch:'<path d="M6 3v12a4 4 0 0 0 4 4h6M6 8c0 4 4 4 8 4h2"/><circle cx="6" cy="3" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="18" cy="19" r="2"/>',code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',output:'<path d="M4 5h16v14H4zM8 12h8m-3-3 3 3-3 3"/>',search:'<circle cx="10.8" cy="10.8" r="6.7"/><path d="m16 16 4.4 4.4"/>',layers:'<path d="m12 3 10 6-10 6L2 9 12 3Zm-10 11 10 6 10-6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M10 2h4l.8 3 2 .9 2.6-1.6 2.4 2.4-1.6 2.6.9 2 3 .8v3l-3 .8-.9 2 1.6 2.6-2.4 2.4-2.6-1.6-2 .9-.8 3h-4l-.8-3-2-.9-2.6 1.6-2.4-2.4L4 16l-.9-2-3-.8v-3l3-.8.9-2-1.6-2.6 2.4-2.4 2.6 1.6 2-.9L10 2Z" transform="translate(1 0) scale(.92)"/>',workflow:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><path d="M10 6.5h3a4 4 0 0 1 4 4V14M6.5 10v3a4 4 0 0 0 4 4H14"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',undo:'<path d="m8 5-5 5 5 5M3 10h11a6 6 0 0 1 6 6v2"/>',redo:'<path d="m16 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v2"/>',fit:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.2 9a3 3 0 0 1 5.8 1c0 2-3 3-3 4m0 3h.01"/>',cursor:'<path d="m4 3 15 10-8 1-4 7L4 3Z"/>',hand:'<path d="M8 13V5a2 2 0 0 1 4 0v7-9a2 2 0 0 1 4 0v9-5a2 2 0 0 1 4 0v8a7 7 0 0 1-7 7H11a6 6 0 0 1-5-2.6L2 14a2 2 0 0 1 3-2l3 3"/>',terminal:'<path d="M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm3 5 3 3-3 3m6 0h4"/>',list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h4"/>',trash:'<path d="M4 6h16m-2 0-1 15H7L6 6m3 0V3h6v3m-5 4v7m4-7v7"/>',chevron:'<path d="m6 14 6-6 6 6"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m5 12 4 4L19 6"/>',link:'<path d="M10 14a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 4a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>'
};
Object.assign(paths,{memory:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',merge:'<path d="M4 5h3a5 5 0 0 1 5 5v4m-8 5h3a5 5 0 0 0 5-5v-2h8m-4-4 4 4-4 4"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',api:'<path d="M8 4H5a2 2 0 0 0-2 2v3m0 6v3a2 2 0 0 0 2 2h3m8-16h3a2 2 0 0 1 2 2v3m0 6v3a2 2 0 0 1-2 2h-3M9 9h6v6H9z"/>',chat:'<path d="M4 4h16v12H9l-5 4V4Z"/>'});
Object.assign(paths,{
 grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 file:'<path d="M5 2h9l5 5v15H5z M14 2v6h5M8 12h8M8 16h6"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',back:'<path d="M20 12H4m7-7-7 7 7 7"/>',arrowUp:'<path d="M5 19 19 5M6 5h13v13"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 edit:'<path d="m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z"/>'
});
const icon=(name,size=17)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.workflow)+'</svg>';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function icons(root=document){all('[data-icon]',root).forEach(el=>el.innerHTML=icon(el.dataset.icon,el.classList.contains('empty-icon')?42:17));}
const copy=v=>JSON.parse(JSON.stringify(v));
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
let graph=read('agentforge-workflow-v1',template(localHost?'assistant':'autonomous')), history=read('agentforge-history-v1',[]), opts={mode:'demo',endpoint:location.origin+'/api/chat',ollamaModel:'llama3.2:1b',...read('agentforge-options-v1',{})};
if(opts.mode==="online")opts.mode="demo"; // Each page session requires fresh consent.
try{validate(graph)}catch{graph=template()}
if(!Array.isArray(history))history=[];
history=history.filter(h=>h&&Array.isArray(h.events)&&Array.isArray(h.outputs));
let book=loadBook(read(BOOK_KEY,null),graph);
graph=copy(activeItem(book).graph);
try{if(localStorage.getItem('agentforge-theme')==='light')document.body.classList.add('light')}catch{}
let memory=Object.fromEntries(snapshotMemory(read('agentforge-memory-v2',{}))),streamedText='',streamedNode='',chat=[],playController=null,streamPaint=0;
let selected=innerWidth>850?(graph.nodes.find(n=>n.type==='agent')?.id||graph.nodes[0]?.id||null):null;
let zoom=1,pan={x:0,y:0},connecting=null,drag=null,panMode=false,spaceDown=false,activeView='editor',consoleTab='output',runController=null,events=[],outputs=[],runError='',status='Ready',undo=[],redo=[],toastTimer=0,previewEvent=null;
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2800)}
function remember(){undo.push(copy(graph));if(undo.length>50)undo.shift();redo=[]}
let pro,debuggerGate=null,paused=null;
let dashboard,verified=false,checking=false,dirty=false;
function writeBook(action){
 try{
   book=commitBook(localStorage,book,action);
   return true;
 }catch(error){
   toast(error.name==='QuotaExceededError'?'Storage full. Export this workflow before leaving.':error.message||'Could not save locally.');
   return false;
 }
}
function persist(){
 const ok=writeBook({type:'edit',graph});
 dirty=!ok;
 $('saveStatus').innerHTML='<span></span> '+(ok?'Saved locally':'Not saved');
 return ok;
}
function openStudio(view='editor'){
 hideSheets();
 $('dashboard').hidden=true;
 $('app').hidden=false;
 setView(view);
 render();renderConsole();requestAnimationFrame(fit);
}
function home(page='overview'){
 hideSheets();
 if(runController||playController)return toast('Stop the active run first.');
 if(dirty&&!persist())return;
 cancelConnect();dashboard.show(page);
}
function switchGraph(action,showEditor=true){
 if(runController||playController||dashboard.busy())return toast('Stop the active task first.');
 if(dirty&&!persist())return;
 if(action&&!writeBook(action))return;
 graph=copy(activeItem(book).graph);
 selected=innerWidth>850?(graph.nodes.find(n=>n.type==='agent')?.id||graph.nodes[0]?.id||null):null;
 chat=[];undo=[];redo=[];events=[];outputs=[];runError='';status='Ready';streamedText='';streamedNode='';
 $('playAgent').replaceChildren();$('playInput').value='';$('playStatus').textContent='Ready';
 $('saveStatus').innerHTML='<span></span> Saved locally';
 cancelConnect();closeModal();setConsole('output');
 if(showEditor)openStudio();else{render();dashboard.render()}
}
function workflowDialog(id){
 const existing=book.items.find(i=>i.id===id);
 openModal(existing?'Rename workflow':'New workflow',field('projectName','Workflow name',existing?.graph.name||'')+'<div class="modal-actions"><button class="button ghost" data-close-modal>Cancel</button><button class="button primary" id="projectSave">'+(existing?'Rename':'Create workflow')+'</button></div>');
 const input=$('field-projectName');input.maxLength=100;
 $('projectSave').onclick=()=>{
   const name=input.value.trim();if(!name)return toast('Enter a workflow name.');
   if(existing){
     if(!writeBook({type:'edit',id,graph:{...existing.graph,name}}))return;
     if(book.active===id)graph.name=name;
     closeModal();dashboard.render();render();
   }else switchGraph({type:'create',graph:{...template('blank'),name}});
 };
 input.onkeydown=e=>{if(e.key==='Enter')$('projectSave').click()};
}
function checkConnection(){
 if(checking||opts.mode==='demo')return;
 const connectedTo=opts.mode==='online'?'OpenRouter Free':opts.mode==='ollama'?'local Ollama':opts.endpoint;
 const model=activeItem(book).graph.nodes.find(n=>n.type==='agent')?.config.model||'gpt-4o-mini';
 const challenge='AF-'+crypto.randomUUID().slice(0,8);
 openModal('Verify AI connection','<p>Send a short test to <strong>'+esc(connectedTo)+'</strong>. No workflow or document content will be sent.'+(opts.mode==='live'?' Your provider may charge for this request.':'')+'</p><div id="verifyState" class="provider-note" role="status">Expected reply · '+esc(challenge)+'</div><div class="modal-actions"><button class="button ghost" data-close-modal>Close</button><button class="button primary" id="testModel">Run test</button></div>');
 $('testModel').onclick=async()=>{
  if(checking)return;
  const button=$('testModel'),result=$('verifyState'),config=copy(opts);
  checking=true;button.disabled=true;result.textContent='Waiting for the model…';
  try{
   const output=await provider({model,system:'Copy the supplied code exactly, with no other text.',prompt:challenge,temperature:0,tools:'off',signal:AbortSignal.timeout(90000)},config);
   verified=output.trim()===challenge&&JSON.stringify(config)===JSON.stringify(opts);
   result.textContent=verified?'Verified · '+connectedTo+' returned '+challenge:'The reply did not match. Received '+output.slice(0,100);
  }catch(e){verified=false;result.textContent=e.message||'Connection failed.'}
  finally{checking=false;button.disabled=false;button.textContent='Retest';dashboard.render()}
 };
}
function navigate(action,id){
 if(dashboard.busy())return toast('Stop the current document task first.');
 if(action==='cloud')return cloud.show();
 if(action==='commands')return pro.palette();
 if(action==='generate')return pro.generate();
 if(action==='edit')openStudio();
 if(action==='execute'){openStudio();runWorkflow()}
 if(action==='online')onlineSettings();
 if(action==='verify')checkConnection();
 if(action==='settings')settings();
 if(action==='import')$('fileInput').click();
 if(action==='template')changeTemplate(id);
 if(action==='new')workflowDialog();
 if(action==='rename')workflowDialog(id);
 if(action==='open')switchGraph({type:'switch',id});
 if(action==='duplicate')switchGraph({type:'duplicate',id},false);
 if(action==='delete'){
   const item=book.items.find(i=>i.id===id);
   if(item)confirmModal('Delete workflow?','Delete “'+item.graph.name+'” from this browser? Run history and memory are kept separately.',()=>switchGraph({type:'delete',id},false));
 }
 if(action==='clear')$('clearHistory').click();
 if(action==='run'){
   const run=history[Number(id)];
   if(!run)return;
   openModal(run.name,'<p>'+esc(run.status)+' · '+esc(run.mode)+' · '+esc(new Date(run.time).toLocaleString())+'</p>'+
     run.events.filter(e=>e.tool&&e.tool.status!=='running').map(e=>traceHTML(e.tool)).join('')+
     (run.error?'<p>'+esc(run.error)+'</p>':run.outputs.map(out=>'<div class="result-block"><header>'+esc(out.title)+'</header><pre>'+esc(out.value)+'</pre></div>').join('')||'<p>No outputs.</p>')+
     '<div class="modal-actions"><button class="button ghost" data-close-modal>Close</button></div>');
 }
}
function pushChange(fn){if(runController){toast('Stop the workflow before editing.');return false}remember();fn();persist();render();return true}
function updateButtons(){$('undoBtn').disabled=!undo.length||!!runController;$('redoBtn').disabled=!redo.length||!!runController}
function restore(direction){const from=direction==='undo'?undo:redo,to=direction==='undo'?redo:undo;if(!from.length||runController)return;to.push(copy(graph));graph=from.pop();if(!graph.nodes.some(n=>n.id===selected))selected=null;persist();render();fit()}
function setView(view){if(runController&&view!=='editor')return toast('Stop the active workflow first.');hideSheets();activeView=view;$('studioStrip').hidden=view!=='editor';$('canvas').hidden=view!=='editor';$('historyView').hidden=view!=='history';$('playgroundView').hidden=view!=='playground';$('console').hidden=view==='playground';all('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));if(view==='history')renderHistory();else if(view==='playground')renderPlayground();else requestAnimationFrame(drawEdges)}
function setConsole(tab){consoleTab=tab;all('[data-console]').forEach(b=>b.classList.toggle('active',b.dataset.console===tab));renderConsole()}
function nodeIcon(type){let d=TYPES[type];return '<span class="node-icon '+d.color+'">'+icon(d.icon,19)+'</span>'}
function renderLibrary(){const query=$('nodeSearch').value.trim().toLowerCase();$('nodeLibrary').innerHTML=['Core','AI','Logic','Tools'].map(cat=>{let items=Object.entries(TYPES).filter(([k,t])=>t.category===cat&&[k,t.label,t.description].join(' ').toLowerCase().includes(query));return items.length?'<div class="library-section">'+cat+' <span>'+items.length+'</span></div>'+items.map(([k,t])=>'<div class="library-node" role="button" tabindex="0" draggable="true" data-type="'+k+'">'+nodeIcon(k)+'<div class="lib-info"><strong>'+t.label+'</strong><small>'+esc(t.description)+'</small></div><span class="drag-dots">⠿</span></div>').join(''):''}).join('')||'<p class="field-hint">No matching nodes.</p>';all('.library-node').forEach(el=>{el.addEventListener('dragstart',e=>{e.dataTransfer.setData('agentforge/type',el.dataset.type);e.dataTransfer.effectAllowed='copy'});el.addEventListener('click',()=>addNode(el.dataset.type));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();addNode(el.dataset.type)}})})}
function latest(id){return [...events].reverse().find(e=>e.id===id&&e.status!=='tool')}
function summary(n){let c=n.config;switch(n.type){case'input':return ['Input text',c.prompt];case'prompt':return ['Template',c.template];case'agent':return opts.mode==='online'?['Online AI',hostedModel]:opts.mode==='demo'?['Agent tools',c.tools&&c.tools!=='off'?c.tools+' · demo':'Simulated output']:['Model',opts.mode==='ollama'?(c.ollamaModel||opts.ollamaModel):c.model||'Not configured'];case'condition':return ['Rule',c.operator+' “'+c.value+'”'];case'transform':return ['Operation',c.operation];case'memory':return ['Memory key',c.key+' · '+c.operation];case'merge':return ['Format',c.format];case'search':return ['Search',c.provider+' · '+c.query];case'api':return ['Endpoint',c.method+' '+c.url];default:return ['Output',c.title]}}
function renderNodes(){
 $('nodes').innerHTML=graph.nodes.map(n=>{const d=TYPES[n.type],s=latest(n.id)?.status||'idle',[label,detail]=summary(n);return '<article class="graph-node '+(n.id===selected?'selected ':'')+s+'" data-id="'+esc(n.id)+'" style="left:'+n.x+'px;top:'+n.y+'px" tabindex="0" aria-label="'+esc(n.title)+' node">'+(n.type!=='input'?'<button class="port input" aria-label="Connect to '+esc(n.title)+'" title="Input port" data-port="in"></button>':'')+(n.type==='output'?'':n.type==='condition'?'<button class="port output true" title="True branch" data-port="true" aria-label="True output"></button><button class="port output false" title="False branch" data-port="false" aria-label="False output"></button><span class="port-label true">T</span><span class="port-label false">F</span>':'<button class="port output" title="Connect from '+esc(n.title)+'" data-port="out" aria-label="Output port"></button>')+'<div class="node-header">'+nodeIcon(n.type)+'<div><strong>'+esc(n.title)+'</strong><small>'+d.label+'</small></div><span class="node-menu">⋮</span></div><div class="node-body"><div class="node-preview-label">'+label+'</div><div class="node-preview">'+esc(detail)+'</div></div><div class="node-footer"><strong><span class="node-footer-dot"></span><span class="node-status">'+({idle:'Ready',running:'Running',success:'Complete',skipped:'Skipped',error:'Failed'}[s]||s)+'</span></strong><span>'+ (n.type==='agent'?'LLM':n.type==='condition'?'Logic':'Step')+'</span></div></article>'}).join('');
 all('.graph-node').forEach(el=>{el.addEventListener('pointerdown',e=>{if(e.target.closest('.port')||e.button!==0||panMode||spaceDown||runController)return;e.stopPropagation();const id=el.dataset.id;selected=id;renderInspector();all('.graph-node').forEach(b=>b.classList.toggle('selected',b===el));const n=graph.nodes.find(n=>n.id===id);drag={type:'node',id,el,startX:e.clientX,startY:e.clientY,x:n.x,y:n.y,changed:false};el.setPointerCapture(e.pointerId)});el.addEventListener('keydown',e=>{if(e.target!==el)return;
 const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
 if(e.key==='Enter'||Object.hasOwn(directions,e.key)){
   if(runController||drag)return;
   e.preventDefault();selected=el.dataset.id;
   if(e.key!=='Enter'){
     const [x,y]=directions[e.key],step=e.shiftKey?40:10;
     const node=graph.nodes.find(n=>n.id===selected);
     if(!e.repeat)remember();
     node.x+=step*x;node.y+=step*y;persist();
   }
   render();all('.graph-node').find(b=>b.dataset.id===selected)?.focus({preventScroll:true});
 }});all('.port',el).forEach(p=>{p.addEventListener('pointerdown',e=>e.stopPropagation());p.addEventListener('click',e=>{e.stopPropagation();portClick(el.dataset.id,p.dataset.port)})})});
 $('emptyState').hidden=graph.nodes.length!==0;drawEdges();applyView()
}
function portPoint(id,port){const n=graph.nodes.find(n=>n.id===id);if(!n)return null;const el=all('.graph-node').find(e=>e.dataset.id===id);const h=el?.offsetHeight||135;return {x:n.x+(port==='in'?0:216),y:n.y+h*(port==='true'?.4:port==='false'?.68:.5)}}
function curve(a,b){const dx=Math.max(60,Math.abs(b.x-a.x)*.48);return 'M '+a.x+' '+a.y+' C '+(a.x+dx)+' '+a.y+', '+(b.x-dx)+' '+b.y+', '+b.x+' '+b.y}
function drawEdges(){let svg=$('connections');svg.innerHTML=graph.edges.map((e,i)=>{const a=portPoint(e.from,e.port),b=portPoint(e.to,'in');const end=latest(e.to)?.status;const anim=latest(e.from)?.status==='success'?(end==='running'?'edge-running':end==='success'?'done':''):'';return a&&b?'<path class="edge '+e.port+' '+anim+'" data-edge="'+i+'" d="'+curve(a,b)+'"><title>Click to remove connection</title></path>':''}).join('');if(connecting&&previewEvent){const rect=$('canvas').getBoundingClientRect(),a=portPoint(connecting.from,connecting.port),b={x:(previewEvent.clientX-rect.left-pan.x)/zoom,y:(previewEvent.clientY-rect.top-pan.y)/zoom};if(a)svg.insertAdjacentHTML('beforeend','<path d="'+curve(a,b)+'" fill="none" stroke="#bda7fa" stroke-width="2" stroke-dasharray="6 5"/>')}all('.edge',svg).forEach(el=>el.addEventListener('click',e=>{e.stopPropagation();pushChange(()=>graph.edges.splice(+el.dataset.edge,1));toast('Connection removed')}));drawMiniMap()}
function applyView(){$('viewport').style.transform='translate('+pan.x+'px,'+pan.y+'px) scale('+zoom+')';$('zoomText').textContent=Math.round(zoom*100)+'%';$('canvas').style.backgroundSize=(22*zoom)+'px '+(22*zoom)+'px';$('canvas').style.backgroundPosition=pan.x+'px '+pan.y+'px';drawMiniMap()}
function fit(){const c=$('canvas');if(!graph.nodes.length){zoom=1;pan={x:0,y:0};applyView();return}const minX=Math.min(...graph.nodes.map(n=>n.x)),minY=Math.min(...graph.nodes.map(n=>n.y)),maxX=Math.max(...graph.nodes.map(n=>n.x+216)),maxY=Math.max(...graph.nodes.map(n=>n.y+150));zoom=Math.min(1.1,Math.max(.25,Math.min((c.clientWidth-56)/(maxX-minX),(c.clientHeight-90)/(maxY-minY))));pan={x:(c.clientWidth-(maxX-minX)*zoom)/2-minX*zoom,y:(c.clientHeight-(maxY-minY)*zoom)/2-minY*zoom};applyView()}
function setZoom(next,cx=$('canvas').clientWidth/2,cy=$('canvas').clientHeight/2){next=Math.max(.25,Math.min(1.8,next));pan.x=cx-(cx-pan.x)*next/zoom;pan.y=cy-(cy-pan.y)*next/zoom;zoom=next;applyView()}
let miniView;
function drawMiniMap(){const canvas=$('minimap'),ctx=canvas.getContext('2d');if(!ctx)return;const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);if(!graph.nodes.length)return;const minX=Math.min(...graph.nodes.map(n=>n.x),-pan.x/zoom),minY=Math.min(...graph.nodes.map(n=>n.y),-pan.y/zoom),maxX=Math.max(...graph.nodes.map(n=>n.x+216),($('canvas').clientWidth-pan.x)/zoom),maxY=Math.max(...graph.nodes.map(n=>n.y+150),($('canvas').clientHeight-pan.y)/zoom);let scale=Math.min((w-12)/Math.max(maxX-minX,10),(h-12)/Math.max(maxY-minY,10));miniView={minX,minY,scale};let x=v=>6+(v-minX)*scale,y=v=>6+(v-minY)*scale;ctx.strokeStyle='#9e93c8';ctx.globalAlpha=.5;for(const e of graph.edges){let a=portPoint(e.from,e.port),b=portPoint(e.to,'in');if(!a||!b)continue;ctx.beginPath();ctx.moveTo(x(a.x),y(a.y));ctx.lineTo(x(b.x),y(b.y));ctx.stroke()}ctx.globalAlpha=1;for(const n of graph.nodes){ctx.fillStyle=n.id===selected?'#b29af0':'#555c73';ctx.fillRect(x(n.x),y(n.y),216*scale,130*scale)}ctx.strokeStyle='#a9a2bd';ctx.setLineDash([3,2]);ctx.strokeRect(x(-pan.x/zoom),y(-pan.y/zoom),$('canvas').clientWidth/zoom*scale,$('canvas').clientHeight/zoom*scale);ctx.setLineDash([])}
$('minimap').onclick=e=>{
 if(!miniView||!graph.nodes.length)return;
 const r=e.currentTarget.getBoundingClientRect(),area=$('canvas');
 const {minX,minY,scale}=miniView;
 const x=minX+((e.clientX-r.left)*e.currentTarget.width/r.width-6)/scale;
 const y=minY+((e.clientY-r.top)*e.currentTarget.height/r.height-6)/scale;
 pan={x:area.clientWidth/2-x*zoom,y:area.clientHeight/2-y*zoom};
 applyView();
};
let layoutTimer;
function tidyCanvas(){
 if(runController||drag||activeView!=='editor')return;
 if(!graph.nodes.length)return toast('Add nodes to arrange them.');
 const next=arrange(graph);
 if(next.every((n,i)=>n.x===graph.nodes[i].x&&n.y===graph.nodes[i].y)){fit();return;}
 cancelConnect();
 const area=$('canvas');
 remember();
 graph.nodes.forEach((n,i)=>{n.x=next[i].x;n.y=next[i].y});
 area.classList.add('arranging');
 for(const el of all('.graph-node',area)){
   const n=graph.nodes.find(node=>node.id===el.dataset.id);
   if(n){el.style.left=n.x+'px';el.style.top=n.y+'px'}
 }
 fit();drawEdges();persist();updateButtons();
 clearTimeout(layoutTimer);
 layoutTimer=setTimeout(()=>area.classList.remove('arranging'),480);
 toast('Nodes arranged · Undo to restore positions');
}
$('arrangeBtn').onclick=tidyCanvas;
function addNode(type,pos){if(!Object.hasOwn(TYPES,type))return;if(activeView!=='editor')setView('editor');const rect=$('canvas').getBoundingClientRect();let x=pos?(pos.x-rect.left-pan.x)/zoom-108:(rect.width*.5-pan.x)/zoom-108;let y=pos?(pos.y-rect.top-pan.y)/zoom-55:(rect.height*.5-pan.y)/zoom-55;if(!pos){const collision=(px,py)=>graph.nodes.some(n=>px<n.x+234&&px+234>n.x&&py<n.y+170&&py+170>n.y);if(collision(x,y)){const candidates=[[0,-185],[0,185],[-245,-185],[245,-185],[-245,185],[245,185],[-245,0],[245,0],[0,-370],[0,370]];const place=candidates.find(([dx,dy])=>!collision(x+dx,y+dy));if(place){x+=place[0];y+=place[1]}}}const id=crypto.randomUUID?.()||'node-'+Date.now()+Math.random();pushChange(()=>{const count=graph.nodes.filter(n=>Math.abs(n.x-x)<25&&Math.abs(n.y-y)<25).length;graph.nodes.push({id,type,title:TYPES[type].label,x:Math.round(x+count*30),y:Math.round(y+count*30),config:copy(TYPES[type].defaults)});selected=id});hideSheets();if(innerWidth<=850)fit();toast(TYPES[type].label+' added');}
function cancelConnect(){connecting=null;previewEvent=null;$('connectHint').hidden=true;all('.port').forEach(p=>p.classList.remove('connecting'));drawEdges()}
function portClick(id,port){if(runController)return;if(port!=='in'){cancelConnect();connecting={from:id,port};$('connectHint').hidden=false;all('.graph-node').find(n=>n.dataset.id===id)?.querySelector('[data-port="'+port+'"]')?.classList.add('connecting');return}if(!connecting){toast('Choose an output port first.');return}const e={...connecting,to:id};try{validate({...graph,edges:[...graph.edges,e]});pushChange(()=>graph.edges.push(e));toast('Nodes connected')}catch(err){toast(err.message)}cancelConnect()}
const field=(name,label,value,kind='text',options=[],hint='')=>'<div class="field"><label for="field-'+name+'">'+label+'</label>'+(kind==='textarea'?'<textarea id="field-'+name+'" data-field="'+name+'">'+esc(value)+'</textarea>':kind==='select'?'<select id="field-'+name+'" data-field="'+name+'">'+options.map(v=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>':kind==='range'?'<input type="range" min="0" max="2" step=".1" value="'+esc(value)+'" id="field-'+name+'" data-field="'+name+'"><span class="field-hint" id="rangeValue">'+esc(value)+'</span>':'<input id="field-'+name+'" data-field="'+name+'" value="'+esc(value)+'">')+(hint?'<span class="field-hint">'+esc(hint)+'</span>':'')+'</div>';
function renderInspector(){const n=graph.nodes.find(n=>n.id===selected);if(!n){$('inspector').innerHTML='<div class="no-selection">'+icon('cursor',32)+'<h3>No node selected</h3><p>Select a node on the canvas to configure its settings.</p></div>';return}
const d=TYPES[n.type],c=n.config;let fields=field('title','Node name',n.title);
if(n.type==='input')fields+=field('prompt','Default input',c.prompt,'textarea',[],'Used when this workflow starts.');
if(n.type==='prompt')fields+=field('template','Prompt template',c.template,'textarea',[],'Use {{input}} to reference the previous node.');
if(n.type==='agent'){
  if(['demo','online'].includes(opts.mode)){
    fields+='<button class="model-panel '+(opts.mode==='online'?'enabled':'')+'" id="modelPanel">'+icon('spark',18)+'<span><strong>'+(opts.mode==='online'?hostedModel:'Try online AI')+'</strong><small>'+(opts.mode==='online'?'Live · change mode':'Connect OpenRouter Free')+'</small></span>'+icon('chevron',14)+'</button>';
    fields+=field('tools','Agent tools',c.tools||'off','select',toolSets,'Up to 3 calls in online mode. Demo supports basic math and India time.');
  }else fields+=(opts.mode==='ollama'?field('ollamaModel','Ollama model',c.ollamaModel||opts.ollamaModel,'text',[],'Enter a model downloaded in Ollama.'):field('model','Model identifier',c.model,'text',[],'Use a model supported by your provider.'));
  fields+=field('system','System instructions',c.system,'textarea')+field('temperature','Temperature',c.temperature,'range',[],'Lower is more focused; higher is more creative.');
}
if(n.type==='condition')fields+=field('operator','Condition',c.operator,'select',['contains','equals','not contains'])+field('value','Match value',c.value,'text',[],'Comparison is case-insensitive.');
if(n.type==='transform')fields+=field('operation','Operation',c.operation,'select',['uppercase','lowercase','trim','prefix'])+(c.operation==='prefix'?field('prefix','Prefix',c.prefix):'');
if(n.type==='memory')fields+=field('key','Memory key',c.key,'text',[],'Shared across workflows in this browser.')+field('operation','Operation',c.operation,'select',['recall and remember','recall','remember']);
if(n.type==='merge')fields+=field('format','Merge format',c.format,'select',['labeled','plain','json'])+field('separator','Separator',c.separator,'textarea');
if(n.type==='search')fields+=field('provider','Search provider',c.provider,'select',['wikipedia','brave'])+field('query','Query template',c.query,'textarea',[],'{{input}} inserts the preceding output. Wikipedia is free; Brave requires a local API key.')+field('limit','Result count',c.limit,'select',['1','2','3','4','5']);
if(n.type==='api')fields+=field('url','HTTPS URL',c.url,'text')+field('method','Method',c.method,'select',['GET','POST'])+(c.method==='POST'?field('body','Request body',c.body,'textarea',[],'{{input}} inserts incoming text.'):'')+field('path','JSON response path',c.path,'text',[],'Optional dotted path. Endpoint must allow browser CORS.');
if(n.type==='output')fields+=field('titleOutput','Output title',c.title);
const relations=graph.edges.map((e,i)=>({...e,index:i})).filter(e=>e.from===n.id||e.to===n.id);
$('inspector').innerHTML='<div class="node-overview">'+nodeIcon(n.type)+'<div><strong>'+esc(n.title)+'</strong><small>'+d.label+' node</small></div></div><p class="inspector-desc">'+esc(d.description)+'</p><div class="inspector-section-title">Configuration</div>'+fields+'<div class="field-divider"></div><div class="inspector-section-title">Connections <span class="count">'+relations.length+'</span></div><div class="connection-list">'+(relations.length?relations.map(e=>{let outgoing=e.from===n.id,neighbor=graph.nodes.find(m=>m.id===(outgoing?e.to:e.from));return '<div class="connection-item">'+icon('link',13)+' '+(outgoing?'To ':'From ')+esc(neighbor?.title)+'<button class="icon-button" data-remove-edge="'+e.index+'" title="Remove connection">'+icon('x',14)+'</button></div>'}).join(''):'<span class="field-hint">No connections yet.</span>')+'</div><div class="field-divider"></div><button id="duplicateNode" class="button ghost full">'+icon('copy')+' Duplicate node</button><button id="deleteNode" class="button ghost full danger" style="margin-top:8px">'+icon('trash')+' Delete node</button>';
 if($('modelPanel'))$('modelPanel').onclick=onlineSettings;
 all('[data-field]',$('inspector')).forEach(el=>{if(runController)el.disabled=true;el.addEventListener('input',()=>{if(el.type==='range')$('rangeValue').textContent=el.value});el.addEventListener('change',()=>{const key=el.dataset.field;pushChange(()=>{if(key==='title')n.title=el.value.trim()||d.label;else if(key==='titleOutput')n.config.title=el.value;else n.config[key]=el.type==='range'?Number(el.value):el.value})})});
 all('[data-remove-edge]').forEach(el=>el.onclick=()=>pushChange(()=>graph.edges.splice(Number(el.dataset.removeEdge),1)));
 $('deleteNode').onclick=()=>deleteSelected();$('duplicateNode').onclick=()=>pushChange(()=>{let id=crypto.randomUUID?.()||'node-'+Date.now();graph.nodes.push({...copy(n),id,x:n.x+35,y:n.y+35,title:n.title+' copy'});selected=id})
}
function deleteSelected(){hideSheets();if(!selected)return;const id=selected;pushChange(()=>{graph.edges=graph.edges.filter(e=>e.from!==id&&e.to!==id);graph.nodes=graph.nodes.filter(n=>n.id!==id);selected=null});cancelConnect()}
function render(){ dashboard?.render();$('workflowName').textContent=graph.name||'Untitled workflow';$('canvasName').textContent=graph.name||'Untitled workflow';$('nodeCount').textContent=graph.nodes.length+' node'+(graph.nodes.length===1?'':'s');$('onlineBtn').classList.toggle('enabled',opts.mode==='online');$('onlineLabel').textContent=opts.mode==='online'?'AI online':'Try online AI';$('modeLabel').textContent=opts.mode==='online'?hostedModel+' · Online':opts.mode==='ollama'?'Ollama · local AI':opts.mode==='live'?'Live model mode':'Demo mode';$('historyCount').textContent=history.length;renderNodes();renderInspector();updateButtons();if(activeView==='history')renderHistory();if(activeView==='playground')renderPlayground();$('memoryCount').textContent=Object.keys(memory).length;}
function openModal(title,content){pro?.cancel();hideSheets();$('modalTitle').textContent=title;$('modalBody').innerHTML=content;$('modal').hidden=false;icons($('modal'));requestAnimationFrame(()=>$('modal').querySelector('input,button:not([data-close-modal])')?.focus())}
function closeModal(){pro?.cancel();$('modal').hidden=true}
function confirmModal(title,message,onConfirm){openModal(title,'<p>'+esc(message)+'</p><div class="modal-actions"><button class="button ghost" data-close-modal>Cancel</button><button class="button primary" id="confirmAction">Continue</button></div>');$('confirmAction').onclick=()=>{closeModal();onConfirm()}}
function changeTemplate(name){
 if(name==='blank'){closeModal();workflowDialog();return}
 switchGraph({type:'create',graph:template(name)});
}
function openMemory(){openModal('Workflow memory','<p>Memory is stored only in this browser. Workflows can recall it by key.</p><div class="memory-list">'+(Object.entries(memory).map(([key,entries],i)=>'<details class="memory-item"><summary>'+esc(key)+' <span class="count">'+entries.length+'</span></summary><div>'+entries.map(x=>'<pre>'+esc(x)+'</pre>').join('')+'</div><button class="button ghost danger" data-memory-delete="'+i+'">Delete key</button></details>').join('')||'<p>No saved memory yet. Try the Memory assistant template.</p>')+'</div><div class="modal-actions"><button class="button ghost" data-close-modal>Close</button><button class="button ghost danger" id="clearMemory">Clear all</button></div>');all('[data-memory-delete]').forEach(b=>b.onclick=()=>{if(runController)return toast('Stop the current run first.');const key=Object.keys(memory)[Number(b.dataset.memoryDelete)];delete memory[key];save('agentforge-memory-v2',memory);render();openMemory()});$('clearMemory').onclick=()=>{if(runController)return toast('Stop the current run first.');confirmModal('Clear memory?','This deletes all remembered context in this browser.',()=>{memory={};save('agentforge-memory-v2',memory);render();toast('Memory cleared')})}}
function onlineSettings(){
 
 if(runController||playController)return toast('Stop the active run before changing providers.');
 if(connected()){
   openModal('Online AI is on','<p>Connected to OpenRouter Free for this tab. The model may change between requests.</p><p>Disconnecting clears this tab’s key and chat. You can revoke the key in <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">OpenRouter settings</a>.</p><div class="modal-actions"><button class="button ghost" data-close-modal>Close</button><button class="button primary" id="disableOnline">Disconnect</button></div>');
   $('disableOnline').onclick=()=>{disconnect();verified=false;opts.mode='demo';chat=[];closeModal();render();toast('Disconnected. Demo mode is on.')};
   return;
 }
 openModal('Connect online AI','<div class="provider-card">'+nodeIcon('agent')+'<div><strong>OpenRouter Free</strong><small>Free models only · No paid fallback</small></div></div><p>Sign in to OpenRouter and approve a temporary key for AgentForge. We suggest a one-hour expiry. The key stays in this tab’s memory and is cleared on reload. Model availability and account limits vary.</p><p class="privacy-note"><strong>Use public information only.</strong> OpenRouter and its selected provider receive your prompts, agent instructions, tool results and any recalled context. Providers may retain this data. Wikipedia receives search terms only when enabled.</p><p>Connecting reloads the page and clears the Playground chat and any open PDF. The workflow stays in this browser.</p><div class="modal-actions"><button class="button ghost" data-close-modal>Cancel</button><button class="button primary" id="enableOnline">'+icon('link')+' Connect OpenRouter</button></div>');
 $('enableOnline').onclick=async()=>{
   if(!persist())return toast('Save or export your workflow before leaving.');
   try{location.assign(await authorizationUrl(location.href,sessionStorage,$('dashboard').hidden?activeView:'overview'))}
   catch{toast('Enable browser storage and HTTPS to connect.')}
 };
}
async function finishConnection(){
 const params=new URLSearchParams(location.search);
 if(!params.has('code')&&!params.has('error'))return;
 window.history.replaceState(null,'',location.pathname+'#workspace');
 openModal('Connecting to OpenRouter','<p>Checking the connection for this tab…</p>');
 try{
   const view=await finishAuthorization(params,sessionStorage);
   opts.mode='online';verified=false;chat=[];closeModal();if(view==='overview'){dashboard.show();checkConnection()}else openStudio(view);
   toast('Online AI connected for this tab');
 }catch(error){
   openModal('Connection incomplete','<p>'+esc(error instanceof AgentError?error.message:'Could not connect. Please try again.')+'</p><div class="modal-actions"><button class="button ghost" data-close-modal>Close</button><button class="button primary" id="retryConnection">Try again</button></div>');
   $('retryConnection').onclick=onlineSettings;
 }
}
$('onlineBtn').onclick=onlineSettings;
$('playMode').onclick=onlineSettings;
function openTemplates(){openModal('Workflow templates','<p>Each template opens as a new workflow.</p>'+recipes.map(r=>'<button class="template-card" data-template="'+r.id+'"><span class="node-icon violet">'+icon(r.icon,19)+'</span><div><strong>'+r.title+'</strong><span>'+r.description+'</span></div></button>').join('')+'<button class="template-card" data-template="autonomous">'+nodeIcon('agent')+'<div><strong>Tool assistant</strong><span>Try a calculator and clock with or without AI.</span></div></button><button class="template-card" data-template="assistant">'+nodeIcon('agent')+'<div><strong>Research assistant</strong><span>Input → Prompt → AI Agent → Output</span></div></button><button class="template-card" data-template="classifier">'+nodeIcon('condition')+'<div><strong>Intent router</strong><span>Branch requests using a text condition.</span></div></button><button class="template-card" data-template="team">'+nodeIcon('merge')+'<div><strong>Multi-agent team</strong><span>Two perspectives, one synthesized answer.</span></div></button><button class="template-card" data-template="memory">'+nodeIcon('memory')+'<div><strong>Memory assistant</strong><span>Recall and remember conversation context.</span></div></button><button class="template-card" data-template="research">'+nodeIcon('search')+'<div><strong>Web research</strong><span>Retrieve sources, then summarize.</span></div></button><button class="template-card" data-template="api">'+nodeIcon('api')+'<div><strong>API explorer</strong><span>Fetch GitHub repository data.</span></div></button><button class="template-card" data-template="blank">'+nodeIcon('input')+'<div><strong>Blank workflow</strong><span>Build from scratch.</span></div></button>');all('[data-template]').forEach(b=>b.onclick=()=>changeTemplate(b.dataset.template))}
function traceHTML(tool){
 const label=toolName(tool.name);
 if(tool.status==='running')return '<div class="tool-pending">'+icon('settings',13)+' Using '+esc(label)+'…</div>';
 return '<details class="tool-result '+(tool.status==='error'?'failed':'')+'"><summary>'+icon(tool.status==='error'?'x':'check',15)+'<strong>'+esc(label)+'</strong><span>'+esc(String(tool.result).split('\n')[0].slice(0,110))+'</span>'+icon('chevron',13)+'</summary><pre>'+esc(tool.result)+'</pre></details>';
}
function pauseAt(info){
 paused=info;status='Paused';selected=info.id;
 $('console').classList.remove('collapsed');$('stepBar').hidden=false;
 $('stepIndex').textContent='Step '+info.position+' of '+info.total+' · Before execution';
 $('stepName').textContent=info.title;
 $('nextBtn').textContent=info.position===info.total?'Finish':'Next step';
 setConsole('output');render();renderConsole();
 const n=graph.nodes.find(n=>n.id===info.id);
 if(n){
   const canvas=$('canvas');
   pan={x:canvas.clientWidth/2-(n.x+108)*zoom,y:canvas.clientHeight/2-(n.y+80)*zoom};applyView();
 }
}
function clearPause(){
 paused=null;$('stepBar').hidden=true;
}
function advance(all){
 if(!paused||!debuggerGate)return;
 clearPause();status='Running';debuggerGate.resume(all);
}
$('resumeBtn').onclick=()=>advance(true);
$('nextBtn').onclick=()=>advance(false);
function renderConsole(){
 $('runStatus').textContent=status;$('runStatus').className='run-status '+(status==='Completed'?'success':status==='Failed'?'error':status==='Running'?'running':'');$('logCount').textContent=events.length;
 const el=$('consoleContent');if(consoleTab==='logs'){el.innerHTML=events.length?events.map(e=>e.tool?traceHTML(e.tool):'<div class="log-row"><span>'+new Date(e.time).toLocaleTimeString()+'</span><span class="log-status '+e.status+'">'+esc(e.status.toUpperCase())+'</span><span>'+esc(graph.nodes.find(n=>n.id===e.id)?.title||e.id)+(e.error?' — '+esc(e.error):'')+'</span></div>').join(''):'<span class="console-empty-icon">'+icon('list',25)+'</span><p>No execution logs yet.</p>'}
 else if(paused)el.innerHTML='<div class="result-block"><header>'+icon('step')+' Incoming value · '+esc(paused.title)+'</header><pre>'+esc(paused.input||'(empty)')+'</pre></div>';
 else if(runError)el.innerHTML='<div class="result-block"><header style="color:#ff9d9d">'+icon('x')+' Execution failed</header><pre>'+esc(runError)+'</pre></div>';
 else if(outputs.length)el.innerHTML=outputs.map(o=>'<div class="result-block"><header>'+icon('check')+' '+esc(o.title)+'</header><pre>'+esc(o.value)+'</pre></div>').join('');
 else if(status==='Running'&&streamedText)el.innerHTML='<div class="result-block"><header>'+icon('spark')+' '+esc(streamedNode)+' <span class="stream-indicator">Streaming</span></header><pre>'+esc(streamedText)+'<span class="stream-cursor">▍</span></pre></div>';
 else if(status==='Running')el.innerHTML='<span class="console-empty-icon">'+icon('spark',25)+'</span><p>Executing workflow…</p>';
 else if(status==='Completed')el.innerHTML='<span class="console-empty-icon">'+icon('check',25)+'</span><p>Workflow completed without an active Output node.</p>';
 else el.innerHTML='<span class="console-empty-icon">'+icon('terminal',25)+'</span><p>Run your workflow to see results here.</p><button class="text-button" id="quickRun">Run now <span>↵</span></button>';
 if(consoleTab==='output'&&!paused){
   const traces=events.filter(e=>e.tool&&e.tool.status!=='running').map(e=>traceHTML(e.tool));
   if(status==='Running'&&events.at(-1)?.tool?.status==='running')traces.push(traceHTML(events.at(-1).tool));
   if(traces.length)el.insertAdjacentHTML('afterbegin','<div class="tool-results">'+traces.join('')+'</div>');
 }
 $('quickRun')?.addEventListener('click',runWorkflow);if(status==='Running')el.scrollTop=el.scrollHeight;
}
function renderHistory(){$('historyCount').textContent=history.length;$('historyList').innerHTML=history.length?history.map((h,i)=>'<div class="history-run '+(h.status==='Completed'?'good':'bad')+'" role="button" tabindex="0" data-run="'+i+'"><div><strong>'+esc(h.name)+'</strong><p>'+new Date(h.time).toLocaleString()+' · '+esc(h.mode)+' · '+h.events.length+' events</p></div><span class="run-status">'+esc(h.status)+'</span></div>').join(''):'<div class="history-empty">'+icon('clock',40)+'<p>No runs yet. Execute a workflow to get started.</p></div>';all('[data-run]').forEach(el=>{const open=()=>{if(runController)return toast('Stop the running workflow first.');const h=history[Number(el.dataset.run)];events=h.events;outputs=h.outputs;runError=h.error;status=h.status;renderConsole();$('console').classList.remove('collapsed');toast('Loaded run results')};el.onclick=open;el.onkeydown=e=>{if(e.key==='Enter')open()}})}
async function provider(args,connection=opts){
 if(connection.mode==="online")return onlineAgent(args);
 let url;try{url=new URL(connection.endpoint)}catch{throw Error('Invalid API endpoint.')}
 if(!['https:','http:'].includes(url.protocol))throw Error('Use an HTTP or HTTPS endpoint.');
 const streaming=url.origin===location.origin&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&url.pathname==='/api/chat';
 if(streaming)url.pathname='/api/chat/stream';
 const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider:connection.mode==='ollama'?'ollama':'openai',model:connection.mode==='ollama'?(args.ollamaModel||connection.ollamaModel):args.model,system:args.system,prompt:args.prompt,temperature:args.temperature}),signal:args.signal});
 if(!response.ok){let body;try{body=await response.json()}catch{}throw Error(body?.error||'Model API returned '+response.status)}
 if(!streaming){const data=await response.json();if(typeof data.text!=='string')throw Error('Expected a JSON response containing text.');args.onDelta?.(data.text);return data.text}
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',result='',complete=false;
 try{while(!complete){const {done,value}=await reader.read();buffer+=done?decoder.decode():decoder.decode(value,{stream:true});const lines=buffer.split('\n');buffer=lines.pop();if(done&&buffer)lines.push(buffer);
 for(const line of lines){if(!line.trim())continue;const record=JSON.parse(line);if(record.error)throw Error(record.error);if(typeof record.delta==='string'){result+=record.delta;args.onDelta?.(record.delta)}if(record.done)complete=true}
 if(done)break;
 }}finally{await reader.cancel().catch(()=>{})}
 if(!complete)throw Error('Model stream ended unexpectedly.');return result;
}
async function searchAdapter(args){
 if(args.provider==='wikipedia')return wikipediaSearch(args);
 if(args.provider!=='brave')throw Error('Unknown search provider.');
 if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname))throw Error('Brave Search requires the local server. Select Wikipedia for the public demo.');
 const response=await fetch('/api/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:args.query,limit:args.limit}),signal:args.signal});
 const data=await response.json();if(!response.ok)throw Error(data.error||'Search failed.');return data.text;
}
async function runWorkflow(approved=false,debug=false){
 if(runController){runController.abort();return}
 if(playController){toast('Stop the playground response first.');return}
 if(!graph.nodes.some(n=>n.type==='input')){toast('Add an Input node to start.');return}
 if(approved!==true&&approved!=='reviewed'&&opts.mode!=='demo'&&graph.nodes.some(n=>n.config.reviewPersonalData===true)){
   return confirmModal('Review résumé details','Remove contact details and private information before running. The model will receive your input. Workflow text and run history are saved in this browser.',()=>runWorkflow('reviewed',debug));
 }
 const tools=graph.nodes.filter(n=>['search','api'].includes(n.type)||usesWiki(n));
 if(opts.mode==='online'&&graph.nodes.filter(n=>n.type==='agent').length>6)return toast('Online workflows support up to six agent nodes.');
 if(tools.length&&approved!==true){const destinations=tools.map(n=>n.type==='agent'?'Wikipedia (automatic lookup)':n.type==='search'?(n.config.provider==='brave'?'Brave Search':'Wikipedia'):(n.config.method||'GET')+' '+(n.config.url||'')).join('; ');confirmModal('Run external tools?','The workflow can send node inputs to external services: '+destinations+'. Only proceed if you trust these destinations and the input contains no secrets.',()=>runWorkflow(true,debug));return}
 runController=new AbortController();const started=Date.now();events=[];outputs=[];runError='';streamedText='';streamedNode='';status='Running';
 if(activeView!=='editor')setView('editor');
 hideSheets();cancelConnect();
 debuggerGate=debug?stepGate(runController.signal,pauseAt):null;
 $('debugBtn').disabled=true;$('generateBtn').disabled=true;
 $('console').classList.remove('collapsed');$('runBtn').innerHTML=icon('stop')+' Stop';$('runBtn').ariaLabel='Stop run';setConsole('output');render();const snapshot=copy(graph),connection=copy(opts);
 try{const result=await execute(snapshot,{beforeStep:debuggerGate?.beforeStep,mode:connection.mode==='demo'?'demo':'live',agent:args=>provider(args,connection),search:searchAdapter,api:requestAPI,memory,signal:runController.signal,stepDelay:connection.mode==='demo'?180:0,demoStreaming:connection.mode==='demo',onChunk:({id,delta})=>{const title=snapshot.nodes.find(n=>n.id===id)?.title||id;if(streamedNode!==title){streamedNode=title;streamedText=''}streamedText+=delta;if(!streamPaint)streamPaint=requestAnimationFrame(()=>{streamPaint=0;if(runController&&consoleTab==='output')renderConsole()})},onEvent:e=>{events.push(e);renderNodes();renderConsole()}});outputs=result.outputs;memory=result.memory;if(!save('agentforge-memory-v2',memory))toast('Memory could not be saved.');status='Completed';}
 catch(err){runError=runController.signal.aborted?'Run cancelled.':err.message;status=runController.signal.aborted?'Cancelled':'Failed'}
 const wasDebugging=!!debuggerGate;clearPause();debuggerGate=null;
 $('debugBtn').disabled=false;$('generateBtn').disabled=false;
 history.unshift({workflowId:book.active,duration:Date.now()-started,name:snapshot.name,time:new Date(started).toISOString(),status,mode:connection.mode,events:copy(events),outputs:copy(outputs),error:runError});history=history.slice(0,30);save('agentforge-history-v1',history);runController=null;$('runBtn').innerHTML=icon('play')+' Run<span class="run-suffix"> workflow</span> <kbd>⌘↵</kbd>';$('runBtn').ariaLabel='Run workflow';setConsole('output');render();if(wasDebugging)requestAnimationFrame(fit);toast(status==='Completed'?'Workflow completed':status)
}
function usesWiki(n){return opts.mode==='online'&&n?.type==='agent'&&n.config.tools===toolSets[2]}
function renderPlayground(){
 const select=$('playAgent'),selectedId=select.value,agents=graph.nodes.filter(n=>n.type==='agent');
 select.innerHTML=agents.map(n=>'<option value="'+esc(n.id)+'">'+esc(n.title)+'</option>').join('');
 if(agents.some(n=>n.id===selectedId))select.value=selectedId;
 const active=agents.find(n=>n.id===select.value);
 $('playTools').hidden=!active||opts.mode!=='online';
 $('playTools').textContent='Agent tools · '+(active?.config.tools||'off');
 $('playMode').classList.toggle('enabled',opts.mode==='online');
 $('playMode').textContent=opts.mode==='online'?'Online · OpenRouter':opts.mode==='demo'?'Demo · Try online AI':opts.mode==='ollama'?'Local Ollama':'Live provider';
 $('playSend').disabled=!agents.length&&!playController;select.disabled=!!playController;$('playClear').disabled=!!playController;
 const box=$('playMessages');box.innerHTML=chat.length?chat.map(m=>'<div class="play-message '+m.role+'"><span class="message-avatar">'+icon(m.role==='user'?'text':'spark',17)+'</span><div><strong>'+esc(m.name)+'</strong>'+(m.traces||[]).map(traceHTML).join('')+'<pre>'+esc(m.text)+(m.streaming?'<span class="stream-cursor">▍</span>':'')+'</pre></div></div>').join(''):'<div class="play-welcome">'+icon('spark',40)+'<h3>Start a conversation</h3><p>'+(agents.length?'Send a message to try the selected agent.':'Add an AI Agent node to your workflow first.')+'</p></div>';box.scrollTop=box.scrollHeight;
}
$('playAgent').onchange=()=>{renderPlayground()};
async function playSend(e,approved=false){
 e.preventDefault();if(playController){playController.abort();return}
 if(runController){toast('Stop the workflow first.');return}
 const text=$('playInput').value.trim(),node=graph.nodes.find(n=>n.id===$('playAgent').value&&n.type==='agent');if(!text||!node)return;
 if(node?.config.reviewPersonalData&&opts.mode!=='demo'&&!approved)return confirmModal('Review résumé details','Remove contact details and private information before sending this message.',()=>playSend(e,'reviewed'));
 if(usesWiki(node)&&approved!==true)return confirmModal('Allow Wikipedia lookup?','The agent can send public search terms to Wikipedia for this answer.',()=>playSend(e,true));
 const config=copy(node.config),connection=copy(opts),context=chat.filter(m=>m.agentId===node.id&&m.mode===connection.mode).slice(-8).filter(m=>!m.error).map(m=>m.role+': '+m.text).join('\n\n').slice(-11000);
 const meta={agentId:node.id,mode:connection.mode};chat.push({...meta,role:'user',name:'You',text});const reply={...meta,role:'assistant',name:node.title,text:'',streaming:true,traces:[]};chat.push(reply);if(chat.length>40)chat=chat.slice(-40);
 $('playInput').value='';playController=new AbortController();$('playStatus').textContent='Generating…';$('playSend').innerHTML=icon('stop')+' Stop';renderPlayground();
 const prompt=context?'Conversation so far:\n'+context+'\n\nCurrent user message:\n'+text:text;
 try{if(connection.mode==='demo'){
 const localResult=await demoTools({prompt:text,tools:config.tools,signal:playController.signal,onTool:t=>{reply.traces[t.step-1]=t;renderPlayground()}});
 for(const delta of (localResult||demoResponse(prompt)).match(/.{1,40}/gs)||[]){if(playController.signal.aborted)throw Error('Cancelled');reply.text+=delta;renderPlayground();await new Promise(r=>setTimeout(r,15))}}else{const result=await provider({...config,prompt,signal:playController.signal,onTool:t=>{reply.traces[t.step-1]=t;$('playStatus').textContent=t.status==='running'?'Using '+toolName(t.name)+'…':'Generating…';renderPlayground()},onDelta:delta=>{reply.text+=delta;renderPlayground()}},connection);reply.text=result}
 $('playStatus').textContent='Complete'}catch(err){reply.error=true;reply.text+=(reply.text?'\n\n':'')+(playController.signal.aborted?'[Cancelled]':'Error: '+err.message);$('playStatus').textContent=playController.signal.aborted?'Cancelled':'Failed'}
 finally{reply.streaming=false;playController=null;$('playSend').innerHTML=icon('play')+' Send';renderPlayground()}
}
$('playForm').addEventListener('submit',playSend);$('playSend').addEventListener('click',e=>{if(playController){e.preventDefault();playController.abort()}});$('playClear').onclick=()=>{if(!playController){chat=[];renderPlayground();$('playStatus').textContent='Ready'}};
function settings(){
 if(playController||runController)return toast('Stop the current run before changing providers.');
 const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 openModal('Model connection',
 '<p>Use the top bar for OpenRouter Free. Saving these settings disconnects online AI.  <strong>Ollama</strong> runs a downloaded model on your computer, without a cloud API key.</p>'+
 (!local?'<button class="button online-btn full" id="onlineSettings">'+icon('spark')+' '+(opts.mode==='online'?'Online AI settings':'Try online AI')+'</button><div class="provider-note">For local AI, <a href="https://github.com/chandrashekharahirwar/AgentForge" target="_blank" rel="noopener">download AgentForge</a> and run npm start on your computer.</div>':'')+
 field('mode','Execution mode',opts.mode,'select',['demo','ollama','live'])+
 '<div id="providerFields">'+field('endpoint','Model API endpoint',opts.endpoint,'text',[],'Use the local AgentForge server endpoint.')+
 '<div id="ollamaFields">'+field('defaultModel','Default Ollama model',opts.ollamaModel,'text',[],'Pull a local model first, for example ollama pull llama3.2:1b.')+
 '<button class="button ghost full" id="testOllama">'+icon('link')+' Discover installed models</button><div id="modelDiscovery" aria-live="polite" class="field-hint"></div></div></div>'+
 '<div class="modal-actions"><button class="button ghost" data-close-modal>Cancel</button><button class="button primary" id="saveSettings">Save settings</button></div>');
 if($('onlineSettings'))$('onlineSettings').onclick=onlineSettings;
 const updateMode=()=>{$('providerFields').hidden=$('field-mode').value==='demo';$('ollamaFields').hidden=$('field-mode').value!=='ollama'};
 $('field-mode').onchange=updateMode;updateMode();
 $('testOllama').onclick=async()=>{
   const button=$('testOllama'),result=$('modelDiscovery');button.disabled=true;result.textContent='Connecting to Ollama…';
   try{
     if(!local)throw Error('Open the app running on localhost to discover your local models.');
     const url=new URL($('field-endpoint').value.trim());
     if(url.origin!==location.origin||!url.pathname.endsWith('/api/chat'))throw Error('Use the local AgentForge /api/chat endpoint.');
     url.pathname=url.pathname.replace(/\/api\/chat$/, '/api/models');
     const response=await fetch(url,{signal:AbortSignal.timeout(8000)});
     const data=await response.json();
     if(!response.ok||!Array.isArray(data.models))throw Error(data.error||'Unable to discover models.');
     result.replaceChildren();
     if(!data.models.length){result.textContent='No local models found. Run ollama pull llama3.2:1b.';return}
     const info=document.createElement('div');info.textContent='Ollama connected — choose a local model:';result.append(info);
     data.models.forEach(name=>{const item=document.createElement('button');item.type='button';item.className='model-choice';item.textContent=name;item.onclick=()=>{$('field-defaultModel').value=name;result.textContent=name+' selected.'};result.append(item)});
   }catch(e){result.textContent=e.message||'Could not connect to Ollama.'}finally{button.disabled=false}
 };
 $('saveSettings').onclick=()=>{
   const mode=$('field-mode').value;
   if(mode==='ollama'&&!local){toast('Run the downloaded app on localhost for Ollama mode.');return}
   const endpoint=$('field-endpoint').value.trim(),ollamaModel=$('field-defaultModel').value.trim()||'llama3.2:1b';
   if(mode!=='demo'){try{const url=new URL(endpoint);if(!['https:','http:'].includes(url.protocol)||(mode==='ollama'&&url.origin!==location.origin))throw Error()}catch{toast('Enter a valid local AgentForge API endpoint.');return}}
   if(opts.mode!==mode||opts.endpoint!==endpoint)chat=[];disconnect();verified=false;opts={mode,endpoint,ollamaModel};save('agentforge-options-v1',opts);closeModal();render();toast('Settings saved')
 }
}
function exportGraph(){const blob=new Blob([JSON.stringify({...graph,version:1},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(graph.name||'workflow').replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Workflow exported')}
$('canvas').addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('agentforge/type')){e.preventDefault();e.dataTransfer.dropEffect='copy'}});$('canvas').addEventListener('drop',e=>{e.preventDefault();addNode(e.dataTransfer.getData('agentforge/type'),{x:e.clientX,y:e.clientY})});$('canvas').addEventListener('pointerdown',e=>{if(e.target.closest('.canvas-toolbar,.minimap,.connect-hint,.port,.edge')||e.button===2)return;if(!e.target.closest('.graph-node')||panMode||spaceDown){drag={type:'pan',startX:e.clientX,startY:e.clientY,x:pan.x,y:pan.y,changed:false};$('canvas').setPointerCapture(e.pointerId)}});
$('canvas').addEventListener('pointermove',e=>{if(connecting){previewEvent={clientX:e.clientX,clientY:e.clientY};drawEdges()}if(!drag)return;let dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;if(Math.abs(dx)+Math.abs(dy)>3&&!drag.changed){drag.changed=true;if(drag.type==='node')remember()}if(drag.type==='node'){const n=graph.nodes.find(n=>n.id===drag.id);if(!n)return;n.x=Math.round(drag.x+dx/zoom);n.y=Math.round(drag.y+dy/zoom);drag.el.style.left=n.x+'px';drag.el.style.top=n.y+'px';drawEdges()}else{pan.x=drag.x+dx;pan.y=drag.y+dy;applyView()}});
function endDrag(){if(!drag)return;
 if(drag.type==='node'&&!drag.changed&&innerWidth<=850&&!connecting){showSheet('inspector')}
 if(drag.type==='node'&&drag.changed){persist();updateButtons()}else if(drag.type==='pan'&&!drag.changed&&!connecting){selected=null;render()}drag=null}
$('canvas').addEventListener('pointerup',endDrag);$('canvas').addEventListener('pointercancel',endDrag);
$('canvas').addEventListener('wheel',e=>{e.preventDefault();const r=$('canvas').getBoundingClientRect();setZoom(zoom*Math.exp(-e.deltaY*.0014),e.clientX-r.left,e.clientY-r.top)},{passive:false});
$('nodeSearch').addEventListener('input',renderLibrary);$('emptyAdd').onclick=()=>addNode('input');$('workflowName').onclick=()=>{openModal('Rename workflow',field('rename','Workflow name',graph.name)+'<div class="modal-actions"><button class="button ghost" data-close-modal>Cancel</button><button class="button primary" id="renameSave">Save</button></div>');$('renameSave').onclick=()=>{const name=$('field-rename').value.trim();if(name)pushChange(()=>graph.name=name);closeModal()}};$('templatesBtn').onclick=openTemplates;$('newBtn').onclick=()=>changeTemplate('blank');$('runBtn').onclick=runWorkflow;$('exportBtn').onclick=()=>pro.exportOptions();$('importBtn').onclick=()=>$('fileInput').click();$('fileInput').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{if(f.size>2e6)throw Error('Workflow exceeds the 2 MB import limit.');let imported=JSON.parse(await f.text());validate(imported);if(typeof imported.name!=='string')imported.name='Imported workflow';switchGraph({type:'create',graph:{name:imported.name,nodes:imported.nodes,edges:imported.edges}})}catch(err){toast('Import failed: '+err.message)}e.target.value=''};all('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));all('[data-console]').forEach(b=>b.onclick=()=>setConsole(b.dataset.console));$('undoBtn').onclick=()=>restore('undo');$('redoBtn').onclick=()=>restore('redo');$('fitBtn').onclick=fit;$('resetZoom').onclick=fit;$('plusZoom').onclick=()=>setZoom(zoom+.15);$('minusZoom').onclick=()=>setZoom(zoom-.15);
function choosePan(state){panMode=state;$('pointerMode').classList.toggle('active',!state);$('panMode').classList.toggle('active',state);$('canvas').classList.toggle('pan-mode',state)}$('pointerMode').onclick=()=>choosePan(false);$('panMode').onclick=()=>choosePan(true);
$('cancelConnect').onclick=cancelConnect;$('deselectBtn').onclick=()=>{hideSheets();selected=null;render()};$('settingsBtn').onclick=settings;$('memoryBtn').onclick=openMemory;$('helpBtn').onclick=()=>openModal('How to build a workflow','<p><strong>1. Add nodes</strong><br>Click a node in the library or drag it onto the canvas.</p><p><strong>2. Connect nodes</strong><br>Click an output port, then click an input port. Conditions have true and false outputs. Click a connection to remove it. Use Shift + A to arrange the graph and click the map to recenter it. Tab to a node and use the arrow keys to move it.</p><p><strong>3. Configure</strong><br>Select any node to edit its settings in the inspector.</p><p><strong>4. Run</strong><br>Use Run workflow to execute the directed graph. Demo mode is deterministic and does not call AI.</p><div class="field-divider"></div><p><kbd>Ctrl/⌘ + Enter</kbd> Run · <kbd>Del</kbd> Delete · <kbd>Ctrl/⌘ + Z</kbd> Undo · <kbd>Space</kbd> Pan · <kbd>/</kbd> Search</p>');$('toggleConsole').onclick=()=>{$('console').classList.toggle('collapsed');$('toggleConsole').style.transform=$('console').classList.contains('collapsed')?'rotate(180deg)':''};$('copyOutput').onclick=async()=>{if(!outputs.length){toast('No output to copy');return}try{await navigator.clipboard.writeText(outputs.map(o=>o.value).join('\n\n'));toast('Output copied')}catch{toast('Clipboard unavailable')}};$('clearOutput').onclick=()=>{if(runController)return;outputs=[];events=[];runError='';status='Ready';renderConsole();renderNodes()};$('clearHistory').onclick=()=>confirmModal('Clear run history?','This removes all saved run history from this browser.',()=>{history=[];save('agentforge-history-v1',history);renderHistory();dashboard.render()});
$('modal').addEventListener('click',e=>{if(e.target.closest('[data-close-modal]'))closeModal()});
document.addEventListener('keydown',e=>{const typing=e.target.matches('input,textarea,select,[contenteditable]');if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
 e.preventDefault();
 if(!$('modal').hidden){if($('cmdSearch'))closeModal();return}
 if(!$('launch').hidden){window.history.pushState(null,'','#workspace');enter('#workspace')}
 pro.palette();return
}
if(e.key==='Escape'){if(!$('modal').hidden)closeModal();else if(!$('sheetShade').hidden)hideSheets();else cancelConnect();return}if(!$('modal').hidden||!$('dashboard').hidden||!$('launch').hidden)return;if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();if(activeView==='playground')$('playForm').requestSubmit();else runWorkflow();return}if(typing||!$('modal').hidden||activeView!=='editor')return;if(e.key.toLowerCase()==='a'&&e.shiftKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();tidyCanvas();return}if(e.key===' '){spaceDown=true;e.preventDefault();$('canvas').classList.add('pan-mode')}if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();deleteSelected()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();restore(e.shiftKey?'redo':'undo')}if(e.key==='/'){e.preventDefault();if(innerWidth<=850)showSheet('library');$('nodeSearch').focus()}});
document.addEventListener('keyup',e=>{if(e.key===' '){spaceDown=false;$('canvas').classList.toggle('pan-mode',panMode)}});window.addEventListener('blur',()=>{spaceDown=false;drag=null;$('canvas').classList.toggle('pan-mode',panMode)});window.addEventListener('resize',drawMiniMap);
$('homeBtn').onclick=()=>home();
dashboard=mountDashboard({icon,esc,navigate,toast,connect:onlineSettings,
 state:()=>({book,runs:history,mode:opts.mode,verified}),
 ask:args=>provider({...args,model:graph.nodes.find(n=>n.type==='agent')?.config.model||args.model},copy(opts)),
 confirm:(title,body,send)=>{openModal(title,body);$('docApprove').onclick=()=>{closeModal();send()}}
});
icons();choosePan(false);renderLibrary();render();renderConsole();
function hideSheets(){
 $('app').classList.remove('sheet-inspector','sheet-library');$('sheetShade').hidden=true;
}
function showSheet(name){
 hideSheets();
 if(innerWidth>850||runController)return;
 $('app').classList.add('sheet-'+name);$('sheetShade').hidden=false;
 if(name==='inspector')$('rightPanel').scrollTop=0;
}
$('sheetShade').onclick=hideSheets;
$('addMobile').onclick=()=>showSheet('library');
$('closeLibrary').onclick=hideSheets;
$('debugBtn').onclick=()=>runWorkflow(false,true);
$('shareBtn').onclick=()=>pro.share();
$('generateBtn').onclick=()=>pro.generate();
$('commandBtn').onclick=()=>pro.palette();
window.addEventListener('resize',()=>{if(innerWidth>850)hideSheets()});
function commands(){
 const edit=fn=>()=>{if($('app').hidden)openStudio();else if(activeView!=='editor')setView('editor');fn()};
 return [
  ['Private cloud','cloud',()=>cloud.show()],
  ['Generate workflow','spark',()=>pro.generate()],
  ['Open editor','workflow',()=>openStudio()],
  ['New workflow','plus',()=>workflowDialog()],
  ['Share workflow','link',()=>pro.share()],
  ['Export JSON or code','code',()=>pro.exportOptions()],
  ['Run workflow','play',edit(()=>runWorkflow()),'Ctrl ↵'],
  ['Debug step by step','step',edit(()=>runWorkflow(false,true))],
  ['Auto arrange nodes','arrange',edit(tidyCanvas),'Shift A'],
  ['Undo','undo',edit(()=>restore('undo')),'Ctrl Z'],
  ['Redo','redo',edit(()=>restore('redo'))],
  ['Fit canvas','fit',edit(fit)],
  ['Rename workflow','edit',edit(()=>$('workflowName').click())],
  ['Import workflow','upload',()=>$('fileInput').click()],
  ['Model settings','settings',settings],
  ['Online AI','spark',onlineSettings],
  ['Agent playground','chat',()=>openStudio('playground')],
  ...[['overview','Overview','grid'],['workflows','Saved workflows','workflow'],['templates','Templates','layers'],['documents','PDF chat','file'],['runs','Run history','clock']].map(([id,text,sym])=>[text,sym,()=>home(id)]),
  ...Object.entries(TYPES).map(([type,d])=>['Add '+d.label+' node',d.icon,edit(()=>addNode(type))]),
  ...graph.nodes.map(n=>['Edit '+n.title,TYPES[n.type].icon,edit(()=>{selected=n.id;render();if(innerWidth<=850)showSheet('inspector')})])
 ];
}
pro=installStudio({icon,esc,modal:openModal,close:closeModal,toast,connect:onlineSettings,commands,
 provider:args=>provider(args,copy(opts)),exportJSON:exportGraph,
 save:g=>switchGraph({type:'create',graph:g}),
 state:()=>({graph,mode:opts.mode,endpoint:opts.endpoint,model:graph.nodes.find(n=>n.type==='agent')?.config.model||'gpt-4o-mini',
 busy:Boolean(checking||runController||playController||dashboard.busy())})});
const cloud=installCloud({modal:openModal,esc,icon,toast,
 active:()=>({...activeItem(book),graph:copy(graph)}),
 open:(graph,cloud)=>switchGraph({type:'create',graph,cloud}),
 link:(id,cloud)=>writeBook({type:'link',id,cloud}),
 busy:()=>Boolean(checking||runController||playController||dashboard.busy()||dirty&&!persist()),
 online:()=>connected()||dashboard.hasFile()
});
const landing=$('launch');
// Refresh the library only in a resting UI. Never replace unsaved edits or a running graph.
function syncBook(){
 if(runController||playController||dashboard.busy()||dirty||!$('modal').hidden||!$('app').hidden)return;
 const saved=read(BOOK_KEY,null);
 if(!saved||saved.revision===book.revision)return;
 const nextBook=loadBook(saved,graph);
 const previous=nextBook.items.find(item=>item.id===book.active);
 if(previous&&JSON.stringify(previous.graph)===JSON.stringify(graph)&&nextBook.active===book.active){
   book=nextBook;dashboard.render();return;
 }
 book=nextBook;
 switchGraph(null,false);
}

function enter(hash){
 landing.hidden=true;document.title='AgentForge — Workflow Studio';
 syncBook();
 if(!read(BOOK_KEY,null))persist();
 dashboard.show(({'#library':'templates','#pdf':'documents'})[hash]||'overview');
 if(hash==='#cloud'||hash==='#cloud-error'){
   window.history.replaceState(null,'','#workspace');
   cloud.show(hash==='#cloud-error'?'Sign-in could not be completed. Please try again.':'');
 }
 if(hash==='#models')settings();
 if(hash==='#generate'){window.history.replaceState(null,'','#workspace');pro.generate()}
}
const route=mountLaunch({root:landing,icon,
 open:enter,
 create:id=>{
   window.history.pushState(null,'','#workspace');
   enter('#workspace');changeTemplate(id);
 }
});
function routeChange(){
 if(runController||playController||dashboard.busy()||checking||dirty&&!persist()){
   window.history.replaceState(null,'','#workspace');
   toast('Finish the active task or save your edits before leaving.');
   return;
 }
 cancelConnect();closeModal();
 $('dashboard').hidden=true;$('app').hidden=true;
 if(location.hash.startsWith('#share=')){
   const hash=location.hash;
   window.history.replaceState(null,'',location.pathname+'#workspace');
   enter('#workspace');pro.receive(hash);
 }else route(location.hash);
 document.title=landing.hidden?'AgentForge — Workflow Studio':'AgentForge — Visual AI workflow builder';
}
window.addEventListener('hashchange',routeChange);
const callback=new URLSearchParams(location.search);
if(callback.has('code')||callback.has('error')){enter('#workspace');finishConnection()}
else routeChange();
