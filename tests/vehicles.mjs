// Run with node tests/vehicles.mjs in the outputs folder (Node 22.7+).
// Headless geometry/controller checks. No browser, server, or saved game required.
import assert from 'node:assert/strict'
import * as T from '../source/three.module.min.js'
import {vehicle,human} from '../source/models.js'
import {makeAuto} from '../source/auto.js'
import {interact,updatePlayer} from '../source/play.js'
import {inVehicle} from '../source/contacts.js'
const V=T.Vector3,dt=1/60
let tests=0,shards=0
const check=(v,name)=>{assert.ok(v,name);tests++}
function makeCar(type,x=0,z=0,yaw=0,speed=0){
 const model=vehicle(type,0xe9a015)
 model.position.set(x,0,z);model.rotation.y=yaw;model.updateMatrixWorld(true)
 return {model,type,x,y:0,z,yaw,speed,side:0,damage:0,hit:0,active:true,locked:false,steer:0,alarm:0}
}
function setup(...cars){
 const player={model:human(20,0,'player'),x:-2,z:0,y:0,dy:0,speed:0,yaw:0,time:0}
 const g={t:0,aim:false,pitch:0,yaw:0,keys:new Set(),player,hp:100,armor:0,muzzle:0,delay:0,shake:0,flash:0,hitTime:0,actionTime:0,foot:0,cut:0,confirm:0,weapon:2,
   cars,solid(){},people:[],notify(s){this.message=s},save(){},sound:{fx(){}},fx:{burst(){}},ragdolls:{has(){return false}},
   crime(){g.heat=1},eject(){return g.thrown={}},damage:{
    hit(h,force){const p=h.pane;if(!p)return;p.hits=(p.hits||0)+1;if(force||p.hits>=2){p.broken=true;p.shatter(h);shards++}},clear(){}
   }}
 g.auto=makeAuto(g)
 return g
}
function tick(g){
 g.t+=dt
 updatePlayer(g,dt)
 for(const c of g.cars){
  g.auto.update(c,dt)
  c.model.userData.drive(g.t,c.speed,c.steer,c.damage,.6,c.cop,0,0,g.car===c?2:c.driver?1:0)
  c.model.updateMatrixWorld(true)
 }
}
function exercise(g,leaving=false,side=-1){
 const c=g.cars[0],parts=c.model.userData.parts
 interact(g)
 check(g.entry?.side===side,'correct front door selected, '+(g.message||c.type))
 const door=g.entry.door
 const spec=parts.panes.find(q=>q.tag===(side===1?'right-front':'left-front'))
 const before=spec.center.clone().applyMatrix4(spec.mesh.matrixWorld)
 let swung=0,paneMoved=0,approachClear=true
 for(let i=0;g.entry&&i<290;i++){
  const approach=g.entry.ttl>g.entry.time
  tick(g)
  if(approach&&inVehicle(c,g.player.x,g.player.z,.12))approachClear=false
  swung=Math.max(swung,door.hinge.rotation.y*side)
  paneMoved=Math.max(paneMoved,spec.center.clone().applyMatrix4(spec.mesh.matrixWorld).distanceTo(before))
 }
 check(approachClear,'approach routes around bumper')
 check(swung>1.06&&paneMoved>.25,'hinge moves with its own glass')
 check(!g.entry&&door.hinge.rotation.y===0,'door closes')
 check(leaving?g.car===null:g.car===c,'seat transfer completes')
 check(leaving?g.player.model.visible:parts.interior.driver.scale.y>.9,'avatar visibility after transfer')
 if(leaving){
  const x=g.player.x-c.x,z=g.player.z-c.z
  check((x*Math.cos(c.yaw)-z*Math.sin(c.yaw))*side>parts.W+.26&&!inVehicle(c,g.player.x,g.player.z),'clear dismount')
 }
}
const types=['sport','compact','sedan','van','pickup','cruiser']
for(const type of types){
 const c=makeCar(type,0,0,.29),g=setup(c),p=c.model.userData.parts
 Object.assign(g.player,{x:2,z:3.7})
 c.locked=true
 exercise(g)
 check(p.panes.find(q=>q.tag==='left-front').state?.broken,'locked window on selected door')
 check(c.alarm>0&&g.heat===1,'theft reaction')
 check(c.damage===0,'breaking a side window must not reduce engine power')
 exercise(g,true)
 g.auto.reset(c)
 c.model.userData.drive(g.t,9,0,0,0,false,0,0,0)
 check(p.interior.driver.scale.x===1&&p.farDriver.visible,'moving driver on both levels of detail')
 c.model.userData.drive(g.t,0,0,0,0,false,0,0,0)
 check(p.interior.driver.scale.x<.01&&!p.farDriver.visible,'empty parked car')
 const before=p.mesh.geometry.attributes.position.array.slice()
 const at=c.model.localToWorld(new V(p.W,.66,0))
 g.auto.dent(c,at,.7)
 const now=p.mesh.geometry.attributes.position.array
 let near=0,far=0
 for(let i=0;i<now.length;i+=3){
  const distance=Math.hypot(now[i]-before[i],now[i+1]-before[i+1],now[i+2]-before[i+2])
  if(before[i]<-.3)far=Math.max(far,distance)
  if(before[i]>.65)near=Math.max(near,distance)
 }
 check(near>.13&&far===0,'side dent leaves opposite flank intact')
 g.auto.reset(c)
 check(now.every((n,i)=>n===before[i]),'pooled reuse restores every vertex')
 for(const q of p.panes){
  const at=q.center.clone().applyMatrix4(q.mesh.matrixWorld),out=q.normal.clone().transformDirection(q.mesh.matrixWorld)
  for(let shot=0;shot<2;shot++){
   const ray=g.auto.trace(at.clone().addScaledVector(out,2),out.clone().negate(),4)
   check(ray?.contact?.pane?.tag===q.tag,'pane hit '+q.tag)
   ray.apply()
   check(q.state.broken===!!shot,'two-stage pane failure')
  }
  const span=q.far
  check(new Set(span.mesh.geometry.index.array.slice(span.start,span.end)).size===1,'distant mesh matches shatter')
  c.damage=0;g.auto.reset(c)
 }
}
{
 const c=makeCar('sedan'),g=setup(c)
 g.solid=(x,z)=>x< -1.1
 Object.assign(g.player,{x:2,z:0})
 exercise(g,false,1)
 exercise(g,true,1)
 g.solid=x=>Math.abs(x)>1.09
 interact(g)
 check(!g.entry&&!g.car&&g.message==='Both doorways are blocked','blocked doors prevent entry')
}
{
 const c=makeCar('compact'),g=setup(c)
 c.driver=true;exercise(g)
 check(!c.driver&&g.thrown?.x< -1,'ejection uses chosen door')
 g.job={id:8,step:1};g.auto.update(c,dt)
 c.model.userData.drive(3,14,0,0,0,false,0,0,2)
 check(c.model.userData.parts.interior.passenger.scale.x===1,'fare visible in passenger seat')
}
{
 const c=makeCar('compact',0,0,0,17),b=makeCar('pickup',0,-4.35,Math.PI,14),g=setup(c,b)
 g.car=c
 const momentum=1.12*17-2.25*14
 check(g.auto.collide(c,b),'opposed overlap')
 check(c.damage>b.damage&&b.damage>0&&c.speed<0,'opposed mass-weighted damage and rebound')
 check(Math.abs(1.12*c.speed-2.25*b.speed-momentum)<.0001,'longitudinal momentum')
 check(Math.abs(c.spin)+Math.abs(b.spin)<.01,'centred hit avoids spin')
}
{
 const c=makeCar('sedan',0,0,0,18),b=makeCar('sport',1.1,-3.07,Math.PI/2),g=setup(c,b)
 g.car=c
 check(g.auto.collide(c,b),'offset impact')
 check(Math.abs(b.spin)>.05&&Math.abs(b.side)>1,'side deflection and torque')
 const z=b.z
 for(let i=0;i<6;i++)g.auto.update(b,dt)
 check(Math.abs(b.z-z)>.1,'parked car moves after being struck')
 c.x=7
 check(!g.auto.collide(c,b),'clear pass')
}
{
 // Opening the door above water is fine when the landing remains on the quay.
 const c=makeCar('sport',-.12,-435),g=setup(c)
 g.car=c
 Object.assign(g.player,{x:c.x,z:c.z})
 exercise(g,true)
 Object.assign(g.player,{x:c.x+2,z:c.z})
 exercise(g)
}
console.log('Vehicle checks passed',tests,'glass events',shards)
