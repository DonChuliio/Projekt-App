import {SUPABASE_URL,SUPABASE_KEY} from '../config/supabase.js';
// Every reconnect obtains a fresh server-time boundary; broadcasts have no replay.
export function watchEffects(authorize,receive,connection){
 let stopped=false,socket,retry,heartbeat,deadline,serial=0;
 async function connect(){
  const generation=++serial;connection(false);let auth;
  try{auth=await authorize();}catch{if(!stopped)retry=setTimeout(connect,2500);return;}
  if(stopped||generation!==serial)return;
  const boundary=Number(auth.server_now),local=Date.now(),topic='realtime:dock-reactions:'+auth.inbox;
  const ws=new WebSocket(SUPABASE_URL.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(SUPABASE_KEY)+'&vsn=1.0.0');socket=ws;let ref=0,awaiting=false;
  const send=(event,payload={},target=topic)=>ws.send(JSON.stringify({topic:target,event,payload,ref:String(++ref)}));
  deadline=setTimeout(()=>ws.close(),10000);
  ws.onopen=()=>{if(!stopped&&socket===ws)send('phx_join',{config:{broadcast:{ack:false,self:false},presence:{key:''},postgres_changes:[],private:false}});};
  ws.onmessage=e=>{if(stopped||socket!==ws)return;let m;try{m=JSON.parse(e.data);}catch{return;}
   if(m.topic==='phoenix'&&m.event==='phx_reply'){awaiting=false;return;}
   if(m.topic!==topic)return;
   if(m.event==='phx_reply'&&m.payload?.status==='ok'){clearTimeout(deadline);connection(true);heartbeat=setInterval(()=>{if(awaiting){ws.close();return;}awaiting=true;send('heartbeat',{},'phoenix');},25000);}
   else if(m.event==='broadcast'&&['reaction','success'].includes(m.payload?.event)){
    const p=m.payload.payload,at=Number(p?.at),now=boundary+Date.now()-local;
    if(at>=boundary&&at<=now+2000&&now-at<5000)receive({...p,type:m.payload.event==='success'?'success-hint':'reaction',sender:p.from});
   }else if(['phx_error','phx_close'].includes(m.event))ws.close();
  };
  ws.onerror=()=>ws.close();ws.onclose=()=>{if(stopped||socket!==ws)return;clearInterval(heartbeat);clearTimeout(deadline);connection(false);retry=setTimeout(connect,2000);};
 }
 connect();return()=>{stopped=true;serial++;clearTimeout(retry);clearTimeout(deadline);clearInterval(heartbeat);socket?.close();};
}
