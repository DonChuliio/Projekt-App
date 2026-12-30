import { loadSavingsCalculation, saveSavingsCalculation } from '../data/savings-calculation-data.js?v=1.122';
import { PLANS, valid, project } from './savings-model.js?v=1.69';
import { calculationView } from '../utils/view-state.js?v=1.122';
const euro=v=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(v);
export function initSavingsCalculator(){
 const ids=[...PLANS.flatMap(k=>[`saving-${k}-start`,`saving-${k}-monthly`]),'saving-return','saving-years','saving-months'];
 const elements=Object.fromEntries(ids.map(id=>[id,document.getElementById(id)])),error=document.getElementById('saving-error'),results=document.getElementById('saving-results');
 if(ids.some(id=>!elements[id])||!error||!results)return;
 const read=()=>({...Object.fromEntries(PLANS.flatMap(k=>[[k+'Start',Number(elements[`saving-${k}-start`].value)],[k+'Monthly',Number(elements[`saving-${k}-monthly`].value)]])),annualReturn:Number(elements['saving-return'].value),years:Number(elements['saving-years'].value),months:Number(elements['saving-months'].value)});
 return calculationView({name:'saving',inputs:ids.map(id=>elements[id]),error,results,load:loadSavingsCalculation,save:saveSavingsCalculation,read,valid,
  complete:()=>['saving-return','saving-years','saving-months'].every(id=>elements[id].value!==''),
  clearSummary:text=>PLANS.forEach(k=>document.getElementById(`saving-${k}-summary`).textContent=text),
  apply:v=>{for(const k of PLANS){elements[`saving-${k}-start`].value=v[k+'_start']??0;elements[`saving-${k}-monthly`].value=v[k+'_monthly']??0;}elements['saving-return'].value=v.annual_return;elements['saving-years'].value=v.years;elements['saving-months'].value=v.months??0;},
  calculate:v=>{const values=project(v);for(const k of PLANS)document.getElementById(`saving-${k}-summary`).textContent=`Start: ${euro(v[k+'Start'])} · Rate: ${euro(v[k+'Monthly'])}/Monat`;for(const k of [...PLANS,'total'])document.getElementById(`saving-${k}-result`).textContent=euro(values[k]);}
 });
}
