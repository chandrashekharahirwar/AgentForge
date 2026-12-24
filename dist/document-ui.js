import {extractPages,indexPages,retrieve,localExcerpt,documentRequest,samplePDF} from './documents.js';

export function createDocumentChat({esc,icon,getMode,ask,connect,confirm,toast}){
  let index=null,name='',messages=[],pending=null,loading=false,failure='',draft='';
  const area=document.getElementById('pdfPage');
  const $=id=>document.getElementById(id);
  const modeTitle=()=>({demo:'Local excerpts',online:'OpenRouter Free',live:'Live provider',ollama:'Ollama'})[getMode()];
  const isDemo=()=>getMode()==='demo';
  const button=(label,action,symbol,cls='')=>'<button type="button" class="dash-btn '+cls+'" data-doc="'+action+'">'+icon(symbol,16)+label+'</button>';
  function render(){
    if(area.hidden)return;
    area.innerHTML='<div class="page-title"><h1>PDF chat</h1><span class="chip">'+icon('lock',14)+' In-memory index</span></div>'+
    '<input hidden id="pdfInput" type="file" accept="application/pdf,.pdf">'+
    (!index?'<section class="dropzone" id="pdfDrop"><div class="pdf-emblem">'+icon('file',40)+'</div><h2>'+(loading?'Reading pages…':'Ask questions about a PDF')+'</h2><p>Drop a text PDF here or choose one from your device.<br>12 MB maximum · 150 pages · No OCR</p>'+
      (loading?button('Cancel','stop','x'):'<div class="dash-actions">'+button('Choose PDF','choose','upload','solid')+button('Try sample PDF','sample','file')+'</div>')+
      '<p role="alert" class="doc-error">'+esc(failure)+'</p></section><p class="privacy-line">Text extraction and search run in this tab. You review matching passages before sending them to a model. Reloading removes the document.</p>':
    '<section class="doc-room"><div class="doc-bar">'+icon('file',24)+'<div><strong>'+esc(name)+'</strong><small>'+index.pageCount+' pages · '+esc(modeTitle())+'</small></div>'+
      (!pending?button('Remove','remove','trash'):'')+'</div><div id="docFeed" class="doc-feed" aria-live="polite"></div>'+
      '<form id="docForm"><textarea id="docInput" maxlength="2000" rows="2" aria-label="Question about this PDF" placeholder="Ask a question about this PDF…" required>'+esc(draft)+'</textarea>'+
      '<div class="doc-submit"><span>'+(isDemo()?'Local excerpts · No AI model':'Review sources before sending')+'</span><button class="dash-btn solid" type="'+(pending?'button':'submit')+'" '+(pending?'data-doc="stop"':'')+'>'+icon(pending?'stop':'arrow',16)+(pending?'Stop':'Ask')+'</button></div></form></section>');
    $('pdfInput').onchange=e=>{const file=e.target.files[0];if(file)load(file)};
    if($('pdfDrop')){
      const zone=$('pdfDrop');
      zone.ondragover=e=>{e.preventDefault();zone.classList.add('dragover')};
      zone.ondragleave=()=>zone.classList.remove('dragover');
      zone.ondrop=e=>{e.preventDefault();zone.classList.remove('dragover');const f=e.dataTransfer.files[0];if(f&&!loading)load(f)};
    }
    if(!index)return;
    drawMessages();
    $('docInput').disabled=!!pending;
    $('docInput').oninput=e=>draft=e.target.value;
    $('docInput').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('docForm').requestSubmit()}};
    $('docForm').onsubmit=e=>{
      e.preventDefault();
      const question=$('docInput').value.trim();
      if(!question||pending)return;
      const sources=retrieve(index,question);
      if(!sources.length||isDemo())return respond(question,sources,true);
      confirm('Share selected passages?', '<p>This question and the following excerpts will go to <strong>'+esc(modeTitle())+'</strong>. The PDF file stays in this tab.</p><p class="doc-review">'+esc(question)+'</p>'+sourceList(sources)+'<div class="modal-actions"><button class="button ghost" data-close-modal>Cancel</button><button class="button primary" id="docApprove">Send to model</button></div>',()=>respond(question,sources,false));
    };
  }
  const sourceList=sources=>sources.map(s=>'<details class="passage"><summary>Page '+s.page+' · '+esc(s.text.slice(0,52))+(s.text.length>52?'…':'')+'</summary><p>'+esc(s.text)+'</p></details>').join('');
  function drawMessages(){
    const feed=$('docFeed');if(!feed)return;
    feed.innerHTML=messages.length?messages.map(m=>'<article><div class="doc-q">'+esc(m.question)+'</div><div class="doc-reply">'+icon('spark',17)+'<div><strong>'+esc(m.title)+'</strong><p>'+esc(m.answer||'Reading selected passages…')+'</p>'+sourceList(m.sources)+'</div></div></article>').join(''):
    '<div class="doc-intro">'+icon('search',32)+'<h2>What would you like to know?</h2><p>'+(isDemo()?'Search returns matching sentences with page numbers. Connect AI before choosing a private file, as sign-in reloads this tab.':'Only the passages you approve will be sent to the model.')+'</p><div class="dash-actions">'+button('Summarize','summary','list')+(name==='Orion field notes.pdf'?button('What is the pilot budget?','budget','chat'):'')+'</div></div>';
    feed.scrollTop=feed.scrollHeight;
  }
  async function respond(question,sources,local){
    draft='';
    const reply={question,sources,title:local?'Local excerpts':modeTitle(),answer:''};
    messages.push(reply);messages=messages.slice(-24);
    if(local){reply.answer=localExcerpt(question,sources);render();$('docInput')?.focus();return}
    const controller=new AbortController();pending=controller;render();
    try{
      const result=await ask({...documentRequest(question,sources),signal:controller.signal,onDelta:delta=>{reply.answer+=delta;drawMessages()}});
      reply.answer=result;
    }catch(e){reply.answer=controller.signal.aborted?'Request stopped.':e.message;reply.title='Could not complete answer'}
    finally{pending=null;render();$('docInput')?.focus()}
  }
  async function load(file){
    if(pending)return;
    const controller=new AbortController();pending=controller;loading=true;failure='';render();
    try{
      if(file&&file.size>12*1024*1024)throw Error('Choose a PDF under 12 MB.');
      const bytes=file?new Uint8Array(await file.arrayBuffer()):samplePDF();
      if(!new TextDecoder().decode(bytes.slice(0,1024)).includes('%PDF-'))throw Error('Choose a valid PDF file.');
      const pdf=await import('./pdf.min.mjs');
      pdf.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.mjs',import.meta.url).href;
      controller.signal.throwIfAborted();
      const pages=await extractPages(bytes,pdf,controller.signal);
      controller.signal.throwIfAborted();
      index=indexPages(pages);name=file?.name||'Orion field notes.pdf';messages=[];draft='';
    }catch(e){
      if(!controller.signal.aborted)failure=e.message.includes('imported module')?'PDF reader unavailable. Run npm install and npm run build, then reload.':e.message;
    }finally{loading=false;pending=null;render()}
  }
  area.onclick=e=>{
    const action=e.target.closest('[data-doc]')?.dataset.doc;
    if(action==='choose')$('pdfInput').click();
    if(action==='sample')load();
    if(action==='stop')pending?.abort();
    if(action==='remove'&&!pending){index=null;name='';messages=[];draft='';failure='';render()}
    if(action==='summary'||action==='budget'){
      $('docInput').value=action==='summary'?'Summarize the main points.':'What is the pilot budget?';draft=$('docInput').value;
      $('docForm').requestSubmit();
    }
  };
  return {render,busy:()=>!!pending,hasFile:()=>!!index};
}
