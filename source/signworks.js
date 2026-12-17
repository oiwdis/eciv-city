import * as T from './three.module.min.js'
const {sin,cos,PI,max,hypot}=Math
const css=n=>'#'+n.toString(16).padStart(6,'0')

// Single face atlas; only the UVs vary. Dynamic day-night illumination
// lights the silk-screened artwork, leaving posts, casing and bolts unlit.
export function signworks(scene){
 const board=document.createElement('canvas')
 board.width=2048;board.height=2048
 const ctx=board.getContext('2d'),art=new Map()
 const positions=[],normals=[],uv=[],index=[]
 function sign(x,y,z,yaw,w,h,text,line='',base=0x163749,accent=0xffc780,icon=0){
  const key=[text,line,base,accent,icon].join('_')
  let at=art.get(key)
  if(at===undefined){
   at=art.size
   if(at>63)throw Error('Sign atlas capacity')
   art.set(key,at)
   ctx.save();ctx.translate(at%4*512,Math.floor(at/4)*128)
   ctx.fillStyle=css(base);ctx.fillRect(0,0,512,128)
   ctx.strokeStyle=css(accent);ctx.lineWidth=1.4
   ctx.strokeRect(7,7,498,114)
   ctx.save();ctx.translate(59,64)
   ctx.fillStyle=css(accent)
   if(icon===0){
    for(let i=0;i<8;i++){
     ctx.rotate(PI*.25);ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(-9,22);ctx.lineTo(4,40);ctx.lineTo(8,18);ctx.fill()
    }
   }else if(icon===1){
    for(let i=-1;i<=1;i++){
     ctx.beginPath();ctx.moveTo(-33,i*19);ctx.quadraticCurveTo(-16,i*19-15,0,i*19)
     ctx.quadraticCurveTo(16,i*19+15,33,i*19);ctx.lineWidth=9;ctx.stroke()
    }
   }else if(icon===2){
    for(let i=0;i<3;i++){
     ctx.beginPath();ctx.moveTo(-39,-29+i*23);ctx.lineTo(42,-29+i*23)
     ctx.lineTo(12-i*19,-13+i*23);ctx.lineTo(-29,-13+i*23);ctx.fill()
    }
   }else if(icon===3){
    for(let i=0;i<2;i++){ctx.fillRect(-10,-32,20,64);ctx.rotate(PI/2)}
   }else{
    ctx.beginPath();ctx.moveTo(-34,-28);ctx.lineTo(0,-36);ctx.lineTo(34,-28)
    ctx.quadraticCurveTo(34,25,0,39);ctx.quadraticCurveTo(-34,21,-34,-28);ctx.fill()
    ctx.fillStyle=css(base)
    for(let i=-1;i<=1;i++)ctx.fillRect(i*13-4,-17,8,24-7*i)
   }
   ctx.restore()
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font=(icon===1?'700 54px serif':icon===2?'italic 900 58px sans-serif':'800 55px sans-serif')
   ctx.fillStyle='#fffbe9';ctx.fillText(text.toUpperCase(),295,line?47:67,385)
   if(line){
    ctx.fillStyle=css(accent);ctx.font='600 22px sans-serif'
    ctx.fillText(line.toUpperCase().split('').join(' '),295,94,371)
   }
   ctx.restore()
  }
  const off=positions.length/3,c=cos(yaw),s=sin(yaw)
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   positions.push(x+(i-.5)*w*c,y+(j-.5)*h,z-(i-.5)*w*s)
   normals.push(s,0,c)
   uv.push((at%4*512+2+508*i)/2048,1-(Math.floor(at/4)*128+2+124*(1-j))/2048)
  }
  for(const i of [0,1,3,0,3,2])index.push(i+off)
 }
 function finish(){
  const tex=new T.CanvasTexture(board)
  tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
  const material=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,roughness:.51,metalness:.18,emissive:0xfff3e4})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=true;mesh.name='Trade signs';scene.add(mesh)
  return night=>material.emissiveIntensity=.12+night*2.25
 }
 return {sign,finish}
}

// Silos, tanks, marquees, lights and other curved fixtures reuse four
// instanced primitive profiles. Keep far small hardware off the GPU.
export function metalwork(scene){
 const profiles=[
  new T.CylinderGeometry(1,1,1,24),new T.CylinderGeometry(.05,1,1,22),
  new T.SphereGeometry(1,18,11),new T.CylinderGeometry(.91,1,1,16)]
 const material=new T.MeshStandardMaterial({metalness:.37,roughness:.57})
 const pools=profiles.map(geometry=>({geometry,items:[]}))
 const m=new T.Object3D()
 function round(x,y,z,r,h,color,profile=0,rot=[0,0,0],depth=r){
  m.position.set(x,y,z);m.scale.set(r,h,depth);m.rotation.set(...rot);m.updateMatrix()
  pools[profile].items.push({x,z,matrix:m.matrix.clone(),color:new T.Color(color),reach:max(r,h,depth)>2?540:165})
 }
 function finish(){
  for(const p of pools){
   const mesh=p.mesh=new T.InstancedMesh(p.geometry,material,p.items.length)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.castShadow=true;mesh.receiveShadow=true;mesh.count=0
   scene.add(mesh)
  }
  let px=1e5,pz=1e5
  return (x,z)=>{
   if(hypot(x-px,z-pz)<8)return
   px=x;pz=z
   for(const {mesh,items} of pools){
    let n=0
    for(const a of items)if(hypot(a.x-x,a.z-z)<a.reach){
     mesh.setMatrixAt(n,a.matrix);mesh.setColorAt(n++,a.color)
    }
    mesh.count=n;mesh.visible=n>0
    if(n){
     mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
     mesh.computeBoundingSphere()
    }
   }
  }
 }
 return {round,finish}
}
