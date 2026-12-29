// Explicit live test. Supply ONLY temporary synthetic portal fixtures prepared by an administrator.
// Deletes all created games in finally; administrator must then delete fixture hosts/portals/users.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const config=JSON.parse(await fs.readFile(process.argv[2],'utf8'));
const {SUPABASE_URL,SUPABASE_KEY}=await import('../js/config/supabase.js');
const games=[],run=randomUUID();
async function rpc(name,args){const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(20000)});const result=await response.json();if(!response.ok)throw Error(result.message||String(response.status));return result;}
const enter=(invite,mode,name,secret=null)=>rpc('imposter_host_enter',{p_invite:invite,p_mode:mode,p_name:name,p_secret:secret});
const manage=(h,action,game=null,data={})=>rpc('imposter_host_manage',{p_invite:h.invite,p_secret:h.secret,p_action:action,p_game:game,p_data:data});
try{
 const name='Synthetic Race '+run,invite=config.portals[0].token;
 const registration=await Promise.allSettled(Array.from({length:12},(_,i)=>enter(invite,'register',i%2?' \t'+name.toUpperCase()+'\t ':name)));
 assert.equal(registration.filter(r=>r.status==='fulfilled').length,1,'exactly one concurrent registration');
 assert.ok(registration.filter(r=>r.status==='rejected').every(r=>/vergeben/.test(r.reason.message)));
 const a={...registration.find(r=>r.status==='fulfilled').value,invite};
 const recovered=await enter(invite,'login',name.toLowerCase());assert.equal(recovered.id,a.id);assert.equal(recovered.secret,a.secret);
 assert.equal((await enter(invite,'resume',null,a.secret)).id,a.id);
 await assert.rejects(enter(invite,'login','Unknown '+run),/nicht bekannt/);
 const b={...await enter(invite,'register','Synthetic B '+run),invite};
 const other={...await enter(config.portals[1].token,'register',name),invite:config.portals[1].token};
 await assert.rejects(manage({...a,invite:other.invite},'list'),/Host-Zuordnung/);
 for(const [h,label] of [[a,'A first'],[a,'A second'],[b,'B first'],[other,'Other portal']]){const {id}=await manage(h,'create',null,{name:'Synthetic '+label});games.push({h,id});}
 const g=games[0].id,second=games[1].id,foreign=games[2].id;
 assert.equal((await manage(a,'list')).length,2);assert.equal((await manage(b,'list')).length,1);assert.equal((await manage(other,'list')).length,1);
 for(const action of ['view','rename','player','delete_player','configure','start','reset','end','delete','weights'])await assert.rejects(manage(a,action,foreign,{name:'Wrong',id:randomUUID()}),/Spiel nicht verfügbar/);
 await assert.rejects(rpc('imposter_portal_manage',{p_action:'renew'}));
 await manage(a,'rename',g,{name:'Synthetic Renamed'});
 for(let i=0;i<6;i++)await manage(a,'player',g,{name:'Synthetic Player '+i});
 await manage(a,'configure',g,{imposters:2,expected_players:6,reveal_imposters:true});await manage(a,'start',g);
 const v=await manage(a,'view',g),token=v.game.token;
 assert.equal(v.game.name,'Synthetic Renamed');assert.equal(v.game.reveal_imposters,true);assert.ok(!('word' in v.round)&&!('hint' in v.round));
 let status=await rpc('imposter_status',{p_token:token});const credentials={};
 for(const p of status.players){const c=await rpc('imposter_claim',{p_token:token,p_round:status.round_id,p_player:p.id});credentials[p.id]=c.secret;}
 const secret=credentials[status.host_id],previous=status.host_id;
 await assert.rejects(manage({...a,secret},'delete',g),/Host-Zuordnung/);
 await assert.rejects(manage({...a,invite:token},'delete',g),/Host-Link/);
 await rpc('imposter_host_action',{p_token:token,p_round:status.round_id,p_secret:secret,p_action:'prepare',p_data:{word:'Synthetic confidential word',hint:'Synthetic confidential hint'}});
 assert.ok(!JSON.stringify(await manage(a,'view',g)).includes('Synthetic confidential'),'management reveals no live word/hint');
 const results=await Promise.all(Object.entries(credentials).filter(([id])=>id!==previous).map(async([id,p_secret])=>({id,...await rpc('imposter_role',{p_token:token,p_round:status.round_id,p_secret})})));
 assert.equal(results.filter(r=>r.role==='imposter').length,2);assert.ok(results.filter(r=>r.role==='player').every(r=>r.word==='Synthetic confidential word'));
 await rpc('imposter_host_action',{p_token:token,p_round:status.round_id,p_secret:secret,p_action:'finish_next',p_data:{winner:'imposter'}});
 const next=await manage(a,'view',g);assert.equal(next.round.number,2);assert.notEqual(next.round.host_id,previous);assert.equal(next.history.length,1);
 await manage(a,'reset',g,{id:previous});assert.equal(await rpc('imposter_claim_valid',{p_token:token,p_round:next.round.id,p_secret:secret}),false);
 assert.equal((await enter(invite,'login',name)).id,a.id,'claim reset preserves host access');
 await manage(a,'delete',second);games.splice(games.findIndex(x=>x.id===second),1);assert.equal((await manage(a,'list')).length,1);assert.equal((await manage(b,'list')).length,1);
 await manage(a,'end',g);assert.equal((await manage(a,'view',g)).game.state,'ended');assert.equal((await rpc('imposter_status',{p_token:token})).state,'unavailable');
 console.log('PASS: 12 concurrent registrations yield one host; normalized name/resume/device recovery; unknown name, two portals and parallel A/B; multiple games, scoped actions, separate player links, six real roles/two imposters, live secrets withheld, rotation/history, claim reset, delete/end.');
}finally{
 const errors=[];for(const {h,id} of games){try{await manage(h,'delete',id);}catch(e){errors.push({id,message:e.message});}}
 if(errors.length){console.error('Cleanup incomplete; fixture administrator must remove remaining games:',JSON.stringify(errors));process.exitCode=1;}
 else console.log('Cleanup: all synthetic API-created games deleted. Fixture hosts/portals/users still require administrator cleanup.');
}
