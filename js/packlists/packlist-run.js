import { loadPacklist, updatePacklist } from "../data/packlist-data.js?v=1.122";
import {getSession} from '../auth/auth.js';
import {el,button,progress,icon,status} from '../ui/components.js?v=1.122';
let generation=0;
document.addEventListener('dock:auth-changed',()=>{generation++;document.getElementById('packlist-run-content')?.replaceChildren();});
export async function initPacklistRun(){
 const c=document.getElementById('packlist-run-content');if(!c)return;const serial=++generation,owner=getSession()?.user?.id;if(!owner)return;c.replaceChildren(el('p','Packliste wird geladen …','ui-loading'));let p;
 try{p=await loadPacklist(sessionStorage.getItem('active-packlist-id'));}catch{if(serial===generation)c.replaceChildren(el('p','Packliste konnte nicht geladen werden.','ui-error'),button('Erneut versuchen',initPacklistRun));return;}
 if(serial!==generation||owner!==getSession()?.user?.id)return;if(!p){c.replaceChildren(el('p','Keine aktive Packliste gewählt.','ui-muted'));return;}c.replaceChildren();document.getElementById('packlist-run-title').textContent=p.name;p.buckets||=[];let checked=Array.isArray(p.progress)?p.progress:[],busy=false;
 const ids=items=>items.map(i=>i.id),count=items=>new Set(checked.filter(x=>ids(items).includes(x))).size,all=p.buckets.flatMap(b=>b.items||[]),overall=el('div'),groups=[];c.append(overall);
 const redraw=()=>{overall.replaceChildren(progress('Gesamt',count(all),all.length,'pack'));for(const g of groups)g.counter.replaceChildren(progress(g.bucket.name||'Kategorie',count(g.bucket.items),g.bucket.items.length));};
 async function write(body,apply){if(busy||owner!==getSession()?.user?.id)return;busy=true;const controls=[...c.querySelectorAll('button')];controls.forEach(n=>n.disabled=true);status(c,'Speichert …');try{await updatePacklist(p.id,body);if(serial!==generation||owner!==getSession()?.user?.id)return;apply();redraw();status(c,'Gespeichert.');}catch{if(serial===generation&&owner===getSession()?.user?.id)status(c,'Speichern fehlgeschlagen. Die bisherige Auswahl bleibt erhalten. Bitte erneut versuchen.',{error:true});}finally{busy=false;controls.forEach(n=>n.disabled=false);}}
 for(const b of p.buckets){b.items||=[];const s=el('section',undefined,'bucket'),h=el('div',undefined,'bucket-header'),t=button((b.name||'Kategorie')+' auf-/zuklappen',null,{iconName:'chevron',iconOnly:true});t.classList.add('ui-toggle');t.setAttribute('aria-expanded',String(!b.collapsed));h.append(t,el('h3',b.name||'Kategorie'));const counter=el('div'),content=el('div',undefined,'bucket-content');content.hidden=Boolean(b.collapsed);s.append(h,counter,content);groups.push({bucket:b,counter});
  if(!b.items.length)content.append(el('p','Noch keine Einträge in dieser Kategorie.','ui-muted'));
  for(const item of b.items){const row=button(item.text,async()=>{const next=checked.includes(item.id)?checked.filter(x=>x!==item.id):[...checked,item.id];await write({progress:next},()=>{checked=next;row.setAttribute('aria-pressed',String(checked.includes(item.id)));row.classList.toggle('packed',checked.includes(item.id));});});row.className='pack-item clickable';row.setAttribute('aria-pressed',String(checked.includes(item.id)));row.classList.toggle('packed',checked.includes(item.id));content.append(row);}
  t.onclick=()=>{const next=p.buckets.map(bucket=>bucket===b?{...bucket,collapsed:!b.collapsed}:bucket);write({buckets:next},()=>{b.collapsed=!b.collapsed;content.hidden=b.collapsed;t.setAttribute('aria-expanded',String(!b.collapsed));});};c.append(s);
 }
 redraw();
}
