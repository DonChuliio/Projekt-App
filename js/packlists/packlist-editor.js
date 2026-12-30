import {loadPacklist,updatePacklist} from '../data/packlist-data.js?v=1.122';
import {getSession} from '../auth/auth.js';
import {el,button,icon,status} from '../ui/components.js?v=1.122';
let generation=0;
document.addEventListener('dock:auth-changed',()=>{generation++;document.getElementById('packlist-edit-content')?.replaceChildren();});
export async function initPacklistEditor(){
 const root=document.getElementById('packlist-edit-content'),owner=getSession()?.user?.id,serial=++generation,id=sessionStorage.getItem('active-packlist-id');if(!root||!owner||!id)return;
 const live=()=>serial===generation&&owner===getSession()?.user?.id&&!document.querySelector('[data-view="packlist-edit"]').classList.contains('hidden');
 root.replaceChildren(el('p','Packliste wird geladen …','ui-loading'));let packlist,busy=false;
 try{packlist=await loadPacklist(id);if(!live())return;}catch{if(live())root.replaceChildren(el('p','Packliste konnte nicht geladen werden.','ui-error'),button('Erneut versuchen',initPacklistEditor));return;}
 if(!packlist){root.replaceChildren(el('p','Keine aktive Packliste gewählt.','ui-muted'));return;}packlist.buckets||=[];document.getElementById('packlist-edit-title').textContent=packlist.name;
 async function persist(next,{redraw=true,focusLast=false}={}){if(busy||!live())return;busy=true;const controls=[...root.querySelectorAll('button,input')];controls.forEach(n=>n.disabled=true);status(root,'Speichert …');root.querySelector('.packlist-save-retry')?.remove();
  try{await updatePacklist(id,{buckets:next.buckets,progress:next.progress||[]});if(!live())return;packlist=next;if(redraw)draw();status(root,'Gespeichert.');if(focusLast)root.querySelectorAll('.packlist-bucket-name').item(packlist.buckets.length-1)?.focus();}
  catch{if(live()){status(root,'Speichern fehlgeschlagen. Eingaben bleiben erhalten.',{error:true});const retry=button('Erneut speichern',()=>persist(next,{redraw,focusLast}));retry.className='packlist-save-retry';root.append(retry);}}
  finally{busy=false;controls.forEach(n=>n.disabled=false);}
 }
 function confirm(text,action){if(busy)return;root.querySelector('.ui-confirm')?.remove();const box=el('section',undefined,'ui-confirm');box.append(el('p',text),button('Löschen bestätigen',action,{intent:'danger'}),button('Abbrechen',()=>box.remove()));root.prepend(box);}
 function draw(){root.replaceChildren();if(packlist.buckets.length<5)root.append(button('Bucket hinzufügen',()=>{const next=structuredClone(packlist);next.buckets.push({id:crypto.randomUUID(),name:'',collapsed:false,items:[]});persist(next,{focusLast:true});},{intent:'primary'}));
  if(!packlist.buckets.length)root.append(el('p','Noch keine Kategorien. Füge einen Bucket hinzu.','ui-muted'));
  for(const bucket of packlist.buckets){bucket.items||=[];const section=el('section',undefined,'packlist-bucket-editor'),header=el('div',undefined,'packlist-bucket-header'),toggle=button('Bucket auf-/zuklappen',()=>{const next=structuredClone(packlist);next.buckets.find(b=>b.id===bucket.id).collapsed=!bucket.collapsed;persist(next);},{iconName:'chevron',iconOnly:true});toggle.classList.add('ui-toggle');toggle.setAttribute('aria-expanded',String(!bucket.collapsed));
   const title=el('input');title.className='packlist-bucket-name';title.value=bucket.name;title.placeholder='Bucketname';title.setAttribute('aria-label','Bucketname');title.onchange=()=>{const next=structuredClone(packlist);next.buckets.find(b=>b.id===bucket.id).name=title.value.trim();persist(next,{redraw:false});};
   const remove=button('Bucket löschen',()=>confirm('Bucket und seine Einträge wirklich löschen?',()=>{const next=structuredClone(packlist),ids=new Set(bucket.items.map(i=>i.id));next.buckets=next.buckets.filter(b=>b.id!==bucket.id);next.progress=(next.progress||[]).filter(i=>!ids.has(i));persist(next);}),{iconName:'trash',iconOnly:true,intent:'danger'});header.append(toggle,title,remove);section.append(header);
   if(!bucket.collapsed){const items=el('div',undefined,'packlist-editor-items');for(const item of bucket.items){const row=el('div',undefined,'packlist-editor-item');row.append(el('span',item.text),button('Item löschen',()=>{const next=structuredClone(packlist);next.buckets.find(b=>b.id===bucket.id).items=bucket.items.filter(i=>i.id!==item.id);next.progress=(next.progress||[]).filter(i=>i!==item.id);persist(next);},{iconName:'trash',iconOnly:true,intent:'danger'}));items.append(row);}
    const addRow=el('div',undefined,'packlist-add-item-row'),input=el('input');input.type='text';input.placeholder='Neues Item';input.setAttribute('aria-label','Neues Item');const add=()=>{if(busy||!input.value.trim())return;const next=structuredClone(packlist);next.buckets.find(b=>b.id===bucket.id).items.push({id:crypto.randomUUID(),text:input.value.trim()});persist(next);};addRow.append(button('Item hinzufügen',add,{intent:'primary',iconName:'plus',iconOnly:true}),input);input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add();}});items.append(addRow);section.append(items);
   }root.append(section);
  }
 }
 draw();
}
