import {recipes} from './recipes.js';
import {TYPES} from './engine.js';
import {activeItem,activity} from './workspace.js';
import {createDocumentChat} from './document-ui.js';

const groups={
  overview:['grid','Overview'],workflows:['workflow','Workflows'],documents:['file','PDF chat'],runs:['clock','Run history'],templates:['layers','Templates']
};
const starters=[
  ['team','Multi-agent team','Compare two perspectives and synthesize an answer.','merge','violet'],
  ['research','Web research','Search Wikipedia and summarize the sources.','globe','blue'],
  ['memory','Memory assistant','Recall context and save the next response.','memory','mint'],
  ['autonomous','Tool assistant','Calculate numbers and check the time.','spark','mint'],
  ['assistant','Research assistant','Turn a question into a structured prompt.','text','violet'],
  ['classifier','Intent router','Branch on a keyword and format the result.','branch','orange'],
  ['api','API explorer','Extract a value from the GitHub API.','api','blue']
];
const colors={input:'mint',agent:'violet',prompt:'violet',output:'blue',merge:'violet',search:'blue',api:'orange',condition:'orange',transform:'mint',memory:'mint'};
const $=id=>document.getElementById(id);
export function mountDashboard(actions){
  const {icon,esc,state}=actions;
  let screen='overview',query='';
  const doc=createDocumentChat({...actions,getMode:()=>state().mode});
  const region=$('dashContent');
  const btn=(a,t,i,cls='')=>'<button class="dash-btn '+cls+'" data-go="'+a+'">'+(i?icon(i,16):'')+t+'</button>';
  function preview(g){
    const order=g.nodes.slice(0,3);
    if(!order.length)return '<div class="flow-empty">'+icon('workflow',68)+'</div>';
    const pick=g.nodes.length<=3?order:[order[0],g.nodes.find((n,i)=>i&&n.type==='agent')||order[1],g.nodes.at(-1)];
    return '<div class="flow-art" aria-hidden="true"><svg class="flow-lines" viewBox="0 0 500 210" fill="none" preserveAspectRatio="none">'+
    '<path d="M-10 138 H90 C176 138 153 72 250 72 S330 138 410 138 H510"/><path class="pulse" d="M-10 138 H90 C176 138 153 72 250 72 S330 138 410 138 H510"/>'+
    '<path class="extra" d="M-20 101 H65 Q90 101 90 125 M250 60 V44 Q250 20 276 20 H520 M410 145 V161 Q410 185 435 185 H520"/></svg>'+
    pick.map((n,i)=>'<span class="flow-step step-'+i+' '+colors[n.type]+'"><i>'+icon(TYPES[n.type].icon,i===1?32:24)+'</i><small>'+esc(TYPES[n.type].label)+'</small></span>').join('')+'</div>';
  }
  function templateCards(cards,featured=false){
    return '<div class="dash-grid'+(featured?' featured':'')+'">'+cards.map(([key,name,description,symbol,color])=>
      '<button class="starter" data-go="'+(key==='pdf'?'documents':'template:'+key)+'"><div class="starter-top"><span class="dash-icon '+color+'">'+icon(symbol,21)+'</span>'+icon('arrowUp',17)+'</div><strong>'+name+'</strong><p>'+description+'</p></button>').join('')+'</div>';
  }
  function runRows(runs){
    if(!runs.length)return '<div class="run-empty">'+icon('clock',20)+'<span>Run a workflow to see its results here.</span></div>';
    return '<div class="dash-table">'+runs.map((run,i)=>'<button class="run-row" data-go="run:'+i+'"><span class="run-title">'+icon('workflow',17)+'<strong>'+esc(run.name)+'</strong></span><span class="result-state '+(run.status==='Completed'?'good':'bad')+'">'+esc(run.status)+'</span><span class="rt-mode">'+esc(run.mode)+'</span><span class="rt-time">'+esc(new Date(run.time).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))+'</span>'+icon('arrowUp',15)+'</button>').join('')+'</div>';
  }
  function workflowCards(book){
    const items=book.items.filter(item=>item.graph.name.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>b.updated-a.updated);
    if(!items.length)return '<div class="run-empty">No matching workflows.</div>';
    return '<div class="dash-grid">'+items.map(({graph:g,id,updated})=>'<article class="wf-card"><div class="starter-top"><span class="dash-icon violet">'+icon('workflow',21)+'</span>'+(book.active===id?'<small class="chip">Current</small>':'')+'</div><h3>'+esc(g.name)+'</h3><p>'+g.nodes.length+' nodes · '+g.edges.length+' connections</p><p>Saved '+esc(new Date(updated).toLocaleDateString())+'</p><div class="wf-buttons">'+btn('open:'+esc(id),'Open','arrow')+
    ['Rename','Duplicate','Delete'].map((a,i)=>'<button class="icon-button" title="'+a+'" aria-label="'+a+' '+esc(g.name)+'" data-go="'+a.toLowerCase()+':'+esc(id)+'">'+icon(['edit','copy','trash'][i],16)+'</button>').join('')+'</div></article>').join('')+'</div>';
  }
  function render(){
    if($('dashboard').hidden)return;
    const {book,runs,mode,verified}=state(),g=activeItem(book).graph;
    const metrics=activity(runs);
    $('dashMode').innerHTML=icon('spark',16)+(mode==='demo'?'Try online AI':mode==='online'?'OpenRouter Free':mode==='ollama'?'Ollama':'Live provider');
    $('checkModel').hidden=mode==='demo';
    $('checkModel').textContent=verified?'AI verified':'Verify AI';
    $('dashPath').textContent=groups[screen][1];
    $('dashNav').innerHTML=Object.entries(groups).map(([key,[symbol,text]])=>'<button title="'+text+'" aria-label="'+text+'" data-go="'+key+'" '+(screen===key?'aria-current="page"':'')+'>'+icon(symbol,18)+text+(key==='workflows'?'<span>'+book.items.length+'</span>':'')+'</button>').join('');
    $('themeAction').title=document.body.classList.contains('light')?'Dark mode':'Light mode';
    $('themeAction').innerHTML=icon(document.body.classList.contains('light')?'moon':'sun',18)+(document.body.classList.contains('light')?'Dark mode':'Light mode');
    $('pdfPage').hidden=screen!=='documents';region.hidden=screen==='documents';
    if(screen==='documents'){doc.render();return;}
    const heading=(title,buttons='')=>'<div class="page-title"><h1>'+title+'</h1><div class="dash-actions">'+buttons+'</div></div>';
    const create=btn('generate','Generate','spark','generate-shortcut')+btn('new','New workflow','plus','solid');
    const section=(title,go,action)=>'<div class="dash-section"><h2>'+title+'</h2><button data-go="'+go+'">'+action+icon('arrow',15)+'</button></div>';
    if(screen==='overview'){
      region.innerHTML=heading('My workspace',create)+
        '<section class="spotlight"><div class="spot-text"><div class="continue-label"><i></i> Current workflow</div><h2>'+esc(g.name)+'</h2><div class="wf-stats">'+icon('workflow',15)+g.nodes.length+' nodes <b>·</b> '+g.edges.length+' connections</div><div class="dash-actions">'+btn('edit','Open editor','arrow','bright')+btn('execute','Run','play','glass')+'</div></div>'+preview(g)+'</section>'+
        section('Quick start','templates','All templates')+templateCards([starters[0],starters[1],['pdf','Chat with PDF','Find answers with page references.','file','mint']])+
        section('Recent runs','runs','View history')+runRows(runs.slice(0,4));
    }
    if(screen==='templates')region.innerHTML=heading('Templates',create)+section('Featured agents','overview','Overview')+templateCards(recipes.map(r=>[r.id,r.title,r.description,r.icon,r.color]),true)+'<div class="dash-section"><h2>Workflow examples</h2></div>'+templateCards(starters);
    if(screen==='workflows'){
      region.innerHTML=heading('Workflows',btn('import','Import','upload')+create)+
        '<label class="dash-search">'+icon('search')+'<input type="search" placeholder="Find a workflow…" aria-label="Find a workflow" value="'+esc(query)+'" id="dashQuery"></label><div id="workflowCards">'+workflowCards(book)+'</div>';
      $('dashQuery').oninput=e=>{query=e.target.value;$('workflowCards').innerHTML=workflowCards(book)};
    }
    if(screen==='runs'){
      region.innerHTML=heading('Run history',runs.length?btn('clear','Clear history','trash'):'')+
      '<div class="metric-grid">'+[['Saved runs',metrics.total],['Success rate',metrics.success===null?'—':metrics.success+'%'],['Average run',metrics.average==null?'—':(metrics.average/1000).toFixed(1)+' s'],['Successful tool calls',metrics.calls]].map(([title,n])=>'<div><small>'+title+'</small><strong>'+n+'</strong></div>').join('')+'</div>'+runRows(runs);
    }
  }
  function show(page='overview'){
    screen=page;query='';$('app').hidden=true;$('dashboard').hidden=false;$('dashMain').scrollTop=0;render();
  }
  $('dashboard').onclick=e=>{
    const action=e.target.closest('[data-go]')?.dataset.go;
    if(!action)return;
    const [key,id]=action.split(':');
    if(doc.busy())return actions.toast('Stop the current document task first.');
    if(Object.hasOwn(groups,key))return show(key);
    if(key==='theme'){
      const light=document.body.classList.toggle('light');
      try{localStorage.setItem('agentforge-theme',light?'light':'dark')}catch{}
      render();return;
    }
    actions.navigate(key,id);
  };
  return {show,render,busy:doc.busy,hasFile:doc.hasFile,screen:()=>screen};
}
