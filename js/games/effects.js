import {gameRpc} from './api.js?v=1.122';
import {watchEffects} from './effects-live.js?v=1.120';
const groups={'Smileys & Emotion':'Gesichter & Gefühle','People & Body':'Menschen & Körper','Component':'Bestandteile','Animals & Nature':'Tiere & Natur','Food & Drink':'Essen & Trinken','Travel & Places':'Reisen & Orte','Activities':'Aktivitäten','Objects':'Objekte','Symbols':'Symbole','Flags':'Flaggen'};
const synonyms={'lachen':'laugh grin smile joy','herz':'heart love','kuss':'kiss','feuer':'fire','traurig':'sad cry','daumen':'thumb','applaus':'clap','party':'party confetti','sonne':'sun','hund':'dog','katze':'cat','bier':'beer','glück':'luck clover','augen':'eyes','winken':'wave','schlafen':'sleep','cool':'sunglasses','essen':'food','deutschland':'germany'};
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
export function createGameEffects(kind,credentials){
 const root=node('div',undefined,'game-effects'),overlay=node('div',undefined,'effects-overlay'),open=node('button',undefined,'effects-open'),dialog=node('dialog',undefined,'effects-picker');
 open.type='button';open.setAttribute('aria-label','Reaktion senden');open.hidden=true;open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14q4 5 8 0M8 9h.01M16 9h.01"/></svg>';
 overlay.setAttribute('aria-hidden','true');root.append(overlay,open,dialog);document.body.append(root);
 let identity='',stop=()=>{},connected=false,players=[],seen=new Set(),cooldown=0,closed=false,data,menuVersion=0,active=false,wanted=false,cursor=null,epoch=null,anchor=null,checking=false,checkAgain=false,generation=0;
 const args=()=>{const c=credentials();return {p_kind:kind,p_token:c?.p_token,p_identity:kind==='buzzer'?c?.p_player:c?.p_secret};};
 async function success(){
  if(!active)return;if(checking){checkAgain=true;return;}checking=true;const version=generation;
  try{do{checkAgain=false;const result=await gameRpc('game_success',{...args(),p_after:cursor,p_anchor:anchor});if(version!==generation||!active)return;
   if(!result)return;if(epoch!==null&&epoch!==result.epoch)overlay.replaceChildren();epoch=result.epoch;cursor=result.cursor;
   for(const e of result.events||[])receive({id:'success:'+e.id,type:'success'});
  }while(checkAgain);}catch{/* Cosmetic failures never block play. */}finally{checking=false;if(checkAgain&&active){checkAgain=false;success();}}
 }
 const close=()=>{menuVersion++;dialog.close();dialog.replaceChildren();open.focus();};
 function receive(p){
  if(!active||document.hidden||!p||typeof p.id!=='string'||seen.has(p.id))return;
  if(p.type!=='success'&&(p.type!=='reaction'||typeof p.emoji!=='string'||p.emoji.length>40||typeof p.sender!=='string'))return;
  seen.add(p.id);if(seen.size>200)seen.delete(seen.values().next().value);
  if(overlay.children.length>=4)overlay.children[0].remove();
  const layer=node('div',undefined,'effects-layer');overlay.append(layer);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(p.type==='reaction'){
   layer.append(node('span',p.sender.slice(0,80),'effects-sender'));
   for(let i=0;i<12;i++){const n=node('span',p.emoji,'effects-emoji');n.style.cssText=`left:${4+Math.random()*88}%;font-size:${24+Math.random()*20}px;--rotation:${Math.random()*70-35}deg;animation-delay:${i*22}ms`;layer.append(n);}
  }else for(let i=0;i<70;i++){
   const n=node('i',undefined,'effects-confetti');const left=i%2===0;
   n.style.cssText=`left:${left?0:100}%;--x:${(left?1:-1)*(8+Math.random()*65)}vw;--rise:${-40-Math.random()*40}vh;--fall:${10+Math.random()*30}vh;--rotation:${Math.random()*1000}deg;background:${['#f1bc48','#dd67a3','#55c6b5','#7f9ef2','#ece8df'][i%5]};animation-delay:${Math.random()*120}ms`;layer.append(n);
  }
  if(reduced)layer.classList.add('effects-reduced');setTimeout(()=>layer.remove(),2400);
 }
 async function picker(){
  if(!connected||Date.now()<cooldown)return;
  const version=++menuVersion;dialog.replaceChildren();dialog.append(node('h2','Reaktion senden'));
  const cancel=node('button','Schließen');cancel.type='button';cancel.onclick=close;dialog.append(cancel);dialog.showModal();
  const status=node('p','Teilnehmer werden geladen …');dialog.append(status);
  try{
   const auth=await gameRpc('game_reactions',args());
   if(version!==menuVersion)return;players=auth.players;status.remove();
   if(!players.length){dialog.append(node('p','Noch niemand anderes verbunden.'));return;}
   const list=node('div',undefined,'effects-recipients');dialog.append(list);
   for(const p of players){const b=node('button',p.name);b.type='button';b.onclick=()=>choose(p,version);list.append(b);}
  }catch{status.textContent='Verbindung nicht verfügbar. Bitte erneut versuchen.';}
 }
 async function choose(target,version){
  dialog.replaceChildren();dialog.append(node('h2','An '+target.name));const back=node('button','Zurück'),cancel=node('button','Schließen');back.type=cancel.type='button';back.onclick=()=>{close();picker();};cancel.onclick=close;dialog.append(back,cancel);
  const status=node('p','Emojis werden geladen …');status.setAttribute('role','status');dialog.append(status);
  try{
   data??=await import('./emoji-data.js?v=1.119').then(m=>m.loadEmoji());
   if(version!==menuVersion)return;status.textContent='';
   const search=node('input');search.type='search';search.placeholder='Emoji suchen';search.setAttribute('aria-label','Emoji suchen');const category=node('select');category.setAttribute('aria-label','Emoji-Kategorie');
   for(const g of ['Alle',...Object.keys(groups)]){const o=node('option',groups[g]||g);o.value=g;category.append(o);}
   category.value='Alle';
   const grid=node('div',undefined,'effects-grid');dialog.append(search,category,grid);
   const paint=()=>{
    const q=search.value.toLowerCase().trim(),terms=(synonyms[q]||q).split(' ');grid.replaceChildren();
    const rows=data.filter(([emoji,name,group])=>(category.value==='Alle'||category.value===group)&&(!q||emoji===q||terms.some(t=>name.toLowerCase().includes(t))));
    // Paging keeps the native picker responsive on iPhone while every sequence stays reachable.
    let offset=0;const more=node('button','Weitere anzeigen');more.type='button';
    const batch=()=>{more.remove();for(const [emoji,name] of rows.slice(offset,offset+120)){const b=node('button',emoji);b.type='button';b.title=name;b.setAttribute('aria-label',name);b.onclick=async()=>{
      if(Date.now()<cooldown)return;cooldown=Date.now()+2000;grid.querySelectorAll('button').forEach(n=>n.disabled=true);
      try{await gameRpc('game_reactions',{...args(),p_action:'send',p_to:target.id,p_emoji:emoji});if(version===menuVersion)close();}catch(e){if(version!==menuVersion)return;status.textContent=e.message;grid.querySelectorAll('button').forEach(n=>n.disabled=false);}
     };grid.append(b);}offset+=120;if(offset<rows.length){more.onclick=batch;grid.append(more);}};batch();if(!rows.length)grid.append(node('p','Keine passenden Emojis.'));
   };search.oninput=category.onchange=paint;paint();
  }catch{if(version===menuVersion)status.textContent='Emoji-Auswahl konnte nicht geladen werden. Das Spiel bleibt nutzbar.';}
 }
 open.onclick=picker;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 function update(enabled,snapshot){
  if(closed)return;wanted=Boolean(enabled);active=wanted&&!document.hidden;const c=credentials(),next=active&&c?.p_player?kind+':'+c.p_player:'';
  if(next!==identity){stop();stop=()=>{};identity=next;connected=false;open.hidden=true;menuVersion++;generation++;cursor=null;epoch=null;anchor=snapshot||null;if(dialog.open)dialog.close();overlay.replaceChildren();
   if(next)stop=watchEffects(()=>gameRpc('game_reactions',args()),p=>p.type==='success-hint'?success():receive(p),value=>{connected=value;open.hidden=!value||!active;if(!value&&dialog.open)close();});
  }open.hidden=!active||!connected;
  if(active){anchor??=snapshot||null;success();}
 }
 const visibility=()=>update(wanted);document.addEventListener('visibilitychange',visibility);
 const pause=()=>{const keep=wanted;update(false);wanted=keep;},resume=()=>update(wanted);
 window.addEventListener('pagehide',pause);window.addEventListener('pageshow',resume);
 const destroy=()=>{closed=true;active=false;stop();generation++;menuVersion++;root.remove();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pause);window.removeEventListener('pageshow',resume);};
 return {update,destroy};
}
