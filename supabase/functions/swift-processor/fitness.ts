export async function sendFitnessPushes(db:any,webpush:any,subscriptions:any[],now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now),get=(t:string)=>parts.find(p=>p.type===t)?.value;
 if(get('hour')!=='20'||get('minute')!=='00')return 0;
 const day=get('year')+'-'+get('month')+'-'+get('day');let sent=0;
 for(const row of subscriptions){
  let endpoint:URL;try{endpoint=new URL(row.endpoint);}catch{continue;}
  const host=endpoint.hostname,allowed=['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com'].includes(host)||(host.endsWith('.notify.windows.com')&&!host.slice(0,-'.notify.windows.com'.length).includes('.'));
  if(!allowed||endpoint.protocol!=='https:'||endpoint.username||endpoint.password||(endpoint.port&&endpoint.port!=='443'))continue;
  const {data:claim,error}=await db.rpc('claim_fitness_push',{p_subscription:row.id});if(error||claim!==true)continue;
  try{
   await webpush.sendNotification({endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.auth}},JSON.stringify({title:'Dock · Fitness & Ernährung',body:'Heute noch keine Ziele eingetragen.',target:'fitness',tag:'dock-fitness-'+day}));sent++;
   await db.from('push_deliveries').update({status:'sent',sent_at:now.toISOString()}).eq('subscription_id',row.id).eq('local_date',day).eq('kind','fitness');
  }catch(e){await db.from('push_deliveries').update({status:'failed'}).eq('subscription_id',row.id).eq('local_date',day).eq('kind','fitness');}
 }
 return sent;
}
