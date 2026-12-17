import * as T from './three.module.min.js'
import {hurtCar} from './world.js'
const V=T.Vector3,{min,max,abs,cos,sin,hypot}=Math
const clips=[0,0,12,28,6,30],sounds=['punch','bat','pistol','smg','shotgun','rifle'],loss=[32,55,44,24,94,49]
const up=new V(0,1,0),segment=new V(),center=new V(),impact=new V()
const ray=new T.Ray(),test=new T.Sphere()
// Low-cost pose-aware targets. A shot first checks the rig's current limb
// locations. Only a close miss under the reticle may use the assist radius.
function bodyContact(n,origin,dir,limit,assist=0){
 const r=n.model?.userData.rig
 if(!r||n.hp<=0||!n.active)return null
 center.set(n.x,(n.y||0)+.86,n.z)
 const d=center.distanceTo(origin)
 if(d>limit+2)return null
 ray.set(origin,dir)
 if(ray.distanceSqToPoint(center)>3.62)return null
 n.model.updateWorldMatrix(true,true)
 let best=limit,hit=null
 function ball(b,zone,x,y,z,radius){
  test.center.set(x,y,z).applyMatrix4(b.matrixWorld)
  test.radius=radius+assist
  if(!ray.intersectSphere(test,impact))return
  const depth=impact.distanceTo(origin)
  if(depth>=best)return
  if(assist){
   impact.sub(test.center).normalize().multiplyScalar(radius).add(test.center)
  }
  const side=(test.center.x-n.x)*cos(n.yaw)-(test.center.z-n.z)*sin(n.yaw)
  best=depth
  hit={point:impact.clone(),zone,side:side>=0?1:-1,distance:depth,target:n}
 }
 ball(r.head,'head',0,.12,-.01,.137)
 ball(r.spine,'torso',0,.338,0,.209)
 ball(r.spine,'torso',0,.163,0,.176)
 ball(r.hips,'torso',0,-.012,0,.187)
 for(const l of r.limbs){
  ball(l.arm,'arm',0,-.113,0,.117)
  ball(l.arm,'arm',0,-.241,0,.09)
  ball(l.elbow,'arm',0,-.091,0,.092)
  ball(l.elbow,'arm',0,-.23,0,.086)
  ball(l.hand,'arm',0,-.021,0,.062)
  for(let i=0;i<3;i++){
   ball(l.thigh,'leg',0,-.071-i*.14,0,.095)
   ball(l.knee,'leg',0,-.056-i*.132,0,.086)
  }
  ball(l.foot,'leg',0,-.033,-.05,.101)
 }
 return hit
}
const endpoint=h=>h?.point||h?.contact?.point
const actors=g=>{
 const room=g.space?.loaded?.room||g.inside?.room
 return room?.people?.length?g.people.concat(room.people):g.people
}
function select(g,origin,dir,limit,assist=false,options){
 let best=g.strike.trace(origin,dir,limit,options),depth=best?.distance||limit
 const wildlife=g.wildlife?.trace(origin,dir,depth)
 if(wildlife){best=wildlife;depth=wildlife.distance}
 for(const n of actors(g)){
  if(!n.active||n.hp<=0)continue
  let h=bodyContact(n,origin,dir,depth)
  if(!h&&assist){
   const pad=min(.17,.062+.0042*hypot(n.x-origin.x,n.z-origin.z))
   h=bodyContact(n,origin,dir,depth,pad)
  }
  if(h){best=h;depth=h.distance}
 }
 return best
}
function ribbons(scene){
 const capacity=18,items=[],stamp=new T.Object3D(),tone=new T.Color()
 const geo=new T.CylinderGeometry(.39,1,1,5,1,true)
 const line=new T.InstancedMesh(geo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),capacity)
 line.name='Short trails';line.frustumCulled=false;line.visible=false;line.renderOrder=5
 line.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(line)
 function put(origin,end,scale){
  if(items.length>=capacity)items.shift()
  items.push({origin:origin.clone(),end:end.clone(),age:0,scale,first:true})
 }
 function update(dt){
  let index=0
  for(let i=items.length-1;i>=0;i--){
   const o=items[i]
   if(!o.first)o.age+=dt
   o.first=false
   if(o.age>=.091){items.splice(i,1);continue}
   const t=o.age/.091,ds=segment.subVectors(o.end,o.origin),distance=ds.length()
   if(distance<.015)continue
   const a=t*t*.971,b=.99
   stamp.position.copy(o.origin).addScaledVector(ds,.5*(a+b))
   stamp.quaternion.setFromUnitVectors(up,ds.normalize())
   stamp.scale.set(.0082*o.scale,distance*(b-a),.0082*o.scale)
   stamp.updateMatrix();line.setMatrixAt(index,stamp.matrix)
   line.setColorAt(index++,tone.setRGB(4.67,2.51,.84).multiplyScalar((1-t)**2))
  }
  line.visible=!!index;line.count=index
  if(index){line.instanceMatrix.needsUpdate=true;line.instanceColor.needsUpdate=true}
 }
 return {put,update}
}
export function reactToHit(g,n,hit,amount,scale=1){
 const y=(n.y||0)+1.17
 const point=hit?.point||new V(n.x,y,n.z)
 const direction=hit?.direction||new V(-sin(g.yaw),0,-cos(g.yaw))
 const zone=hit?.zone||'torso',side=hit?.side||1
 const velocity=direction.clone().multiplyScalar(min(6,.69+amount*.062))
 n.lastImpact={point:point.clone(),velocity,vx:velocity.x,vy:velocity.y,vz:velocity.z,zone,side,time:g.t}
 if(n.model)n.model.userData.flinch={zone,side}
 if(g.blood)g.fx.burst('blood',point.x,point.y,point.z,scale,0,n.y||0)
}
export function makeCombat(g){
 const pending=[],trails=ribbons(g.scene),flash=new V()
 const p=g.player
 function shoot(id){
  const data=p.model.userData
  data.camera=g.camera
  if(id<2){pending.push({id,who:p,time:g.t+.195});return}
  data.kick=1
  pending.push({id,who:p,time:g.t})
 }
 function melee(who,amount=6){
  if(pending.some(e=>e.who===who&&e.id<2))return
  pending.push({id:0,who,time:g.t+.195,amount})
 }
 function npc(who,willHit,amount,opponent=null){
  const data=who.model.userData,id=who.weapon||2
  if((data.reloading||0)>g.t||who.hp<=0||who.down>0)return false
  if(who.heldId!==id){who.rounds=clips[id];who.heldId=id}
  if(!who.rounds){
   data.reloading=g.t+1.27;who.rounds=clips[id]
   g.sound.fx('reload',.42);return false
  }
  data.firedUntil=g.t+.153;data.kick=1
  who.rounds--
  pending.push({id,who,time:g.t,willHit,amount,opponent})
  return true
 }
 function contact(e){
  const {who,id,amount}=e,player=who===p
  const w=id===1?1.94:player?1.42:1.746
  const org=new V(who.x,(who.y||0)+1.24,who.z)
  const f=new V(-sin(who.yaw),0,-cos(who.yaw))
  const hard=g.strike.trace(org,f,w)
  const near=hard?.distance??w
  let best=near,actor=null
  for(const n of player?actors(g):[p]){
   if(player&&(!n.active||n.hp<=0))continue
   const dx=n.x-who.x,dz=n.z-who.z,d=hypot(dx,dz)
   if(d>best||abs((n.y||0)-(who.y||0))>1.25||dx*f.x+dz*f.z<d*.51)continue
   best=d;actor=n
  }
  g.sound.fx(sounds[id],player?1:.7)
  if(actor){
   const q=new V(actor.x,(actor.y||0)+1.24,actor.z).addScaledVector(f,-.17)
   const info={point:q,zone:'torso',direction:f,side:1}
   if(player){g.hit(actor,loss[id],info);g.confirm=.19}
   else if(!g.car)g.hurt(amount,info)
  }else if(player&&hard){
   hard.apply(id)
   if(hard.pane||hard.contact?.pane)g.crime(.29)
   g.confirm=.12
  }
 }
 function cast(e){
  const {who,id,willHit,amount,opponent}=e,player=who===p,cabin=player&&!!g.car
  if(opponent&&(!opponent.active||opponent.hp<=0))return
  const state=cabin?g.cabinState?.():who.model.userData.holdState?.()
  if(!state?.muzzle||state.id!==id)return
  const {muzzle:from,eject}=state
  const origin=cabin?state.origin||from:from
  const before=g.space?.loaded
  const options={includeOwn:!!g.car,seen:new Set()}
  let hit,direction,end,close,range
  if(player){
   const aim=g.camera.getWorldDirection(new V())
   if(cabin){
    // Use the cabin pivot, including the local vehicle, even if part of the
    // animated item crosses the opening during a quick look to the side.
    direction=state.direction?.clone()||aim
    end=origin.clone().addScaledVector(direction,120);range=120
   }else{
    const camera=g.camera.position.clone()
    close=select(g,camera,aim,120,true,{ignoreGlass:true})
    end=endpoint(close)?.clone()||camera.addScaledVector(aim,120)
    direction=end.clone().sub(origin).normalize()
    range=end.distanceTo(origin)+.18
    if(direction.dot(aim)<=.16){
     direction.copy(aim);hit=close
    }
   }
  }else{
   end=opponent?new V(opponent.x,(opponent.y||0)+1.22,opponent.z):g.car&&g.cabinState?.()?.origin||new V(p.x,p.y+(g.crouch?.74:1.22),p.z)
   if(!willHit){end.x+=cos(who.yaw)*1.12;end.z-=sin(who.yaw)*1.12;end.y+=.56}
   direction=end.clone().sub(origin).normalize()
   range=end.distanceTo(origin)
  }
  // All intersections use the same origin and direction. A per-event set
  // avoids immediately re-hitting a cracked pane, including its back face.
  // Only the visible effect starts at the socket in the cabin view.
  let factor=1
  function advance(a,v,d,targets){
   for(let layer=0;layer<12;layer++){
    const h=targets?select(g,a,v,d,false,options):g.strike.trace(a,v,d,options)
    const pane=h?.pane||h?.contact?.pane
    if(!pane||options.seen.has(pane))return h
    options.seen.add(pane)
    h.apply(id,factor,player)
    options.focused=true
    factor*=.88
   }
   return null
  }
  // At very close range a hand may already be outside the window. Check
  // the short animation offset as well so the actor can't bypass a pane.
  if(!cabin){
   const chest=new V(who.x,(who.y||0)+(player&&g.crouch?.79:1.28),who.z)
   const toHand=origin.clone().sub(chest),len=toHand.length()
   if(len>.02&&len<1.75)hit=advance(chest,toHand.multiplyScalar(1/len),len,false)||hit
  }
  if(!hit)hit=advance(origin,direction,range,player)||close
  if(player&&before!==g.space?.loaded&&g.unseenUntil>g.t&&g.lastAlert===g.t)g.crime(.42)
  const size=id===4?1.37:id===2?.86:1
  if(player){flash.copy(from);g.muzzle=.073}
  g.fx.burst('muzzle',from.x,from.y,from.z,size)
  g.fx.burst('shell',eject.x,eject.y,eject.z,size*1.18,who.yaw,who.y||0)
  g.sound.fx(sounds[id],player?1:max(.12,.74-hypot(who.x-p.x,who.z-p.z)/72))
  const point=endpoint(hit)||end
  trails.put(from,point,size)
  if(player){
   if(hit?.target)g.hit(hit.target,loss[id]*factor,{...hit,direction})
   else hit?.apply(id,factor,true)
   if(hit||options.seen.size)g.confirm=hit?.target?.19:.13
   g.pitch=max(-.82,min(1.13,g.pitch-(id===4?.046:.012)))
  }else if(hit)hit.apply(id,factor,false)
  else if(willHit&&opponent){
   // A faction-to-faction contact is never a crime attributed to the player.
   opponent.hp-=amount*factor;opponent.hit=.22
   reactToHit(g,opponent,{point:end,zone:'torso',direction},amount*factor,.52)
  }else if(willHit){
   if(g.car&&!options.seen.size&&!g.car.model?.userData.parts?.interior)hurtCar(g,g.car,.066)
   else g.hurt(amount*factor,{point:end,zone:'torso',direction,side:Math.sign(direction.x)||1})
  }
 }
 function update(dt){
  for(let j=pending.length-1;j>=0;j--){
   const e=pending[j],n=e.who
   if(g.t+1e-7<e.time)continue
   pending.splice(j,1)
   if(g.death||g.ragdolls?.has(n)||n===p&&(g.weapon!==e.id||g.entry||g.car&&(e.id<2||!g.cabinState)||g.travel||g.ride||g.rest)||n!==p&&(!n.active||n.hp<=0||n.down>0))continue
   if(e.id<2)contact(e)
   else cast(e)
  }
  trails.update(dt)
 }
 return {shoot,melee,npc,update,flash}
}

