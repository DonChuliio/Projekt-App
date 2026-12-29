import { getSession } from '../auth/auth.js';

export const currentOwner = () => getSession()?.user?.id || null;

// Fetch only for an authenticated visible view. Ignore responses from an earlier
// visit or account; login and reopening both get a fresh attempt after an error.
export function watchView(name, { load, clear = () => {}, leave = () => {} }) {
 const view=document.querySelector(`[data-view="${name}"]`);if(!view)return;
 let generation=0,previous=currentOwner();
 const visible=()=>!view.classList.contains('hidden');
 function refresh(){const owner=currentOwner(),serial=++generation;
  if(owner!==previous){clear();previous=owner;}
  if(!visible()||!owner)return;
  const context={owner,current:()=>serial===generation&&owner===currentOwner()&&visible()};
  Promise.resolve(load(context)).catch(()=>{});
 }
 new MutationObserver(()=>{if(visible())refresh();else{generation++;leave();}}).observe(view,{attributes:true,attributeFilter:['class']});
 document.addEventListener('dock:auth-changed',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible())refresh();});
 window.addEventListener('pagehide',leave);refresh();return {refresh,view};
}

export function messageNode(root, text, {error=false,retry}={}) {
 const box=document.createElement('div');box.className='ui-feedback';box.setAttribute('role','status');
 const p=document.createElement('p');p.className=error?'ui-error':'ui-muted';p.textContent=text;box.append(p);
 if(retry){const b=document.createElement('button');b.type='button';b.className='ui-secondary';b.textContent='Erneut versuchen';b.addEventListener('click',retry);box.append(b);}
 root.replaceChildren(box);return box;
}

// Autosave is serialized and snapshots values. Failed loads never permit writes.
// A failed save keeps the input and can be retried; stale account responses never
// mark newer edits as saved. No document text, tokens or server errors are logged.
export function calculationView({name,inputs,error,results,load,save,read,complete,valid,apply,calculate,clearSummary}) {
 const view=document.querySelector(`[data-view="${name}"]`);if(!view)return;
 const state=document.createElement('p');state.className='ui-muted';state.setAttribute('role','status');error.before(state);
 const retry=document.createElement('button');retry.type='button';retry.className='ui-secondary';retry.textContent='Erneut versuchen';retry.hidden=true;error.after(retry);
 let ready=false,dirty=false,revision=0,timer=null,pending=Promise.resolve(),owner=null,mode='load',watch,queuedRevision=-1;
 const active=()=>currentOwner()===owner&&!view.classList.contains('hidden');
 const disable=value=>inputs.forEach(n=>n.disabled=value);
 const hideError=()=>{error.classList.add('hidden');retry.hidden=true;};
 function evaluate(interacted=false){hideError();results.classList.add('hidden');
  if(!complete()){state.textContent='Eigene Werte eingeben. Die Berechnung erfolgt automatisch.';clearSummary('Noch keine Werte');return false;}
  const v=read();if(!valid(v)){if(interacted){error.textContent='Bitte gültige Werte für diese Berechnung eingeben.';error.classList.remove('hidden');}return false;}
  calculate(v);results.classList.remove('hidden');return true;
 }
 function flush(){clearTimeout(timer);if(!ready||!dirty||owner!==currentOwner()||!complete()||!valid(read()))return pending;
  const captured=read(),account=owner,edit=revision;if(queuedRevision===edit)return pending;queuedRevision=edit;mode='save';state.textContent='Speichert …';
  pending=pending.catch(()=>{}).then(async()=>{if(account!==currentOwner())return;try{
   await save(captured);if(account!==currentOwner())return;
   if(revision===edit){dirty=false;if(active()){hideError();state.textContent='Gespeichert.';}}
  }catch{if(account!==currentOwner())return;queuedRevision=-1;if(active()){error.textContent='Speichern fehlgeschlagen. Deine Eingaben bleiben erhalten.';error.classList.remove('hidden');state.textContent='Nicht gespeichert.';retry.hidden=false;}}});return pending;
 }
 async function reload(context){owner=context.owner;if(dirty){await flush();if(dirty)return;}
  ready=false;mode='load';disable(true);hideError();state.textContent='Wird geladen …';clearSummary('Wird geladen …');results.classList.add('hidden');
  try{const saved=await load();if(!context.current())return;
   inputs.forEach(n=>n.value='');if(saved)apply(saved);ready=true;
   if(saved){state.textContent=evaluate()?'Geladen.':'Gespeicherte Eingaben prüfen.';}else{clearSummary('Noch keine Werte');state.textContent='Noch keine gespeicherte Berechnung. Eigene Werte eingeben; Beispielzahlen sind Platzhalter.';}
  }catch{if(context.current()){error.textContent='Gespeicherte Berechnung konnte nicht geladen werden. Bitte erneut versuchen.';error.classList.remove('hidden');state.textContent='Nicht geladen.';retry.hidden=false;clearSummary('Nicht geladen');}}
  finally{if(context.current())disable(!ready);}
 }
 inputs.forEach(n=>n.addEventListener('input',()=>{if(!ready)return;dirty=true;revision++;evaluate(true);state.textContent='Noch nicht gespeichert.';clearTimeout(timer);timer=setTimeout(flush,700);}));
 retry.addEventListener('click',()=>mode==='save'?flush():watch.refresh());
 watch=watchView(name,{load:reload,leave:flush,clear:()=>{clearTimeout(timer);revision++;ready=false;dirty=false;owner=null;queuedRevision=-1;inputs.forEach(n=>n.value='');results.classList.add('hidden');clearSummary('Noch keine Werte');hideError();state.textContent='';disable(true);}});
 return {reload:()=>watch.refresh(),flush};
}
