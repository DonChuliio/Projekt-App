import {loadNotes,createNote,updateNote,deleteNote} from '../data/notes-data.js?v=1.122';
import {watchView,currentOwner,messageNode} from '../utils/view-state.js?v=1.122';
import {el,button,disclosure,status} from '../ui/components.js?v=1.122';
import {autosave} from '../ui/autosave.js?v=1.122';
export function initNotes(){
 const list=document.getElementById('general-notes-list'),add=document.getElementById('general-note-add');if(!list)return;
 let notes=[],loaded=false,pendingNew=false,watch;
 const titleOf=value=>value.split('\n')[0].trim()||'Neue Notiz';
 function build(note,prepend=false){const d=disclosure(titleOf(note.content));note.card=d.box;d.box.classList.add('general-note-card');d.box.open=Boolean(note.draft);const input=el('textarea');input.className='general-note-text';input.value=note.content;input.placeholder='Notiz schreiben …';input.setAttribute('aria-label','Notiztext');const feedback=el('p',note.id?'':'Entwurf – noch nicht gespeichert.','ui-muted');feedback.setAttribute('role','status');
  const retry=button('Erneut speichern',()=>note.control.flush());retry.hidden=true;
  note.control=autosave({input,feedback,retry,shouldSave:value=>Boolean(note.id)||Boolean(value.trim()),save:async value=>{if(note.id)return updateNote(note.id,value);const row=await createNote(value);note.id=row.id;note.draft=false;return row;}});
  input.addEventListener('input',()=>{note.content=input.value;d.summary.querySelector('strong').textContent=titleOf(input.value);});
  const actions=el('div',undefined,'ui-actions');actions.append(retry,button('Notiz löschen',()=>{if(d.body.querySelector('.ui-confirm'))return;const confirm=el('section',undefined,'ui-confirm');confirm.append(el('p','Diese Notiz und ihren Text löschen?'),button('Löschen bestätigen',async()=>{if(note.deleting)return;note.deleting=true;const owner=currentOwner();try{await note.control.flush();if(note.id)await deleteNote(note.id);if(owner!==currentOwner())return;note.control.dispose();notes=notes.filter(x=>x!==note);d.box.remove();if(!notes.length)messageNode(list,'Noch keine Notizen.');}catch{status(confirm,'Löschen fehlgeschlagen. Die Notiz bleibt erhalten.',{error:true});}finally{note.deleting=false;}},{intent:'danger'}),button('Abbrechen',()=>confirm.remove()));d.body.append(confirm);},{iconName:'trash',iconOnly:true,intent:'danger'}));d.body.append(input,feedback,actions);if(prepend)list.prepend(d.box);else list.append(d.box);note.input=input;
 }
 function draft(){if(!loaded){pendingNew=true;watch.refresh();return;}const empty=notes.find(n=>!n.id&&!n.content.trim());if(empty){empty.card.open=true;empty.input.focus();return;}if(!notes.length)list.replaceChildren();const note={id:null,content:'',draft:true};notes.unshift(note);build(note,true);note.input.focus();}
 async function load(context){if(notes.some(n=>n.control?.dirty)){await Promise.all(notes.map(n=>n.control?.flush()));if(notes.some(n=>n.control?.dirty))return;}
  messageNode(list,'Notizen werden geladen …');try{const rows=await loadNotes();if(!context.current())return;notes.forEach(n=>n.control?.dispose());notes=rows;loaded=true;list.replaceChildren();if(!notes.length)messageNode(list,'Noch keine Notizen.');for(const note of notes)build(note);if(pendingNew||sessionStorage.getItem('dock-new-general-note')==='1'){pendingNew=false;sessionStorage.removeItem('dock-new-general-note');draft();}}
  catch{if(context.current()){loaded=false;messageNode(list,'Notizen konnten nicht geladen werden.',{error:true,retry:()=>watch.refresh()});}}
 }
 watch=watchView('general-note',{load,clear:()=>{notes.forEach(n=>n.control?.dispose());notes=[];loaded=false;list.replaceChildren();},leave:()=>{for(const n of notes)n.control?.flush();notes=notes.filter(n=>{if(!n.id&&!n.content.trim()&&!n.control?.dirty){n.control?.dispose();n.card?.remove();return false;}return true;});}});
 add?.addEventListener('click',draft);document.addEventListener('dock:new-general-note',()=>{pendingNew=true;sessionStorage.removeItem('dock-new-general-note');if(loaded){pendingNew=false;draft();}});
}
