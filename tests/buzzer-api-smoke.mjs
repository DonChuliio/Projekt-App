// Requires a synthetic active two-player fixture. Never uses an admin key.
import assert from 'node:assert/strict';
import {watchBuzzer} from '../js/games/buzzer-live.js';
import {SUPABASE_URL,SUPABASE_KEY} from '../js/config/supabase.js';
const token=process.argv[2];if(!/^[a-f0-9]{64}$/.test(token||''))throw Error('Synthetic fixture token required');
async function rpc(action='status',player=null,round=null,attempt=null){const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/buzzer_play',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:token,p_action:action,p_player:player,p_round:round,p_attempt:attempt})});const v=await r.json();if(!r.ok)throw Error(v.message);return v;}
const latest=[null,null],ready=[false,false],stops=[];
const until=async fn=>{const end=Date.now()+15000;while(!fn()){if(Date.now()>end)throw Error('Realtime state timeout');await new Promise(r=>setTimeout(r,50));}};
function watch(i){return watchBuzzer(token,()=>rpc().then(s=>latest[i]=s),v=>ready[i]=v);}
try{
 stops.push(watch(0),watch(1));await until(()=>ready.every(Boolean)&&latest.every(Boolean));
 let s=await rpc();assert.equal(s.name,'Synthetic Buzzer API smoke');assert.equal(s.players.length,2);
 const ids=s.players.map(p=>p.id);
 const results=await Promise.all(ids.map(id=>rpc('buzz',id,s.round,s.attempt)));
 assert.ok(results.every(r=>r.active_player===results[0].active_player));s=await rpc();const winner=s.active_player;
 await until(()=>latest.every(x=>x?.active_player===winner));
 await Promise.all([rpc('correct',winner,s.round,s.attempt),rpc('correct',winner,s.round,s.attempt)]);
 s=await rpc();assert.equal(s.round,2);assert.equal(s.players.reduce((n,p)=>n+p.score,0),1);
 const score=s.players.find(p=>p.id===winner).score;
 const rejoined=await rpc('join',winner);assert.equal(rejoined.round,s.round);assert.equal(rejoined.players.find(p=>p.id===winner).score,score);
 s=await rpc('buzz',ids[0],s.round,s.attempt);s=await rpc('wrong',ids[0],s.round,s.attempt);assert.ok(s.players.find(p=>p.id===ids[0]).blocked);
 const blocked=await rpc('buzz',ids[0],s.round,s.attempt);assert.equal(blocked.active_player,null);
 s=await rpc('buzz',ids[1],s.round,s.attempt);s=await rpc('wrong',ids[1],s.round,s.attempt);assert.equal(s.round,3);assert.ok(s.players.every(p=>!p.blocked));
 await until(()=>latest.every(x=>x?.revision===s.revision));
 stops[1]();stops[1]=watch(1);await until(()=>latest[1]?.revision===s.revision&&ready[1]);
 console.log('PASS: live concurrent buzz contenders, one active player on both Realtime clients, duplicate answer awards once, wrong/block/all-wrong reset and rejoin without reset.');
}finally{stops.forEach(stop=>stop());}
