import {icon} from './components.js?v=1.122';
// Compatibility adapter for existing modules; new components declare intent directly.
function decorate(b){if(b.dataset.uiIntent||b.classList.contains('tile')||b.classList.contains('ui-nav-tile')||b.closest('.game-imposter-choice'))return;
 const text=(b.getAttribute('aria-label')||b.textContent||'').trim().toLowerCase();
 if(b.matches('.back-button,.home-button'))return;
 b.dataset.uiIntent=/löschen|entfernen|auflösen/.test(text)?'danger':/abhaken|als erledigt|erledigen/.test(text)?'success':/speichern|bestätigen|hinzufügen|^neue[rs]? |^spiel erstellen|^spiel starten|^sicher speichern/.test(text)?'primary':'secondary';
}
function validation(form){if(form.dataset.uiValidation)return;form.dataset.uiValidation='true';form.noValidate=true;
 const touched=new WeakSet(),errors=new WeakMap(),descriptions=new WeakMap();
 function check(n){if(n.disabled||n.type==='hidden'||n.type==='file')return true;const valid=n.validity?.valid!==false;let err=errors.get(n);
  if(valid){n.removeAttribute('aria-invalid');err?.remove();errors.delete(n);if(descriptions.has(n)){const old=descriptions.get(n);if(old)n.setAttribute('aria-describedby',old);else n.removeAttribute('aria-describedby');}return true;}
  if(!err){err=document.createElement('span');err.className='ui-field-error';err.id='field-error-'+crypto.randomUUID();n.parentElement.append(err);errors.set(n,err);if(!descriptions.has(n))descriptions.set(n,n.getAttribute('aria-describedby'));}n.setAttribute('aria-invalid','true');n.setAttribute('aria-describedby',[descriptions.get(n),err.id].filter(Boolean).join(' '));
  const label=n.getAttribute('aria-label')||n.labels?.[0]?.querySelector('span')?.textContent||n.name||'Dieses Feld';
  err.textContent=n.validity.valueMissing?`${label}: bitte ausfüllen.`:n.validity.rangeUnderflow?`Mindestens ${n.min} eingeben.`:n.validity.rangeOverflow?`Höchstens ${n.max} eingeben.`:n.validity.stepMismatch?'Bitte einen passenden Zahlenwert eingeben.':`${label}: bitte einen gültigen Wert eingeben.`;return false;
 }
 form.addEventListener('submit',e=>{let first;for(const n of form.elements){if(typeof n.checkValidity!=='function')continue;touched.add(n);if(!check(n))first??=n;}if(first){e.preventDefault();e.stopImmediatePropagation();first.focus();}},true);
 form.addEventListener('input',e=>{if(touched.has(e.target))check(e.target);});
}
export function enhanceUI(root=document){root.querySelectorAll('button').forEach(b=>{
 const t=b.textContent.trim();if((t==='<'||t==='>')&&!b.querySelector('svg')){b.replaceChildren(icon('chevron'));b.classList.add('ui-icon-button');b.dataset.uiDirection=t==='<'?'previous':'next';if(!b.getAttribute('aria-label'))b.setAttribute('aria-label',t==='<'?'Vorheriger Zeitraum':'Nächster Zeitraum');}
 if(b.matches('.bucket-toggle,.packlist-bucket-toggle')&&(t==='>'||t==='v')){const expanded=t==='v';b.replaceChildren(icon('chevron'));b.setAttribute('aria-expanded',String(expanded));b.setAttribute('aria-label',expanded?'Kategorie zuklappen':'Kategorie aufklappen');b.classList.add('ui-icon-button','ui-toggle');}
 decorate(b);
 });root.querySelectorAll('form').forEach(validation);}
export function initUI(){const app=document.getElementById('app');if(!app)return;enhanceUI(app);let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;enhanceUI(app);});}).observe(app,{childList:true,subtree:true});}
