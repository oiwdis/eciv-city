// Turn the current frame into a single indexed geometry without mutating game objects.
// Keep off-camera casters near the lens and coarser city blocks for secondary rays.
import * as T from './three.module.min.js'
import {signalCycle} from './atlas.js'
const V=T.Vector3, C=T.Color, M=T.Matrix4
const {abs,min,max,sin,cos,floor,round}=Math
const fract=x=>x-floor(x)
const panelID=id=>id===64||id>=6&&id<=11
const signID=id=>id>=16&&id<=18||id>=20&&id<=43||id>=55&&id<=63
const citySurface=100
function candidates(g,camera){
 const frustum=new T.Frustum().setFromProjectionMatrix(new M().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const matrix=new M(),s=new T.Sphere(),items=[],lights=[]
 let hasSun=false
 g.scene.updateMatrixWorld(true)
 g.scene.traverseVisible(o=>{
  if(!camera.layers.test(o.layers))return
  if(o.isLight&&o.intensity>.001){
   if(o.isDirectionalLight){if(!hasSun){lights.push(o);hasSun=true}}
   else if(o.isSpotLight||o.isPointLight||o.isRectAreaLight)lights.push(o)
   return
  }
  if(!o.isMesh)return
  const geo=o.geometry,a=geo.attributes,mat=o.material
  if(!a.position||!geo.drawRange.count||!mat||mat.visible===false)return
  if(mat.isShaderMaterial&&!mat.uniforms.sunDir&&!a.phase)return
  if(mat.transparent&&!mat.depthWrite&&!mat.isMeshPhysicalMaterial&&!mat.isMeshStandardMaterial&&!a.phase)return
  if(o.isSkinnedMesh)o.skeleton.update()
  if(!geo.boundingSphere)geo.computeBoundingSphere()
  const n=geo.index?.count??a.position.count,start=geo.drawRange.start,end=min(n,start+geo.drawRange.count)
  if(end<=start)return
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
   if(o.isInstancedMesh){o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld)}
   else matrix.copy(o.matrixWorld)
   s.copy(o.isSkinnedMesh&&o.boundingSphere?o.boundingSphere:geo.boundingSphere).applyMatrix4(matrix)
   if(!s.radius||!Number.isFinite(s.radius)||abs(matrix.determinant())<1e-12)continue
   const distance=max(0,camera.position.distanceTo(s.center)-s.radius)
   const front=frustum.intersectsSphere(s)
   if(!front&&distance>(a.cityTile?68:17))continue
   if(distance>480&&s.radius<18||distance>64&&s.radius<distance*.0017)continue
   const cost=(end-start)/3
   const key=distance/(1+min(s.radius,36))+(front?0:14)+(a.botany?2:0)
   items.push({o,i,matrix:matrix.clone(),start,end,cost,key})
  }
 })
 items.sort((a,b)=>a.key-b.key)
 let vertices=0,indices=0
 const selected=[]
 for(const item of items){
  const nv=item.o.geometry.attributes.position.count
  if(vertices+nv>1200000||indices+item.cost*3>2400000)continue
  vertices+=nv;indices+=item.cost*3;selected.push(item)
 }
 return {items:selected,vertices,indices,lights}
}

// Match the instance-specific palm wind in palms.js at the instant the shutter opens.
function tree(matrix,g){
 const x=matrix.elements[12],z=matrix.elements[14]
 let a=fract(x*.1031),b=fract(z*.11369),c=fract(x*.13787)
 const d=a*(b+19.19)+b*(c+19.19)+c*(a+19.19)
 a+=d;b+=d;c+=d
 const dx=fract((a+b)*c)-.5,dy=fract((a+c)*b)-.5,dz=fract((b+c)*a)-.5
 const phase=x*.27+z*.26,sway=sin(g.t*.78+phase)*(.073+.236*g.wet)
 return (p,h,u,key)=>{
  const f=h*h*(2.32-1.32*h),ox=p.x,oz=p.z
  p.x+=(dx*2.14+sway)*f;p.z+=(dz*1.12+sway*.56)*f;p.y+=dy*h*1.12
  if(u>=0){
   const r=fract((dx+.57)*key*12.87)-.5,wind=sin(g.t*(1.64+g.wet)+phase+key*1.53+u*2.16)
   const scale=.133*dy+.28*r
   p.x+=(ox-1.13)*scale;p.z+=oz*scale;p.y+=((key<4.5?1.83:.94)*r+wind*(.148+.33*g.wet))*u*u
  }
 }
}
function surfaceLibrary(g,assets,owned){
 const materials=[],ids=new Map(),tiles=new Map(),white=new C(1,1,1)
 function add(key,values){
  if(ids.has(key))return ids.get(key)
  const id=materials.length
  materials.push({color:white,opacity:1,alphaTest:0,roughness:.77,metalness:0,flatShading:false,
   transparent:false,side:T.DoubleSide,vertexColors:true,...values})
  ids.set(key,id);return id
 }
 function plain(m){
  if(ids.has(m))return ids.get(m)
  if(m.isShaderMaterial&&m.uniforms.sunDir)return add(m,{color:new C(.018,.20,.258),roughness:.13,metalness:.08,clearcoat:1,clearcoatRoughness:.066,opacity:80})
  if(m.isMeshPhysicalMaterial&&m.transparent)return glass()
  const fields={}
  for(const k of ['color','map','metalness','roughness','clearcoat','clearcoatRoughness','normalMap','normalScale',
   'roughnessMap','metalnessMap','alphaTest','alphaMap','emissive','emissiveMap','emissiveIntensity','transmission',
   'ior','opacity','transparent','flatShading','side'])if(m[k]!=null)fields[k]=m[k]
  return add(m,fields)
 }
 const uniforms=new WeakMap()
 function shader(m){
  if(!uniforms.has(m)){
   const s={uniforms:{},fragmentShader:'',vertexShader:''}
   m.onBeforeCompile(s)
   uniforms.set(m,s.uniforms)
  }
  return uniforms.get(m)
 }
 function actor(m,region){
  const key='avatar'+m.id+':'+region
  if(ids.has(key))return ids.get(key)
  const piece=shader(m).tintWardrobe?.value
  return add(key,{map:m.map,normalMap:m.normalMap,normalScale:m.normalScale,roughness:region===3?.12:region===0?.75:.54,
   clearcoat:region===3?.86:0,clearcoatRoughness:.145,opacity:30+region+(piece?.w||0)*5})
 }
 function room(m,id,power,tint){
  const key='room'+id+':'+power+(power?':'+tint.getHex():'')
  if(ids.has(key))return ids.get(key)
  let map=null
  if(id){
   const item=id>=32?id-32:id,cols=id>=32?2:8,rows=id>=32?16:4
   const atlas=id>=32?shader(m).extraRoom?.value:m.map
   if(atlas?.image){
    const canvas=document.createElement('canvas')
    const w=canvas.width=atlas.image.width/cols,h=canvas.height=atlas.image.height/rows
    canvas.getContext('2d').drawImage(atlas.image,item%cols*w,floor(item/cols)*h,w,h,0,0,w,h)
    map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    owned.push(map)
   }
  }
  return add(key,{map,roughness:[4,5,6,11,31].includes(id)?.29:.67,metalness:id===31?.78:id===29?.6:.03,
   emissive:tint.clone(),emissiveMap:map,emissiveIntensity:power+.087*(shader(m).roomLight?.value??1)})
 }
 function glass(){
  return add('glass',{color:new C(.72,.86,.94),roughness:.075,transmission:.93,ior:1.5,clearcoat:.39,clearcoatRoughness:.083,castShadow:false})
 }
 function tile(atlas,id){
  if(!id||!atlas?.image||id===19||id>=64)return null
  if(!tiles.has(id)){
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=248
   canvas.getContext('2d').drawImage(atlas.image,id%8*256+4,floor(id/8)*256+4,248,248,0,0,248,248)
   const map=new T.CanvasTexture(canvas)
   map.colorSpace=T.SRGBColorSpace
   tiles.set(id,map);owned.push(map)
  }
  return tiles.get(id)
 }
 function block(m,id){
  const key='block'+id
  if(ids.has(key))return ids.get(key)
  const p={opacity:citySurface+id,map:tile(m.map,id)}
  if(id===1&&assets.road)Object.assign(p,{map:assets.road,normalMap:assets.roadN,normalScale:new T.Vector2(.25,.25),roughness:.73-.59*g.wet,color:new C().setScalar(.42-.24*g.wet)})
  else if(id===2&&assets.slab)Object.assign(p,{map:assets.slab,normalMap:assets.slabN,normalScale:new T.Vector2(.45,.45),roughness:.81-.32*g.wet,color:new C().setScalar(1.1-.29*g.wet)})
  else if(id===0&&assets.stucco)Object.assign(p,{map:assets.stucco,normalMap:assets.stuccoN,normalScale:new T.Vector2(.23,.23),color:new C().setScalar(1.52)})
  else if(id===64)return glass()
  else if(panelID(id))Object.assign(p,{roughness:.154,clearcoat:.75,clearcoatRoughness:.089,metalness:.23})
  else if(signID(id))Object.assign(p,{emissive:white,emissiveMap:p.map,emissiveIntensity:g.night*(id>=55?2.4:1.5)})
  else if(id===54)Object.assign(p,{emissive:new C(2,1.65,1.1),emissiveIntensity:g.night})
  else if(id===12||id===15)Object.assign(p,{metalness:.51,roughness:.48})
  return add(key,p)
 }
 function panel(finish,i,m,color){
  const roughness=finish.getX(i),metalness=finish.getY(i),clearcoat=finish.getZ(i),glow=finish.getW(i)
  if(m.defines?.ECIV_GLASS)return glass()
  if(clearcoat< -3.5)return add('tires',{roughness:.82,metalness:.016})
  const key='panel'+round(roughness*100)+','+round(metalness*100)+','+round(clearcoat*100)+(glow>0?','+round(glow*10)+','+color.getHex():'')
  if(ids.has(key))return ids.get(key)
  const p={roughness,metalness,clearcoat:max(0,clearcoat),clearcoatRoughness:.082}
  if(glow>0)Object.assign(p,{emissive:color.clone(),emissiveIntensity:glow})
  return add(key,p)
 }
 function fitting(attr,i,matrix){
  const tag=round(attr.getX(i)),metalness=attr.getY(i),roughness=attr.getZ(i)
  if(tag>0&&tag<6){
   const phase=signalCycle(g.t),same=(abs(matrix.elements[8])>.5)===(phase.axis==='x')
   const on=tag===1?same&&phase.green:tag===2?same&&phase.amber:tag===3?!same||!phase.green&&!phase.amber:phase.green&&(tag===4?same:!same)
   const hue=tag===1?0x12e08b:tag===2?0xff9f22:tag===3?0xff1711:on?0xfff5ee:0xfc4f0f
   return add('light'+tag+on,{color:new C(hue).multiplyScalar(.2),emissive:new C(hue),emissiveIntensity:on?3.4:.009,roughness:.13})
  }
  return add('bracket'+tag+':'+roughness+':'+metalness,{metalness,roughness})
 }
 function steel(grade){
  return add('steel'+grade,{metalness:grade>2?.04:grade===1?.77:.32,roughness:grade>2?.84:grade===2?.221:.42,
    emissive:white,emissiveIntensity:grade>3?g.night*2:0})
 }
 function led(a,r,t){
  const k=r>.87||r<.14?2:sin(3*a+t*.52+9.5*r)>0?1:0
  return add('led'+k,{emissive:new C([0x35ecff,0xff528d,0xffc169][k]),emissiveIntensity:g.night*4})
 }
 return {materials,plain,block,panel,steel,fitting,led,room,actor,shader,add}
}

function triangleTangents(positions,normals,uv,indices,count,out){
 const ab=new V(),ac=new V(),p=new V(),n=new V()
 for(let j=0;j<count;j+=3){
  const a=indices[j],b=indices[j+1],c=indices[j+2]
  if(out[a*4+3]&&out[b*4+3]&&out[c*4+3])continue
  const u=uv[b*2]-uv[a*2],v=uv[b*2+1]-uv[a*2+1],s=uv[c*2]-uv[a*2],t=uv[c*2+1]-uv[a*2+1]
  const det=u*t-s*v
  if(abs(det)<1e-10)continue
  p.fromArray(positions,a*3);ab.fromArray(positions,b*3).sub(p);ac.fromArray(positions,c*3).sub(p)
  const side=p.crossVectors(ab,ac).dot(n.fromArray(normals,a*3))*det<0?-1:1
  ab.multiplyScalar(t).addScaledVector(ac,-v).multiplyScalar(1/det).normalize()
  for(let k=j;k<j+3;k++){
   const i=indices[k]
   ab.toArray(out,i*4);out[i*4+3]=side
  }
 }
}
export function snapshot(g,camera,assets,owned){
 const {items,vertices,indices,lights}=candidates(g,camera),lib=surfaceLibrary(g,assets,owned)
 const positions=new Float32Array(vertices*3),normals=new Float32Array(vertices*3),uv=new Float32Array(vertices*2)
 const spans=new Uint16Array(vertices),colors=new Float32Array(vertices*4),matId=new Uint16Array(vertices),index=new Uint32Array(indices)
 const p=new V(),n=new V(),tint=new C(),color=new C(),normal=new T.Matrix3()
 const right=new V().setFromMatrixColumn(camera.matrixWorld,0),up=new V().setFromMatrixColumn(camera.matrixWorld,1)
 const mask=g.city?.fabric?.uniforms?.paneMask?.value?.image?.data
 let v=0,k=0
 for(const {o,i,matrix,start,end} of items){
  const geo=o.geometry,a=geo.attributes,m=o.material,first=v
  if(!a.normal&&!a.phase)continue
  const id=a.cityTile?.getX(i),base=a.panelStart?.getX(i)||0
  if(id===64&&mask&&(mask[base]&128))continue
  const bend=a.botany&&tree(matrix,g)
  normal.getNormalMatrix(matrix)
  const e=matrix.elements,width=Math.hypot(e[0],e[1],e[2]),depth=Math.hypot(e[8],e[9],e[10])
  if(o.instanceColor)o.getColorAt(i,tint);else tint.setRGB(1,1,1)
  const group=Array.isArray(m)?m[0]:m
  let fallback=lib.plain(group)
  if(a.decor)fallback=lib.room(group,a.decor.getX(i),a.decor.getW(i),tint)
  const label=a.plateData&&lib.shader(group)
  const screen=label?.plates?.value
  const plaque=screen&&lib.add('plaque',{map:screen,emissive:group.color,emissiveMap:screen,emissiveIntensity:.12+g.night*.55,roughness:.43})
  const groups=Array.isArray(m)&&geo.groups.length?geo.groups:null
  const moving=o.isSkinnedMesh||o.morphTargetInfluences
  for(let j=0;j<a.position.count;j++,v++){
   if(moving)o.getVertexPosition(j,p);else p.fromBufferAttribute(a.position,j)
   if(a.normal)n.fromBufferAttribute(a.normal,j);else n.set(0,0,1)
   if(o.isSkinnedMesh){
    n.x+=a.position.getX(j);n.y+=a.position.getY(j);n.z+=a.position.getZ(j)
    o.applyBoneTransform(j,n).sub(p)
   }
   const nx=n.x,ny=n.y,nz=n.z
   if(bend)bend(p,a.botany.getX(j),a.botany.getY(j),a.botany.getZ(j))
   p.applyMatrix4(matrix);n.applyNormalMatrix(normal)
   let u=a.uv?.getX(j)||0,w=a.uv?.getY(j)||0,alpha=1,mat=fallback
   if(a.color&&group.vertexColors)color.fromBufferAttribute(a.color,j)
   else color.setRGB(1,1,1)
   if(!a.coat||a.coat.getX(j)===2)color.multiply(tint)
   if(a.cityTile){
    const x=abs(nx)>.5,y=abs(ny)>.5,t=a.cityTile
    let tile=id
    if(y&&panelID(id))tile=0
    if((signID(id)||id===47||id===49)&&(y||abs(nz)>.5&&depth>width||x&&width>depth))tile=0
    u*=x?t.getW(i):t.getY(i);w*=y?t.getW(i):t.getZ(i)
    if(tile===1){u=(.93*p.x-.367*p.z)*.233;w=(.367*p.x+.93*p.z)*.233}
    if(tile===2){u=(p.x+p.y)*.248;w=(p.z+p.y)*.248}
    if(tile===0){
     if(y){u=p.x*.356;w=p.z*.356}else{u=(n.z*p.x-n.x*p.z)*.356;w=-p.y*.356}
    }
    if(tile>=6&&tile<=11){
     const mul=tile===9||tile===10?2:4,h=tile===11?1:Math.ceil(t.getZ(i)*mul),xlen=t.getY(i)*mul,zlen=t.getW(i)*mul
     alpha=base+(nx>.5?0:nx<-.5?zlen:nz>.5?2*zlen:2*zlen+xlen)*h
     // The face width in cells travels in the unused tangent channel.
     spans[v]=x?zlen:xlen
    }
    mat=lib.block(group,tile)
   }else if(a.piece){
    mat=lib.actor(group,a.piece.getX(j))
    const tone=lib.shader(group).tintWardrobe?.value
    if(tone?.w>0)color.setRGB(tone.x,tone.y,tone.z)
   }else if(a.decor){
    u*=a.decor.getY(i);w*=a.decor.getZ(i)
   }else if(screen){
    const panel=a.plateData.getX(i),height=label.plateHeight.value
    if(nz>.5&&panel> -2.5){
     const sx=panel>=0?panel%2*512:panel< -1.5?512:0
     const sy=panel>=0?floor(panel/2)*128:height
     u=(sx+2+u*(panel< -1.5?252:508))/1024
     w=1-(sy+2+(1-w)*(panel>=0?124:252))/(height+256)
     mat=plaque
    }else color.setRGB(.064,.066,.059)
   }else if(a.finish){
    mat=lib.panel(a.finish,j,group,color)
    if(group.defines?.ECIV_GLASS)color.setRGB(.88,.94,1)
   }else if(a.fitting){
    mat=lib.fitting(a.fitting,j,matrix)
   }else if(a.phase){
    mat=lib.led(a.phase.getX(j),a.phase.getY(j),group.uniforms.time.value)
    const size=a.phase.getZ(j)*.56*max(.93,min(3.6,camera.position.distanceTo(p)/66))
    p.addScaledVector(right,u*size).addScaledVector(up,w*size)
    n.setFromMatrixColumn(camera.matrixWorld,2)
   }else if(a.coat)mat=lib.steel(a.coat.getX(j))
   else if(group.isShaderMaterial&&group.uniforms.sunDir){u=p.x;w=p.z}
   p.toArray(positions,v*3);n.toArray(normals,v*3);color.toArray(colors,v*4)
   colors[v*4+3]=alpha;uv[v*2]=u;uv[v*2+1]=w;matId[v]=mat
  }
  const src=geo.index?.array,flip=matrix.determinant()<0
  let gc=0
  for(let j=start;j+2<end;j+=3){
   const ai=src?src[j]:j,bi=src?src[j+1]:j+1,ci=src?src[j+2]:j+2
   if(a.lostPanes&&(a.lostPanes.getX(i)&a.paneFlag.getX(ai)))continue
   if(groups){
    while(gc+1<groups.length&&groups[gc].start+groups[gc].count<=j)gc++
    const part=m[groups[gc].materialIndex]
    if(!part||!part.visible)continue
    matId[first+ai]=matId[first+bi]=matId[first+ci]=lib.plain(part)
   }
   index[k++]=first+ai;index[k++]=first+(flip?ci:bi);index[k++]=first+(flip?bi:ci)
  }
 }
 const tangents=new Float32Array(v*4)
 triangleTangents(positions,normals,uv,index,k,tangents)
 for(let j=0;j<v;j++)if(spans[j])tangents[j*4+3]=spans[j]
 const geometry=new T.BufferGeometry()
 const put=(key,data,size)=>geometry.setAttribute(key,new T.BufferAttribute(data.subarray(0,v*size),size))
 put('position',positions,3);put('normal',normals,3);put('uv',uv,2);put('color',colors,4);put('tangent',tangents,4);put('materialIndex',matId,1)
 geometry.setIndex(new T.BufferAttribute(index.subarray(0,k),1))
 owned.push(geometry)
 return {geometry,materials:lib.materials,lights,triangles:k/3}
}
