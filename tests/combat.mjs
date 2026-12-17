// Run from the project root with node outputs/tests/combat.mjs.
// Uses the release rig, input simulation, scene and effects queue. No browser globals.
import assert from 'node:assert/strict'
import * as T from '../source/three.module.min.js'
import {human} from '../source/models.js'
import {makeCombat} from '../source/combat.js'
import {initPlayer,updatePlayer,reload,caps} from '../source/play.js'
import {pose} from '../source/world.js'
import {makeWildlife} from '../source/wildlife.js'

const V=T.Vector3,dt=1/60
let count=0
const check=(label,fn)=>{fn();count++;console.log('pass',label)}
const actor=(role,x=0,z=0)=>({x,y:0,z,yaw:0,hp:100,active:true,hit:0,down:0,time:0,speed:0,role,model:human(20,0,role)})
function scene(){
 const p={x:0,y:0,z:0,yaw:0,speed:0,dy:0,time:0}
 const events=[],sounds=[]
 const g={player:p,t:10,weapon:2,camera:new T.PerspectiveCamera(),scene:new T.Scene(),outfit:0,keys:new Set(),cars:[],people:[],
  strike:{trace:()=>null},solid:()=>false,actionTime:0,hitTime:0,shake:0,muzzle:0,confirm:0,delay:0,foot:0,cut:0,flash:0,reload:0,armor:0,hp:100,blood:true,
  clips:caps.slice(),reserve:caps.map(c=>c*2),yaw:0,pitch:0,sound:{fx:s=>sounds.push(s)},crime:()=>{},fx:{burst:(type,x,y,z)=>events.push({type,p:new V(x,y,z)})},
  ragdolls:{has:()=>false},actions:{cancel(){}},space:{cancel(){}}}
 g.camera.position.set(0,1.32,1.67)
 initPlayer(g);g.combat=makeCombat(g)
 function step(n=1){
  for(let i=0;i<n;i++){g.t+=dt;updatePlayer(g,dt);g.combat.update(dt)}
 }
 function add(role='rival',z=-5){
  const n=actor(role,0,z);n.yaw=Math.PI
  g.people.push(n);g.scene.add(n.model);pose(n,'idle',dt)
  return n
 }
 return {g,p,events,sounds,step,add}
}
check('player, officer and rival carry one model through every swap, hide it when unarmed',()=>{
 for(let role of ['player','cop','rival']){
  const n=actor(role);n.yaw=.73
  const data=n.model.userData
  for(let i of [1,2,3,4,5,2,1,0,3,0]){
   pose(n,'walk',dt,i);const state=data.holdState()
   const meshes=n.model.children.filter(m=>m.name.startsWith('Held item'))
   assert.equal(meshes.length,i?1:0)
   if(i){
    assert.equal(state.id,i)
    const hand=data.rig.limbs[1].hand.getWorldPosition(new V())
    assert.ok(state.grip.distanceTo(hand)<.071)
    assert.ok(state.object.visible)
   }else{
    assert.equal(state,null)
    for(const limb of data.rig.limbs){
     assert.ok(Math.abs(limb.elbow.rotation.y)<.0001)
     assert.ok(Math.abs(limb.elbow.rotation.z)<.0001)
    }
   }
  }
 }
})
check('witness holds the phone between both hands while tracking an incident',()=>{
 const n=actor('civilian'),d=n.model.userData
 d.filming=true
 for(const angle of [0,.85,-1.6,2.8]){
  n.yaw=angle
  pose(n,'phone',.2)
  const state=d.holdState()
  assert.equal(state.id,6)
  assert(state.dual)
  for(const limb of d.rig.limbs){
   const palm=limb.hand.localToWorld(new V(0,-.08,0))
   assert(palm.distanceTo(state.grip)<.067)
  }
 }
 d.filming=false;pose(n,'walk',.2)
 assert.equal(d.holdState(),null)
})
check('aim is aligned to the target and the animated hand through LOD changes',()=>{
 for(const role of ['player','cop','rival']){
  const n=actor(role),d=n.model.userData
  for(const id of [2,3,4,5])for(const yaw of [-2.2,.13,1.08,2.8])for(const height of [.4,1.41,4]){
   n.yaw=yaw
   const at=d.lookAtPoint=new V(-Math.sin(yaw)*9,height,-Math.cos(yaw)*9)
   pose(n,'aim',.12,id)
   const state=d.holdState()
   assert.ok(state.dual)
   const item=state.muzzle.clone().sub(state.grip)
   assert.ok(item.length()>.2)
   assert.ok(state.direction.dot(at.clone().sub(state.muzzle).normalize())>.985)
   assert.ok(state.grip.distanceTo(d.rig.limbs[1].hand.getWorldPosition(new V()))<.075)
   if(role!=='player'){
    const c=new T.PerspectiveCamera()
    c.position.z=42;c.updateMatrixWorld()
    n.model.children.find(o=>o.isLOD).update(c)
    assert.equal(state.object.parent,n.model)
    assert.equal(state.object.visible,true)
   }
  }
 }
})
check('all four ranged actions emit the correct sound, flash, shell and trail from the displayed sockets',()=>{
 for(let id=2;id<6;id++){
  const {g,p,events,sounds,step}=scene()
  if(id===4)p.y=.35
  g.weapon=id;g.tap=true;step()
  const state=p.model.userData.holdState()
  assert.ok(state.direction.dot(g.camera.getWorldDirection(new V()))>.97)
  assert.equal(g.clips[id],caps[id]-1)
  assert.ok(sounds.includes(['pistol','smg','shotgun','rifle'][id-2]))
  assert.ok(events.find(e=>e.type==='muzzle').p.distanceTo(state.muzzle)<.0001)
  assert.ok(events.find(e=>e.type==='shell').p.distanceTo(state.eject)<.0001)
  const ribbon=g.scene.getObjectByName('Short trails')
  assert.equal(ribbon.visible,true)
  const matrix=new T.Matrix4()
  ribbon.getMatrixAt(0,matrix)
  assert.ok(new V(0,-.5,0).applyMatrix4(matrix).distanceTo(state.muzzle)<.0001)
  step(10);assert.equal(ribbon.visible,false)
 }
})
check('reload changes pose, spends reserve once, and inhibits fire while in progress',()=>{
 const {g,p,step,sounds}=scene()
 g.weapon=5;g.clips[5]=15;reload(g)
 g.tap=true;step(2)
 const start=p.model.userData.holdState().muzzle
 step(34);const mid=p.model.userData.holdState().muzzle
 assert.equal(g.clips[5],15);assert.ok(mid.distanceTo(start)>.24);assert.equal(p.anim,'reload')
 step(50);assert.equal(g.clips[5],30);assert.equal(g.reserve[5],45)
 assert.equal(sounds.filter(s=>s==='reload').length,1)
})
check('contact follows the animated region and the blood switch',()=>{
 for(let zone of ['head','torso','arm','leg']){
  const {g,events,add,step}=scene(),n=add(),r=n.model.userData.rig
  const [joint,y]=({head:[r.head,.12],torso:[r.spine,.22],arm:[r.limbs[0].elbow,-.122],leg:[r.limbs[0].knee,-.149]})[zone]
  const goal=joint.localToWorld(new V(0,y,0))
  g.camera.lookAt(goal);g.blood=zone!=='leg';g.tap=true;step()
  assert.equal(n.lastImpact?.zone,zone);assert.equal(n.hp,56)
  const drop=events.find(e=>e.type==='blood')
  if(g.blood)assert.ok(drop.p.distanceTo(n.lastImpact.point)<.0001)
  else assert.equal(drop,undefined)
 }
})
check('a lethal player hit counts once and nonlethal hits do not count',()=>{
 const {g,add}=scene(),n=add()
 g.hit(n,44)
 assert.equal(g.kills?.humans||0,0)
 g.hit(n,56);g.hit(n,56)
 assert.deepEqual(g.kills,{humans:1,animals:0})
})
check('aimed wildlife hits respect closer walls and count once',()=>{
 const {g,step}=scene()
 g.wildlife=makeWildlife(g)
 const bird={x:0,y:0,z:-5,kind:'pigeon'}
 g.wildlife.animals.push(bird)
 g.camera.lookAt(new V(0,.19,-5))
 g.strike.trace=()=>({distance:1,point:new V(0,1,-1),apply(){}})
 g.tap=true;step()
 assert.equal(bird.deadAt,undefined)
 g.strike.trace=()=>null
 step(30)
 g.tap=true;step()
 assert.ok(bird.deadAt>0)
 step(30)
 g.tap=true;step()
 assert.deepEqual(g.kills,{humans:0,animals:1})
})
check('nearer geometry occludes characters and applies one surface effect',()=>{
 const {g,step,add}=scene(),n=add()
 let count=0
 g.strike.trace=(o,d,far)=>{
  const distance=(-2-o.z)/d.z
  return distance<far?{distance,point:o.clone().addScaledVector(d,distance),apply:()=>count++}:null
 }
 g.tap=true;step()
 assert.equal(n.hp,100);assert.equal(count,1)
})
check('player melee contact occurs partway through the swing and rechecks range',()=>{
 for(const id of [0,1])for(const escaped of [true,false]){
  const {g,step,add}=scene(),n=add('rival',-1.22)
  g.weapon=id;g.tap=true;step(10);assert.equal(n.hp,100)
  if(escaped)n.z=-4
  step(5);assert.equal(n.hp,escaped?100:id===0?68:45)
 }
})
check('NPC emission uses that actor’s sockets, enters reload on empty and resumes',()=>{
 const {g,add,events}=scene(),n=add('cop',-7)
 const d=n.model.userData
 d.lookAtPoint=new V(0,1.22,0)
 assert.ok(g.combat.npc(n,true,8))
 pose(n,'shoot',dt,2);g.combat.update(dt)
 assert.equal(g.hp,92)
 assert.ok(events.find(e=>e.type==='muzzle').p.distanceTo(d.holdState().muzzle)<.0001)
 n.rounds=0
 assert.equal(g.combat.npc(n,true,8),false);assert.ok(d.reloading>g.t)
 g.t+=1.34;assert.ok(g.combat.npc(n,false,8))
})
console.log(count,'combat checks passed')

