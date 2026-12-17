import {observer,unseen} from './reports.js'
import {marine,airborne} from './motors.js'
// Broad phase is bounded by the live vehicle and pedestrian pools. Use meters and seconds.
const {sin,cos,abs,min,max,hypot,sign}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
export function size(c){
 const parts=c.model?.userData.parts
 return [c.type==='bike'?.34:parts?.W||.96,c.type==='bike'?1.07:parts?.L||2.32]
}
export function inVehicle(c,x,z,r=.26){
 const bound=(airborne(c)?5.1:3.5)+Math.max(0,r-.26)
 if(abs(x-c.x)>bound||abs(z-c.z)>bound)return false
 const [w,l]=size(c),s=sin(c.yaw),t=cos(c.yaw),a=x-c.x,b=z-c.z
 return abs(a*t-b*s)<w+r&&abs(a*s+b*t)<l+r
}
export function blockedCar(g,x,z,indoor,r=.25){
 for(const c of g.cars){
  if(!c.active||marine(c))continue
  if(indoor!==undefined&&g.inside?.roof){
   if(c.landedRoof!==g.inside.b)continue
  }else if(c.indoorId!==indoor||airborne(c)&&c.y>=1.85)continue
  if(inVehicle(c,x,z,r))return c
 }
}
export function beginCars(g){
 for(const c of g.cars){c.fromX=c.x;c.fromZ=c.z;c.fromSpeed=c.speed;c.fromYaw=c.yaw}
}
// Intersect the segment traced by an upright capsule in the vehicle's current local frame.
// The final corner test rounds the extended bumper, particularly important on a bike.
export function sweep(c,n,dx,dz){
 const [w,l]=size(c),s=sin(c.yaw),t=cos(c.yaw),r=.245
 const ax=n.x-c.fromX,az=n.z-c.fromZ
 const u=ax*t-az*s,v=ax*s+az*t,du=dx*t-dz*s,dv=dx*s+dz*t
 let enter=0,exit=1
 for(const [a,b,extent] of [[u,du,w+r],[v,dv,l+r]]){
  if(abs(b)<1e-7){if(abs(a)>extent)return;continue}
  const p=(a-extent)/b,q=(a+extent)/b
  enter=max(enter,min(p,q));exit=min(exit,max(p,q))
  if(enter>exit)return
 }
 let x=clamp(u-du*enter,-w,w),z=clamp(v-dv*enter,-l,l)
 // Distinguish a side scrape from a receding bumper by using the normal at
 // the closest point. Intersect the round corner analytically when needed.
 const a=u-x,b=v-z,k=a*du+b*dv
 if(enter===0&&k<0)return
 if((a-du*enter)**2+(b-dv*enter)**2>r*r+1e-8){
  const speed2=dx*dx+dz*dz,det=k*k-speed2*(a*a+b*b-r*r)
  if(det<0)return
  enter=(k-Math.sqrt(det))/speed2
  if(enter<0||enter>exit)return
  x=clamp(u-du*enter,-w,w);z=clamp(v-dv*enter,-l,l)
 }
 return {x:c.x+t*x+s*z,z:c.z-s*x+t*z,y:(c.y||0)+.69,side:x/w}
}
export function knock(g,n,opts){
 const player=n===g.player
 if(player&&g.rest)g.actions.cancel()
 if(!player)n.down=opts.duration
 else {g.tap=g.fire=g.aim=g.cover=g.crouch=false;g.climb=null;g.reload=0;n.dy=0;n.speed=0}
 n.recoverAt=g.t+opts.duration+.38
 g.ragdolls.start(n,{floor:player?g.inside?.a.y||0:n.y||0,...opts})
}
export function recordKill(g,kind){
 g.kills??={humans:0,animals:0}
 g.kills[kind]++
 g.lastKill=g.t
}
// Count the lethal hit once, before the body is animated or recycled.
export function damagePerson(g,n,amount,byPlayer){
 if(n.hp<=0)return
 n.hp-=amount
 if(byPlayer&&n.hp<=0)recordKill(g,'humans')
}
export function blast(g,c,n){
 const dx=n.x-c.x,dz=n.z-c.z,d=hypot(dx,dz)
 if(d>7)return
 if(c.indoorId!==undefined){
  if(g.inside?.b.id!==c.indoorId||g.inside.f)return
  for(let t=.45;t<d;t+=.45)if(g.space.solid(c.x+dx*t/d,c.z+dz*t/d,0,g.inside.a.y+1.25))return
 }else if(!g.los(c,n))return
 const s=(10-d)/max(.2,d),player=n===g.player
 if(player)g.hurt(135-d*13)
 else {damagePerson(g,n,max(0,155-d*12),c.playerWreck);n.panic=9}
 knock(g,n,{vx:d?dx*s:5,vz:dz*s,vy:6-d*.36,duration:2.6,dead:player?!g.hp:n.hp<=0})
}
export function impactPeople(g,c,dt){
 if(marine(c)||!c.active||g.menu||c.damage>=1)return
 const dx=c.x-c.fromX,dz=c.z-c.fromZ,d=hypot(dx,dz)
 if(!(d>.00001)||d>max(2,dt*65))return // a pool relocation or a portal
 const v=min(55,d/dt)
 const own=c===g.car,inside=c.indoorId!==undefined
 if(inside&&(!g.inside||g.inside.b.id!==c.indoorId||g.inside.f))return
 if(!inside&&c.y<.45)g.wildlife?.impact(c,dx,dz,v)
 const check=(n,player=false)=>{
  if(abs(n.x-c.x)>4+d||abs(n.z-c.z)>4+d||c.y>(n.y||0)+1.6||(n.y||0)>c.y+1.45)return
  if(!player&&!n.active)return
  if(g.ragdolls.has(n)){
   // The live solver already sweeps nearby traffic. Resume a sleeping body
   // in its current pose before a second car reaches the feet or shoulders.
   if(inVehicle(c,n.x,n.z,1.12)&&dx*(n.x-c.fromX)+dz*(n.z-c.fromZ)>0)
    g.ragdolls.wake?.(n)
   return
  }
  if(!player&&(n.hp<=0||n.down>0)||n.recoverAt>g.t)return
  const hit=sweep(c,n,dx,dz)
  if(!hit)return
  const fast=v>6.1
  const seen=own&&observer(g,n,n,n.role==='cop'?undefined:n)
  const harm=fast?min(108,v*3.25):min(6,v*1.1)
  if(player)g.hurt(harm)
  else {damagePerson(g,n,harm,own);n.panic=8;n.hit=0}
  const push=fast?min(19,v*.59):max(1.45,v*.73)
  const away=hit.side*(fast?2.8:1.6),s=sin(c.yaw),co=cos(c.yaw)
  knock(g,n,{vx:dx/d*push+co*away,vz:dz/d*push-s*away,vy:fast?min(6.2,1.85+.17*v):.48,
   duration:fast?2.65:1.42,dead:player?!g.hp:n.hp<=0,car:c})
  g.auto.dent(c,hit,clamp(.09+v*.012,.1,.46))
  c.speed*=fast?.89:.34;c.damage=min(.999,c.damage+min(.03,v*.001))
  g.sound.fx('hit',max(0,1-hypot(n.x-g.player.x,n.z-g.player.z)/42))
  if(seen)g.crime(n.role==='cop'?1.15:fast?.72:.4,{point:n,victim:n,observer:seen})
  else if(own)unseen(g)
  if(own)g.shake=fast?.13:.043
  g.disturbance={x:n.x,z:n.z,time:g.t}
 }
 if(!own&&!g.car&&!g.ride&&!g.travel&&!g.death&&!g.entry&&!!g.inside===inside)check(g.player,true)
 for(const n of (inside?g.inside.room.people:g.people))check(n)
}
// Three overlapping support circles along the chassis catch the front and rear on approach.
export function wallContact(g,c,x,z){
 const [w,l]=size(c),s=sin(c.yaw),t=cos(c.yaw),query=g.inside&&c.indoorId!==undefined?g.space.solid:g.solid
 const lead=-(l-w)*sign(c.speed||1)
 for(const a of [lead,0,-lead]){
  const px=x+a*s,pz=z+a*t,b=query(px,pz,w,c.y+.28)
  if(!b)continue
  if(query(c.x+a*s,c.z+a*t,w,c.y+.28)===b&&
    (x-c.x)*(px-b.x)+(z-c.z)*(pz-b.z)>0)continue
  const reach=a===0?0:sign(a)*w
  return {b,point:{x:px+reach*s,y:c.y+.63,z:pz+reach*t}}
 }
}

