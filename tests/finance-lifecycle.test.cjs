const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {Node}=require('./helpers/game-dom.cjs');
const source=p=>fs.readFileSync(p,'utf8').replace(/^import[^\n]*\n/gm,'').replace(/export /g,'');
const tick=async()=>{await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));};
function controller({account=null,saved={value:0},reject=false}={}){
 const view=new Node('section'),input=new Node('input'),error=new Node('p'),results=new Node('div');view.append(input,error,results);results.classList.add('hidden');
 const docEvents={},observers=[],timers=[];let owner=account,fail=reject,reply=saved,loads=0,writes=[],summary='',release;
 const context={document:{querySelector:()=>view,createElement:t=>new Node(t),addEventListener:(k,f)=>(docEvents[k]??=[]).push(f)},window:{addEventListener(){}},getSession:()=>owner?{user:{id:owner}}:null,MutationObserver:class{constructor(f){observers.push(f);}observe(){}},setTimeout:f=>{timers.push(f);return timers.length;},clearTimeout(){}};
 vm.createContext(context);vm.runInContext(source('js/utils/view-state.js'),context);
 const options={name:'test',inputs:[input],error,results,load:async()=>{loads++;if(fail)throw Error('private backend detail');if(release)return new Promise(r=>{release=r;});return reply;},save:async v=>{if(fail)throw Error('private backend detail');writes.push(v);},read:()=>({value:Number(input.value)}),complete:()=>input.value!=='',valid:v=>Number.isFinite(v.value)&&v.value>=0,apply:v=>input.value=String(v.value),calculate:v=>results.textContent=String(v.value*2),clearSummary:s=>summary=s};
 const api=context.calculationView(options);
 return {view,input,error,results,timers,writes,api,get summary(){return summary;},get loads(){return loads;},setOwner:x=>{owner=x;(docEvents['dock:auth-changed']||[]).forEach(f=>f());},setFail:x=>fail=x,setSaved:x=>reply=x,observe:()=>observers.forEach(f=>f()),delayed:()=>release=true,release:v=>release(v)};
}
(async()=>{
 const c=controller();await tick();assert.equal(c.loads,0,'no private request before login');c.setOwner('A');await tick();assert.equal(c.loads,1);assert.equal(c.input.value,'0');assert.equal(c.results.textContent,'0','real zero is displayed');assert.equal(c.results.classList.contains('hidden'),false);assert.equal(c.writes.length,0,'loading never autosaves');
 c.view.classList.add('hidden');c.observe();c.setSaved({value:12});c.view.classList.remove('hidden');c.observe();await tick();assert.equal(c.input.value,'12','navigation reloads server values');
 c.setFail(true);c.api.reload();await tick();assert.equal(c.results.classList.contains('hidden'),true);assert.equal(c.summary,'Nicht geladen');assert.equal(c.input.disabled,true);assert.ok(!c.error.textContent.includes('private backend'));assert.ok(c.view.querySelectorAll('button').some(n=>n.textContent==='Erneut versuchen'&&!n.hidden));
 c.setFail(false);c.view.querySelectorAll('button').find(n=>n.textContent==='Erneut versuchen').emit('click');await tick();assert.equal(c.input.disabled,false);assert.equal(c.input.value,'12');
 c.input.value='14';c.input.emit('input');await c.timers.at(-1)();await tick();assert.equal(c.writes.length,1);assert.equal(c.writes[0].value,14);
 c.setFail(true);c.input.value='15';c.input.emit('input');await c.timers.at(-1)();await tick();assert.equal(c.input.value,'15');assert.match(c.error.textContent,/Eingaben bleiben/);c.setFail(false);await c.api.flush();assert.equal(c.writes.at(-1).value,15);
 c.delayed();c.api.reload();await tick();c.setOwner(null);c.release({value:99});await tick();assert.equal(c.input.value,'','stale response cannot refill logged-out view');assert.equal(c.results.classList.contains('hidden'),true);
 const empty=controller({account:'A',saved:null});await tick();assert.equal(empty.writes.length,0);assert.equal(empty.results.classList.contains('hidden'),true);assert.equal(empty.summary,'Noch keine Werte');
 const model={};vm.runInNewContext(source('js/finances/loan-model.js')+'\nObject.assign(out,{projectLoan,validLoan});',{out:model});
 assert.equal(model.projectLoan({total:120000,equity:0,interest:0,years:10}).payment,1000);
 const value={total:450000,equity:100000,interest:4,years:25},p=model.projectLoan(value);assert.ok(p.payment>1847&&p.payment<1848);let balance=value.total-value.equity;for(let i=0;i<300;i++)balance=balance*(1+0.04/12)-p.payment;assert.ok(Math.abs(balance)<0.000001,'payment amortizes the known loan');assert.ok(!model.validLoan({...value,equity:450000}));assert.ok(!model.validLoan({...value,years:NaN}));
 console.log('PASS #49: login gating, cold load/real zero/empty/error/retry, navigation, no initial write, autosave failure/retry, stale account response; known zero/4% loan amortization.');
})().catch(e=>{console.error(e);process.exitCode=1;});
