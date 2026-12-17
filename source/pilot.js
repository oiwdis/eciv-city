// Lift, bank, flotation and swimming use the shared world simulation step.
// Upward speed is integrated separately from horizontal ground speed.
import {limit,land} from './atlas.js'
import {spec} from './motors.js'
import {pose,hurtCar,turn} from './world.js'
import {blockedCar,inVehicle} from './contacts.js'
const {sin,cos,max,min,abs,hypot,exp,PI}=Math
const lag=(x,y,t)=>x+(y-x)*(1-exp(-t))
const clip=(v,lo=0,hi=1)=>min(hi,max(lo,v))
export const outside=(x,z)=>abs(x)>limit||abs(z)>limit
const boost=k=>k.has('ShiftLeft')||k.has('ShiftRight')
const wingScan=[[0,0,1],[0,-2.4,.52],[0,3.27,.32],[2.19,0,.64],[-2.19,0,.64],[4.45,0,.54],[-4.45,0,.54]]
const sledScan=[[0,0,1.26],[0,-1.28,.79],[0,3.12,.59]]
const vehicleHeight={h:1.7}
export function roofExit(g,x,z,yaw){
 for(const side of [-1,1]){
  const dx=cos(yaw)*side*1.95,dz=-sin(yaw)*side*1.95
  if(!g.space.solid(x+dx,z+dz,.3))return {x:x+dx,z:z+dz}
 }
}
// Keep both skids and a way out on the deck. The rotor can overhang
// the parapet, but needs a clear disc around the stair enclosure.
function clearDeck(g,roof,x,z,yaw){
 const s=sin(yaw),t=cos(yaw)
 for(const q of roof.colliders){
  const dx=max(0,abs(x-q.x)-q.w/2),dz=max(0,abs(z-q.z)-q.d/2)
  if(q.h>=3&&hypot(dx,dz)<5.35)return false
 }
 for(const along of [-1.35,0,1.35]){
  if(g.space.solid(x+s*along,z+t*along,1.3))return false
 }
 return !!roofExit(g,x,z,yaw)
}
export function fly(g,dt){
 const c=g.car,p=g.player,k=g.keys,m=spec(c.id||c.type)
 const fixed=c.type==='plane'
 const up=+boost(k)-k.has('Space'),broken=c.damage>=1
 const roof=!fixed&&g.space?.roofBelow?.(c)
 const clearance=c.y-(roof?roof.a.y:0)
 const parked=c.landedRoof&&up<=0
 const gas=parked?0:+k.has('KeyW')-k.has('KeyS')
 const steer=parked?0:+k.has('KeyD')-k.has('KeyA')
 const maxV=m.top*(1-.5*c.damage),taxi=c.y<.1
 c.steer=lag(c.steer,steer,dt*(fixed?3.6:5.9))
 const accel=gas*(gas*c.speed<0?22:m.accel)
 const speed=gas?c.speed+dt*accel:lag(c.speed,!fixed||taxi?0:21,dt*(fixed&&!taxi?.42:1.21))
 c.speed=broken?0:clip(speed,fixed?taxi?-5:0:-14,maxV)
 const ratio=clip(abs(c.speed)/maxV)
 const bank=clip(clearance*.68)
 const angular=fixed?clip(abs(c.speed)/12,0,1)*(.74-.21*ratio):1.32-.47*ratio
 c.yaw-=dt*c.steer*angular*(fixed&&c.speed<0?-1:1)
 c.lean=lag(c.lean,-c.steer*bank*clip(ratio*1.72),dt*(fixed?3.62:5))
 const lift=fixed?clip((c.speed-15)/7):1
 const target=broken?-23:fixed&&c.speed<15?taxi?0:-6:up>0?(fixed?14:12)*lift:up<0?-(clearance<5?2.2:9):0
 c.vy=lag(c.vy||0,target,dt*(clearance<6?4.4:2.65))
 const maxY=169
 let altitude=clip(c.y+c.vy*dt,0,maxY)
 c.flightTilt=lag(c.flightTilt||0,(fixed?.22:.025)*clip(c.vy/12,-.69,1),dt*3.3)
 const a=sin(c.yaw),b=cos(c.yaw)
 let x=c.x-a*c.speed*dt,z=c.z-b*c.speed*dt
 let touchdown=null
 c.roofHint=''
 if(roof&&clearance>=0){
  const clear=clearDeck(g,roof,x,z,c.yaw)
  const slow=abs(c.speed)<=5
  c.roofHint=!clear?'Move to clear roof space':!slow?'Slow down to land':'Space   Land on roof'
  if(clear&&slow){
   if(altitude<=roof.a.y){
    altitude=roof.a.y
    touchdown=roof.b
   }
  }else{
   // Hold above the equipment on an unsafe approach. Never lift a low
   // pass abruptly or let a lateral move carry the skids into a railing.
   const hold=min(c.y,roof.a.y+3.35)
   if(altitude<hold){altitude=hold;c.vy=0}
   if(clearance<1.6){x=c.x;z=c.z;c.speed=0}
  }
 }
 let hit=null
 const boundary=outside(x,z)
 if(!boundary){
  const probes=fixed?wingScan:sledScan
  for(const [u,v,r] of probes){
   const xx=x+b*u+a*v,zz=z-a*u+b*v,h=altitude+(abs(u)>1.5?1.9:.29)
   hit=g.solid(xx,zz,r,h)
   if(!hit&&h<1.65){
    for(const other of g.cars)if(other!==c&&other.active&&other.y<1.5&&other.indoorId===undefined&&inVehicle(other,xx,zz,r)){
     hit=vehicleHeight;break
    }
   }
   if(hit)break
  }
 }
 if(boundary){
  c.speed*=.2
  c.yaw=Math.atan2(c.x,c.z)
  g.notify('Returning to the coast',1)
 }else if(hit){
  const vertical=c.vy<0&&hit.h<c.y+1.35
  if(c.hit<=0&&!broken&&Math.max(abs(c.speed),abs(c.vy))>3){
   const d=min(1,.016*abs(c.speed)+.022*abs(c.vy))
   g.auto.crash(c,abs(c.speed))
   hurtCar(g,c,d,true)
   g.sound.fx('crash',.84)
   g.shake=.32
  }
  c.hit=.32
  if(vertical)c.vy=2
  else{
   c.speed*=-.14
   if(altitude>=c.y)c.y=altitude
   else c.vy=0
  }
 }else{
  c.x=x;c.z=z;c.y=altitude
  c.landedRoof=touchdown
  if(c.landedRoof){
   c.speed=c.lean=c.steer=c.flightTilt=0
   c.roofHint='F   Step out     Shift   Lift'
  }
  if(c.landedRoof||c.y<=.01||c.y>=maxY){
   if(c.y<maxY&&c.vy< -4.2){
    g.shake=.13;g.sound.fx('crash',.6)
    hurtCar(g,c,.032*(-c.vy-4),true)
   }
   c.vy=0
  }
 }
 if(c.y<.016&&!land(c.x,c.z)&&!broken){
  // Keep the skids above the surface and allow immediate recovery.
  c.vy=4.25;c.y=.12;c.speed*=.82
  g.fx.burst('splash',c.x,-.35,c.z,1.4);g.sound.fx('splash',.45)
  g.notify('Water below  ·  Return to land',1.3)
 }
 Object.assign(p,{x:c.x,y:c.y,z:c.z,yaw:c.yaw})
 p.model.visible=false
 if(g.t-g.look>1.1||steer){
  g.yaw=turn(g.yaw,c.yaw,dt*5.8)
  const approaching=roof&&abs(c.speed)<10
  g.pitch=lag(g.pitch,fixed?.091:approaching?.54:.184,dt*2.8)
 }
}
export function waterExit(g,c){
 const s=sin(c.yaw),v=cos(c.yaw)
 const right=(g.player.x-c.x)*v-(g.player.z-c.z)*s>0?1:-1
 for(const radius of [1.85,2.55,3.45,5.45,8.6,11.1]){
  for(const side of [right,-right])for(const a of [0,.77,-.77,1.45,-1.45]){
   const x=c.x+cos(c.yaw+a)*radius*side,z=c.z-sin(c.yaw+a)*radius*side
   if(!land(x,z)||g.solid(x,z,.33)||blockedCar(g,x,z))continue
   let clear=true
   for(let d=.4;d<radius;d+=.38){
    if(g.solid(c.x+(x-c.x)*d/radius,c.z+(z-c.z)*d/radius,.26,1.32)){clear=false;break}
   }
   if(clear)return {x,z}
  }
 }
 for(const side of [right,-right]){
  const x=c.x+side*v*1.87,z=c.z-side*s*1.87
  if(!outside(x,z)&&!g.solid(x,z,.31))return {x,z}
 }
}
// Sample the same four swells and triangle spacing as the near shore mesh.
// Bilinear smoothing of adjacent samples keeps the swimmer's neck above the
// local water line without bouncing at each short-wavelength ripple.
function wave(x,z,t){
 const component=(dx,dz,len,h)=>{
  const k=2*PI/len
  return h*sin(k*(dx*x+dz*z)-Math.sqrt(9.81*k)*t)
 }
 return component(.98,-.199,16.7,.192)+component(.79,.614,9.27,.086)
       +component(.45,-.893,5.64,.054)+component(.99,.141,3.43,.029)
}
export function seaSurface(x,z,t,wet=0){
 const u=clip((x+486)/47)
 const swell=(1-.81*u*u*(3-2*u))*(1+.42*wet)
 const amount=x< -501||abs(z)>435?min(swell,.86):swell
 const grid=200/(abs(x)>=1400||abs(z)>=1400?26:78)
 const a=Math.floor(x/grid)*grid,b=Math.floor(z/grid)*grid
 const s=(x-a)/grid,v=(z-b)/grid
 const near=wave(a,b,t)*(1-s)+wave(a+grid,b,t)*s
 const far=wave(a,b+grid,t)*(1-s)+wave(a+grid,b+grid,t)*s
 return -.42+amount*(near*(1-v)+far*v)
}
export function swimPose(g,p,dt){
 const k=g.keys
 const level=seaSurface(p.x-.32*sin(p.yaw),p.z-.32*cos(p.yaw),g.t,g.wet)
 const current=clip(p.speed/2.6)
 if(!g.swim){
  g.sound.fx('splash',.92)
  g.fx.burst('splash',p.x,-.37,p.z,1.3)
  g.aim=g.fire=g.tap=g.cover=g.crouch=false
  g.reload=g.actionTime=0
 }
 g.swim=true
 p.base=p.dy=p.y=0
 p.ducking=false
 pose(p,'swim',dt)
 const m=p.model,{hips,spine,head,limbs,shadow,mesh}=m.userData.rig
 shadow.visible=false;mesh.position.y=0
 const dive=clip(current*1.29)
 const t=p.stroke=(p.stroke||0)+dt*(3.19+2.13*current+(boost(k)?.54:0))
 const stroke=sin(t),wave=sin(2*t),pitch=-.51-.78*dive
 // Body rolls with opposite shoulders, chin above the line in the breath phase.
 m.rotation.set(pitch,p.yaw,.13*stroke,'YXZ')
 m.position.y=level-.855*cos(pitch)-.234+.071*dive+.042*wave
 hips.position.set(0,.88,0);hips.rotation.set(.074,.11*stroke,0)
 spine.rotation.set(-.032,.108*stroke,.16*stroke)
 head.rotation.set(-pitch*.82+.063*wave,.48*stroke*dive,.036*wave)
 for(const leg of limbs){
  const q=t+(leg.s<0?PI:0),reach=(1-cos(q))*.5
  const pull=max(0,-sin(q))
  leg.arm.rotation.set(1.52+1.45*sin(q),.13*leg.s,leg.s*(.414+.83*reach))
  leg.elbow.rotation.set(.15+.95*pull,-leg.s*.39*reach,0)
  leg.hand.rotation.set(-.26,0,leg.s*.126)
  leg.thigh.rotation.set(.21*sin(2*t)*leg.s+.16*(1-dive),0,.146*leg.s)
  leg.knee.rotation.set(-.21-.19*max(0,leg.s*wave),0,0)
  leg.foot.rotation.x=-.58
 }
 if(!g.foot&&current>.17){
  const side=.38*Math.sign(stroke)
  g.fx.burst('paddle',p.x-sin(p.yaw)*.42+side*cos(p.yaw),level,p.z-cos(p.yaw)*.42-side*sin(p.yaw),.44)
  g.sound.fx('splash',.27);g.foot=.432
 }
}

