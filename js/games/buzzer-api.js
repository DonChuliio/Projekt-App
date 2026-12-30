import {SUPABASE_URL,SUPABASE_KEY} from '../config/supabase.js';
export async function buzzerRpc(name,args,token=null){
 const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000),headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(args)});
 const data=await response.json();if(!response.ok)throw Error((data.code==='P0001'?data.message:null)||'Spiel nicht erreichbar. Bitte erneut verbinden.');return data;
}
