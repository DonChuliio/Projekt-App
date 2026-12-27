// Explicit live test; caller supplies and removes synthetic fixtures. Public key only.
import fs from 'node:fs';import a from 'node:assert/strict';
import {SUPABASE_URL,SUPABASE_KEY} from '../js/config/supabase.js';import {watchEffects} from '../js/games/effects-live.js';
const games=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));if(games.length!==3||games.some(g=>!g.name.startsWith('Synthetic effect acceptance')))throw Error('Synthetic fixtures required');
async function rpc(name,args){const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(20000)});const d=await r.json();if(!r.ok)throw Error(d.message);return d;}
const credentials=(g,p)=>({p_kind:g.kind,p_token:g.token,p_identity:g.kind==='buzzer'?p.id:p.secret});
const until=async fn=>{const end=Date.now()+25000;while(!fn()){if(Date.now()>end)throw Error('Live event timeout');await new Promise(r=>setTimeout(r,40));}};
for(const g of games){const ready=g.players.map(()=>false),events=g.players.map(()=>[]),confirmed=g.players.map(()=>[]),errors=[],stops=[];try{
 const baseline=await Promise.all(g.players.map(p=>rpc('game_success',{...credentials(g,p)})));
 for(let i=0;i<g.players.length;i++)stops.push(watchEffects(()=>rpc('game_reactions',credentials(g,g.players[i])),p=>{events[i].push(p);if(p.type==='success-hint')rpc('game_success',{...credentials(g,g.players[i]),p_after:baseline[i].cursor}).then(r=>confirmed[i].push(...r.events)).catch(e=>errors.push(e.message));},v=>ready[i]=v));
 await until(()=>ready.every(Boolean));
 await rpc('game_reactions',{...credentials(g,g.players[0]),p_action:'send',p_to:g.players[1].id,p_emoji:'👩🏽‍💻'});await until(()=>events[1].some(p=>p.type==='reaction'));a.equal(events[1].find(p=>p.type==='reaction').emoji,'👩🏽‍💻');a.ok(events.every((ps,i)=>i===1||!ps.some(p=>p.type==='reaction')));
 stops[1]();ready[1]=false;const count=events[1].length;stops[1]=watchEffects(()=>rpc('game_reactions',credentials(g,g.players[1])),p=>{events[1].push(p);if(p.type==='success-hint')rpc('game_success',{...credentials(g,g.players[1]),p_after:baseline[1].cursor}).then(r=>confirmed[1].push(...r.events)).catch(e=>errors.push(e.message));},v=>ready[1]=v);await until(()=>ready[1]);await new Promise(r=>setTimeout(r,150));a.equal(events[1].length,count,'no reaction replay on reconnect');
 let winners;
 if(g.kind==='imposter'){winners=g.players.map(p=>p.role==='imposter');const host=g.players.find(p=>p.id===g.host);await rpc('imposter_host_action',{p_token:g.token,p_round:g.round,p_secret:host.secret,p_action:'finish_next',p_data:{winner:'imposter'}});a.notEqual((await rpc('imposter_status',{p_token:g.token})).round_id,g.round);}
 else if(g.kind==='celebrity'){winners=g.players.map((_,i)=>i===0);await rpc('celebrity_action',{p_token:g.token,p_round:g.round,p_secret:g.players[0].secret,p_action:'win'});await rpc('celebrity_action',{p_token:g.token,p_round:g.round,p_secret:g.players[0].secret,p_action:'win'});}
 else{winners=g.players.map((_,i)=>i===0);let s=await rpc('buzzer_play',{p_token:g.token,p_action:'buzz',p_player:g.players[0].id,p_round:1,p_attempt:1});await Promise.all([0,1].map(()=>rpc('buzzer_play',{p_token:g.token,p_action:'correct',p_player:g.players[0].id,p_round:s.round,p_attempt:s.attempt})));}
 await until(()=>winners.every((w,i)=>!w||confirmed[i].length>0)||errors.length>0);a.deepEqual(errors,[]);for(let i=0;i<winners.length;i++){a.equal(confirmed[i].length,winners[i]?1:0,'only old-round winner confirmed exactly once');a.equal(events[i].filter(p=>p.type==='success-hint').length,winners[i]?1:0);a.ok(confirmed[i].every(p=>Object.keys(p).join(',')==='id'));}
 console.log('PASS live '+g.kind+': recipient-only full emoji, reconnect without replay, personal success hint + checked success once, no host/loser events; immediate next round / duplicate answer guarded.');
 }finally{stops.forEach(stop=>stop());}}
