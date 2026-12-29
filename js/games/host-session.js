// Only this invitation's host credential is persisted. Never read or modify Dock Auth.
export function hostSessionStore(invite,storage){
 const key='dock-imposter-host:'+invite;
 return {
  read(){try{const s=JSON.parse(storage.getItem(key));return s&&typeof s.secret==='string'&&/^[a-f0-9]{64}$/.test(s.secret)?s:null;}catch{return null;}},
  save(s){try{storage.setItem(key,JSON.stringify({secret:s.secret}));return true;}catch{return false;}},
  clear(){try{storage.removeItem(key);}catch{}}
 };
}
