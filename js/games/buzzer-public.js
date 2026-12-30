import { buzzerRpc as gameRpc } from './buzzer-api.js?v=1.122';
import { watchBuzzer } from './buzzer-live.js?v=1.118';
import { createGameEffects } from './effects.js?v=1.122';
const root=document.getElementById('buzzer-public'),token=new URL(location.href).searchParams.get('game');
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
let state=null,player=null,choice='',busy=false,connected=false,fresh=false,error='',stop=()=>{},generation=0,reading=false,again=false;
const key='dock-buzzer-player:'+token;
try{player=localStorage.getItem(key);}catch{}
const rpc=(action,args={})=>gameRpc('buzzer_play',{p_token:token,p_action:action,p_player:player,...args});
const effects=createGameEffects('buzzer',()=>({p_token:token,p_player:player}));
function paint(){
 effects.update(player&&state&&state.state!=='ended',state?.effects_anchor);
 root.replaceChildren(el('h1',state?.name||'Buzzer'));
 if(error){const p=el('p',error);p.setAttribute('role','status');const retry=el('button','Erneut verbinden');retry.onclick=start;root.append(p,retry);}
 if(!state)return;
 root.append(el('h2','Runde '+state.round));
 if(state.state==='ended')root.append(el('p','Dieses Spiel ist beendet.'));
 else if(!player){
  const form=el('form'),select=el('select');select.setAttribute('aria-label','Dein Name');select.required=true;
  const blank=el('option','Deinen Namen auswählen');blank.value='';select.append(blank);
  for(const p of state.players){const o=el('option',p.name);o.value=p.id;select.append(o);}select.value=choice;select.onchange=()=>choice=select.value;
  const b=el('button','Namen bestätigen');b.type='submit';b.disabled=busy||!connected;form.append(select,b);
  form.onsubmit=async e=>{e.preventDefault();if(!select.value||busy)return;const chosen=select.value;await action('join',{p_player:chosen},()=>{player=chosen;try{localStorage.setItem(key,player);}catch{}});};
  root.append(form,el('p','Wähle nur deinen eigenen Namen. Verwende für die Speicherung keinen privaten Tab.'));
 }else{
  const own=state.players.find(p=>p.id===player);root.append(el('p','Dein Name: '+own.name));
  if(state.state==='lobby')root.append(el('p','Warte, bis das Spiel in Dock gestartet wird.'));
  else{
   const current=state.players.find(p=>p.id===state.active_player);
   root.append(el('p',current?current.name+' ist dran.':own.blocked?'Du bist bis zur nächsten Runde gesperrt.':'Buzzer freigegeben.'));
   const buzz=el('button','BUZZER');buzz.className='buzzer-pad';buzz.disabled=busy||!connected||!fresh||Boolean(current)||own.blocked;
   buzz.onclick=()=>action('buzz');root.append(buzz);
   if(current?.id===player){const controls=el('div');controls.className='buzzer-answer';
    for(const [label,name,path] of [['Richtig','correct','M4 12l5 5L20 6'],['Falsch','wrong','M5 5l14 14M19 5L5 19']]){const b=el('button');b.setAttribute('aria-label',label);b.className='buzzer-'+name;b.disabled=busy||!connected||!fresh;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',path);svg.append(p);b.append(svg);b.onclick=()=>action(name);controls.append(b);}root.append(controls);
   }
  }
 }
 if(!connected)root.append(el('p','Verbindung wird hergestellt … Buzzer gesperrt.'));
 root.append(el('h3','Punkte'));
 for(const p of state.players)root.append(el('p',p.name+' · '+p.score));
}
async function refresh(){
 if(reading){again=true;return;}reading=true;const epoch=generation;
 try{do{again=false;const next=await rpc('status');if(epoch!==generation)return;if(!state||next.revision>=state.revision)state=next;if(player&&!next.players.some(p=>p.id===player)){player=null;try{localStorage.removeItem(key);}catch{}}fresh=true;error='';paint();}while(again);}
 catch{if(epoch===generation){fresh=false;error='Spiel konnte nicht geladen werden. Verbindung erneut herstellen.';paint();}}
 finally{reading=false;if(again){again=false;refresh();}}
}
async function action(name,args={},success=()=>{}){
 if(busy||!connected||(name!=='join'&&!fresh))return;busy=true;paint();const epoch=generation;
 try{const next=await rpc(name,{p_round:state.round,p_attempt:state.attempt,...args});if(epoch!==generation)return;success();if(!state||next.revision>=state.revision)state=next;error='';}
 catch(e){if(epoch===generation){fresh=false;error=e.message;}}
 finally{busy=false;paint();refresh();}
}
function start(){stop();generation++;connected=false;fresh=false;paint();stop=watchBuzzer(token,refresh,value=>{connected=value;if(!value)fresh=false;paint();});}
if(!token||!/^[a-f0-9]{64}$/.test(token))root.replaceChildren(el('p','Ungültiger Gruppenlink.'));
else{start();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){stop();connected=false;fresh=false;paint();}else start();});window.addEventListener('pagehide',()=>{generation++;stop();});window.addEventListener('pageshow',e=>{if(e.persisted)start();});window.addEventListener('online',start);}
