import {el,rows,uid,berlinDay} from './core.js?v=1.122';
import {fitnessDay} from './fitness-model.js?v=1.120';
export function initFitnessMorning(){const view=document.querySelector('[data-view="good-morning"]');if(!view)return;let serial=0;
 async function refresh(){const version=++serial,owner=uid();document.getElementById('morning-fitness-hint')?.remove();if(!owner||view.classList.contains('hidden'))return;try{const day=berlinDay(),[s,d]=await Promise.all([rows('fitness_schedules','order=effective_from.asc,id.asc'),rows('fitness_days','day=eq.'+day+'&order=id.asc')]);if(version!==serial||owner!==uid()||view.classList.contains('hidden'))return;if(fitnessDay(s,d,day)?.planned){const p=el('p','Heute ist Trainingstag!');p.id='morning-fitness-hint';(view.querySelector('header')||view).append(p);}}catch{/* Existing morning sections and Dashboard remain usable. */}}
 new MutationObserver(refresh).observe(view,{attributes:true,attributeFilter:['class']});document.addEventListener('dock:fitness-changed',refresh);document.addEventListener('dock:auth-changed',refresh);
}
