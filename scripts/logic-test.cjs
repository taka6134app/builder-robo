const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),perf=require('node:perf_hooks').performance;
const source=fs.readFileSync('public/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],store=new Map();
function launch(){
 const elements=new Map(),canvasCtx=new Proxy({},{get(o,k){return o[k]||(()=>{})}});
 const vals={landChoice:'CLEAR',enemyChoice:'KAIJU',raidMode:'manual',battleChoice:'massive'};
 const make=(id)=>({value:vals[id]||'',style:{},classList:{add(){},remove(){},toggle(){}},children:[],append(){},getContext(t){return t==='webgl'?null:canvasCtx},getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth||100,height:this.clientHeight||100}},setPointerCapture(){},clientWidth:768,clientHeight:1024,width:0,height:0});
 const doc={getElementById:id=>{if(!elements.has(id))elements.set(id,make(id));return elements.get(id)},createElement:make,addEventListener(){}};
 const window={addEventListener(){}};
 const decode64=s=>{const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',out=[];for(let i=0;i<s.length;i+=4){let a=alphabet.indexOf(s[i]),b=alphabet.indexOf(s[i+1]),c=alphabet.indexOf(s[i+2]),d=alphabet.indexOf(s[i+3]);out.push(String.fromCharCode(a<<2|b>>4));if(c>=0)out.push(String.fromCharCode((b&15)<<4|c>>2));if(d>=0)out.push(String.fromCharCode((c&3)<<6|d));}return out.join('');};
 const ctx=vm.createContext({window,document:doc,atob:decode64,performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},confirm:()=>true,devicePixelRatio:2,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},console,Math});
 vm.runInContext(source,ctx);return {g:window.__builder,run:s=>vm.runInContext(s,ctx),elements};
}
let {g,run,elements}=launch();run('begin(false);S.raidMode="manual"');
assert.equal(g.grid.length,1296);assert.equal(g.team.length,4);
for(let m of [1,2,3,0]){g.mode(m);assert.equal(g.S.mode,m)}
// Four levels: stronger enemies, automatic raid size, preserved manual count.
let bosses=[],autoCounts=[];assert.equal(g.difficulties.easy.hp,1);assert(g.difficulties.normal.hp>g.difficulties.easy.hp);
for(let level of ['easy','normal','serious','oni']){
 assert(g.setDifficulty(level));let d=g.difficulty();
 for(let k of ['raid','fire','crime'])assert(g.eventDelay(k)>=d[k][0]&&g.eventDelay(k)<=d[k][1]);
 run("$('enemyChoice').value='KAIJU';$('battleChoice').value='massive'");g.startWave();assert.equal(g.enemies.length,16);bosses.push(g.enemies.find(e=>e.boss).hp);assert(!g.setDifficulty('easy'));run('S.wave=1;endWave(false)');
 g.startWave(true);autoCounts.push(g.enemies.length);run('S.wave=1;endWave(false)');
}
assert(bosses.every((hp,i)=>!i||hp>bosses[i-1]));assert.equal(autoCounts.join(','),'5,5,10,16');assert(g.setDifficulty('normal'));
let damageLot=g.grid[3*36+4];damageLot.t=3;g.place(damageLot,'APART',true);run('S.happiness=70');g.damageBuilding(damageLot,100);assert(Math.abs(g.S.happiness-68.704)<.01);g.damageBuilding(damageLot,1000);assert(damageLot.t===0&&g.S.happiness>65);
run('S.happiness=60;gangs=[];');g.happinessTick(10);assert(g.S.happiness>60);
assert(g.setDifficulty('easy'));assert(g.saveGame());assert.equal(g.getSave().s.difficulty,'easy');assert(g.setDifficulty('normal'));run('S.happiness=70');
g.mode(0);run("$('landChoice').value='PARK'");assert.equal(g.routeChoice(),'PARK');
g.mode(1);run("$('rollerChoice').value='ROAD';$('rollerChoice').onchange()");assert.equal(g.routeChoice(),'ROAD');
let c=g.cell(g.S.x,g.S.z);c.b=null;c.t=0;g.terrainWork();assert.equal(c.t,2);run("$('rollerChoice').value='GRID';$('rollerChoice').onchange()");
g.mode(3);assert(!run("routeKinds[3].includes('PARK')||routeKinds[3].includes('WATER')||routeKinds[3].includes('HOME')"));run("S.selected='TOWER';S.tab='CITY';palette()");assert.equal(g.routeChoice(),'TOWER');g.sample();assert(g.S.pop>200);assert(g.units.length>=2);
run("$('joy').onpointerdown({pointerId:11,clientX:89,clientY:50});$('main').onpointerdown({pointerId:12})");assert(run('joyId===11&&mainId===12&&S.holding'));run("$('joy').onpointercancel({pointerId:11});$('main').onpointercancel({pointerId:12})");assert(!g.S.holding);
run("$('joy').onpointerdown({pointerId:21,clientX:89,clientY:50});$('main').onpointerdown({pointerId:22});$('joy').onpointerdown({pointerId:23,clientX:65,clientY:50});");
assert(run('joyId===23&&mainId===22&&S.holding'));
run('globalRelease({pointerId:21})');assert(run('joyId===23'));
run('globalRelease({pointerId:23})');assert(run('joyId===null&&move.x===0&&mainId===22'));
run('touchEnded({touches:[]})');assert(run('mainId===null&&!S.holding'));
run("$('joy').onpointerdown({pointerId:31,clientX:80,clientY:50});resetInput()");assert(run('joyId===null&&move.x===0'));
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
g.ignite(fireLot);g.S.fireTimer=10000;
let oldHappy=g.S.happiness;run("units=units.filter(u=>u.type!=='FIRE'||u===units.find(v=>v.type==='FIRE'));let fireTruck=units.find(u=>u.type==='FIRE');fireTruck.x="+fireLot.wx+";fireTruck.z="+fireLot.wz+";");
for(let i=0;i<200;i++)g.fireTick(.05);
assert(fireLot.b.burn);assert(g.S.happiness<oldHappy);
for(let i=0;i<1200&&fireLot.b?.burn;i++)g.fireTick(.05);
assert(fireLot.b&&!fireLot.b.burn);
// Plane can perform aerial firefighting; it does not need a ground path.
fireLot.b.burn=true;g.mode(2);
assert(g.airWater(fireLot.wx,4.3,fireLot.wz));assert(!fireLot.b.burn);
fireLot.b.burn=true;assert(!g.airWater(fireLot.wx+20,4.3,fireLot.wz));assert(fireLot.b.burn);
run('team[2].x='+fireLot.wx+';team[2].z='+fireLot.wz+';team[2].cd=0;ai(team[2],.05)');
assert(fireLot.b.burn);fireLot.b.fireAge=8;
run('ai(team[2],.05)');assert(!fireLot.b.burn);g.mode(3);
let park=g.grid[10*36+10];park.t=1;g.place(park,'PARK',true);
run('S.happiness=70;citizens=[{x:'+park.wx+',z:'+park.wz+'}]');g.happinessTick(10);assert(g.S.happiness>70);
let previous=g.S.happiness;g.damageBuilding(fireLot,20);assert(g.S.happiness<previous);
run('S.happiness=100;stats()');assert.equal(g.S.score,Math.floor(g.S.pop+g.S.money/10+1000));
run('S.happiness=73;stats()');
let landmark=g.grid[10*36+12];for(let q of g.lotCells(landmark,'TOWER'))q.t=3;assert(g.place(landmark,'TOWER',true));assert(!g.citizenPassable(landmark)&&!g.passable(landmark));
run('S.happiness=70;citizens=[{x:'+(landmark.wx-2)+',z:'+landmark.wz+'}]');g.happinessTick(10);assert(g.S.happiness>71);
let rubble=g.grid[11*36+10];rubble.t=3;g.place(rubble,'SHOP',true);g.damageBuilding(rubble,1e6);assert(rubble.b===null&&rubble.t===0);
rubble.t=3;g.place(rubble,'SHOP',true);rubble.b.hp=.01;g.ignite(rubble);g.fireTick(.05);assert(rubble.b===null&&rubble.t===0);
run("S.crimeTimer=0");g.crimeTick(.05);assert(g.gangs.length===1&&g.S.phase==='BUILD'&&g.enemies.length===0);
let gangster=g.gangs[0];gangster.type='GANG';gangster.hp=25;let cop=g.units.find(u=>u.type==='POLICE');assert(cop);gangster.x=cop.x;gangster.z=cop.z;cop.cd=0;g.crimeTick(.05);assert(g.gangs.length===0);
// Every structure is drawable, including connected water and all four defence designs.
run("let kinds=Object.keys(defs);for(let i=0;i<kinds.length;i++){let c=grid[(22+Math.floor(i/8)*3)*N+5+(i%8)*3];for(let q of lotCells(c,kinds[i])){if(q.b)remove(q);q.t=3;}if(place(c,kinds[i],true))building(c)}");
g.render(.016);
g.ignite(fireLot);g.updateAlerts();assert.equal(elements.get('fireAlert').hidden,false);assert.equal(elements.get('enemyAlert').hidden,true);g.airWater(fireLot.wx,4.3,fireLot.wz);g.updateAlerts();assert.equal(elements.get('fireAlert').hidden,true);
run("endPaint();$('paintToggle').onclick()");assert(run('paintMode'));
let cv=elements.get('game');
for(const [w,h] of [[768,1024],[1024,768]]){cv.clientWidth=w;cv.clientHeight=h;g.render(.016);
 assert(run("(()=>{let c=cell(S.x,S.z),p=transformPt(vp,[c.wx,0,c.wz]);return screenCell((p[0]/p[3]*.5+.5)*canvas.clientWidth,(.5-p[1]/p[3]*.5)*canvas.clientHeight)===c})()"));
}
run("endPaint();$('freePlace').onclick();resetCamera()");g.render(.016);
let dir=g.alertVector(g.S.x+10,g.S.z);assert(dir.x>.95);let dist=run('Math.hypot(...sub(eye,look))');g.mode(2);g.render(.016);
assert(Math.abs(run('Math.hypot(...sub(eye,look))')-dist)<.001);
for(const type of ['KAIJU','EVIL','UFO','BEETLE','SCORPION','DRAGON','TANK','WALKER']){run("$('enemyChoice').value='"+type+"';$('battleChoice').value='massive'");g.startWave();assert.equal(g.enemies.length,16);assert(g.enemies.every(e=>e.type===type));assert(g.enemies.every(e=>Math.max(Math.abs(e.x),Math.abs(e.z))>=35.29));assert.equal(new Set(g.enemies.map(e=>e.variant)).size,3);assert.equal(g.enemies.filter(e=>e.boss).length,1);g.updateAlerts();
 assert.equal(elements.get('arrival').hidden,false);
 assert(elements.get('arrivalFace').style.backgroundPosition);
 assert(elements.get('arrivalArrow').style.transform.includes('rotate'));
 run('S.time+=2.7');
 g.updateAlerts();
 assert.equal(elements.get('arrival').hidden,true);
 assert.equal(elements.get('enemyAlert').hidden,false);
 assert(elements.get('enemyFace').style.backgroundPosition);
 assert(g.enemies.every(e=>Number.isFinite(e.hp)&&Number.isFinite(e.scale)));g.render(.016);run('endWave(true)')}
run("$('enemyChoice').value='KAIJU';$('battleChoice').value='massive'");g.startWave();g.combine();assert(g.S.cut>0);for(let i=0;i<110;i++)g.update(.05);assert(g.S.combined);
// Sword orders require real movement followed by a timed strike.
let e=g.enemies[0];run("S.x=-21;S.z=-21;S.y=0;enemies.forEach((e,i)=>{e.x=i===0?-11:30;e.z=i===0?-21:30;e.sp=0;})");
let hp=e.hp,px=g.S.x;g.subAction();assert.equal(e.hp,hp);
g.swordTick(.05);assert(g.S.x>px&&g.S.x-px<=.521);assert.equal(e.hp,hp);
for(let i=0;i<180&&e.hp===hp;i++)g.swordTick(.05);
assert(e.hp<hp);assert(Math.hypot(g.S.x-e.x,g.S.z-e.z)<4.5);
run("resetSword();S.subCd=0;S.fire=0;");hp=e.hp;g.mainAction();assert(e.hp<hp);
// Combined robot can move across a tall building without destroying it.
run("S.x=-21;S.z=-11;S.y=0;let roof=cell(-17,-11);if(roof.b)remove(roof);roof.t=3;place(roof,'SHOP',true)");
let maxY=0;for(let i=0;i<45;i++){g.combinedMove(1,0,.05);maxY=Math.max(maxY,g.S.y);}
assert(g.S.x>-15);assert(maxY>=4.30);assert.equal(g.cell(-17,-11).b.type,'SHOP');
for(let i=0;i<50;i++)g.combinedMove(0,0,.05,0);assert(g.S.y<.01);
g.render(.016);
// Airborne enemy can be approached and struck.
run("resetSword();S.subCd=0;S.fire=0;S.x=-21;S.z=-21;S.y=0;enemies[0].type='DRAGON';enemies[0].y=4.5;enemies[0].x=-14;enemies[0].z=-21;");hp=e.hp;g.subAction();
for(let i=0;i<180&&e.hp===hp;i++)g.swordTick(.05);
assert(e.hp<hp);assert(g.saveGame());let saved=g.getSave();assert.equal(saved.grid.length,1296);
({g,run,elements}=launch());run('begin(true)');assert(g.S.combined&&g.S.phase==='BATTLE');assert.equal(g.enemies.length,saved.enemies.length);assert.equal(g.S.happiness,saved.s.happiness);assert.equal(g.S.difficulty,saved.s.difficulty);
for(let e of [...g.enemies])g.hit(e,1e6);g.update(.05);assert.equal(g.S.phase,'BUILD');assert(!g.S.combined);
// dense physical city and massive raid, bounded logic simulation (not hardware FPS).
run('for(let c of grid){if(c.x%3===0||c.z%3===0)c.t=2;else if(!c.b){c.t=3;if(c.x%2===0)place(c,"APART",true)}}');
run("$('battleChoice').value='massive';$('enemyChoice').value='EVIL';startWave()");
let t=perf.now();for(let i=0;i<300;i++)g.update(.05);let elapsed=perf.now()-t;assert(g.cars.length<=40);run("S.phase='BUILD';enemies=[]");
let hospital=g.grid[6*36+8];hospital.b=null;hospital.t=3;assert(g.place(hospital,'HOSPITAL',true));assert(g.units.some(u=>u.type==='MEDIC'));let station=g.grid[6*36+9];station.b=null;station.t=3;assert(g.place(station,'STATION',true));
for(let i=10;i<20;i++){let c=g.grid[6*36+i];c.t=2;c.b=null;}assert(g.trainTrack());
run("S.dayClock=134;S.festivalTimer=999;S.trainClock=0");g.festivalTick(2);assert(g.isNight());
run("S.dayClock=239");g.festivalTick(2);assert(!g.isNight());
let fest=g.grid[7*36+8];run("for(let q of lotCells(grid[7*N+8],'AMUSE')){if(q.b)remove(q);q.t=3;}");assert(g.place(fest,'AMUSE',true));run("S.happiness=90;S.festivalTimer=.01");let happinessBefore=g.S.happiness;g.festivalTick(.1);assert(g.S.happiness>happinessBefore);
run("S.happiness=60;S.ambulanceTimer=29.99");g.festivalTick(.1);assert(g.S.happiness>60);let ambulance=g.units.find(u=>u.type==='MEDIC');let damaged=g.grid[9*36+9];damaged.b=null;damaged.t=3;g.place(damaged,'APART',true);damaged.b.hp=30;ambulance.x=damaged.wx;ambulance.z=damaged.wz;ambulance.cd=0;g.medicTick(.1);assert(damaged.b.hp>30);

// Manual fireworks launch immediately, draw the burst, and do not award money or happiness.
run("festivalLeft=0;fireworks.length=0;S.phase='BUILD';S.special=null;S.dayClock=40;S.happiness=70");
assert(g.launchFestival(true));
run('S.x+=2');g.render(.016);assert.equal(run('look[0]'),g.S.x);run('S.x-=2');
assert(g.isNight());g.fireworksTick(.05);assert(g.fireworks.length>0);
g.fireworksTick(1);assert(g.fireworks.some(f=>f.age>.8));g.render(.016);assert.equal(g.S.happiness,70);
for(let i=0;i<440;i++)g.fireworksTick(.05);assert.equal(g.fireworks.length,0);
// Helicopter is independent of all four construction machines; street hero can engage a villain.
run("gangs=[];S.phase='BUILD';S.special=null;S.combined=false;festivalLeft=0;let cc=grid[18*N+18];cc.b=null;cc.t=2;let cc2=grid[18*N+19];cc2.b=null;cc2.t=2;heli.x=cc.wx;heli.z=cc.wz;gangs.push({type:'VILLAIN',variant:1,scale:.66,x:cc2.wx,z:cc2.wz,y:0,hp:210,max:210,sp:1.65,rot:0,cd:0,freeze:0,stolen:0,flee:false})");
let teamBefore=JSON.stringify(g.team.map(u=>[u.x,u.z]));assert(g.selectHeli());assert.equal(g.S.special,'heli');g.render(.016);assert(g.toggleHero());assert.equal(g.S.special,'hero');g.render(.016);
// Close-range Guardian punch winds up once, connects at full extension, then recoils visually.
const foe=g.gangs[0];
g.S.x=foe.x-.8;g.S.z=foe.z;
assert(g.heroAttack(false));
function punchFrame(){g.S.time+=.05;g.heroTick(.05,0,0);}
punchFrame();punchFrame();
assert.equal(foe.hp,210);assert(g.streetAnimation(g.S,true)[1]<.15);
punchFrame();assert.equal(foe.hp,165);assert.equal(g.streetAnimation(g.S,true)[1],.26);
punchFrame();assert.equal(foe.hp,165);assert.equal(g.streetAnimation(g.S,true)[1],.26);
assert(run('streetTransform(gangs[0],false,1,1)[12]')>foe.x+.15);
g.render(.016);g.S.time+=.31;
assert.equal(g.streetAnimation(g.S,true)[0],'idle');
assert(Math.abs(run('streetTransform(gangs[0],false,1,1)[12]')-foe.x)<1e-5);
for(let j=0;j<3&&g.gangs.length;j++){run('S.fire=0;S.subCd=0');assert(g.heroAttack(true));for(let i=0;i<40;i++)g.heroTick(.05,0,0);}
assert.equal(g.gangs.length,0);assert.equal(JSON.stringify(g.team.map(u=>[u.x,u.z])),teamBefore);assert(g.toggleHero());assert.equal(g.S.special,'heli');assert(g.selectHeli());assert.equal(g.S.special,null);

// Villains are a separate roster with distinct appearances and city attacks.
assert.equal(g.villainSpecs.length,5);assert.equal(new Set(g.villainSpecs.map(v=>v.action)).size,5);
run("S.phase='BUILD';S.special=null;S.crimeTimer=999;gangs=[];let testCell=grid[18*N+18];testCell.b=null;testCell.t=2;let targetCell=grid[18*N+19];targetCell.b=null;targetCell.t=3;place(targetCell,'SHOP',true);");
let street= g.grid[18*36+18], buildingTarget=g.grid[18*36+19];let happinessOld=g.S.happiness;
g.villainCrime({variant:0},buildingTarget);assert.equal(buildingTarget.b,null);assert.equal(buildingTarget.t,0);assert(g.S.happiness<happinessOld);
buildingTarget.t=3;g.place(buildingTarget,'SHOP',true);run("S.money=2000");
let thief={variant:1,x:street.wx,z:street.wz,stolen:0};g.villainCrime(thief,buildingTarget);assert.equal(g.S.money,1350);assert.equal(thief.stolen,650);assert(thief.flee);
run("gangs=[];S.crimeTimer=999;let pc=units.find(u=>u.type==='POLICE');pc.x=grid[18*N+18].wx;pc.z=grid[18*N+18].wz;pc.hp=40;pc.disabled=0;pc.cd=0;gangs.push({type:'VILLAIN',variant:2,x:pc.x,z:pc.z,y:0,hp:340,max:340,sp:.9,rot:0,cd:20,policeCd:0,stolen:0,flee:false});");
let patrol=g.units.find(u=>u.type==='POLICE');g.crimeTick(.05);assert(patrol.disabled>0&&patrol.hp===0);assert.equal(g.gangs.length,1);g.render(.016);
assert(g.saveGame());assert(g.getSave().units.some(u=>u.type==='POLICE'&&u.disabled>0));
run("gangs=[];S.crimeTimer=999");for(let i=0;i<600;i++)g.crimeTick(.05);assert.equal(patrol.disabled,0);assert.equal(patrol.hp,100);
run("gangs=[];for(let i=0;i<5;i++)gangs.push({type:'VILLAIN',variant:i,x:S.x+i*.7,z:S.z+1,y:0,hp:250,max:250,sp:1,rot:0,cd:0});");g.render(.016);

run("{S.phase='BUILD';S.special=null;S.combined=false;gangs=[];enemies=[];S.crimeTimer=999;let cc=grid[18*N+18];cc.b=null;cc.t=2;let cc2=grid[18*N+19];cc2.b=null;cc2.t=2;bike.x=cc.wx;bike.z=cc.wz;gangs.push({type:'VILLAIN',variant:1,x:cc2.wx,z:cc2.wz,y:0,hp:230,max:230,sp:1.55,rot:0,cd:0,stolen:0,flee:false})}");
assert.equal(g.startWave(true),false);assert.equal(g.startWave(false),false);assert.equal(g.S.phase,'BUILD');assert.equal(g.enemies.length,0);
assert(g.selectBike());assert.equal(g.S.special,'bike');g.render(.016);assert(g.toggleHero());assert.equal(g.S.special,'hero');assert.equal(g.S.heroOrigin,'bike');g.render(.016);
for(let j=0;j<3&&g.gangs.length;j++){run('S.fire=0;S.subCd=0');assert(g.heroAttack(true));for(let i=0;i<40;i++)g.heroTick(.05,0,0);}
assert.equal(g.gangs.length,0);assert(g.toggleHero());assert.equal(g.S.special,'bike');assert(g.saveGame());assert.equal(g.getSave().s.special,'bike');assert(g.getSave().bike);assert(g.selectBike());assert.equal(g.S.special,null);
run("S.mode=3;tab('FUN');S.money=99999");for(let [i,k] of ['SCHOOL','LIBRARY','CAFE','CINEMA','MALL','ZOO','POOL','GYM','BAKERY','TEMPLE','HOSPITAL','STATION'].entries()){let c=g.grid[(17+Math.floor(i/6)*3)*36+3+(i%6)*3];run("for(let q of lotCells(grid["+g.grid.indexOf(c)+"],'"+k+"')){if(q.b)remove(q);q.t=3;}");assert(g.place(c,k,true));assert(run("routeKinds[3].includes('"+k+"')"));}
run("S.x=0;S.z=0");g.render(.016);for(let i=0;i<8;i++)g.citizenModel({x:i*.2,z:0,style:i,color:0xaabbee,walking:true,rot:0,skin:0xc7a585});
run("S.phase='BUILD';S.special=null;gangs=[];enemies=[];S.crimeTimer=999");g.startWave();assert.equal(g.S.phase,'BATTLE');run('S.crimeTimer=0');g.crimeTick(.1);assert.equal(g.gangs.length,0);
run("S.phase='BUILD'");for(let i=0;i<8;i++)assert(g.citizenSpeed({style:i})<1);run("S.phase='BATTLE'");assert.equal(g.citizenSpeed({style:0}),1.55);run("S.phase='BUILD'");

run("S.phase='BUILD';S.special=null;gangs=[];S.money=5000;S.x=0;S.z=0;S.fireTimer=9999");
let big=g.grid[1*36+1],foot=g.lotCells(big,'STADIUM');run("for(let q of lotCells(grid[N+1],'STADIUM')){if(q.b)remove(q);q.t=3;}");foot[3].t=2;let cash=g.S.money;assert(!g.place(big,'STADIUM'));assert.equal(g.S.money,cash);assert(foot.every(c=>!c.b));
foot[3].t=3;assert(g.place(big,'STADIUM'));assert.equal(g.S.money,cash-g.defs.STADIUM[1]);assert(foot.every(c=>c.b===big.b));assert.equal(foot.filter(g.facilityRoot).length,1);
let maxHp=big.b.hp;g.ignite(foot[3]);assert(foot.every(c=>c.b.burn));g.fireTick(.1);assert(Math.abs(big.b.hp-(maxHp-g.difficulty().burn*.1))<.001);
assert(g.saveGame());let preserved=g.getSave();g.restore(preserved);foot=g.lotCells(big,'STADIUM');assert(foot.every(c=>c.b===big.b));assert(g.facilityRoot(big));g.damageBuilding(foot[2],1e6);assert(foot.every(c=>!c.b&&c.t===0));
let edge=g.grid[35*36+35];edge.t=3;assert(!g.place(edge,'STADIUM'));

run("S.phase='BUILD';S.special=null;gangs=[];enemies=[]");
for(let k of ['mechChest','mechShin','mechHelm','heroTorso','heroLimb','heroHead','dragonNeck','dragonTail','saberBlade','slashRibbon','dragonWing']){
 assert(run("geo['"+k+"'].n>0&&softMeshes['"+k+"'].v.every(v=>v.every(Number.isFinite))&&softMeshes['"+k+"'].f.every(f=>f.every(i=>i>=0&&i<softMeshes['"+k+"'].v.length))"));
}
run("S.combined=true;S.phase='BATTLE';S.x=0;S.z=0;S.y=0;S.rot=0;swordSwing=.28;combinedModel();specialFX('slash',0,2,0,0xffd66c,1.4,{rot:0});blast(0,2,0,4,2,3,C.glow,1.6);");
g.render(.016);
run("S.combined=false;S.phase='BUILD';S.special='hero';S.heroOrigin='bike';heroPoseAt=S.time;heroPosePower=true;humanModel(S,true);S.heroOrigin='heli';humanModel(S,true);for(let i=0;i<5;i++)humanModel({x:i,z:0,y:0,rot:0,variant:i,attackAt:S.time},false);");
g.render(.016);
run("S.special=null;S.phase='BATTLE';enemies=[{type:'EVIL',x:2,y:0,z:2,rot:0,hp:100,max:100,scale:1,variant:0,attackAt:S.time},{type:'DRAGON',x:4,y:4,z:2,rot:0,hp:100,max:100,scale:1,variant:1,attackAt:S.time}]");g.render(.016);

const assetText=fs.readFileSync('public/assets/street-heroes.gltf','utf8');
const asset=run('decodeStreetAsset('+assetText+')');
assert.equal(asset.meshes.length,7);assert.equal(asset.joints.length,16);assert.equal(Object.keys(asset.clips).length,5);
for(let m of asset.meshes){
 let n=m.position.length/3;assert(n>4000&&n<10000);assert.equal(m.normal.length,n*3);assert.equal(m.weight.length,n*4);assert.equal(m.color.length,n*4);
 assert(m.indices.every(i=>i<n));assert(m.position.every(Number.isFinite));assert(m.normal.every(Number.isFinite));assert(m.joint.every(i=>i<16));
 for(let i=0;i<m.weight.length;i+=4)assert(Math.abs(m.weight[i]+m.weight[i+1]+m.weight[i+2]+m.weight[i+3]-1)<.0001);
}
const rest=g.streetBoneMatrices(asset,'punch',0,false);
for(let i=0;i<rest.length;i++)assert(Math.abs(rest[i]-([0,5,10,15].includes(i%16)?1:0))<.0001);
const punch=g.streetBoneMatrices(asset,'punch',.26,false),kick=g.streetBoneMatrices(asset,'kick',.33,false);
assert(punch.some((x,i)=>Math.abs(x-rest[i])>.1));assert(kick.some((x,i)=>Math.abs(x-punch[i])>.1));assert(kick.every(Number.isFinite));
run("window.gearDraws=0;window.mockDraws=0;gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,ELEMENT_ARRAY_BUFFER:6,STATIC_DRAW:7,FLOAT:8,UNSIGNED_BYTE:9,UNSIGNED_SHORT:10,TRIANGLES:11,createProgram:()=>({}),createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,attachShader(){},linkProgram(){},getProgramParameter:()=>true,getAttribLocation:(p,k)=>['aPosition','aNormal','aColor','aJoints','aWeights'].indexOf(k),getUniformLocation:(p,k)=>k,createBuffer:()=>({}),bindBuffer(){},bufferData(){},useProgram(){},uniformMatrix4fv(){},uniform3fv(){},uniform1f(){},vertexAttribPointer(){},enableVertexAttribArray(){},disableVertexAttribArray(){},drawArrays(){window.gearDraws++;},drawElements(){window.mockDraws++;}}");
assert(run('setupStreetArt(decodeStreetAsset('+assetText+'))'));
run("S.special='hero';S.heroOrigin='heli';humanModel(S,true);S.heroOrigin='bike';humanModel(S,true);for(let i=0;i<5;i++)humanModel({x:i,y:0,z:0,variant:i,rot:0},false)");
assert(run("window.gearDraws>20"));assert.equal(run('window.mockDraws'),7);run("gl=null;streetArt.state='fallback';S.special=null");
console.log('PASS glTF seven meshes, skin weights, bind pose, motion clips and mocked WebGL draw paths, dedicated combat meshes and attack poses, 2x2 facilities and shared HP/save/destruction, slower pedestrians, bike hero, 10 landmarks, civilian models, mutually exclusive raids, five villain models, police defeat/recovery, building destruction, major theft, fireworks, street hero, day/night, train, festival, hospital, denser pedestrians, ambulance repair, stronger sword, four difficulty profiles, difficulty migration and persistence, reduced happiness loss, peaceful recovery, 36x36, mode switches, current-cell paving, sample/support, simultaneous pointers, aspect math, 8 raid families x16, independent crime, unified selection, 5 landmarks, rubble, physical work routes, delayed fire dispatch, city happiness and score, alerts, stuck pointer recovery, aerial firefighting, distinct structures, close-range sword, roof clearance, air-target sword, boss, combine, burst, save/restore, split, dense-city simulation. Logic simulation ms:',Math.round(elapsed));
