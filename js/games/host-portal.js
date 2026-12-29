import { getSession,getValidAccessToken } from '../auth/auth.js';
import { gameRpc } from './api.js?v=1.104';

export function appendHostPortal(root,isCurrent){
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const box=el('details');box.className='game-section';box.append(el('summary','Host-Verwaltung teilen'));
 const content=el('div');box.append(content);root.append(box);let loaded=false,busy=false;
 const status=el('p');status.setAttribute('role','status');
 async function request(action){
  const owner=getSession()?.user?.id;if(!owner)throw Error('Bitte anmelden.');
  const token=await getValidAccessToken();if(owner!==getSession()?.user?.id)throw Error('Anmeldung geändert.');
  const result=await gameRpc('imposter_portal_manage',{p_action:action},token);
  if(owner!==getSession()?.user?.id)throw Error('Anmeldung geändert.');return result;
 }
 function button(text,fn){const b=el('button',text);b.type='button';b.addEventListener('click',fn);return b;}
 async function run(action){if(busy||!isCurrent())return;busy=true;content.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{const p=await request(action);if(isCurrent())draw(p);}
  catch(e){if(isCurrent()){status.textContent=e.message;content.append(status);loaded=false;}}
  finally{busy=false;content.querySelectorAll('button').forEach(b=>b.disabled=false);}
 }
 function confirm(action,text){const section=el('section');section.className='game-confirm';section.append(el('p',text),button('Bestätigen',()=>run(action)),button('Abbrechen',()=>section.remove()));content.querySelector('.game-confirm')?.remove();content.append(section);}
 function draw(p){loaded=true;content.replaceChildren();
  content.append(el('p','Dieser Host-Link öffnet die Spielverwaltung. Für die Teilnahme den Spieler-Link im jeweiligen Spiel verwenden. Wer einen Host-Namen kennt, kann dessen Spiele verwalten. Es gibt keine Identitätsprüfung.'));
  if(p.enabled){const url=new URL('imposter-host.html',location.href);url.hash=new URLSearchParams({invite:p.token}).toString();
   const input=el('input');input.readOnly=true;input.value=url.href;input.setAttribute('aria-label','Generischer Host-Link');content.append(input);
   content.append(button('Host-Link kopieren',async()=>{try{await navigator.clipboard.writeText(url.href);status.className='game-status-success';status.textContent='Link kopiert.';}catch{input.focus();input.select();status.className='loan-error';status.textContent='Bitte markierten Link kopieren.';}content.append(status);}),
    button('Link erneuern',()=>confirm('renew','Der bisherige Host-Link wird ungültig. Host-Bereiche und Spiele bleiben erhalten; den neuen Link anschließend teilen.')),
    button('Link sperren',()=>confirm('revoke','Host-Verwaltung über diesen Link sperren? Gespeicherte Bereiche und Spiele sowie bestehende Spielerlinks bleiben erhalten.')));
  }else content.append(el('p','Der Host-Link ist gesperrt oder noch nicht angelegt.'),button('Host-Link aktivieren',()=>run('enable')));
 }
 box.addEventListener('toggle',()=>{if(box.open&&!loaded)run('view');});
}
