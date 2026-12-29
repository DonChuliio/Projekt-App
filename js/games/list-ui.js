import {el,button,disclosure} from '../ui/components.js?v=1.122';
// Only presentation: no game actions, permissions or player state changes here.
export function appendGameList(root,games,open){
 const live=games.filter(g=>g.state!=='ended'),ended=games.filter(g=>g.state==='ended');root.append(el('h3','Meine Spiele'));
 const list=el('div',undefined,'game-list');if(!live.length)list.append(el('p','Keine laufenden Spiele. Erstelle ein neues Spiel.','ui-muted'));
 const row=g=>{const b=button(g.name+' · '+(g.state==='ended'?'Beendet':g.state==='active'?'Aktiv':'Einrichtung'),()=>open(g));b.classList.add('game-list-entry');if(g.state==='ended')b.classList.add('game-ended');return b;};
 for(const g of [...live].sort((a,b)=>(b.state==='active')-(a.state==='active')))list.append(row(g));root.append(list);
 const {box,body}=disclosure('Archiv ('+ended.length+')');box.classList.add('game-archive');if(!ended.length)body.append(el('p','Noch keine beendeten Spiele.','ui-muted'));else for(const g of ended)body.append(row(g));root.append(box);
}
