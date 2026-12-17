// Test actual skeleton transforms and shoe contacts, not just the desired foot targets.
import {human} from '../source/models.js'
import {Vector3} from '../source/three.module.min.js'
import {street,slope,stairField} from '../source/ground.js'
import assert from 'node:assert/strict'
const dt=1/60
function test(role,speed,grade,rate=60,turn=0){
 const m=human(role==='player'?20:5,1,role),data=m.userData
 const {rig,gait}=data
 let step=1/rate,root=m.position,steps=0,drift=0,heightError=0,headMin=4,headMax=-4,last=[null,null],samples=0,armMin=10,armMax=-10
 const floor=grade==='slope'?street:grade==='stairs'?stairField({y:0,local:a=>a},{z:.68}):()=>0
 root.set(grade==='slope'?-104:0,0,grade==='slope'?254:grade==='stairs'?.27:0)
 data.floorBound=true
 data.groundAt=floor
 for(let i=0;i<rate*(grade==='stairs'?1.75:grade==='slope'?4:3.5);i++){
  const v=i<rate*.18?0:speed,ang=m.rotation.y+=step*turn
  root.x-=Math.sin(ang)*v*step;root.z-=Math.cos(ang)*v*step;root.y=floor(root.x,root.z)
  data.pose(v>3?'run':v?'walk':'idle',i*step,0,1,step,v,false)
  m.updateMatrixWorld(true)
  if(i<rate*.52)continue
  const height=rig.head.getWorldPosition(new Vector3()).y-root.y
  headMin=Math.min(height,headMin);headMax=Math.max(height,headMax)
  armMin=Math.min(armMin,rig.limbs[1].arm.rotation.x);armMax=Math.max(armMax,rig.limbs[1].arm.rotation.x)
  for(const [id,l] of rig.limbs.entries()){
   const f=gait.feet[id],p=l.foot.getWorldPosition(new Vector3())
   assert(Number.isFinite(p.x+p.y+p.z))
   if(f.planted){
    if(!last[id])steps++
    const contact=l.foot.localToWorld(new Vector3(0,-.092,f.pivot))
    if(last[id]&&last[id].pivot===f.pivot){
     drift=Math.max(drift,Math.hypot(contact.x-last[id].x,contact.z-last[id].z));samples++
    }
    last[id]={x:contact.x,z:contact.z,pivot:f.pivot}
    heightError=Math.max(heightError,Math.abs(contact.y-floor(f.x,f.z)))
   }else last[id]=null
  }
 }
 console.log(role,speed,grade,rate,turn,'contacts',steps,'drift mm',+(drift*1000).toFixed(3),'height error mm',+(heightError*1000).toFixed(3),'head travel',+(headMax-headMin).toFixed(3),'swing',+(armMax-armMin).toFixed(2))
 assert(samples>0&&steps>=2);assert(drift<.001,'planted shoe moved by more than 1 mm');assert(heightError<.001,'sole missed ground by more than 1 mm')
 if(!grade){assert(armMax-armMin>.19);assert(headMax-headMin<.17)}
 return {drift,heightError,steps}
}
for(const role of ['player','civilian','cop'])for(const speed of [1.46,2.51,4.2,6.42])test(role,speed)
for(const rate of [30,60,120])test('player',1.46,'',rate,1.2)
test('player',1.46,'stairs')
test('player',1.46,'slope')
const m=human(20,1,'player'),g=m.userData.gait,draw=(v,yaw=0)=>{
 m.rotation.y+=yaw*dt;m.position.z-=v*dt;m.userData.pose(v?'walk':'idle',0,0,1,dt,v)
}
draw(0);draw(1.46)
assert(g.weight>0&&g.weight<.5,'start blend')
for(let i=0;i<110;i++)draw(1.46)
assert(g.weight>.98);draw(0);assert(g.weight>.55)
for(let i=0;i<90;i++)draw(0)
assert(g.weight<.01,'settles after stopping')
let turn=false
for(let i=0;i<90;i++){draw(0,1.9);if(g.feet.some(f=>f.planted)&&g.feet.some(f=>!f.planted))turn=true}
assert(turn&&g.turn>1,'turn-in-place steps')
assert(slope(-104,250)>1&&slope(-101,250)===0)
console.log('start / stop / turning passed')
