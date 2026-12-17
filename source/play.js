import {spec,marine,airborne,streetCar} from './motors.js'
import {newRamps} from './atlas.js'
import {fly,outside,waterExit,roofExit,swimPose,seaSurface} from './pilot.js'
import {dress} from './wardrobe.js'
import {hasCabin,ejectDriver} from './cabin.js'
import {reactToHit} from './combat.js'
import {slope,footSurface} from './ground.js'
import {blockedCar,wallContact,knock,damagePerson} from './contacts.js'
import * as T from './three.module.min.js'
import {human,vehicle} from './models.js'
import {clamp,mix,turn,abs,dist,cos,sin,atan2,min,max,hypot,round,random,PI,pose,dry,hurtCar,paints} from './world.js'
import {sites,ramps,cancel} from './jobs.js'
export const arms=['Fists','Bat','Pistol','SMG','Shotgun','Rifle'],caps=[0,0,12,28,6,30]
const colors=[0xd34b25,0x139685,0x2758a2,0xf1e2c6,0x242537,0xedaa31]
const allRamps=[...ramps,...newRamps]
export function outfit(g,id){
 const hero=g.hero===1?1:0
 id=clamp(id|0,0,5)
 g.outfit=id
 const old=g.player.model
 if(old)g.scene.remove(old)
 g.threads??=[]
 const m=g.player.model=g.threads[hero*6+id]??=human(hero?44:20,id,'player',hero)
 m.userData.camera=g.camera
 dress(m,hero,g.exp?.looks?.[hero])
 if(old){m.position.copy(old.position);m.rotation.copy(old.rotation)}
 if(g.car){const parts=g.car.model.userData.parts;parts.hero=hero;parts.look=g.exp?.looks?.[hero]}
 g.scene.add(m)
}
function normalMods(m={}){
 return {engine:clamp(m?.engine|0,0,3),wheels:clamp(m?.wheels|0,0,3),paint:!!m?.paint}
}
export function parkData(c){
 if(!streetCar(c))return null
 const data={type:c.type,color:c.color}
 const mod=normalMods(c.mods)
 if(c.id&&c.id!==c.type)data.id=c.id
 if(mod.engine||mod.wheels||mod.paint&&c.type==='cruiser')data.mods=mod
 return data
}
function retireBody(root){
 // A mod replaces its own geometry. Character skins and tire textures are shared.
 const a=root.userData.parts
 const owned=new Set([a.mesh,a.far,...a.panes.flatMap(p=>[p.mesh,p.far?.mesh])])
 for(const m of owned)if(m){
  m.geometry.dispose();m.material.dispose()
  if(m===a.mesh)m.skeleton?.dispose()
 }
 for(const seat of [a.interior?.driver,a.interior?.passenger]){
  const rig=seat?.figure?.userData.rig
  if(rig)rig.mesh.skeleton.dispose()
 }
}
export function modVehicle(g,c,change={}){
 if(!streetCar(c)||c.damage>=1||g.entry)return false
 const m=normalMods({...c.mods,...change})
 const tint=Number.isInteger(change.color)&&change.color>=0&&change.color<=0xffffff
 if(tint)m.paint=true
 const color=tint?change.color:c.color,old=c.model
 if(color!==c.color||m.wheels!==(c.mods?.wheels||0)||tint&&c.type==='cruiser'&&!c.mods?.paint){
  const next=vehicle(c.id||c.type,color,m)
  g.auto.reset(c)
  g.scene.remove(old);next.position.copy(old.position);next.rotation.copy(old.rotation)
  const parts=next.userData.parts
  if(g.car===c){
   parts.outfit=g.outfit||0;parts.hero=g.hero||0;parts.look=g.exp?.looks?.[g.hero||0]
   next.userData.drive(g.t,c.speed,c.steer,0,g.night,false,c.lean,g.weather,2)
  }
  g.scene.add(next);c.model=next;c.color=color
  retireBody(old)
 }
 c.mods=m
 if(tint){c.damage=c.wreck=c.fire=0;g.auto.reset(c)}
 if(g.car===c)g.garage=parkData(c)
 return true
}
export function repaint(g){
 const c=g.car
 if(!streetCar(c)||c.type==='bike')return g.notify('Bring a car to the garage')
 if(g.money<90)return g.notify('You need $90')
 if(!modVehicle(g,c,{color:paints[(paints.indexOf(c.color)+1)%paints.length]}))return
 g.money-=90;g.clearHeat();g.save();g.sound.fx('pay');g.notify('Fresh paint  ·  Patrol cleared')
}
export function nearby(g){
 const p=g.player
 if(g.entry||g.ride||g.rest||g.travel){g.near=g.site=null;return}
 g.site=g.inside?null:sites.slice(0,4).find(s=>dist(p,s)<(s.type==='Repaint'?12:6))
 g.near=null
 let range=Infinity
 if(!g.car)for(const c of g.cars){
  if(!c.active||c.damage>=1||c.noEntry||c===g.job?.ride&&g.job.id===3)continue
  if(g.inside?.roof){
   if(c.landedRoof!==g.inside.b)continue
  }else if(g.inside?.f||c.indoorId!==g.inside?.b.id||airborne(c)&&c.y>=.33)continue
  const d=dist(p,c)
  if(d<(marine(c)?10:airborne(c)?6.5:4.65)&&d<range&&abs(c.speed)<18){g.near=c;range=d}
 }
}
export function interact(g){
 if(g.entry||g.death||g.rest||g.ride||g.travel)return
 const p=g.player
 nearby(g)
 const leaving=!!g.car,c=g.car||g.near
 if(!c)return g.notify('Move closer to a vehicle')
 if(leaving&&airborne(c)&&!c.landedRoof&&(c.y>.18||abs(c.speed)>5||!dry(c.x,c.z)))return g.notify('Land and slow down first')
 const parts=c.model.userData.parts,car=parts.doors.length>0
 if(!leaving){parts.hero=g.hero||0;parts.look=g.exp?.looks?.[g.hero||0]}
 const door=car?g.auto.doorRoute(c,leaving):null
 if(car&&!door)return g.notify('Both doorways are blocked')
 if(leaving){
  let dest=c.landedRoof?roofExit(g,c.x,c.z,c.yaw):door?.dest
  if(!dest&&!c.landedRoof)for(const s of [-1,1]){
   const x=c.x+cos(c.yaw)*s*1.95,z=c.z-sin(c.yaw)*s*1.95
   if(!(g.inside?g.space.solid(x,z,.28):g.solid(x,z,.28))&&dry(x,z)){dest={x,z};break}
  }
  if(marine(c)&&!dest)dest=waterExit(g,c)
  if(!dest)return g.notify('The door is blocked')
  if(abs(c.speed)>18&&!marine(c))g.hurt(14)
  if(g.death)return
  g.car=null;g.flight=g.tap=g.aim=g.fire=false;c.speed=0;c.side=0;c.lean=0;g.sound.fx('exit')
  if(c.landedRoof)return g.space.stepOntoRoof(c.landedRoof,dest,c.yaw)
  if(streetCar(c)&&c.damage<1){g.garage=parkData(c);g.save()}
  if(!car||c.damage>=1){
   Object.assign(p,dest,{y:g.inside?.a.y||0,speed:0,yaw:c.yaw})
   return
  }
 }
 g.reload=0;g.cover=false;g.crouch=false
 const mode=leaving?'exit':c.driver||c.cop?'pull':c.locked?'smash':'idle'
 const boarding=!car&&mode==='idle'
 const time=!car?(mode==='pull'?1.12:mode==='smash'?.87:.46+min(.76,dist(p,c)*.094)):leaving?.87:mode==='pull'?1.15:mode==='smash'?1.08:.841
 const travel=door?.length?door.length/5.9:0
 g.entry={c,mode,time,ttl:time+travel,travel,hit:false,...door,driver:leaving?2:mode==='pull'?1:0}
 if(car||parts.pilot){parts.boarding=g.entry;parts.outfit=g.outfit||0;parts.shirt=colors[g.outfit||0]}
 if(boarding){
  const water=marine(c),pilot=parts.pilot,co=cos(c.yaw),s=sin(c.yaw)
  const side=(p.x-c.x)*co-(p.z-c.z)*s<0?-1:1
  const across=pilot?side*(c.type==='plane'?.829:1.02):water?.47:0
  const back=pilot?pilot.position.z:water?.4:.24
  g.entry.mount={x:p.x,z:p.z,y:g.swim?p.model.position.y:p.y,
   tx:c.x+across*co+back*s,tz:c.z-across*s+back*co,ty:pilot?.354:water?.29:.31,side}
 }
 g.tap=g.fire=g.aim=false
 c.speed=c.side=c.spin=c.sliding=0;c.traffic=false
 p.yaw=atan2(p.x-c.x,p.z-c.z)
}
function entering(g,dt){
 const e=g.entry,c=e.c,p=g.player,parts=c.model.userData.parts
 const leaving=e.mode==='exit',floor=g.inside?.a.y||0
 e.ttl-=dt
 if(c.damage>=1||!c.active){
  if(e.door){e.door.hinge.rotation.y=0;Object.assign(p,e.dest,{y:floor})}
  parts.boarding=null
  p.model.visible=true;g.entry=null;return
 }
 if(e.ttl>e.time){
  const walked=(e.time+e.travel-e.ttl)*5.9
  const leg=e.route.find(q=>q.travel+q.d>=walked)||e.route.at(-1)
  const k=clamp((walked-leg.travel)/leg.d)
  p.x=mix(leg.start.x,leg.end.x,k);p.z=mix(leg.start.z,leg.end.z,k)
  p.yaw=turn(p.yaw,atan2(leg.start.x-leg.end.x,leg.start.z-leg.end.z),dt*25)
  p.speed=5.9;pose(p,'run',dt)
  return
 }
 const u=clamp(1-e.ttl/e.time),side=e.side||-1
 const ease=(start,end)=>{const q=clamp((u-start)/(end-start));return q*q*(3-2*q)}
 const pull=e.mode==='pull',smash=e.mode==='smash'
 if(!e.hit&&u>=(smash?.252:pull?.414:.5)){
  e.hit=true
  if(pull){
   const driver=g.eject(c)
   if(driver&&e.door){
    const x=e.dest.x+side*.3*cos(c.yaw)+.78*sin(c.yaw),z=e.dest.z-side*.3*sin(c.yaw)+.78*cos(c.yaw)
    if(!(g.inside?g.space.solid:g.solid)(x,z,.23))Object.assign(driver,{x,z})
   }
   c.driver=false;e.driver=0;g.crime(.82);g.sound.fx('hit')
  }
  if(smash){
   g.auto.smash(c,side);c.locked=false;c.alarm=6
   // The pane already stores its own damage. Leave the drivetrain alone.
   g.crime(.65)
  }
 }
 if(e.door){
  const doorStart=smash?.263:.014,close=leaving?.659:pull?.832:.795
  const openness=ease(doorStart,doorStart+.245)*(1-ease(close,1))
  e.door.hinge.rotation.y=side*1.116*openness
  const seat=parts.interior
  const boarding=leaving?1-ease(.19,.684):ease(smash?.504:pull?.535:.302,close)
  const x=mix(e.u,-seat.seatX,boarding),z=mix(e.v,seat.seatZ,boarding)
  p.x=c.x+x*cos(c.yaw)+z*sin(c.yaw)
  p.z=c.z-x*sin(c.yaw)+z*cos(c.yaw)
  p.y=floor;p.speed=0
  p.yaw=c.yaw+side*PI*.5*(1-boarding)*(leaving?1-ease(.75,1):1)
  const seated=side*x<parts.W-.096
  if(seated)e.driver=2
  else if(leaving)e.driver=0
  p.model.visible=!seated
  if(seated)pose(p,'drive',dt)
  else if(boarding>.039){
   p.ducking=true;pose(p,'crouch',dt);p.ducking=false
   p.model.rotateX(-.057*sin(boarding*PI))
  }else if(smash&&u<.47)pose(p,'smash',dt,0,ease(.045,.46))
  else if(pull&&u<.53)pose(p,'pull',dt,0,ease(.176,.547))
  else if(u<.27||leaving)pose(p,'pull',dt,0,leaving?ease(.65,1):ease(0,.306))
  else pose(p,'idle',dt)
  if(!seated&&!pull&&!(smash&&u<.46)){
   const hold=leaving?ease(.72,.832)*(1-ease(.927,1)):ease(doorStart,doorStart+.084)*(1-ease(doorStart+.151,doorStart+.292))
   p.model.userData.touchDoor?.(e.door,hold)
  }
 }else if(e.mount){
  const a=e.mount,pilot=parts.pilot,ground=ease(.017,pilot?.793:.965)
  p.x=mix(a.x,a.tx,ground);p.z=mix(a.z,a.tz,ground);p.speed=0
  p.yaw=turn(p.yaw,c.yaw+(pilot?a.side*.98:0),dt*7.2)
  const lift=sin(PI*ease(.12,.956))
  pose(p,u<.325&&a.y>=0?'walk':u<.825?'climb':'drive',dt,0,u)
  p.model.position.y=mix(a.y,c.y+a.ty,ground)+lift*(pilot?.31:.236)
  if(pilot&&u>.769){e.driver=2;p.model.visible=false}
 }else pose(p,e.mode,dt,0,u)
 if(e.ttl>0)return
 if(parts.pilot)parts.boarding=null
 if(e.door){parts.boarding=null;e.door.hinge.rotation.y=0}
 g.entry=null
 if(leaving){
  Object.assign(p,e.dest,{y:floor,yaw:c.yaw,dy:0,speed:0})
  p.model.visible=true;pose(p,'idle',dt)
  return
 }
 if(c.landedRoof)g.space.boardFromRoof()
 g.car=c;g.yaw=c.yaw;g.pitch=.17;g.swim=false;g.flight=airborne(c);g.sound.fx('enter')
 if(g.flight)g.notify(c.type==='plane'?'W + Shift   Take off    ·    Space   Descend':'Shift   Lift    ·    Space   Descend',4)
 else if(marine(c))g.notify(spec(c.id||c.type).name+'    ·    F   Step off',2.6)
 if(c.cop){c.cop=false;c.pool=true;c.block=false;g.crime(1.3)}
 if(streetCar(c)){g.garage=parkData(c);g.save()}
 p.x=c.x;p.z=c.z;p.speed=0;p.dy=0
}
export function useSite(g){
 nearby(g)
 const s=g.site
 if(!s)return
 if(s.type==='Home'){if(g.save())g.notify('Saved at Maris Apartments');g.sound.fx('pay')}
 if(s.type==='Ammo'){
  if(g.armor===100&&caps.every((n,i)=>n===g.clips[i])&&[0,0,144,240,54,240].every((n,i)=>n<=g.reserve[i]))return g.notify('Ammo and armor already full')
  if(g.money<65)return g.notify('You need $65')
  g.money-=65;g.reload=0;g.reserve=[0,0,144,240,54,240].map((v,i)=>max(v,g.reserve[i]));g.clips=caps.slice();g.armor=100;g.sound.fx('pay');g.save();g.notify('Restocked  ·  Full armor')
 }
 if(s.type==='Clothes'){outfit(g,(g.outfit+1)%6);g.sound.fx('pay');g.save();g.notify('Outfit '+(g.outfit+1)+' / 6')}
 if(s.type==='Repaint')repaint(g)
}
export function reload(g){
 if((!g.car||hasCabin(g))&&!g.reload&&g.weapon>=2&&g.clips[g.weapon]<caps[g.weapon]&&g.reserve[g.weapon]){
  g.reload=1.27;g.sound.fx('reload')
 }
}
function shoot(g){
 const w=g.weapon,melee=w<2
 if(g.delay>0||g.reload||g.entry||g.death||g.climb||g.wheel)return
 if(!melee&&!g.clips[w]){reload(g);if(!g.reload)g.notify('Empty  ·  Find Pier Supply');return}
 g.delay=[.44,.65,.29,.097,.73,.137][w]
 g.actionTime=melee?.4:.17;g.action=melee?'punch':'shoot'
 g.danger=g.t
 if(!melee){
  g.clips[w]--;g.shake=w===4?.14:.061
  if(g.t-(g.lastAlert??-100)>2.2){g.crime(.42);g.lastAlert=g.t}
  g.lastShot=g.t
 }
 g.combat.shoot(w)
}
function walk(g,dt){
 const p=g.player,k=g.keys
 const forward=+k.has('KeyW')-k.has('KeyS'),side=+k.has('KeyD')-k.has('KeyA')
 const wet=!g.inside&&!dry(p.x,p.z)
 const speed=wet?(k.has('ShiftLeft')||k.has('ShiftRight')?3.38:2.05):g.cover?1.27:g.crouch?1.54:g.aim?2.27:k.has('ShiftLeft')||k.has('ShiftRight')?6.42:k.has('KeyZ')?1.46:k.has('KeyX')?4.2:2.51
 const u=speed/max(1,hypot(forward,side))
 const tx=(side*cos(g.yaw)-forward*sin(g.yaw))*u,tz=(-forward*cos(g.yaw)-side*sin(g.yaw))*u
 const dv=hypot(tx-(p.vx||0),tz-(p.vz||0)),amount=min(1,dt*(forward||side?34:39)/max(.001,dv))
 p.vx=mix(p.vx||0,tx,amount);p.vz=mix(p.vz||0,tz,amount)
 const dx=p.vx*dt,dz=p.vz*dt
 const ox=p.x,oz=p.z
 if(g.climb){
  const q=g.climb
  q.t+=dt;const f=clamp(q.t/.71)
  p.y=q.h*sin(f*PI);p.x=mix(q.x,q.tx,f);p.z=mix(q.z,q.tz,f)
  if(f>=1){g.climb=null;p.y=0}
 }else{
  for(const [axis,step] of [['x',dx],['z',dz]]){
   p[axis]+=step
   let stop=(g.inside?g.space.solid(p.x,p.z,.29,p.y+.15):g.solid(p.x,p.z,.29,p.y+.15))||outside(p.x,p.z)
   if(!g.inside&&slope(p.x,p.z)>p.y+.18)stop=true
   if(!stop&&(!g.inside||!g.inside.f||g.inside.roof)){
    const car=blockedCar(g,p.x,p.z,g.inside?.b.id,.242)
    if(car&&dist(p,car)<hypot(ox-car.x,oz-car.z))stop=true
   }
   if(!stop&&(!g.inside||!g.inside.f))for(const n of g.people){
    if(n.indoorId===g.inside?.b.id&&!n.crossing&&bumps(n,p,ox,oz)){stop=true;break}
   }
   if(!stop&&g.inside)for(const n of g.inside.room.people)if(bumps(n,p,ox,oz)){stop=true;break}
   if(stop){p[axis]-=step;p['v'+axis]=0}
  }
  const base=p.base=g.inside?.a.y??slope(p.x,p.z)
  p.dy-=18*dt;p.y=!g.inside&&p.dy<0&&p.y-base<.08?base:max(base,p.y+p.dy*dt)
  if(p.y<=base){
   if(p.dy< -8.15)knock(g,p,{duration:1.75,vx:p.vx,vy:p.dy*.27,vz:p.vz})
   p.dy=0
  }
 }
 p.speed=hypot(p.x-ox,p.z-oz)/max(.00001,dt)
 if(g.cover&&!nearWall(g))g.cover=false
 if(g.aim||g.fire||g.tap||g.actionTime>0)p.yaw=g.yaw
 else if(p.speed>.1)p.yaw=turn(p.yaw,atan2(ox-p.x,oz-p.z),dt*14)
 else if(k.has('ArrowLeft')||k.has('ArrowRight')||cos(g.yaw-p.yaw)<.33)p.yaw=turn(p.yaw,g.yaw,dt*6.6)
 if(!g.inside&&!dry(p.x,p.z)&&p.y<.07&&!g.climb){swimPose(g,p,dt);return}
 g.swim=false
 equipment(g,dt)
 const anim=g.hitTime>0?'hit':g.climb?'climb':p.y>(g.inside?.a.y??slope(p.x,p.z))+.08?'jump':g.reload?'reload':g.actionTime>0?g.action:g.aim?'aim':g.cover?'cover':g.crouch?'crouch':p.speed>4?'run':p.speed>.1?'walk':'idle'
 const gait=p.model.userData.gait,step=gait.step
 p.model.userData.focus=g.near||g.site||null
 p.ducking=g.crouch||g.cover;pose(p,anim,dt,g.weapon)
 if(step!==gait.step&&!g.foot){g.sound.fx('step',g.crouch?.22:.53,footSurface(p.x,p.z,g.inside,g.wet));g.foot=.112}
}
function equipment(g,dt){
 if(g.fire||g.tap){shoot(g);g.tap=false}
 if(g.reload>0){
  g.reload-=dt
  if(g.reload<=0){
   const w=g.weapon,qty=min(g.reserve[w],caps[w]-g.clips[w])
   g.reserve[w]-=qty;g.clips[w]+=qty;g.reload=0
  }
 }
}
function nearWall(g){
 const p=g.player
 for(let a=0;a<6.28;a+=PI/4)if((g.inside?g.space.solid:g.solid)(p.x+sin(a)*.8,p.z+cos(a)*.8,.27,p.y+.18))return true
}
function bumps(n,p,ox,oz){
 return n.active&&n.hp>0&&!(n.down>0)&&abs(n.x-p.x)<.55&&abs(n.z-p.z)<.55&&dist(p,n)<.55&&dist(p,n)<hypot(ox-n.x,oz-n.z)
}
export function jump(g){
 const p=g.player
 if(g.swim||g.ragdolls?.has(p)||g.car||p.y>(g.inside?.a.y??slope(p.x,p.z))+.01||g.climb||g.entry)return
 if(g.space?.dive?.())return
 if(g.inside){p.dy=4.1;g.sound.fx('jump');return}
 g.cover=g.crouch=false
 for(let i=.35;i<=1.55;i+=.2){
  const dx=-sin(g.yaw),dz=-cos(g.yaw),b=g.solid(p.x+dx*i,p.z+dz*i,.24)
  if(b&&b.h<=1.75){
   for(let j=i+.65;j<3.9;j+=.2){
    const x=p.x+dx*j,z=p.z+dz*j
    if(!g.solid(x,z,.34)&&dry(x,z)){g.climb={x:p.x,z:p.z,tx:x,tz:z,h:b.h+.78,t:0};g.sound.fx('jump');return}
   }
  }
 }
 p.dy=6.35;g.sound.fx('jump')
}
export function cover(g){g.cover=!g.cover&&!!nearWall(g);if(!g.cover)g.notify('Stand beside a wall for cover',1.8)}
function drive(g,dt){
 const c=g.car,p=g.player,k=g.keys,boat=marine(c),bike=c.type==='bike',s=spec(c.id||c.type)
 if(airborne(c)){fly(g,dt);return}
 const power=clamp(c.mods?.engine||0,0,3)
 const steer=+k.has('KeyD')-k.has('KeyA'),throttle=+k.has('KeyW')-k.has('KeyS'),brake=k.has('Space'),v=c.speed,absV=abs(v)
 const top=s.top*(1+power*.064)*(1-.47*c.damage)*(1-.17*(c.flats||0))*(g.inside?.18:1)
 const drift=brake&&!boat
 if(c.damage<1){
  const accel=throttle*v<0?24:throttle<0?7:s.accel*(1+power*.096)*(1-.29*c.damage)
  c.speed=clamp(v+throttle*dt*accel,-top*.32,top)
  c.speed=Math.sign(c.speed)*max(0,abs(c.speed)-dt*((throttle?0:2.7)+.0032*v*v+(brake?13:0)))
 }else c.speed=0
 c.steer=mix(c.steer,steer,dt*(boat?3.4:8.5))
 c.lean=mix(c.lean,c.steer*clamp(absV/16),dt*5)
 const rot=-c.steer*clamp(absV/6)*s.turn*(drift?1.45:1)/(1+absV*.019)*dt*Math.sign(v)
 c.yaw+=rot-(c.pull||0)*dt*clamp(absV*.033)*.31
 c.side=mix(c.side+v*rot,0,dt*(drift?1.1:boat?s.grip:s.grip-4*g.wet))
 const x=c.x+(-sin(c.yaw)*c.speed+cos(c.yaw)*c.side)*dt,z=c.z+(-cos(c.yaw)*c.speed-sin(c.yaw)*c.side)*dt
 if(!boat&&absV>4)g.strike.bumper(c,x,z)
 const contact=boat?null:wallContact(g,c,x,z)
 const nose=(c.model.userData.parts.L||1)*Math.sign(c.speed)
 const edge=!dry(x-nose*sin(c.yaw),z-nose*cos(c.yaw))
 let obstacle=boat?(dry(x,z)||outside(x,z)||dry(x-sin(c.yaw)*Math.sign(c.speed)*1.43,z-cos(c.yaw)*Math.sign(c.speed)*1.43)):edge||contact?.b,carHit=false
 if(!boat&&absV>4){
  if(!g.inside&&obstacle?.b&&absV>5&&g.space.breach(obstacle.b,contact?.point||{x,z},true))return
 }
 if(!boat&&c.y<.8)for(const a of g.cars){
  if(!a.active||a===c||a.indoorId!==c.indoorId||marine(a)||abs(a.x-x)>6||abs(a.z-z)>6)continue
  if(g.auto.collide(c,a,x,z)){
   carHit=true
   if(absV>5)g.disturbance={x,z,time:g.t}
   break
  }
 }
 if(!carHit&&obstacle){
  if(c.hit<=0&&absV>3){
   g.disturbance={x,z,time:g.t}
   g.auto.crash(c,absV,contact?.point);hurtCar(g,c,absV*.008,true);g.sound.fx('crash',clamp(absV/25));g.fx.burst('spark',x,.5,z);g.shake=clamp(absV*.016)
  }
  c.hit=.42;c.side=0;c.speed=-v*.24;if(steer&&throttle)c.yaw-=steer*throttle*dt*.82
 }else if(!carHit){c.x=x;c.z=z}
 if(g.inside)c.y=g.inside.a.y
 else if(!boat){
  let ramp=false
  allRamps.forEach(([rx,rz],i)=>{
   if(abs(c.x-rx)<2.7&&abs(c.z-rz)<5&&cos(c.yaw)>.52&&!c.air){
    c.y=(rz+5-c.z)*.23;ramp=true
    if(c.y>2.3-absV*dt*.28&&v>9){
     c.air=5+v*.16;c.stunt=i;c.takeoff=c.z
     g.streetLife?.notice('jump',c)
    }
   }
  })
  if(!ramp&&c.y>.1&&!c.air)c.air=-.14
  if(c.air){
   c.air-=17*dt;c.y+=c.air*dt
   if(c.y<=0){
    c.air=c.y=0;g.shake=.14;g.sound.fx('crash',.32)
    if(c.stunt!==undefined&&c.takeoff-c.z>14&&!g.jumps.includes(c.stunt)){
     g.jumps.push(c.stunt);g.money+=250;g.save();g.sound.fx('success');g.notify('Stunt landed  ·  '+g.jumps.length+' / '+allRamps.length+'   +$250')
    }
    c.stunt=undefined
   }
  }else if(!ramp)c.y=sin(g.t*15)*.013*clamp(absV/19)
  if(drift&&absV>7&&g.t%.045<dt){
   for(const s of [-.74,.74])g.fx.burst('skid',c.x+s*cos(c.yaw)+1.42*sin(c.yaw),.02,c.z-s*sin(c.yaw)+1.42*cos(c.yaw),absV*.06,c.yaw)
   if(g.t%.22<.05)g.sound.fx('skid',.46)
  }
 }else if(absV>3&&g.t%.051<dt){
  const stern=c.speed<0?-2.2:2.24
  const x=c.x+stern*sin(c.yaw),z=c.z+stern*cos(c.yaw)
  g.fx.burst('wake',x,seaSurface(x,z,g.t,g.wet)+.06,z,clamp(absV*.049,.43,1.48),c.yaw)
 }
 p.x=c.x;p.z=c.z;p.y=boat?0:c.y;p.yaw=c.yaw
 if(c.ejectSpeed&&ejectDriver(g,c))return
 if(hasCabin(g)){
  if(g.aim)g.yaw+=rot
  g.cabin?.update()
  if(g.weapon>=2)equipment(g,dt)
 }
 if(!g.aim&&(g.t-g.look>1.2||steer)){
  g.yaw=turn(g.yaw,c.yaw,dt*(4.1+absV*.075));g.pitch=mix(g.pitch,.18,dt*3)
 }
 p.model.visible=boat||bike
 if(p.model.visible){
  pose(p,'drive',dt)
  p.model.position.y=c.y+(boat?.29:.31)
  const f=boat?.4:.24,r=boat?.47:0
  p.model.position.x+=sin(c.yaw)*f+cos(c.yaw)*r
  p.model.position.z+=cos(c.yaw)*f-sin(c.yaw)*r
  if(bike)p.model.rotation.set(0,c.yaw,-c.lean*.35,'YXZ')
 }
}
export function updatePlayer(g,dt){
 const p=g.player
 for(const k of ['muzzle','confirm','delay','hitTime','actionTime','foot','cut','flash'])g[k]=max(0,g[k]-dt)
 g.shake=mix(g.shake,0,dt*7)
 g.flight=airborne(g.car)
 if(g.inside||g.car||g.death||g.travel||g.entry||dry(p.x,p.z))g.swim=false
 p.roomBound=!!g.inside;p.model.visible=true
 if(g.death){
  g.death.left-=dt
  if(!g.ragdolls.has(p))pose(p,'fall',dt,0,clamp((3.5-g.death.left)/.66))
  if(g.death.left<=0){
   g.ragdolls.clear(p);g.space.cancel();p.lastImpact=null;p.vx=p.vz=p.speed=0
   const s=sites[g.death.label==='Busted'?4:5]
   Object.assign(p,{x:s.x,z:s.z,y:0,dy:0,yaw:0})
   g.yaw=0;g.hp=100;g.armor=0;g.death=null;g.clearHeat();g.save()
  }
  return
 }
 if(g.ragdolls.has(p)){p.vx=p.vz=0;return}
 if(g.entry||g.car||g.travel||g.ride||g.rest)p.vx=p.vz=0
 if(g.hp<50&&g.t-g.injured>6)g.hp=min(50,g.hp+dt*4)
 if(g.loot||g.ride||g.rest||g.travel||g.arcade||g.lift){g.actions.special(dt);return}
 if(g.entry)entering(g,dt)
 else if(g.car)drive(g,dt)
 else walk(g,dt)
}
export function initPlayer(g){
 outfit(g,g.outfit)
 g.hurt=(amount,hit)=>{
  if(g.death||g.menu||g.ride)return
  const armor=min(g.armor,amount*.72)
  g.armor-=armor;g.hp=max(0,g.hp-amount+armor)
  g.injured=g.t;g.hitTime=.19;g.shake=.13;g.sound.fx('hit')
  if(!g.car)reactToHit(g,g.player,hit,amount,.5)
  if(!g.hp)g.die('Wasted')
 }
 g.hit=(n,amount,hit)=>{
  if(n.hp<=0)return
  damagePerson(g,n,amount,true);n.hit=.245;n.panic=10
  if(n.role==='civilian')g.crime(n.hp<=0?.84:.44,{victim:n})
  if(n.role==='cop')g.crime(n.hp<=0?1.18:.6,{victim:n})
  g.sound.fx('hit',.65)
  reactToHit(g,n,hit,amount,.86)
 }
 g.die=label=>{
  if(g.death)return
  if(label!=='Busted')knock(g,g.player,{duration:3.55,dead:true,vx:g.player.vx||0,vz:g.player.vz||0,vy:.5,...(g.t-g.player.lastImpact?.time<.2?g.player.lastImpact:{})})
  g.actions.cancel();g.travel=null;g.fade=0;if(!g.inside)g.space.cancel()
  const fee=min(g.money,150)
  g.money-=fee;g.death={label,left:3.5,fee};g.car=g.entry=g.climb=null;g.aim=g.fire=false;g.reload=0
  if(g.job)cancel(g,label==='Busted'?'You were arrested':'You were knocked out')
  g.loot=null;g.social?.cancel?.()
  g.clearHeat();g.sound.fx('fail');g.save()
 }
}
