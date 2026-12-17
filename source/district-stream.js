import * as T from './three.module.min.js'
import {districtAt} from './atlas.js'

// Compact world recipes stay local. A cell owns its instancing arrays only
// while resident, so upper-floor streaming never rebuilds collision or glass.
export function districtStream(scene,fabric,cube,material){
 const {abs,max,min,floor}=Math
 const cells=new Map(),width=160
 let allocated=0,released=0,priorX=1e8,priorZ=1e8,priorPreset=-1
 function cellAt(x,z){
  const u=floor((x+80)/width),v=floor((z+80)/width),id=u*100+v
  let c=cells.get(id)
  if(!c){
   c={x:u*width,z:v*width,id,level:[],low:[],base:[],detail:[],fine:[],radius:80}
   cells.set(id,c)
  }
  return c
 }
 function push(it,x,y,z,w,h,d,detail){
  const c=cellAt(x,z)
  c.radius=max(c.radius,w*.51,d*.51)
  const layer=detail==='fine'?'fine':detail?'detail':'base'
  c[layer].push(it)
  // Retain only skyline silhouettes, deck and carriageway for distant views.
  if(layer==='base'&&((y>5&&max(w,h,d)>7)||min(w,d)>8||(y<.05&&max(w,d)>8)))c.low.push(it)
 }
 function pack(c,key){
  const arr=c[key]
  if(!arr.length)return null
  const buffer=new Float32Array(arr.length*25)
  for(let i=0,k=0;i<arr.length;i++,k+=25){
   const it=arr[i]
   it.matrix.toArray(buffer,k);it.color.toArray(buffer,k+16)
   buffer.set(it.tile,k+19);buffer[k+23]=it.index||0;buffer[k+24]=it.exposure||0
  }
  return {buffer,name:key,mesh:null,count:arr.length}
 }
 function finish(){
  for(const c of cells.values()){
   for(const name of ['low','base','detail','fine']){
    c.level.push(pack(c,name));delete c[name]
   }
  }
 }
 function mount(c,l,want,shadow){
  const q=c.level[l]
  if(!q)return
  if(!want&&q.mesh){
   scene.remove(q.mesh);q.mesh.geometry.dispose();q.mesh.dispose()
   released++
   q.mesh=null
  }
  if(!want)return
  if(!q.mesh){
   const geom=cube.clone(),mesh=new T.InstancedMesh(geom,material,q.count)
   const tile=new Float32Array(q.count*4),panel=new Float32Array(q.count),age=new Uint8Array(q.count)
   const color=mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(q.count*3),3)
   const a=q.buffer,m=mesh.instanceMatrix.array
   for(let i=0,k=0;i<q.count;i++,k+=25){
    for(let u=0;u<16;u++)m[i*16+u]=a[k+u]
    for(let u=0;u<3;u++)color.array[i*3+u]=a[k+16+u]
    for(let u=0;u<4;u++)tile[i*4+u]=a[k+19+u]
    panel[i]=a[k+23];age[i]=Math.round(a[k+24]*255)
   }
   geom.setAttribute('cityTile',new T.InstancedBufferAttribute(tile,4))
   geom.setAttribute('panelStart',new T.InstancedBufferAttribute(panel,1))
   geom.setAttribute('wallAge',new T.InstancedBufferAttribute(age,1,true))
   mesh.receiveShadow=true;mesh.computeBoundingSphere()
   mesh.name='District '+districtAt(c.x,c.z).id+' / '+c.id+' / '+q.name
   q.mesh=mesh;scene.add(mesh);allocated++
  }
  q.mesh.castShadow=shadow
 }
 function update(x,z,preset){
  if(abs(x-priorX)<5&&abs(z-priorZ)<5&&priorPreset===preset)return
  priorX=x;priorZ=z;priorPreset=preset
  for(const c of cells.values()){
   const d=Math.hypot(max(0,abs(x-c.x)-c.radius),max(0,abs(z-c.z)-c.radius))
   const full=d<[232,312,420][preset]+(c.level[1]?.mesh?33:0)
   mount(c,0,!full&&d<[488,638,787][preset],false)
   mount(c,1,full,d<179)
   mount(c,2,d<[75,124,194][preset]+(c.level[2]?.mesh?16:0),d<86)
   mount(c,3,d<[37,67,89][preset]+(c.level[3]?.mesh?9:0),d<43)
  }
 }
 function stats(){
  let instances=0,resident=0,impostors=0,recipes=0
  for(const c of cells.values()){
   for(const item of c.level)if(item){
    if(item.mesh){instances+=item.count;resident++;if(item.name==='low')impostors++}
    recipes+=item.buffer.byteLength
   }
  }
  return {cells:cells.size,resident,instances,impostors,allocated,released,recipes}
 }
 return {push,finish,update,stats}
}
