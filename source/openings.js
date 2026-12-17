import {pose,dist,clamp,mix,dry,turn} from './world.js'
import {blockedCar,knock} from './contacts.js'
import {slope} from './ground.js'

// The precomputed facade faces and the streamed shell use the same vertical
// bands. An unstreamed decorative tower row has no simulated floor behind it.
export function paneFloor(pane){
 const b=pane?.face?.block
 if(!b)return -1
 const y=pane.center.y
 const f=b.kind==='office'?(y<4.88?0:y<14.67?1+Math.floor((y-4.88)/3.23):4+Math.floor((y-14.67)/b.story)):
  b.kind==='villa'?(y<3.4?0:1):y<4.55?0:1+Math.floor((y-4.55)/3.2)
 return f>=0&&f<b.levels?f:-1
}

const {sin,cos,abs,atan2,PI,min,max,sqrt}=Math
const lerp=(a,b,k)=>a+(b-a)*k
const offset=(p,by,side=0)=>({x:p.center.x+p.normal.x*by+p.normal.z*side,z:p.center.z+p.normal.z*by-p.normal.x*side})
const dot=(p,v)=>(v.x-p.center.x)*p.normal.x+(v.z-p.center.z)*p.normal.z
const across=(p,v)=>(v.x-p.center.x)*p.normal.z-(v.z-p.center.z)*p.normal.x
export const usableOpening=w=>w.h-w.l>=.67&&w.top-w.bottom>=.62&&w.bottom<2
// The root pivots 83 cm below the hips. In a short opening keep the
// horizontal torso centered between rails, not standing on the sill.
export function clearance(w){
 const tight=w.top-w.bottom<1.3
 const peak=tight?(w.top+w.bottom)*.5-.83:min(max(.69,w.bottom+.24),w.top-1.19)
 return {peak,angle:tight?PI*.5:1.36}
}
const checks=(things,x,z,r,h)=>things.some(q=>q.h>h&&abs(x-q.x)<q.w*.5+r&&abs(z-q.z)<q.d*.5+r)
const sprint=g=>g.keys?.has('ShiftLeft')||g.keys?.has('ShiftRight')
export function dividerAt(list,x,z,r,h){
 if(list)for(const q of list){
  if(!q.broken&&h<q.center.y+q.height*.5&&abs(x-q.center.x)<(abs(q.normal.z)*q.width+.04)*.5+r&&abs(z-q.center.z)<(abs(q.normal.x)*q.width+.04)*.5+r)return q
 }
}
export function openings(g,getFloor,change){
 const p=g.player
 let prompt='',cool=0
 function clear(a,l,interior,actor){
  if(interior){
   const u=l.a.local(a)
   if(abs(u.x)>l.a.w*.5-.55||abs(u.z)>l.a.d*.5-.55||checks(l.colliders,a.x,a.z,.33,0))return false
   if(dividerAt(l.room.panes,a.x,a.z,.33,l.a.y+.25))return false
   if(l.room.people.some(n=>n!==actor&&n.active&&n.hp>0&&dist(n,a)<.63))return false
  }else if(!dry(a.x,a.z)||g.solid?.(a.x,a.z,.34)||!actor&&g.people?.some(n=>n.active&&n.hp>0&&dist(n,a)<.55))return false
  return !g.cars||!blockedCar(g,a.x,a.z,interior?l.b.id:undefined,.33)
 }
 function landing(l,w,entering,actor){
  const pane=w.pane,sign=entering?-1:1
  const alongX=abs(pane.normal.x*l.a.c-pane.normal.z*l.a.s)>.5
  // The top two tower floors are set back from the podium. Clear its
  // parapet rather than dropping into the street-level collision volume.
  const inset=.5*(alongX?l.b.w-l.a.w:l.b.d-l.a.d)
  // Shift the landing along the opening when a display, planter or vehicle
  // occupies the near side. Never send the character to the opposite room.
  for(const reach of entering?[1.73,1.28,2.1,.91,2.44]:l.f?[2.79,2.29,3.37,1.85]:[2.18,1.73,1.2,2.55,.93]){
   const d=reach+max(0,inset-1.35)
   for(const u of [0,.44,-.44,.86,-.86]){
    if(abs(u)>.5*pane.width+.11)continue
    const end=offset(pane,d*sign,u)
    if(!clear(end,l,entering,actor))continue
    if(entering){
     // Low counters can be cleared by a vault. A wall cannot.
     let failed=false
     for(let k=.4;k<d;k+=.25){
      const q=offset(pane,-k,u*k/d)
      if(checks(l.colliders,q.x,q.z,.23,1.09)||dividerAt(l.room.panes,q.x,q.z,.22,l.a.y+1)){failed=true;break}
     }
     if(failed)continue
    }
    return end
   }
  }
 }
 function find(){
  const l=getFloor()
  if(!l||l.roof||g.car||g.entry||g.travel||g.rest||g.ride||g.death||g.menu||g.loot||g.climb||g.ragdolls?.has(p)||cool>g.t)return
  const inside=g.inside===l
  if(!inside&&(l.f>0||abs(p.y)>.35)||inside&&abs(p.y-l.a.y)>.34)return
  let best=null,rank=Infinity
  const sign=inside?1:-1
  for(const w of l.room.windows||[]){
   if(!usableOpening(w))continue
   const pane=w.pane,normal=pane.normal
   const d=-dot(pane,p)*sign
   if(d<-.12||d>2.59)continue
   const side=abs(across(pane,p))
   if(side>pane.width/2+(pane.broken?.95:.44))continue
   const facing=-(normal.x*sin(g.yaw)+normal.z*cos(g.yaw))*sign
   if(facing<.31)continue
   const gaze=1.42-Math.tan(clamp(g.pitch||0,-.9,.9))*d
   const score=d+side*.88-facing*.72-(pane.broken?.72:0)+abs(gaze-(w.bottom+w.top)*.5)*.18
   if(score<rank){
    if(inside){
     let blocked=false
     for(let k=.2;k<.98;k+=.16){
      const x=lerp(p.x,pane.center.x,k),z=lerp(p.z,pane.center.z,k)
      if(checks(l.colliders,x,z,.18,1.1)||dividerAt(l.room.panes,x,z,.16,l.a.y+1)){blocked=true;break}
     }
     if(blocked)continue
    }
    const end=landing(l,w,!inside)
    if(end){best={l,w,pane,end,enter:!inside};rank=score}
   }
  }
  if(inside)for(const pane of l.room.panes||[]){
   const d=dot(pane,p),sign=d>0?-1:1
   if((pane.sliding&&pane.localX!==pane.initialX)||abs(d)>1.82||abs(across(pane,p))>pane.width*.49)continue
   if((pane.normal.x*sin(g.yaw)+pane.normal.z*cos(g.yaw))*sign>-.75)continue
   const end=offset(pane,1.32*sign)
   if(abs(d)<rank&&clear(end,l,true))best={l,w:{bottom:.04,top:pane.height},pane,end,enter:true,internal:sign}
  }
  return best
 }
 function begin(a){
  const {pane,l,w,end,enter}=a
  if(!pane.broken){
   g.damage.hit({pane,point:pane.center,normal:pane.normal,material:'glass',ground:l.a.y+.02},true)
   g.crime(.46)
   if(g.hurt)g.hurt(4)
   if(g.death)return true
  }
  const sign=a.internal||(enter?-1:1),yaw=atan2(-pane.normal.x*sign,-pane.normal.z*sign)
  const from={x:p.x,z:p.z,y:p.y},base=enter?l.a.y:slope(end.x,end.z)
  const arc=clearance(w),peak=l.a.y+arc.peak,fall=!enter&&l.f>0
  g.travel={mode:'dive',from,to:end,yaw,pane,l,enter,time:0,base,peak,fall,angle:arc.angle,
   headroom:l.a.y+w.top-.25,sill:l.a.y+w.bottom+.09,
   phase:fall?.64+max(0,dist(end,pane.center)-3)*.08:.73,drop:fall?sqrt((peak-base)/9):0}
  g.tap=g.aim=g.fire=g.cover=g.crouch=false;g.reload=g.actionTime=0
  p.dy=0;p.vx=p.vz=0;p.speed=0;prompt='';g.sound.fx('jump')
  return true
 }
 function dive(){
  const q=find()
  return q&&(q.pane.broken||sprint(g))?begin(q):false
 }
 function update(dt){
  const auto=sprint(g)&&g.keys?.has('KeyW')
  const a=find()
  prompt=a?(a.pane.broken?'Space   Jump through':'Shift + Space   Dive through'):''
  if(auto&&a?.pane.broken&&abs(dot(a.pane,p))<.96)begin(a)
 }
 function finish(t){
  cool=g.t+.51;g.travel=null;g.fade=0
  p.dy=0;p.speed=0;p.y=t.base;p.base=t.base
  p.model.rotation.x=0
  pose(p,'idle',.016)
 }
 function travel(t,dt){
  const {from,to,peak,enter,base,yaw,pane,phase}=t
  const k=clamp(t.time/phase),dive=sin(k*PI)
  const center=pane.center
  const a=k<=.5?from:center,b=k<=.5?center:to,q=k<=.5?2*k:2*k-1
  p.x=lerp(a.x,b.x,q);p.z=lerp(a.z,b.z,q)
  p.y=k<=.5?lerp(from.y,peak,sin(q*PI*.5)):t.fall?peak:lerp(peak,base,1-cos(q*PI*.5))
  p.yaw=turn(p.yaw,yaw,dt*24)
  if(!t.switched&&k>=.5){if(!pane.interior)change(t);t.switched=true}
  p.roomBound=!!g.inside;p.base=g.inside?.a.y||0
  const age=t.time-phase
  if(age<0){
   t.lift=min(1.61,t.headroom-p.y)
   tilt(p,dt,-t.angle*dive)
   return
  }
  t.lift=1.61
  if(!t.fall){finish(t);return}
  const elapsed=min(age,t.drop)
  p.y=peak-9*elapsed*elapsed
  if(age<t.drop){
   tilt(p,dt,-.14*sin(elapsed/t.drop*PI))
   return
  }
  p.y=base
  if(!t.landed){
   t.landed=true
   const impact=18*t.drop
   g.sound.fx('hit',.65)
   if(impact>8.15)g.hurt?.(Math.round((impact-8.15)*4.8))
   if(g.death)return
   if(impact>15){
    finish(t)
    knock(g,p,{duration:1.7,vx:-sin(yaw)*1.36,vz:-cos(yaw)*1.36,vy:-1.9})
    return
   }
  }
  const roll=clamp((age-t.drop)/.53)
  p.ducking=true;tilt(p,dt,-PI*2*roll,'crouch',.63);p.ducking=false
  if(roll>=1)finish(t)
 }
 function boom(x,z,r,h){
  const t=g.travel||g.breachCamera
  if(!t?.pane||t.pane.interior)return g.inside?g.space.solid(x,z,r,h):g.solid(x,z,r,h)
  const {l,pane}=t,v={x,z}
  const normal=dot(pane,v),inside=normal<0
  if(abs(across(pane,v))<=max(1.15,pane.width*.49)&&abs(normal)<.68){
   if(t.fall&&t.time>=t.phase&&h<t.sill)return true
   return
  }
  if(inside){
   const u=l.a.local(v)
   if(abs(u.x)>l.a.w/2-.15||abs(u.z)>l.a.d/2-.15)return true
   return checks(l.colliders,x,z,r,h-l.a.y)
  }
  return g.solid(x,z,r,h)
 }
 function cancel(){cool=0;prompt='';p.model&&(p.model.rotation.x=0)}
 return {get prompt(){return prompt},dive,travel,update,cancel,boom,navigate:makeRoutes(g,getFloor,landing)}
}
// Tilt about the hips, keeping the root animation's rotational pivot above the ground.
function tilt(n,dt,angle,anim='jump',pivot=.83){
 pose(n,anim,dt)
 const m=n.model
 m.rotation.set(angle,n.yaw,0,'YXZ')
 m.position.y+=(1-cos(angle))*pivot
 m.position.x-=sin(n.yaw)*sin(angle)*pivot
 m.position.z-=cos(n.yaw)*sin(angle)*pivot
}

function makeRoutes(g,getFloor,landing){
 // World agents keep their pool slot and animated rig while passing the portal.
 // Only geometry tests change as they reach the other side of the facade.
 function move(n,dest,dt,interior,l){
  const angle=atan2(n.x-dest.x,n.z-dest.z),speed=3.95
  for(const a of [0,.63,-.63,1.19,-1.19,1.58,-1.58]){
   const yaw=angle+a
   const x=n.x-sin(yaw)*speed*dt,z=n.z-cos(yaw)*speed*dt
   if(interior?g.space.solid(x,z,.26,l.a.y+.46):g.solid(x,z,.26))continue
   if(blockedCar(g,x,z,interior?l.b.id:undefined,.22))continue
   if(g.people.some(q=>q!==n&&q.active&&q.hp>0&&dist(q,{x,z})<.6&&dist(q,n)>dist(q,{x,z})))continue
   n.yaw=turn(n.yaw,yaw,dt*13)
   n.x=x;n.z=z;n.speed=speed
   pose(n,'run',dt,n.role==='cop'?2:0)
   return true
  }
  n.speed=0;pose(n,'idle',dt,n.role==='cop'?2:0)
  return true
 }
 return function navigate(n,dt,hostile){
  const l=getFloor(),player=g.player
  if(!l||l.roof||l.f||n.home)return false
  const t=n.crossing
  if(t){
   t.age+=dt
   const k=clamp(t.age/.6),f=sin(PI*k)
   n.x=mix(t.from.x,t.to.x,k);n.z=mix(t.from.z,t.to.z,k)
   n.y=t.floor+f*t.peak;n.yaw=t.yaw;n.speed=0
   if(k>.5)n.indoorId=t.inside?l.b.id:undefined
   tilt(n,dt,-t.angle*f)
   if(k===1){
    n.crossing=null;n.base=n.y=t.inside?l.a.y:0;n.roomBound=t.inside
    n.coolPortal=g.t+1.4
   }
   return true
  }
  const inside=n.indoorId===l.b.id
  if(inside&&(g.inside===l||!hostile&&(n.coolPortal>g.t||n.panic>0))){
   if(hostile&&g.los(n,player)&&dist(n,player)<(g.stars===1?1.67:13.9))return false
   if(hostile)return move(n,player,dt,true,l)
   n.speed=0;pose(n,'crouch',dt)
   return true
  }
  if(!inside&&(!hostile||!g.inside||n.role!=='cop')&&!(n.role==='civilian'&&n.panic>0&&!g.inside))return false
  if(n.coolPortal>g.t&&!inside)return false
  let best=hostile?17:6,via=null
  for(const w of l.room.windows||[]){
   if(!w.pane.broken||!usableOpening(w))continue
   const pane=w.pane,start=offset(pane,inside?-1.05:1.05),to=offset(pane,inside?1.36:-1.36)
   if(inside?dot(pane,n)>.2:dot(pane,n)<.16)continue
   const d=dist(n,start)
   if(d>best||!hostile&&!inside&&dist(player,to)<=dist(player,n))continue
   const end=landing(l,w,!inside,n)
   if(end){best=d;via={start,pane,end,w}}
  }
  if(!via)return false
  if(best>.72)return move(n,via.start,dt,inside,l)
  const {pane,w,end}=via
  n.crossing={age:0,from:{x:n.x,z:n.z},to:end,yaw:atan2(n.x-end.x,n.z-end.z),inside:!inside,...clearance(w),floor:l.a.y}
  return true
 }
}

