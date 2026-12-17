import {branches} from './banks.js'
import * as T from './three.module.min.js'
const V=T.Vector3,{min,max,abs,round,PI}=Math
// One texel per aperture, in the same order as the facade shader's UV cells.
// Bit 7 is damage, the low bits carry the seeded lighting decision.
export function lit(id,f){return f===0||((id*23+f*17+Math.floor(id/3))%11)<7}
// Local drop below the head rail in metres. The lighting profile and the
// reconstructed window shell use one deterministic cut for the blind.
export function shadeDrop(room,face,i){
 if(!['office','apartment','hotel','villa'].includes(room.type)||face.flat||face.w<2.8)return 0
 const group=Math.floor(i/2)
 const level=(room.id+group*7+2*face.nx+3*face.nz+17)%6
 return level<2?0:Math.min(.28*face.ay*face.sy,.122*level)
}
// Decoration must not advance the RNG that defines plot sizes, jobs and door IDs.
// Reject neighboring styles and trims, including opposing fronts across a street.
function frontage(b,neighbors){
 const district=b.kind==='villa'?'residential':b.kind==='warehouse'?'industrial':b.x<-300?'beach':b.kind==='office'?'downtown':'midtown'
 const n=b.id+1
 const random=k=>{let u=Math.imul(n+k*137,0x45d9f3b);u=Math.imul(u^(u>>>16),0x45d9f3b);return ((u^(u>>>16))>>>0)/4294967296}
 const near=neighbors.filter(q=>q.visual.district===district&&Math.hypot(q.x-b.x,q.z-b.z)<(district==='industrial'?106:district==='residential'?43:52))
 const unique=(field,k,count)=>{
  const start=Math.floor(random(k)*count)
  for(let i=0;i<count;i++){
   const v=(start+i)%count
   if(!near.some(q=>q.visual[field]===v))return v
  }
  return start
 }
 return {district,style:unique('style',1,8),trim:unique('trim',2,8),plaster:unique('plaster',3,8),
  age:.18+.79*random(4),roof:unique('roof',5,5),bays:unique('bays',6,3),shop:unique('shop',7,8)}
}
export function plan(id,x,z,w,d,h,kind,s,levels,sign=-1){
 const home=sign===0, waterfront=x===-371
 const hero=home?'home':!waterfront?null:z>120&&z<140?'store':abs(z-74.6)<1?'beach':abs(z-50)<1?'diner':abs(z-25.4)<1?'bar':null
 const names={store:'Picona Market',diner:'Saltrow Diner',home:'Maris Apartments',bar:'Tideward',beach:'Palm Cut Surf'}
 const type=hero?({store:'shop',beach:'shop',home:'apartment',bar:'bar',diner:'restaurant'})[hero]:
  ['villa','warehouse'].includes(kind)?kind:sign===3?'garage':sign===0?'apartment':[1,2].includes(sign)?'shop':
  kind==='office'?(id%6===1?'hotel':'office'):['shop','hotel','apartment','restaurant','shop','bar','apartment','garage'][id%8]
 const title=names[hero]||({shop:'Store',apartment:'Residences',garage:'Parking',bar:'Bar',hotel:'Hotel',restaurant:'Restaurant',office:'Offices',villa:'House',warehouse:'Warehouse'})[type]+' '+(id+1)
 const b={id,x,z,w:s?d:w,d:s?w:d,h,kind,hero,type,title,sign,levels:min(6,levels),s,c:s?0:1,yaw:s*PI/2,panels:[],doors:[]}
 // The branch occupies a tenant space, so the plot type and upper floors stay intact.
 const branch=branches.find(v=>v.id===id)
 if(branch){b.branch=branch;b.title=branch.name}
 b.world=(u,v)=>({x:x+b.c*u+s*v,z:z-s*u+b.c*v})
 b.local=(p)=>({x:b.c*(p.x-x)-s*(p.z-z),z:s*(p.x-x)+b.c*(p.z-z)})
 b.doors.push({...b.world(0,b.d/2),b,side:1})
 if(kind==='office'||kind==='block')b.doors.push({...b.world(0,-b.d/2),b,side:-1})
 return b
}
export function floorData(b,f){
 const tower=b.kind==='office',villa=b.kind==='villa',high=tower&&f>=4
 const y=f===b.levels?b.h+(tower?.53:villa?1.49:.34):f===0?.086:
  tower?(high?14.74+(f-4)*b.story:4.93+(f-1)*3.23):villa?3.45:4.83+(f-1)*3.2
 const ceiling=f===b.levels?0:tower?f===0?4.62:high?b.story-.18:3.03:
  villa?(b.h>6?3.18:b.h-.21):b.kind==='warehouse'?b.h-.36:f?2.86:4.26
 return {...b,y,ceiling,lit:lit(b.id,f),hero:f===0?b.hero:null,type:f>0&&!['office','hotel','garage','villa'].includes(b.type)?'apartment':b.type,
 w:high?b.tw:b.w,d:high?b.td:b.d}
}
export function makeFabric(){
 const buildings=[],faces=[],points=[],props=[],surfaces=[],panes=new Map()
 const cut=new T.Vector4(0,0,-1,-1),band=new T.Vector2(-10,-10)
 const uniforms={opened:{value:cut},band:{value:band},paneMask:{value:null}}
 let count=1,block,collection,data
 function begin(...args){block=plan(buildings.length,...args);block.visual=frontage(block,buildings);buildings.push(block);return block}
 function part(kind,x,z,w,h,d,y=h/2){
  const item={kind,x,z,w,h,d,y,parts:[]};props.push(item);return item
 }
 function group(kind,x,z,w,h,d,y,fn){
  const p=part(kind,x,z,w,h,d,y);collection=p;fn();collection=null;return p
 }
 function add(item,x,y,z,w,h,d,id){
  if(block)item.exposure=block.visual.age
  if(collection){item.link=true;collection.parts.push(item)}
  if(id===64||id>=6&&id<=11){
   const flat=id===64
   const [,rx,ry,rz]=item.tile
   const start=count
   const m=flat?1:id===11||id<9?4:2,ny=flat?1:id===11?1:Math.ceil(ry*m)
   item.index=count
   for(let [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const n=nx?rz*m:rx*m,len=nx?d:w
    const face={start,x:x+nx*w/2,z:z+nz*d/2,y,ny,n,nx,nz,w:len,h,base:count,id,flat,block,
     sx:len/n,sy:h/ny,ax:flat?1:id===11?.92:id>=9?.694:.852,ay:flat?1:id===11?.68:id>=9?.692:.86,
     cx:!flat&&id===11?.534:.5,cy:!flat&&id===11?.464:.5}
    count+=n*ny
    if(len<.34||flat&&len<max(w,d))continue
    faces.push(face);block?.panels.push(face)
   }
  }
  // The bus shelter graphic is a print on the glazing, not a metal wall.
  if(id===37&&!block)return
  if((id===5||id===12||id===15||id===14||id===44||id>=20&&id<=43)&&!collection&&y>0&&h>.48&&w+d>.7)
   surfaces.push({x,y,z,w,d,h,material:id===5?'wood':id===44?'concrete':'metal'})
 }
 function bind(mesh,items){
  let ii=new Float32Array(items.length),weathering=new Uint8Array(items.length)
  for(let i=0;i<items.length;i++){
   const it=items[i];ii[i]=it.index||0
   weathering[i]=round((it.exposure||0)*255)
   if(it.link){it.mesh=mesh;it.slot=i}
  }
  mesh.geometry.setAttribute('panelStart',new T.InstancedBufferAttribute(ii,1))
  mesh.geometry.setAttribute('wallAge',new T.InstancedBufferAttribute(weathering,1,true))
 }
 function finish(){
  data=new Uint8Array(1024*Math.ceil(count/1024))
  for(const face of faces){
   const b=face.block
   for(let j=0;j<face.ny;j++){
    const y=face.y-face.h*.5+(j+face.cy)*face.sy
    const floor=b?.kind==='office'?(y<4.88?0:y<14.67?1+Math.floor((y-4.88)/3.23):4+Math.floor((y-14.67)/b.story)):
      b?.kind==='villa'?(y<3.4?0:1):y<4.55?0:1+Math.floor((y-4.55)/3.2)
    let pos=face.base+j*face.n
    for(let i=0;i<face.n;i++){
     data[pos+i]=b&&floor<b.levels?(lit(b.id,floor)?106:9):((pos+i)*37%101<47?106:9)
    }
   }
  }
  const t=new T.DataTexture(data,1024,data.length/1024,T.RedFormat)
  t.needsUpdate=true;uniforms.paneMask.value=t
 }
 function pane(face,i,j,store=true){
  const id=face.base+j*face.n+i
  if(panes.has(id))return panes.get(id)
  if(face.flat)for(let u=face.start;u<face.start+4;u++)if(panes.has(u))return panes.get(u)
  const {x,z,nx,nz,sx,sy,ax,ay,cx,cy}=face
  const u=(i+cx)*sx-face.w*.5
  const p={id,face,i,j,width:sx*ax,height:sy*ay,center:new V(x+u*nz,face.y-face.h*.5+sy*(j+cy),z-u*nx),normal:new V(nx,0,nz),
   broken:!!(data[id]&128),shatter(){this.broken=true;data[id]|=128;if(face.flat)for(let u=face.start;u<face.start+4;u++)data[u]|=128;uniforms.paneMask.value.needsUpdate=true;this.hide?.()}}
  if(store)panes.set(id,p)
  return p
 }
 // Reset only the damage bit. The existing light selection belongs to the room.
 // A flat tile has two views of the same pane and occupies all four face slots.
 function repair(p){
  const {face,id}=p
  if(!face?.block||p.hide)return false
  if(p.broken){
   const lo=face.flat?face.start:id,hi=face.flat?lo+4:lo+1
   for(let i=lo;i<hi;i++)data[i]&=127
   uniforms.paneMask.value.needsUpdate=true
  }
  p.broken=false;p.hits=0
  panes.delete(id)
  return true
 }
 return {buildings,faces,points,props,surfaces,panes,uniforms,begin,end(){block=null},part,group,add,finish,bind,pane,repair,cut,band}
}

