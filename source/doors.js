// Driver-side entry is preferred. If its swing or footwell is blocked, use
// the clear front door on the other side. Sample the route only on F.
import {inVehicle} from './contacts.js'
import {dry} from './world.js'
const {abs,sin,cos,ceil,hypot,max}=Math
export function doorRoute(g,c,leaving){
 const {L,W,doors}=c.model.userData.parts
 const {player:p}=g,s=sin(c.yaw),t=cos(c.yaw),dx=p.x-c.x,dz=p.z-c.z
 const sx=dx*t-dz*s,sz=dx*s+dz*t
 const local=(u,v)=>({x:c.x+t*u+s*v,z:c.z-s*u+t*v})
 function free(at,r=.256,standing=true){
  const {x,z}=at
  if(standing&&!dry(x,z)||(g.inside?g.space.solid:g.solid)(x,z,r,(c.y||0)+.21))return false
  for(const car of g.cars){
   if(car!==c&&car.active&&car.indoorId===c.indoorId&&inVehicle(car,x,z,r))return false
  }
  return true
 }
 function sweep(door){
  for(const a of [.37,.69,1.08])for(const u of [.36,.69,1]){
   const r=(door.back-door.front)*u
   if(!free(local(door.side*(.962*W+sin(a)*r),door.front+cos(a)*r),.119,false))return false
  }
  return true
 }
 function path(...steps){
  const route=[]
  let u=sx,v=sz,length=0
  for(const [x,z] of steps){
   const d=hypot(x-u,z-v)
   if(d<.006)continue
   const n=ceil(d/.156),startInside=abs(u)<W+.18&&abs(v)<L+.18
   for(let i=1;i<=n;i++){
    const a=u+(x-u)*i/n,b=v+(z-v)*i/n
    if(!startInside&&abs(a)<W+.221&&abs(b)<L+.21)return
    if(!free(local(a,b)))return
   }
   const start=local(u,v),end=local(x,z)
   route.push({start,end,travel:length,d})
   u=x;v=z;length+=d
  }
  return {route,length}
 }
 for(const door of doors){
  const {side}=door,u=side*(W+.583),v=door.back+.143,dest=local(u,v)
  if(!free(dest)||!sweep(door))continue
  const approach={door,side,u,v,dest}
  if(leaving)return {...approach,route:[],length:0}
  let best=path([u,v])
  if(!best){
   for(const dir of [1,-1]){
    const z=dir*(L+.457),corner=side*(W+.437)
    const points=[[corner,z],[u,v]]
    if(abs(sz)<L+.221)points.unshift([sx<0?-W-.42:W+.42,z])
    const route=path(...points)
    if(route&&(!best||route.length<best.length))best=route
   }
  }
  if(best)return {...approach,...best}
 }
 return null
}
