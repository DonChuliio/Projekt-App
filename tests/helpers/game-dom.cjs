class Node {
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.value='';this.attrs={};this.className='';this.disabled=false;this.classList={contains:c=>this.className.split(' ').includes(c),add:(...cs)=>this.className=[...new Set([...this.className.split(' ').filter(Boolean),...cs])].join(' '),remove:(...cs)=>this.className=this.className.split(' ').filter(c=>!cs.includes(c)).join(' '),toggle:(c,on)=>{const has=this.className.split(' ').includes(c),yes=on===undefined?!has:on;this.className=[...this.className.split(' ').filter(x=>x&&x!==c),...(yes?[c]:[])].join(' ');return yes;}};}
 append(...ns){for(const n of ns){if(n.parent)n.remove();n.parent=this;this.children.push(n);}}
 prepend(n){if(n.parent)n.remove();n.parent=this;this.children.unshift(n);}
 replaceChildren(...ns){this.children.forEach(n=>n.parent=null);this.children=[];this.append(...ns);}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,f){(this.events[k]??=new Set()).add(f);}
 removeEventListener(k,f){this.events[k]?.delete(f);}
 emit(k){for(const f of [...(this.events[k]||[])])f({preventDefault(){}});}
 before(n){if(!this.parent)return;const p=this.parent,i=p.children.indexOf(this);n.parent=p;p.children.splice(i,0,n);}
 after(n){if(!this.parent)return;const p=this.parent,i=p.children.indexOf(this);n.parent=p;p.children.splice(i+1,0,n);}
 get parentElement(){return this.parent;}
 focus(){} select(){}
 querySelectorAll(s){const matches=n=>s.startsWith('.')?n.className.split(' ').includes(s.slice(1)):s==='[role="status"]'?n.attrs.role==='status':s.split(',').includes(n.tag);return this.children.flatMap(n=>[...(matches(n)?[n]:[]),...n.querySelectorAll(s)]);}
 querySelector(s){return this.querySelectorAll(s)[0];}
}
module.exports={Node};
