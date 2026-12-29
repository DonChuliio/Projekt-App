const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/push/device-state.js','utf8').replace('export ',''),ctx);
(async()=>{const registration={pushManager:{getSubscription:async()=>({endpoint:'synthetic'})}},env={navigator:{serviceWorker:{},userAgent:'test'},PushManager:{},Notification:{permission:'default'}};
 assert.equal((await ctx.devicePushState(registration,env)).canTest,false);assert.equal((await ctx.devicePushState(registration,env)).canEnable,true);
 env.Notification.permission='denied';assert.equal((await ctx.devicePushState(registration,env)).canEnable,false);
 env.Notification.permission='granted';assert.equal((await ctx.devicePushState(registration,env)).canTest,true);
 registration.pushManager.getSubscription=async()=>null;assert.equal((await ctx.devicePushState(registration,env)).canTest,false);
 env.navigator.userAgent='iPhone';assert.match((await ctx.devicePushState(registration,env)).text,/Home-Bildschirm/);env.navigator.standalone=true;registration.pushManager.getSubscription=async()=>({});assert.equal((await ctx.devicePushState(registration,env)).canTest,true);
 registration.pushManager.getSubscription=async()=>{throw Error('secret');};const error=await ctx.devicePushState(registration,env);assert.equal(error.canTest,false);assert.ok(!error.text.includes('secret'));delete env.PushManager;assert.equal((await ctx.devicePushState(null,env)).canEnable,false);
 console.log('PASS: browser-specific push unsupported/default/denied/granted, subscription missing/failure, iPhone installation; no permission requested.');})().catch(e=>{console.error(e);process.exitCode=1;});
