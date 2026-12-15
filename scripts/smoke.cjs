const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
 const ctx=await browser.newContext({viewport:{width:768,height:1024},deviceScaleFactor:2,hasTouch:true,isMobile:true});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:8123');await page.waitForFunction(()=>window.__builder);
 await page.locator('#start').click();
 assert(await page.evaluate(()=>!!document.getElementById('game').getContext('webgl')),'WebGL context');
 const state=()=>page.evaluate(()=>({mode:__builder.S.mode,wave:__builder.S.wave,phase:__builder.S.phase,money:__builder.S.money,pop:__builder.S.pop}));
 for(const [width,height] of [[768,1024],[1024,768],[390,844],[844,390],[568,320],[768,1024]]){
 await page.setViewportSize({width,height});await page.waitForTimeout(250);
 const dims=await page.evaluate(()=>{const c=document.querySelector('#game'),r=c.getBoundingClientRect();return {ratio:c.width/c.height,css:r.width/r.height,ok:[...document.querySelectorAll('#dock button,#joy,#main,#sub')].every(e=>{let r=e.getBoundingClientRect();return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})}});
 assert(Math.abs(dims.ratio-dims.css)<.004,JSON.stringify(dims));assert(dims.ok,JSON.stringify({width,height,dims}));
 }
 for(const mode of [1,2,3,0]){await page.locator('[data-mode="'+mode+'"]').click();await page.waitForFunction(m=>__builder.S.mode===m&&__builder.S.anim===1,mode,{timeout:20000});}
 await page.evaluate(()=>{const {S,grid}=__builder;S.x=0;S.z=0;S.rot=0;grid[12*24+12].t=2;S.holding=true;S.work=0;});
 await page.waitForFunction(()=>__builder.grid[12*24+12].t===1);
 await page.evaluate(()=>{__builder.S.holding=false;__builder.mode(1);__builder.S.holding=true;__builder.S.work=0;});
 await page.waitForFunction(()=>__builder.grid[12*24+12].t===2);
 await page.evaluate(()=>{__builder.S.holding=false;__builder.mode(2)});
 await page.waitForFunction(()=>__builder.S.y>3);
 await page.evaluate(()=>{__builder.mode(3);__builder.sample()});
 assert((await state()).pop>200);
 assert(await page.evaluate(()=>__builder.units.length>=3));
 // Two simultaneous touch pointers and cancellation.
 await page.evaluate(()=>{const j=document.getElementById('joy'),m=document.getElementById('main'),r=j.getBoundingClientRect();j.setPointerCapture=()=>{};m.setPointerCapture=()=>{};j.dispatchEvent(new PointerEvent('pointerdown',{pointerId:10,clientX:r.right-4,clientY:r.top+r.height/2}));m.dispatchEvent(new PointerEvent('pointerdown',{pointerId:11}));});
 assert(await page.evaluate(()=>__builder.S.holding));
 await page.evaluate(()=>{document.getElementById('main').dispatchEvent(new PointerEvent('pointercancel',{pointerId:11}));document.getElementById('joy').dispatchEvent(new PointerEvent('pointercancel',{pointerId:10}));});
 assert(!(await page.evaluate(()=>__builder.S.holding)));
 await page.evaluate(()=>{__builder.S.wave=2;__builder.startWave()});
 assert.equal(await page.evaluate(()=>new Set(__builder.enemies.map(e=>e.type)).size),4);
 await page.evaluate(()=>__builder.saveGame());
 const before=await state();await page.reload();await page.locator('#start').click();const after=await state();
 assert.equal(after.wave,before.wave);assert.equal(after.phase,'BATTLE');assert.equal(after.money,before.money);
 await page.evaluate(()=>{for(const e of [...__builder.enemies])__builder.hit(e,1e6)});
 await page.waitForFunction(()=>__builder.S.phase==='BUILD'&&__builder.S.wave===3);
 await page.evaluate(()=>{__builder.startWave();__builder.S.hp=1;hurt(10)});
 assert.equal((await state()).phase,'BUILD');assert.equal((await state()).wave,3);
 await page.evaluate(()=>__builder.saveGame());
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await ctx.setOffline(true);await page.reload();await page.locator('#start').click();assert.equal((await state()).wave,3);
 assert.deepEqual(errors,[]);console.log('PASS: WebGL, 6 viewport sizes, 4 forms, terrain/road, flight, sample city, units, simulated concurrent pointer input, 4 enemy types, save/reload, victory/defeat, offline');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
