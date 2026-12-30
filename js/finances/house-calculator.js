import { loadHouseCalculation, saveHouseCalculation } from '../data/house-calculation-data.js?v=1.122';
import { calculationView } from '../utils/view-state.js?v=1.122';
import { validLoan,projectLoan } from './loan-model.js?v=1.122';
const euro=v=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(v);
export function initHouseCalculator(){
 const ids=['house-total','house-equity','loan-interest','loan-years'],inputs=ids.map(id=>document.getElementById(id)),results=document.getElementById('loan-results'),error=document.getElementById('loan-error');if(inputs.some(n=>!n)||!error||!results)return;
 const read=()=>Object.fromEntries(['total','equity','interest','years'].map((k,i)=>[k,Number(inputs[i].value)]));
 return calculationView({name:'house-calculator',inputs,error,results,read,load:loadHouseCalculation,save:saveHouseCalculation,valid:validLoan,complete:()=>inputs.every(n=>n.value!==''),clearSummary:()=>{},apply:v=>['total_amount','equity','interest_rate','years'].forEach((k,i)=>inputs[i].value=v[k]),
  calculate:v=>{const p=projectLoan(v);for(const [id,key] of [['loan-amount-result','amount'],['loan-payment','payment'],['loan-first-interest','firstInterest'],['loan-first-principal','firstPrincipal'],['loan-total-payment','totalPayment'],['loan-total-interest','totalInterest']])document.getElementById(id).textContent=euro(p[key]);}
 });
}
