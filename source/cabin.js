import * as T from './three.module.min.js'
import {knock,blockedCar} from './contacts.js'
import {slope} from './ground.js'
import {pose} from './world.js'
const {cos,sin,min,max,atan2}=Math
const V=T.Vector3
export function hasCabin(g){
 return !!g.car?.model?.userData.parts?.interior&&g.car.damage<1&&!g.entry
}
// The driver and the close camera share the dashboard frame even while the
// body rolls. The render mesh may extend out of a side window during turns.
export function makeCabin(g){
 const poseState={focus:new V(),direction:new V(),id:0,reload:0,turn:0}
 const eye=new V()
 const carEye=c=>{
  const {interior,body}=c.model.userData.parts
  const {seatX,head,seatZ}=interior
  body.updateWorldMatrix(true,false)
  return eye.set(-seatX,head+.021,seatZ-.26).sub(body.userData.rest).applyMatrix4(body.matrixWorld)
 }
 let active=null,wasActive=false
 function update(){
  const c=g.car
  active=null
  if(!hasCabin(g)||g.weapon<2||!(g.aim||g.tap||g.fire||g.actionTime>0||g.reload))return
  const turn=atan2(sin(g.yaw-c.yaw),cos(g.yaw-c.yaw))
  poseState.turn=max(-1.95,min(1.95,turn))
  g.yaw=c.yaw+poseState.turn
  poseState.id=g.weapon;poseState.reload=g.reload
  const pitch=g.aim?g.pitch:g.pitch-.16
  poseState.direction.set(-sin(g.yaw)*cos(pitch),-sin(pitch),-cos(g.yaw)*cos(pitch))
  poseState.focus.set(c.x,c.y+1.15,c.z).addScaledVector(poseState.direction,24)
  active=c
 }
 function state(){
  const c=g.car
  if(!c||active!==c)return null
  const item=c.model.userData.parts.interior.driver.figure?.userData.holdState()
  return item&&{...item,origin:carEye(c).clone(),direction:poseState.direction}
 }
 function camera(view){
  const c=g.car
  if(!c||active!==c||!g.aim||g.death){
   if(wasActive){view.near=.09;g.snap=true;wasActive=false}
   return false
  }
  wasActive=true
  view.position.copy(carEye(c))
  view.rotation.set(-g.pitch,g.yaw,0,'YXZ')
  view.fov=79;view.near=.047;view.updateProjectionMatrix();view.updateMatrixWorld()
  return true
 }
 return {update,state,camera,get pose(){return active===g.car&&active?poseState:null}}
}
export function ejectDriver(g,c){
 const speed=c.ejectSpeed;c.ejectSpeed=0
 if(!speed||g.car!==c||g.death||g.inside||g.entry)return false
 const parts=c.model.userData.parts
 if(!parts.interior||!parts.panes.some(p=>p.tag==='front'&&p.state?.broken))return false
 const p=g.player,s=sin(c.yaw),t=cos(c.yaw)
 const u=-parts.interior.seatX,along=.83
 g.car=null;g.cabin?.update();g.wheel=false;g.reload=g.actionTime=0
 c.speed*=.31;c.side*=.35;c.driver=false;parts.unoccupied=true;parts.cabin=null
 Object.assign(p,{x:c.x+u*t-along*s,z:c.z-u*s-along*t,y:c.y+.79,yaw:c.yaw,base:0,speed:0,vx:0,vz:0,dy:0})
 p.model.visible=true;pose(p,'drive',.06)
 p.model.userData.rig.spine.rotation.x=-1.02
 p.model.userData.rig.hips.rotation.x=-.43
 g.hurt(min(43,12+speed*.61))
 if(!g.death){
  const impulse=min(16,.38*speed)
  // If the body settles across the hood, roll off the nearest free edge
  // during recovery instead of standing up inside the stationary car.
  function recover(v){
   if(!blockedCar(g,v.x,v.z,undefined,.29))return
   for(let r=.24;r<4;r+=.185)for(let i=0;i<20;i++){
    const a=c.yaw+i*Math.PI*.1
    const x=v.x-r*cos(a),z=v.z+r*sin(a)
    if(!blockedCar(g,x,z,undefined,.315)&&!g.solid?.(x,z,.31,v.y+.19))return {x,z}
   }
  }
  knock(g,p,{vx:-s*impulse,vy:3.36,vz:-t*impulse,duration:2.66,car:c,recover})
  p.y=p.base=slope(p.x,p.z)
  g.notify('Thrown clear',1.85)
 }
 g.yaw=c.yaw;g.pitch=.24;g.snap=true
 return true
}
