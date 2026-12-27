import { getSession,getValidAccessToken } from '../auth/auth.js';
import { gameRpc } from './api.js?v=1.104';
export async function manageGame(p_action,p_game=null,p_data={}){
 const owner=getSession()?.user?.id;if(!owner)throw new Error('Bitte anmelden.');const token=await getValidAccessToken();if(getSession()?.user?.id!==owner)throw new Error('Anmeldung geändert.');
 const result=await gameRpc('imposter_manage',{p_action,p_game,p_data},token);if(getSession()?.user?.id!==owner)throw new Error('Anmeldung geändert.');return result;
}
export async function manageWeights(p_game,p_reset=false){const owner=getSession()?.user?.id;if(!owner)throw Error('Bitte anmelden.');const token=await getValidAccessToken();if(owner!==getSession()?.user?.id)throw Error('Anmeldung geändert.');const result=await gameRpc('imposter_weights',{p_game,p_reset},token);if(owner!==getSession()?.user?.id)throw Error('Anmeldung geändert.');return result;}
