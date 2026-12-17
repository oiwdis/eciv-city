// Concatenated with the main module ONLY in work/expansion/reel-drive.
// Stage a vehicle and player once before each independent journey. The
// observation loop below does not write to game state during a drive.
import {land as testDry,roadUnder as testRoad} from './atlas.js'
let driveCar,roadSample,roadFleet,watchCrossings
function beginRoadTest({x,z,yaw,traffic,tint,hour,commute}){
 watchCrossings=commute
 if(roadSample)throw Error('Previous drive not finished')
 if(g.car&&Math.abs(g.car.speed)>1.2)throw Error('Vehicle must stop before next journey')
 if(g.car){g.car=null;g.player.model.visible=true}
 if(driveCar){driveCar.active=false;driveCar.model.visible=false}
 g.guide=null;g.keys.clear();g.aim=g.fire=g.tap=g.swim=g.flight=false
 g.menu='';g.death=g.travel=g.entry=g.rest=null
 g.toss?.cancel?.();g.clearHeat();g.space.cancel();g.actions.cancel()
 roadFleet??=g.cars.filter(a=>a.pool)
 for(const a of roadFleet){
  a.pool=traffic
  if(!traffic){a.traffic=false;a.active=false;a.model.visible=false}
 }
 Object.assign(g.player,{x:x-2.26*Math.cos(yaw),z:z+2.26*Math.sin(yaw),yaw,y:0,dy:0,base:0,vx:0,vz:0,speed:0})
 Object.assign(g,{hour,pitch:.167,yaw,snap:true,change:g.t+360,weather:0,forecast:0,wet:0,cyclone:false,waypoint:null})
 driveCar=g.spawn('vexa',x,z,yaw,tint,{wheels:1,engine:3})
 return {ambientPool:roadFleet.length,grade:g.grade,blocked:!!g.solid(x,z,1.5),scene:districtAt(x,z).id}
}
function roadState(){
 const c=driveCar
 let near=0
 for(const a of g.cars)if(a.active&&a.traffic){
  const dx=a.x-c.x,dz=a.z-c.z,h=-dx*Math.sin(c.yaw)-dz*Math.cos(c.yaw)
  if(h>5&&h<51&&Math.abs(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw))<h*.58)near++
 }
 const cross=[]
 if(watchCrossings)for(const a of g.cars){
  if(a===c||!a.active||a.y>2||a.indoorId!==undefined)continue
  const dx=a.x-c.x,dz=a.z-c.z
  if(dx*dx+dz*dz>98*98)continue
  cross.push([dx,dz,-a.speed*Math.sin(a.yaw),-a.speed*Math.cos(a.yaw),a.corner?1:0])
 }
 return {near,cross,x:c.x,z:c.z,y:c.y,yaw:c.yaw,steer:c.steer,v:c.speed,hit:c.hit,damage:c.damage,clock:g.t,entry:!!g.entry,dead:!!g.death,
  menu:g.menu,info:g.message,car:g.car===c,zone:districtAt(c.x,c.z).id,traffic:g.cars.filter(a=>a.active&&a.traffic).length}
}
function watchRoad(){
 if(g.car!==driveCar)throw Error('Expected seated driver')
 const c=driveCar
 let x=c.x,z=c.z,last=0
 const m=roadSample={start:[x,z],hour:g.hour,grade:g.grade,contacts:[],
  meters:0,top:0,lowest:0,hits:0,maxDamage:0,maxStep:0,maxTraffic:0,wetFrames:0,offRoadFrames:0,
  zones:[],points:[],frameTimes:[],interrupted:false,gradeChanged:false,visible:true}
 let priorHit=0,sample=0
 const log=now=>{
  if(roadSample!==m)return
  const movement=Math.hypot(c.x-x,c.z-z)
  m.maxStep=Math.max(m.maxStep,movement)
  m.meters+=movement;x=c.x;z=c.z
  m.top=Math.max(m.top,c.speed);m.lowest=Math.min(m.lowest,c.y)
  m.maxDamage=Math.max(m.maxDamage,c.damage)
  if(c.hit>0&&priorHit<=0){
   m.hits++
   const cars=g.cars.filter(q=>q!==c&&q.active&&Math.hypot(q.x-c.x,q.z-c.z)<8).map(q=>[q.id,q.x,q.z,q.saga,q.speed,q.cop])
   m.contacts.push({x,z,cars,t:g.t})
  }
  priorHit=c.hit
  if(g.car!==c||g.death||g.menu)m.interrupted=true
  if(g.grade!==m.grade)m.gradeChanged=true
  if(!testDry(x,z))m.wetFrames++
  if(!testRoad(x,z,10.8))m.offRoadFrames++
  if(document.visibilityState!=='visible'||!document.hasFocus())m.visible=false
  if(last)m.frameTimes.push(now-last)
  last=now
  if(g.t>sample){
   const zone=districtAt(x,z).id
   if(m.zones.at(-1)!==zone)m.zones.push(zone)
   const traffic=g.cars.filter(a=>a.active&&a.traffic).length
   m.maxTraffic=Math.max(m.maxTraffic,traffic)
   m.points.push([+g.t.toFixed(2),+x.toFixed(2),+z.toFixed(2),+c.speed.toFixed(2),traffic])
   sample=g.t+.16
  }
  requestAnimationFrame(log)
 }
 requestAnimationFrame(log)
}
function finishRoadTest(){
 const m=roadSample
 roadSample=null
 if(!m)return null
 const ms=m.frameTimes.sort((a,b)=>a-b),count=ms.length
 delete m.frameTimes
 const total=ms.reduce((a,b)=>a+b,0)
 const f=x=>Math.round(x*100)/100
 Object.assign(m,{frames:count,seconds:f(total/1000),fps:f(count*1000/total),p95ms:f(ms[Math.floor(.95*count)]),p99ms:f(ms[Math.floor(.99*count)]),
 maxMs:f(ms.at(-1)),over50ms:ms.filter(v=>v>50.1).length,meters:f(m.meters),maxStep:f(m.maxStep),top:f(m.top),lowest:f(m.lowest),end:[driveCar.x,driveCar.z]})
 return m
}
Object.assign(testRec,{beginRoadTest,roadState,watchRoad,finishRoadTest})
