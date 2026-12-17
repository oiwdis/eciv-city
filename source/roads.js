import {land,districtAt,neighbors,roadAt,roadUnder,roads,route} from './atlas.js'
import {hidden} from './reports.js'
import {blockedCar} from './contacts.js'
const {min,max,abs,hypot,floor,random,PI,round}=Math
export const outer=p=>abs(p.x)>423||abs(p.z)>423
const east=(v,d)=>v?(d<0?0:PI):-d*PI*.5
const valid=(g,x,z,r)=>land(x,z)&&!g.solid(x,z,r)&&!blockedCar(g,x,z,undefined,r)
const bins=new Map()
for(const r of roads){
 const k=floor((r[0]+r[2])/400)*100+floor((r[1]+r[3])/400)
 if(!bins.has(k))bins.set(k,[])
 bins.get(k).push(r)
}
export function nearbyRoads(p,scope=165){
 const arr=[]
 for(let i=floor((p.x-scope-50)/200);i<=floor((p.x+scope+50)/200);i++)for(let j=floor((p.z-scope-50)/200);j<=floor((p.z+scope+50)/200);j++){
  const q=bins.get(i*100+j)
  if(q)for(const r of q)if(abs((r[0]+r[2])*.5-p.x)<=scope+50&&abs((r[1]+r[3])*.5-p.z)<=scope+50)arr.push(r)
 }
 return arr
}
function sample(r,f,d,shift){
 const v=r[0]===r[2],o=(v?-1:1)*d*shift
 return {x:r[0]+(v?o:f),z:r[1]+(v?f:o),axis:v?'z':'x',yaw:east(v,d),lane:r[v?0:1],dir:d}
}
export function edgePlace(g,n,first){
 const p=g.player,arr=nearbyRoads(p,86)
 if(!arr.length)return
 for(let i=0;i<26;i++){
  const r=arr[floor(random()*arr.length)],deck=['bridge','causeway','highway'].includes(r[4])
  if(deck&&i<12)continue
  const q=sample(r,16+68*random(),random()<.5?-1:1,deck?9.45:11.45+1.2*random())
  const d=hypot(q.x-p.x,q.z-p.z)
  if(d>(first?71:103)||d<(first?7:29)||!first&&d<62&&!hidden(g,q,1))continue
  if(!valid(g,q.x,q.z,.28)||g.people.some(a=>a.active&&hypot(a.x-q.x,a.z-q.z)<1.4))continue
  return q
 }
}
export function spawnLane(g,c,first){
 const p=g.player,arr=nearbyRoads(p,130)
 if(!arr.length)return false
 for(let i=0;i<28;i++){
  const r=arr[floor(random()*arr.length)],q=sample(r,12+76*random(),random()<.5?-1:1,3.15)
  const d=hypot(q.x-p.x,q.z-p.z)
  if(d>(first?112:158)||d<(first?17:64)||!first&&d<112&&!hidden(g,q,2)||!valid(g,q.x,q.z,1.55))continue
  if(g.cars.some(o=>o!==c&&o.active&&hypot(q.x-o.x,q.z-o.z)<10))continue
  const vmax=r[4]==='highway'?23:r[4]==='dirt'?10.5:13+random()*3
  Object.assign(c,q,{flow:q.axis,vmax,speed:vmax*.76,corner:null,lastNode:null,active:true})
  return true
 }
 return false
}
// Join right-hand lanes with a smooth quarter turn across the crossing.
export function turnLane(c,dt,signal){
 if(c.corner){
  const t=c.corner,k=min(1,t.k+=dt*max(4,c.speed)/t.span),h=1-k
  c.speed=min(c.speed,8.3)
  c.x=h*h*t.x+2*k*h*t.mx+k*k*t.end.x
  c.z=h*h*t.z+2*k*h*t.mz+k*k*t.end.z
  const dx=h*(t.mx-t.x)+k*(t.end.x-t.mx),dz=h*(t.mz-t.z)+k*(t.end.z-t.mz)
  c.yaw=Math.atan2(-dx,-dz)
  if(k===1){Object.assign(c,t.end);c.flow=c.axis;c.corner=null}
  return true
 }
 const u=c[c.flow],d=c.dir,axis=c.flow,vertical=axis==='z'
 const v=d===1?Math.ceil(u/100)*100:Math.floor(u/100)*100
 if(abs(u-v)>8.6||c.lastNode===axis+v||signal)return false
 const x=vertical?c.lane:v,z=vertical?v:c.lane
 if(abs(x)<399&&abs(z)<399)return false
 c.lastNode=axis+v
 const nodes=neighbors(x,z)
 const straight=nodes.find(n=>n[axis]===v+100*d)
 const side=nodes.filter(n=>n[axis]===v)
 if(straight&&(side.length===0||random()<.81))return false
 const q=side.length?side[floor(random()*side.length)]:nodes[0]
 if(!q){c.dir=-d;c.yaw+=PI;return false}
 const dir=Math.sign(vertical?q.x-x:q.z-z)
 if(!dir){c.dir=-d;c.yaw+=PI;return false}
 const end={x:x+(vertical?8.8:-3.15)*dir,z:z+(vertical?3.15:8.8)*dir,axis:vertical?'x':'z',dir,lane:v,yaw:east(!vertical,dir)}
 c.corner={x:c.x,z:c.z,mx:vertical?c.x:end.x,mz:vertical?end.z:c.z,k:0,end,span:hypot(c.x-end.x,c.z-end.z)*1.17}
 return true
}
export function dispatchLane(g,block,serial){
 const p=g.player,rows=nearbyRoads(g.last,135)
 for(let i=0;i<rows.length;i++){
  const r=rows[(i+serial*7)%rows.length]
  for(const u of [43,78,22]){
   const d=g.last[r[0]===r[2]?'z':'x']-r[r[0]===r[2]?1:0]>u?1:-1
   const q=sample(r,u,d,block?0:3.15),w=hypot(q.x-p.x,q.z-p.z)
   if(w<52||w>143||!hidden(g,q,7)||!valid(g,q.x,q.z,2)||g.cars.some(c=>c.active&&hypot(q.x-c.x,q.z-c.z)<9))continue
   if(block)q.yaw+=PI/2
   return q
  }
 }
}
export function footEntry(g,spot){
 for(const r of nearbyRoads(spot,50))for(const d of [-1,1])for(const f of [24,72,48]){
  const q=sample(r,f,d,10.1),w=hypot(q.x-g.player.x,q.z-g.player.z)
  if(w>22&&w<61&&hidden(g,q,1)&&valid(g,q.x,q.z,.29)&&!g.people.some(n=>n.active&&hypot(n.x-q.x,n.z-q.z)<1.6))return q
 }
}
export function outsideCourse(c,p){
 const dest=roadAt(p.x,p.z),path=route(c,dest).slice(1)
 let from=c
 const out=[]
 for(const q of path){
  const dx=q.x-from.x,dz=q.z-from.z,v=abs(dx)<abs(dz)
  if(hypot(dx,dz)<4.2)continue
  out.push({x:q.x-(v?3.15*Math.sign(dz):0),z:q.z+(v?0:3.15*Math.sign(dx)),axis:v?'z':'x'})
  from=q
 }
 return out
}
