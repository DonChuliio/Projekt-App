import {requestJSON} from './client.js?v=1.122';
const path='/rest/v1/notes';
const one=rows=>{if(rows?.length!==1)throw Error('Notiz ist nicht mehr verfügbar. Bitte erneut öffnen.');return rows[0];};
export async function loadNotes(){return requestJSON(path+'?select=id,content,created_at,updated_at&order=updated_at.desc,id.desc');}
export async function createNote(content=''){return one(await requestJSON(path,{method:'POST',prefer:'return=representation',body:{content,updated_at:new Date().toISOString()}}));}
export async function updateNote(id,content){return one(await requestJSON(path+'?id=eq.'+encodeURIComponent(id),{method:'PATCH',prefer:'return=representation',body:{content,updated_at:new Date().toISOString()}}));}
export async function deleteNote(id){one(await requestJSON(path+'?id=eq.'+encodeURIComponent(id),{method:'DELETE',prefer:'return=representation'}));}
