import { requestJSON } from './client.js?v=1.122';
const path='/rest/v1/house_calculations';
export async function loadHouseCalculation(){const rows=await requestJSON(path+'?select=total_amount,equity,interest_rate,years,updated_at&limit=1');return rows[0]||null;}
export async function saveHouseCalculation(v){await requestJSON(path+'?on_conflict=user_id',{method:'POST',prefer:'resolution=merge-duplicates,return=minimal',body:{total_amount:v.total,equity:v.equity,interest_rate:v.interest,years:v.years,updated_at:new Date().toISOString()}});}
