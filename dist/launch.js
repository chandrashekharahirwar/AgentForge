import {recipes} from './recipes.js';
import {execute,template} from './engine.js';

export const demoGraph = (a,b) => {
  const graph=template('autonomous');
  graph.nodes[0].config.prompt='Multiply '+a+' by '+b+'.';
  return graph;
};

export async function runExample(a,b,onEvent,stepDelay=0) {
  const valid=n=>Number.isInteger(n)&&n>=1&&n<=9999;
  if(!valid(a)||!valid(b))throw Error('Use whole numbers from 1 to 9999.');
  let result;
  await execute(demoGraph(a,b),{mode:'demo',demoStreaming:true,stepDelay,onEvent:e=>{
    if(e.tool?.status==='success' && e.tool.name==='calculate') result=e.tool.result.split(' = ').pop();
    onEvent?.(e);
  }});
  if(result===undefined)throw Error('The calculator did not return a value.');
  return result;
}

function forge(){
  // Transparent nested prisms on a projected base. All paths share a single coordinate system.
  const diamond=(x,y)=>'M0 '+(-y)+' '+x+' 0 0 '+y+' '+(-x)+' 0Z';
  const echoes=Array.from({length:7},(_,i)=>'<path d="'+diamond(132+i*16,68+i*8)+'" opacity="'+(.56-i*.073)+'"/>').join('');
  const facets=Array.from({length:13},(_,i)=>'<path d="M'+(i*8)+' '+(i*4.15)+'v109 M-'+(i*8)+' '+(i*4.15)+'v109"/>').join('');
  return `<svg class="crystal" viewBox="-246 -190 492 405" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="topGlass" x1=".15" y1="0" x2=".85" y2="1"><stop stop-color="#f9eeff"/><stop offset=".3" stop-color="#987bff"/><stop offset=".62" stop-color="#6534ef"/><stop offset="1" stop-color="#ceb5ff"/></linearGradient>
    <linearGradient id="leftGlass" x1=".05" y1=".1" x2=".9" y2=".8"><stop stop-color="#dacdff"/><stop offset=".12" stop-color="#8d5aff"/><stop offset=".58" stop-color="#5823d2"/><stop offset="1" stop-color="#130e55"/></linearGradient>
    <linearGradient id="rightGlass" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#a294ff"/><stop offset=".14" stop-color="#5b45da"/><stop offset=".52" stop-color="#251670"/><stop offset="1" stop-color="#a07aff"/></linearGradient>
    <radialGradient id="hot"><stop stop-color="#f3dcff"/><stop offset=".35" stop-color="#af6dff"/><stop offset="1" stop-color="#7650fd" stop-opacity="0"/></radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="7"/></filter>
  </defs>
  <g transform="translate(0 86)" stroke="#7654e7" stroke-width=".9">${echoes}
    <path d="${diamond(148,76)}" stroke="#d1aaff" stroke-dasharray="1 7" />
    <path d="${diamond(120,62)}" stroke="#a584ff" fill="#1e1557"/>
    <ellipse rx="132" ry="58" fill="url(#hot)" stroke="none" opacity=".94"/>
  </g>
  <g class="prism">
    <path d="M0 -128 105 -74V35L0 90 -105 35V-74Z" stroke="#7841ff" stroke-width="14" filter="url(#blur)" />
    <g stroke-linejoin="round" stroke-width="1.5" stroke="#cfbaff">
      <path d="M0 -130 105 -75 0 -20 -105 -75Z" fill="url(#topGlass)"/>
      <path d="M0 -20 -105 -75V34L0 89Z" fill="url(#leftGlass)"/>
      <path d="M0 -20 105 -75V34L0 89Z" fill="url(#rightGlass)"/>
    </g>
    <g stroke="white" opacity=".17" transform="translate(0 -75)"><g>${facets}</g></g>
    <path d="M0 -128V-20 M-105 34 0 -20 105 34 M-105 -75 0 -20 105 -75" stroke="white" opacity=".33" stroke-dasharray="2 5" />
    <path d="M-105 6 0 61 105 6 M-105 -2 0 53 105 -2" stroke="#d7c7ff" opacity=".46"/>
    <g transform="translate(0 -75)" stroke="#f2e7ff"><path d="${diamond(86,44)}" opacity=".56"/><path d="${diamond(62,32)}" opacity=".38"/></g>
    <ellipse cx="0" cy="-75" rx="73" ry="35" fill="url(#hot)" />
    <path d="M0 -112 Q6 -79 61 -75Q7 -71 0 -39Q-7 -71 -61 -75Q-7 -79 0 -112" fill="white"/>
    <path d="M-105 -75 0 -20 105 -75 M0 -20V88" stroke="white" stroke-width="2" />
    <path d="M-105 -75 0 -20 105 -75 M0 -20V88" stroke="#e6dbff" stroke-width="7" filter="url(#blur)"/>
    <ellipse cy="-20" rx="40" ry="26" fill="url(#hot)" opacity=".8"/>
    <circle cy="-20" r="4" fill="#fff"/>
  </g></svg>`;
}

export function mountLaunch({root,icon,open,create}){
  const github='https://github.com/chandrashekharahirwar/AgentForge';
  const brand='<a class="brand" href="#home" aria-label="AgentForge home"><img width="35" height="35" src="./logo.svg" alt="">AgentForge</a>';
  const git='<a class="git-link" href="'+github+'" target="_blank" rel="noopener noreferrer" aria-label="AgentForge on GitHub"><svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .9a11.3 11.3 0 0 0-3.57 22c.57.1.77-.24.77-.54v-2.1c-3.16.7-3.83-1.34-3.83-1.34-.51-1.32-1.25-1.67-1.25-1.67-1.03-.71.08-.69.08-.69 1.14.08 1.74 1.18 1.74 1.18 1.01 1.75 2.66 1.24 3.31.95.1-.74.4-1.24.72-1.53-2.52-.29-5.18-1.27-5.18-5.63 0-1.24.44-2.26 1.17-3.05-.12-.29-.5-1.45.11-3.02 0 0 .96-.31 3.13 1.16a10.8 10.8 0 0 1 5.7 0c2.17-1.47 3.13-1.16 3.13-1.16.62 1.57.23 2.73.11 3.02a4.4 4.4 0 0 1 1.18 3.05c0 4.37-2.67 5.34-5.21 5.62.41.36.77 1.05.77 2.12v3.08c0 .3.2.65.79.54A11.3 11.3 0 0 0 12 .9Z"/></svg><span>GitHub</span></a>';
  const input=(id,val,label)=>'<input required id="'+id+'" type="number" min="1" max="9999" value="'+val+'" aria-label="'+label+'">';
  const box=(id,symbol,label,body,caption)=>'<div class="sample-box" id="'+id+'"><div class="sample-head">'+icon(symbol,17)+label+'<i></i></div><div class="sample-value">'+body+'</div><small>'+caption+'</small></div>';
  root.innerHTML=`
    <header class="site-bar"><div class="site-inner">${brand}
      <nav aria-label="Explore AgentForge"><a href="#generate">Generate</a><a href="#demo">Live demo</a><a href="#templates">Templates</a><a href="#guide">How it works</a></nav>
      <div>${git}<a class="launch-cta light-btn" href="#workspace">Open workspace ${icon('arrowUp',15)}</a></div>
    </div></header>
    <main>
      <section class="intro">
        <div class="hero-copy">
          <a class="release-link" href="${github}#whats-new" target="_blank" rel="noopener noreferrer"><span>v3.3</span> AI workflow generator ${icon('arrow',14)}</a>
          <h1>Build AI workflows.<br><em>See every step.</em></h1>
          <p>Connect agents, tools and data on a visual canvas. <br>Run a workflow and inspect every result as it happens.</p>
          <div class="hero-actions" id="demo-controls"><a class="launch-cta" href="#generate">Generate workflow ${icon('arrow',18)}</a>
          <button type="submit" class="launch-cta demo-launch" form="example-form">${icon('play',18)} Run demo</button></div>
        </div>
        <form id="example-form">
          <div id="demo" class="stage">
            <div class="projection"></div>
            <div class="trace left"></div><div class="trace right"></div>
            ${box('sample-in','play','Input',input('first-num',137,'First factor')+' × '+input('second-num',29,'Second factor'),'Edit either number')}
            <div class="core">${forge()}<span>Calculator</span></div>
            ${box('sample-out','output','Output','<output aria-live="polite" id="product">3,973</output>','<span id="result-hint">Sample result</span>')}
          </div>
          <div id="demo-note" role="status">${icon('lock',14)} <span>Local demo · No API key needed</span></div>
        </form>
      </section>
      <section class="launch-section" id="templates">
        <div class="section-line"><div><small>01 / Templates</small><h2>Pick a starting point.</h2></div>
          <a href="#library">All templates ${icon('arrow',16)}</a></div>
        <div class="recipe-list">${recipes.map(r=>`<button class="recipe ${r.color}" data-recipe="${r.id}"><span>${icon(r.icon,23)}</span>${icon('arrowUp',19)}<strong>${r.title}</strong><p>${r.description}</p></button>`).join('')}</div>
      </section>
      <section class="launch-section" id="guide">
        <small>02 / How it works</small><h2>From input to answer.</h2>
        <div class="guide-row">${[
          ['workflow','Wire up a workflow','Drag nodes onto the canvas and connect their ports. Auto arrange puts each step in order.','#workspace','Open workspace'],
          ['spark','Choose your model','Start with a local demo, sign in to OpenRouter for free models or run Ollama on your machine.','#models','Explore models'],
          ['file','Check the evidence','Ask a question about a text PDF. Review the passages before sending them to AI, then check the cited pages.','#pdf','Try PDF chat']
        ].map(([sym,title,desc,url,action])=>`<article>${icon(sym,24)}<h3>${title}</h3><p>${desc}</p><a href="${url}">${action} ${icon('arrow',15)}</a></article>`).join('')}</div>
      </section>
    </main>
    <footer class="site-inner">${brand}<span>Open source · MIT license</span>${git}</footer>`;
  const form=root.querySelector('form'), submit=root.querySelector('.demo-launch'), note=root.querySelector('#demo-note span');
  const inputs=[...form.querySelectorAll('input')], result=form.querySelector('output'), hint=form.querySelector('#result-hint');
  const label=submit.innerHTML;
  form.oninput=()=>{result.textContent='—';hint.textContent='Ready to calculate';submit.innerHTML=label;note.textContent='Local demo · No API key needed'};
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    inputs.forEach(el=>el.readOnly=true);
    submit.innerHTML=icon('clock',17)+' Running…';
    result.textContent='…';hint.textContent='Waiting for input';
    if(form.getBoundingClientRect().bottom>window.innerHeight+12)form.scrollIntoView({block:'end',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    const start=performance.now();
    try{
      const value=await runExample(inputs[0].valueAsNumber,inputs[1].valueAsNumber,event=>{
        if(event.status!=='running')return;
        form.dataset.step=event.id;
        hint.textContent={a:'Reading input',b:'Calculating…',c:'Writing output'}[event.id];
      },340);
      result.textContent=Number(value).toLocaleString('en-US');
      hint.textContent='Completed';
      note.textContent='3 steps completed locally in '+((performance.now()-start)/1000).toFixed(2)+' s';
      submit.innerHTML=icon('play',18)+' Run again';
    }catch(error){note.textContent=error.message;result.textContent='—';hint.textContent='Try again';submit.innerHTML=label}
    finally{delete form.dataset.step;submit.disabled=false;inputs.forEach(el=>el.readOnly=false)}
  };
  for (const button of root.querySelectorAll('[data-recipe]'))button.onclick=()=>create(button.dataset.recipe);
  return hash=>{
    if(['#workspace','#library','#pdf','#models','#generate'].includes(hash))return open(hash);
    root.hidden=false;
    root.scrollTop=0;
    const target={'#demo':'example-form','#templates':'templates','#guide':'guide'}[hash];
    if(target)requestAnimationFrame(()=>document.getElementById(target)?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
  };
}
