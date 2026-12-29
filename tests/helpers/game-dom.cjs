class Node {
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.value='';this.attrs={};this.className='';this.disabled=false;this.classList={contains:c=>this.className.split(' ').includes(c)};}
 append(...ns){for(const n of ns){if(n.parent)n.remove();n.parent=this;this.children.push(n);}}
 prepend(n){if(n.parent)n.remove();n.parent=this;this.children.unshift(n);}
 replaceChildren(...ns){this.children.forEach(n=>n.parent=null);this.children=[];this.append(...ns);}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,f){(this.events[k]??=new Set()).add(f);}
 removeEventListener(k,f){this.events[k]?.delete(f);}
 emit(k){for(const f of [...(this.events[k]||[])])f({preventDefault(){}});}
 focus(){} select(){}
 querySelectorAll(s){const matches=n=>s.startsWith('.')?n.className.split(' ').includes(s.slice(1)):s==='[role="status"]'?n.attrs.role==='status':s.split(',').includes(n.tag);return this.children.flatMap(n=>[...(matches(n)?[n]:[]),...n.querySelectorAll(s)]);}
 querySelector(s){return this.querySelectorAll(s)[0];}
}
module.exports={Node};
