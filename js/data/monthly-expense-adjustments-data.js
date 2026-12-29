import { requestJSON } from './client.js?v=1.122';
const path='/rest/v1/monthly_expense_adjustments';
export async function loadMonthlyAdjustment(monthStart){const rows=await requestJSON(path+'?select=salary_adjustment,to_savings,from_savings&month_start=eq.'+encodeURIComponent(monthStart)+'&limit=1');return rows[0]||null;}
export async function saveMonthlyAdjustment(monthStart,values){const rows=await requestJSON(path+'?on_conflict=user_id,month_start',{method:'POST',prefer:'resolution=merge-duplicates,return=representation',body:{month_start:monthStart,...values}});if(rows?.length!==1)throw Error('Speichern konnte nicht bestätigt werden.');return rows[0];}
