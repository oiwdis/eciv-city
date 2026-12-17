import {doorRoute} from './doors.js'
import * as T from './three.module.min.js'
import {hurtCar} from './world.js'
import {dent,collide as resolvePair,afterContact} from './carContact.js'

const V=T.Vector3, {sin,cos,abs,min,max,exp}=Math
const brush=[.024,.085,.12,.073,.29,.128]
const identity=new V()
let nextPane=0

// Build a small hierarchy only for vehicles that actually enter a ray.
// Every triangle belongs to a single rigid bone, so moving a ray into its
// bind space is substantially cheaper than CPU skinning every vertex.
function partition(parts){
 const g=parts.mesh.geometry,idx=g.index.array,skin=g.attributes.skinIndex.array,xyz=g.attributes.position.array
 const groups=[],bones=parts.mesh.skeleton.bones
 let last=-1,chunk
 for(let i=0;i<idx.length;i+=3){
  const id=skin[idx[i]*4]
  if(id!==last){
   last=id
   const bone=bones[id],wheel=bone.userData.rubber?parts.hubs.indexOf(bone):-1
   chunk={start:i,end:i,parent:bone,box:new T.Box3(),wheel}
   groups.push(chunk)
  }
  chunk.end+=3
  const {min:lo,max:hi}=chunk.box
  for(let k=i;k<i+3;k++){
   const p=idx[k]*3,x=xyz[p],y=xyz[p+1],z=xyz[p+2]
   lo.x=min(lo.x,x);lo.y=min(lo.y,y);lo.z=min(lo.z,z)
   hi.x=max(hi.x,x);hi.y=max(hi.y,y);hi.z=max(hi.z,z)
  }
 }
 for(const q of groups)q.box.expandByScalar(q.parent===parts.body?.22:.005)
 return groups
}

function paneOf(c,spec){
 const {mesh,parent,width,height,tag}=spec
 // Keep the single window draw per car. A missing pane uses degenerate
 // triangles in its own index range until repaint or a traffic-pool reset.
 const pane=spec.state??={
  id:'car/'+nextPane++,vehicle:true,parent,tag,width,height,broken:false,
  center:new V(),normal:new V(),
  shatter(){
   for(const span of spec.far?[spec,spec.far]:[spec]){
    const indices=span.mesh.geometry.index
    span.backup??=indices.array.slice(span.start,span.end)
    indices.array.fill(indices.array[span.start],span.start,span.end)
    indices.needsUpdate=true
   }
   if(tag.endsWith('-front'))c.locked=false
  }
 }
 pane.center.copy(spec.center).applyMatrix4(mesh.matrixWorld)
 pane.normal.copy(spec.normal).transformDirection(mesh.matrixWorld)
 return pane
}
function breakPane(g,c,spec){
 if(!spec||spec.state?.broken)return
 c.model.updateMatrixWorld(true)
 const pane=paneOf(c,spec)
 g.damage.hit({material:'glass',point:pane.center.clone(),normal:pane.normal.clone(),parent:spec.parent,pane},true)
}
function flatten(c,parts,i){
 const bit=1<<i
 if(c.flatMask&bit)return false
 const hub=parts.hubs[i],rest=hub.userData.rest
 c.flatMask=(c.flatMask||0)|bit
 c.flats=(c.flats||0)+1
 c.pull=(c.pull||0)+Math.sign(rest.x)
 // Lower the hub, spread just the rubber at road contact in the material.
 // The spokes still spin freely about the lowered axle.
 const [start,end]=hub.userData.rubber,attr=parts.mesh.geometry.attributes.finish
 for(let k=start;k<end;k++)attr.setW(k,-3-rest.x)
 attr.needsUpdate=true
 hub.position.y=rest.y*.728
 parts.sag=parts.r*min(.24,.081*c.flats)
 parts.tip=-c.pull*.036
 return true
}
function darken(c,parts,i){
 const bit=1<<i
 if(parts.failed&bit)return
 parts.failed|=bit
 c.lamps=parts.headlights.length===1?0:2-(parts.failed&1)-(parts.failed>>1&1)
 const [start,end]=parts.headlights[i]
 const {color,finish}=parts.mesh.geometry.attributes
 parts.bulbs??=[]
 parts.bulbs[i]=color.array.slice(start*3,end*3)
 for(let k=start;k<end;k++){
  color.setXYZ(k,.009,.012,.015)
  finish.setW(k,0)
 }
 color.needsUpdate=finish.needsUpdate=true
}
function strike(g,car,kind,contact,part,id=g.weapon,scale=1,player=true){
 const parts=car.model.userData.parts
 if(kind==='tire'){
  if(flatten(car,parts,part)){
   g.sound.fx('skid',.46)
   g.sound.fx('hit',.68)
   const p=contact.point
   g.fx.burst('smoke',p.x,p.y,p.z,.25)
  }
 }else{
  if(kind==='lamp'&&!(parts.failed&1<<part)){
   darken(car,parts,part)
   g.sound.fx('glass',.4)
   const p=contact.point
   g.fx.burst('glass',p.x,p.y,p.z,.32)
  }
  if(kind==='metal')dent(car,contact.point,.047)
  g.damage.hit(contact,false,id)
 }
 const amount=(brush[id]??.12)*scale
 hurtCar(g,car,amount*(kind==='metal'?1:kind==='glass'?.46:.27),player)
 car.swerve=1
 if(car.cop&&player)g.crime(.45)
}

// Include shared seams of the two curved windscreen halves. Floating point
// rounding at exactly the centre line can otherwise miss both triangles.
const edgeA=new V(),edgeB=new V(),pvec=new V(),qvec=new V(),delta=new V()
function paneContact(ray,a,b,c,target){
 edgeA.subVectors(b,a);edgeB.subVectors(c,a)
 pvec.crossVectors(ray.direction,edgeB)
 const det=edgeA.dot(pvec)
 if(abs(det)<1e-12)return false
 delta.subVectors(ray.origin,a)
 const u=delta.dot(pvec)/det
 if(u< -1e-8||u>1.00000001)return false
 qvec.crossVectors(delta,edgeA)
 const v=ray.direction.dot(qvec)/det
 if(v< -1e-8||u+v>1.00000001)return false
 const t=edgeB.dot(qvec)/det
 if(t<0)return false
 return ray.at(t,target)
}
export function makeAuto(g){
 const ray=new T.Ray(),local=new T.Ray(),inverse=new T.Matrix4(),norm=new T.Matrix3()
 const a=new V(),b=new V(),d=new V(),at=new V(),point=new V(),normal=new V(),center=new V()
 function trace(origin,dir,far=120,options={}){
  ray.set(origin,dir)
  let nearest=null,best=far
  function range(car,parts,mesh,chunk,pane=false){
   const {start,end,parent}=chunk,transform=pane?mesh.matrixWorld:parent.matrixWorld
   const offset=pane?identity:parent.userData.rest
   local.copy(ray).applyMatrix4(inverse.copy(transform).invert())
   local.origin.add(offset)
   if(chunk.box&&!local.intersectsBox(chunk.box))return
   const geom=mesh.geometry,index=geom.index.array,pos=geom.attributes.position.array
   let chosen=-1
   for(let k=start;k<end;k+=3){
    a.fromArray(pos,index[k]*3);b.fromArray(pos,index[k+1]*3);d.fromArray(pos,index[k+2]*3)
    if(!(pane?paneContact(local,a,b,d,at):local.intersectTriangle(a,b,d,false,at)))continue
    at.sub(offset).applyMatrix4(transform)
    const distance=at.distanceTo(origin)
    if(distance>=best||distance<.015)continue
    best=distance;chosen=index[k]
    point.copy(at)
    T.Triangle.getNormal(a,b,d,normal)
   }
   if(chosen<0)return
   normal.applyNormalMatrix(norm.getNormalMatrix(transform))
   if(normal.dot(dir)>0)normal.negate()
   const contact={point:point.clone(),normal:normal.clone(),parent,material:pane?'glass':'metal'}
   let kind=contact.material,part=-1
   if(pane){
    contact.pane=paneOf(car,chunk)
   }else if(chunk.wheel>=0){
    part=chunk.wheel;kind='tire'
   }else{
    part=parts.headlights.findIndex(([lo,hi])=>chosen>=lo&&chosen<hi)
    if(part>=0)kind='lamp'
   }
   nearest={car,distance:best,kind,part,contact,apply:(id,scale,player)=>strike(g,car,kind,contact,part,id,scale,player)}
  }
  for(const car of g.cars){
   if(!car.active||car===g.car&&!options.includeOwn||car.damage>=1)continue
   center.set(car.x,(car.y||0)+.89,car.z)
   const radius=car.type==='plane'||car.type==='heli'?6.8:4
   if(ray.distanceSqToPoint(center)>radius**2||center.distanceToSquared(origin)>(best+radius)**2)continue
   car.model.updateMatrixWorld(true)
   const parts=car.model.userData.parts
   if(!options.ignoreGlass)for(const p of parts.panes)if(!p.state?.broken&&!options.seen?.has(p.state))range(car,parts,p.mesh,p,true)
   for(const q of parts.groups??=partition(parts))range(car,parts,parts.mesh,q)
  }
  return nearest
 }
 function smash(c,side){
  const panes=c.model.userData.parts.panes,tag=side>0?'right-front':'left-front'
  breakPane(g,c,panes.find(q=>q.tag===tag)||panes[0])
 }
 function crash(c,speed,contact,forward=c.speed){
  if(speed<2)return
  const parts=c.model.userData.parts
  const s=sin(c.yaw),t=cos(c.yaw),a=c.speed<0?parts.L:-parts.L
  const point=contact||{x:c.x+s*a,z:c.z+t*a,y:(c.y||0)+.65}
  dent(c,point,min(1,speed*.036))
  if(speed<6||!parts.panes.length)return
  const dx=point.x-c.x,dz=point.z-c.z,u=dx*t-dz*s,v=dx*s+dz*t
  const end=v<0?'front':'rear',side=u<0?'left':'right'
  const first=abs(u)/parts.W>abs(v)/parts.L?side+'-'+end:end
  // Queue ejection until after the collision step has resolved both vehicles.
  if(speed>=28&&c===g.car&&forward>=20&&v<0&&parts.interior&&!g.inside&&!g.entry){
   const front=parts.panes.find(p=>p.tag==='front')
   if(front){
    breakPane(g,c,front)
    c.ejectSpeed=Math.max(speed,c.ejectSpeed||0)
   }
  }
  if(speed>12)breakPane(g,c,parts.panes.find(q=>q.tag===first)||parts.panes.find(q=>q.tag.startsWith(side))||parts.panes[0])
  for(const pane of parts.panes){
   if(speed>30||speed>21&&pane.tag.includes(first.includes('-')?side:first)||pane.state?.hits&&!pane.state.broken)breakPane(g,c,pane)
  }
 }
 function collide(c,b,x,z){
  const ca=c.speed,cb=b.speed
  const hit=resolvePair(g,c,b,x,z)
  if(!hit)return false
  if(hit.relative<2.4||c.hit>0&&b.hit>0)return true
  const {point,deltaA,deltaB}=hit
  const d=Math.hypot(point.x-g.player.x,point.z-g.player.z)
  for(const [v,dv] of [[c,deltaA],[b,deltaB]]){
   if(v.damage>=1)continue
   crash(v,min(42,dv*1.53),point,v===c?ca:cb)
   hurtCar(g,v,min(.65,dv*.014),c===g.car||b===g.car)
   v.hit=.32
  }
  if(d<64){
   g.sound.fx('crash',min(1,hit.relative/18)*(1-d/64))
   g.fx.burst('spark',point.x,point.y,point.z,min(1.6,hit.relative*.067))
  }
  if(g.car===c||g.car===b){
   g.shake=max(g.shake||0,min(.58,hit.relative*.016))
   if(c.cop||b.cop)g.crime(.67)
   else g.enforce?.crash(g.car===c?b:c,hit.relative,point)
   if(hit.relative>5)g.sound.fx('horn',.67)
  }
  return true
 }
 function rear(c){
  const p=c.model.userData.parts
  if(!p.lid||!c.active||abs(c.speed)>1.95||c.damage>=1)return null
  return {x:c.x+(p.L+.4)*sin(c.yaw),z:c.z+(p.L+.4)*cos(c.yaw)}
 }
 function trunk(c){
  if(!rear(c))return
  c.trunk=!c.trunk
  g.sound.fx(c.trunk?'exit':'enter',.72)
 }
 function update(c,dt){
  const parts=c.model.userData.parts
  afterContact(g,c,dt)
  parts.passenger=!!(g.car===c&&g.job?.step&&[0,8].includes(g.job.id)||c.cop&&!c.deployed)
  if(parts.boarding&&g.entry!==parts.boarding){
   parts.boarding=null
   for(const d of parts.doors)d.hinge.rotation.y=0
  }
  if(c.damage>=1&&!parts.destroyed){
   parts.destroyed=true
   crash(c,38);c.lamps=0
  }
  if(!parts.lid)return
  if(c.trunk&&(abs(c.speed)>2||c.damage>=1))c.trunk=false
  if(!c.trunk&&!parts.open)return
  let u=(parts.open||0)+(c.trunk?1:-1)*dt*1.87
  u=parts.open=min(1,max(0,u))
  parts.lid.rotation.x=-(parts.hatch?1.48:1.205)*u*u*(3-2*u)
 }
 function reset(c){
  const parts=c.model.userData.parts
  parts.restore()
  parts.passenger=false;parts.boarding=null
  for(const d of parts.doors)d.hinge.rotation.y=0
  c.ejectSpeed=0;parts.cabin=null;parts.unoccupied=false
  c.spin=c.side=c.sliding=0
  if(parts.groups||parts.destroyed||parts.panes.some(spec=>spec.state))g.damage?.clear(c.model)
  for(const spec of parts.panes){
   if(spec.backup){
    for(const span of spec.far?[spec,spec.far]:[spec]){
     const idx=span.mesh.geometry.index
     idx.array.set(span.backup,span.start);idx.needsUpdate=true;span.backup=null
    }
   }
   spec.state=null
  }
  const {finish,color}=parts.mesh.geometry.attributes
  if(parts.failed){
   parts.bulbs.forEach((saved,i)=>color.array.set(saved,3*parts.headlights[i][0]))
   color.needsUpdate=true;parts.bulbs=null
  }
  if(c.flats){
   for(const hub of parts.hubs){
    if(!hub.userData.rubber)continue
    const [start,end]=hub.userData.rubber
    for(let i=start;i<end;i++)finish.setW(i,0)
    hub.position.y=hub.userData.rest.y
   }
   finish.needsUpdate=true
  }
  if(parts.lid)parts.lid.rotation.x=0
  parts.failed=parts.sag=parts.tip=parts.open=0
  parts.destroyed=c.trunk=false
  c.flats=c.flatMask=c.pull=0;c.lamps=2
 }
 return {trace,crash,smash,rear,trunk,update,reset,dent,collide,breakPane:(c,spec)=>breakPane(g,c,spec),doorRoute:(c,out)=>doorRoute(g,c,out)}
}
