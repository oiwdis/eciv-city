// Disposable browser entry, never imported into main.js. Advance the production
// clock at a fixed rate. Keyboard and pointer events still arrive through Chrome.
import {blockedCar as occupied} from './contacts.js'
import {route as guideRoute,parcel as dryLot,roadUnder as onDeck} from './atlas.js'
import {dry as onLand} from './world.js'
import {slope as ramp} from './ground.js'
const routePlayer=g.player
let pathLength=0,obstructions=0,cameraTests=0,entries=0,losses=0
const view=()=>({
 x:routePlayer.x,z:routePlayer.z,yaw:g.yaw,pitch:g.pitch,t:g.t,
 menu:g.menu,inside:g.inside?.b.id??null,near:g.near?.type,prompt:g.prompt?.name,options:g.prompt?.n,
 money:g.money,hp:g.hp,stars:g.stars,heli:g.heli.visible,ride:g.ride?.seated,arcade:g.arcade?.lane,
 car:g.car?.type,v:g.car?.speed,a:g.car?.yaw,steer:g.car?.steer,damage:g.car?.damage,
 progress:g.progress,job:g.job?.id,step:g.job?.step,goal:g.job?.goal,sync:g.job?.sync,
 foes:g.people.filter(n=>n.team&&n.hp>0).map(n=>[n.x,n.z,n.hp,n.y]),
 msg:g.message,armor:g.armor,outfit:g.outfit,entry:g.entry?.mode,gun:g.weapon,clips:g.clips,
 garage:g.garage,glass:[...g.city.fabric.panes.values()].filter(o=>o.broken).length,
 pathLength,obstructions,cameraTests,entries,losses
})
const drawOnce=()=>{render();ui.draw()}
function waitInput(n,draw=false){
 for(let i=0;i<n;i++){
  if(g.menu)break
  const x=routePlayer.x,z=routePlayer.z
  logic(.02);cameraUpdate(.02)
  pathLength+=Math.hypot(x-routePlayer.x,z-routePlayer.z)
  if(g.death)losses++
  if(!g.car&&!g.death&&!g.ride&&!g.travel){
   const {x,y,z}=camera.position
   if((g.inside?g.space.solid:g.solid)(x,z,.055,y))obstructions++
   cameraTests++
  }
 }
 if(draw)drawOnce()
 return view()
}
// Shortest-path search using the live colliders, sampled on a metric lattice.
// No control events are synthesized here. Only a route is returned to Node.
function nextPoint([tx,tz,r=.7,margin=.43]){
 const p=g.player,unit=g.inside?.45:.8,sz=4096
 // An 80,000-cell local search cannot see an entire island chain.
 // When the direct walk crosses water, use a short GPS leg as the
 // destination for the same obstacle search. Do not start a search on
 // the outer strip beyond the parapet, where dry concrete is too narrow
 // for the player to turn or sidestep reliably.
 let narrow=false
 const directDistance=Math.hypot(tx-p.x,tz-p.z)
 if(!g.inside&&directDistance>32){
  for(let j=3;j<directDistance;j+=6){
   const a=p.x+(tx-p.x)*j/directDistance,b=p.z+(tz-p.z)*j/directDistance
   if(dryLot(a,b))continue
   const bends=guideRoute(p,{x:tx,z:tz})
   for(let k=1;k<bends.length;k++){
    const point=bends[k],previous=bends[k-1]
    const distance=Math.hypot(point.x-p.x,point.z-p.z)
    if(distance<12&&k<bends.length-1)continue
    tx=point.x;tz=point.z
    if(distance>50){
     const length=Math.hypot(tx-previous.x,tz-previous.z)
     if(length>46){
      tx=previous.x+46*(tx-previous.x)/length
      tz=previous.z+46*(tz-previous.z)/length
     }
    }
    narrow=true;r=1.37
    break
   }
   break
  }
 }
 const solid=g.inside?g.space.solid:g.solid,people=g.inside?g.inside.room.people:g.people
 const neighbors=people.filter(n=>n.active&&n.hp>0&&!n.down&&Math.hypot(n.x-p.x,n.z-p.z)<16)
 const parked=g.cars.filter(c=>c.active&&c.type!=='boat'&&c.indoorId===g.inside?.b.id&&Math.abs(c.speed)<.5)
 const seen=new Map(),queue=[]
 const push=a=>{
  let i=queue.length;queue.push(a)
  while(i&&queue[i-1>>1].f>a.f){queue[i]=queue[i-1>>1];i=i-1>>1}
  queue[i]=a
 }
 const pop=()=>{
  const a=queue[0],b=queue.pop()
  if(queue.length){
   let i=0
   while(2*i+1<queue.length){
    let j=2*i+1
    if(j+1<queue.length&&queue[j+1].f<queue[j].f)j++
    if(queue[j].f>=b.f)break
    queue[i]=queue[j];i=j
   }
   queue[i]=b
  }
  return a
 }
 const dist=(x,z)=>Math.hypot(tx-x,tz-z)
 const dir=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]
 const traffic={cars:parked}
 function blocked(x,z){
  return solid(x,z,margin,p.y+.16)||(!g.inside&&(!onLand(x,z)||narrow&&!dryLot(x,z)&&!onDeck(x,z,7.6)||ramp(x,z)>.16))||
   occupied(traffic,x,z,g.inside?.b.id,margin)||neighbors.some(n=>Math.abs(x-n.x)<.94&&Math.hypot(x-n.x,z-n.z)<.56+margin*.42)
 }
 const origin={i:0,j:0,x:p.x,z:p.z,cost:0,f:0}
 push(origin);seen.set(0,origin)
 let best=origin
 while(queue.length&&seen.size<80000){
  const a=pop()
  if(dist(a.x,a.z)<dist(best.x,best.z))best=a
  if(dist(a.x,a.z)<r)break
  for(const [dx,dz] of dir){
   const i=a.i+dx,j=a.j+dz,k=i*sz+j
   const cost=a.cost+unit*(dx&&dz?1.4142:1)
   if((seen.get(k)?.cost??Infinity)<=cost)continue
   const x=p.x+i*unit,z=p.z+j*unit
   if(blocked(x,z)||blocked(.5*(x+a.x),.5*(z+a.z)))continue
   const next={i,j,x,z,cost,f:cost+dist(x,z)*1.32,parent:a}
   seen.set(k,next);push(next)
  }
 }
 if(best===origin)return [tx,tz]
 let node=best
 while(node.parent?.parent){
  const dx=node.x-p.x,dz=node.z-p.z,d=Math.hypot(dx,dz)
  if(d<40){
   let free=true
   for(let j=.31;j<d&&free;j+=.31)if(blocked(p.x+dx*j/d,p.z+dz*j/d))free=false
   if(free)break
  }
  node=node.parent
 }
 return [node.x,node.z]
}
document.addEventListener('keydown',e=>{if(e.isTrusted&&e.code==='KeyE')entries++},true)
window.route={waitInput,view,nextPoint,drawOnce,doors:()=>g.space.doors.map((d,i)=>({i,x:d.x,z:d.z,id:d.b.id,title:d.b.title,hero:d.b.hero,kind:d.b.type,landing:d.b.world(d.b.local(d).x,d.side*(d.b.d*.5+1.8))})),point:k=>g.inside?.points.filter(p=>p.kind===k).map(({x,z})=>({x,z})),ticket:()=>({x:g.actions.ticket.x,z:g.actions.ticket.z})}
