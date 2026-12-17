// Story-system assertions over the real expanded map, prompts, streamed floors,
// world actors and vehicles. Combat outcomes and route travel are injected here;
// the separate visible-window driver exercises live input and physical play.
import assert from 'node:assert/strict'
import * as T from '../source/three.module.min.js'
import {makeSaga,chapterData} from '../source/saga.js'
import {makeCity} from '../source/city.js'
import {makeActions} from '../source/actions.js'
import {makeSpace} from '../source/space.js'
import {makeBanks} from '../source/banks.js'
import {makeDamage} from '../source/damage.js'
import {makeAuto} from '../source/auto.js'
import {human} from '../source/models.js'
import {dist,initWorld} from '../source/world.js'
import {land} from '../source/atlas.js'
import {makeStrike} from '../source/strike.js'
import {makePier} from '../source/pier.js'
const stub=new Proxy(function(){return stub},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:stub,set:()=>true})
globalThis.document={createElement(){return {getContext(){return stub}}}}
const scene=new T.Scene(),fallback=new T.Texture()
const city=makeCity(scene,{assets:{bark:fallback,barkN:fallback,stucco:fallback}},null,true)
const p={x:0,y:0,z:0,yaw:0,hp:100,active:true,hit:0,down:0,time:0,speed:0,role:'player',model:human(20,0,'player')}
const messages=[]
const g={scene,city,t:10,frame:0,player:p,weapon:2,lastShot:-100,camera:new T.PerspectiveCamera(),night:0,grade:1,stars:0,heat:0,hero:0,
 exp:{},weather:0,sun:new T.Vector3(.5,.5,.5),sound:{fx(){}},notify(msg){messages.push(msg)},fx:{burst(){}},yaw:0,pitch:0,hp:100,
 observation:{},pier:makePier(scene),people:[],cars:[],los:()=>true,hit(n,amount){n.hp-=amount},hurt(n){g.hp-=n},
 post(){},panel(name){g.menu=name},keys:new Set(),armor:45,save(){},money:90,switchHero(i){g.hero=i;return true},ragdolls:{has(){return false},clear(){}},combat:{npc(){return true},melee(){}}}
city.boxes.push(...g.pier.boxes)
g.damage=makeDamage(g);g.auto=makeAuto(g);initWorld(g)
g.space=makeSpace(g);g.banks=makeBanks(g,null);g.strike=makeStrike(g);g.actions=makeActions(g)
for(const [id,x,z,yaw] of [['boat',-884,-157,0],['airboat',-282,1056,Math.PI]]){
 const c=g.spawn(id,x,z,yaw)
 c.terminal=id;c.reserved=true
}
const a=g.saga=makeSaga(g)
const tick=(dt=.39)=>{g.t+=dt;g.frame++;a.update(dt);g.actions.refresh()}
const pos=q=>{p.x=q.x;p.z=q.z;p.y=g.inside?.a.y||0;p.roomBound=!!g.inside;p.dy=0}
const go=q=>{pos(q);tick()}
const reset=()=>{
 g.space.cancel();g.clearHeat();g.car=null;g.hp=100;g.inside=null;g.menu=''
 g.weapon=0;g.lastAlert=null
 assert.equal(a.active,false)
}
const use=(text='')=>{
 assert.ok(g.prompt?.name.includes(text),'wanted '+text+' got '+JSON.stringify(g.prompt)+' at '+p.x+', '+p.z)
 g.actions.use();tick()
}
const actorTick=()=>{for(const n of a.turf.slots)if(n.active&&n.hp>0)a.actor(n,.016)}
function reachable(goal){
 const l=g.inside
 const queue=[[p.x,p.z]],seen=new Set()
 for(let j=0;j<queue.length&&j<20000;j++){
  const [x,z]=queue[j]
  if(Math.hypot(goal.x-x,goal.z-z)<1.27)return true
  for(const [dx,dz] of [[.35,0],[-.35,0],[0,.35],[0,-.35]]){
   const u=x+dx,v=z+dz,id=Math.round((u-p.x)/.35)*1000+Math.round((v-p.z)/.35)
   if(seen.has(id))continue
   seen.add(id);if(!g.space.solid(u,v,.27,l.a.y+.16))queue.push([u,v])
  }
 }
 return false
}
const old=chapterData({rep:[-201,201],owners:[9,-1],raided:[0,0,4,16],stores:{bad:Date.now()}})
assert.deepEqual(old.rep,[-100,100,0,0,0])
assert.deepEqual(old.owners,[0,1,2,3,4])
assert.deepEqual(old.raided,[0,4])
assert.deepEqual(old.stores,{})
assert.equal(a.dens.filter(d=>d.b).length,10)
assert.equal(a.icons().filter(q=>q.symbol==='◆').length,0)
console.log('PASS old and malformed saves, ten concealed dens')
g.guide={step:1}
a.track(0);go(a.stories[0])
assert.equal(a.icons().some(p=>p.symbol==='A'||p.symbol==='D'),false)
assert.ok(!g.waypoint&&!a.cast.size&&!a.active)
g.guide=null
assert.equal(a.icons().filter(p=>p.symbol==='A'||p.symbol==='D').length,2)
console.log('PASS guided intro hides unavailable Afterlight pins and prevents simultaneous assignments')
function begin(o,loud=false){
 reset();a.track(o.id);go(o)
 const n=a.cast.get(o.id)
 assert.ok(a.turf.live(n))
 assert.equal(!!g.solid(o.x,o.z,.3),false,o.title+' blocked')
 assert.ok(land(o.x,o.z),o.title+' wet')
 p.z+=1.54;tick()
 use(o.contact)
 assert.equal(a.panelName,'offer')
 a.accept(loud)
 assert.ok(a.cinematic)
 assert.equal(g.hero,o.hero<0?g.hero:o.hero)
 assert.ok(a.camera(g.camera))
 a.skip();tick()
}
function finish(o,loud=false){
 let count=0
 const cash=g.money
 while(a.active&&++count<30){
  const s=a.sceneState,k=s.task
  assert.ok(s.q,k.kind)
  const old=s.step
  if(k.kind==='get'||k.kind==='room'){
   if(k.kind==='room')assert.ok(reachable(s.q),'Inaccessible '+o.title)
   go(s.q);use(k.label)
  }else if(k.kind==='ride'){
   const c=s.ride
   assert.equal(c.id,k.id)
   if(!['boat','airboat'].includes(c.type)){
    assert.ok(!g.solid(c.x,c.z,1.05),o.title+' blocked ride '+c.x+', '+c.z)
    assert.ok(land(c.x,c.z))
   }else{
    assert.ok(!land(c.x,c.z),'Watercraft on land')
    assert.ok(c.terminal,'Existing occupied slip expected')
    assert.equal(g.cars.filter(other=>other.active&&dist(other,c)<1.5).length,1,'Stacked launch')
   }
   g.car=c;go(c)
  }else if(k.kind==='gate'){
   if(!['boat','airboat'].includes(g.car.type))assert.ok(land(k.x,k.z));else assert.ok(!land(k.x,k.z))
   Object.assign(g.car,{x:k.x,z:k.z});go(g.car)
   if(s.task?.kind==='get')g.car=null
  }else if(k.kind==='chase'){
   g.car.speed=11
   for(let i=0;i<64&&s.step===old;i++){
    g.car.x=s.target.x;g.car.z=s.target.z-k.dz*12
    pos(g.car);tick(.1)
   }
   g.car=null
  }else if(k.kind==='visit'||k.kind==='escape'){
   g.clearHeat();go(k)
  }else if(k.kind==='fight'||k.kind==='roomFight'){
   if(!s.guard)go(s.q)
   assert.equal(s.guard.length,k.count)
   if(k.kind==='roomFight'&&!s.retested){
    g.inside=g.space.load(s.b,1)
    tick();assert.equal(a.panelName,'fail','Lift must not clear guards as a combat win')
    a.retry();tick()
    assert.equal(g.inside.f,0)
    assert.equal(a.sceneState.guard.filter(a.turf.live).length,k.count)
    a.sceneState.retested=true
    console.log('PASS exchange guards survive an elevator escape through checkpoint restoration')
    continue
   }
   actorTick();s.guard.forEach(n=>n.hp=0);tick()
  }else if(k.kind==='building'||k.kind==='bank'){
   const q=s.q
   if(k.district==='downtown'){
    g.inside=g.space.load(q.b,2);tick()
    assert.equal(s.label,'Take the elevator to Ground')
    g.space.cancel();tick()
    assert.equal(s.q.b,q.b)
   }
   go({x:q.x+Math.sin(q.b.yaw)*q.side*1.2,z:q.z+Math.cos(q.b.yaw)*q.side*1.2})
   use('Enter')
   assert.equal(g.inside.b,q.b)
   console.log(' Interior',q.b.title,q.b.site||q.b.type,'at',q.x,q.z)
  }else if(k.kind==='bankFile'){
   assert.ok(reachable(s.q),'Inaccessible '+s.label)
   go(s.q);use(s.label)
   assert.ok(s.taken)
   if(loud)assert.ok(g.stars>=3)
   tick(4)
  }else if(k.kind==='roof'){
   go(s.q);use('Use elevator')
   g.actions.cycle(-1);g.actions.cycle(-1);g.actions.use()
   for(let i=0;i<90&&g.travel;i++)g.space.travel(.04)
   assert.ok(g.inside.roof);tick()
  }else if(k.kind==='exit'){
   go(s.q);use('Leave')
  }else assert.fail(k.kind)
  if(a.active)assert.ok(s.step>old,o.title+' / stuck '+k.kind+' at '+s.label)
 }
 assert.equal(a.panelName,'complete','expected completion, got '+a.panelName+'/'+a.report?.reason)
 assert.equal(g.money-cash,o.reward+(loud?660:0))
 assert.equal(a.report.title,o.title)
 a.resume()
}
for(const o of a.stories){
 begin(o)
 if(o.id===1||o.id===5){
  const launch=a.sceneState.ride
  const pos={x:launch.x,z:launch.z}
  g.car=launch;go(launch)
  launch.x+=32;launch.z-=21;launch.damage=1
  tick();assert.equal(a.panelName,'fail')
  a.retry();tick()
  assert.equal(g.car,launch);assert.equal(dist(launch,pos),0)
  assert.equal(g.car.damage,0);assert.equal(g.car.driver,false)
  assert.equal(g.cars.filter(c=>c.active&&dist(c,pos)<1.55).length,1)
  console.log('PASS damaged',launch.id,'checkpoint restores the original berth with one vessel')
 }
 if(o.id===2){
  const car=a.sceneState.ride
  g.car=car;go(g.car)
  assert.equal(a.sceneState.task.kind,'chase')
  for(let i=0;i<70&&a.active;i++)tick(.1)
  assert.equal(a.panelName,'fail')
  a.retry();tick()
  assert.equal(a.sceneState.task.kind,'chase')
  assert.equal(g.car,car);assert.equal(g.car.driver,false)
  const slots=g.cars.length
  a.restart();tick()
  assert.equal(g.car,car);assert.equal(g.cars.length,slots)
  console.log('PASS chase failure, menu and repeated retries with a single unoccupied chase car')
 }
 if(o.id===3){a.restart();tick();assert.equal(a.sceneState.step,0)}
 finish(o)
 if(o.id<15)assert.equal(a.done,o.id+1)
 console.log('PASS',o.id+1,o.title)
}
assert.equal(a.data.deliveries,1)
begin(a.stories[8],true);finish(a.stories[8],true);reset()
assert.equal(a.done,15)
console.log('PASS replay bank with loud approach, stars, bonus and escape')
for(const o of a.dens){
 reset();const q=o.door
 go({x:q.x+Math.sin(q.b.yaw)*q.side*1.35,z:q.z+Math.cos(q.b.yaw)*q.side*1.35})
 assert.ok(a.data.discovered.includes(o.id))
 use('Enter')
 if(o.id===0){
  a.cancel();tick(.7);assert.equal(a.active,false,'Abandoned hideout should stay quiet until re-entry')
  g.space.leave();tick(.61);g.space.enter(o.door);tick(.61)
 }
 if(o.id===1){
  g.death={label:'Wasted'};tick()
  assert.equal(a.active,false);assert.ok(a.pending)
  g.death=null;a.retry();tick()
 }
 const s=a.sceneState
 assert.equal(s.kind,'raid')
 assert.equal(g.inside.room.root.userData.club,o.name)
 assert.equal(s.guard.length,2)
 actorTick();s.guard[0].hp=0;tick()
 assert.equal(s.guard.length,4);assert.equal(s.guard[3].name,o.boss)
 assert.ok(reachable(s.stash),'No path to '+o.name)
 assert.ok(!g.space.solid(s.stash.x,s.stash.z,.28,g.inside.a.y+.2))
 for(const n of s.guard)assert.ok(!g.space.solid(n.x,n.z,.27,n.y+.2),'Blocked '+o.name)
 s.guard.forEach(n=>n.hp=0);tick();go(s.stash)
 use('Collect the crew stash')
 assert.ok(a.data.raided.includes(o.id));a.resume();reset()
 console.log('PASS',o.name,'→',o.boss,'· stash',s.stash.x.toFixed(1),s.stash.z.toFixed(1))
}
assert.equal(a.icons().filter(q=>q.symbol==='✓').length,10)
for(let i=0;i<5;i++){
 const point=a.warPoints[i],ally=(i+1)%5
 go(point);tick(.6);assert.equal(a.turf.patrol.index,i)
 a.startWar(i,ally);tick()
 assert.equal(a.sceneState.backup.length,2)
 actorTick();a.sceneState.guard.forEach(n=>n.hp=0)
 tick();use('Claim the block')
 assert.equal(a.data.owners[i],ally);a.resume();tick(.6)
 assert.equal(a.turf.patrol.index,ally)
}
console.log('PASS five territory changes with patrol replacement')
for(let i=0;i<3;i++){
 go({x:800,z:200});a.event(i);go(a.eventState.q)
 use(a.eventState.label);tick(12)
 assert.equal(a.data.events,i+1)
}
console.log('PASS three incidents')
for(const q of a.cards){
 go(q);assert.ok(!g.solid(q.x,q.z,.33));assert.ok(land(q.x,q.z));use('Read')
}
assert.equal(a.data.notes.length,9)
console.log('PASS nine hidden postcards')
reset()
const shop=city.fabric.buildings.find(b=>b.hero==='store')
g.space.enter(shop.doors[0]);const n=g.inside.room.people.find(n=>n.job==='cashier')
g.weapon=2;go(n);use('Rob the till');assert.equal(a.sceneState.kind,'store')
const oldX=n.x;n.x+=8;tick(3.5);n.x=oldX;assert.ok(a.data.stores[shop.id]>Date.now());assert.equal(a.active,false)
tick(.2);use('Rob the till');assert.equal(a.active,false)
assert.deepEqual(chapterData(JSON.parse(JSON.stringify(g.exp.afterlight))),g.exp.afterlight)
console.log('PASS shop payout, cooldown, persisted reputation, ownership and discoveries')

