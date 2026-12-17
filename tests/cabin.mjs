import assert from 'node:assert/strict'
import {makeCabin,ejectDriver} from '../source/cabin.js'
import {makeAuto} from '../source/auto.js'
import {vehicle,human} from '../source/models.js'
import {makeRagdolls} from '../source/ragdoll.js'
import * as T from '../source/three.module.min.js'
const V=T.Vector3
const types=['sport','compact','sedan','van','pickup','cruiser']
for(const type of types){
 const model=vehicle(type,0xff9f1a),c={model,type,x:0,z:0,y:0,active:true,damage:0,yaw:.25,side:0,speed:0,hit:0,lean:0}
 const p={x:0,z:0,y:0,dy:0,model:human(20,0,'player')}
 const camera=new T.PerspectiveCamera(62,1.64,.09,1200)
 const g={t:5,camera,player:p,car:c,weapon:2,cars:[c],yaw:c.yaw,pitch:.021,aim:true,city:{boxes:[]},sound:{fx(){}},fx:{burst(){}},damage:{
  hit(h,force){if(!h.pane)return;const a=h.pane;a.hits=(a.hits||0)+1;if(force||a.hits>=2){a.broken=true;a.shatter()}},
  clear(){}},notify(){},hp:100,hurt(n){g.hp-=n}}
 g.auto=makeAuto(g);g.cabin=makeCabin(g);g.ragdolls=makeRagdolls(g)
 const parts=model.userData.parts
 model.rotation.y=c.yaw
 for(const [yaw,target] of [[0,'front'],[1.57,'left-front'],[-1.57,'right-front']]){
  g.yaw=c.yaw+yaw
  g.cabin.update();parts.cabin=g.cabin.pose
  model.userData.drive(g.t,0,0,0,0,false,0,0,2);model.updateMatrixWorld(true)
  assert(g.cabin.camera(camera));const view=g.cabin.state()
  assert.equal(view.id,2);assert(view.muzzle&&view.eject)
  const v=camera.getWorldDirection(new V())
  const hit=()=>g.auto.trace(view.origin,v,10,{includeOwn:true})
  const h=hit()
  console.log(type,target,'from',view.origin.toArray().map(n=>n.toFixed(2)),h?.kind,h?.contact.pane?.tag,h?.distance)
  assert.equal(h?.contact.pane?.tag,target)
  h.apply(2);assert.equal(h.contact.pane.hits,1)
  const through=g.auto.trace(view.origin,v,10,{includeOwn:true,seen:new Set([h.contact.pane])})
  assert.notEqual(through?.contact.pane,h.contact.pane)
  hit().apply(2);assert(h.contact.pane.broken)
  assert.notEqual(hit()?.contact.pane,h.contact.pane)
 }
 g.aim=false;g.cabin.update();assert(!g.cabin.camera(camera));assert.equal(camera.near,.09)
 c.speed=15;g.auto.crash(c,15);assert(!ejectDriver(g,c))
 c.speed=33;g.auto.crash(c,33);assert(ejectDriver(g,c))
 assert(!g.car&&g.ragdolls.has(p)&&g.hp<100&&parts.unoccupied)
 for(let i=0;i<350;i++)g.ragdolls.update(1/60)
 assert(!g.ragdolls.has(p)&&Number.isFinite(p.y))
 g.auto.reset(c);assert(parts.panes.every(p=>!p.state))
}
console.log('PASS six cabin types, 18 glazing paths, low-speed retention, hard impact ejection, recovery and pooled reset')
