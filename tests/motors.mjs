// This tests the public gameplay modules and input state without injecting hooks
// into the game. Browser timings and visual checks are separate measurements.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {vehicle} from '../source/models.js'
import {makeAuto} from '../source/auto.js'
import {spec,marine,airborne,trackable,fleet,looks,wheels} from '../source/motors.js'
import {outfit,modVehicle,parkData,interact,updatePlayer} from '../source/play.js'
import {blockedCar} from '../source/contacts.js'
import {land,limit,newRamps} from '../source/atlas.js'
import {ramps} from '../source/jobs.js'
import {slope} from '../source/ground.js'
import {dress} from '../source/wardrobe.js'
import * as T from '../source/three.module.min.js'
const dt=1/60, finite=v=>v.every(Number.isFinite)
const launches=[['boat',-884,-157,0],['airboat',-282,1056,Math.PI],['plane',1000,-555,0],['heli',1050,-580,0]]
const signature=mesh=>createHash('sha256').update(mesh.geometry.attributes.position.array).digest('hex')
function setup(id,x=0,z=0,yaw=0){
 const scene=new T.Scene()
 const player={x:x-2.16,z,y:0,yaw:0,dy:0,speed:0,time:0}
 const g={scene,t:0,look:0,night:.4,player,hp:100,weapon:0,shake:0,pitch:0,yaw:0,keys:new Set(),
  cars:[],people:[],money:0,jumps:[],wet:0,weather:.14,hero:0,outfit:0,exp:{looks:[{},{}]},
  solid(){},sound:{fx(){}},fx:{burst(){}},ragdolls:{has(){return false}},damage:{clear(){},hit(h){
   if(h.pane){h.pane.broken=true;h.pane.shatter()}
  }},notify(message){g.message=message},save(){},hurt(){},strike:{bumper(){}}
 }
 for(const k of ['muzzle','confirm','delay','hitTime','actionTime','foot','cut','flash'])g[k]=0
 g.auto=makeAuto(g)
 outfit(g,0)
 if(id){
  const def=spec(id),type=def.type,color=def.color
  const model=vehicle(id)
  model.position.set(x,0,z);model.rotation.y=yaw;model.updateMatrixWorld(true)
  g.cars.push({model,id,type,color,x,z,y:0,yaw,active:true,hit:0,speed:0,steer:0,side:0,lean:0,damage:0,alarm:0})
  scene.add(model)
 }
 return g
}
function frames(g,n,...keys){
 g.keys=new Set(keys)
 for(let i=0;i<n;i++){
  g.t+=dt;updatePlayer(g,dt)
  for(const c of g.cars){
   g.auto.update(c,dt)
   c.hit=Math.max(0,c.hit-dt)
   c.model.position.set(c.x,c.y,c.z);c.model.rotation.set(c.flightTilt||0,c.yaw,c.lean*.44,'YXZ')
   c.model.userData.drive(g.t,c.speed,c.steer,c.damage,g.night,false,c.lean,g.weather,c===g.car?2:0)
   assert.ok(finite([c.x,c.y,c.z,c.yaw,c.steer,c.lean,c.speed]),c.id+' finite transform')
  }
  const p=g.player
  assert.ok(finite([p.x,p.y,p.z,p.yaw]),'player transform')
 }
}
const forms=new Set(),handling=new Set(),names=new Set()
assert.ok(fleet.length>=40)
let panes=0,verts=0
for(const def of fleet){
 assert.equal(spec(def.id),def)
 const g=setup(def.id),c=g.cars[0],d=c.model.userData.parts
 const k=signature(d.mesh),attr=d.mesh.geometry.attributes
 assert.ok(!forms.has(k),def.id+' has its own modeled body')
 forms.add(k);names.add(def.name)
 handling.add([def.top,def.accel,def.turn,def.grip].join(','))
 assert.equal(d.id,def.id)
 assert.ok(attr.position.count>=1800)
 verts+=attr.position.count
 for(const a of Object.values(attr)){
  assert.equal(a.count,attr.position.count)
  assert.ok(finite(a.array),def.id+' finite body and material')
 }
 assert.equal(attr.skinWeight.getX(0),1)
 if(trackable(c)){
  assert.equal(d.hubs.length,4);assert.equal(d.doors.length,2)
  assert.ok(d.far.geometry.index.count<d.mesh.geometry.index.count*.36)
 }
 c.model.userData.drive(1,7,.24,.3,.98,false,.47,.63,2)
 c.model.updateMatrixWorld(true)
 if(airborne(c))assert.ok(d.pilot.figure?.visible)
 if(trackable(c))assert.ok(d.interior.driver.figure?.visible)
 const spans=d.panes.map(a=>a.mesh.geometry.index.array.slice(a.start,a.end))
 g.auto.crash(c,33)
 for(const a of d.panes){
  assert.ok(a.state.broken,def.id+' broken pane')
  panes++
 }
 g.auto.reset(c)
 for(const [i,a] of d.panes.entries())assert.deepEqual(a.mesh.geometry.index.array.slice(a.start,a.end),spans[i])
}
for(const list of [names,forms,handling])assert.equal(list.size,fleet.length)
console.log('PASS',forms.size,'unique bodies and handling profiles,',verts,'vertices,',panes,'glass break and restore checks')
let roadCount=0
for(const spec of fleet.filter(c=>!c.air&&!c.water)){
 const g=setup(spec.id),c=g.cars[0]
 interact(g);frames(g,96)
 assert.equal(g.car?.id,spec.id,spec.id+' boarding')
 assert.equal(g.garage.id||g.garage.type,spec.id)
 frames(g,13,'KeyW');assert.ok(c.speed>1.1)
 frames(g,26,'Space')
 interact(g);frames(g,94)
 assert.ok(!g.car&&!g.entry&&g.player.model.visible,spec.id+' dismount')
 assert.equal(blockedCar(g,g.player.x,g.player.z),undefined,spec.id+' driver clears doorway')
 roadCount++
}
console.log('PASS',roadCount,'road vehicles boarded, moved, braked, and parked')
for(const [id,x,z,yaw] of launches){
 const g=setup(id,x,z,yaw),c=g.cars[0]
 if(marine(c)){
  g.player.x=x;g.player.z=z+(id==='boat'?4:-5)
  assert.ok(!land(x,z)&&land(g.player.x,g.player.z))
 }
 const from={x:g.player.x,z:g.player.z}
 interact(g);frames(g,21)
 assert.ok(g.entry?.mount&&Math.hypot(g.player.x-from.x,g.player.z-from.z)>.12,id+' boarding transition')
 frames(g,99)
 assert.equal(g.car?.id,id,id+' boarding')
 if(airborne(c)){
  if(id==='plane'){
   frames(g,30,'ShiftLeft');assert.equal(c.y,0)
  }
  frames(g,196,'ShiftLeft','KeyW')
  assert.ok(g.flight&&c.y>12&&c.z<z-35&&c.speed>27)
  assert.ok(!blockedCar(g,c.x,c.z))
  interact(g);assert.equal(g.car.id,id,'no airborne dismount')
  frames(g,25,'KeyD')
  assert.ok(c.yaw<-.055&&c.lean<0)
  frames(g,412,'Space')
  assert.equal(c.y,0,id+' landed')
  assert.ok(c.damage<.06&&land(c.x,c.z)&&Math.abs(c.speed)<4,id+' soft touchdown')
 }else{
  const first=c.model.userData.parts.mesh.skeleton.bones.at(-1).rotation.z
  frames(g,94,'KeyW')
  assert.ok(!land(c.x,c.z)&&Math.abs(z-c.z)>8&&c.speed>10)
  if(id==='airboat')assert.notEqual(c.model.userData.parts.mesh.skeleton.bones.at(-1).rotation.z,first)
  frames(g,56,id==='boat'?'KeyD':'KeyA','KeyW');assert.notEqual(c.yaw,yaw)
  frames(g,35,'KeyW')
  assert.ok(!land(c.x,c.z)&&Math.abs(c.x-x)>5,id+' open water turn')
 }
 interact(g);frames(g,3)
 assert.ok(!g.car&&!g.flight)
 if(marine(c)){
  assert.ok(g.swim,id+' remote dismount starts swim')
  const p=g.player,first=p.stroke,startZ=p.z
  frames(g,82,'KeyW','ShiftLeft')
  assert.ok(p.stroke>first+5&&p.anim==='swim'&&Math.abs(p.z-startZ)>2)
  p.model.updateMatrixWorld(true)
  for(const b of p.model.userData.rig.joints)assert.ok(finite(b.matrixWorld.elements))
 }
 console.log('PASS',id,'board, travel, steer, and dismount')
}
for(const [id,x,z,yaw] of launches.slice(0,2)){
 const g=setup(id,x,z,yaw)
 g.car=g.cars[0];Object.assign(g.player,{x,z})
 interact(g);frames(g,1)
 assert.ok(!g.swim&&land(g.player.x,g.player.z),id+' dismount back to dock')
}
{
 const g=setup()
 Object.assign(g.player,{x:1220,z:117})
 frames(g,82,'KeyD');assert.ok(g.swim)
 frames(g,121,'KeyA');assert.ok(!g.swim)
 Object.assign(g.player,{x:limit-.05,z:82})
 frames(g,80,'KeyD');assert.ok(g.swim&&g.player.x<=limit)
}
console.log('PASS dock exit, swimming across shoreline in both directions, ocean boundary')
for(const [i,[x,z]] of newRamps.entries()){
 assert.ok(slope(x,z)>1.11)
 const g=setup('sport',x,z+9)
 g.car=g.cars[0];g.car.speed=29
 frames(g,126,'KeyW')
 assert.equal(g.car.y<.04,true)
 assert.deepEqual(g.jumps,[ramps.length+i]);assert.equal(g.money,250)
}
console.log('PASS all',newRamps.length,'expansion stunt landings and cash payouts')
{
 const g=setup('weald'),c=g.car=g.cars[0],bodies=new Set()
 g.hero=1;g.exp.looks[1]={hat:1,ink:2,hair:3,shades:2};outfit(g,4)
 const base=c.model
 for(const [i] of wheels.entries()){
  assert.ok(modVehicle(g,c,{wheels:i,engine:i,color:0x774322}))
  assert.equal(g.garage.id,c.id)
  assert.equal(g.garage.mods?.engine||0,i)
  assert.equal(g.garage.mods?.wheels||0,i)
  assert.equal(g.garage.color,c.color)
  const a=c.model.userData.parts.interior.driver.figure.userData
  assert.equal(a.avatar,7);assert.equal(a.outfit,4)
  bodies.add(signature(c.model.userData.parts.mesh))
 }
 assert.equal(base.parent,null);assert.equal(c.model.parent,g.scene)
 assert.equal(bodies.size,4)
 const data=JSON.parse(JSON.stringify(parkData(c)))
 assert.equal(signature(vehicle(data.id,data.color,data.mods).userData.parts.mesh),signature(c.model.userData.parts.mesh))
 frames(g,60,'KeyW')
 const normal=setup('weald');normal.car=normal.cars[0];frames(normal,60,'KeyW')
 assert.ok(c.speed>normal.car.speed*1.21)
 assert.deepEqual(parkData({type:'sedan',color:7}),{type:'sedan',color:7})
 assert.equal(parkData({type:'plane'}),null)
}
console.log('PASS four rim geometries, seated repaint and engine improvements, garage JSON round trip')
{
 const g=setup()
 for(const hero of [0,1]){
  g.hero=hero
  for(let i=0;i<6;i++){
   outfit(g,i)
   const d=g.player.model.userData
   assert.equal(d.outfit,i);assert.equal(d.avatar,hero?7:0)
   for(const kind of Object.keys(looks)){
    for(let k=1;k<=3;k++){
     const look={ [kind]:k }
     dress(g.player.model,hero,look)
     const current=d.clothing
     dress(g.player.model,hero,look)
     assert.equal(d.clothing,current,'stable frame cache')
     assert.equal(current.group.parent,d.rig.head)
     if(kind==='ink')assert.equal(current.key%4,k)
     else assert.ok(current.group.getObjectByName(kind)?.geometry.index.count>0)
    }
   }
  }
 }
 assert.equal(g.threads.length,12)
}
console.log('PASS two distinct hero skins with six outfits each, head fittings and tattoo style selection')
{
 const {ground,effects}=await import('../source/effects.js')
 const noop=new Proxy(()=>noop,{get:()=>noop,set:()=>true})
 globalThis.document={createElement(){return {getContext:()=>noop}}}
 const scene=new T.Scene()
 let fx
 try{fx=effects(scene)}finally{delete globalThis.document}
 for(const [,x,z] of launches)assert.equal(ground(x,z)>=0,land(x,z))
 for(const test of [[-900,-300],[900,900],[0,-900],[-300,900]])assert.ok(ground(...test)>0)
 const mesh=scene.children[0],geo=mesh.geometry,attr=geo.attributes.centerW
 fx.burst('wake',-282,-.345,1072,.9,0)
 fx.update(0,0)
 const left=attr.getX(0),right=attr.getX(2)
 assert.ok(left< -282&&right> -282)
 fx.update(.32,.32)
 assert.ok(attr.getX(0)<left&&attr.getX(2)>right)
 for(let i=0;i<120;i++){fx.burst('wake',-282,-.345,1072,.9,0);fx.update(dt,i*dt)}
 assert.ok(geo.instanceCount<=298, 'bounded cloud and droplet pools')
 fx.update(2,5)
 assert.ok(!mesh.visible&&geo.instanceCount===0)
}
console.log('PASS district contact surfaces, pooled wake dispersion and cleanup')
{
 const {curbParking}=await import('../source/turf.js')
 const g={cars:[],solid(){return false}}
 for(const point of [
  {x:.25,z:-893.5,yaw:-Math.PI/2},
  {x:-893.5,z:-899.6,yaw:0},
  {x:899.2,z:906.5,yaw:1.22},
  {x:6,z:1,yaw:.27}
 ]){
  const side=Math.abs(Math.sin(point.yaw))>.71?'z':'x'
  const lane=side==='x'?'z':'x'
  const p=curbParking(g,point)
  assert.ok(p&&land(p.x,p.z))
  assert.equal(p[side],point[side])
  assert.ok(Math.abs(p[lane]-Math.round(p[lane]/100)*100)>=15)
  g.cars.push({...p,active:true,type:'sedan',yaw:point.yaw})
  const next=curbParking(g,point)
  assert.ok(next&&Math.abs(p[lane]-next[lane])>=5)
 }
 assert.equal(curbParking({cars:[],solid(){return true}},{x:3,z:10,yaw:0}),null)
}
console.log('PASS crossing-safe ambient truck and patrol parking including the Sora return turn')
