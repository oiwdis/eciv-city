import {verges} from './verges.js'
import {promenade} from './promenade.js'
import {quays} from './quays.js'
import {habitat} from './habitat.js'
import {eastbank} from './eastbank.js'
import {airfield} from './airfield.js'
import {farmland} from './farm.js'
import {signworks,metalwork} from './signworks.js'
import {arteries} from './arteries.js'
import {byId,districtAt,roads,lands,roadUnder,newRamps,land,parcel} from './atlas.js'
import * as T from './three.module.min.js'
const {PI,abs,max,min,sin,cos,hypot,floor}=Math
const iron=0x465058,ivory=0xf2eedb,amber=0xffb349,white=0xffffff
// Plot identities are stable across unloads and independent of weather,
 // traffic, avatar randomization and the seeded core city generator.
function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
}
export function buildRegion(api){
 const {scene,box,beam,solid,fabric,palm,villa,apartment,office,container,gantry,freighter,port,stock,light,bench,uniforms}=api
 const signs=signworks(scene),metal=metalwork(scene)
 const {sign}=signs,{round}=metal
 const rand=random(0x534f52),vary=(l,h)=>l+(h-l)*rand(),pick=list=>list[floor(rand()*list.length)]
 const reservations=[],illumination=[new Map(),new Map()]
 function lightTag(channel,x,z){
  const cell=floor(x/50)*100+floor(z/50)
  let list=illumination[channel].get(cell)
  if(!list)illumination[channel].set(cell,list=[])
  list.push({x,z})
 }
 // Rank only neighboring street fixtures when moving the two pooled
 // lights. A lamp beside a road cap can belong to the adjacent cell.
 function illuminate(channel,x,z,lamp,night){
  const a=floor(x/50),b=floor(z/50),r=channel?19:27
  let best=r*r,source
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const list=illumination[channel].get(i*100+j)
   if(!list)continue
   for(const o of list){
    const d=(x-o.x)**2+(z-o.z)**2
    if(d<best){best=d;source=o}
   }
  }
  if(source)lamp.position.set(source.x,channel?3.38:6.77,source.z)
  lamp.intensity=(channel?28:68)*night*min(1,(r-Math.sqrt(best))*.17)
 }
 api.light=function(x,z,angle){
  lightTag(0,x+3*cos(angle),z+3*sin(angle))
  light(x,z,angle)
 }
 const reserve=(x,z,w,d)=>reservations.push({x,z,w,d})
 function vacant(x,z,w,d,margin=2){
  const a=w*.5+margin,b=d*.5+margin
  if(!parcel(x-a,z-b)||!parcel(x+a,z-b)||!parcel(x-a,z+b)||!parcel(x+a,z+b))return false
  if(reservations.some(o=>abs(o.x-x)<a+o.w*.5&&abs(o.z-z)<b+o.d*.5))return false
  if(roads.some(q=>x+a>q[0]-11&&x-a<q[2]+11&&z+b>q[1]-11&&z-b<q[3]+11))return false
  return true
 }
 function plot(x,z,w,d,type,s,sign,site,title){
  // Arrange front doors toward the serviced side of the lot.
  if(type==='villa')villa(x,z,w,d,s)
  else if(type==='tower')office(x,z,w,d)
  else apartment(x,z,w,d,sign||pick([6,7,8,9,10,12,13,14,15,18,19,21]),type==='resort')
  const b=fabric.buildings.at(-1)
  if(type!=='tower')b.type=type==='resort'?'hotel':type
  b.title=({shop:'Store',apartment:'Residences',garage:'Parking',bar:'Bar',hotel:'Hotel',restaurant:'Restaurant',office:'Offices',villa:'House',warehouse:'Warehouse'})[b.type]+' '+(b.id+1)
  if(title)b.title=title
  b.region=districtAt(x,z).id
  if(site)b.site=site
  reserve(x,z,w+13,d+(type==='villa'?5:1))
  return b
 }
 function address(id,e,n,kind,site,title,sign){
  const {x,z}=byId[id]
  const villa=kind==='villa',w=villa?18:26,d=villa?18:28,s=-Math.sign(e)
  const b=plot(x+e-s*w/2,z+n,w,d,kind,s,sign,site,title)
  if(kind==='tower')b.type='hotel'
  return b
 }
 for(const [id,a,b] of [['keys','villa','villa'],['swamp','villa','villa'],['rough','shop','apartment'],['port','garage','shop'],['country','shop','villa']]){
  address(id,21,-46,a,id+'1',null,id==='rough'?2:18)
  address(id,-21,45,b,id+'2',null,id==='port'?15:9)
 }
 address('keys',21,45,'villa','marinaHome','Whitecap House')
 address('swamp',21,45,'villa','cypressHome','Reed Landing')
 address('country',21,45,'villa','fieldHome','Windmill Farm')
 address('suburbs',21,45,'apartment','coralHome','Coral Rise')
 address('suburbs',-21,-45,'tower','skyHome','Cobalt Crown')
 address('suburbs',21,-45,'shop','dealer','Tempo Motors',7)
 address('suburbs',-21,45,'shop','threads','Threadline',2)
 address('rough',-21,-45,'restaurant','food','Salt Ember',19)
 address('rough',21,-145,'garage','mod','Slipway Auto',3)
 function floorSlab(x,z,w,d,c,id=4,top=-.017){
  box(x,top-.44,z,w,.88,d,c,id,5)
 }
 for(const [x,z,u,v,area] of lands){
  if(area==='core'||area==='dock'||area==='stilt')continue
  const turf=['country','suburbs','swamp','keys'].includes(area)
  const color=area==='keys'?0xb4d9a8:area==='swamp'?0x8c9a66:area==='country'?0xe5e2bd:area==='rough'?0xad9d8b:area==='airport'?0xb9c2bf:area==='port'?0xafa79c:0xedf8dd
  const nx=Math.ceil((u-x)/178),nz=Math.ceil((v-z)/178)
  const w=(u-x)/nx,d=(v-z)/nz
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)floorSlab(x+(i+.5)*w,z+(j+.5)*d,w,d,color,turf?4:2)
 }
 arteries(api)
 function depot(x,z,site){
  port(x,z)
  const b=fabric.buildings.at(-1)
  b.region='port';b.title='Quay Depot '+(b.id+1)
  if(site)b.site=site
  reserve(x,z,73,75)
 }
 for(const [x,z,s] of [[650,750,'cargo'],[750,650],[850,550],[950,650],[1050,750],[850,850],[550,850],[450,850],[1050,950],[650,1050]])depot(x,z,s)
 const biome=habitat(api)
 const shared={...api,plot,reserve,vacant,sign,round,pick,vary,rand,tree:biome.tree,field:biome.field,reed:biome.reed}
 for(const [x,z] of [[875,-325],[875,325],[-875,-325],[-275,-875]])reserve(x,z,48,48)
 for(const b of fabric.buildings){
  if(b.sign===4){b.title='Eciv Patrol Station';b.site='policeStation';b.type='office'}
  if(b.sign===5){b.title='South Clinic';b.site='hospital';b.type='office'}
 }
 airfield(shared)
 farmland(shared)
 eastbank(shared)
 quays(shared)
 promenade(shared)
 verges(shared)
 for(const b of fabric.buildings)if(b.region&&b.kind!=='villa'){
  for(const d of b.doors)lightTag(1,d.x+b.s*d.side*1.47,d.z+b.c*d.side*1.47)
 }
 const animateSign=signs.finish(),animateMetal=metal.finish(),animateBiome=biome.finish()
 function update(x,z,t,night,wet,preset,sunDir){
  animateSign(night)
  animateMetal(x,z)
  animateBiome(x,z,t,night,wet,preset,sunDir)
 }
 return {update,illuminate}
}
