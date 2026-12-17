import {Vector3,Quaternion} from './three.module.min.js'
import {cycles} from './cycles.js'
const {min,max,abs,hypot,sin,cos,atan2,acos,exp,PI}=Math
const clamp=(x,lo=0,hi=1)=>min(hi,max(lo,x)),mix=(a,b,k)=>a+(b-a)*k
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const forward=new Vector3(1,0,0),up=new Vector3(0,1,0)
const speeds=[1.46,2.51,4.2,6.42],strides=[1.34,1.98,2.59,6.42*74/120],stances=[.475,.257,.198,.142]
const l1=hypot(.412,.013),l2=hypot(.394,.013)
const v=new Vector3(),inv=new Quaternion(),orient=new Quaternion(),rot=new Quaternion()
// Local coordinates are also stable for residents parented to an entire building floor.
export function gaitController(root,seed){
 const rig=root.userData.rig,{hips,spine,head,limbs,mesh}=rig
 const a=new Float32Array(21),feet=limbs.map(()=>({planted:false,point:new Vector3()}))
 const gait=root.userData.gait={feet,phase:(.137*seed)%1,weight:0,turn:0,speed:0,cycle:0,step:0}
 let lx,lz,yaw,moving=false,turning=false
 return function apply(dt,action,allow,crouch,armSwing){
  const {x,z}=root.position,angle=root.rotation.y,c=cos(angle),s=sin(angle)
  const dx=x-lx,dz=z-lz,d=hypot(dx,dz),delta=atan2(sin(angle-yaw),cos(angle-yaw))
  lx=x;lz=z;yaw=angle
  if(!allow||!(d<1.05)||!dt||dt>.13){
   moving=turning=false;gait.weight=gait.turn=gait.speed=0
   for(const foot of feet)foot.planted=false
   return
  }
  const speed=min(7,d/dt),was=gait.speed,travel=speed>.04
  const angular=clamp(delta/dt,-6,6),start=travel&&!moving
  gait.turn=mix(gait.turn,angular,1-exp(-dt*11))
  gait.speed=mix(was,speed,1-exp(-dt*(travel?18:14)))
  gait.weight=mix(gait.weight,travel?1:0,1-exp(-dt*(travel?19:17)))
  const pivot=!travel&&(abs(gait.turn)>.38||abs(angular)>.55)
  if(start||pivot&&!turning){gait.phase=.24;for(const f of feet)f.planted=false}
  moving=travel;turning=pivot
  const w=gait.weight
  if(w<.009&&!pivot&&!feet.some(f=>f.planted)){
   const sample=root.userData.groundAt
   if(!sample||sample(x-.13*c-.14*s,z+.13*s-.14*c)===sample(x+.13*c+.14*s,z-.13*s+.14*c))return
  }
  let i=0
  while(i<2&&gait.speed>speeds[i+1])i++
  const alpha=smooth((gait.speed-speeds[i])/(speeds[i+1]-speeds[i]))
  const blend=arr=>mix(arr[i],arr[i+1],alpha)
  const scale=mesh.scale,low=clamp(gait.speed/1.42,.45,1)
  const stride=(crouch?.92:blend(strides))*low*scale.z
  const stance=crouch?.47:blend(stances)
  const run=clamp((gait.speed-1.4)/2.74),sprinting=i===2?alpha:0
  const phase=(gait.phase+(travel?d/stride:pivot?dt*(.72+abs(gait.turn)*.139):dt*.85))%1
  gait.phase=phase;gait.cycle=i+alpha
  const p=phase*48,j=p|0,h=(j+1)%48
  for(let k=0;k<a.length;k++){
   const b=cycles[i],e=cycles[i+1]
   a[k]=mix(mix(b[j][k],b[h][k],p-j),mix(e[j][k],e[h][k],p-j),alpha)*.0001
  }
  if(travel){gait.along=(-dx*s-dz*c)/d;gait.across=(dx*c-dz*s)/d}
  const along=gait.along||0,across=gait.across||0,body=w*(crouch?.4:1),turn=clamp(gait.turn,-3,3)
  const accel=clamp((speed-was)*.073,-.095,.11)
  const lean=turn*min(gait.speed,5)*.014
  hips.position.x=mix(hips.position.x,-a[0]+lean*.16,body)
  const level=crouch?.6:.909-.012*run
  hips.position.y=mix(crouch?.61:.93,level+a[1]*(crouch?.28:.81),w)
  hips.rotation.set(0,a[2]*body,a[3]*body*.74)
  if(armSwing){
   spine.rotation.x=mix(spine.rotation.x,a[4]-.06*run-.035*clamp(gait.speed-4)-.083*sprinting,body)-accel
   spine.rotation.y=mix(spine.rotation.y,a[5]*1.18,body)+turn*.031
   spine.rotation.z=mix(spine.rotation.z,a[6],body)+lean
   head.rotation.x=mix(head.rotation.x,-spine.rotation.x*.71+a[7]*.7,body)
   head.rotation.y=mix(head.rotation.y,a[8]*.65-spine.rotation.y*.59,body)+turn*.054
   head.rotation.z=-spine.rotation.z*.65
  }
  let ceiling=hips.position.y
  const sample=root.userData.groundAt
  const base=root.position.y+mesh.position.y
  for(let u=0;u<2;u++){
   const {s:side,arm,elbow,thigh}=limbs[u],k=side>0?9:15
   if(armSwing&&!crouch){
    const swing=a[k+3],bias=side>0?.068:-.068
    arm.rotation.x=mix(arm.rotation.x,(swing-bias*(1-run))*(1.79-.47*run-.27*sprinting)-.153+run*.213,w)
    arm.rotation.y=mix(arm.rotation.y,side*(.17+.18*run),w)
    arm.rotation.z=mix(arm.rotation.z,side*.111+.51*a[k+5],w)
    elbow.rotation.x=mix(elbow.rotation.x,(.68+.21*run)*a[k+4],w)
   }
   const f=feet[u],q=(phase+(side<0?.5:0))%1
   const uSwing=clamp((q-stance)/(1-stance)),air=sin(PI*uSwing)
   const restX=side*(crouch?.187:.113),rootY=root.position.y
   const grounded=travel?q<stance:pivot?q<.54:false
   const stretch=stride*stance
   const leading=stretch*(.5-.077*run)
   let progress=leading-q*stride
   if(!grounded){
    const entry=leading-stretch
    const capture=a[k+0]*low*scale.z*(crouch?.62:1)
    const toeOff=mix(entry,capture,smooth(uSwing/.28))
    progress=mix(toeOff,leading,smooth((uSwing-.78)/.22))
   }
   let lateral=across*progress*w,front=along*progress*w
   if(!travel){front=crouch?side*.09:0;lateral=0}
   const offsetX=restX*scale.x+lateral,px=x+c*offsetX-s*front,pz=z-s*offsetX-c*front
   if(grounded&&!f.planted){
    f.x=px;f.z=pz;f.yaw=angle
    if(travel)gait.step++
   }
   if(f.planted&&!grounded){f.releaseX=f.x;f.releaseZ=f.z;f.ease=1}
   f.planted=grounded
   let wx=grounded?f.x:px,wz=grounded?f.z:pz
   if(!grounded&&f.ease>0){
    f.ease=max(0,f.ease-dt*(travel?17:8))
    wx=mix(px,f.releaseX,smooth(f.ease));wz=mix(pz,f.releaseZ,smooth(f.ease))
   }
   const floor=sample?sample(wx,wz):base
   let pitch=0
   if(sample){
    const grade=(sample(wx-s*.131,wz-c*.131)-sample(wx+s*.131,wz+c*.131))/.262
    if(abs(grade)<.27&&abs(grade)>.025)pitch=atan2(grade,1)
   }
   const lift=pivot&&!grounded?.071*sin(PI*(q-.54)/.46):!grounded&&travel?
     max(a[k+1]*.965,air*(crouch?.091:.092))*w*(crouch?.55:1):0
   const heel=grounded&&travel? .209*(1-smooth(q/.091))*(1-run)*w:0
   const roll=grounded&&travel?.276*smooth((q/stance-.82)/.18)*(1-run)*w:0
   const toe=pitch+heel-roll+(grounded||!travel?0:mix(-.276*(1-run),clamp(a[k+2]*.69,-1.11,.28),smooth(uSwing/.21))*w*(1-smooth((uSwing-.78)/.22)))
   const clearance=clamp((floor-base)/scale.y,-.38,.38)
   const sole=.092*cos(toe-pitch)+max(-.193*sin(toe-pitch),.085*sin(toe-pitch))
   f.point.set(((wx-x)*c-(wz-z)*s)/scale.x,clearance+max(sole,.092+lift),((wx-x)*s+(wz-z)*c)/scale.z)
   // Preserve the contact point as the ankle rolls over the heel or toes.
   const pivotZ=pitch?0:heel>0?.085:roll>0?-.193:0
   if(grounded){
    const offset=pivotZ*(1-cos(toe))+.092*sin(toe)
    f.point.x+=offset*sin(f.yaw-angle)
    f.point.z+=offset*cos(f.yaw-angle)
    f.point.y=clearance+.092*cos(toe)+pivotZ*sin(toe)
   }
   f.toe=toe;f.pivot=pivotZ
   // Lower the pelvis before solving if the planted ankle is at full extension.
   if(grounded){
    const hip=v.copy(thigh.position).applyQuaternion(hips.quaternion)
    const reach=hypot(f.point.x-hips.position.x-hip.x,f.point.z-hip.z)
    ceiling=min(ceiling,f.point.y-hip.y+Math.sqrt(max(.42,(l1+l2-.001)**2-reach**2)))
   }
  }
  hips.position.y=ceiling
  inv.copy(hips.quaternion).invert()
  for(let u=0;u<2;u++){
   const {thigh,knee,foot}=limbs[u],f=feet[u]
   v.copy(f.point).sub(hips.position).applyQuaternion(inv).sub(thigh.position)
   const vert=hypot(v.x,v.y),D=clamp(v.length(),.155,l1+l2-.0001)
   const hip=atan2(-v.z,vert)+acos(clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1))-.031543
   thigh.rotation.set(hip,0,atan2(v.x,-v.y),'ZXY')
   knee.rotation.x=.06453-acos(clamp((D*D-l1*l1-l2*l2)/(2*l1*l2),-1,1))
   orient.copy(hips.quaternion).multiply(thigh.quaternion).multiply(knee.quaternion).invert()
   if(f.planted)orient.multiply(rot.setFromAxisAngle(up,f.yaw-angle))
   foot.quaternion.copy(orient).multiply(rot.setFromAxisAngle(forward,f.toe))
  }
 }
}
