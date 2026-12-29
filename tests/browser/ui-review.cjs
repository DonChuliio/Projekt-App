// Actual app, synthetic API only. No account, secret or production write is used.
const {chromium,webkit}=require('../../.ci-tools/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const owner='11111111-1111-4111-8111-111111111111',uuid=n=>`22222222-2222-4222-8222-${String(n).padStart(12,'0')}`;
fs.mkdirSync('test-results',{recursive:true});
function fixture(){const folders=['Wohnen','Altersvorsorge','Kommunikation & Abos','Arbeit & Steuern','Versicherungen','Anschaffungen & Garantien','Sonstiges'].map((name,i)=>({id:uuid(i+1),name,parent_id:null,default_key:['housing','pension','communication','work','insurance','purchase','other'][i]}));folders.push({id:uuid(8),name:'Briefe',parent_id:uuid(7),default_key:null});return {
 document_folders:folders,document_collections:[{id:uuid(20),name:'Testablage',folder_id:uuid(2),template:'retirement',fields:{},custom_fields:[]}],documents:[{id:uuid(30),name:'Synthetische PDF',document_date:'2026-12-29',state:'ready',size_bytes:175,mime_type:'application/pdf',storage_path:owner+'/'+uuid(30)+'.pdf',collection_id:uuid(20),folder_id:null,trashed_at:null},{id:uuid(31),name:'Test Papierkorb',document_date:'2026-12-01',state:'ready',size_bytes:175,folder_id:uuid(7),collection_id:null,trashed_at:'2026-12-28T12:00:00Z'}],
 planner_texts:[{id:1,page_key:'wishes-me',section:'wishes',title:'Ich',content:'Synthetischer Wunsch'},{id:2,page_key:'recommendations-movies',section:'recommendations',title:'Filme',content:'Synthetischer Filmtipp'}],notes:[{id:uuid(40),content:'Bestehende Testnotiz'},{id:uuid(41),content:''}],savings_calculations:[],house_calculations:[],recurring_transactions:[],monthly_expense_adjustments:[],pocket_money_expenses:[],todos:[],reminders:[],birthdays:[],calendar_tasks:[],calendar_settings:[],fishing_rods:[{id:uuid(51),name:'Testrute',model:'Modell',length_cm:240,casting_min:10,casting_max:40}],fishing_reels:[{id:uuid(52),name:'Testrolle',line_name:'Testschnur',line_type:'braided',diameter_mm:.15,line_m:150}],fishing_combinations:[{id:uuid(53),name:'Testkombi',rod_id:uuid(51),reel_id:uuid(52)}],fishing_notes:[],fishing_species:[],fitness_schedules:[{effective_from:'2026-12-01',days:[1,3,5]}],fitness_days:[],work_accounts:[],work_entries:[],recipes:[],personal_foods:[],packlists:[],water_tests:[]};}
const report=[];
(async()=>{for(const [engine,size] of [[chromium,{width:1280,height:900}],[webkit,{width:390,height:844}],[webkit,{width:320,height:740}]]){
 const browser=await engine.launch();const context=await browser.newContext({viewport:size,locale:'de-DE',timezoneId:'Europe/Berlin',serviceWorkers:'block'}),page=await context.newPage(),data=fixture(),requests=[],errors=[];let failTable=null;
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date('2026-12-29T13:00:00+01:00')});
 await page.addInitScript(({owner})=>localStorage.setItem('dock-auth-session',JSON.stringify({access_token:'synthetic-test-token',expires_at:4102444800,user:{id:owner}})),{owner});
 await page.route('https://osmmjfuzuxhwtfcttdxp.supabase.co/**',async route=>{
  const req=route.request(),url=new URL(req.url()),table=url.pathname.split('/').pop(),method=req.method();let body;try{body=req.postDataJSON();}catch{}requests.push({table,method,body});let result=[];
  if(table===failTable)return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({message:'Synthetic internal detail must not reach UI'})});
  if(url.pathname.includes('/rpc/')){
   if(table==='sync_week_routine_todos')result=0;
   else if(table==='list_routine_templates')result={columns:[],tasks:[]};
   else if(/(imposter|celebrity|buzzer)_manage/.test(table)){
    const games=[{id:uuid(60),name:'Aktives Testspiel',state:'active'},{id:uuid(61),name:'Beendetes Testspiel',state:'ended'}];
    if(body.p_action==='list')result=table==='celebrity_manage'?{games,stats:[]}:games;
    else if(table==='buzzer_manage')result={...games.find(g=>g.id===body.p_game),players:[],round:1};
    else result={game:games.find(g=>g.id===body.p_game),players:[],history:[],stats:[],round:{number:1,phase:'entering'}};
   }else if(table==='imposter_weights')result={blocked:false};else result=null;
  }else if(data[table]){
   let rows=data[table].filter(r=>[...url.searchParams].every(([k,v])=>v.startsWith('eq.')?String(r[k])===v.slice(3):v==='is.null'?r[k]==null:true));
   if(method==='POST'){result=[{id:body.id||uuid(100+data[table].length),...body}];data[table].push(...result);}
   else if(method==='PATCH'){rows.forEach(r=>Object.assign(r,body));result=rows;}
   else if(method==='DELETE'){data[table]=data[table].filter(r=>!rows.includes(r));result=rows;}
   else result=rows;
  }
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
 });
 await page.goto('http://127.0.0.1:4173/');await page.locator('#app').waitFor({state:'visible'});
 const goto=async name=>{await page.evaluate(async n=>(await import('/js/router.js')).showView(n),name);await page.waitForTimeout(120);};
 const active=()=>page.locator('#app [data-view]:not(.hidden)');
 const layout=async name=>{await page.waitForTimeout(150);const bad=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);assert.equal(bad,false,`${engine.name()} ${size.width} ${name}: horizontal overflow`);const count=await active().count();assert.equal(count,1,'one active view');};
 await layout('dashboard');assert.equal(await page.locator('[data-view="dashboard"] .tiles > button').count(),7);
 for(const name of ['notes','planner','packlists','finances','documents','hobby','games']){
  await goto('dashboard');await page.locator(`[data-view="dashboard"] [data-tile="${name}"]`).click();await layout(name);assert.equal(await active().getAttribute('data-view'),name);await active().locator('.home-button').click();assert.equal(await active().getAttribute('data-view'),'dashboard');
 }
 const views=['wishes','recommendations','general-note','red-folder','recipe-foods','todo','calendar-edit','reminders','birthdays','birthday-edit','worktime','saving','house-calculator','expenses-overview','pocket-money','recurring-transactions','aquarium','watertest','mtg','fishing','fitness','imposter','celebrity','buzzer','settings'];
 for(const name of views){await goto(name);await layout(name);if(size.width!==320)await page.screenshot({path:`test-results/${engine.name()}-${size.width}-${name}.png`,fullPage:true});}
 // Storage UI rules and accessible chooser: no real upload/download.
 await goto('documents');await page.getByRole('button',{name:'Sonstiges',exact:true}).click();await page.getByRole('button',{name:'Unterordner erstellen',exact:true}).waitFor();await layout('subfolder editor entry');await active().locator('.back-button').click();await page.getByRole('button',{name:'Wohnen',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Unterordner erstellen',exact:true}).count(),0);await page.getByRole('button',{name:'Neue Ablage',exact:true}).click();await layout('collection form');await active().locator('.back-button').click();await active().locator('.back-button').click();await page.getByRole('button',{name:'Neues Dokument',exact:true}).click();assert.equal(await active().getByRole('button',{name:'Fotografieren',exact:true}).count(),1);assert.equal(await active().getByRole('textbox',{name:'Fotografieren'}).count(),0);await layout('file chooser');await active().locator('.back-button').click();
 // Notes: an empty local draft must never POST or delete old blank records.
 await goto('general-note');await page.getByRole('button',{name:'Neue Notiz',exact:true}).click();await goto('notes');await page.waitForTimeout(700);assert.equal(requests.filter(r=>r.table==='notes'&&r.method==='POST').length,0);assert.equal(data.notes.length,2);
 // Shared game list archive preserves ended games.
 for(const name of ['imposter','celebrity','buzzer']){await goto(name);await page.getByRole('button',{name:'Aktives Testspiel · Aktiv',exact:true}).waitFor();const archive=active().locator('.game-archive');assert.equal(await archive.getAttribute('open'),null);await archive.locator('summary').click();await archive.getByRole('button',{name:'Beendetes Testspiel · Beendet',exact:true}).click();await layout(name+' ended');}
 // Financial failure has retry, never a fake result or a write.
 failTable='savings_calculations';await goto('saving');await page.getByRole('button',{name:'Erneut versuchen',exact:true}).waitFor();assert.equal((await active().textContent()).includes('Synthetic internal'),false);failTable=null;await page.getByRole('button',{name:'Erneut versuchen',exact:true}).click();await page.waitForTimeout(150);assert.equal(requests.filter(r=>['savings_calculations','house_calculations'].includes(r.table)&&r.method!=='GET').length,0);
 await goto('dashboard');await page.locator('#dashboard-morning-open').click();await layout('morning');const exit=page.locator('#morning-dashboard');await exit.waitFor({state:'visible'});const bounds=await exit.boundingBox();assert.ok(bounds.y+bounds.height<=size.height+1,'morning exit in viewport');await exit.click();
 await goto('settings');assert.equal(await page.locator('#push-test').isDisabled().catch(()=>page.getByRole('button',{name:/Test/}).isDisabled()),true);await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.activeElement?.tagName!=='BODY'));
 assert.deepEqual(errors,[],'no unhandled application errors');report.push({browser:engine.name(),viewport:size,passed:true,requests:requests.length});console.log('PASS',JSON.stringify(report.at(-1)));await browser.close();
 }fs.writeFileSync('test-results/ui-review.json',JSON.stringify(report,null,2));})().catch(error=>{fs.writeFileSync('test-results/failure.txt',error.stack);console.error(error);process.exit(1);});
