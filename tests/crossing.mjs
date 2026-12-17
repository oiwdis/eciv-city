// Production city, streaming, collision, input and movement. The scene is
// built without WebGL. Stub audio, the animation rig and shard rendering.
import assert from 'node:assert/strict'
import * as T from '../source/three.module.min.js'
import {makeCity} from '../source/city.js'
import {makeSpace} from '../source/space.js'
import {jump} from '../source/play.js'
import {paneFloor,usableOpening,clearance} from '../source/openings.js'
import {trimBoom} from '../source/boom.js'
import {makeStrike} from '../source/strike.js'
import {installReports} from '../source/reports.js'
const stub=new Proxy(function(){return stub},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:stub,set:()=>true})
globalThis.document={createElement(){return {getContext(){return stub}}}}
const scene=new T.Scene(),fallback=new T.Texture()
const city=makeCity(scene,{assets:{bark:fallback,barkN:fallback,stucco:fallback}})
function actor(x,z,role='civilian'){
 const model=new T.Group()
 model.userData.pose=()=>{}
 return {x,z,y:0,yaw:0,dy:0,model,role,panic:0,hp:90,speed:0,time:0,active:true}
}
const p=actor(0,0),hurt=[],report=[],hits=[],down=[],damage=new Set()
const g={
 scene,city,t:2,frame:0,player:p,grade:1,weapon:0,night:0,weather:0,people:[],cars:[],
 keys:new Set(),sound:{fx(){}},notify(){},stars:2,los:()=>true,
 solid:(x,z,r=0,h=.12)=>city.boxes.find(b=>!b.dead&&h<b.h&&Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r),
 ragdolls:{has:()=>false,clear(){},start(n,opt){down.push({n,opt})}},
 damage:{clear(){},hit({pane},force){assert(force);hits.push(pane);damage.add(pane.id);pane.shatter()},
  restore(pane){if(damage.has(pane.id))pane.shatter()}},
 crime(weight){report.push(weight)},hurt(n){hurt.push(n)}
}
const space=g.space=makeSpace(g),dt=1/60
const run=seconds=>{
 for(let i=0;i<Math.ceil(seconds*60);i++){
  g.t+=dt;g.frame++
  if(g.travel)space.travel(dt)
  space.update(dt)
 }
}
const b=city.fabric.buildings.find(b=>b.hero==='beach')
const aim=yaw=>{p.yaw=g.yaw=yaw;p.dy=0}
const stand=(pane,d=1.31)=>{
 const o=pane.normal,c=pane.center
 Object.assign(p,{x:c.x+o.x*d,z:c.z+o.z*d,y:g.inside?.a.y||0})
 aim(Math.atan2(d*o.x,d*o.z))
}
const shifted=()=>{g.keys.add('ShiftLeft');jump(g);g.keys.clear()}
Object.assign(p,b.world(4.2,b.d*.5+1.31));aim(b.yaw);run(.18)
assert.equal(space.loaded.b,b)
assert.match(space.windowPrompt,/Shift.*Space/)
jump(g)
assert(!g.travel&&p.dy>0&&!hits.length,'an ordinary jump keeps unbroken glass intact')
p.dy=0
shifted()
assert(g.travel?.pane&&hits.length===1&&hurt[0]===4&&report.length===1)
const first=g.travel.pane
assert.equal(paneFloor(first),0)
assert(!space.boom(first.center.x,first.center.z,.14,first.center.y))
run(.21)
assert(p.model.rotation.x<-.8&&p.y>.3&&!g.inside)
run(.65)
assert(g.inside?.b===b&&!g.travel&&p.model.rotation.x===0)
assert(!space.solid(p.x,p.z,.33,p.y+.35))
aim(b.yaw+Math.PI);run(.6)
assert.match(space.windowPrompt,/^Space.*through/)
jump(g);run(.87)
assert(!g.travel&&!g.inside&&p.y===0&&hurt.length===1&&hits.length===1)
run(.7);stand(first,.77)
g.keys.add('ShiftLeft');g.keys.add('KeyW');run(.08);g.keys.clear()
assert.equal(g.travel?.pane.id,first.id)
run(.8)
assert(g.inside?.b===b)
console.log('PASS  Shift + Space with alignment, ordinary jump, vault out and sprint back in')
const patron=g.inside.room.people[0],start=b.local({x:first.center.x-first.normal.x*.9,z:first.center.z-first.normal.z*.9})
Object.assign(patron,{localX:start.x,localZ:start.z,panic:10})
const slot=actor(100,100)
slot.pool=true;slot.model.visible=false;g.people.push(slot)
run(.17)
assert.equal(patron.flight?.pane.id,first.id)
run(.7)
assert(!patron.active&&slot.model.visible&&slot.panic>0)
g.people.length=0
const cop=actor(first.center.x+1.06*first.normal.x,first.center.z+1.06*first.normal.z,'cop')
g.people.push(cop)
const follow=()=>{for(let i=0;i<48;i++){g.t+=dt;space.navigate(cop,dt,true)}}
follow()
assert.equal(cop.indoorId,b.id)
assert(!cop.crossing&&cop.roomBound)
const room=g.inside
g.inside=null;g.t+=2
cop.x-=first.normal.x*.96;cop.z-=first.normal.z*.96
follow();follow()
assert(!cop.indoorId&&!cop.crossing&&!cop.roomBound)
g.people.length=0;g.inside=room
console.log('PASS  Ground-floor evacuation to a street slot and officer pursuit through a broken pane both ways')
g.travel={time:0,mode:'stairs',to:1}
run(1.33)
assert.equal(g.inside.f,1)
const upper=g.inside.room.windows.find(w=>Math.abs(w.pane.center.z-76.48)<.1&&w.pane.normal.x<-.9)
assert(upper&&paneFloor(upper.pane)===1)
stand(upper.pane,-1.5);shifted();run(.76)
assert(g.travel?.fall&&!g.inside&&p.y>4)
run(.85)
assert(g.travel?.landed&&p.y===0&&p.model.rotation.x<-.1)
run(.7)
assert(!g.travel&&p.y===0&&p.model.rotation.x===0&&hurt.at(-1)>4&&!down.length)
console.log('PASS  Stairs, dive from the second floor, gravity, fall damage and landing roll')
space.cancel()
const tall=city.fabric.buildings.find(b=>b.levels>4&&b.kind==='office')
g.inside=space.load(tall,4)
for(const {pane} of g.inside.room.windows){
 assert.equal(paneFloor(pane),4)
 stand(pane,-1.34);shifted()
 if(g.travel)break
}
assert(g.travel?.fall)
run(2.73)
assert(!g.inside&&!g.travel&&p.y===0&&down[0]?.n===p&&down[0].opt.duration>1)
console.log('PASS  High-floor fall to street with ragdoll handoff')
space.cancel()
const office=city.fabric.buildings.find(b=>b.type==='office'&&space.load(b).room.panes.length)
assert(office)
const l=g.inside=space.load(office)
const glass=l.room.panes,leaf=glass.find(p=>p.sliding),panel=glass[0]
const threshold=leaf.center.clone()
assert.equal(glass.length,3)
assert.equal(leaf.parent,l.room.root)
assert.equal(space.solid(threshold.x,threshold.z,.18,threshold.y),leaf)
stand(leaf,-.98);run(.35)
assert(leaf.center.distanceTo(threshold)>1.31)
assert(!space.solid(threshold.x,threshold.z,.18,threshold.y))
assert.equal(space.solid(panel.center.x,panel.center.z,.17,panel.center.y),panel)
stand(panel,-.8)
shifted()
assert(g.travel?.pane===panel)
run(1.5)
assert(g.inside===l&&!space.solid(panel.center.x,panel.center.z,.17,panel.center.y))
space.cancel()
assert(space.load(office).room.panes.find(p=>p.id===panel.id).broken)
space.cancel()
const remount=space.focus(first)
assert(remount.room.windows.some(w=>w.pane.broken&&w.pane.id===first.id))
assert(space.focus(upper.pane).f===1)
g.aim=true;stand(first);run(.5)
assert.equal(space.loaded.f,1)
g.aim=false;run(.5)
assert.equal(space.loaded.f,0)
console.log('PASS  Interior sliding glass, collision and shatter, pane restoration and floor focus')
space.cancel()
const diner=city.fabric.buildings.find(b=>b.hero==='diner')
const approach=diner.world(0,diner.d*.5+3.37)
Object.assign(p,approach);aim(diner.yaw)
g.aim=true;g.car={yaw:diner.yaw,...approach,y:0,speed:12}
run(.48)
assert(space.loaded?.b===diner&&space.loaded.room.people.length>0)
g.aim=false;run(.1);assert(!space.loaded)
installReports(g);g.stars=0;g.auto={crash(){}}
g.strike=makeStrike(g)
assert(space.breach(diner,diner.world(0,diner.d*.5),true))
assert(g.breachCamera&&g.inside?.b===diner)
assert(g.reporting||g.stars)
assert(g.inside.room.people.every(n=>n.panic>0))
const eye=new T.Vector3(p.x,p.y+1.74,p.z),cam=eye.clone().addScaledVector(new T.Vector3(diner.s,.17,diner.c),5.53)
trimBoom(eye,cam,space.boom,.22,Infinity)
assert(diner.local(cam).z>diner.d*.5+.8)
run(.29);assert(g.breachCamera)
run(.26);assert(!g.breachCamera)
console.log('PASS  Cabin streaming, shop collision, witness, panic propagation and temporary through-glass camera')
space.cancel();g.car=null;g.reporting=null
const warehouse=city.fabric.buildings.find(b=>b.kind==='warehouse')
const insert=space.load(warehouse).room.windows.find(w=>w.pane.face.id===64)
assert(insert&&insert.top-insert.bottom<.8)
stand(insert.pane)
shifted();run(.36)
assert(g.travel?.pane===insert.pane)
assert(p.y+g.travel.lift<insert.top+.086)
run(.5)
assert(g.inside?.b===warehouse&&!g.travel)
space.cancel()
const panes=new Set()
let floors=0,sliders=0
for(const building of city.fabric.buildings){
 for(let f=0;f<building.levels;f++){
  const l=space.load(building,f)
  floors++
  for(const window of l.room.windows){
   const pane=window.pane
   assert.equal(paneFloor(pane),f)
   assert(usableOpening(window))
   const hip=clearance(window).peak+.83
   assert(hip>window.bottom&&hip<window.top)
   panes.add(pane.id)
  }
  if(l.room.panes.length){
   assert.equal(l.room.panes.length,3)
   assert.equal(l.room.panes.filter(v=>v.sliding).length,1)
   sliders++
  }
 }
}
assert.equal(floors,946)
assert(panes.size>38000&&sliders>600)
console.log('PASS  Warehouse insert and '+panes.size+' facade panes mapped to the correct floor across '+floors+' storeys, with '+sliders+' sliding door sets')
