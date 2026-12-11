import { SUPABASE_URL,SUPABASE_KEY } from '../config/supabase.js';
// Realtime Broadcast carries invalidations only. Game state always comes from the checked RPC.
export function watchBuzzer(token,changed,connection){
 let socket,retry,heartbeat,deadline,stopped=false,ref=0,awaiting=false;
 const topic='realtime:dock-buzzer:'+token;
 const send=(event,payload={},target=topic)=>socket.send(JSON.stringify({topic:target,event,payload,ref:String(++ref)}));
 function connect(){
  if(stopped)return;connection(false);clearTimeout(retry);
  const ws=new WebSocket(SUPABASE_URL.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(SUPABASE_KEY)+'&vsn=1.0.0');socket=ws;
  deadline=setTimeout(()=>ws.close(),10000);
  ws.onopen=()=>{if(stopped||socket!==ws)return;send('phx_join',{config:{broadcast:{ack:false,self:false},presence:{key:''},postgres_changes:[],private:false}});};
  ws.onmessage=event=>{if(socket!==ws||stopped)return;let m;try{m=JSON.parse(event.data);}catch{return;}
   if(m.topic==='phoenix'&&m.event==='phx_reply'){awaiting=false;return;}
   if(m.topic!==topic)return;
   if(m.event==='phx_reply'&&m.payload?.status==='ok'){
    clearTimeout(deadline);connection(true);changed();clearInterval(heartbeat);
    heartbeat=setInterval(()=>{if(awaiting){ws.close();return;}awaiting=true;send('heartbeat',{},'phoenix');},25000);
   }else if(m.event==='broadcast'&&m.payload?.event==='changed')changed();
   else if(['phx_error','phx_close'].includes(m.event))ws.close();
  };
  ws.onerror=()=>ws.close();
  ws.onclose=()=>{if(socket!==ws)return;clearInterval(heartbeat);clearTimeout(deadline);awaiting=false;if(stopped)return;connection(false);retry=setTimeout(connect,2000);};
 }
 connect();
 return ()=>{stopped=true;clearTimeout(retry);clearTimeout(deadline);clearInterval(heartbeat);socket?.close();};
}
