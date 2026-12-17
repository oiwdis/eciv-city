import {stairField} from './ground.js'
import * as T from './three.module.min.js'
import {floorData} from './fabric.js'
import {buildRoom} from './rooms.js'
import {shell} from './shell.js'
import {openings,paneFloor,dividerAt} from './openings.js'
import {pose,dist,clamp,mix} from './world.js'
const {max,min,abs,sin,cos,PI,hypot}=Math
const wall={h:999,w:1,d:1}
const stem=(d)=>d===0?'Ground':'Floor '+(d+1)
export function makeSpace(g){
 const fab=g.city.fabric, doors=fab.buildings.flatMap(b=>b.doors),p=g.player
 let loaded=null,entry=null,delay=0,nearest,lastFrame=-1,focusUntil=0
 const windows=openings(g,()=>loaded,change)
 const locks=new Set()
 // A single resident floor is kept alive. Entry and exit both have a preload
 // radius and a larger eviction radius so hovering by a door cannot thrash.
 function unload(){
  if(!loaded)return
  focusUntil=0;g.breachCamera=null
  for(const n of g.people||[])if(n.indoorId===loaded.b.id||n.crossing){
   n.crossing=null;n.indoorId=undefined;n.y=n.base=0;n.roomBound=false
   n.active=n.model.visible=false;n.retry=g.t+1.8
  }
  const {room,detach}=loaded
  g.damage.clear(room.root)
  g.scene.remove(room.root);detach();room.dispose()
  loaded=null;fab.cut.set(0,0,-1,-1);fab.band.set(-1,-1)
 }
 function load(b,f=0){
  if(loaded?.b===b&&loaded.f===f)return loaded
  unload()
  const a=floorData(b,f),D=a.d/2,roof=f===b.levels
  let r=roof?{root:new T.Group(),people:[],points:[],boxes:[],stairs:{x:-1.15,z:-D+5.52},down:{x:1.05,z:-D+5.52},lift:{x:0,z:-D+5.47},spawn:{x:0,z:-D+6.43},dispose(){},update(){}}:buildRoom(g,a,f)
  r.root.position.set(a.x,a.y,a.z);r.root.rotation.y=a.yaw;r.root.updateMatrixWorld(true)
  const detach=shell(g,a,f,r)
  g.scene.add(r.root);r.root.updateMatrixWorld(true)
  const dx=a.s?a.d:a.w,dz=a.s?a.w:a.d
  fab.cut.set(a.x,a.z,dx*.5+(roof?1.1:.415),dz*.5+(roof?1.1:.415))
  // The tallest tower's decorative crown and mast extend 32 m above its deck.
  fab.band.set(a.y-.008,a.y+(roof?34:a.ceiling+.04))
  const points=r.points.slice()
  if(!roof)points.push({...r.stairs,kind:'stairs',to:f+1,label:f+1===a.levels?'Stairs to roof':'Stairs up'})
  if(f>0)points.push({...r.down,kind:'stairs',to:f-1,label:'Stairs down'})
  points.push({...r.lift,kind:'lift'})
  if(!f)for(let door of b.doors){
   const u=b.local(door)
   points.push({x:u.x,z:u.z-door.side*.78,kind:'exit',label:'Leave '+b.title,door})
   points.push({x:u.x+1.24,z:u.z-door.side*.7,kind:'lock',door})
  }
  const toWorld=o=>({...o,...b.world(o.x,o.z),yaw:(o.yaw||0)+b.yaw,y:a.y+(o.y||0)})
  const colliders=r.boxes.map(q=>({...q,...b.world(q.x,q.z),w:b.s?q.d:q.w,d:b.s?q.w:q.d,y:a.y+q.h*.5,room:r}))
  loaded={b,a,f,room:r,points:points.map(toWorld),colliders,detach,roof,title:b.title+'   /   '+(roof?'Roof':a.hero==='home'?'Home':stem(f))}
  r.update(0)
  return loaded
 }
 function focus(b,f=0){
  if(b?.face){f=paneFloor(b);b=b.face.block}
  if(!b||f<0||f>=b.levels)return null
  if((g.inside||g.travel)&&(loaded?.b!==b||loaded.f!==f))return null
  const l=load(b,f)
  focusUntil=g.t+8
  return l
 }
 // Stream the same deck used by the lift before the skids reach it.
 // Keep the exterior flight camera until the pilot steps out.
 function roofBelow(c){
  const b=g.solid(c.x,c.z,0,max(.12,c.y-16))?.b
  if(!b||c.y<b.h)return
  const l=load(b,b.levels)
  focusUntil=g.t+.4
  return l
 }
 function stepOntoRoof(b,dest,yaw){
  const l=load(b,b.levels)
  change({l,enter:true})
  setPos(dest,l.a.y,yaw)
  p.model.visible=true
 }
 function boardFromRoof(){
  change({enter:false})
  p.roomBound=false
  g.snap=true
 }
 function change(t){
  const {l,enter}=t
  if(enter){
   g.inside=l
   entry=l.b.doors[l.b.doors.length>1&&l.b.local(p).z<0?1:0]
   g.notify(l.title,1.7)
  }else{
   g.inside=null;entry=null;delay=1.05
  }
  focusUntil=g.t+3.8
 }
 function setPos(pos,y=0,yaw=g.yaw){
  Object.assign(p,{...pos,y,dy:0,vx:0,vz:0,yaw,speed:0,stairField:null,roomBound:!!g.inside,base:y})
  if(g.car)Object.assign(g.car,{x:p.x,z:p.z,yaw,speed:0,side:0})
  g.yaw=yaw;g.pitch=.103;g.climb=g.rest=null;g.cover=g.crouch=false
  g.tap=g.fire=g.aim=false;g.snap=true
 }
 function enter(d,at=null,drive=false){
  if(!at&&locks.has(d)){g.notify('Door locked');return}
  if(g.car&&!drive)return
  const b=d.b,l=load(b)
  g.inside=l;entry=d
  const u=b.local(at||d),yaw=at?g.yaw:b.yaw+(d.side<0?PI:0)
  if(at){
   const a=abs(u.x)-b.w/2>abs(u.z)-b.d/2?'x':'z'
   u[a]=Math.sign(u[a])*((a==='x'?b.w:b.d)*.5-(drive?3.15:1.98))
  }else u.z=d.side*(b.d*.5-2.44)
  const target=free(u,drive?1.22:.34)
  const speed=g.car?.speed
  setPos(b.world(target.x,target.z),l.a.y,drive?g.car.yaw:yaw)
  if(drive){g.car.indoorId=b.id;g.car.speed=clamp(speed*.14,-2,2);g.car.y=l.a.y;g.pitch=.17}
  g.notify(l.title,2);g.sound.fx('enter')
 }
 function free(u,r){
  let {a,room}=loaded
  for(let i=0;i<250;i++){
   const m=i?.27*Math.sqrt(i):0
   const x=clamp(u.x+cos(i*2.4)*m,-a.w*.5+r+.24,a.w*.5-r-.24),z=clamp(u.z+sin(i*2.4)*m,-a.d*.5+r+.24,a.d*.5-r-.24)
   if(!room.boxes.some(o=>abs(x-o.x)<o.w/2+r&&abs(z-o.z)<o.d/2+r)&&
    !room.panes?.some(v=>!v.broken&&abs(x-v.localX)<v.width*.5+r&&abs(z-v.localZ)<r+.02))return {x,z}
  }
  return room.spawn
 }
 function leave(d=entry,byCar=false){
  if(!g.inside||!d)return
  if(locks.has(d)&&!byCar){g.notify('Unlock this door first');return}
  const b=d.b, u=b.local(d)
  const yaw=b.yaw+(d.side>0?PI:0)
  g.inside=null;entry=null;g.breachCamera=null
  setPos(b.world(u.x,u.z+(byCar?3.38:1.92)*d.side),0,yaw)
  if(g.car){g.car.y=0;delete g.car.indoorId}
  delay=.9;g.sound.fx('exit')
 }
 function floor(f,kind){
  const b=g.inside.b
  if(f<0||f>b.levels)return
  const goingUp=f>g.inside.f
  const l=load(b,f)
  g.inside=l
  const spot=kind==='lift'?l.room.lift:goingUp?l.room.down:l.room.stairs
  const u=free({x:spot?.x??0,z:(spot?.z??0)+.63},.36)
  setPos(b.world(u.x,u.z),l.a.y,b.yaw+PI)
  g.notify(l.title);g.sound.fx('pay')
 }
 function toggle(d){
  if(locks.has(d))locks.delete(d);else locks.add(d)
  g.notify(locks.has(d)?'Door locked':'Door unlocked')
  g.sound.fx('click')
 }
 function solid(x,z,r=.2,h=.1){
  // Pursuers can be on the other side of a window after the player exits.
  const l=g.inside||loaded
  if(!l)return
  const {a,colliders}=l,q=a.local({x,z})
  if(abs(q.x)+r>=a.w*.5-.19||abs(q.z)+r>=a.d*.5-.19)return wall
  for(const v of colliders)if(h<=v.h+a.y&&abs(x-v.x)<v.w*.5+r&&abs(z-v.z)<v.d*.5+r)return v
  return dividerAt(l.room.panes,x,z,r,h)
 }
 function breach(b,at,drive=false){
  if(!drive)return dive()
  if(!g.car||!b||b.kind==='villa'||b.kind==='warehouse'||g.inside||g.death||g.ride)return false
  const u=b.local(at)
  if(abs(u.x)>b.w/2-1.33&&abs(u.z)>b.d/2-1.33)return false
  const paneList=[]
  for(let a of b.panels){
   if(a.id!==11||a.y>2.5||a.h<2.55||a.w<4)continue
   const e=(at.x-a.x)*a.nx+(at.z-a.z)*a.nz
   if(e<-.4||e>2.7)continue
   const t=(at.x-a.x)*a.nz-(at.z-a.z)*a.nx
   const mid=(t+a.w*.5)/a.sx
   for(let i=0;i<a.n;i++)if(abs(i+a.cx-mid)*a.sx<a.sx*.5+1.26)paneList.push(fab.pane(a,i,0))
  }
  if(!paneList.length)return false
  const d=b.doors[b.doors.length>1&&u.z<0?1:0]
  for(const pane of paneList)if(!pane.broken)g.damage.hit({pane,material:'glass',point:pane.center,normal:pane.normal,ground:.095},true)
  if(locks.has(d))locks.delete(d)
  g.auto.crash(g.car,abs(g.car.speed));g.shake=.24
  enter(d,at,true)
  // Keep the chase camera outside the newly opened bay for the first beat.
  // The observer query must run after residents have been registered.
  const first=paneList[0],last=paneList.at(-1)
  const pane={normal:first.normal,center:first.center.clone().lerp(last.center,.5),width:first.width+dist(first.center,last.center)}
  g.breachCamera={l:loaded,pane,until:g.t+.48}
  g.disturbance={x:p.x,z:p.z,time:g.t}
  g.crime(.46)
  for(const n of loaded.room.people)if(n.active&&n.hp>0)n.panic=max(n.panic,10)
  return true
 }
 function dive(){
  if(!g.inside)preload(true)
  return windows.dive()
 }
 function travel(dt){
  const t=g.travel
  if(!t)return
  t.time+=dt
  if(t.pane)return windows.travel(t,dt)
  const k=clamp(t.time/(t.mode==='stairs'?1.22:.88))
  const stairs=t.mode==='stairs'
  if(!t.path&&stairs){
   const {a,room,f,roof}=g.inside
   const up=t.to>f,spot=up?room.stairs:room.down,from=a.local(p)
   t.path={a,from,spot,up,roof}
   p.stairField=!roof&&up?stairField(a,spot):null
  }
  if(k>=.5&&!t.switched){floor(t.to,t.mode);t.switched=true}
  p.speed=0
  if(stairs&&!t.switched){
   const {a,spot,from,up,roof}=t.path
   const x=mix(from.x,spot.x,clamp(k*4)),z=mix(from.z,spot.z-(up&&!roof?1.62:.59),k*2)
   const q=a.world(x,z)
   p.speed=dist(q,p)/max(dt,.001);p.x=q.x;p.z=q.z;p.yaw=a.yaw
   if(p.stairField)p.y=mix(p.y,p.stairField(q.x,q.z),clamp(dt*24))
  }
  pose(p,p.speed>.08?'walk':'idle',dt)
  g.fade=clamp((.41-abs(k-.5))*3.7)
  if(k===1){g.fade=0;g.travel=null}
 }
 function distance(b){
  const x=max(0,abs(p.x-b.x)-(b.s?b.d:b.w)*.5)
  const z=max(0,abs(p.z-b.z)-(b.s?b.w:b.d)*.5)
  return x*x+z*z
 }
 function preload(force=false){
  if(!force&&g.aim&&focusUntil>g.t)return
  if(!force&&lastFrame>=0&&lastFrame+7>=g.frame)return
  lastFrame=g.frame;nearest=null
  let best=(g.aim?16:4.35)**2
  for(const b of fab.buildings){
   const d=distance(b)
   if(d>=best)continue
   const q=b.local(p),edge=abs(q.x)-b.w*.5>abs(q.z)-b.d*.5
   const nx=edge?Math.sign(q.x)*b.c:Math.sign(q.z)*b.s
   const nz=edge?-Math.sign(q.x)*b.s:Math.sign(q.z)*b.c
   const facing=nx*sin(g.yaw)+nz*cos(g.yaw)
   if(d>16&&facing<.47)continue
   const rank=d+(1-facing)*1.03
   if(rank<best){best=rank;nearest=b}
  }
  if(nearest&&(nearest!==loaded?.b||loaded.f)&&(force||!delay&&(!(focusUntil>g.t)||best<7.1)))load(nearest)
 }
 function update(dt){
  delay=max(0,delay-dt)
  if(g.breachCamera&&(g.t>g.breachCamera.until||!g.car||!g.inside))g.breachCamera=null
  if(!g.inside&&!g.ride&&!g.travel&&(!g.car||g.aim)&&!g.death&&!g.menu)preload()
  if(loaded&&!g.inside&&!g.travel&&!(focusUntil>g.t)&&(g.car&&!g.aim||loaded.f||distance(loaded.b)>(g.aim?17:7.5)**2))unload()
  if(loaded){
   loaded.room.slideGlass?.(dt)
   loaded.room.update(dt)
  }
  windows.update(dt)
 }
 function cancel(){
  windows.cancel();g.travel=g.inside=null;p.roomBound=false;p.stairField=null;g.fade=0;entry=null;unload()
 }
 return {load,focus,roofBelow,stepOntoRoof,boardFromRoof,unload,enter,leave,update,solid,breach,dive,travel,doors,toggle,locks,cancel,boom:windows.boom,
  navigate:windows.navigate,get windowPrompt(){return windows.prompt},get loaded(){return loaded}}
}

