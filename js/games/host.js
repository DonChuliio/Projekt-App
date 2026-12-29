import { gameRpc } from './api.js?v=1.104';
import { mountImposterAdmin } from './admin-ui.js?v=1.121';
import { hostSessionStore } from './host-session.js?v=1.121';

export function initHostPage({root=document.getElementById('host-content'),view=document.getElementById('host-view'),identityRoot=document.getElementById('host-identity'),navBack=document.querySelector('.back-button'),home=document.getElementById('host-home'),invite=new URLSearchParams(location.hash.slice(1)).get('invite'),rpc=gameRpc,storage}={}){
 if(!root||!view)return;
 if(!storage){try{storage=window.localStorage;}catch{storage={getItem(){},setItem(){throw Error();},removeItem(){}};}}
 const store=hostSessionStore(invite,storage),el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const button=(text,action)=>{const b=el('button',text);b.type='button';b.addEventListener('click',action);return b;};
 let host=null,admin=null,epoch=0,busy=false,mode=null;
 function message(text){const n=el('p',text);n.setAttribute('role','status');n.className='loan-error';root.append(n);}
 function detach(){admin?.destroy();admin=null;identityRoot.replaceChildren();}
 function choose(clear=false){if(busy)return;epoch++;detach();host=null;mode=null;if(clear)store.clear();root.replaceChildren();
  root.append(el('p','Privater Freundes- und Familienkreis: Die Kenntnis eines Host-Namens ermöglicht die Verwaltung seiner Spiele. Keine Identitätsprüfung.'),
   button('Zum ersten Mal Host',()=>entry('register')),button('Bereits Host gewesen',()=>entry('login')));
 }
 function entry(next){mode=next;root.replaceChildren();const form=el('form'),label=el('label'),name=el('input');name.type='text';name.maxLength=100;name.required=true;name.autocomplete='nickname';name.setAttribute('aria-label','Host-Name');label.append(el('span','Dein Host-Name'),name);form.append(el('h2',next==='register'?'Zum ersten Mal Host':'Bereits Host gewesen'),label);const submit=el('button',next==='register'?'Host-Bereich erstellen':'Host-Bereich öffnen');submit.type='submit';form.append(submit);root.append(form,el('p','Deine Zuordnung wird auf diesem Gerät gespeichert. Nutze dafür keinen privaten Tab.'));
  form.addEventListener('submit',e=>{e.preventDefault();if(name.value.trim())enter(next,name.value);});name.focus();
 }
 async function enter(next,name=null,secret=null){if(busy)return;busy=true;const generation=epoch;root.querySelectorAll('button,input').forEach(n=>n.disabled=true);
  try{const h=await rpc('imposter_host_enter',{p_invite:invite,p_mode:next,p_name:name,p_secret:secret});if(generation!==epoch)return;
   host=h;const saved=store.save(h);detach();identityRoot.append(el('h2','Host: '+h.name),button('Host wechseln',()=>choose(true)));if(!saved)identityRoot.append(el('p','Speichern auf diesem Gerät nicht möglich. Der Wiedereinstieg per Name bleibt verfügbar.'));
   admin=mountImposterAdmin({root,view:{querySelector:()=>navBack},manageGame:manage,manageWeights:(g,reset=false)=>manage('weights',g,{reset}),isActive:()=>Boolean(host)&&document.visibilityState!=='hidden',identity:()=>host?.id,onExit:()=>choose(true),observe:false});
  }catch(e){if(generation===epoch){if(next==='resume'){if(e.message.includes('Host-Zuordnung nicht verfügbar'))store.clear();chooseAfterError();}message(e.message);}}
  finally{if(generation===epoch){busy=false;root.querySelectorAll('button,input').forEach(n=>n.disabled=false);}}
 }
 function chooseAfterError(){busy=false;choose();busy=true;}
 async function manage(p_action,p_game=null,p_data={}){const h=host,generation=epoch;if(!h)throw Error('Bitte Host auswählen.');const result=await rpc('imposter_host_manage',{p_invite:invite,p_secret:h.secret,p_action,p_game,p_data});if(generation!==epoch||host?.id!==h.id)throw Error('Host-Zuordnung geändert.');return result;}
 navBack.addEventListener('click',()=>{if(!host&&!busy){if(mode)choose();}});
 home.addEventListener('click',()=>{if(admin)admin.home();else choose();});
 window.addEventListener('storage',e=>{if(e.key==='dock-imposter-host:'+invite){epoch++;detach();host=null;busy=false;choose();}});
 window.addEventListener('pageshow',e=>{if(e.persisted&&!host){const s=store.read();if(s)enter('resume',null,s.secret);}});
 if(!/^[a-f0-9]{64}$/.test(invite||'')){root.replaceChildren();message('Host-Link unvollständig. Bitte den vollständigen Link aus Dock öffnen.');home.disabled=true;navBack.disabled=true;return;}
 const saved=store.read();if(saved)enter('resume',null,saved.secret);else choose();
}
initHostPage();
