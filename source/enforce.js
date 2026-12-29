// Traffic enforcement at zero heat. Beat cruisers drive in ordinary traffic.
// When one sees the player run a red light, speed or ram another car, it
// lights up and pulls the player over. Stopping pays a fine; driving off
// turns the stop into an ordinary one-star pursuit.
import {neighbors,roadKind,signalAt,signalCycle} from './atlas.js'
import {streetCar} from './motors.js'
import {joinTraffic} from './traffic.js'
const {abs,hypot,max,min,round,sign,sin,cos}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const across=axis=>axis==='x'?'z':'x'
// Lane offsets used by traffic.js, measured from the centre line.
const inner=1.94,outer=5.18
export const FINES={red:60,speeding:40,reckless:120}
export const STOP_HOLD=2.6,STOP_RANGE=26,FLEE_RANGE=85,STOP_PATIENCE=45

// The same speed limits drivers follow in traffic.js, in metres per second.
export function speedLimit(kind,lane){
 if(!kind)return 0
 return kind==='dirt'?10.5:kind==='highway'?23:abs(lane)===400?19:14
}
export const posted=limit=>round(limit*3.6/10)*10

// The road the car is driving along, or null when it is off the grid.
export function roadOf(car,from){
 const dx=car.x-from.x,dz=car.z-from.z
 const axis=abs(dx)>=abs(dz)?'x':'z',side=across(axis)
 const dir=sign(car[axis]-from[axis])
 const lane=round(car[side]/100)*100
 if(!dir||abs(car[side]-lane)>9)return null
 return {axis,side,dir,lane,kind:roadKind(axis,lane,car[axis])}
}

// Entering a signalled crossing against the light. A third of a second of
// the all-red phase is forgiven, so a late amber is not a violation.
export function ranRedLight(t,car,from,box=10.8){
 const road=roadOf(car,from)
 if(!road)return null
 const {axis,dir,lane}=road
 const v=round(car[axis]/100)*100
 const before=(v-from[axis])*dir,after=(v-car[axis])*dir
 if(!(before>box&&after<=box&&after>-box))return null
 const x=axis==='x'?v:lane,z=axis==='z'?v:lane
 if(neighbors(x,z).length<3||!signalAt(x,z))return null
 const phase=signalCycle(t),elapsed=t%11
 if(phase.axis===axis&&(phase.green||phase.amber||elapsed<10.35))return null
 return {x,z,axis}
}

function witness(g,point){
 const range=52-12*(g.night||0)
 for(const c of g.cars){
  if(!c.cop||!c.beat||!c.active||c.damage>=1||c===g.car)continue
  if(distance(c,point)<range&&g.los(c,point))return c
 }
 return null
}

export function installEnforcement(g){
 g.ticket=null
 const state={prev:null,fast:0,quiet:0}
 const quiet=()=>g.stars||g.inside||g.death||g.job?.racer||g.saga?.active
 function report(reason,fine,point){
  if(quiet())return null
  const t=g.ticket
  if(t){
   // A second offence while being pulled over adds to the fine. Ramming
   // another car on the way counts as refusing to stop.
   if(t.phase!=='pull')return null
   t.fine+=fine;t.strikes++
   if(t.strikes>=3)flee('Failed to stop for police')
   return t
  }
  const c=witness(g,point)
  if(!c)return null
  Object.assign(c,{traffic:false,change:null,corner:null,junction:null,track:null,path:[],indicator:0,braking:false,
   axis:abs(sin(c.yaw))>abs(cos(c.yaw))?'x':'z'})
  g.ticket={car:c,reason,fine,phase:'pull',start:g.t,still:0,wait:0,strikes:1,spot:{x:point.x,z:point.z},until:0}
  g.notify('Pull over  ·  '+reason,3.4)
  return g.ticket
 }
 function flee(message){
  g.ticket=null
  g.alert(1,g.player)
  g.streetLife?.notice('flee',g.car||g.player)
  g.notify(message,3)
 }
 function issue(t){
  const paid=min(max(0,g.money||0),t.fine)
  g.money-=paid
  g.tickets??={count:0,fines:0}
  g.tickets.count++;g.tickets.fines+=paid
  t.phase='done';t.until=g.t+3.2
  g.sound.fx('pay')
  g.streetLife?.notice('stop',g.car||g.player)
  g.notify(paid<t.fine?'Ticket  ·  '+t.reason+'  ·  paid $'+paid+' of $'+t.fine:'Ticket paid  ·  '+t.reason+'  ·  $'+t.fine,3.6)
  g.save?.()
 }
 g.enforce={
  report,
  // Called from the collision step whenever the player's car hits another.
  crash(other,relative,point=other){
   if(!g.car||other.cop||!other.traffic||relative<6)return null
   return report('Reckless driving',FINES.reckless,point)
  },
  update(dt){
   const car=g.car,p=g.player
   const t=g.ticket
   if(t)follow(t,dt)
   if(!car||!streetCar(car)||car.cop||(car.y||0)>1.15||quiet()){state.prev=null;state.fast=0;return}
   const prev=state.prev
   state.prev={x:car.x,z:car.z,car}
   if(!prev||prev.car!==car||distance(prev,car)>8)return
   const red=ranRedLight(g.t,car,prev)
   if(red)report('Ran a red light',FINES.red,car)
   const road=roadOf(car,prev),limit=speedLimit(road?.kind,road?.lane)
   const speed=abs(car.speed||0)
   if(limit&&speed>limit*1.3+3)state.fast+=dt
   else state.fast=max(0,state.fast-dt*2)
   if(state.fast>1.1&&g.t>state.quiet){
    const kmh=round(speed*3.6),sign=posted(limit)
    state.fast=0;state.quiet=g.t+6
    report('Speeding  ·  '+kmh+' in a '+sign,FINES.speeding+max(0,round((kmh-sign)/10)*10-20),car)
   }
  }
 }
 function follow(t,dt){
  const c=t.car,p=g.player
  if(g.stars||!c.active||c.damage>=1||!c.cop){g.ticket=null;return}
  if(t.phase==='done'){
   if(g.t>t.until){g.ticket=null;rejoin(g,c)}
   return
  }
  const car=g.car,target=car||p
  // Stop behind the player's vehicle rather than on top of it.
  const back=car?(car.model?.userData?.parts?.L||2.3)+5.5:4
  t.spot={x:target.x+sin(target.yaw||0)*back*(car?1:0),z:target.z+cos(target.yaw||0)*back*(car?1:0)}
  const d=distance(c,p)
  if(g.inside||d>FLEE_RANGE&&g.t-t.start>2){flee('Failed to stop for police');return}
  const stopped=car?abs(car.speed||0)<1:(p.speed||0)<.6
  if(stopped){t.wait+=dt;if(d<STOP_RANGE)t.still+=dt}
  else{t.still=max(0,t.still-dt*.5);if(abs(car?.speed||p.speed||0)>4)t.wait=0}
  if(!stopped&&g.t-t.start>STOP_PATIENCE){flee('Failed to stop for police');return}
  if(t.still>=STOP_HOLD||t.wait>=10&&d<60)issue(t)
 }
}

// After a stop the cruiser pulls back into the lane it is facing. Off the
// grid it parks until the next spawn cycle takes it away.
export function rejoin(g,c){
 const facing=abs(sin(c.yaw))>abs(cos(c.yaw))?'x':'z',side=across(facing)
 const dir=facing==='x'?sign(-sin(c.yaw)):sign(-cos(c.yaw))
 const lane=round(c[side]/100)*100
 if(!dir||abs(c[side]-lane)>9||!roadKind(facing,lane,c[facing])){c.speed=0;c.track=null;c.path=[];c.idle=true;return false}
 Object.assign(c,{flow:facing,dir,lane,idle:false})
 joinTraffic(c)
 const right=(facing==='z'?-1:1)*dir,offset=(c[side]-lane)*right
 if(c.offset!==3.15)c.offset=abs(offset-inner)<abs(offset-outer)?inner:outer
 return true
}
