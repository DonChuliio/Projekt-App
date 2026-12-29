import { icon,el } from './components.js?v=1.122';
const icons={notes:'note',planner:'calendar',packlists:'pack',finances:'finance',documents:'document',hobby:'star',games:'game',todo:'check','calendar-edit':'calendar',reminders:'clock',birthdays:'heart',worktime:'clock','general-note':'note',wishes:'heart',recommendations:'star','red-folder':'note',aquarium:'aquarium',watertest:'water',mtg:'cards',fishing:'fish',fitness:'fitness',saving:'finance',expenses:'finance','house-calculator':'home','recurring-transactions':'calendar','expenses-overview':'finance','pocket-money':'finance',imposter:'game',celebrity:'game',buzzer:'game','wishes-me':'heart','wishes-lissy':'heart','wishes-family':'heart','wishes-boys':'heart','movies-series':'star','recommendations-other':'star'};
export function initSubmenuTiles(){
 for(const tile of document.querySelectorAll('[data-tile]')){
  if(tile.closest('[data-view="dashboard"]'))continue;
  tile.classList.add('ui-nav-tile');const label=tile.textContent.trim().replace(/\s+/g,' ');
  if(!tile.querySelector('svg'))tile.replaceChildren(icon(icons[tile.dataset.tile]||'folder'),el('span',label));
 }
}
