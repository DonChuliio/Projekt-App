import { initRoutineEditor } from './routine-editor.js?v=1.122';
import { loadCalendarSettings,saveMonthEndSavingsReminder,saveMonthStartBalanceReminder } from '../data/calendar-settings-data.js?v=1.122';
import {watchView,messageNode,currentOwner} from '../utils/view-state.js?v=1.122';
export function initCalendar(){const view=document.querySelector('[data-view="calendar-edit"]');if(!view)return;
 watchView('calendar-edit',{load:async context=>{document.getElementById('week-plan-editor')?.remove();const editor=document.createElement('div');editor.id='week-plan-editor';view.append(editor);await initRoutineEditor(editor);if(!context.current())return;
  const section=document.createElement('section');section.className='ui-settings-card';const title=document.createElement('h3');title.textContent='Monatliche Erinnerungen';section.append(title);editor.append(section);
  async function load(){messageNode(section,'Erinnerungseinstellungen werden geladen …');try{const settings=await loadCalendarSettings();if(!context.current())return;section.replaceChildren(title);
   for(const [key,text,write] of [['month_end_savings_reminder','Sparkonto: Überschuss überweisen – letzter Tag des Monats, 09:00 Uhr',saveMonthEndSavingsReminder],['month_start_balance_reminder','Monatsabgleich – 2. des Monats, 09:00 Uhr',saveMonthStartBalanceReminder]]){const label=document.createElement('label');label.className='month-end-reminder';const input=document.createElement('input');input.type='checkbox';input.checked=settings?.[key]===true;const span=document.createElement('span');span.textContent=text;label.append(input,span);section.append(label);const feedback=document.createElement('p');feedback.setAttribute('role','status');feedback.className='ui-muted';section.append(feedback);
    input.addEventListener('change',async()=>{if(input.disabled)return;const value=input.checked,owner=currentOwner();input.disabled=true;feedback.textContent='Speichert …';try{await write(value);if(context.current()&&owner===currentOwner())feedback.textContent='Gespeichert.';}catch{if(context.current()){input.checked=!value;feedback.textContent='Speichern fehlgeschlagen. Die bisherige Einstellung bleibt erhalten.';}}finally{if(context.current())input.disabled=false;}});
   }
  }catch{if(context.current())messageNode(section,'Erinnerungseinstellungen konnten nicht geladen werden.',{error:true,retry:load});}}
  await load();},clear:()=>document.getElementById('week-plan-editor')?.remove()});
}
