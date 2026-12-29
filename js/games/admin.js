import { manageGame,manageWeights } from './admin-data.js?v=1.120';
import { mountImposterAdmin } from './admin-ui.js?v=1.121';
import { appendHostPortal } from './host-portal.js?v=1.121';
import { showView } from '../router.js';
import { getSession } from '../auth/auth.js';
export function initImposter(){
 const root=document.getElementById('imposter-content'),view=document.querySelector('[data-view="imposter"]');
 return mountImposterAdmin({root,view,manageGame,manageWeights,
  isActive:()=>!view.classList.contains('hidden')&&Boolean(getSession()),identity:()=>getSession()?.user?.id,
  onExit:()=>showView('games'),listExtra:appendHostPortal});
}
