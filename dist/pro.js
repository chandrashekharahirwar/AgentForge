import {TYPES} from './engine.js';
import {buildPlan,decodeLink,encodeLink,generationRequest,localDraft,parsePlan,portableGraph} from './builder.js';
import {sourceCode} from './exporter.js';

const $=id=>document.getElementById(id);
const samples=[
 'Research solar power on Wikipedia and write a short summary with citations.',
 'Compare two approaches to reducing water use on campus and recommend one.',
 'Write a friendly launch post for a student robotics club.'
];
export function installStudio({esc,icon,state,modal,close,save,connect,provider,commands,exportJSON,toast}){
 const btn=(id,label,style='ghost')=>'<button class="button '+style+'" id="'+id+'">'+label+'</button>';
 const actions=content=>'<div class="modal-actions pro-actions">'+content+'</div>';
 const status=()=>'<div class="inline-info" id="studioInfo" role="status"></div>';
 let controller=null;
 function cancel(){
   controller?.abort();
   controller=null;
   $('modal').classList.remove('studio-window');
 }
 function show(title,content){
   cancel();modal(title,content);$('modal').classList.add('studio-window');
 }
 function preview(g,{label,back,saveText}){
   const memory=g.nodes.some(n=>n.type==='memory');
   const external=g.nodes.filter(n=>n.type==='search'||n.type==='api'||n.config.tools?.toString().includes('Wikipedia'));
   show('Review workflow',
    '<div class="plan-head"><span>'+esc(label)+'</span><strong>'+esc(g.name)+'</strong><small>'+g.nodes.length+' nodes · '+g.edges.length+' connections</small></div>'+
    '<ol class="plan-steps">'+g.nodes.map(n=>'<li><span>'+icon(TYPES[n.type].icon,16)+'</span><div><strong>'+esc(n.title)+'</strong><small>'+esc(TYPES[n.type].label)+'</small></div></li>').join('')+'</ol>'+
    (external.length?'<p class="pro-warning">Review external requests before running. '+esc(external.map(n=>n.type==='api'?(n.config.method+' '+n.config.url):n.type==='agent'?'Wikipedia':n.config.provider).join(' · '))+'</p>':'')+
    (memory?'<p>Memory slots start empty in this copy.</p>':'')+
    '<details class="plan-json"><summary>Inspect inputs and settings</summary><pre>'+esc(JSON.stringify(g,null,2))+'</pre></details>'+
    '<p>Opens as a separate workflow. Nothing runs automatically.</p>'+
    actions(btn('planBack',back?'Edit request':'Cancel')+btn('planSave',saveText,'primary')));
   $('planBack').onclick=back||close;
   $('planSave').onclick=()=>save(g);
 }
 function generate(initial=''){
   const {mode,model,endpoint}=state(),demo=mode==='demo';
   const via=demo?'Local draft':mode==='online'?'OpenRouter Free':mode==='ollama'?'Ollama':endpoint;
   show('Generate workflow',
    '<label class="pro-label" for="planTask">What should this workflow do?</label>'+
    '<textarea class="plan-input" id="planTask" maxlength="1200" rows="4" placeholder="Compare two launch strategies and turn the best one into a checklist.">'+esc(initial)+'</textarea>'+
    '<div class="idea-list">'+['Research','Compare','Write'].map((t,i)=>'<button data-idea="'+i+'">'+icon(['globe','merge','edit'][i],15)+t+'</button>').join('')+'</div>'+
    '<div class="provider-band">'+icon(demo?'workflow':'spark',19)+'<div><strong>'+esc(via)+'</strong><p>'+
    (demo?'Build a rule-based draft on this device. Connect a model to generate with AI.':'Only the description and planning instructions go to this provider. Avoid sensitive information.'+(mode==='live'?' Provider charges may apply.':''))+
    '</p></div></div>'+status()+actions((demo?btn('planOnline','Connect AI'):btn('planLocal','Use local draft'))+btn('planGo',demo?'Create draft':'Generate with AI','primary')));
   const field=$('planTask'),go=$('planGo'),hint=$('studioInfo');
   for(const el of $('modalBody').querySelectorAll('[data-idea]'))el.onclick=()=>{field.value=samples[Number(el.dataset.idea)];field.focus()};
   if(demo)$('planOnline').onclick=()=>{close();connect()};
   async function produce(local){
     if(controller)return;
     const task=field.value.trim();
     if(!task){hint.textContent='Describe your workflow or select an example.';field.focus();return}
     const request=new AbortController();
     controller=request;
     const controls=[...$('modalBody').querySelectorAll('textarea,button')];
     controls.forEach(el=>el.disabled=true);
     hint.textContent=local?'Planning steps…':'Waiting for the model… Close to cancel.';
     try{
       const plan=local?localDraft(task):parsePlan(await provider({...generationRequest(task),model,signal:AbortSignal.any([request.signal,AbortSignal.timeout(90000)])}));
       if(request.signal.aborted)return;
       const g=buildPlan(plan);
       preview(g,{label:local?'Local draft':via,back:()=>generate(task),saveText:'Open in editor'});
     }catch(error){
       if(!request.signal.aborted)hint.textContent=error.message||'Could not create a plan.';
     }finally{
       if(controller===request)controller=null;
       controls.forEach(el=>el.disabled=false);
     }
   }
   go.onclick=()=>produce(demo);
   if(!demo)$('planLocal').onclick=()=>produce(true);
   field.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();go.click()}};
   requestAnimationFrame(()=>field.focus());
 }
 function share(){
   const {graph}=state();
   show('Share workflow','<p>Anyone with this link can read the embedded workflow. There is no server copy or revoke button. Review every prompt, URL and setting first.</p>'+
    '<label class="pro-checkbox"><input type="checkbox" id="includeValues">Include default input text</label>'+
    '<p>Instructions and templates are always included. Provider credentials, document data, memory contents and run history stay out of the link.</p>'+
    '<details class="plan-json"><summary>Review shared data</summary><pre id="shareData"></pre></details>'+
    '<label class="pro-label" for="shareUrl">Workflow link</label><input id="shareUrl" readonly class="plan-input" aria-label="Workflow link">'+status()+actions(btn('copyLink','Copy link','primary')));
   const field=$('shareUrl'),toggle=$('includeValues'),copy=$('copyLink'),hint=$('studioInfo');
   function refresh(){
     copy.disabled=true;field.value='';hint.textContent='';$('shareData').textContent='';
     try{
       const data=portableGraph(graph,{includeInput:toggle.checked,share:true});
       $('shareData').textContent=JSON.stringify(data,null,2);
       field.value=location.origin+location.pathname+encodeLink(graph,toggle.checked);copy.disabled=false;
       if(['localhost','127.0.0.1'].includes(location.hostname))hint.textContent='This address points to your local server. For public links, use the hosted app.';
     }catch(e){hint.textContent=e.message}
   }
   toggle.onchange=refresh;refresh();
   copy.onclick=async()=>{
     try{await navigator.clipboard.writeText(field.value);hint.textContent='Link copied.'}
     catch{field.select();hint.textContent='Select Copy to copy the highlighted link.'}
   };
 }
 function receive(hash){
   try{preview(decodeLink(hash),{label:'Shared workflow',saveText:'Save a copy'})}
   catch(e){show('Invalid workflow link','<p>'+esc(e.message)+'</p>')}
 }
 function download(language){
   const {graph}=state(),source=sourceCode(graph,language);
   const href=URL.createObjectURL(new Blob([source],{type:'text/plain;charset=utf-8'}));
   const a=document.createElement('a');a.download='workflow.'+(language==='py'?'py':'mjs');a.href=href;
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
 }
 function exportOptions(){
   const {graph}=state();
   const external=graph.nodes.flatMap((n,i)=>['api','search'].includes(n.type)?['n'+(i+1)+' · '+n.title]:[]);
   show('Export workflow',
    '<p>JSON keeps the editable canvas. Each code download runs on its own and prints output as JSON. Review your inputs and settings before sharing files.</p>'+
    '<div class="export-list">'+[['json','Workflow JSON','Import into AgentForge'],['py','Python 3.9+','python3 workflow.py'],['js','JavaScript · Node 22+','node workflow.mjs']].map(([id,name,cmd])=>
     '<button data-format="'+id+'">'+icon(id==='json'?'file':'code',21)+'<span><strong>'+name+'</strong><small>'+cmd+'</small></span>'+icon('download',17)+'</button>').join('')+'</div>'+
    '<p>Code runs in demo mode with fresh memory. Set <code>AF_INPUT</code> to override the input and <code>AF_OLLAMA_MODEL</code> for local AI. Online tool calling is not exported.</p>'+
    (external.length?'<p class="pro-warning">For search and HTTP nodes, supply saved results with <code>AF_FIXTURES</code> as JSON keyed by node ID. No network requests are made for these nodes.<br>'+esc(external.join(', '))+'</p>':'')+status());
   for(const el of $('modalBody').querySelectorAll('[data-format]'))el.onclick=()=>{
     try{el.dataset.format==='json'?exportJSON():download(el.dataset.format);$('studioInfo').textContent='Download requested.'}
     catch(e){$('studioInfo').textContent=e.message}
   };
 }
 function palette(){
   if(!document.getElementById('modal').hidden)return;
   if(state().busy)return toast('Finish the current task first.');
   const options=commands();
   show('Command palette','<input class="plan-input" id="cmdSearch" type="search" aria-label="Find a command" placeholder="Find an action or node…" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="cmdList"><div id="cmdList" role="listbox" aria-label="Commands"></div><p class="key-help">↑ ↓ Navigate · Enter Select · Esc Close</p>');
   const list=$('cmdList'),field=$('cmdSearch');
   let index=0,visible=[];
   function choose(i){
     const item=visible[i];if(!item)return;
     close();item[2]();
   }
   function select(i){
     index=visible.length?(i+visible.length)%visible.length:0;
     const current=$('action-'+index);
     for(const el of list.querySelectorAll('button'))el.setAttribute('aria-selected',String(el===current));
     if(current){field.setAttribute('aria-activedescendant',current.id);current.scrollIntoView({block:'nearest'})}
     else field.removeAttribute('aria-activedescendant');
   }
   field.oninput=()=>{
     const query=field.value.trim().toLowerCase();
     visible=options.filter(([name])=>name.toLowerCase().includes(query));
     list.innerHTML=visible.map(([name,symbol,,key],i)=>'<button id="action-'+i+'" data-index="'+i+'" tabindex="-1" role="option">'+icon(symbol,17)+esc(name)+(key?'<kbd>'+key+'</kbd>':'')+'</button>').join('')||'<p>No matching command.</p>';
     select(0);
   };
   field.onkeydown=e=>{
     if(['ArrowUp','ArrowDown','Enter'].includes(e.key)){e.preventDefault();if(e.key==='Enter')choose(index);else select(index+(e.key==='ArrowDown'?1:-1))}
   };
   list.onclick=e=>{const item=e.target.closest('[data-index]');if(item)choose(Number(item.dataset.index))};
   field.oninput();requestAnimationFrame(()=>field.focus());
 }
 return {generate,share,receive,exportOptions,palette,cancel};
}
