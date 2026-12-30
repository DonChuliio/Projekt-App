import {icon as uiIcon} from '../ui/components.js?v=1.122';
import { allowsSubfolders, subfolderParents } from './folder-rules.js?v=1.68';
import { goToDashboard } from '../router.js';
import { getSession } from '../auth/auth.js';
import { loadDocumentLibrary, createDocument, moveDocument, updateDocument, downloadDocument, permanentlyDeleteDocument, saveFolder, saveCollection, deleteFolder, deleteCollection } from '../data/documents-data.js?v=1.68';
import { prepareFile, jpegPage, localDate, filterNames } from './files.js';
import { createScanPdf } from './scan-pdf.js';
import { TEMPLATES, descendants, folderPath, validateCollection } from './templates.js';

export function initDocuments(){
 const root=document.getElementById('documents-content'),view=document.querySelector('[data-view="documents"]');
 if(!root||!view)return;
 let docs=[],folders=[],collections=[],folderId=null,collectionId=null,editingFolder=null,editingCollection=null,importTarget={},importPage='add',origin='home',backAction=null,dialog=null,pickOrigin='add',inboxSelection=new Set(),page='home',selected=null,pendingFile=null,scan=[],query='',trash=false,busy=false,epoch=0,urls=[],loadedUser=null,contextMenu=null;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const clearUrls=()=>{urls.forEach(url=>URL.revokeObjectURL(url));urls=[];};
 const blobUrl=blob=>{const url=URL.createObjectURL(blob);urls.push(url);return url;};
 const button=(label,action,cls='')=>{const b=el('button',label,cls);b.type='button';b.addEventListener('click',action);return b;};
 function iconButton(label,path,action){const b=button('',action,'secondary documents-icon-action');b.setAttribute('aria-label',label);b.title=label;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','documents-icon');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');const shape=document.createElementNS('http://www.w3.org/2000/svg','path');shape.setAttribute('d',path);svg.append(shape);b.append(svg);return b;}
 function field(form,label,{value='',type='text',required=false,maxLength=200}={}){const wrap=el('label',undefined,'documents-field');wrap.append(el('span',label));const input=el(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.value=value;input.required=required;input.maxLength=maxLength;wrap.append(input);form.append(wrap);return input;}
 function status(message,error=false){let box=root.querySelector('[role="status"]');if(!box){box=el('p');box.setAttribute('role','status');root.prepend(box);}box.textContent=message;box.className=error?'documents-error':'documents-status';}
 async function run(action){if(busy)return;busy=true;const generation=epoch,owner=getSession()?.user?.id,saving=Boolean(root.querySelector('form'));if(saving)status('Speichert …');const controls=Array.from(root.querySelectorAll('button,input,select,textarea'),n=>[n,n.disabled]);controls.forEach(([n])=>n.disabled=true);try{await action();if(saving&&active()&&owner===getSession()?.user?.id)status('Gespeichert.');}catch(error){if(generation===epoch)status(error.message,true);}finally{busy=false;controls.forEach(([n,disabled])=>n.disabled=disabled);}}
 async function reload(){const owner=getSession()?.user?.id;if(!owner)throw new Error('Bitte zuerst anmelden.');const data=await loadDocumentLibrary();if(getSession()?.user?.id!==owner)return;docs=data.documents;folders=data.folders;collections=data.collections;loadedUser=owner;}
 function go(next){clearUrls();if(next==='document'&&page!=='document'&&!['edit','trash','delete','imported'].includes(page))origin=page;page=next;render();}
 const dateLabel=value=>value?new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value.length===10?value+'T12:00:00':value)):'';
 function locationLabel(doc){const c=collections.find(c=>c.id===doc.collection_id);if(c)return [folderPath(folders,c.folder_id),c.name].filter(Boolean).join(' / ');if(doc.folder_id&&folders.some(f=>f.id===doc.folder_id))return folderPath(folders,doc.folder_id);return !doc.collection_id&&!doc.folder_id?'Posteingang':'';}
 function docList(list){const box=el('div',undefined,'documents-list');if(!list.length)box.append(el('p','Hier sind noch keine Dokumente.','documents-muted'));for(const doc of list){const b=button(doc.name,()=>{selected=doc;go('document');},'documents-row');b.append(el('small',`${dateLabel(doc.document_date)||'Ohne Datum'} · ${doc.state==='pending'?'Unvollständiger Import':(doc.size_bytes/1024/1024).toLocaleString('de-DE',{maximumFractionDigits:1})+' MiB'}`));if(doc.trashed_at){const place=locationLabel(doc);b.append(el('small',[`Gelöscht am ${dateLabel(doc.trashed_at)}`,place&&'Ursprünglicher Ort: '+place].filter(Boolean).join(' · ')));}box.append(b);}return box;}
 function heading(title,back=()=>go(origin)){backAction=back;const h=el('div',undefined,'documents-heading');h.append(el('h2',title));root.append(h);return h;}
 function actionMenu(actions){
  const menu=el('details',undefined,'documents-context-menu'),trigger=el('summary',undefined,'documents-context-trigger');
  trigger.setAttribute('aria-label','Aktionen');trigger.title='Aktionen';
  const icon=iconButton('Aktionen','M9.5 3h5l.5 2.5 2 1.2 2.4-.8 2.5 4.2-1.9 1.7v2.4l1.9 1.7-2.5 4.2-2.4-.8-2 1.2-.5 2.5h-5L9 20.5l-2-1.2-2.4.8-2.5-4.2L4 14.2v-2.4l-1.9-1.7 2.5-4.2 2.4.8 2-1.2z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',()=>{});
  trigger.append(icon.children[0]);actions.className='documents-context-actions';
  // Handle SVG taps explicitly instead of depending on browser-specific summary activation.
  trigger.addEventListener('click',event=>{event.preventDefault();menu.open=!menu.open;});
  actions.addEventListener('click',()=>{menu.open=false;});
  menu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();menu.open=false;trigger.focus();}});
  menu.append(trigger,actions);contextMenu=menu;return menu;
 }
 function startImport(){if(trash||(page!=='home'&&page!=='collection'))return;origin=page==='collection'?'collection':'home';importTarget={collection_id:origin==='collection'?collectionId:null,folder_id:null};go('add');}
 function picker(label,{accept,capture,multiple=false,scanMode=false}={}){
  const input=el('input');input.type='file';input.accept=accept;input.multiple=multiple;if(capture)input.setAttribute('capture',capture);input.className='documents-file-input';input.tabIndex=-1;input.setAttribute('aria-hidden','true');
  input.addEventListener('change',()=>{const files=Array.from(input.files||[]);input.value='';if(!files.length)return;run(async()=>{const generation=epoch;if(scanMode){for(const file of files){if(scan.length>=30)throw new Error('Maximal 30 Scanseiten.');const data=await jpegPage(file,{maxEdge:1600,quality:.8});if(generation!==epoch)return;scan.push({...data,rotation:0});}go('scan');}else{importPage=page;pendingFile=await prepareFile(files[0]);if(generation!==epoch){pendingFile=null;return;}go('import');}});});
  const b=button(label,()=>input.click(),'documents-choice');root.append(b,input);
 }
 function renderHome(){
  folderId=null;collectionId=null;root.append(el('h2',trash?'Papierkorb':'Posteingang'));
  if(trash)backAction=()=>{trash=false;query='';go('home');};
  else{const actions=el('div',undefined,'documents-actions');actions.append(button('Neues Dokument',startImport),iconButton('Papierkorb','M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',()=>{trash=true;query='';render();}),iconButton('Neu laden','M20 7v5h-5 M20 12a8 8 0 1 0-2 5 M20 7l-4-3',()=>run(async()=>{await reload();render();})));root.append(actions);}
  const search=el('input');search.type='search';const searchLabel=trash?'Papierkorb durchsuchen':'Ablagen und Dokumentnamen suchen';search.placeholder=searchLabel;search.value=query;search.setAttribute('aria-label',searchLabel);root.append(search);
  const results=el('div');const update=()=>{results.replaceChildren();const searching=Boolean(query.trim());if(!trash&&!searching){results.append(folderList(null),collectionList(collections.filter(c=>!c.folder_id)));}
   if(!trash&&searching){results.append(el('h3','Ablagen'),collectionList(filterNames(collections,query)));}
   const list=docs.filter(d=>Boolean(d.trashed_at)===trash&&(trash||searching||(!d.collection_id&&!d.folder_id)));results.append(el('h3',trash?'Gelöschte Dokumente':searching?'Dokumente':'Unsortierte Dokumente'),docList(filterNames(list,query)));};search.addEventListener('input',()=>{query=search.value;update();});root.append(results);update();
 }
 function renderAdd(){heading('Neues Dokument');root.append(el('p','PDFs werden unverändert gespeichert. Große Fotos werden bei Bedarf verkleinert. Bis zu 10 MiB pro Dokument.','documents-muted'));
  picker('Fotografieren',{accept:'image/*',capture:'environment'});picker('Foto oder Screenshot auswählen',{accept:'image/jpeg,image/png,image/webp,image/heic,image/heif'});picker('PDF hochladen',{accept:'application/pdf,.pdf'});
  root.append(button('Mehrseitigen Scan starten',()=>{scan=[];go('scan');},'documents-choice'));
  if(importTarget.collection_id)root.append(button('Aus Posteingang auswählen',()=>{pickOrigin=page;inboxSelection.clear();go('pick-document');},'documents-choice')); 
 }
 function renderImport(){heading(importTarget.collection_id?'In Ablage speichern':importTarget.folder_id?'In Ordner speichern':'Im Posteingang speichern',()=>{pendingFile=null;go(importPage);});const form=el('form',undefined,'documents-form');const name=field(form,'Dokumentname',{value:pendingFile?.name?.replace(/\.[^.]+$/,'')||'Dokument '+localDate(),required:true});const date=field(form,'Dokumentdatum',{value:localDate(),type:'date'});const submit=el('button','Sicher speichern');submit.type='submit';form.append(submit);form.addEventListener('submit',e=>{e.preventDefault();if(!name.value.trim()){status('Bitte einen Dokumentnamen eingeben.',true);return;}run(async()=>{const generation=epoch;const doc=await createDocument(pendingFile,{name:name.value,date:date.value,...importTarget});pendingFile=null;scan=[];await reload();if(generation!==epoch)return;selected=doc;go('imported');});});root.append(form);}
 function renderScan(){heading('Mehrseitiger Scan',()=>{scan=[];go('add');});root.append(el('p','Seiten fotografieren oder Bilder hinzufügen. Reihenfolge prüfen, bei Bedarf drehen. Die PDF wird direkt auf diesem Gerät erstellt.','documents-muted'));
  picker('Weitere Seite fotografieren',{accept:'image/*',capture:'environment',scanMode:true});picker('Seiten aus Fotos hinzufügen',{accept:'image/jpeg,image/png,image/webp,image/heic,image/heif',multiple:true,scanMode:true});
  const list=el('div',undefined,'documents-scan');scan.forEach((item,i)=>{const card=el('div',undefined,'documents-card');const image=el('img');image.src=blobUrl(item.blob);image.alt=`Scanseite ${i+1}`;card.append(image,el('p',`Seite ${i+1}`));const controls=el('div',undefined,'documents-actions');controls.append(button('Drehen',()=>run(async()=>{const generation=epoch;const turned=await jpegPage(item.blob,{rotation:90,maxEdge:1600});if(generation!==epoch)return;scan[i]={...turned};render();}),'secondary'),button('Nach oben',()=>{if(i){[scan[i-1],scan[i]]=[scan[i],scan[i-1]];render();}},'secondary'),button('Entfernen',()=>{scan.splice(i,1);render();},'secondary'));card.append(controls);list.append(card);});root.append(list);
  const done=button('PDF aus '+scan.length+' Seiten erstellen',()=>run(async()=>{const generation=epoch;const pdf=await createScanPdf(scan);if(generation!==epoch)return;pendingFile=pdf;importPage='scan';go('import');}));done.disabled=!scan.length;root.append(done);
 }
 function renderImported(){heading('Dokument gespeichert');const placed=selected.collection_id||selected.folder_id;root.append(el('p',placed?'Dein Dokument wurde direkt am ausgewählten Zielort gespeichert.':'Dein Dokument liegt jetzt im Posteingang.'));root.append(button(placed?'Zum Zielort':'Im Posteingang behalten',()=>go(origin)),button('Dokument zuordnen',openAssignment,'secondary'),button('Dokument anzeigen',()=>go('document'),'secondary'));}
 function renderDocument(){
  const doc=selected,head=heading(doc.name);root.append(el('p',dateLabel(doc.document_date)||'Ohne Dokumentdatum','documents-muted'));
  const location=locationLabel(doc);root.append(el('p','Ablage: '+(location||'Nicht verfügbar'),'documents-muted'));
  const actions=el('div',undefined,'documents-actions');actions.append(button('Umbenennen / Datum',()=>go('edit'),'secondary'),button('Dokument zuordnen',openAssignment,'secondary'));
  if(doc.trashed_at)actions.append(button('Wiederherstellen',()=>run(async()=>{await updateDocument(doc.id,{trashed_at:null});await reload();go('home');})),button('Endgültig löschen',()=>go('delete'),'documents-danger'));
  else actions.append(button('In den Papierkorb',()=>go('trash'),'documents-danger'));head.append(actionMenu(actions));
  if(doc.state==='pending'){root.append(el('p','Dieser Import wurde nicht vollständig abgeschlossen. Bitte erneut importieren und diesen Eintrag über den Papierkorb bereinigen.','documents-error'));return;}
  const preview=el('div',undefined,'documents-preview');preview.append(el('p','Datei wird authentifiziert geladen …','documents-muted'));root.append(preview);const generation=epoch;
  downloadDocument(doc).then(blob=>{if(generation!==epoch)return;const url=blobUrl(blob);preview.replaceChildren();const link=el('a','Datei öffnen / speichern','documents-download');link.href=url;link.target='_blank';link.rel='noopener';actions.append(link);const save=el('a','Datei herunterladen','documents-download');save.href=url;save.download=doc.name+'.'+doc.storage_path.split('.').pop();actions.append(save);
   if(doc.mime_type.startsWith('image/')){const image=el('img');image.src=url;image.alt=doc.name;preview.append(image);}else{const frame=el('iframe');frame.src=url;frame.title=doc.name;frame.setAttribute('sandbox','');preview.append(el('p','Falls die Vorschau auf dem iPhone nicht erscheint, die Datei über das Zahnrad öffnen.','documents-muted'),frame);}
  }).catch(error=>{if(generation===epoch)preview.replaceChildren(el('p','Datei konnte nicht geladen werden.','documents-error'),button('Erneut versuchen',()=>go('document'),'secondary'));});
 }
 function renderEdit(){heading('Dokument bearbeiten',()=>go('document'));const form=el('form',undefined,'documents-form');const name=field(form,'Dokumentname',{value:selected.name,required:true});const date=field(form,'Dokumentdatum',{value:selected.document_date||'',type:'date'});const save=el('button','Speichern');save.type='submit';form.append(save);form.addEventListener('submit',e=>{e.preventDefault();if(!name.value.trim())return;run(async()=>{selected=await updateDocument(selected.id,{name:name.value.trim(),document_date:date.value||null});await reload();go('document');});});root.append(form);}
 function renderDelete(permanent){heading(permanent?'Endgültig löschen':'In den Papierkorb',()=>go('document'));root.append(el('p',permanent?'Die Originaldatei wird unwiderruflich gelöscht. Diese Aktion kann nicht rückgängig gemacht werden.':'Das Dokument bleibt im Papierkorb erhalten und kann wiederhergestellt werden.'));const form=el('form',undefined,'documents-form');let confirm;
  if(permanent)confirm=field(form,'Zum Bestätigen LÖSCHEN eingeben',{required:true});const b=el('button',permanent?'Originaldatei endgültig löschen':'In den Papierkorb verschieben','documents-danger');b.type='submit';form.append(b);form.addEventListener('submit',e=>{e.preventDefault();if(permanent&&confirm.value!=='LÖSCHEN'){status('Bitte LÖSCHEN eingeben.',true);return;}run(async()=>{if(permanent)await permanentlyDeleteDocument(selected);else await updateDocument(selected.id,{trashed_at:new Date().toISOString()});await reload();selected=null;go('home');});});root.append(form);
 }
 function folderList(parent){const box=el('div',undefined,'documents-list'),icons={housing:'home',retirement:'finance',communication:'note',work:'calendar',insurance:'heart',purchases:'pack',other:'folder'};const children=folders.filter(f=>f.parent_id===parent);if(children.length)box.append(el('h3','Ordner'));for(const f of children){const b=button('',()=>{folderId=f.id;go('folder');},'documents-row documents-folder-row');b.append(uiIcon(icons[f.default_key]||({'Wohnen':'home','Altersvorsorge':'finance','Kommunikation & Abos':'note','Arbeit & Steuern':'calendar','Versicherungen':'heart','Anschaffungen & Garantien':'pack'}[f.name])||'folder'),el('span',f.name),uiIcon('chevron'));box.append(b);}return box;}
 function collectionList(list){const box=el('div',undefined,'documents-list');for(const c of list){const b=button(c.name,()=>{collectionId=c.id;go('collection');},'documents-row');const count=docs.filter(d=>d.collection_id===c.id&&!d.trashed_at).length,path=folderPath(folders,c.folder_id),template=TEMPLATES[c.template]?.name||'Allgemein';b.append(el('small',[path,`${count} ${count===1?'Dokument':'Dokumente'}`,!path.split(' / ').includes(template)&&template].filter(Boolean).join(' · ')));box.append(b);}return box;}
 function selectField(form,label,choices,value=''){const wrap=el('label',undefined,'documents-field');wrap.append(el('span',label));const select=el('select');for(const [id,name] of choices){const option=el('option',name);option.value=id;select.append(option);}select.value=value||'';wrap.append(select);form.append(wrap);return select;}
 function renderFolder(){collectionId=null;const f=folders.find(f=>f.id===folderId);if(!f){go('home');return;}heading(f.name,()=>{if(f.parent_id){folderId=f.parent_id;go('folder');}else go('home');});root.append(el('p',folderPath(folders,f.id),'documents-muted'));const actions=el('div',undefined,'documents-actions');if(allowsSubfolders(folders,f.id))actions.append(button('Unterordner erstellen',()=>{editingFolder=null;go('folder-edit');}));actions.append(button('Neue Ablage',()=>{editingCollection=null;go('collection-edit');}));if(!f.default_key)actions.append(button('Ordner bearbeiten',()=>{editingFolder=f;go('folder-edit');},'secondary'));root.append(actions,folderList(f.id),el('h3','Ablagen'),collectionList(collections.filter(c=>c.folder_id===f.id)),el('h3','Dokumente'),docList(docs.filter(d=>d.folder_id===f.id&&!d.trashed_at)));}
 function renderFolderEdit(){const f=editingFolder;if(f?.default_key||(!f&&!allowsSubfolders(folders,folderId))){go(folderId?'folder':'home');return;}heading(f?'Ordner bearbeiten':'Neuer Unterordner',()=>go(folderId?'folder':'home'));const form=el('form',undefined,'documents-form'),name=field(form,'Ordnername',{value:f?.name||'',required:true});const parent=selectField(form,'Übergeordneter Ordner',subfolderParents(folders,f?descendants(folders,f.id):new Set()).map(parent=>[parent.id,folderPath(folders,parent.id)]),f?.parent_id||(!f?folderId:''));const save=el('button','Speichern');save.type='submit';form.append(save);form.addEventListener('submit',e=>{e.preventDefault();if(!name.value.trim())return;run(async()=>{if(!allowsSubfolders(folders,parent.value))throw new Error('Unterordner können nur unter Sonstiges angelegt oder verschoben werden.');const result=await saveFolder(f?.id,{name:name.value.trim(),parent_id:parent.value});await reload();folderId=result.id;go('folder');});});root.append(form);
  if(f)root.append(button('Leeren Ordner löschen',()=>{const occupied=folders.some(x=>x.parent_id===f.id)||collections.some(c=>c.folder_id===f.id)||docs.some(d=>d.folder_id===f.id);if(occupied){status('Dieser Ordner enthält noch Unterordner, Ablagen oder Dokumente. Bitte zuerst verschieben.',true);return;}go('folder-delete');},'documents-danger'));
 }
 function renderCollection(){const c=collections.find(c=>c.id===collectionId);if(!c){go('home');return;}folderId=c.folder_id;const head=heading(c.name,()=>go(folderId?'folder':'home'));const header=el('div',undefined,'documents-card');const path=folderPath(folders,c.folder_id),template=TEMPLATES[c.template]?.name||'Allgemein';header.append(el('p',[path,!path.split(' / ').includes(template)&&template].filter(Boolean).join(' · '),'documents-path'));const detail=el('dl',undefined,'documents-details'),known=new Set();for(const [key,label,type] of TEMPLATES[c.template]?.fields||[]){known.add(key);if(c.fields[key])detail.append(el('dt',label),el('dd',type==='date'?dateLabel(c.fields[key]):c.fields[key]));}
  for(const [key,value] of Object.entries(c.fields)){if(value&&!known.has(key))detail.append(el('dt',key),el('dd',String(value)));}for(const f of c.custom_fields||[])detail.append(el('dt',f.label),el('dd',f.value||'—'));if(!detail.childNodes.length)header.append(el('p','Noch keine Stammdaten eingetragen.','documents-muted'));header.append(detail);root.append(header);
  const actions=el('div',undefined,'documents-actions');actions.append(button('Neues Dokument',startImport),button('Stammdaten / Ablage bearbeiten',()=>{editingCollection=c;go('collection-edit');},'secondary'),button('Aus Posteingang auswählen',()=>{pickOrigin=page;inboxSelection.clear();go('pick-document');},'secondary'));head.append(actionMenu(actions));root.append(el('h3','Zugehörige Dokumente'),docList(docs.filter(d=>d.collection_id===c.id&&!d.trashed_at)));
 }
 function renderCollectionEdit(){
  const c=editingCollection;if(!c&&!folderId){go('home');return;}heading(c?'Ablage bearbeiten':'Neue Ablage',()=>go(c?'collection':folderId?'folder':'home'));
  const form=el('form',undefined,'documents-form');const name=field(form,'Bezeichnung (optional)',{value:c?.name||''});const folder=selectField(form,'Ordner',folders.map(f=>[f.id,folderPath(folders,f.id)]),c?.folder_id||folderId);const template=selectField(form,'Vorlage',Object.entries(TEMPLATES).map(([key,value])=>[key,value.name]),c?.template||'general');
  const fields={...(c?.fields||{})},custom=(c?.custom_fields||[]).map(f=>({...f})),values=el('div'),customBox=el('div');let inputs=new Map();
  const collect=()=>{for(const [key,input] of inputs)fields[key]=input.value;};
  const build=()=>{values.replaceChildren();inputs=new Map();for(const [key,label,type] of TEMPLATES[template.value].fields)inputs.set(key,field(values,label+' (optional)',{value:fields[key]||'',type:type||'text',maxLength:4000}));};
  template.addEventListener('change',()=>{collect();build();});build();form.append(values);
  const buildCustom=()=>{customBox.replaceChildren();custom.forEach((item,i)=>{const card=el('div',undefined,'documents-card');const label=field(card,'Eigenes Feld: Bezeichnung',{value:item.label,required:true,maxLength:160}),value=field(card,'Wert (optional)',{value:item.value,type:'textarea',maxLength:4000});label.addEventListener('input',()=>item.label=label.value);value.addEventListener('input',()=>item.value=value.value);card.append(button('Feld entfernen',()=>{custom.splice(i,1);buildCustom();},'secondary'));customBox.append(card);});};buildCustom();form.append(customBox,button('Eigenes Feld ergänzen',()=>{if(custom.length>=50){status('Maximal 50 eigene Felder pro Ablage.',true);return;}custom.push({id:crypto.randomUUID(),label:'',value:''});buildCustom();},'secondary'));
  const save=el('button','Ablage speichern');save.type='submit';form.append(save);form.addEventListener('submit',e=>{e.preventDefault();collect();run(async()=>{if(!folders.some(f=>f.id===folder.value))throw new Error('Bitte einen Ordner für die Ablage auswählen.');const data={name:name.value.trim()||'Neue Ablage',folder_id:folder.value||null,template:template.value,fields,custom_fields:custom};validateCollection(data);const result=await saveCollection(c?.id,{...data,updated_at:new Date().toISOString()});await reload();collectionId=result.id;go('collection');});});root.append(form);
  if(c)root.append(button('Leere Ablage löschen',()=>{if(docs.some(d=>d.collection_id===c.id)){status('Die Ablage enthält noch Dokumente, auch im Papierkorb. Bitte zuerst verschieben.',true);return;}go('collection-delete');},'documents-danger'));
 }
 function closeAssignment(){if(!dialog)return;const current=dialog;dialog=null;if(current.open)current.close();current.remove();}
 function openAssignment(){
  if(busy||dialog)return;const source=selected,owner=getSession()?.user?.id,generation=epoch,returnFocus=document.activeElement;
  let currentFolder=null,currentCollection=null,saving=false;
  const modal=el('dialog',undefined,'documents-module documents-assignment');dialog=modal;modal.setAttribute('aria-label','Dokument zuordnen');
  const content=el('div');modal.append(content);root.append(modal);
  const cancel=()=>{if(saving)return;closeAssignment();returnFocus?.focus();};
  modal.addEventListener('cancel',event=>{event.preventDefault();cancel();});
  function draw(){
   content.replaceChildren();const nav=el('div',undefined,'documents-actions');
   const back=button('Zurück',()=>{if(currentCollection)currentCollection=null;else if(currentFolder)currentFolder=folders.find(f=>f.id===currentFolder)?.parent_id||null;draw();},'secondary');back.disabled=!currentFolder&&!currentCollection;
   nav.append(back,button('Home',()=>{if(!saving){closeAssignment();goToDashboard();}},'secondary'));content.append(nav,el('h2','Dokument zuordnen'),el('p',source.name));
   const collection=collections.find(c=>c.id===currentCollection),path=currentFolder?folderPath(folders,currentFolder):'Dokumente';
   content.append(el('p',path+(collection?' / '+collection.name:''),'documents-path'));
   const target=collection?'Ablage: '+collection.name:currentFolder?'Ordner: '+folders.find(f=>f.id===currentFolder)?.name:'Posteingang (unsortiert)';
   content.append(el('p','Ausgewählter Zielort: '+target,'documents-target'));
   if(!currentCollection){const list=el('div',undefined,'documents-list');for(const f of folders.filter(f=>f.parent_id===currentFolder))list.append(button('Ordner: '+f.name,()=>{currentFolder=f.id;draw();},'documents-row'));for(const c of collections.filter(c=>c.folder_id===currentFolder))list.append(button('Ablage: '+c.name,()=>{currentCollection=c.id;draw();},'documents-row'));if(!list.childNodes.length)list.append(el('p','Keine weiteren Unterordner oder Ablagen.','documents-muted'));content.append(list);}
   const feedback=el('p');feedback.setAttribute('role','status');content.append(feedback);
   const actions=el('div',undefined,'documents-actions');actions.append(button('Hier hinzufügen',async()=>{
    if(saving||generation!==epoch||getSession()?.user?.id!==owner)return;saving=true;content.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{const result=await moveDocument(source.id,{collection_id:currentCollection,folder_id:currentCollection?null:currentFolder});if(generation!==epoch||getSession()?.user?.id!==owner)return;selected=result;docs=docs.map(d=>d.id===result.id?result:d);let reloadError=null;try{await reload();}catch(error){reloadError=error;}if(generation!==epoch||getSession()?.user?.id!==owner)return;closeAssignment();go('document');if(reloadError)status('Zuordnung gespeichert. Die Listen konnten nicht neu geladen werden: '+reloadError.message,true);}
    catch(error){if(generation===epoch){saving=false;draw();content.querySelector('[role="status"]').textContent=error.message;content.querySelector('[role="status"]').className='documents-error';}}
   }),button('Abbrechen',cancel,'secondary'));content.append(actions);
  }
  draw();modal.showModal();
 }
 function renderPickDocument(){
  heading('Aus Posteingang auswählen',()=>{inboxSelection.clear();go(pickOrigin);});
  const available=docs.filter(d=>!d.trashed_at&&!d.collection_id&&!d.folder_id&&d.state==='ready');
  inboxSelection=new Set([...inboxSelection].filter(id=>available.some(d=>d.id===id)));
  const count=el('p'),list=el('div',undefined,'documents-list');
  const confirm=button('Auswahl zuordnen',()=>run(async()=>{
   const owner=getSession()?.user?.id,generation=epoch,target=collectionId,errors=[];let succeeded=0;
   for(const id of [...inboxSelection]){
    if(generation!==epoch||getSession()?.user?.id!==owner)return;
    const name=docs.find(d=>d.id===id)?.name||'Dokument';
    try{const result=await moveDocument(id,{collection_id:target},{fromInbox:true});if(generation!==epoch||getSession()?.user?.id!==owner)return;docs=docs.map(d=>d.id===id?result:d);inboxSelection.delete(id);succeeded++;}
    catch(error){if(generation!==epoch||getSession()?.user?.id!==owner)return;errors.push(name+': '+error.message);}
   }
   if(errors.length){render();status(succeeded+' Dokumente zugeordnet. '+errors.join(' · '),true);}
   else{let reloadError=null;try{await reload();}catch(error){reloadError=error;}if(generation!==epoch||getSession()?.user?.id!==owner)return;inboxSelection.clear();go('collection');status(succeeded+' Dokumente zugeordnet.'+(reloadError?' Die Liste konnte nicht neu geladen werden: '+reloadError.message:''),Boolean(reloadError));}
  }));
  const update=()=>{count.textContent=inboxSelection.size+' Dokumente ausgewählt';confirm.disabled=!inboxSelection.size;};
  for(const d of available){const row=el('label',undefined,'documents-row documents-selection'),check=el('input');check.type='checkbox';check.checked=inboxSelection.has(d.id);check.setAttribute('aria-label',d.name);const name=el('span',d.name);row.append(check,name,el('small',(d.document_date||'Ohne Datum')+' · '+(d.size_bytes/1024/1024).toFixed(1)+' MiB'));check.addEventListener('change',()=>{if(check.checked)inboxSelection.add(d.id);else inboxSelection.delete(d.id);row.className='documents-row documents-selection'+(check.checked?' is-selected':'');update();});if(check.checked)row.className+=' is-selected';list.append(row);}
  if(!available.length)list.append(el('p','Keine unsortierten Dokumente im Posteingang.','documents-muted'));root.append(count,list,confirm);update();
 }
 function renderStructureDelete(kind){const item=kind==='folder'?editingFolder:editingCollection;heading('Leeren Eintrag löschen',()=>go(kind==='folder'?'folder-edit':'collection-edit'));root.append(el('p',`„${item.name}“ löschen? Enthaltene Dokumente werden niemals automatisch mitgelöscht.`));root.append(button('Löschen bestätigen',()=>run(async()=>{if(kind==='folder'){await deleteFolder(item.id);folderId=null;}else{await deleteCollection(item.id);collectionId=null;}await reload();go('home');}),'documents-danger'));}
 function render(){if(!active()){reset();return;}epoch++;contextMenu=null;clearUrls();root.replaceChildren();backAction=()=>{if(page==='home')goToDashboard();else go(origin);};
  if(!getSession()){root.append(el('p','Bitte zuerst anmelden.'));return;}
  ({home:renderHome,add:renderAdd,import:renderImport,scan:renderScan,imported:renderImported,document:renderDocument,edit:renderEdit,trash:()=>renderDelete(false),delete:()=>renderDelete(true),folder:renderFolder,'folder-edit':renderFolderEdit,collection:renderCollection,'collection-edit':renderCollectionEdit,'pick-document':renderPickDocument,'folder-delete':()=>renderStructureDelete('folder'),'collection-delete':()=>renderStructureDelete('collection')}[page]||renderHome)();
 }
 function reset(){contextMenu=null;epoch++;closeAssignment();clearUrls();inboxSelection.clear();importTarget={};importPage='add';origin='home';backAction=null;docs=[];folders=[];collections=[];selected=null;pendingFile=null;scan=[];query='';folderId=null;collectionId=null;editingFolder=null;editingCollection=null;page='home';trash=false;loadedUser=null;root.replaceChildren();}
 document.getElementById('documents-back')?.addEventListener('click',()=>{if(!busy&&!dialog)backAction?.();});
 const active=()=>!view.classList.contains('hidden');
 new MutationObserver(()=>{if(active()){if(!root.children.length)root.append(el('p','Dokumente werden geladen …','ui-loading'));run(async()=>{await reload();render();});}else reset();}).observe(view,{attributes:true,attributeFilter:['class']});
 document.addEventListener('dock:auth-changed',()=>{if(loadedUser!==getSession()?.user?.id)reset();if(active()&&getSession())run(async()=>{await reload();render();});});
 document.addEventListener('click',event=>{if(contextMenu?.open&&!contextMenu.contains(event.target))contextMenu.open=false;});
 window.addEventListener('pagehide',reset);
}

