import {requestJSON} from './client.js?v=1.122';
const path='/rest/v1/recurring_transactions';
const one=rows=>{if(rows?.length!==1)throw Error('Eintrag ist nicht mehr verfügbar. Bitte neu laden.');return rows[0];};
export async function loadRecurringTransactions(){return requestJSON(path+'?select=id,name,amount,transaction_type,frequency,start_date&order=start_date.asc,created_at.asc');}
export async function addRecurringTransaction(entry){return one(await requestJSON(path,{method:'POST',prefer:'return=representation',body:entry}));}
export async function deleteRecurringTransaction(id){one(await requestJSON(path+'?id=eq.'+encodeURIComponent(id),{method:'DELETE',prefer:'return=representation'}));}
export async function updateRecurringTransaction(id,entry){return one(await requestJSON(path+'?id=eq.'+encodeURIComponent(id)+'&select=id,name,amount,transaction_type,frequency,start_date',{method:'PATCH',prefer:'return=representation',body:{name:entry.name,amount:entry.amount,transaction_type:entry.transaction_type,frequency:entry.frequency,start_date:entry.start_date}}));}
