// Clip both the shoulder offset and the damped boom to one connected space.
// A free camera endpoint on the opposite side of a thin wall is still occluded.
export function trimBoom(from,to,solid,floor,ceiling,radius=.142){
 const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.119))
 let x=from.x,y=from.y,z=from.z
 for(let i=1;i<=steps;i++){
  const t=i/steps,u=from.x+dx*t,v=from.y+dy*t,w=from.z+dz*t
  if(v<floor||v>ceiling||solid(u,w,radius,v-radius))break
  x=u;y=v;z=w
 }
 to.set(x,y,z)
 return to
}
