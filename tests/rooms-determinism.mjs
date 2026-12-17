import {createHash} from 'node:crypto'
import {buildRoom} from '../source/rooms.js'
import {makeCity} from '../source/city.js'
import * as T from '../source/three.module.min.js'
import {floorData} from '../source/fabric.js'
const stub=new Proxy(function(){return stub},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:stub,set:()=>true})
globalThis.document={createElement(){return {getContext(){return stub}}}}
const city=makeCity(new T.Scene(),{assets:{}})
const g={player:{x:0,y:0,z:0},weapon:2,t:12,lastShot:11.9}
const total={repeat:0,disposed:0,byType:{},bldgs:city.fabric.buildings.length,floors:0,actors:0,touches:0,points:0,stuck:0}
for(const raw of city.fabric.buildings){
 for(let floor=0;floor<raw.levels;floor++){
 const b=floorData(raw,floor)
 function digest(room){
  const hash=createHash('sha256')
  for(let m of room.root.children){
   if(!m.isInstancedMesh) continue
   hash.update(m.instanceMatrix.array)
   if(m.instanceColor)hash.update(m.instanceColor.array)
   if(m.geometry.attributes.decor) hash.update(m.geometry.attributes.decor.array)
  }
  return hash.update(JSON.stringify([room.points,room.boxes,room.people.map(n=>[n.job,n.localX,n.localZ,n.yaw,n.anim,n.time])])).digest('hex')
 }
 const firstRoom=buildRoom(g,b,floor),hash=digest(firstRoom)
 let count=0,disposed=0
 for(const o of firstRoom.root.children)if(o.isInstancedMesh){
   count++;o.addEventListener('dispose',()=>disposed++)
 }
 firstRoom.dispose()
 if(count!==disposed||firstRoom.root.children.length>0)throw Error('missing disposal')
 total.disposed+=count
 const r=buildRoom(g,b,floor)
 if(digest(r)!==hash)throw Error('seed mismatch: '+b.id+'-'+floor)
 total.byType[b.hero||b.type]=(total.byType[b.hero||b.type]||0)+1
 total.repeat++
 if(b.hero)console.log('hero',b.hero,b.id,b.w,b.d)
 r.update(0);total.floors++
 const check=(p,t,m=.25)=>{
  const collision=r.boxes.find(v=>Math.abs(v.x-p.x)<v.w*.5+m&&Math.abs(v.z-p.z)<v.d*.5+m)
  if(collision) {total.touches++; console.log('collision',raw.type,raw.id,b.w,floor,p.x.toFixed(2),p.z.toFixed(2),t,JSON.stringify(collision))}
 }
 for(let k of ['spawn','exit','lift','down','stairs'])check(r[k],k,.33)
 for(let k of ['lift','down','stairs'])check({...r[k],z:r[k].z+.63},k+' spawn',.33)
 for(let n of r.people)check(n,'actor',.19)
 const N=Math.floor(b.w/.35),M=Math.floor(b.d/.35),cells=new Int32Array(M*N),q=[]
 const at=i=>({x:(i%N-(N-1)/2)*.35,z:(Math.floor(i/N)-(M-1)/2)*.35})
 for(let i=0;i<N*M;i++){
  const {x,z}=at(i)
  if(Math.abs(x)>b.w/2-.495||Math.abs(z)>b.d/2-.495||r.boxes.some(p=>Math.abs(p.x-x)<p.w*.5+.29&&Math.abs(p.z-z)<p.d*.5+.29))cells[i]=-1
 }
 const first=(M-6)*N+Math.floor(N/2)
 cells[first]=1;q.push(first)
 for(let i=0;i<q.length;i++){
  const u=q[i]
  for(let j of [u+1,u-1,u+N,u-N])if(cells[j]===0){cells[j]=1;q.push(j)}
 }
 for(let t of [...r.points,r.lift,r.stairs,r.down]){
  const k=Math.round(t.x/.35+(N-1)*.5),l=Math.round(t.z/.35+(M-1)*.5),m=1.845/.35
  let ok=false
  for(let i=-6;i<=6&&!ok;i++)for(let j=-6;j<=6&&!ok;j++){
   const n=(l+j)*N+k+i
   if(cells[n]===1&&Math.hypot(at(n).x-t.x,at(n).z-t.z)<1.819)ok=true
  }
  if(!ok) throw Error(['blocked',b.id,b.type,floor,t.kind||'vertical',t.x,t.z].join(' '))
 }
 total.points+=r.points.length
 total.actors+=r.people.length
 for(let i=0;i<170&&r.people.some(n=>n.active);i++)r.update(.084)
 for(let n of r.people)if(n.active){total.stuck++;console.log('still active',raw.type,raw.id,b.w,floor,n.localX,n.localZ)}
 r.dispose()
 }
}
console.log(total)

if(total.stuck||total.touches||total.floors!==946||total.repeat!==946)throw Error('floor regression')
