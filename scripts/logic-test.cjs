const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('public/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const store=new Map();
function launch(){
 const elements=new Map();
 const make=()=>({style:{},classList:{add(){},remove(){},toggle(){}},children:[],append(){},getContext(t){return t==='webgl'?null:{}},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},setPointerCapture(){}});
 const doc={getElementById:id=>{if(!elements.has(id))elements.set(id,make());return elements.get(id)},createElement:make,addEventListener(){}};
 const window={addEventListener(){}};
 const ctx=vm.createContext({window,document:doc,performance:{now:()=>0},requestAnimationFrame(){},setInterval(){},setTimeout(){},clearTimeout(){},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},console,Math});
 vm.runInContext(source,ctx);
 return {game:window.__builder,run:s=>vm.runInContext(s,ctx),elements};
}
let {game:g,run, elements}=launch();
run("$('start').onclick()");
for(let m of [1,2,3,0]){g.mode(m);for(let i=0;i<25;i++)run('update(.05)');assert.equal(g.S.mode,m);assert.equal(g.S.anim,1);assert(g.S.poses.every((p,i)=>p.every((v,j)=>Math.abs(v-g.parts[i].poses[m][j])<1e-10)))}
run('S.x=0;S.z=0;S.rot=0;grid[12*24+12].t=2;S.holding=true;S.work=0;update(.05)');
assert.equal(g.grid[12*24+12].t,1);
g.mode(1);run('S.holding=true;S.work=0;update(.05)');assert.equal(g.grid[12*24+12].t,2);
g.mode(2);for(let i=0;i<20;i++)run('update(.05)');assert(g.S.y>4);
g.mode(3);run('S.x=0;S.z=0;S.selected="LASER";front().t=1;mainAction()');assert.equal(run('front().b.type'),'LASER');
g.sample();assert(g.S.pop>200);assert(g.units.length>=3);
const oldCount=g.grid.filter(c=>c.b).length;run('S.auto=3;update(.05)');assert(g.grid.filter(c=>c.b).length>oldCount);
run("S.mode=3;$('joy').onpointerdown({pointerId:1,clientX:90,clientY:50});$('main').onpointerdown({pointerId:2});");assert(run('S.holding && joyId===1 && mainId===2 && move.x>0'));run("$('main').onpointercancel({pointerId:2});$('joy').onpointercancel({pointerId:1})");assert(run('!S.holding && joyId===null && mainId===null'));
g.S.wave=2;g.startWave();assert.equal(new Set(g.enemies.map(e=>e.type)).size,4);
run("const unitTest=units.find(u=>u.type==='FIRE');unitTest.c.b.burn=true;unitTest.x=unitTest.c.wx;unitTest.z=unitTest.c.wz;update(.05)");assert(!run('unitTest.c.b.burn'));
run("const laserTest=grid.find(c=>c.b?.type==='LASER');enemies[0].x=laserTest.wx+2;enemies[0].z=laserTest.wz;laserTest.b.cd=0;update(.05)");assert(run('bullets.some(b=>!b.enemy)'));
assert(g.saveGame());let saved=JSON.parse(store.get('builder-robo-save-v1'));
({game:g,run,elements}=launch());run("$('start').onclick()");assert.equal(g.S.phase,'BATTLE');assert.equal(g.S.wave,2);assert.equal(g.S.money,saved.state.money);assert.equal(g.units.length,saved.units.length);assert.equal(g.enemies.length,saved.enemies.length);assert.equal(g.grid.filter(c=>c.b).length,saved.grid.filter(c=>c.b).length);
for(const e of [...g.enemies])g.hit(e,1e6);run('update(.05)');assert.equal(g.S.wave,3);assert.equal(g.S.phase,'BUILD');
g.startWave();run('S.mode=0;S.hp=1;hurt(10)');assert.equal(g.S.phase,'BUILD');assert.equal(g.S.wave,3);
assert(g.saveGame());console.log('PASS: transformation, terrain, road, flight, construction, sample city, auto-development, separate touch pointers, four enemy types, fire support, defense projectile, battle save/load, win and defeat');
