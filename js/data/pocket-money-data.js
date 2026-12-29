import {requestJSON} from './client.js?v=1.122';
const path='/rest/v1/pocket_money_expenses';
export async function loadPocketMoneyExpenses(){return requestJSON(path+'?select=id,name,amount,expense_date&order=expense_date.desc,created_at.desc');}
export async function addPocketMoneyExpense(v){const rows=await requestJSON(path,{method:'POST',prefer:'return=representation',body:v});if(rows?.length!==1)throw Error('Speichern konnte nicht bestätigt werden.');return rows[0];}
export async function deletePocketMoneyExpense(id){const rows=await requestJSON(path+'?id=eq.'+encodeURIComponent(id),{method:'DELETE',prefer:'return=representation'});if(rows?.length!==1)throw Error('Eintrag nicht mehr verfügbar.');}
