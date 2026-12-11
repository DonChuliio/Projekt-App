const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),a=require('assert/strict');
(async()=>{const token=process.argv[2];if(!/^[a-f0-9]{64}$/.test(token||''))throw Error('Synthetic fixture token required');const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});try{
 const pages=[];const errors=[];
 for(const name of ['Synthetic A','Synthetic B']){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://127.0.0.1:8765/**',route=>{const file=path.resolve(new URL(route.request().url()).pathname.slice(1));if(!file.startsWith(process.cwd()+path.sep)||!fs.existsSync(file))return route.fulfill({status:404});return route.fulfill({path:file});});
  await page.goto('http://127.0.0.1:8765/buzzer.html?game='+token);
  await page.getByLabel('Dein Name').selectOption({label:name});await page.getByRole('button',{name:'Namen bestätigen'}).click();await page.getByRole('button',{name:'BUZZER',exact:true}).waitFor();pages.push(page);
 }
 await Promise.all(pages.map(page=>page.getByRole('button',{name:'BUZZER',exact:true}).click()));
 await pages[0].getByText(/ist dran\./).waitFor();await pages[1].getByText(/ist dran\./).waitFor();a.equal(await pages[0].getByText(/ist dran\./).textContent(),await pages[1].getByText(/ist dran\./).textContent());
 const counts=await Promise.all(pages.map(page=>page.getByRole('button',{name:'Richtig',exact:true}).count()));a.equal(counts[0]+counts[1],1);
 await pages[counts[0]?0:1].getByRole('button',{name:'Richtig',exact:true}).click();
 for(const page of pages){await page.waitForFunction(()=>!document.querySelector('.buzzer-pad')?.disabled);a.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 await pages[0].reload();await pages[0].getByRole('button',{name:'BUZZER',exact:true}).waitFor();a.equal(await pages[0].getByLabel('Dein Name').count(),0);a.deepEqual(errors,[]);
 console.log('PASS: two mobile browser pages, name joining, simultaneous buzz, common active player, own-only answer controls, score/new round and reload identity.');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
