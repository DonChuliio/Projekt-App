import { SUPABASE_URL,SUPABASE_KEY } from '../config/supabase.js';
import { getSession,getValidAccessToken } from '../auth/auth.js';

export async function requestJSON(path,{method='GET',body,prefer,headers={}}={}){
 const owner=getSession()?.user?.id;if(!owner)throw Error('Bitte anmelden.');
 const token=await getValidAccessToken();if(owner!==getSession()?.user?.id)throw Error('Anmeldung geändert.');
 let response;
 try{response=await fetch(SUPABASE_URL+path,{method,cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(20000),headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{}),...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})});}
 catch{throw Error('Verbindung fehlgeschlagen. Bitte erneut versuchen.');}
 if(owner!==getSession()?.user?.id)throw Error('Anmeldung geändert.');
 if(!response.ok){let code;try{code=(await response.json()).code;}catch{}throw Error(code==='23505'?'Dieser Name oder Eintrag ist bereits vorhanden.':method==='GET'?'Daten konnten nicht geladen werden. Bitte erneut versuchen.':'Speichern fehlgeschlagen. Bitte erneut versuchen.');}
 const data=response.status===204?null:await response.json();if(owner!==getSession()?.user?.id)throw Error('Anmeldung geändert.');return data;
}
