import {appendGameList} from './list-ui.js?v=1.122';
import {showView} from '../router.js';
import { getSession,getValidAccessToken } from '../auth/auth.js';
import { buzzerRpc as gameRpc } from './buzzer-api.js?v=1.122';
import { watchBuzzer } from './buzzer-live.js?v=1.118';
export function initBuzzer(){
 const root=document.getElementById('buzzer-content'),view=document.querySelector('[data-view="buzzer"]');if(!root||!view)return;
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const button=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b;};
 let id=null,state=null,busy=false,epoch=0,serial=0,stop=()=>{},watched=null;
 const active=()=>getSession()?.user?.id&&!view.classList.contains('hidden');
 async function rpc(action,data={}){const owner=getSession()?.user?.id;if(!owner)throw Error('Bitte anmelden.');const token=await getValidAccessToken();if(owner!==getSession()?.user?.id)throw Error('Anmeldung geändert.');const result=await gameRpc('buzzer_manage',{p_action:action,p_game:id,p_data:data},token);if(owner!==getSession()?.user?.id)throw Error('Anmeldung geändert.');return result;}
 const message=text=>{let p=root.querySelector('[role="status"]');if(!p){p=el('p');p.setAttribute('role','status');root.prepend(p);}p.textContent=text;};
 async function run(fn){if(busy||!active())return;busy=true;const e=epoch;root.querySelectorAll('button,input').forEach(n=>n.disabled=true);try{await fn();if(e===epoch)await refresh();}catch(error){if(e===epoch)message(error.message);}finally{if(e===epoch){busy=false;root.querySelectorAll('button,input').forEach(n=>n.disabled=false);}}}
 function watch(token){if(token===watched)return;stop();watched=token;if(token)stop=watchBuzzer(token,()=>refresh().catch(e=>message(e.message)),()=>{});}
 async function refresh(){if(!active())return;if(!root.children.length)root.append(el('p','Spiele werden geladen …'));const e=epoch,s=++serial,next=await rpc(id?'view':'list');if(e!==epoch||s!==serial||!active())return;state=next;root.replaceChildren();if(id){watch(next.token);detail();}else{watch(null);list(next);}}
 function list(games){
  const form=el('form');form.className='buzzer-setup';const name=el('input');name.required=true;name.maxLength=100;name.value='Buzzer';name.setAttribute('aria-label','Spielname');
  const count=el('input');count.type='number';count.min=2;count.max=30;count.step=1;count.value='2';count.setAttribute('aria-label','Spieleranzahl');const names=el('div');let inputs=[];
  function people(){const n=Number(count.value);if(!Number.isInteger(n)||n<2||n>30)return;const previous=inputs.map(i=>i.value);names.replaceChildren();inputs=[];for(let i=0;i<n;i++){const label=el('label','Spieler '+(i+1)),input=el('input');input.required=true;input.maxLength=80;input.value=previous[i]||'';label.append(input);names.append(label);inputs.push(input);}}
  const title=el('label','Spielname'),number=el('label','Spieleranzahl');title.append(name);number.append(count);count.oninput=people;people();const create=el('button','Spiel erstellen');create.type='submit';form.append(title,number,names,create,button('Abbrechen',()=>{name.value='Buzzer';inputs.forEach(i=>i.value='');}));
  form.onsubmit=e=>{e.preventDefault();run(async()=>{const result=await rpc('create',{name:name.value,names:inputs.map(i=>i.value.trim())});id=result.id;});};root.append(el('h3','Spiel erstellen'),form);appendGameList(root,games,g=>{id=g.id;refresh().catch(e=>message(e.message));});
 }
 function detail(){
  root.append(el('h3',state.name),el('p',state.state==='ended'?'Beendet':'Runde '+state.round));
  if(state.state!=='ended'){
   const url=new URL('buzzer.html',location.href);url.searchParams.set('game',state.token);const input=el('input');input.readOnly=true;input.value=url.href;input.setAttribute('aria-label','Gruppenlink');const link=el('a','Selbst mitspielen');link.href=url.href;link.target='_blank';link.rel='noopener';
   root.append(input,button('Link kopieren',async()=>{try{await navigator.clipboard.writeText(url.href);message('Link kopiert.');}catch{input.focus();input.select();message('Bitte den markierten Link kopieren.');}}),link);
  }
  const panel=el('details');panel.open=true;panel.append(el('summary','Spieler und Punkte'));for(const p of state.players)panel.append(el('p',p.name+' · '+p.score+' Punkte'+(p.joined?' · Im Spiel':' · Noch nicht beigetreten')+(state.active_player===p.id?' · Ist dran':p.blocked?' · Gesperrt':'')));root.append(panel);
  if(state.state==='lobby')root.append(button('Spiel starten',()=>run(()=>rpc('start'))));
  if(state.state==='active')root.append(button('Runde freigeben',()=>run(()=>rpc('release',{round:state.round,attempt:state.attempt}))),button('Spiel beenden',()=>run(()=>rpc('end'))));
  root.append(button('Spiel löschen',()=>run(async()=>{await rpc('delete');id=null;watch(null);})));
 }
 view.querySelector('.back-button')?.addEventListener('click',()=>{if(busy)return;if(id){id=null;watch(null);refresh().catch(e=>message(e.message));}else showView('games');});
 const reset=()=>{epoch++;serial++;stop();watched=null;id=null;state=null;busy=false;root.replaceChildren();};
 new MutationObserver(()=>{if(active())refresh().catch(e=>message(e.message));else reset();}).observe(view,{attributes:true,attributeFilter:['class']});
 document.addEventListener('dock:auth-changed',()=>{reset();if(active())refresh().catch(e=>message(e.message));});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){stop();watched=null;}else if(active())refresh().catch(e=>message(e.message));});
 window.addEventListener('pagehide',()=>{stop();watched=null;});window.addEventListener('pageshow',()=>{if(active())refresh().catch(e=>message(e.message));});
}
