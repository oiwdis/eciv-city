import * as T from '../source/three.module.min.js'
import {vehicle} from '../source/models.js'
import {makeAuto} from '../source/auto.js'
const V=T.Vector3
const scene=new T.Scene()
let hits=0,problems=0
const g={cars:[],weapon:2,sound:{fx(){}},fx:{burst(){}},damage:{hit(h,force){const p=h.pane;if(p){p.hits=(p.hits||0)+1;if(force||p.hits>=2){p.broken=true;p.shatter(h)}}},clear(){}}}
const a=makeAuto(g)
for(const type of ['sport','sedan','pickup','van','compact','cruiser','bike','boat']){
 const model=vehicle(type)
 const c={model,x:27,z:46,y:0,yaw:.413,speed:0,active:true,damage:0,type}
 g.cars=[c];scene.add(model);model.position.set(c.x,c.y,c.z);model.rotation.y=c.yaw;scene.updateMatrixWorld(true)
 const p=model.userData.parts
 console.log(type)
 const trace=(origin,dir)=>a.trace(origin,dir,80)
 const beam=(target,out)=>trace(model.localToWorld(target.clone().addScaledVector(out,2.8)),out.clone().negate().transformDirection(model.matrixWorld))
 const check=(name,v)=>{if(!v){console.log(' X '+name);problems++}hits++}
 const assert=(kind,target,out,extra=()=>true)=>{
  const h=beam(target,out)
  check(kind+' '+target.toArray().map(n=>n.toFixed(2))+' got '+(h?.kind)+' part='+h?.part+' '+(h?.contact?.pane?.tag),h?.kind===kind&&extra(h))
  return h
 }
 for(const q of p.panes){
  const h=assert('glass',q.center,q.normal,h=>h.contact.pane.tag===q.tag)
  if(h?.kind!=='glass')continue
  h.apply()
  check('single intact',q.state&&!q.state.broken)
  const h2=beam(q.center,q.normal)
  h2?.apply()
  check('repeat broken',q.state?.broken)
  const h3=beam(q.center,q.normal)
  check('ray passes',h3?.contact?.pane?.tag!==q.tag)
  a.reset(c);c.damage=0
 }
 for(const [i,hub] of p.hubs.entries()){
  const side=Math.sign(hub.position.x)||1
  const point=hub.position.clone();point.y+=p.r*.53
  const h=assert('tire',point,new V(side,0,0),h=>h.part===i)
  h?.apply()
  check('popped',c.flats===1&&hub.position.y<hub.userData.rest.y)
  a.reset(c);c.damage=0
  check('repaired',c.flats===0&&hub.position.y===hub.userData.rest.y)
 }
 for(const [i,[start,end]] of p.headlights.entries()){
  const center=new V(),tmp=new V(),pos=p.mesh.geometry.attributes.position
  for(let k=start;k<end;k++)center.add(tmp.fromBufferAttribute(pos,k))
  center.divideScalar(end-start)
  const h=assert('lamp',center,new V(0,0,-1),h=>h.part===i)
  h?.apply()
  model.userData.drive(1,0,0,0,1)
  check('light disabled',c.lamps<2&&p.failed===1<<i)
  a.reset(c);c.damage=0;model.userData.drive(2,0,0,0,1)
  check('reset lamps',c.lamps===2&&!p.failed)
 }
 if(p.lid){
  check('rear',a.rear(c))
  a.trunk(c);a.update(c,1);model.updateMatrixWorld(true)
  check('open',c.trunk&&p.lid.rotation.x<-1)
  if(p.hatch){
   const spec=p.panes.find(q=>q.tag==='rear')
   const center=spec.center.clone().applyMatrix4(spec.mesh.matrixWorld)
   const out=spec.normal.clone().transformDirection(spec.mesh.matrixWorld)
   const h=trace(center.clone().addScaledVector(out,3),out.clone().negate())
   check('open hatch pane',h?.contact.pane?.tag==='rear')
  }
  c.speed=3;a.update(c,1);c.speed=0
  check('closes',!c.trunk&&p.lid.rotation.x===0)
 }
 a.smash(c,-1)
 check('smash',p.panes.some(q=>q.state?.broken))
 a.crash(c,31);check('all shattered',p.panes.every(q=>q.state?.broken))
 a.reset(c);check('reset panes',p.panes.every(q=>!q.state&&!q.backup))
 const hr=process.hrtime.bigint()
 for(let i=0;i<100;i++)beam(p.panes[0].center,p.panes[0].normal)
 console.log(Number(process.hrtime.bigint()-hr)*1e-8+'ms per pane')
}
console.log({hits,problems})

if(problems||hits!==305)throw Error('vehicle mesh regression')
