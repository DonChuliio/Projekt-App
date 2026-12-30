import {watchView,currentOwner,messageNode} from '../utils/view-state.js?v=1.122';
import {el,button,field,status} from '../ui/components.js?v=1.122';
import { SUPABASE_URL, SUPABASE_KEY } from "../config/supabase.js";
import { getValidAccessToken } from "../auth/auth.js";
import { showView } from "../router.js";
import { loadPacklists, createPacklist, updatePacklist, deletePacklist } from "../data/packlist-data.js?v=1.122";
import { initPacklistEditor } from "./packlist-editor.js?v=1.122";
import { initPacklistRun } from "./packlist-run.js?v=1.122";

function setTitle(id,name){const el=document.getElementById(id);if(el)el.textContent=name;}
function selectPacklist(packlist, mode){
 sessionStorage.setItem("active-packlist-id",String(packlist.id));
 sessionStorage.setItem("packlist-run-mode",mode);
}

function openBringExport(packlist){
 document.getElementById("packlist-action-dialog")?.remove();
 document.getElementById("packlist-export-dialog")?.remove();

 const buckets=(packlist.buckets||[]).map(bucket=>({
  name:bucket.name||"Bucket",
  items:(bucket.items||[]).filter(item=>item?.text?.trim())
 }));

 const total=buckets.reduce((sum,bucket)=>sum+bucket.items.length,0);
 if(!total){alert("Diese Packliste enthält noch keine Einträge.");return;}

 const overlay=document.createElement("div");
 overlay.id="packlist-export-dialog";
 overlay.className="packlist-dialog-overlay";

 const dialog=document.createElement("div");
 dialog.className="packlist-dialog packlist-export-dialog";

 const title=document.createElement("h3");
 title.textContent="An Bring! exportieren";

 const text=document.createElement("p");
 text.textContent="Wähle aus, was an Bring! übergeben werden soll.";

 const bucketArea=document.createElement("div");
 const count=document.createElement("span");
 count.className="packlist-export-count";

 const updateCount=()=>{
  const selected=dialog.querySelectorAll('.packlist-export-item input[type="checkbox"]:checked').length;
  count.textContent=`${selected} von ${total} Einträgen ausgewählt`;
 };

 for(const bucket of buckets){
  if(!bucket.items.length)continue;

  const section=document.createElement("section");
  section.className="packlist-export-bucket";

  const head=document.createElement("label");
  head.className="packlist-export-bucket-head";
  const bucketCheck=document.createElement("input");
  bucketCheck.type="checkbox";
  bucketCheck.checked=true;
  const bucketName=document.createElement("span");
  bucketName.textContent=bucket.name;
  head.append(bucketCheck,bucketName);
  section.appendChild(head);

  const itemChecks=[];
  for(const item of bucket.items){
   const row=document.createElement("label");
   row.className="packlist-export-item";
   const check=document.createElement("input");
   check.type="checkbox";
   check.checked=true;
   check.dataset.itemText=item.text.trim();
   const label=document.createElement("span");
   label.textContent=item.text.trim();
   row.append(check,label);
   section.appendChild(row);
   itemChecks.push(check);

   check.addEventListener("change",()=>{
    bucketCheck.checked=itemChecks.every(input=>input.checked);
    bucketCheck.indeterminate=!bucketCheck.checked&&itemChecks.some(input=>input.checked);
    updateCount();
   });
  }

  bucketCheck.addEventListener("change",()=>{
   bucketCheck.indeterminate=false;
   itemChecks.forEach(input=>input.checked=bucketCheck.checked);
   updateCount();
  });

  bucketArea.appendChild(section);
 }

 const actions=document.createElement("div");
 actions.className="packlist-export-actions";

 const confirm=document.createElement("button");
 confirm.type="button";
 confirm.textContent="Auswahl bestätigen";
 confirm.onclick=async()=>{
  const items=[...dialog.querySelectorAll('.packlist-export-item input[type="checkbox"]:checked')]
   .map(input=>input.dataset.itemText)
   .filter(Boolean);
  if(!items.length){alert("Bitte mindestens einen Eintrag auswählen.");return;}

  confirm.disabled=true;
  confirm.textContent="Export wird vorbereitet...";

  try{
   const token=await getValidAccessToken();
   if(!token)throw new Error("Keine aktive Anmeldung.");

   const response=await fetch(`${SUPABASE_URL}/rest/v1/bring_exports`,{
    method:"POST",
    headers:{
     "apikey":SUPABASE_KEY,
     "Authorization":`Bearer ${token}`,
     "Content-Type":"application/json",
     "Prefer":"return=representation"
    },
    body:JSON.stringify({
     name:packlist.name||"Dock Packliste",
     items
    })
   });

   if(!response.ok)throw new Error("Export konnte nicht vorbereitet werden.");
   const created=(await response.json())[0];
   if(!created?.id)throw new Error("Keine Export-ID erhalten.");

   window.location.href=`https://dock-woad.vercel.app/api/bring-export?id=${encodeURIComponent(created.id)}`;
  }catch(error){
   console.warn("Bring!-Export fehlgeschlagen.");
   alert("Der Bring!-Export konnte nicht vorbereitet werden.");
   confirm.disabled=false;
   confirm.textContent="Auswahl bestätigen";
  }
 };

 const cancel=document.createElement("button");
 cancel.type="button";
 cancel.className="packlist-dialog-cancel";
 cancel.textContent="Abbrechen";
 cancel.onclick=()=>overlay.remove();

 actions.append(count,confirm,cancel);
 dialog.append(title,text,bucketArea,actions);
 overlay.appendChild(dialog);
 (document.getElementById('app')||document.body).appendChild(overlay);
 updateCount();

 overlay.onclick=e=>{if(e.target===overlay)overlay.remove();};
}

function openDialog(packlist){
 document.getElementById("packlist-action-dialog")?.remove();
 const overlay=document.createElement("div"); overlay.id="packlist-action-dialog"; overlay.className="packlist-dialog-overlay";
 const dialog=document.createElement("div"); dialog.className="packlist-dialog";
 const title=document.createElement("h3"); title.textContent=packlist.name;
 const text=document.createElement("p"); text.textContent="Was möchtest du machen?";
 const cont=document.createElement("button"); cont.textContent="Fortsetzen";
 cont.onclick=async()=>{overlay.remove();selectPacklist(packlist,"continue");setTitle("packlist-run-title",packlist.name);showView("packlist-run");await initPacklistRun();};
 const fresh=document.createElement("button"); fresh.textContent="Neu starten";
 fresh.onclick=async()=>{overlay.remove();await updatePacklist(packlist.id,{progress:[]});packlist.progress=[];selectPacklist(packlist,"continue");setTitle("packlist-run-title",packlist.name);showView("packlist-run");await initPacklistRun();};
 const edit=document.createElement("button"); edit.textContent="Liste bearbeiten";
 edit.onclick=async()=>{overlay.remove();selectPacklist(packlist,"edit");setTitle("packlist-edit-title",packlist.name);showView("packlist-edit");await initPacklistEditor();};
 const bring=document.createElement("button"); bring.textContent="An Bring! exportieren";
 bring.onclick=()=>openBringExport(packlist);
 const remove=document.createElement("button"); remove.className="packlist-dialog-delete"; remove.textContent="Liste löschen";
 remove.onclick=async()=>{if(!confirm("Packliste wirklich löschen?"))return;await deletePacklist(packlist.id);overlay.remove();await renderPacklists();};
 const cancel=document.createElement("button"); cancel.className="packlist-dialog-cancel";cancel.textContent="Abbrechen";cancel.onclick=()=>overlay.remove();
 dialog.append(title,text,cont,fresh,edit,bring,remove,cancel);overlay.appendChild(dialog);(document.getElementById('app')||document.body).appendChild(overlay);
 overlay.onclick=e=>{if(e.target===overlay)overlay.remove();};
}
let listGeneration=0;
export async function renderPacklists(){
 const list=document.getElementById('packlists-list'),view=document.querySelector('[data-view="packlists"]'),owner=currentOwner(),serial=++listGeneration;if(!list||!owner||view?.classList.contains('hidden'))return;
 messageNode(list,'Packlisten werden geladen …');
 try{const rows=await loadPacklists();if(serial!==listGeneration||owner!==currentOwner())return;list.replaceChildren();if(!rows.length)messageNode(list,'Noch keine Packlisten. Lege eine neue Packliste an.');for(const p of rows){const li=el('li'),b=button(p.name,()=>openDialog(p));b.className='packlist-open';li.append(b);list.append(li);}}
 catch{if(serial===listGeneration&&owner===currentOwner())messageNode(list,'Packlisten konnten nicht geladen werden.',{error:true,retry:renderPacklists});}
}
export function initPacklists(){
 const add=document.getElementById('create-packlist');if(!add)return;
 if(!add.dataset.ready){add.dataset.ready='1';add.onclick=()=>{
  const existing=document.getElementById('packlist-create-form');if(existing){existing.querySelector('input').focus();return;}
  const form=el('form');form.id='packlist-create-form';form.append(el('h3','Neue Packliste'));const name=field(form,'Name der Packliste',{required:true});name.maxLength=200;
  const actions=el('div',undefined,'ui-actions'),save=button('Speichern',null,{intent:'primary'});save.type='submit';let busy=false;actions.append(save,button('Abbrechen',()=>{if(!busy)form.remove();}));form.append(actions);add.after(form);name.focus();
  form.addEventListener('submit',async e=>{e.preventDefault();if(busy||!name.value.trim())return;busy=true;const owner=currentOwner();status(form,'Speichert …');form.querySelectorAll('button,input').forEach(n=>n.disabled=true);try{await createPacklist(name.value.trim());if(owner!==currentOwner())return;form.remove();await renderPacklists();status(document.querySelector('[data-view="packlists"]'),'Gespeichert.');}catch{if(owner===currentOwner())status(form,'Speichern fehlgeschlagen. Dein Name bleibt erhalten. Bitte erneut versuchen.',{error:true});}finally{busy=false;form.querySelectorAll('button,input').forEach(n=>n.disabled=false);}});
 };}
 watchView('packlists',{load:renderPacklists,clear:()=>{listGeneration++;document.getElementById('packlists-list')?.replaceChildren();document.getElementById('packlist-create-form')?.remove();}});
}
