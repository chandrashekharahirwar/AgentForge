import {portableGraph} from './builder.js';

const labels={passkey:'Passkey',github:'GitHub',google:'Google'};
const $=id=>document.getElementById(id);
const url='/api/cloud';
async function request(data){
  const response=await fetch(url,{credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000),
    ...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Could not open Cloud.');
  return result;
}
export function cloudLink(item,user,items){
  const link=item.cloud;
  if(!link||link.account!==user.key)return {};
  const found=items.find(row=>row.id===link.id);
  if(!found)return {};
  return {current:found,conflict:link.version!==found.version};
}
export function installCloud({modal,esc,icon,active,open,link,toast,busy,online}){
  const btn=(key,text,symbol,style='ghost')=>'<button class="button '+style+'" data-cloud="'+key+'">'+(symbol?icon(symbol,16):'')+text+'</button>';
  const status='<div class="af-notice" role="status" aria-live="polite"></div>';
  function show(message=''){
    if(busy())return toast('Finish the current task first.');
    modal('Private cloud','<div id="afCloud"><p role="status">Opening your library…</p></div>');
    const root=$('afCloud');
    const visible=()=>root.isConnected&&!$('modal').hidden;
    const notify=(value,ok=false)=>{
      const box=root.querySelector('.af-notice');
      if(box){box.textContent=value;box.classList.toggle('good',ok)}
    };
    let working=false;
    const wrap=fn=>async()=>{
      if(working||!visible())return;
      working=true;
      const controls=[...root.querySelectorAll('button')];
      controls.forEach(el=>el.disabled=true);
      try{await fn()}catch(error){
        const text=error.name==='NotAllowedError'?'Passkey request cancelled or unavailable. Try again on a supported device.':
          error.name==='AbortError'||error.name==='TimeoutError'?'Request interrupted. Refresh Cloud before retrying.':
          error.message||'Could not reach Cloud.';
        if(visible())notify(text);
      }finally{controls.forEach(el=>el.disabled=false);working=false}
    };
    function on(key,fn){
      const element=root.querySelector('[data-cloud="'+key+'"]');
      if(element)element.onclick=wrap(fn);
    }
    function signedOut(providers){
      const available=window.SimpleWebAuthnBrowser?.browserSupportsWebAuthn()&&window.isSecureContext;
      root.innerHTML='<div class="af-welcome"><i>'+icon('cloud',32)+'</i><strong>Take your workflows with you</strong>'+
        '<p>Save a workflow here and open a copy on another device. You choose what leaves this browser.</p></div>'+
        '<div class="af-stack">'+
        (available?btn('login','Sign in with a passkey','lock','primary')+btn('register','Create a new passkey','plus'):
          '<p>Use a browser with passkey support to sign in with a passkey.</p>')+
        providers.map(key=>btn(key,'Continue with '+labels[key],'arrowUp')).join('')+'</div>'+status+
        '<p class="af-caption">Use the same passkey or sign-in method on each device. A new passkey starts an empty library. Keep your passkey backed up to retain access.</p>'+
        '<span class="af-local">'+icon('lock',14)+' Local workflows stay available without an account.</span>';
      if(message)notify(message);
      for(const type of ['login','register'])on(type,async()=>{
        notify('Waiting for your device…',true);
        const {options}=await request({op:'options',type});
        if(!visible())return;
        const api=window.SimpleWebAuthnBrowser;
        const response=await (type==='login'?api.startAuthentication:api.startRegistration)({optionsJSON:options});
        if(!visible())return;
        await request({op:'verify',response});
        if(visible())show();
      });
      for(const provider of providers)on(provider,async()=>{
        if(online()&&!confirm('Signing in reloads this page. Unsaved PDF chat and your active model connection will close. Continue?'))return;
        const result=await request({op:'oauth',provider});
        if(visible())location.assign(result.url);
      });
    }
    async function library(user,notice=''){
      const call=data=>request({...data,account:user.key});
      const {items}=await call({op:'list'});
      if(!visible())return;
      const item=active();
      const {current,conflict}=cloudLink(item,user,items);
      const update=current&&!conflict;
      root.innerHTML='<div class="af-row af-account"><div>'+icon('lock')+' '+labels[user.method]+' · '+esc(user.key.slice(0,8))+'</div>'+
        btn('logout','Sign out')+'</div><div class="af-feature"><small>ON THIS DEVICE</small><strong>'+esc(item.graph.name)+'</strong>'+
        (conflict?'<p class="af-warning">A newer version exists. Open it below or save your edits as a new copy.</p>':'')+
        '<p>Saves prompts, node settings and default inputs. Remove private details first. Files, run history, memory contents and AI credentials stay on this device.</p>'+
        '<div class="af-buttons">'+btn('save',update?'Save changes':conflict?'Save new copy':'Save to cloud','upload','primary')+
        (update?btn('copy','Save new copy','copy'):'')+'</div></div>'+status+
        '<div class="af-row"><strong>Cloud workflows · '+items.length+'</strong>'+btn('refresh','Refresh')+'</div>'+
        (items.length?items.map((record,i)=>'<div class="af-row af-file"><div><strong>'+esc(record.name)+'</strong><small>v'+record.version+' · '+
          record.nodes+' nodes · '+esc(new Date(record.saved).toLocaleDateString())+'</small></div>'+btn('open'+i,'Open copy')+
          '<button class="icon-button" aria-label="Remove '+esc(record.name)+' from cloud" data-cloud="remove'+i+'">'+icon('trash')+'</button></div>').join(''):
          '<p class="af-caption">Your cloud library is empty. Save the current workflow above to get started.</p>')+
        '<p class="af-caption">Edits save locally. Use Save changes to update a cloud copy. Signing out leaves local copies on this device.</p>';
      if(notice)notify(notice,true);
      on('logout',async()=>{await request({op:'logout'});if(visible())show()});
      on('refresh',()=>library(user));
      const save=async replace=>{
        const graph=portableGraph(item.graph,{includeInput:true,share:true});
        notify('Saving your workflow…',true);
        const saved=await call(replace?{op:'update',id:current.id,version:current.version,graph}:{op:'create',graph});
        if(!visible())return;
        if(!link(item.id,{...saved,account:user.key}))return notify('Saved to Cloud. Reload before editing to refresh the local link.');
        await library(user,'Saved to cloud · version '+saved.version);
      };
      on('save',()=>save(update));on('copy',()=>save(false));
      items.forEach(({id,version,name},i)=>{
        on('open'+i,async()=>{
          const result=await call({op:'open',id});
          if(visible())open(portableGraph(result.graph,{share:true}),{account:user.key,id,version:result.version});
        });
        on('remove'+i,async()=>{
          if(!confirm('Permanently remove “'+name+'” from the cloud? Local copies will stay on this device.'))return;
          await call({op:'remove',id,version});
          if(visible())await library(user,'Cloud copy removed.');
        });
      });
    }
    if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
      root.innerHTML='<p>This local server works offline. Cloud sign-in is available on the hosted app. Export a JSON file and import it there to move a local workflow.</p>'+
        '<a class="button primary" href="https://agentforge-black.vercel.app/#cloud" rel="noopener noreferrer" target="_blank">Open hosted app '+icon('arrowUp')+'</a>';
      return;
    }
    request().then(data=>{
      if(!visible())return;
      return data.user?library(data.user):signedOut(data.providers);
    }).catch(error=>{
      if(!visible())return;
      root.innerHTML='<p>Could not open your cloud library. Workflows saved on this device are still available.</p>'+status+btn('retry','Try again')+btn('logout','Sign out');
      notify(error.message);
      on('retry',()=>show());
      on('logout',async()=>{await request({op:'logout'});if(visible())show()});
    });
  }
  return {show};
}
