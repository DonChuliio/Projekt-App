import {currentOwner} from '../utils/view-state.js?v=1.122';
export function autosave({input,feedback,save,shouldSave=()=>true,onSaved=()=>{},delay=500,retry,initialDirty=false}){
 const owner=currentOwner();let dirty=initialDirty,revision=initialDirty?1:0,queued=-1,timer,pending=Promise.resolve(),disposed=false;
 const live=()=>!disposed&&owner===currentOwner();
 const text=(s,error=false)=>{if(live()){feedback.textContent=s;feedback.className=error?'ui-error':'ui-muted';if(retry)retry.hidden=!error;}};
 function flush(){clearTimeout(timer);if(!live()||!dirty)return pending;const value=input.value,edit=revision;if(!shouldSave(value)){if(queued<0)dirty=false;text('Leerer Entwurf – noch nicht gespeichert.');return pending;}if(queued===edit)return pending;queued=edit;text('Speichert …');
  pending=pending.catch(()=>{}).then(async()=>{if(!live())return;try{const result=await save(value);if(!live())return;onSaved(result,value);if(edit===revision){dirty=false;text('Gespeichert.');}}catch{if(live()){queued=-1;text('Speichern fehlgeschlagen. Eingaben bleiben erhalten; erneut versuchen.',true);}}});return pending;
 }
 input.addEventListener('input',()=>{if(!live())return;dirty=true;revision++;text('Noch nicht gespeichert.');clearTimeout(timer);timer=setTimeout(flush,delay);});
 input.addEventListener('blur',flush);
 return {flush,get dirty(){return dirty;},dispose(){disposed=true;clearTimeout(timer);}};
}
