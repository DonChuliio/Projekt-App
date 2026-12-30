// Load the real shared rendering modules into existing DOM integration contexts.
const fs=require('node:fs'),vm=require('node:vm');
module.exports=function install(ctx,{games=false}={}){
 if(!vm.isContext(ctx))vm.createContext(ctx);
 const make=ctx.document.createElement.bind(ctx.document),svg=ctx.document.createElementNS?.bind(ctx.document);
 function enhance(n){n.dataset??={};n.className??='';n.style??={};n.classList??={};n.classList.add??=(...names)=>n.className=[...new Set([...n.className.split(' ').filter(Boolean),...names])].join(' ');n.classList.remove??=(...names)=>n.className=n.className.split(' ').filter(x=>!names.includes(x)).join(' ');n.classList.toggle??=(name,on)=>{const yes=on===undefined?!n.className.split(' ').includes(name):on;if(yes)n.classList.add(name);else n.classList.remove(name);return yes;};n.getAttribute??=k=>(n.attrs||n.attributes||{})[k]??null;n.removeAttribute??=k=>delete (n.attrs||n.attributes||{})[k];n.addEventListener??=(k,fn)=>n['on'+k]=fn;n.prepend??=(...ns)=>{n.children.unshift(...ns);};return n;}
 ctx.document.createElement=t=>enhance(make(t));if(svg)ctx.document.createElementNS=(ns,t)=>enhance(svg(ns,t));
 const source=file=>fs.readFileSync(file,'utf8').replace(/^import .*\n/gm,'').replace(/export /g,'');
 Object.assign(ctx,vm.runInContext('(()=>{'+source('js/ui/components.js')+';return {el,icon,button,navTile,disclosure,progress,field,status,navigationHeader,compactRow,contextMenu,confirmationDialog};})()',ctx));ctx.uiIcon=ctx.icon;
 if(games)vm.runInContext(source('js/games/list-ui.js'),ctx);
};
