import * as T from './three.module.min.js'
import {lands,land} from './atlas.js'
const {PI,sin,cos,sqrt,hypot,min,max,abs}=Math
function seed(n){
 return ()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296
}

// Grow individual sprays on a transparent atlas. The overlapping sprays
// double as the distant canopy. Slender moss falls from the cypress tips.
function leaves(cypress){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d'),rand=seed(cypress?22:19)
 const palette=cypress?['#4b5035','#575d38','#777c46','#777545','#909057','#87975d','#878c53']:['#384221','#415426','#536834','#536931','#617e3f','#7e9045','#8a984c']
 const branch=(x,y,a,b,r)=>{
  c.lineWidth=r;c.strokeStyle='#554837';c.beginPath();c.moveTo(x,y)
  c.quadraticCurveTo(x+.45*(a-x),b+r*2,a,b);c.stroke()
 }
 const buds=[]
 for(let i=0;i<41;i++){
  const t=6.28*rand(),r=sqrt(rand()),x=256+cos(t)*r*194,y=223+sin(t)*r*155
  branch(256,310,x,y,4.3-r*2)
  for(let j=0;j<6;j++){
   const angle=rand()*6.28,a=x+cos(angle)*37*rand(),b=y+sin(angle)*33*rand()
   branch(x,y,a,b,1.31)
   buds.push({x:a,y:b})
  }
 }
 buds.sort((a,b)=>b.y-a.y)
 for(const {x,y} of buds){
  const light=rand()*2.6+1.9-y*.004
  if(cypress&&rand()>.51){
   const bottom=y+42+60*rand()
   for(let k=0;k<9;k++){
    c.strokeStyle=k%3?'#84815f':'#a09e76';c.lineWidth=1.14+.87*rand()
    const sx=x+k*1.61
    c.beginPath();c.moveTo(sx,y);c.quadraticCurveTo(sx-4+rand()*10,y+45,sx+rand()*8,bottom+21*rand());c.stroke()
   }
  }
  for(let k=0;k<72;k++){
   const t=6.28*rand(),r=sqrt(rand()),a=x+cos(t)*r*24,b=y+sin(t)*r*23
   c.fillStyle=palette[Math.min(palette.length-1,Math.floor(light+3.22*rand()+(y-b)*.016))]
   c.beginPath();c.ellipse(a,b,2+2.94*rand(),1.13+1.89*rand(),rand()*3.14,0,6.284);c.fill()
  }
 }
 return canvas
}
function rushes(crop){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const c=canvas.getContext('2d'),rand=seed(crop?370:251)
 for(let i=0;i<(crop?32:72);i++){
  const x=11+rand()*234,l=91+rand()*112
  c.lineWidth=1.6
  const tint=crop?(rand()>.56?'#9e9d44':'#bfa848'):(rand()>.63?'#647844':'#95934d')
  c.strokeStyle=tint
  c.beginPath();c.moveTo(x,256);c.lineTo(x+3,256-l);c.stroke()
  for(let j=0;j<6;j++){
   const dx=(rand()-.5)*(crop?47:85),y=256-l*rand()*.72
   c.fillStyle=j%3?tint:(crop?'#bdb763':'#606231')
   c.beginPath();c.moveTo(x,y+21);c.quadraticCurveTo(x+6,y-40,x+dx,y-36)
   c.quadraticCurveTo(x+2,y-16,x,y+21);c.fill()
  }
  if(rand()>.45){
   c.fillStyle=crop?'#dcc565':'#5a3b25';c.fillRect(x,256-l-14,4,28)
  }
 }
 return canvas
}

export function habitat({scene,box,beam,stock,uniforms,assets={}}){
 const rand=seed(987654),obj=new T.Object3D()
 const layers=[[],[],[],[]],trunks=[]
 const up=new T.Vector3(0,1,0),v=new T.Vector3()
 function limb(x,y,z,px,py,pz,width,tint,reach){
  v.set(px-x,py-y,pz-z)
  obj.position.set((x+px)*.5,(y+py)*.5,(z+pz)*.5)
  obj.scale.set(width,v.length(),width)
  obj.quaternion.setFromUnitVectors(up,v.normalize())
  obj.updateMatrix()
  trunks.push({x,z,color:new T.Color(tint),matrix:obj.matrix.clone(),reach})
 }
 function wood(){
  // Shallow longitudinal flutes, flared roots and a soft taper into the crown.
  const geo=new T.CylinderGeometry(.29,.55,1,12,6,true)
  const {position:p,uv}=geo.attributes
  for(let i=0;i<p.count;i++){
   const t=p.getY(i)+.5,a=uv.getX(i)*2*PI
   const flare=1+(.44+.38*cos(a*4))*(1-t)**9+.073*sin(a*5+t*4)
   p.setXYZ(i,p.getX(i)*flare+.093*sin(t*4),p.getY(i),p.getZ(i)*flare)
  }
  geo.computeVertexNormals()
  const material=new T.MeshStandardMaterial({map:assets.bark||null,normalMap:assets.barkN||null,normalScale:new T.Vector2(.91,-.91),roughness:.96})
  const mesh=new T.InstancedMesh(geo,material,trunks.length)
  mesh.name='Scanned bark • shoreline woodland';mesh.count=0
  mesh.castShadow=mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
  return {mesh,items:trunks}
 }
 function spray(id,x,y,z,w,h,angle,tilt,color,reach){
  obj.position.set(x,y,z);obj.rotation.set(tilt,angle,0,'YXZ');obj.scale.set(w,h,1);obj.updateMatrix()
  layers[id].push({x,z,color:new T.Color(color),matrix:obj.matrix.clone(),reach})
 }
 function tree(x,z,h,kind='oak'){
  const cy=kind==='cypress',lean=(rand()-.5)*.71
  const tint=cy?0xc1bd93:0xc3af96
  const width=h*(cy?.228:.301)*(1+.21*lean)
  const reach=h>9?381:297
  const a=rand()*PI
  const trunk=cy?.042:.054
  limb(x,-.12,z,x+lean*.5,h*.67,z+.17*sin(a),trunk*h,tint,reach)
  for(let k=0;k<4;k++){
   const t=a+1.571*k,dx=sin(t),dz=cos(t)
   if(cy)limb(x+.72*dx,-.19,z+.72*dz,x,h*.193,z,.371,0x9a9d72,98)
   const px=x+dx*width*.82,pz=z+dz*width*.82,py=h*(.56+.15*rand())
   const start=h*(.25+.17*rand()),ax=x+.52*(px-x)+.38*dz,az=z+.51*(pz-z)-.48*dx
   limb(x+lean*.26,start,z,ax,py*.718,az,.021*h,tint,175)
   limb(ax,py*.707,az,px,py,pz,.014*h,tint,145)
   limb(ax,py*.71,az,px+dz,py+h*.081,pz-dx,.123,tint,88)
   spray(cy?1:0,px,py,pz,width*2.45,h*.46,t,.393,[0xbacf9f,0xc6c5a1,0xb9c1a0,0xcae09c][k],186)
   spray(cy?1:0,px+dx*.67,py-.54,pz+dz*.77,width*2.01,h*.38,t+1.37,-.2,0xa9b896,102)
  }
  for(let k=0;k<3;k++)spray(cy?1:0,x,h*.71,z,width*3.51,h*.66,a+PI/3*k,k===0?-.451:.11,0xd7d9bb,reach)
  if(rand()>.36)stock?.add(cy?'fern':'hedge',x,-.017,z,a,.94+rand()*2.6,.69+rand()*.53,1.89,0xc3cc8e)
 }
 function reed(x,z,h){
  const a=rand()*PI
  spray(2,x,h*.49-.125,z,h*2.57,h,a,.049,0xc8c99c,162)
  spray(2,x,h*.49-.125,z,h*2.56,h,a+1.57,-.018,0xe8eeaf,117)
 }
 function field(x,z,w,d){
  box(x,-.137,z,w,.273,d,0xaa845d,3,5)
  const n=Math.round(w/3.6),m=Math.ceil(d/14),s=w/n
  for(let i=0;i<n;i++){
   const u=x-w*.5+(i+.5)*s
   box(u,.097,z,s*.74,.21,d,0x9d985d,4,3)
   for(let j=0;j<m;j++){
    const v=z-d*.5+(j+.5)*d/m,h=.99+rand()*.39
    spray(3,u,h*.5,v,d/m,h,1.57,.037,0xe7daaf,193)
    spray(3,u,h*.35,v,s*.93,h*.72,0,.11,0xc1bc7b,127)
   }
  }
 }
 function finish(){
  const collections=layers.map((items,i)=>{
   if(!items.length)return
   const map=new T.CanvasTexture(i<2?leaves(i===1):rushes(i===3))
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
   const geometry=new T.PlaneGeometry(1,1),material=new T.MeshStandardMaterial({map,alphaTest:.37,side:T.DoubleSide,roughness:.91})
   material.onBeforeCompile=shader=>{
    shader.uniforms.leafClock=uniforms.now;shader.uniforms.weatherSwing=uniforms.wet
    shader.vertexShader='uniform float leafClock, weatherSwing;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
       float leafPhase=instanceMatrix[3].x*.79+instanceMatrix[3].z*.84;
       transformed.x+=uv.y*sin(leafClock*1.58+leafPhase+uv.y*1.4)*(.017+.036*weatherSwing);`)
    // Thin foliage transmits light from above instead of flipping black
    // when the sun is behind the billboard.
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
     normal=normalize(normal*.41+mat3(viewMatrix)*vec3(.0,.94,.0));`)
   }
   const mesh=new T.InstancedMesh(geometry,material,items.length)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.name='Canopy • '+['oak','cypress','rushes','grain'][i];mesh.count=0
   mesh.receiveShadow=true;mesh.castShadow=i<2;scene.add(mesh)
   return {items,mesh}
  }).filter(Boolean)
  collections.push(wood())
  const fauna=marshLife(scene)
  let oldX=2e4,oldZ=2e4,level=-1
  return (x,z,t,night,wet,preset)=>{
   const dense=min(1,max(0,(z-485)/136),max(0,(295-x)/132),max(0,(x+727)/145))
   fauna(x,z,t,dense)
   if(preset===level&&hypot(x-oldX,z-oldZ)<8)return
   oldX=x;oldZ=z;level=preset
   const scale=[.73,1,1.29][preset]||1
   for(const {items,mesh} of collections){
    let n=0
    for(const q of items)if((x-q.x)**2+(z-q.z)**2<(scale*q.reach)**2){
     mesh.setMatrixAt(n,q.matrix);mesh.setColorAt(n,q.color);n++
    }
    mesh.count=n;mesh.visible=n>0
    if(n){
     mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
     mesh.computeBoundingSphere()
    }
   }
  }
 }
 return {tree,reed,field,finish}
}

function marshLife(scene){
 const shape=new T.SphereGeometry(1,9,6)
 const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial({roughness:.76,metalness:.042}),480)
 mesh.frustumCulled=false;mesh.name='Vesper wildlife';mesh.castShadow=true;mesh.receiveShadow=true
 mesh.count=0;scene.add(mesh)
 const pose=new T.Object3D(),color=new T.Color()
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const nests=[[-274,992],[-228,921],[-405,829],[-521,806],[-273,1040],[-271,864],[-152,674],[-36,798],[21,1007],[-583,1059]]
 let n=0
 function ell(x,y,z,w,h,d,a,b,c,hex){
  pose.position.set(x,y,z);pose.rotation.set(a,b,c,'YXZ');pose.scale.set(w,h,d)
  pose.updateMatrix();mesh.setMatrixAt(n,pose.matrix);mesh.setColorAt(n++,color.set(hex))
 }
 return function update(x,z,t,dense){
  mesh.visible=dense>0
  if(!mesh.visible)return
  n=0
  for(const [cx,cz] of nests)if(hypot(cx-x,cz-z)<124){
   const theta=cz*.79+t*.123,ax=cx+4*sin(theta),az=cz+4*cos(theta),s=sin(theta),c=cos(theta)
   function part(u,y,v,w,h,d,tint,tilt=0){
    ell(ax+u*c+v*s,y,az-u*s+v*c,w,h,d,0,theta+tilt,0,tint)
   }
   part(0,.23,0,.9,.254,.38,0x494c31)
   part(.92,.196,0,.47,.181,.296,0x40472e)
   part(1.35,.155,0,.37,.116,.212,0x4a4f32)
   for(const k of [-1,1]){
    part(1.021,.348,k*.16,.076,.061,.069,0x23271b)
    part(1.05,.351,k*.202,.021,.026,.018,0xb8ab57)
    for(const d of [-1,1]){
     part(.526*d,.17,k*.32,.22,.086,.115,0x464c32,k*.9*d)
     part(.64*d+.11*cos(t+cz+d*k),.074,k*.51,.193,.061,.081,0x303624,k*.2)
    }
   }
   for(let j=0;j<8;j++){
    part(-.748-j*.18,.18-j*.014,.16*sin(t+j*.36)*j*.19,.214,.21-j*.021,.223-j*.027,0x474830)
    part(.51-j*.182,.47-.12*(j*.25-.74)**2,0,.105,.049,.157,0x272c19)
   }
  }
  for(let k=0;k<17;k++){
   const cx=-285+243*sin(k*5.9+t*.18),cz=846+137*cos(k*5.9+t*.18),a=sin(t*5+k*.47)*.61
   const y=9+k*1.31+sin(t*.7+k*2.18)*1.7
   if(hypot(cx-x,cz-z)>250)continue
   ell(cx,y,cz,.37,.122,.13,0,0,0,0xe9e7d8)
   ell(cx+.34,y+.065,cz,.11,.093,.095,0,0,0,0xe5daca)
   for(const s of [-1,1]){
    ell(cx,y+.27*sin(a),cz+s*.29,.179,.053,.35,-s*a,0,0,0xdfdeca)
    ell(cx-.067,y+.65*sin(a),cz+s*.74*cos(a),.138,.037,.34,-s*a*.8,.31*s,0,0,0x3b4142)
   }
  }
  mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=true
  if(n)mesh.instanceColor.needsUpdate=true
 }
}
