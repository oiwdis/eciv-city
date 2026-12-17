// State-space contract. Map rendering, navigation, district generation and
// vehicle / foot probes all read these coordinates (one unit per metre).
const {min,max,abs,round,hypot,PI}=Math
export const limit=1450
export const districts=[
 {id:'downtown',name:'Crown Center',x:0,z:0,yaw:0},
 {id:'beach',name:'Sunwash Beach',x:-400,z:100,yaw:0},
 {id:'keys',name:'Luma Keys',x:-900,z:-300,yaw:-PI*.5},
 {id:'swamp',name:'Vesper Marsh',x:-300,z:900,yaw:PI},
 {id:'suburbs',name:'Coral Acres',x:800,z:-200,yaw:0},
 {id:'port',name:'Furnace Quay',x:700,z:900,yaw:PI},
 {id:'rough',name:'Cinder Ward',x:800,z:200,yaw:0},
 {id:'country',name:'Mallow Vale',x:0,z:-900,yaw:0},
 {id:'airport',name:'Sora Field',x:800,z:-900,yaw:-PI*.5}
]
export const byId=Object.fromEntries(districts.map(d=>[d.id,d]))
export function districtAt(x,z){
 if(z< -435&&(x>=-500||z<=-586))return districts[x<435?7:8]
 if(x< -540&&(z<600||x< -645))return districts[2]
 if(z>435)return districts[x>=295?5:3]
 if(x>435)return districts[z<0?4:6]
 return districts[x< -340?1:0]
}
export const newRamps=[[596,350],[196,-750],[-1104,-350],[796,1050]]
// [left,north,right,south,biome]. Causeways and roads have their own
// footprint below. Edges join exactly so marine and walking queries agree.
export const lands=[
 [-480,-435,435,435,'core'],
 ...[-150,50,250].map(x=>[x-12,435,x+12,490,'dock']),
 [-1190,-1220,435,-670,'country'],[-840,-670,435,-580,'country'],[-480,-580,435,-435,'country'],
 [435,-1220,1220,-435,'airport'],[435,-435,1220,0,'suburbs'],[435,0,1220,435,'rough'],
 [-1170,-458,-685,-226,'keys'],[-685,-401,-618,-269,'keys'],
 [-1085,-226,-939,-128,'keys'],[-1170,-128,-888,188,'keys'],
 [-888,-154,-701,188,'keys'],[-701,-111,-642,130,'keys'],
 [-1110,269,-735,464,'keys'],[-735,297,-653,401,'keys'],
 [-982,464,-804,518,'keys'],[-1155,654,-737,999,'keys'],[-1078,999,-812,1136,'keys'],
 [-608,577,-572,601,'stilt'],[-459,796,-423,820,'stilt'],[-211,930,-175,954,'stilt'],
 [-637,601,-466,820,'swamp'],[-634,820,-388,1190,'swamp'],[-388,822,-211,1052,'swamp'],
 [-365,575,-235,754,'swamp'],[-162,581,75,824,'swamp'],[75,676,185,824,'swamp'],
 [-131,858,122,1082,'swamp'],[122,858,279,974,'swamp'],[56,1082,127,1204,'swamp'],
 [435,435,1220,511,'port'],[505,511,1220,1050,'port'],[272,707,505,1021,'port'],
 [583,1050,997,1180,'port'],[997,1050,1130,1101,'port'],[1054,1101,1130,1202,'port'],
 [376,1021,470,1164,'port']
]
export const roads=[]
const nodes=new Map(),edges=new Map()
const code=(x,z)=>x*10000+z
function node(x,z){
 const id=code(x,z)
 if(!nodes.has(id))nodes.set(id,{id,x,z,links:[]})
 return nodes.get(id)
}
function join(x,z,u,v,kind='street'){
 const a=node(x,z),b=node(u,v)
 const key=a.id*1e8+b.id
 const prior=edges.get(key)
 if(prior){if(kind!=='street')prior[4]=kind;return}
 const r=[x,z,u,v,kind]
 a.links.push(b);b.links.push(a);edges.set(key,r);roads.push(r)
}
const across=(z,x,u,kind)=>{for(;x<u;x+=100)join(x,z,x+100,z,kind)}
const along=(x,z,v,kind)=>{for(;z<v;z+=100)join(x,z,x,z+100,kind)}
for(let n=-400;n<=400;n+=100){across(n,-400,400,'core');along(n,-400,400,'core')}
// Farm lanes, rural service loop, and the airport frontage.
for(const z of [-1100,-700])across(z,-1100,900,'dirt')
across(-500,-400,900)
for(const x of [-1100,-700,-500,-400,-100,200,400,500,700,800])along(x,-1100,x<=-500?-700:-500,x<500?'dirt':'street')
for(const x of [-300,0,300])along(x,-1100,-400)
across(-1000,-200,200);across(-800,-200,200)
across(-1000,600,900);across(-800,600,900)
along(600,-1100,-500)
for(let x=500;x<=1100;x+=100)along(x,-500,400)
for(let z=-400;z<=400;z+=100)across(z,z%300===0?400:500,1100)
along(1100,400,900);along(500,400,500)
across(500,500,1100)
for(const x of [600,800,1000])along(x,400,1100)
along(700,500,1100)
for(const z of [600,700,800,1000])across(z,z===800?300:600,1100)
across(1100,600,900);along(300,400,900,'bridge')
along(400,800,1100)
for(const x of [-300,0])along(x,600,1100,'causeway')
for(const z of [700,1000])across(z,-600,0,'causeway')
along(-500,700,1100,'dirt')
across(1100,-500,-300,'dirt')
// The original boat route stays open south and west of the downtown pier.
across(-300,-1100,-400,'bridge')
for(const z of [-400,0,100,300,400,700])across(z,-1100,-800)
along(-1100,-400,-300);along(-1100,0,100);along(-1100,300,400);along(-1100,700,900)
along(-800,-400,-300);along(-800,0,100);along(-800,300,400);along(-800,700,900)
along(-1000,-400,100)
along(-900,-1100,1100,'highway');along(900,-1100,1100,'highway')
across(-900,-1100,900,'highway');across(900,-1100,1100,'highway')
// Last real intersection for each axis, used by traffic turning decisions.
export function neighbors(x,z){return nodes.get(code(round(x/100)*100,round(z/100)*100))?.links||[]}
export const junctions=Array.from(nodes.values(),({x,z})=>({x,z}))
const coverage=new Map()
for(const r of lands){
 for(let i=Math.floor(r[0]/100);i<=Math.floor(r[2]/100);i++)for(let j=Math.floor(r[1]/100);j<=Math.floor(r[3]/100);j++){
  const key=i*100+j
  if(!coverage.has(key))coverage.set(key,[])
  coverage.get(key).push(r)
 }
}
export function parcel(x,z){
 const cell=coverage.get(Math.floor(x/100)*100+Math.floor(z/100))
 if(cell)for(const a of cell)if(x>=a[0]&&z>=a[1]&&x<=a[2]&&z<=a[3])return a
}
function direct(x,z,u,v){return edges.get(code(x,z)*1e8+code(u,v))}
export function roadKind(axis,lane,along){
 const start=100*Math.floor(along/100)
 return (axis==='z'?direct(lane,start,lane,start+100):direct(start,lane,start+100,lane))?.[4]
}
export function roadUnder(x,z,r=10.8){
 const u=round(x/100)*100,v=round(z/100)*100,dx=x-u,dz=z-v
 if(abs(dx)<=r&&abs(dz)<=r&&nodes.has(code(u,v)))return true
 if(abs(dx)<=r&&(dz>=0?direct(u,v,u,v+100):direct(u,v-100,u,v)))return true
 return abs(dz)<=r&&!!(dx>=0?direct(u,v,u+100,v):direct(u-100,v,u,v))
}
export function land(x,z){
 if(x>=-480&&x<=435&&z>=-435&&z<=435)return true
 return !!parcel(x,z)||roadUnder(x,z)
}
export function roadAt(x,z,vertical){
 let d=Infinity,q
 for(const r of roads){
  const v=r[0]===r[2]
  if(vertical!=null&&vertical!==v)continue
  const a=min(r[2],max(r[0],x)),b=min(r[3],max(r[1],z)),e=(a-x)**2+(b-z)**2
  if(e>=d)continue
  d=e;q={x:a,z:b,vertical:v,road:r}
 }
 q.d=Math.sqrt(d);return q
}
// Cache a shortest-path tree per destination. Most UI frames only project
// the two endpoints onto their current edge. No graph is rebuilt on motion.
let destKey=null,cache
function tree(at){
 const [x,z,u,v]=at.road,a=node(x,z),b=node(u,v)
 const key=a.id+' '+b.id+' '+round(at.x/5)+' '+round(at.z/5)
 if(destKey===key)return cache
 const queue=[a,b]
 const entries=new Map([[a,{d:hypot(x-at.x,z-at.z)}],[b,{d:hypot(u-at.x,v-at.z)}]])
 for(let i=0;i<queue.length;i++){
  const n=queue[i],d=entries.get(n).d+100
  for(const m of n.links){
   if(entries.has(m)&&entries.get(m).d<=d)continue
   entries.set(m,{d,next:n});queue.push(m)
  }
 }
 destKey=key;cache=entries;return entries
}
export function route(a,b){
 const from=roadAt(a.x,a.z),to=roadAt(b.x,b.z)
 const out=[]
 function add(p){
  const q=out.at(-1),r=out.at(-2)
  if(q&&abs(q.x-p.x)+abs(q.z-p.z)<.01)return
  if(r&&((r.x===q.x&&q.x===p.x)||(r.z===q.z&&q.z===p.z)))out.pop()
  out.push({x:p.x,z:p.z})
 }
 add(a);add(from)
 if(from.road!==to.road){
  const links=tree(to)
  const [x,z,u,v]=from.road,l=node(x,z),r=node(u,v)
  const cost=p=>(links.get(p)?.d??Infinity)+hypot(p.x-from.x,p.z-from.z)
  let n=cost(l)<cost(r)?l:r
  while(n){add(n);n=links.get(n)?.next}
 }
 add(to);add(b)
 return out
}

export function signalAt(x,z){
 if(abs(x)<=400&&abs(z)<=400)return true
 if(abs(x)===900||abs(z)===900||neighbors(x,z).length<3)return false
 const area=districtAt(x,z).id
 return !!parcel(x,z)&&area!=='country'&&area!=='swamp'&&area!=='keys'
}
// Eight seconds to go, two to clear on amber and one with both roads red.
// The simulation, street lamps and photo mode share the same clock.
export function signalCycle(t){
 const elapsed=t%11
 return {axis:t%22<11?'z':'x',green:elapsed<8,amber:elapsed>=8&&elapsed<10,left:max(0,8-elapsed)}
}

