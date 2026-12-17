// Pavement and planted edges are part of the same streamed city batches.
// All distances are evaluated against the road graph and street entrances.
import {roadUnder,parcel,roads,districtAt} from './atlas.js'
const {abs,min,max,round,cos,sin}=Math
const noise=(x,z,i)=>{const v=Math.sin(x*72.391+z*9.456+i*13.65)*13777.433;return v-Math.floor(v)}
export function verges({fabric,box,stock,vacant,tree}){
 // Lead from each front step to the first dry sidewalk in front of it.
 for(const b of fabric.buildings){
  if(!b.region||b.kind==='warehouse')continue
  const lawn=['swamp','suburbs','keys','country'].includes(b.region)
  for(const door of b.doors){
   const dx=b.s*door.side,dz=b.c*door.side
   const on=(x,z)=>({x:door.x+dx*z+dz*x,z:door.z+dz*z-dx*x})
   let run=0
   for(;run<27;run+=.25){
    const p=on(0,run)
    if(roadUnder(p.x,p.z)||!parcel(p.x,p.z))break
   }
   const end=on(0,run)
   if(run<1.5||run>=27||!roadUnder(end.x,end.z))continue
   const villa=b.kind==='villa',w=villa?2.07:b.type==='garage'?6.8:4.8
   const slabs=max(1,round(run/(villa?1.6:2.07)))
   const stone=b.region==='swamp'?5:2
   for(let j=0;j<slabs;j++){
    const p=on(0,(j+.5)*run/slabs)
    const span=run/slabs-.021
    const shade=stone===5?0xccab82:[0xcfcabe,0xcac6ba,0xcec8b8,0xd1cdbf][(j+b.id)%4]
    box(p.x,-.059,p.z,dz?w:span,.176,dz?span:w,shade,stone,1.9,true)
   }
   if(!stock||!lawn||run<5)continue
   for(const s of [-1,1]){
    for(let j=1;j<min(6,slabs);j++){
     const p=on(s*(w*.5+.68),j*run/slabs)
     const h=.46+.42*noise(p.x,p.z,j)
     stock.add(j%3?'fern':'flower',p.x,-.027,p.z,j*1.11,1.02,h,.91,0xd6dbac)
    }
   }
  }
 }
 // Add irregular grasses, raised path edges and a second row of trees
 // to the formerly empty stretches between service roads and house lots.
 for(const [x,z,u,v,kind] of roads){
  if(kind==='core')continue
  const cx=(x+u)*.5,cz=(z+v)*.5,vertical=x===u
  const id=districtAt(cx,cz).id
  if(!['country','suburbs','keys','swamp','rough'].includes(id))continue
  for(const side of [-1,1]){
   const location=(r,f)=>[cx+(vertical?r*side:f),cz+(vertical?f:r*side)]
   for(let i=0;i<3;i++){
    const q=noise(cx,cz,i+side*7)
    const [a,b]=location(15.5+q*5,-29+27*i+q*7)
    if(!vacant(a,b,3.2,3.2,.54))continue
    if(q<.37&&id!=='rough'&&id!=='swamp')tree(a,b,7.3+q*12,'oak')
    const low=id==='rough'
    if(!stock)continue
    for(let k=0;k<7;k++){
     const f=noise(a,b,k),r=noise(b,a,k),angle=r*6.283
     const px=a+cos(angle)*1.44,pz=b+sin(angle)*1.44
     const h=(low?.33:.58)+f*(low?.44:.97)
     stock.add(k%4?'sprig':'hedge',px,-.03,pz,angle,1.45+f,h,1.41+r,0xbacf95)
    }
   }
   if(!stock||id==='rough')continue
   for(let i=-12;i<=12;i++){
    const t=noise(cx,cz,i+35*side)
    const [a,b]=location(11.21+.53*t,3.06*i+t)
    if(!parcel(a,b)||roadUnder(a,b))continue
    stock.add('grass',a,-.028,b,t*5.9,.55+.78*t,.12+t*t*.42,.71,0xcdda96)
   }
  }
 }
}
