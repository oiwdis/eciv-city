// Test entry appended by browser.cjs only. Never part of the game bundle.
import {begin,sites,kits,relics} from './jobs.js'
import {hurtCar} from './world.js'
const steps=(seconds,render=false)=>{
 for(let i=0;i<Math.round(seconds*50);i++){
  logic(.02);cameraUpdate(.02)
 }
 if(render)renderer.draw(g)
}
function warp(x,z,yaw=0){
 Object.assign(g.player,{x,z,y:0,yaw})
 if(g.car)Object.assign(g.car,{x,z,y:0,speed:0,side:0,yaw})
 g.yaw=yaw;g.pitch=.12;cameraUpdate(.1,true)
}
function test(){
 let results=[]
 const check=(name,ok,...rest)=>{
  results.push([name,!!ok,...rest])
  if(!ok)console.error('FAILED '+JSON.stringify(results.at(-1)))
 }
 let p=g.player
 g.menu='';g.hasSave=true;g.startedAt=g.t
 const keyFor=(code,s)=>{keys.add(code);steps(s);keys.delete(code)}
 const finishEntry=()=>{for(let i=0;i<120&&g.entry;i++)steps(.04)};const drop=()=>{if(g.car){interact(g);finishEntry()}}
 const take=()=>{interact(g);finishEntry()}
 const tick=()=>steps(.06)
 const job=id=>{begin(g,id);g.cut=0}
 const pay=id=>check('mission '+id,g.progress===id&&!g.job,g.progress,g.money,g.job?.step,g.job?.goal)
 const dest=()=>{let {x,z}=g.job.goal;warp(x,z);tick()}
 const escape=()=>{warp(400,-370);steps(13)}
 // Use an ordinary beat officer as a direct witness. A random passerby can
 // now take several seconds to finish a call, or see nothing at all.
 function observe(x,z){
  g.clearHeat()
  const cop=g.people.find(n=>n.beat)
  g.ragdolls.clear(cop)
  Object.assign(cop,{x,z,y:0,hp:100,active:true,behavior:'idle',course:null,
   yaw:Math.atan2(x-p.x,z-p.z),speed:0,down:0,hit:0,panic:0,dead:0,recoverAt:0})
  if(!g.los(cop,p)||dist(p,cop)>20)throw Error('Blocked direct witness fixture')
 }
 function combat(){
  for(const n of g.people.filter(n=>n.team)){
   warp(n.x-.62,n.z+4.5);g.pitch=.089;g.weapon=5;g.aim=g.fire=true
   cameraUpdate(.1,true);steps(.52);g.aim=g.fire=false
  }
  steps(.3)
 }
 check('spawn',p.x===-392&&p.z===152)
 keyFor('KeyW',.25)
 check('walk',p.z<151.5,p.z)
 observe(-399,157)
 take();check('locked theft',g.car?.type==='sport'&&g.stars>=1&&g.car?.alarm>0&&!g.reporting,g.stars)
 keyFor('KeyW',1.5);check('accelerate',g.car?.speed>4&&p.z<144,p.z,g.car?.speed)
 warp(-.12,389)
 const oldCars=g.cars.filter(c=>c.traffic)
 // Isolate the crossing from random traffic and the roadblock.
 g.clearHeat()
 oldCars.forEach(c=>c.active=false)
 keyFor('KeyW',20.3);check('cross-city drive',p.z< -330,Math.round(p.z),g.car?.speed)
 oldCars.forEach(c=>c.active=true)
 drop()
 warp(-4,-220);observe(2,-213);g.weapon=2;g.fire=true;steps(.12);g.fire=false
 check('shot and wanted',g.clips[2]===11&&g.stars>0&&!g.reporting,g.stars,g.clips[2])
 reload(g);steps(1.4);check('reload',g.clips[2]===12)
 escape();check('lost patrol',!g.stars,g.stars)
 warp(-192,-165);job(1);check('story order gated',!g.job)
 job(0)
 const home=g.cars[0];warp(home.x+2,home.z);take()
 check('reenter',!!g.car)
 dest();tick();escape();dest();pay(1)
 drop();job(1);warp(-191.8,-165);take();tick();dest();pay(2)
 drop();job(2);warp(50,374);tick();combat();pay(3)
 if(g.progress!==3)return results
 warp(-192,-165);job(3)
 const c=g.cars[0]
 warp(c.x+2.2,c.z);take();warp(-337,-396,-Math.PI/2);steps(.2)
 // Follow via the normal car controller, continuously matching speed.
 for(let i=0;i<1000&&g.job;i++){
  if(g.car?.speed<21)keys.add('KeyW');else keys.delete('KeyW')
  steps(.02)
 }
 keys.clear();pay(4)
 if(g.progress!==4)return results
 drop();job(4);warp(240,450);take();tick()
 check('boat boarding',g.car?.type==='boat',g.car?.type)
 keyFor('KeyW',2);check('boat motion',p.z>457,p.z)
 for(let i=0;i<4&&g.job;i++)dest()
 pay(5);warp(-486,112);drop();check('disembark',!g.car)
 job(5);warp(-150,395);tick();combat()
 if(g.job?.step===2)dest()
 escape()
 if(g.job?.step===3)dest()
 pay(6)
 if(g.progress!==6)return results
 warp(-288,-154);useSite(g);check('clothes',g.outfit===1)
 warp(-188,45);useSite(g);check('ammo',g.armor===100)
 // These two checks exercise already-dispatched responses independently
 // of which bystanders happen to be standing near the garage or beach.
 warp(c.x+2.1,c.z);take();warp(108,242);g.alert(2)
 const beforePaint=g.stars
 useSite(g)
 check('garage clears heat',beforePaint>=2&&!g.stars&&g.garage.color===c.color)
 for(const id of [6,7,8]){
  job(id)
  const money=g.money
  for(let i=0;i<9&&g.job;i++)dest()
  check('side '+id,!g.job&&g.money>money)
 }
 warp(-104,283);keyFor('KeyW',4.4);check('stunt',g.jumps.includes(0),p.z)
 drop();warp(-424,-317);steps(.2);check('ring',g.found.includes(0))
 g.alert(5);steps(.1);check('heli',g.stars===5&&g.heli.visible);g.clearHeat()
 const car=g.cars.find(c=>c.traffic);warp(1,-195);Object.assign(car,{x:3,z:-195,speed:0});take()
 check('carjack',g.car===car&&g.people.some(n=>n.driver&&n.down>0))
 g.clearHeat();drop();warp(-388,167);useSite(g);check('manual save',g.message.includes('Saved'))
 const prev=g.money;g.die('Busted');steps(4);check('station respawn',dist(p,sites[4])<1&&g.money<prev)
 g.die('Wasted');steps(4);check('clinic respawn',dist(p,sites[5])<1)
 return results
}
function feel(){
 const checks=[]
 const check=(name,ok,detail='')=>checks.push([name,!!ok,detail])
 const p=g.player,c=g.cars[0],n=g.people[1],cop=g.people.find(o=>o.beat)
 g.menu='';g.startedAt=-10;g.t=8;g.hasSave=true
 const reset=()=>{
  g.keys.clear();g.space.cancel();g.actions.cancel()
  for(const a of [p,...g.people])g.ragdolls.clear(a)
  for(const a of g.cars)a.active=false
  for(const a of g.people){a.active=false;a.retry=Infinity}
  g.clearHeat();g.car=g.entry=g.death=g.disturbance=null;g.fire=g.tap=g.aim=g.wheel=false
  Object.assign(g,{hp:100,armor:45,danger:-100,weapon:0,delay:0,actionTime:0,hitTime:0,reload:0})
  Object.assign(p,{x:0,z:41,y:0,vx:0,vz:0,dy:0,speed:0,recoverAt:0});warp(0,41)
 }
 function pedestrian(n,x,z,behavior='idle',yaw=0){
  Object.assign(n,{x,z,y:0,behavior,active:true,dead:0,hit:0,panic:0,down:0,hp:100,speed:0,yaw,course:null,driver:false,guest:true,recoverAt:0,threat:null})
 }
 function hit(speed,observed){
  reset()
  g.auto.reset(c);Object.assign(c,{active:true,x:0,z:41,yaw:0,speed:0,side:0,y:0,damage:0,hit:0,traffic:false})
  g.car=c;pedestrian(n,.18,41-c.model.userData.parts.L-.30)
  if(observed)pedestrian(cop,4,37)
  steps(.04);c.speed=speed;steps(.12)
 }
 hit(2.1,false)
 check('idle pedestrian knocked over at walking speed',g.ragdolls.has(n)&&c.damage>0&&!g.stars,[g.ragdolls.has(n),c.damage,g.stars,c.speed,c.z,n.z,n.down,g.people.filter(o=>o.active&&o.role==='cop').length])
 steps(2.9);check('survivor gets up and moves away',!g.ragdolls.has(n)&&n.hp>0&&n.down<=0)
 hit(20,true)
 check('fast strike starts articulated launch and patrol response',g.ragdolls.has(n)&&g.stars&&c.damage>0,[n.hp,g.stars])
 steps(.68)
 check('launch follows travel direction',n.z<37.9,n.z)
 check('foot officer equipped',cop.model.userData.holdState()?.id===2)
 reset();pedestrian(n,0,36,'walk',Math.PI);pedestrian(cop,0,39,'walk')
 let nearest=50
 for(let i=0;i<95;i++){steps(.02);nearest=Math.min(nearest,dist(n,cop))}
 check('opposing pedestrians yield',nearest>=.585,nearest)
 reset();pedestrian(n,0,38.2)
 g.disturbance={x:0,z:40,time:g.t}
 steps(.28)
 check('nearby crash interrupts civilian idle',n.panic>0&&n.anim!=='idle',n.anim)
 reset();pedestrian(n,.3,35)
 Object.assign(c,{active:true,x:0,z:39.7,yaw:0,speed:0,side:0,traffic:false})
 g.keys.add('KeyW');steps(.92);g.keys.clear()
 check('player cannot walk through a parked car',p.z>38.9,p.z)
 reset();pedestrian(n,0,39.3);g.keys.add('KeyW');steps(.81);g.keys.clear()
 check('player cannot walk through a standing actor',dist(p,n)>=.54,dist(p,n))
 reset();warp(-104,255.4);g.keys.add('KeyW');steps(2.08)
 check('ascending ramp without hovering',p.y>1&&p.y<1.25&&p.anim==='walk',[p.y,p.anim])
 steps(2.91);g.keys.clear()
 check('hard landing starts recovery',g.ragdolls.has(p),[p.z,p.y,p.dy])
 steps(3);check('player can move again after the fall',!g.ragdolls.has(p)&&!g.death)
 reset();const b=g.city.fabric.buildings.find(b=>b.hero==='home')
 const start=b.world(0,b.d*.5+1.5)
 warp(start.x,start.z,b.yaw+Math.PI)
 g.camera.position.set(b.x,1.7,b.z)
 cameraUpdate(.016)
 const cp=g.camera.position
 check('camera recovers from obstruction',!g.solid(cp.x,cp.z,.08,cp.y)&&dist(p,cp)<2.5,dist(p,cp))
 g.keys.add('KeyS');steps(1.68);g.keys.clear()
 check('walls stop movement before the door',!g.solid(p.x,p.z,.258,p.y+.13)&&dist(p,start)<1.55)
 p.vx=2;p.vz=4;p.dy=1.5
 g.space.enter(b.doors[0])
 check('no stale movement through a door',!p.vx&&!p.vz&&!p.dy)
 const stair=g.inside.points.find(o=>o.kind==='stairs')
 Object.assign(p,{x:stair.x,z:stair.z});g.actions.travel(1,'stairs')
 steps(.46);check('approach follows modeled steps',p.y>g.inside.a.y&&p.stairField,[p.y,p.x])
 steps(.92);check('unobstructed stair landing',g.inside.f===1&&p.y===g.inside.a.y&&!g.space.solid(p.x,p.z,.29,p.y+.1))
 g.actions.travel(0,'lift');steps(1)
 check('elevator lands at ground height',!g.inside.f&&p.y===g.inside.a.y&&!g.space.solid(p.x,p.z,.29,p.y+.1))
 g.die('Wasted');steps(.6);check('indoors death keeps its physical floor',g.inside?.b===b&&g.ragdolls.has(p))
 steps(3.1);check('respawn unloads the room and solver',!g.inside&&!g.ragdolls.has(p)&&!g.death&&p.y===0)
 reset();equip(2);steps(.1);g.tap=true;steps(.02)
 check('visible item and animation socket match flash',p.model.userData.holdState()?.muzzle.distanceTo(g.combat.flash)<.002&&g.clips[2]===11)
 g.clearHeat();reload(g);steps(.3);equip(4);steps(1.3)
 check('switch cancels reload without moving ammunition',!g.reload&&g.clips[2]===11&&g.clips[4]===6&&p.model.userData.holdState().id===4)
 equip(0);steps(.12)
 check('returning to fists removes held item',!p.model.userData.holdState())
 g.save();g.menu='pause'
 return checks
}
window.QA={g,render,warp,steps,test,feel,cameraUpdate,ui,begin,interact}

