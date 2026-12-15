const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),perf=require('node:perf_hooks').performance;
const source=fs.readFileSync('public/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],store=new Map();
function launch(){
 const elements=new Map(),canvasCtx=new Proxy({},{get(o,k){return o[k]||(()=>{})}});
 const vals={landChoice:'CLEAR',enemyChoice:'KAIJU',raidMode:'manual',battleChoice:'massive'};
 const make=(id)=>({value:vals[id]||'',style:{},classList:{add(){},remove(){},toggle(){}},children:[],append(){},getContext(t){return t==='webgl'?null:canvasCtx},getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth||100,height:this.clientHeight||100}},setPointerCapture(){},clientWidth:768,clientHeight:1024,width:0,height:0});
 const doc={getElementById:id=>{if(!elements.has(id))elements.set(id,make(id));return elements.get(id)},createElement:make,addEventListener(){}};
 const window={addEventListener(){}};
 const ctx=vm.createContext({window,document:doc,performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},confirm:()=>true,devicePixelRatio:2,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},console,Math});
 vm.runInContext(source,ctx);return {g:window.__builder,run:s=>vm.runInContext(s,ctx),elements};
}
let {g,run,elements}=launch();run('begin(false);S.raidMode="manual"');
assert.equal(g.grid.length,1296);assert.equal(g.team.length,4);
for(let m of [1,2,3,0]){g.mode(m);assert.equal(g.S.mode,m)}
g.mode(1);let c=g.cell(g.S.x,g.S.z);c.b=null;c.t=0;g.terrainWork();assert([2,3].includes(c.t));
g.mode(3);g.sample();assert(g.S.pop>200);assert(g.units.length>=2);
run("$('joy').onpointerdown({pointerId:11,clientX:89,clientY:50});$('main').onpointerdown({pointerId:12})");assert(run('joyId===11&&mainId===12&&S.holding'));run("$('joy').onpointercancel({pointerId:11});$('main').onpointercancel({pointerId:12})");assert(!g.S.holding);
for(const [w,h] of [[768,1024],[1024,768]]){let canvas=elements.get('game');canvas.clientWidth=w;canvas.clientHeight=h;g.render(.016);assert(Math.abs(canvas.width/canvas.height-w/h)<.001);}
// Drawing is a draft, and physical travel is required before each task.
assert.equal(g.grid.filter(c=>c.b?.type==='FIRE').length>=1,true);
assert.equal(g.grid.filter(c=>c.b?.type==='POLICE').length>=1,true);
run('endPaint()');let from=g.grid[2*36+2],to=g.grid[7*36+7];
assert.equal(g.paintSegment(from,to,'ROAD'),11);
assert.equal(from.t,0);assert.equal(to.t,0);
g.mode(1);run('endPaint()');
let target=g.grid[4*36+4],second=g.grid[4*36+5];
run('team[1].x=-1;team[1].z=-1;loadPlayer()');
assert.equal(g.assignRoute(1,[{idx:g.grid.indexOf(target),kind:'ROAD'},{idx:g.grid.indexOf(second),kind:'ROAD'}]),2);
assert.equal(target.t,0);let roller=g.team[1],x0=roller.x,z0=roller.z;
g.routeTick(roller,.05);assert(Math.hypot(roller.x-x0,roller.z-z0)<=.375001);assert.equal(target.t,0);
for(let i=0;i<1000&&roller.orders.length;i++)g.routeTick(roller,.05);
assert.equal(target.t,2);assert.equal(second.t,2);assert.equal(roller.orders.length,0);
run('loadPlayer()');g.mode(3);
let lot=g.grid[2*36+15];g.S.money=1000;
assert(g.paintCell(lot,'APART'));assert.equal(lot.b.type,'APART');assert.equal(g.S.money,920);
assert.equal(g.paintCell(lot,'ROAD'),false);assert.equal(lot.b.type,'APART');
assert(g.paintCell(lot,'DEL'));assert.equal(lot.b,null);
let fireLot=g.grid[16*36+14];if(!fireLot.b){fireLot.t=3;g.place(fireLot,'APART',true);}
fireLot.b.burn=true;g.S.fireTimer=10000;
for(let i=0;i<1200&&fireLot.b?.burn;i++)g.fireTick(.05);
assert(fireLot.b&&!fireLot.b.burn);
run("endPaint();$('paintToggle').onclick()");assert(run('paintMode'));
let cv=elements.get('game');
for(const [w,h] of [[768,1024],[1024,768]]){cv.clientWidth=w;cv.clientHeight=h;g.render(.016);
 assert(run("(()=>{let c=cell(S.x,S.z),p=transformPt(vp,[c.wx,0,c.wz]);return screenCell((p[0]/p[3]*.5+.5)*canvas.clientWidth,(.5-p[1]/p[3]*.5)*canvas.clientHeight)===c})()"));
}
run("endPaint();$('paintToggle').onclick();resetCamera()");g.render(.016);
let dist=run('Math.hypot(...sub(eye,look))');g.mode(2);g.render(.016);
assert(Math.abs(run('Math.hypot(...sub(eye,look))')-dist)<.001);
for(const type of ['KAIJU','EVIL','UFO','GANG','BEETLE','SCORPION','DRAGON','TANK','WALKER']){run("$('enemyChoice').value='"+type+"';$('battleChoice').value='massive'");g.startWave();assert.equal(g.enemies.length,16);assert(g.enemies.every(e=>e.type===type));assert(g.enemies.every(e=>Math.max(Math.abs(e.x),Math.abs(e.z))>=35.29));assert.equal(new Set(g.enemies.map(e=>e.variant)).size,3);assert.equal(g.enemies.filter(e=>e.boss).length,1);assert(g.enemies.every(e=>Number.isFinite(e.hp)&&Number.isFinite(e.scale)));g.render(.016);run('endWave(true)')}
run("$('enemyChoice').value='KAIJU';$('battleChoice').value='massive'");g.startWave();g.combine();assert(g.S.cut>0);for(let i=0;i<110;i++)g.update(.05);assert(g.S.combined);
let e=g.enemies[0];e.x=g.S.x+4;e.z=g.S.z;let hp=e.hp;g.subAction();assert(e.hp<hp);assert(g.saveGame());let saved=g.getSave();assert.equal(saved.grid.length,1296);
({g,run,elements}=launch());run('begin(true)');assert(g.S.combined&&g.S.phase==='BATTLE');assert.equal(g.enemies.length,saved.enemies.length);
for(let e of [...g.enemies])g.hit(e,1e6);g.update(.05);assert.equal(g.S.phase,'BUILD');assert(!g.S.combined);
// dense physical city and massive raid, bounded logic simulation (not hardware FPS).
run('for(let c of grid){if(c.x%3===0||c.z%3===0)c.t=2;else if(!c.b){c.t=3;if(c.x%2===0)place(c,"APART",true)}}');
run("$('battleChoice').value='massive';$('enemyChoice').value='EVIL';startWave()");
let t=perf.now();for(let i=0;i<300;i++)g.update(.05);let elapsed=perf.now()-t;assert(g.cars.length<=40);console.log('PASS 36x36, mode switches, current-cell paving, sample/support, simultaneous pointers, aspect math, 9 types x16, physical work routes, fire dispatch, boss, combine, burst, save/restore, split, dense-city simulation. Logic simulation ms:',Math.round(elapsed));
