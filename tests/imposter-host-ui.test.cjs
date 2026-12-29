const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {Node}=require('./helpers/game-dom.cjs');
const invite='a'.repeat(64),otherInvite='b'.repeat(64),calls=[],hosts=new Map();let sequence=0,gate=null;
function memory(){const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m};}
async function rpc(name,args){calls.push({name,args});if(gate)return gate(name,args);
 if(name==='imposter_host_enter'){
  if(args.p_mode==='resume'){const h=[...hosts.values()].find(h=>h.secret===args.p_secret);if(!h)throw Error('Host-Zuordnung nicht verfügbar');return {...h};}
  const key=args.p_name.trim().toLowerCase();if(args.p_mode==='register'){if(hosts.has(key))throw Error('Dieser Name ist bereits vergeben.');const n=++sequence,h={id:'host-'+n,name:args.p_name.trim(),secret:n.toString(16).padStart(64,'0'),games:[]};hosts.set(key,h);return {...h};}
  if(!hosts.has(key))throw Error('Dieser Host-Name ist nicht bekannt.');return {...hosts.get(key)};
 }
 const h=[...hosts.values()].find(h=>h.secret===args.p_secret);assert.ok(h,'credential required');
 if(args.p_action==='list')return h.games.map(g=>({id:g.game.id,name:g.game.name,state:g.game.state}));
 if(args.p_action==='create'){const g={game:{id:'game-'+(++sequence),name:args.p_data.name,state:'draft',imposters:1,token:null},players:[],history:[]};h.games.push(g);return {id:g.game.id};}
 const g=h.games.find(g=>g.game.id===args.p_game);assert.ok(g,'game scoped to host');
 if(args.p_action==='view')return JSON.parse(JSON.stringify(g));
 if(args.p_action==='rename')g.game.name=args.p_data.name;
 if(args.p_action==='delete')h.games=h.games.filter(x=>x!==g);
 if(args.p_action==='player')g.players.push({id:'person-'+g.players.length,name:args.p_data.name,active:true});
 if(args.p_action==='configure')Object.assign(g.game,args.p_data);
 if(args.p_action==='start'){g.game.state='active';g.game.token='c'.repeat(64);}
 if(args.p_action==='weights')return {blocked:false};
 return {};
}
function page(storage=memory(),token=invite,{visible=true}={}){
 const root=new Node('main'),view=new Node('section'),identity=new Node('header'),back=new Node('button'),home=new Node('button');const events={},timers=new Set();
 const doc={visibilityState:visible?'visible':'hidden',getElementById(){return null;},querySelector(){return null;},createElement:t=>new Node(t),createElementNS:(_,t)=>new Node(t),addEventListener:(k,f)=>(events[k]??=new Set()).add(f),removeEventListener:(k,f)=>events[k]?.delete(f)};
 const win={localStorage:storage,addEventListener:(k,f)=>(events[k]??=new Set()).add(f),removeEventListener:(k,f)=>events[k]?.delete(f)};
 const ctx={document:doc,window:win,URL,URLSearchParams,location:{href:'https://example.invalid/imposter-host.html',hash:''},navigator:{clipboard:{writeText:async()=>{}}},gameRpc:rpc,setInterval:f=>{timers.add(f);return f;},clearInterval:f=>timers.delete(f)};
 vm.createContext(ctx);require('./helpers/ui-dom.cjs')(ctx,{games:true});
 for(const path of ['js/games/stats.js','js/games/admin-ui.js','js/games/host-session.js','js/games/host.js'])vm.runInContext(fs.readFileSync(path,'utf8').replace(/^import .*\n/gm,'').replace(/^export /gm,'').replace(/^initHostPage\(\);$/m,''),ctx);
 vm.runInContext('initHostPage',ctx)({root,view,identityRoot:identity,navBack:back,home,invite:token,rpc,storage});
 return {root,identity,back,home,storage,doc,timers,emit(k,e={}){for(const f of [...(events[k]||[])])f(e);}};
}
const settle=async()=>{await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));};
function click(p,text,scope=p.root){const n=scope.querySelectorAll('button').find(n=>n.textContent===text);assert.ok(n,text);n.emit('click');}
function submit(p,name){const f=p.root.querySelector('form');f.querySelector('input').value=name;f.emit('submit');}
(async()=>{
 const a=page();assert.ok(a.root.querySelectorAll('button').some(n=>n.textContent==='Zum ersten Mal Host'));click(a,'Zum ersten Mal Host');submit(a,'  Anna  ');await settle();assert.ok(a.identity.querySelectorAll('h2').some(n=>n.textContent==='Host: Anna'));assert.ok(a.root.querySelector('.game-create-form'));assert.equal(a.storage.m.size,1);assert.equal(JSON.parse(a.storage.getItem('dock-imposter-host:'+invite)).name,undefined,'persist credential only');
 submit(a,'Spieleabend');await settle();assert.ok(a.root.querySelector('.game-setup-form'));
 const rename=a.root.querySelector('.game-rename-action');rename.emit('click');const rf=a.root.querySelector('.game-rename-form');rf.querySelector('input').value='Familie';rf.emit('submit');await settle();assert.ok(a.root.querySelectorAll('h3').some(n=>n.textContent==='Familie'));
 for(let i=0;i<4;i++){const f=a.root.querySelector('.game-player-add-form');f.querySelector('input').value='Player '+i;f.emit('submit');await settle();}
 a.root.querySelector('.game-setup-form').emit('submit');await settle();assert.ok(a.root.querySelectorAll('input').some(n=>n.value.includes('imposter.html?game=')));assert.ok(!a.root.querySelectorAll('input').some(n=>n.value.includes('invite=')),'player link has no management credential');
 a.home.emit('click');await settle();assert.ok(a.root.querySelector('.game-list'));submit(a,'Zweites Spiel');await settle();a.back.emit('click');await settle();assert.equal(a.root.querySelector('.game-list').children.length,2,'Back preserves draft');
 const reloaded=page(a.storage);await settle();assert.ok(reloaded.identity.querySelectorAll('h2').some(n=>n.textContent==='Host: Anna'));assert.equal(reloaded.root.querySelector('.game-list').children.length,2);
 const device2=page();click(device2,'Bereits Host gewesen');submit(device2,'ANNA');await settle();assert.equal(device2.root.querySelector('.game-list').children.length,2,'name restores across devices');
 const b=page();click(b,'Zum ersten Mal Host');submit(b,'Ben');await settle();assert.equal(b.root.querySelector('.game-list').querySelectorAll('button').length,0);submit(b,'Ben Spiel');await settle();b.home.emit('click');await settle();assert.equal(b.root.querySelector('.game-list').children.length,1);
 const duplicate=page();click(duplicate,'Zum ersten Mal Host');submit(duplicate,' aNNa ');await settle();assert.match(duplicate.root.querySelector('[role="status"]').textContent,/vergeben/);assert.equal(duplicate.identity.children.length,0);
 click(b,'Host wechseln',b.identity);assert.equal(b.storage.getItem('dock-imposter-host:'+invite),null);click(b,'Bereits Host gewesen');submit(b,'Unbekannt');await settle();assert.match(b.root.querySelector('[role="status"]').textContent,/nicht bekannt/);assert.equal(hosts.size,2);
 const invalid=page(memory(),'bad');assert.equal(invalid.home.disabled,true);assert.match(invalid.root.querySelector('[role="status"]').textContent,/unvollständig/);
 const badStore=memory();badStore.setItem('dock-imposter-host:'+invite,JSON.stringify({secret:'0'.repeat(64)}));const bad=page(badStore);await settle();assert.equal(badStore.m.size,0);assert.ok(bad.root.querySelectorAll('button').some(n=>n.textContent==='Bereits Host gewesen'));
 const isolated=page(a.storage,otherInvite);assert.equal(isolated.identity.children.length,0,'invite-specific local state');assert.ok(a.storage.getItem('dock-imposter-host:'+invite));
 const storageDenied={getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}};const denied=page(storageDenied);click(denied,'Bereits Host gewesen');submit(denied,'Anna');await settle();assert.match(denied.identity.querySelector('p').textContent,/Speichern/);
 const hidden=page(a.storage,invite,{visible:false});await settle();assert.equal(hidden.root.querySelector('.game-create-form'),undefined);hidden.doc.visibilityState='visible';hidden.emit('visibilitychange');await settle();assert.ok(hidden.root.querySelector('.game-create-form'),'opening a background tab later loads list');
 // Stale credentials must neither render nor unlock a newer entry after another tab switches host.
 let release;gate=()=>new Promise(r=>{release=r;});const delayed=page();click(delayed,'Bereits Host gewesen');submit(delayed,'Anna');delayed.emit('storage',{key:'dock-imposter-host:'+invite});gate=null;release({...hosts.get('anna')});await settle();assert.equal(delayed.identity.children.length,0);assert.ok(delayed.root.querySelectorAll('button').some(n=>n.textContent==='Bereits Host gewesen'));
 const traffic=calls.filter(c=>c.name==='imposter_host_manage');assert.ok(traffic.length>10);assert.ok(traffic.every(c=>c.args.p_invite===invite&&/^[a-f0-9]{64}$/.test(c.args.p_secret)));assert.ok(!calls.some(c=>c.name==='imposter_manage'),'standalone page never uses Dock Auth RPC');
 console.log('PASS: shared host setup/start/rename, two games, Back/Home, per-invite credential, name/device recovery, local recovery, collision/unknown/invalid invite, host switch/stale request, background entry, storage failure, separated player link.');
})().catch(e=>{console.error(e);process.exitCode=1;});
