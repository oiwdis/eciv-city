import assert from 'node:assert/strict'
import * as T from '../source/three.module.min.js'
import {districts,junctions,neighbors,roads,roadUnder,route,land,districtAt,newRamps,lands} from '../source/atlas.js'
import {slope} from '../source/ground.js'
import {makeCity} from '../source/city.js'
import {buildRoom} from '../source/rooms.js'
import {floorData} from '../source/fabric.js'
const stub=new Proxy(function(){return stub},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:stub,set:()=>true})
globalThis.document={createElement(){return {getContext(){return stub}}}}
const scene=new T.Scene(),fallback=new T.Texture()
const city=makeCity(scene,{assets:{bark:fallback,barkN:fallback,stucco:fallback}},null,true)
const B=city.fabric.buildings
function census(list){
 return [list.length,list.reduce((n,o)=>n+o.doors.length,0),list.reduce((n,o)=>n+o.levels,0)]
}
assert.deepEqual(census(B.slice(0,316)),[316,470,946])
assert.deepEqual(census(B),[594,908,1585])
assert.equal(new Set(districts.map(d=>d.id)).size,9)
const {abs,hypot}=Math
let area=0
for(let i=-1249.5;i<1250;i++)for(let j=-1249.5;j<1250;j++)if(land(i,j))area++
assert(area>4e6)
let dry=0
const seen=new Set(['0,0']),todo=[{x:0,z:0}]
for(const {x,z} of todo)for(const n of neighbors(x,z)){
 assert.equal(hypot(x-n.x,z-n.z),100)
 const key=n.x+','+n.z
 if(!seen.has(key)){seen.add(key);todo.push(n)}
}
assert.equal(seen.size,junctions.length)
assert.equal(roads.filter(q=>q[4]==='core').length,144)
assert.equal(roads.filter(q=>q[4]==='highway').length,86)
for(const [x,z,u,v,kind] of roads){
 assert(x<=u&&z<=v&&u-x+v-z===100)
 for(let i=0;i<=100;i++)for(const lane of [-3.15,0,3.15]){
  const a=x+(u>x?i:lane),b=z+(v>z?i:lane)
  assert(land(a,b)&&roadUnder(a,b),[a,b,kind]);dry++
 }
 // The full body of a 2.7 m wide truck on each lane should clear
 // registered walls and bridge posts. Ramps intentionally lie in a lane.
 for(const b of city.boxes){
  if(abs(b.x-(x+u)*.5)<(u-x+b.w)*.5+4.51&&abs(b.z-(z+v)*.5)<(v-z+b.d)*.5+4.51){
   assert.fail('Road obstruction '+[x,z,u,v,kind,b.x,b.z,b.w,b.d])
  }
 }
}
let paths=0
for(const a of districts)for(const b of districts){
 assert.equal(districtAt(a.x,a.z).id,a.id)
 const r=route(a,b)
 assert.deepEqual(r[0],{x:a.x,z:a.z})
 assert.deepEqual(r.at(-1),{x:b.x,z:b.z})
 for(let i=1;i<r.length;i++){
  const p=r[i-1],q=r[i],len=hypot(p.x-q.x,p.z-q.z)
  assert(len>0&&(p.x===q.x||p.z===q.z))
  for(let j=0;j<=len;j+=5)assert(roadUnder(p.x+(q.x-p.x)*j/len,p.z+(q.z-p.z)*j/len))
 }
 paths++
}
for(const [x,z] of newRamps){
 assert(Math.abs(slope(x,z)-1.15)<.001)
 assert.equal(slope(x,z+5.01),0)
 assert(slope(x,z-4.98)>2.28)
}
const waterRoutes=[
 [[234,450],[212,520],[-243,515],[-516,468],[-506,116]],
 [[-884,-157],[-884,-192],[-870,-211],[-792,-211]],
 [[-282,1056],[-282,1088],[-282,1124],[-282,1155]]
]
for(const path of waterRoutes)for(let i=1;i<path.length;i++){
 const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(hypot(x-u,z-v))
 for(let j=0;j<=n;j++){
  const a=x+(u-x)*j/n,b=z+(v-z)*j/n
  assert(!land(a,b),'Marine obstruction '+[a,b])
 }
}
for(let z=-1178;z<=-548;z++){
 assert(land(1000,z)&&!roadUnder(1000,z))
 assert(!city.boxes.some(b=>abs(b.x-1000)<b.w/2+16&&abs(b.z-z)<b.d/2+4))
}
for(const key of ['skyHome','coralHome','marinaHome','cypressHome','fieldHome','dealer','mod','threads','food','hospital','policeStation','club','cargo','terminal','school']){
 assert.equal(B.filter(q=>q.site===key).length,1,key)
}
for(const d of districts.slice(2))for(let index of [1,2]){
 if(['suburbs','airport'].includes(d.id))continue
 const b=B.find(o=>o.site===d.id+index)
 assert(b&&b.doors.length)
 assert.deepEqual([b.doors[0].x,b.doors[0].z],[d.x+(index===1?21:-21),d.z+(index===1?-46:45)])
}
for(const b of B)for(const d of b.doors){
 const local=b.local(d)
 for(const offset of [1.7,1.92]){
  const {x,z}=b.world(local.x,local.z+offset*d.side)
  assert(land(x,z),'Floating door '+b.id)
  const hit=city.boxes.find(q=>q.h>.12&&abs(q.x-x)<q.w*.5+.31&&abs(q.z-z)<q.d*.5+.31)
  assert(!hit,'Blocked door '+b.id)
 }
}
for(const b of city.boxes)if(b.b?.id>=316){
 for(const a of city.boxes)if(a!==b&&(!a.b||a.b.id>b.b.id)){
  assert(abs(a.x-b.x)+.06>=(b.w+a.w)/2||abs(a.z-b.z)+.06>=(b.d+a.d)/2,'Plot overlap '+b.b.id)
 }
 for(const i of [-.5,.5])for(const j of [-.5,.5]){
  const x=b.x+i*b.w,z=b.z+j*b.d
  assert(!roadUnder(x,z)&&land(x,z),'Plot over water or road '+b.b.id)
 }
}
let peak=0
for(let preset of [0,1,2])for(const d of districts){
 city.update(d.x,d.z,13,.6,.8,preset)
 const s=city.region.stats()
 assert(s.resident>0&&s.instances>0&&s.impostors>0&&s.resident<s.cells)
 assert.equal(s.allocated-s.released,s.resident)
 const lamp={position:new T.Vector3()}
 city.illuminate(0,d.x,d.z,lamp,.5)
 assert(Number.isFinite(lamp.intensity))
 peak=Math.max(peak,s.instances)
}
assert(city.region.stats().released>0)
console.log('Network and streaming pass',{area,roads:roads.length,dry,junctions:junctions.length,paths,peak,...city.region.stats()})

// Exercise all added or refurnished floors with actual interior geometry,
// entry stair points, resident escape paths and interaction reachability.
const g={player:{x:0,y:0,z:0},weapon:2,t:12,lastShot:11.9}
let floors=0,people=0,uses=0
for(const raw of B){
 if(raw.id<316&&!raw.site)continue
 for(let f=0;f<raw.levels;f++){
  const b=floorData(raw,f),r=buildRoom(g,b,f)
  r.update(0);floors++
  const clear=(p,tolerance=.33)=>!r.boxes.some(v=>abs(v.x-p.x)<v.w*.5+tolerance&&abs(v.z-p.z)<v.d*.5+tolerance)
  for(const k of ['spawn','exit','lift','down','stairs'])assert(clear(r[k]),[b.id,f,k])
  for(const p of [r.lift,r.down,r.stairs])assert(clear({...p,z:p.z+.63}),[b.id,f,'landing'])
  for(const p of r.people)assert(clear(p,.19),[b.id,f,'actor'])
  const w=Math.floor(b.w/.35),h=Math.floor(b.d/.35)
  const grid=new Int8Array(w*h),queue=[]
  const at=i=>({x:(i%w-(w-1)/2)*.35,z:(Math.floor(i/w)-(h-1)/2)*.35})
  for(let i=0;i<grid.length;i++){
   const p=at(i)
   if(abs(p.x)>b.w/2-.495||abs(p.z)>b.d/2-.495||!clear(p,.29))grid[i]=-1
  }
  const start=(h-6)*w+Math.floor(w/2)
  grid[start]=1;queue.push(start)
  for(const i of queue)for(const n of [i-1,i+1,i+w,i-w])if(grid[n]===0){
   grid[n]=1;queue.push(n)
  }
  for(const p of [...r.points,r.lift,r.down,r.stairs]){
   let accessible=false
   const slot=Math.round(p.x/.35+(w-1)/2)+Math.round(p.z/.35+(h-1)/2)*w
   for(let i=-6;i<=6&&!accessible;i++)for(let j=-6;j<=6&&!accessible;j++){
    const n=slot+i*w+j
    if(grid[n]===1&&hypot(at(n).x-p.x,at(n).z-p.z)<1.819)accessible=true
   }
   assert(accessible,[b.id,f,p.kind||'lift'])
  }
  uses+=r.points.length;people+=r.people.length
  for(let i=0;i<170&&r.people.some(n=>n.active);i++)r.update(.084)
  assert(!r.people.some(n=>n.active),[b.id,f,'escape'])
  r.dispose()
 }
}
assert.deepEqual([floors,people,uses],[649,1472,6412])
console.log('Expanded interior pass',{floors,people,uses})
