// Run with node outputs/tests/ragdoll.mjs. The in-game human mesh, skeleton,
// collision detector, Cannon solver and recovery blend all run in this test.
import assert from 'node:assert/strict'
import {human} from '../source/models.js'
import {makeRagdolls} from '../source/ragdoll.js'
import {beginCars,impactPeople,blast} from '../source/contacts.js'
import {Scene,Group,Vector3} from '../source/three.module.min.js'

const dt=1/60
let checks=0
function test(label,run){
 run()
 checks++;console.log('pass',label)
}
function actor(scene,role='player',seed=20){
 const model=human(seed,0,role)
 scene.add(model)
 return {x:0,y:0,z:0,yaw:0,model,active:true,down:0,role,...(role==='player'?{}:{hp:100})}
}
function setup(){
 const scene=new Scene(),player=actor(scene)
 const g={scene,player,hp:100,t:1,people:[],cars:[],city:{boxes:[]},los:()=>true,
  sound:{fx(){}},auto:{dent(){}},hurt(amount){g.hp=Math.max(0,g.hp-amount)}}
 g.ragdolls=makeRagdolls(g)
 return g
}
function watch(g,n=g.player,car=null,seconds=5){
 const {ragdolls:d}=g
 const {hips,head,limbs,joints}=n.model.userData.rig
 const v=new Vector3(),low=[head,hips,...limbs.flatMap(l=>[l.foot,l.hand,l.knee,l.elbow])]
 let peak=0,dip=Infinity,range=0,lowest=Infinity,floor=false,hood=false,frames=0
 while(d.has(n)&&frames<seconds/dt){
  const s=d.state(n)
  assert.equal(s.parts,15)
  if(car){car.x-=Math.sin(car.yaw)*car.speed*dt;car.z-=Math.cos(car.yaw)*car.speed*dt}
  g.t+=dt
  d.update(dt);frames++
  n.model.updateMatrixWorld(true)
  for(const b of joints)assert.ok(Math.abs(b.quaternion.length()-1)<1e-5)
  const y=hips.getWorldPosition(v).y
  assert.ok(Number.isFinite(n.x+n.z+y))
  peak=Math.max(peak,y);dip=Math.min(dip,y);range=Math.max(range,Math.hypot(n.x,n.z))
  if(!s.simulating&&!s.dead)for(const b of low)lowest=Math.min(lowest,b.getWorldPosition(v).y)
  floor||=s.floorTouch
  hood||=s.carTouch
 }
 return {peak,dip,range,lowest,floor,hood,frames}
}
function drive(speed,side=0){
 const g=setup(),n=g.player,c={x:-side,y:0,z:Math.sign(speed)*2.57,speed,yaw:0,type:'sedan',active:true,damage:0}
 g.cars.push(c)
 beginCars(g);c.z-=speed*dt
 impactPeople(g,c,dt)
 assert.ok(g.ragdolls.has(n))
 const result=watch(g,n,c)
 assert.ok(result.floor)
 assert.ok(result.lowest>-.024,'limb above ground during recovery')
 assert.ok(!g.ragdolls.has(n))
 assert.ok(n.model.userData.rig.hips.position.y>.87)
 assert.ok(speed*n.z<0)
 return result
}
test('slow knockdown, supported recovery and approach from behind',()=>{
 for(const speed of [3.3,-3.6]){
  const f=drive(speed)
  assert.ok(f.peak<1.1&&f.dip<.45&&f.range<4.5&&f.frames>70)
 }
})
test('swept vehicle hit throws a skinned body onto a moving hood and then to ground',()=>{
 const f=drive(18)
 assert.ok(f.hood&&f.peak>1.4&&f.range>6&&f.dip<.42)
 const r=drive(-16,.24)
 assert.ok(r.peak>1.28&&r.range>5)
})
test('fall from height accelerates under gravity and transfers to a kneel and stand',()=>{
 const g=setup(),p=g.player
 p.y=4
 g.ragdolls.start(p,{duration:2.9,vy:-.6,vx:1.33})
 const f=watch(g)
 assert.ok(f.peak>4.5&&f.floor&&f.dip<.5)
 assert.ok(!g.ragdolls.has(p))
})
test('solid walls stop the body instead of letting it pass through a facade',()=>{
 const g=setup(),p=g.player
 g.city.boxes.push({x:3,z:0,w:1,h:5,d:17})
 g.ragdolls.start(p,{duration:3,vx:8.3,vy:1})
 let furthest=0
 for(let i=0;i<210;i++){g.ragdolls.update(dt);furthest=Math.max(furthest,p.x)}
 assert.ok(furthest>1.6&&furthest<2.64)
})
test('a fatal blast leaves the body at rest until its actor is recycled',()=>{
 const g=setup(),n=actor(g.scene,'civilian',11)
 blast(g,{x:0,z:1.8},n)
 assert.ok(n.hp<=0&&g.ragdolls.state(n).dead)
 const f=watch(g,n,null,6)
 assert.ok(f.floor&&f.peak>1.6&&n.z< -2)
 const state=g.ragdolls.state(n)
 assert.ok(!state.simulating&&state.hipY<.6)
 const location=n.z
 for(let i=0;i<30;i++)g.ragdolls.update(dt)
 assert.equal(n.z,location)
 g.ragdolls.clear(n)
 assert.ok(!g.ragdolls.has(n))
})
test('room-relative bones use the active storey floor and transformed coordinates',()=>{
 const g=setup(),root=new Group()
 g.scene.add(root);root.position.set(-8,13,19);root.rotation.y=Math.PI/2
 const n=actor(root,'civilian',4)
 Object.assign(n,{localX:0,localZ:0,x:-8,y:13,z:19})
 g.inside={a:{x:-8,y:13,z:19,s:1,w:14,d:14},room:{root},colliders:[]}
 g.ragdolls.start(n,{duration:3.2,vz:-2.4,vy:1.3})
 const f=watch(g,n)
 assert.ok(f.floor&&f.dip>13&&f.dip<13.55)
 assert.ok(n.localX>.3)
 assert.ok(Math.abs(19-n.localX-n.z)<1e-4)
})
test('bounded solver count and cleanup on pool reuse',()=>{
 const g=setup(),crowd=[]
 for(let i=0;i<9;i++){
  const n=actor(g.scene,'civilian',i+2);crowd.push(n)
  g.ragdolls.start(n,{vx:1,vy:1.5,vz:-1,duration:2})
  g.ragdolls.update(dt)
 }
 assert.ok(crowd.filter(n=>g.ragdolls.state(n).simulating).length<=6)
 for(const n of crowd)n.active=false
 g.ragdolls.update(dt)
 assert.ok(!crowd.some(n=>g.ragdolls.has(n)))
})
test('fixed simulation steps make free flight independent of frame rate',()=>{
 const results=[30,60,120].map(rate=>{
  const g=setup()
  g.ragdolls.start(g.player,{vx:-4.1,vy:3.7,vz:2.35,duration:2.45})
  for(let i=0;i<rate*.4;i++)g.ragdolls.update(1/rate)
  return new Vector3(g.player.x,g.ragdolls.state(g.player).hipY,g.player.z)
 })
 assert.ok(results[0].distanceTo(results[1])<1e-4&&results[1].distanceTo(results[2])<1e-4)
})
test('high speed joint clearance at a 12 mm wall and a steep fall onto the floor',()=>{
 for(const hz of [30,60,120])for(const wall of [true,false]){
  const g=setup(),p=g.player,d=g.ragdolls
  if(wall)g.city.boxes.push({x:0,z:-3.1,w:40,d:.012,h:10})
  else p.y=7
  d.start(p,{duration:3.1,vz:wall?-23:5,vy:wall?1.12:-21})
  let contact=false,reach=0
  const q=new Vector3()
  for(let i=0;i<hz*2.5;i++){
   d.update(1/hz)
   reach=Math.min(reach,p.z)
   contact||=d.state(p)?.floorTouch
   p.model.updateMatrixWorld(true)
   for(const j of p.model.userData.rig.joints){
    j.getWorldPosition(q)
    assert(q.y>=-.002,'joint below floor')
    if(wall)assert(q.z> -3.11,'joint passed through wall')
   }
  }
  assert(contact)
  if(wall)assert(reach< -2.2)
 }
})
test('flight collides with a parked van and with a second moving car',()=>{
 for(const moving of [true,false]){
  const g=setup(),p=g.player,d=g.ragdolls
  const c={x:0,y:0,z:moving?-15:-6,speed:moving?18:0,yaw:moving?Math.PI:Math.PI/2,type:'van',active:true}
  g.cars.push(c)
  d.start(p,{duration:3,vz:-23,vy:1.1})
  let contact=false
  for(let i=0;i<80;i++){
   beginCars(g)
   c.z+=c.speed*dt
   d.update(dt)
   contact||=d.state(p).secondaryTouch
   if(!moving)assert(p.z> -5.12)
  }
  assert(contact)
  if(moving)assert(p.z>0)
 }
})
test('traffic wakes a previously settled pose without a new launch event',()=>{
 const g=setup(),p=g.player,d=g.ragdolls
 d.start(p,{duration:7,dead:true})
 for(let i=0;i<360;i++)d.update(dt)
 assert(!d.state(p).simulating)
 const c={x:p.x,y:0,z:p.z-6,speed:14,yaw:Math.PI,type:'sedan',active:true,damage:0}
 const z=p.z
 g.cars.push(c)
 let contact=false
 for(let i=0;i<45;i++){
  beginCars(g)
  c.z+=c.speed*dt
  impactPeople(g,c,dt)
  d.update(dt)
  contact||=d.state(p).secondaryTouch
 }
 assert(contact&&p.z>z+.25&&d.state(p).dead)
})
console.log(checks,'articulated physics scenarios passed')
