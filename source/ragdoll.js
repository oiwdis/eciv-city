import * as T from './three.module.min.js'
import {street} from './ground.js'
import {World,Body,Box,Sphere,Plane,Vec3,Quaternion,HingeConstraint,ConeTwistConstraint,RotationalEquation,Material,ContactMaterial} from './cannon-es.js'

const {abs,min,max,hypot,sin,cos,PI}=Math
const V=T.Vector3,Q=T.Quaternion,axis=new V(0,1,0)
const clamp=(x,a,b)=>min(b,max(a,x))
const ease=t=>t*t*(3-2*t)
const step=1/120
const skin=new Material(),enamel=new Material()
const unit=(x,y,z)=>new Vec3(x,y,z).unit()
const box=(x,y,z)=>new Box(new Vec3(x*.5,y*.5,z*.5))
const quat=(x=0,y=0,z=0)=>new Q().setFromEuler(new T.Euler(x,y,z))
const vec=v=>new Vec3(v.x,v.y,v.z)

// Retain the two free rotations of a socket, but only one in knees/elbows.
// A unilateral aperture around the midpoint limits the hinge to [lo,hi].
class Flexion extends HingeConstraint{
 constructor(a,b,options,lo,hi){
  super(a,b,{...options,axisA:new Vec3(1,0,0),axisB:new Vec3(1,0,0)})
  const mid=(lo+hi)*.5
  this.rest=new Vec3(0,-cos(mid),-sin(mid))
  this.down=new Vec3(0,-1,0)
  this.cap=new RotationalEquation(a,b);this.cap.maxAngle=(hi-lo)*.5
  this.cap.minForce=-850;this.cap.maxForce=0
  this.equations.push(this.cap)
 }
 update(){
  super.update()
  this.bodyA.vectorToWorldFrame(this.rest,this.cap.axisA)
  this.bodyB.vectorToWorldFrame(this.down,this.cap.axisB)
 }
}

function surroundings(r){
 const {world,room,floor}=r
 const x=r.origin.x,z=r.origin.z,range=14
 if(!r.ground){
  r.ground=new Body({shape:new Plane(),position:new Vec3(0,floor,0),collisionFilterMask:2})
  r.ground.quaternion.setFromAxisAngle(new Vec3(1,0,0),-PI/2)
  world.addBody(r.ground)
 }else if(room||max(abs(x-r.anchorX),abs(z-r.anchorZ))<8)return
 // Recenter the obstacle set after a long slide or a secondary collision.
 // This also bounds broadphase cost on a high-speed initial throw.
 r.anchorX=x;r.anchorZ=z
 for(const b of r.obstacles)world.removeBody(b)
 r.obstacles.length=0
 const add=b=>{
  const l=max(x-range,b.x-b.w*.5),a=min(x+range,b.x+b.w*.5)
  const t=max(z-range,b.z-b.d*.5),d=min(z+range,b.z+b.d*.5)
  if(b.dead||!(a>l&&d>t&&b.h>.09))return
  const h=min(16,b.h)
  const body=new Body({shape:box(a-l,h,d-t),position:new Vec3((l+a)/2,(room?floor:0)+h*.5,(t+d)/2),collisionFilterMask:2})
  world.addBody(body)
  r.obstacles.push(body)
 }
 if(room){
  for(const b of room.colliders||[])add(b)
  const a=room.a,w=a.s?a.d:a.w,d=a.s?a.w:a.d
  for(const s of [-1,1]){
   add({x:a.x+s*w*.5,z:a.z,w:.29,d,h:room.roof?1.1:4})
   add({x:a.x,z:a.z+s*d*.5,w,d:.29,h:room.roof?1.1:4})
  }
 }else {
  for(const b of r.city?.boxes||[])add(b)
  for(const b of r.city?.fabric?.props||[])if(!b.dead){
   if(b.kind==='palm')add({...b.foot,w:.43,d:.43,h:6})
   else add(b)
  }
 }
}

// All cars are kinematic in a local ragdoll world. Nearby secondary vehicles
// enter the set on approach, including cars that were moving away initially.
function chassis(r,c,primary=false){
 if(!c||c.type==='boat')return
 const shape=c.model?.userData.parts
 const sport=c.type==='sport',van=c.type==='van',pickup=c.type==='pickup',bike=c.type==='bike'
 const L=shape?.L||(bike?1.07:2.32),W=2*(shape?.W||(bike?.34:.96))
 const belt=sport?.823:van||pickup?1.12:.94
 const roof=shape?.H||(sport?1.28:van?2.13:pickup?1.84:1.47)
 const b=new Body({type:Body.KINEMATIC,collisionFilterMask:2,material:enamel})
 b.addShape(box(W*.98,belt-.14,2*L-.064),new Vec3(0,(belt+.14)*.5,0))
 if(!bike){
  const end=van?L-.16:pickup?.59:sport?.7:L*.45,front=van?-1.08:-.39
  const run=van?.52:.79
  b.addShape(box(W*.85,roof-belt+.04,end-front),new Vec3(0,(belt+roof)*.5-.02,(end+front)*.5))
  const rake=new Quaternion()
  rake.setFromAxisAngle(new Vec3(1,0,0),-Math.atan2(roof-belt,run))
  b.addShape(box(W*.84,.093,hypot(roof-belt,run)),new Vec3(0,(belt+roof)*.5-.04,front-run*.5),rake)
 }
 // Place the physical proxy at the start of the same swept segment. Starting
 // at the rendered transform can put a fast bumper metres beyond its contact.
 const real=Number.isFinite(c.fromX+c.fromZ)&&hypot(c.x-c.fromX,c.z-c.fromZ)<3
 b.position.set(real?c.fromX:c.x,c.y??r.floor,real?c.fromZ:c.z)
 b.quaternion.setFromAxisAngle(up,c.fromYaw??c.yaw)
 r.world.addBody(b)
 r.vehicles.set(c,b)
 if(!primary)return
 r.chassis=b
 const dx=r.n.x-b.position.x,dz=r.n.z-b.position.z,s=sin(c.yaw),a=cos(c.yaw)
 const u=dx*a-dz*s,v=dx*s+dz*a
 if(abs(v)/L>abs(u)*2/W&&r.speed>3.3){
  const sign=Math.sign(u)||Math.sign((r.n.i||0)%2-.5)
  const kick=sign*clamp(r.speed*.16,1.46,2.35)*(1-min(1,abs(u)))
  r.shear={x:kick*a,z:-kick*s}
  r.roll={x:sign*a,z:-sign*s}
 }
}
const up=new Vec3(0,1,0)
function sweep(r,dt){
 const {vehicles,origin,room}=r
 for(const c of r.cars){
  if(!c.active||c.type==='boat'||vehicles.has(c)||c.indoorId!==room?.b?.id)continue
  if(abs(c.x-origin.x)>7||abs(c.z-origin.z)>7)continue
  chassis(r,c)
 }
 for(const [c,b] of vehicles){
  const dx=c.x-b.position.x,dz=c.z-b.position.z
  if(c.active===false||c.indoorId!==room?.b?.id||hypot(dx,dz)>7||abs(c.x-origin.x)>9||abs(c.z-origin.z)>9){
   r.world.removeBody(b);vehicles.delete(c)
   if(b===r.chassis)r.chassis=null
   continue
  }
  // Include the unsimulated remainder. Advancing only the render delta when
  // it spans a fractional number of ticks can make the car outrun the proxy.
  const rate=min(1/max(.0001,dt),58/max(.01,hypot(dx,dz)))
  b.velocity.set(dx*rate,clamp(((c.y??r.floor)-b.position.y)*rate,-12,12),dz*rate)
  const yaw=c.yaw-2*Math.atan2(b.quaternion.y,b.quaternion.w)
  b.angularVelocity.y=clamp(Math.atan2(sin(yaw),cos(yaw))*rate,-5,5)
 }
}

// Split each fixed tick by relative travel, including the arc swept by the
// ends of spinning limbs. Contact equations and joints share one time base.
function slices(r){
 let travel=0
 for(const {body:b} of r.parts){
  if(b.sleepState===Body.SLEEPING)continue
  const v=b.velocity
  let v2=v.lengthSquared()
  for(const c of r.vehicles.values()){
   if(abs(c.position.x-b.position.x)>4||abs(c.position.z-b.position.z)>4)continue
   v2=max(v2,v.distanceSquared(c.velocity))
  }
  travel=max(travel,Math.sqrt(v2)+b.angularVelocity.length()*b.boundingRadius)
 }
 const count=clamp(Math.ceil(travel*step/.074),1,10)
 if(r.subdivision!==count){
  for(const c of r.world.constraints)for(const eq of c.equations)
   eq.setSpookParams(1.2e6,4,step/count)
  r.subdivision=count
 }
 return count
}

function assemble(g,n,options){
 const model=n.model,rig=model.userData.rig,{hips,spine,head,limbs,mesh}=rig
 const parent=model.parent
 const room=g.inside&&(n===g.player||g.inside.room?.root===parent||n.saga&&n.place===g.inside)?g.inside:null
 const world=new World({gravity:new Vec3(0,-9.81,0),allowSleep:true})
 world.solver.iterations=11;world.solver.tolerance=.001
 Object.assign(world.defaultContactMaterial,{friction:.63,restitution:.073,
   contactEquationStiffness:1.4e6,contactEquationRelaxation:4})
 const vx=clamp(options.vx||0,-24,24),vz=clamp(options.vz||0,-24,24),vy=clamp(options.vy||0,-21,12)
 const speed=hypot(vx,vz),duration=max(.82,options.duration??2.5)
 model.updateWorldMatrix(true,true)
 const parentQ=parent?.getWorldQuaternion(new Q())||new Q()
 const yaw=n.yaw||0,rootQ=parentQ.clone().multiply(new Q().setFromAxisAngle(axis,yaw))
 const height=room?.a.y??max(options.floor||0,mesh.position.y||0)
 const origin=new V(n.x,options.wake?height:max(height,(n.y||0)+(room?0:mesh.position.y)),n.z)
 const r={n,rig,model,parent,world,room,recover:options.recover,floor:height,parentQ,rootQ,origin,yaw,speed,
  parts:[],time:0,delay:0,asleep:0,dead:options.dead??n.hp<=0,duration,
  rise:min(.86,duration*.42),floorTouch:false,carTouch:false,limit:duration+2.22}
 world.addContactMaterial(new ContactMaterial(skin,enamel,{friction:.1,restitution:.043,contactEquationRelaxation:4}))
 r.cars=g.cars||[];r.vehicles=new Map();r.subdivision=1
 r.obstacles=[];r.city=g.city
 surroundings(r);chassis(r,options.car,true)
 const S=mesh.scale
 // Body centres are offset from the corresponding pivot bones. The original
 // bone lengths and per-character proportions survive the switch to physics.
 function add(joint,parent,kg,size,offset,range,tuck,weight){
  const q=parent?parent.q.clone():rootQ.clone()
  const jointAt=parent?joint.position.clone().multiply(S).applyQuaternion(q).add(parent.jointAt):
    hips.position.clone().multiply(S).applyQuaternion(q).add(origin)
  q.multiply(joint.quaternion).normalize()
  const center=new V(...offset).multiply(S),where=center.clone().applyQuaternion(q).add(jointAt)
  const shape=typeof size==='number'?new Sphere(size*S.y):box(size[0]*S.x,size[1]*S.y,size[2]*S.z)
  const body=new Body({mass:kg,shape,material:skin,position:vec(where),quaternion:new Quaternion(q.x,q.y,q.z,q.w),
    angularDamping:.77,linearDamping:.155,collisionFilterGroup:2,sleepSpeedLimit:.22,sleepTimeLimit:.44})
  const side=jointAt.x-n.x,spin=clamp(2.2+speed*.42,2,7)
  const norm=max(speed,.01)
  const sx=speed>.15?vz/norm:cos(yaw),sz=speed>.15?-vx/norm:-sin(yaw)
  if(!options.wake)body.angularVelocity.set(sx*spin*(weight-.36),side*1.92,sz*spin*(weight-.36)+.48)
  const gain=car&&speed>5?1+(weight-1)*.7:weight
  body.velocity.set(vx*gain+(r.shear?.x||0),vy*(.92+weight*.08),vz*gain+(r.shear?.z||0))
  world.addBody(body)
  const segment={joint,body,parent,q,jointAt,center,offset:new V(...offset),size,tuck:quat(...tuck),local:new Q(),neutral:new Q()}
  r.parts.push(segment)
  if(parent){
   const jointPos=vec(jointAt)
   const opts={pivotA:parent.body.pointToLocalFrame(jointPos),pivotB:body.pointToLocalFrame(jointPos),
    collideConnected:false,maxForce:38000}
   let constraint
   if(range.length===2)constraint=new Flexion(parent.body,body,opts,...range)
   else{
    const [cone,twist,axisA=unit(0,1,0),axisB=axisA]=range
    constraint=new ConeTwistConstraint(parent.body,body,{...opts,angle:cone,twistAngle:twist,axisA,axisB})
   }
   for(const equation of constraint.equations)equation.setSpookParams(1.2e6,4,step)
   world.addConstraint(constraint)
  }
  return segment
 }
 const car=!!options.car,down=unit(0,-1,0)
 const pelvis=add(hips,null,11,[.342,.207,.265],[0,.001,0],null,[.09,0,.078],1)
 const chest=add(spine,pelvis,25,[.389,.47,.302],[0,.24,-.007],[.55,.61,unit(0,1,0)],[-.672,.032,.047],car?.85:1.19)
 add(head,chest,4.95,.136,[0,.14,-.016],[.54,.96,unit(0,1,0)],[.39,.11,-.077],car?.74:1.12)
 for(const {s,arm,elbow,hand,thigh,knee,foot} of limbs){
  const upper=add(arm,chest,2.41,[.143,.275,.142],[0,-.14,0],
    [1.44,1.6,unit(.54*s,-.71,-.6),down],[.46,s*.18,s*.34],.87)
  const fore=add(elbow,upper,1.62,[.1,.285,.11],[0,-.145,0],[-.025,2.4],[s===1?.58:1.09],.75)
  add(hand,fore,.56,.069,[0,-.066,0],[.72,.89,down],[-.46,.12*s,.03*s],.74)
  const leg=add(thigh,pelvis,8.21,[.171,.405,.178],[0,-.199,-.009],
    [.93,.83,unit(.13*s,-.88,-.43),down],[s===1?1.28:.45,0,s*.175],car?1.17:.78)
  const shin=add(knee,leg,3.62,[.13,.391,.149],[0,-.193,.008],[-2.42,.018],[s===1?-1.61:-2.04],car?1.22:.65)
  add(foot,shin,1.08,[.151,.137,.281],[0,-.022,-.056],[-.62,.52],[s===1?.29:.91],car?1.21:.58)
 }
 // Localized contacts also rotate the struck link about its centre of mass.
 if(options.point&&options.zone){
  const side=limbs[options.side>0?1:0]
  const bone=({head,arm:side.arm,leg:side.thigh})[options.zone]||spine
  const part=r.parts.find(p=>p.joint===bone)
  const arm=vec(options.point).vsub(part.body.position)
  if(arm.length()>.19)arm.scale(.19/arm.length(),arm)
  part.body.applyImpulse(new Vec3(vx,vy,vz).scale(part.body.mass*.39),arm)
 }
 return r
}


// The fixed tick keeps contacts independent of the render rate. Dynamics
// retire once a body is settled. The last local bone transforms remain valid
// even after the solver and all collision shapes have been released.
function freeze(r){
 r.world=null;r.chassis=null;r.ground=null;r.vehicles.clear()
 r.bounds=r.obstacles.map(b=>({position:b.position,extent:b.shapes[0].halfExtents}))
 r.obstacles.length=0
 for(const part of r.parts)part.body=null
}
const tmp=new V(),inverse=new Q()
function advance(r,dt){
 if(!r.world)return
 const {world,parts}=r
 surroundings(r)
 if(!r.room&&r.city){
  r.floor=street(r.origin.x,r.origin.z)
  r.ground.position.y=r.floor
  r.ground.aabbNeedsUpdate=true
 }
 r.delay=min(.1,r.delay+dt)
 const steps=Math.floor((r.delay+1e-8)/step)
 sweep(r,r.delay)
 for(let i=0;i<steps;i++){
  const count=slices(r)
  r.delay-=step
  let onCar=false
  for(let j=0;j<count;j++){
   world.step(step/count)
   for(const c of world.contacts){
    if(c.bi===r.chassis||c.bj===r.chassis)r.carTouch=onCar=true
    else if(c.bi.material===enamel||c.bj.material===enamel)r.secondaryTouch=true
    if(c.bi.shapes[0] instanceof Plane||c.bj.shapes[0] instanceof Plane)r.floorTouch=true
   }
  }
  // Approximate the lateral slope of the curved fenders on the box
  // proxy. Only apply the roll-off force during actual hood contact.
  if(onCar&&r.roll&&r.time>.19&&r.chassis.velocity.lengthSquared()>6){
   const v=parts[0].body.velocity,w=r.chassis.velocity
   const lateral=(v.x-w.x)*r.roll.x+(v.z-w.z)*r.roll.z
   const roll=clamp((3.05-lateral)*4,0,r.time<.78?6.8:12.2)
   for(const {body} of parts){
    body.velocity.x+=r.roll.x*roll*step
    body.velocity.z+=r.roll.z*roll*step
   }
  }
 }
 let rest=true
 for(const p of parts){
  const body=p.body
  if(body.velocity.lengthSquared()>.044||body.angularVelocity.lengthSquared()>.165)rest=false
  p.q.copy(body.quaternion).normalize()
  p.local.copy(inverse.copy(p.parent?.q||r.rootQ).invert()).multiply(p.q).normalize()
 }
 const hips=parts[0]
 r.origin.copy(hips.body.position).sub(tmp.copy(hips.center).applyQuaternion(hips.q))
 // Isolate any non-finite state so a single solver failure cannot corrupt
 // the player, traffic pool, camera, or save.
 if(!Number.isFinite(r.origin.x+r.origin.y+r.origin.z))return false
 r.asleep=rest?r.asleep+dt:0
 if(!r.dead&&r.time>=r.duration-r.rise){
  // Do not begin the kneel while still airborne or sliding at speed.
  if(r.duration<r.limit&&(!r.floorTouch||r.origin.y-r.floor>.5||hips.body.velocity.lengthSquared()>6)){
   r.duration+=dt
  }else freeze(r)
 }
 if(r.asleep>.23||r.time>5.5)freeze(r)
 return true
}

// Physics solves the segments separately. Skinning rebuilds a perfectly
// connected chain, so a residual joint error close to a wall can appear as
// visible clipping even if all the simulated bodies stayed on the near side.
const point=new V()
function wallClearance(r,world,scale,hipY){
 for(const b of r.bounds||r.obstacles){
  const box=b.extent||b.shapes[0].halfExtents
  const x=world.x-b.position.x,z=world.z-b.position.z
  const dx=abs(x)-box.x,dz=abs(z)-box.z
  if(dx>1.35||dz>1.35||hipY>b.position.y+box.y+1.35)continue
  const alongX=dx>dz,direction=Math.sign(alongX?x:z)
  let offset=0
  for(const part of r.parts){
   point.copy(part.offset).applyQuaternion(part.q).add(part.jointAt).multiply(scale).applyQuaternion(r.rootQ)
   const radius=typeof part.size==='number'?part.size:Math.min(part.size[0],part.size[2])*.48
   if(hipY+point.y>b.position.y+box.y+radius)continue
   if(alongX){
    if(abs(z+point.z)>box.z+radius)continue
    offset=max(offset,radius-dx-direction*point.x)
   }else{
    if(abs(x+point.x)>box.x+radius)continue
    offset=max(offset,radius-dz-direction*point.z)
   }
  }
  if(offset>0&&offset<.39){
   if(alongX)world.x+=direction*offset
   else world.z+=direction*offset
  }
 }
}
function bind(r){
 const {n,model,rig,origin,room}=r,{hips,mesh,far,shadow}=rig
 model.rotation.set(0,r.yaw,0)
 mesh.position.y=0;if(far)far.position.y=0
 let y=max(.085,(origin.y-r.floor)/mesh.scale.y)
 const u=r.dead?0:clamp((r.time-r.duration+r.rise)/r.rise,0,1)
 const fold=ease(min(1,u/.48)),stand=ease(max(0,(u-.48)/.52))
 // Roll from the last simulated orientation, tuck one knee and brace an
 // arm, then shift weight onto both feet as the torso extends.
 y+=(.534-y)*fold
 y+=(.933-y)*stand
 let base=0
 for(const part of r.parts){
  const q=part.joint.quaternion
  q.copy(part.local)
  if(u)q.slerp(part.tuck,fold).slerp(part.neutral,stand)
  {
   // Estimate the lowest oriented corner of each link in the rendered pose.
   // Keep the feet, knees and supporting hand from crossing the floor.
   const {parent,jointAt,size}=part
   if(parent){
    part.q.multiplyQuaternions(parent.q,q)
    jointAt.copy(part.joint.position).applyQuaternion(parent.q).add(parent.jointAt)
   }else{
    part.q.copy(q);jointAt.set(0,0,0)
   }
   const {x,y,z,w}=part.q
   const low=typeof size==='number'?size:
    abs(x*y+w*z)*size[0]+abs(.5-x*x-z*z)*size[1]+abs(y*z-w*x)*size[2]
   base=max(base,low-jointAt.y-tmp.copy(part.offset).applyQuaternion(part.q).y)
  }
 }
 hips.position.set(0,max(y,base),0)
 const world=tmp.set(origin.x,r.floor,origin.z)
 if(fold&&r.recover){
  const end=r.exit??=r.recover(world)||{x:world.x,z:world.z}
  const blend=ease(u)
  world.x+=(end.x-world.x)*blend;world.z+=(end.z-world.z)*blend
 }
 wallClearance(r,world,mesh.scale,r.floor+hips.position.y*mesh.scale.y)
 n.x=world.x;n.z=world.z
 if(r.parent)r.parent.worldToLocal(world)
 if(room&&n.localX!==undefined){n.localX=world.x;n.localZ=world.z}
 model.position.copy(world)
 if(shadow){
  shadow.visible=true
  shadow.position.y=.021
  shadow.scale.z=1.04+1.08*(1-fold)*clamp(2.2-y*2,0,1)
 }
}
function restore(r){
 const m=r.model,{hips,mesh,far,shadow}=r.rig
 for(const part of r.parts)part.joint.quaternion.identity()
 hips.position.set(0,.93,0)
 mesh.position.y=0;if(far)far.position.y=0
 if(shadow){shadow.scale.z=1.04;shadow.position.y=.02}
 // Reset the procedural animator before this same skin is reused by the pool.
 m.userData.pose('idle',0,0,1,.12,0,false)
}

export function makeRagdolls(g){
 const active=new Map()
 function clear(n){
  const r=active.get(n)
  if(!r)return
  active.delete(n);restore(r)
 }
 function start(n,options={}){
  if(!n?.model?.userData.rig)return false
  n.model.userData.holster?.()
  const prior=active.get(n)
  if(prior){
   if(options.dead||n.hp<=0)prior.dead=true
   if(prior.world){
    for(const p of prior.parts){
     p.body.wakeUp()
     p.body.velocity.x+=clamp(options.vx||0,-12,12)*.58
     p.body.velocity.y+=clamp(options.vy||0,-8,8)*.58
     p.body.velocity.z+=clamp(options.vz||0,-12,12)*.58
    }
    prior.asleep=0
    if(options.car&&!prior.vehicles.has(options.car))chassis(prior,options.car,true)
    return true
   }
   active.delete(n)
  }
  // Keep a bounded number of expensive, active solvers in a pile-up. The
  // remaining shells continue using their final pose and recovery clocks.
  let count=0,oldest
  for(const r of active.values())if(r.world){
   count++
   if(!oldest||r.time>oldest.time)oldest=r
  }
  if(count>=6&&oldest)freeze(oldest)
  const r=assemble(g,n,options)
  for(const p of r.parts)p.local.copy(p.joint.quaternion)
  // Capture a neutral standing target with the procedural rig's own
  // proportions, then restore the incoming pose until the first fixed step.
  const hipPos=r.rig.hips.position.clone()
  for(const p of r.parts)p.joint.quaternion.identity()
  n.model.userData.pose('idle',0,0,1,.12,0,false)
  for(const p of r.parts){
   p.neutral.copy(p.joint.quaternion)
   p.joint.quaternion.copy(p.local)
  }
  r.rig.hips.position.copy(hipPos)
  active.set(n,r)
  return true
 }
 function wake(n){
  const r=active.get(n)
  if(!r||r.world)return
  start(n,{wake:true,floor:r.floor,dead:r.dead,duration:1.65})
 }
 function update(dt){
  for(const [n,r] of active){
   if(n.active===false||n.model!==r.model||r.model.parent!==r.parent||
      (r.room&&g.inside!==r.room)||hypot(n.x-r.origin.x,n.z-r.origin.z)>4.6){
    clear(n);continue
   }
   r.time+=dt
   if(n.hp<=0)r.dead=true
   if(advance(r,dt)===false){clear(n);continue}
   bind(r)
   if(!r.dead&&r.time>=r.duration)clear(n)
  }
 }
 function state(n){
  const r=active.get(n)
  return r&&{age:r.time,simulating:!!r.world,parts:r.parts.length,floorTouch:r.floorTouch,
    carTouch:r.carTouch,secondaryTouch:!!r.secondaryTouch,dead:r.dead,hipY:r.origin.y,velocity:r.world?r.parts[0].body.velocity.length():0}
 }
 return {start,update,has:n=>active.has(n),wake,clear,state}
}

