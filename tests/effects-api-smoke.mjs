// Only run against separately created synthetic fixtures. Public key only; caller cleans exact IDs.
import fs from 'node:fs';import a from 'node:assert/strict';
import {SUPABASE_URL,SUPABASE_KEY} from '../js/config/supabase.js';
import {watchEffects} from '../js/games/effects-live.js';
const games=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
if(games.length!==5||games.some(g=>!g.players.every(p=>p.name.startsWith('Synthetic '))))throw Error('Synthetic fixtures required');
async function rpc(name,args){const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(30000)});const d=await r.json();if(!r.ok)throw Error(name+': '+d.message);return d;}
const credentials=(g,p)=>({p_kind:g.kind,p_token:g.token,p_identity:g.kind==='buzzer'?p.id:p.secret});
const success=(g,p,cursor=null)=>rpc('game_success',{...credentials(g,p),p_after:cursor});
const until=async f=>{const end=Date.now()+15000;while(!f()){if(Date.now()>end)throw Error('Realtime timeout');await new Promise(r=>setTimeout(r,40));}};
for(const g of process.argv.includes('--success-only')?[]:[games[0],games[2],games[3]]){
 const ready=[false,false,false],received=[[],[],[]],stops=[];
 try{
  for(let i=0;i<3;i++)stops.push(watchEffects(()=>rpc('game_reactions',credentials(g,g.players[i])),p=>received[i].push(p),v=>ready[i]=v));
  await until(()=>ready.every(Boolean));
  const c=credentials(g,g.players[0]),target=g.players[1].id,emoji='👩🏽‍💻';
  const result=await rpc('game_reactions',{...c,p_action:'send',p_to:target,p_emoji:emoji});a.equal(result.ok,true);
  await until(()=>received[1].length===1);a.equal(received[1][0].emoji,emoji);a.equal(received[1][0].sender,g.players[0].name);a.equal(received[0].length,0);a.equal(received[2].length,0);
  await a.rejects(rpc('game_reactions',{...c,p_action:'send',p_to:games[4].players[0].id,p_emoji:'🔥'}));
  await a.rejects(rpc('game_reactions',{...c,p_action:'send',p_to:target,p_emoji:'not-an-emoji'}));
  await a.rejects(rpc('game_reactions',{...c,p_action:'send',p_to:g.players[0].id,p_emoji:'🔥'}));
  await a.rejects(rpc('game_reactions',{...c,p_identity:'invalid'}));
  const spam=await Promise.allSettled(Array.from({length:3},()=>rpc('game_reactions',{...c,p_action:'send',p_to:target,p_emoji:'🔥'})));a.ok(spam.filter(r=>r.status==='fulfilled').length<=1,'concurrent spam guard');
  stops[1]();ready[1]=false;const before=received[1].length;stops[1]=watchEffects(()=>rpc('game_reactions',credentials(g,g.players[1])),p=>received[1].push(p),v=>ready[1]=v);await until(()=>ready[1]);await new Promise(r=>setTimeout(r,300));a.equal(received[1].length,before,'no replay after reconnect');
  console.log('PASS live reaction: '+g.kind+' own receiver only, full sequence, foreign/self/invalid denied, spam guard, reconnect without replay.');
 }finally{stops.forEach(s=>s());}
}
for(const g of games.filter(g=>g.kind==='imposter')){
 const initial=await rpc('imposter_status',{p_token:g.token});if(initial.state==='finished')await rpc('imposter_host_action',{p_token:g.token,p_round:initial.round_id,p_secret:g.players.find(p=>p.id===initial.host_id).secret,p_action:'next'});
 for(const winner of ['imposter','players']){
  const state=await rpc('imposter_status',{p_token:g.token}),round=state.round_id,host=g.players.find(p=>p.id===state.host_id);
  if(state.state==='choosing')await rpc('imposter_host_action',{p_token:g.token,p_round:round,p_secret:host.secret,p_action:'prepare',p_data:{word:'Synthetic new word'}});
  const roles=await Promise.all(g.players.map(p=>rpc('imposter_role',{p_token:g.token,p_round:round,p_secret:p.secret}))),baseline=await Promise.all(g.players.map(p=>success(g,p)));
  await rpc('imposter_host_action',{p_token:g.token,p_round:round,p_secret:host.secret,p_action:'finish_next',p_data:{winner}});
  // The actual host action immediately creates the next round.
  const after=await rpc('imposter_status',{p_token:g.token});a.notEqual(after.round_id,round);
  await Promise.all(g.players.map(async(_,i)=>{
   const r=await success(g,g.players[i],baseline[i].cursor),expected=roles[i].role!=='host'&&((roles[i].role==='imposter')===(winner==='imposter'));
   a.equal(r.events.length,expected?1:0,'old-round winner only');a.ok(r.events.every(e=>Object.keys(e).join(',')==='id'),'no secret roles in payload');
   const [duplicate,reload]=await Promise.all([success(g,g.players[i],r.cursor),success(g,g.players[i])]);a.equal(duplicate.events.length,0);a.equal(reload.events.length,0,'reload baseline');
  }));
  console.log('PASS live success: Imposter '+g.imposters+' imposters, winner '+winner+', immediate next round, host/losers excluded, duplicate and reload safe.');
 }
}
{
 const g=games[2],baseline=await Promise.all(g.players.map(p=>success(g,p)));let n=0;
 for(const p of g.players){n++;await rpc('celebrity_action',{p_token:g.token,p_round:g.round,p_secret:p.secret,p_action:'win'});if(n<3)await rpc('celebrity_action',{p_token:g.token,p_round:g.round,p_secret:p.secret,p_action:'win'});const r=await success(g,p,baseline[n-1].cursor);a.equal(r.events.length,n<3?1:0);}
 a.notEqual((await rpc('celebrity_status',{p_token:g.token})).round_id,g.round);console.log('PASS live success: Promi rank 1/2 once, final-player exception, next round preserves identity.');
}
{
 const g=games[3],p=g.players[0],other=g.players[1],before=await success(g,p),args={p_token:g.token,p_player:p.id,p_round:1,p_attempt:1};
 await rpc('buzzer_play',{...args,p_action:'buzz'});a.equal((await success(g,p,before.cursor)).events.length,0);
 await rpc('buzzer_play',{...args,p_player:other.id,p_action:'correct'});a.equal((await success(g,other,'0')).events.length,0);
 await Promise.all([rpc('buzzer_play',{...args,p_action:'correct'}),rpc('buzzer_play',{...args,p_action:'correct'})]);
 const win=await success(g,p,before.cursor);a.equal(win.events.length,1);a.equal((await success(g,other,'0')).events.length,0);const state=await rpc('buzzer_play',{p_token:g.token});a.equal(state.round,2);a.equal(state.players.find(x=>x.id===p.id).score,1);
 const args2={...args,p_round:state.round,p_attempt:state.attempt};await rpc('buzzer_play',{...args2,p_action:'buzz'});await rpc('buzzer_play',{...args2,p_action:'wrong'});a.equal((await success(g,p,win.cursor)).events.length,0);console.log('PASS live success: Buzzer correct once under concurrent duplicate, immediate round advance, no buzz/foreign/wrong success.');
}
