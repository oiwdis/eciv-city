import {land,neighbors,roadKind,signalAt,signalCycle} from './atlas.js'
import {size} from './contacts.js'
import {streetCar} from './motors.js'
const {abs,atan2,cos,hypot,max,min,PI,sign,sin,sqrt}=Math
const clamp=(v,a,b)=>max(a,min(b,v))
const cross=axis=>axis==='z'?'x':'z'
const right=c=>(c.flow==='z'?-1:1)*c.dir
const heading=c=>c.flow==='z'?(c.dir<0?0:PI):-c.dir*PI/2
const velocity=(a,axis)=>-(a.speed||0)*(axis==='z'?cos(a.yaw):sin(a.yaw))
const onRoad=a=>a.active&&a.indoorId==null&&streetCar(a)&&!(a.y>1.15)
const onFoot=g=>!g.car&&!g.inside&&!g.ride&&!g.death&&!(g.player.y>1.5)
const pedestrian=n=>n.active&&n.hp>0&&n.indoorId==null&&!(n.y>1.5)
const inner=1.94,outer=5.18
const single=kind=>kind==='dirt'||kind==='bridge'||kind==='causeway'
// Side roads and traffic turning back from the map boundary yield to
// approaching vehicles on the highway. Keep the stopping line outside both lanes.
export function crossingSpeed(g,c,next,gap,v){
 if(Math.abs(next)!==400||Math.abs(c.lane)===400||gap>36||gap<7)return v
 const longitudinal=c.flow==='z'
 const stop=Math.max(0,gap-10)
 const arrival=stop/Math.max(4,Math.abs(c.speed))
 for(const a of g.cars){
  if(a===c||!a.active||a.type==='boat'||a.indoorId!==undefined)continue
  const lateral=Math.abs((longitudinal?a.z:a.x)-next)
  if(lateral>8.7)continue
  const speed=-a.speed*(longitudinal?sin(a.yaw):cos(a.yaw))
  if(abs(speed)<3)continue
  const eta=(longitudinal?c.x-a.x:c.z-a.z)/speed
  if(eta>=-.22&&eta<arrival+2.23)return min(v,stop*1.41)
 }
 return v
}

// The centre line is c.lane. Offsets are measured to the driver's right.
export function joinTraffic(c){
 const kind=roadKind(c.flow,c.lane,c[c.flow])
 const disposition=(((c.i||0)*37+11)%97)/96
 const offset=single(kind)?3.15:disposition>.62?inner:outer
 Object.assign(c,{traffic:true,driver:true,blocked:0,offset,disposition,kind,change:null,corner:null,
  junction:null,indicator:0,braking:false,nextHorn:0,nextChange:0,hesitate:0})
}
export function startTraffic(g,c){
 joinTraffic(c)
 const axis=c.flow,side=cross(axis)
 const occupied=g.cars.some(a=>a!==c&&onRoad(a)&&abs(a[axis]-c[axis])<12&&abs(a[side]-c.lane-right(c)*outer)<2.4)
 if(c.offset===outer&&occupied)c.offset=inner
 c[side]=c.lane+right(c)*c.offset
 Object.assign(c,{damage:0,fire:0,hit:0,alarm:0,swerve:0,air:0,y:0,wreck:0,spin:0,sliding:0,side:0,steer:0,lean:0})
 const j=c.junction=route(c),gap=abs(j.v-c[axis])
 if(j.signal&&gap>10&&gap<42){
  const phase=signalCycle(g.t)
  if(phase.axis!==axis||!phase.green)c.speed=min(c.speed,stopSpeed(gap-14.8-size(c)[1],3.4))
 }
}

// Decide before the stop line. Prefer the exit served by the current lane.
function route(c){
 const axis=c.flow,side=cross(axis),v=100*(c.dir>0?Math.floor(c[axis]/100)+1:Math.ceil(c[axis]/100)-1)
 const x=axis==='x'?v:c.lane,z=axis==='z'?v:c.lane
 const links=neighbors(x,z),straight=links.some(a=>a[axis]===v+c.dir*100)
 const exits=links.filter(a=>a[axis]===v)
 const preferred=exits.find(a=>sign(a[side]-c.lane)===right(c)*(c.offset===outer?1:-1))
 const take=!straight||preferred&&Math.random()<(c.kind==='highway'?.08:.27)
 const exit=take&&(preferred||exits[0])
 const dir=exit?sign(exit[side]-c.lane):0
 return {x,z,v,signal:signalAt(x,z),straight,turn:dir*right(c),dir,reverse:!straight&&!exit,committed:false}
}

function beginTurn(c,j){
 const side=cross(c.flow),flow=j.reverse?c.flow:side
 const end={flow,dir:j.reverse?-c.dir:j.dir}
 end.lane=j.reverse?c.lane:j.v
 end[flow]=j[flow]+end.dir*10
 const kind=roadKind(end.flow,end.lane,end[flow])
 end.offset=single(kind)?3.15:single(c.kind)?(j.turn>0?outer:inner):c.offset
 end[cross(flow)]=end.lane+right(end)*end.offset
 const a={x:c.x,z:c.z},b={x:c.x,z:c.z},d={x:end.x,z:end.z}
 // A cubic with tangents parallel to the incoming and outgoing lanes.
 b[c.flow]+=c.dir*(j.reverse?9:abs(end[c.flow]-c[c.flow])*.55)
 d[flow]-=end.dir*(j.reverse?9:abs(end[flow]-c[flow])*.55)
 c.corner={a,b,d,end,k:0}
}
function followTurn(c,dt){
 const curve=c.corner,{a,b,d,end}=curve
 const k=curve.k,h=1-k
 const tangent=axis=>3*(h*h*(b[axis]-a[axis])+2*k*h*(d[axis]-b[axis])+k*k*(end[axis]-d[axis]))
 const dx=tangent('x'),dz=tangent('z')
 const u=curve.k=min(1,k+max(0,c.speed)*dt/max(.1,hypot(dx,dz))),v=1-u
 for(const axis of ['x','z'])c[axis]=v**3*a[axis]+3*v*v*u*b[axis]+3*v*u*u*d[axis]+u**3*end[axis]
 c.yaw=atan2(-dx,-dz)
 if(u===1){
  Object.assign(c,end)
  c.yaw=heading(c);c.junction=c.corner=null
  c.kind=roadKind(c.flow,c.lane,c[c.flow])
 }
}

// Project both bumpers into the intended lane, including cars merging from it.
function laneClear(g,c,offset){
 const axis=c.flow,side=cross(axis),line=c.lane+right(c)*offset
 // Leave the whole path clear while signalling and moving across.
 const low=min(c[side],line)-1.65,high=max(c[side],line)+1.65
 function inPath(n){
  const ahead=(n[axis]-c[axis])*c.dir
  return ahead> -3&&ahead<max(10,c.speed*2.4)&&n[side]>low&&n[side]<high
 }
 if(onFoot(g)&&inPath(g.player))return false
 for(const n of g.people)if(pedestrian(n)&&inPath(n))return false
 for(const a of g.cars){
  if(a===c||!onRoad(a))continue
  const ahead=(a[axis]-c[axis])*c.dir
  if(abs(ahead)>55)continue
  const merging=a.change&&a.traffic&&a.flow===axis&&a.lane===c.lane&&a.dir===c.dir&&a.change.to===offset
  if(!merging&&abs(a[side]-line)>2.65)continue
  const closing=c.speed-velocity(a,axis)*c.dir
  if(ahead>-(8+max(0,-closing)*2.4)&&ahead<10+max(0,closing)*2.3)return false
 }
 return true
}
function changeLane(g,c,to){
 if(!laneClear(g,c,to))return
 c.change={to,at:g.t+.45}
 c.nextChange=g.t+3.5
}
function steer(g,c,dt){
 const axis=c.flow,side=cross(axis),start=c[side],change=c.change
 let offset=c.offset
 if(change){
  c.indicator=sign(change.to-c.offset)
  if(g.t>=change.at){
   if(!change.started&&!laneClear(g,c,change.to))c.change=null
   else{
    change.started=true
    offset=change.to
   }
  }
 }
 const target=c.lane+right(c)*offset
 const step=min(2.6,max(0,c.speed)*.65)*dt
 c[side]+=clamp((target-start)*dt*3.7,-step,step)
 if(change&&change.started&&abs(target-c[side])<.13){c.offset=offset;c.change=null}
 const lateral=(c[side]-start)/dt
 const angle=heading(c)-atan2(lateral*right(c),max(1,c.speed))
 c.yaw+=atan2(sin(angle-c.yaw),cos(angle-c.yaw))*min(1,dt*9)
}

// A car already in the junction clears it first. On unmarked crossings
// yield to the highway or to traffic arriving from the right.
function conflict(g,c,j,gap){
 const axis=c.flow,side=cross(axis),priority=abs(c.lane)===900||abs(c.lane)===400
 for(const a of g.cars){
  if(a===c||!onRoad(a)||abs(a.x-j.x)>63||abs(a.z-j.z)>63)continue
  const lateral=a[side]-c.lane,along=(a[axis]-j.v)*c.dir
  const approach=velocity(a,side)
  if(a.traffic&&a.junction?.x===j.x&&a.junction.z===j.z){
   // A stopped oncoming queue will accelerate on the same green. Give
   // through traffic priority even before its first driver starts moving.
   if(j.turn<0&&a.flow===axis&&a.dir!==c.dir&&!a.junction.turn&&
      along>0&&along<max(25,a.speed*3.2+9))return true
   // At the end of a boulevard both lanes can be forced to make the same
   // turn. Stagger their entry so a long van can swing through safely.
   if(j.turn&&a.flow===axis&&c.dir===a.dir&&a.junction.turn===j.turn&&a.offset!==c.offset&&
      (a.junction.committed||a.corner||abs(along)<25&&(c.offset-a.offset)*j.turn<0))return true
   if(a.corner&&a.flow!==axis)return true
  }
  if(abs(along)<8.8&&abs(lateral)<9.5&&abs(approach)>1.2)return true
  if(j.turn<0&&along>0&&lateral*right(c)<0&&abs(lateral)<7.4&&
     velocity(a,axis)*c.dir< -1&&along<abs(a.speed)*2.4+6&&!a.junction?.turn)return true
  if(j.signal||abs(along)>7.6||abs(approach)<1||lateral*approach>=0)continue
  const eta=abs(lateral/approach)
  if(eta>gap/max(5,c.speed)+1.4)continue
  if(abs(j.v)===900||!priority&&(lateral*right(c)>0||eta<1))return true
 }
 return false
}

// Braking distance under constant deceleration, easing through the final metre.
const stopSpeed=(room,brake)=>max(0,min(room*2,sqrt(max(0,2*brake*room))))
export function driveTraffic(g,c,dt){
 const p=g.player,axis=c.flow,side=cross(axis),speed=max(0,c.speed),wet=g.wet||0,yaw=c.yaw
 const [width,length]=size(c),temper=c.disposition
 const brake=4.6-wet*1.45,headway=1.65-.67*temper+.52*wet
 const j=c.junction??=route(c),gap=(j.v-c[axis])*c.dir
 const limit=c.kind==='dirt'?10.5:c.kind==='highway'?23:abs(c.lane)===400?19:14
 const cruise=limit*(.87+.22*temper)*(1-.17*(c.flats||0))*(1-wet*.21)
 const danger=g.t-g.danger<1.6&&hypot(c.x-p.x,c.z-p.z)<33
 let target=cruise*(danger?1.23:1),halt=false,blocked=false
 c.indicator=0
 if(!j.committed&&gap>10){
  // Commit on amber only if a comfortable stop is no longer possible.
  const room=gap-14.8-length
  if(j.signal){
   const phase=signalCycle(g.t),same=phase.axis===axis
   if(same&&phase.amber){
    // Decide only once, before braking changes the stopping distance.
    j.stopOnAmber??=speed<=2||room>=speed*.32+speed*speed/(2*brake)
    halt=j.stopOnAmber
    j.committed=!halt
   }else{
    j.stopOnAmber=null
    halt=!(same&&phase.green)
   }
  }
  if(!j.committed&&!halt&&gap<34)halt=conflict(g,c,j,gap)
  if(halt)target=min(target,stopSpeed(room,brake))
  else if(room<-.25)j.committed=true
  if(!j.signal)target=crossingSpeed(g,c,j.v,gap,target)
 }
 if(j.turn||j.reverse){
  const turnSpeed=j.reverse?3.4:j.turn>0?4.7:7.6
  if(gap<37)c.indicator=j.turn||-1
  target=min(target,sqrt(turnSpeed**2+2*brake*max(0,gap-10)))
 }
 // Scan the swept lane rather than just the centre of the car. A merging
 // driver keeps watching the original lane until the rear has moved clear.
 const s=-sin(c.yaw),t=-cos(c.yaw)
 const future=c.change?.started?c.lane+right(c)*c.change.to:c[side]
 const low=min(c[side],future),high=max(c[side],future)
 let lead=null,nearest=65
 for(const a of g.cars){
  if(a===c||!onRoad(a))continue
  const dx=a.x-c.x,dz=a.z-c.z
  if(abs(dx)>68||abs(dz)>68)continue
  const ahead=c.corner?dx*s+dz*t:(a[axis]-c[axis])*c.dir
  if(ahead<=0||ahead>nearest+4||c.corner&&ahead>9)continue
  const lateral=c.corner?abs(dx*t-dz*s):max(low-a[side],a[side]-high)
  if(lateral>4)continue
  const [w,l]=size(a),projection=c.corner?abs(s*sin(a.yaw)+t*cos(a.yaw)):abs(axis==='x'?sin(a.yaw):cos(a.yaw))
  const across=sqrt(max(0,1-projection*projection))
  if(lateral>width+w*projection+l*across+.23)continue
  const room=ahead-length-l*projection-w*across
  if(room>=nearest)continue
  const pace=velocity(a,axis)*c.dir
  if(pace< -2&&room>12)continue
  lead=a;nearest=room
 }
 if(lead){
  const pace=max(0,velocity(lead,axis)*c.dir)
  const space=nearest-(!lead.traffic&&pace<1?4.5:1.45)
  const follow=pace+(space-headway*pace)*.82
  target=min(target,max(0,follow),sqrt(max(0,pace**2+2*brake*space)))
  blocked=nearest<9&&pace<1&&(!lead.traffic||lead.hit>0)
  // The passing lane stays on our side of the centre line. Allow space
  // for a signal and for the entire manoeuvre before the next crossing.
  if(c.offset===outer&&!c.change&&(!halt||gap>42)&&g.t>c.nextChange&&j.straight&&
     gap>max(24,speed*2.2+11)&&gap<91&&pace<cruise-1.6&&nearest<max(20,speed*2.4)){
   changeLane(g,c,inner)
   if(c.change)j.turn=0
  }
  if(c.change?.started&&nearest>1.1&&pace<1&&!halt)target=max(target,min(1.8,nearest-1))
 }else if(c.offset===inner&&!c.change&&!single(c.kind)&&!halt&&!j.turn&&!j.reverse&&
          gap>max(34,speed*2.6+11)&&gap<88&&g.t>c.nextChange&&temper<.72){
  changeLane(g,c,outer)
 }
 // Predict crossing pedestrians at the time our bumper would reach them.
 function yieldTo(n){
  const dx=n.x-c.x,dz=n.z-c.z
  if(abs(dx)>43||abs(dz)>43)return
  const along=dx*s+dz*t-length
  if(along< -length||along>max(8,speed*2.4))return
  const sideGap=dx*t-dz*s
  const drift=(n.speed||0)*(s*cos(n.yaw||0)-t*sin(n.yaw||0))*clamp(along/max(speed,4),0,1.45)
  if(min(abs(sideGap),abs(sideGap+drift))>width+.6&&sideGap*(sideGap+drift)>0)return
  target=min(target,stopSpeed(along-1.25,brake))
  if(n===p&&along<9)blocked=true
 }
 if(onFoot(g))yieldTo(p)
 for(const n of g.people)if(pedestrian(n))yieldTo(n)

 if(c.hit>0||c.sliding>.95){target=0;c.indicator=2}
 if(blocked&&!halt&&speed<2){
  c.blocked+=dt
  const patience=3.6-2.5*temper
  if(c.blocked>=patience&&g.t>=c.nextHorn){
   const volume=clamp(1-hypot(p.x-c.x,p.z-c.z)/42,0,1)
   const impatient=c.blocked>patience+1
   if(volume)g.sound.fx('horn',volume*(impatient?1:.58+.38*temper))
   c.nextHorn=g.t+patience+(impatient?.6:1.5)
  }
 }else c.blocked=0
 if(target<.1&&speed<.2)c.hesitate=g.t+.23+(1-temper)*.45
 if(c.hesitate>g.t)target=0
 const accel=(c.type==='van'||c.type==='pickup'?2.1:2.75)+temper
 c.speed=max(0,speed+clamp(target-speed,-(9.5-wet*2.4)*dt,accel*dt))
 c.braking=speed-c.speed>dt*.85||c.speed<.25
 if(!c.corner&&(j.turn||j.reverse)&&gap<=10)beginTurn(c,j)
 if(c.corner)followTurn(c,dt)
 else{
  c[axis]+=c.dir*c.speed*dt
  steer(g,c,dt)
  if(gap<0){
   c.junction=null
   c.kind=roadKind(axis,c.lane,c[axis])
   if(single(c.kind))c.offset=3.15
   else if(c.offset===3.15)c.offset=inner
  }
 }
 // Match the front wheels and the driver's hands to the curve of the path.
 const curvature=sin(yaw-c.yaw)/(max(1,c.speed)*dt)
 const wheel=clamp(atan2(2.7*curvature,1)/.491,-1,1)
 c.steer=(c.steer||0)+(wheel-(c.steer||0))*min(1,dt*9)
 return land(c.x,c.z)&&abs(c[c.flow])<=1220
}
