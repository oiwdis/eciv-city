import * as T from './three.module.min.js'
import {shadeDrop} from './fabric.js'
import {RectAreaLightUniformsLib} from './post/RectAreaLightUniformsLib.js'
const {min,max,abs,hypot,floor}=Math
// Diffuse transfer probes in the horizontal plane. A probe stores integrated
// ground radiance and sky openness. Blend four probes at the moving player.
function grid(n,w,d,bake){
 const field=[]
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)field.push(bake((i/n-.5)*w,(j/n-.5)*d))
 const a=new T.Vector3(),b=new T.Vector3()
 return (x,z)=>{
  const u=max(0,min(n-.0001,n*(x/w+.5))),v=max(0,min(n-.0001,n*(z/d+.5)))
  const i=floor(u)+(n+1)*floor(v),j=i+n+1,f=u%1
  return a.copy(field[i]).lerp(field[i+1],f).lerp(b.copy(field[j]).lerp(field[j+1],f),v%1)
 }
}
function outdoors(buildings){
 return grid(52,1040,1040,(x,z)=>{
  let sky=1
  const tone=new T.Vector3()
  for(const b of buildings){
   const q=b.local({x,z})
   const r=hypot(max(abs(q.x)-b.w/2,0),max(abs(q.z)-b.d/2,0))
   if(r>55)continue
   const wall=min(1,b.h/(r+6))*(1-r/55)
   sky*=1-.26*wall
   if(b.kind==='office')tone.addScaledVector(glass,wall)
   else tone.addScaledVector(masonry,wall)
  }
  const c=x< -410?sand:z>325?dock:x< -165?green:pavement
  return tone.addScaledVector(c,.32+.68*sky)
 })
}
const glass=new T.Vector3(.026,.042,.073),masonry=new T.Vector3(.09,.066,.042)
const pavement=new T.Vector3(.46,.48,.54),sand=new T.Vector3(.87,.73,.52),dock=new T.Vector3(.56,.46,.44),green=new T.Vector3(.51,.56,.42)
export function roomProbes(cfg){
 const wall=new T.Color(cfg.wall),tint=new T.Color(cfg.tint)
 const c=new T.Vector3(wall.r,wall.g,wall.b)
 return grid(8,cfg.w,cfg.d,(x,z)=>{
  const d=min(cfg.w*.5-abs(x),cfg.d*.5-abs(z))
  let pool=.19
  for(const light of cfg.lights){
   const r2=(light.x-x)**2+(light.z-z)**2
   pool+=light.power/(1+.24*r2*r2)
  }
  pool=min(1.39,pool)
  const q=new T.Vector3(tint.r,tint.g,tint.b).multiplyScalar(.44*pool)
  return q.addScaledVector(c,.64*Math.exp(-.3*d)).addScalar(.16*Math.exp(-.64*d))
 })
}
export function indirect(probe){
 RectAreaLightUniformsLib.init()
 let city
 const c=probe.sh.coefficients
 return g=>{
  city??=outdoors(g.city.fabric.buildings)
  const r=g.inside?.room
  let radiance
  if(r?.grid){
   const p=g.inside.a.local(g.camera.position)
   radiance=r.grid(p.x,p.z)
  }else radiance=city(g.camera.position.x,g.camera.position.z)
  c[0].copy(radiance);c[1].copy(radiance).multiplyScalar(-.29)
 }
}
export function fixtures(root,cfg,g){
 const strong=cfg.h>4
 const array=[]
 for(const k of [-1,1]){
  const candidates=cfg.lights.filter(l=>l.x*k>=0)
  const score=l=>(l.x-k*cfg.w*.196)**2+(l.z-cfg.d*.11)**2-(l.local?28:0)
  const chosen=candidates.sort((a,b)=>score(a)-score(b))[0]||cfg.lights[0]
  const warm=chosen.local||k<0
  const panel=new T.RectAreaLight(warm?cfg.tint:0xe7f3ff,0,chosen.local?.61:1.58,chosen.local?.48:.39)
  panel.position.set(chosen.x,chosen.y-.044,chosen.z)
  panel.userData.power=(chosen.local?16:strong?46:33)*chosen.power
  panel.rotation.x=-Math.PI/2;root.add(panel);array.push(panel)
 }
 const data=new Float32Array(180*3)
 for(let i=0;i<data.length;i+=3){
  data[i]=Math.sin(i*897.13)*cfg.w*.48;data[i+1]=.14+(i*.132%1)*(cfg.h-.34);data[i+2]=Math.cos(i*18.27)*cfg.d*.48
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.BufferAttribute(data,3))
 const motes=new T.Points(geom,new T.PointsMaterial({size:.014,color:0xffefcf,opacity:.24,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 root.add(motes)
 return {
  update(amount){
   for(const light of array){
    // Room panels in Three affect all meshes, even outdoors. Keep
    // the baked irradiance and visible bulbs during street preloads.
    light.visible=g.grade>=2&&g.inside?.room?.root===root
    light.intensity=light.userData.power*amount
   }
   motes.visible=g.grade>=2&&g.night<.5
   if(motes.visible){motes.position.set(Math.sin(g.t*.25)*.18,Math.cos(g.t*.51)*.08,Math.cos(g.t*.24)*.21)}
  },
  dispose(){geom.dispose();motes.material.dispose()}
 }
}

// Fixed room-space irradiance and softened furniture contact shadows. Rebuild
// only when a floor loads. Each lamp contributes only over its finite footprint.
// The four extra rows hold sill and lintel heights for the corresponding walls.
export function floorLighting(cfg){
 const N=128,{w,d,h,lights,boxes,room}=cfg
 const data=new Uint8Array(N*(N+4)*4)
 const texture=new T.DataTexture(data,N,N+4,T.RGBAFormat)
 texture.magFilter=texture.minFilter=T.LinearFilter
 texture.needsUpdate=true
 const clamp=v=>min(1,max(0,v))
 const start=(v,span)=>max(0,floor(N*(.5+v/span)))
 const end=(v,span)=>min(N,Math.ceil(N*(.5+v/span)))
 for(const a of room.panels){
  const dx=room.c*a.nx-room.s*a.nz,dz=room.s*a.nx+room.c*a.nz
  const p=room.local(a),u=p.x*dz-p.z*dx,span=dx?d:w
  if(abs(dx*p.x+dz*p.z-(dx?w:d)*.5)>.37||a.h<.38)continue
  const row=dx===1?0:dx===-1?1:dz===1?2:3
  for(let j=0;j<a.ny;j++){
   const y=a.y-a.h*.5+(j+a.cy)*a.sy-room.y
   if(y<.28||y>=h)continue
   const bottom=clamp((y-a.ay*a.sy*.5)/h),top=clamp((y+a.ay*a.sy*.5)/h)
   for(let k=0;k<a.n;k++){
    const center=u-a.w*.5+(k+a.cx)*a.sx,radius=.5*a.sx*a.ax
    const entrance=room.y<.2&&!dx&&(dz===1||room.doors.length>1)
    const shade=entrance&&abs(center)<radius+1.27?0:shadeDrop(room,a,k)
    for(let i=start(center-radius,span);i<end(center+radius,span);i++){
     const off=((N+row)*N+i)*4
     const x=((i+.5)/N-.5)*span
     const gap=clamp((radius-abs(x-center))/.106)
     if(data[off+2]>=255*gap)continue
     data[off]=Math.round(255*bottom);data[off+1]=Math.round(255*(top-shade/h))
     data[off+2]=Math.round(gap*255)
    }
   }
  }
 }
 if(!cfg.atlas)return texture
 for(let i=0;i<N*N;i++)data[i*4+2]=255
 function splat(x,z,r,s,draw){
  const y0=start(z-s,d),y1=end(z+s,d),x0=start(x-r,w),x1=end(x+r,w)
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
   draw((i+j*N)*4,((i+.5)/N-.5)*w-x,((j+.5)/N-.5)*d-z)
  }
 }
 for(const src of lights){
  const {x,z,y,local,power}=src
  const radius=local?min(3.6,1.4*y):cfg.spacing*.89
  const fall=3.55/(radius*radius)
  splat(x,z,radius,radius,(k,u,v)=>{
   const reach=max(0,Math.exp(-(u*u+v*v)*fall)-.028)*power
   const j=k+(local?1:0)
   data[j]=min(255,data[j]+Math.round(255*reach))
  })
 }
 for(const b of boxes){
  const X=.5*b.w,Z=.5*b.d
  let near,dist=Infinity
  for(const src of lights){
   const ds=(src.x-b.x)**2+(src.z-b.z)**2
   if(ds<dist&&src.y>1.2){dist=ds;near=src}
  }
  if(!near)continue
  const spread=min(1.34,.36*b.h)
  const len=max(1,Math.sqrt(dist))
  const dx=(b.x-near.x)*spread/len,dz=(b.z-near.z)*spread/len
  splat(b.x,b.z,X+abs(dx)+.79,Z+abs(dz)+.79,(k,u,v)=>{
   const edge=max(abs(u)-X,abs(v)-Z)
   const penumbra=max(abs(u-dx)-X,abs(v-dz)-Z)
   const contact=.37*clamp(1-edge*2.41)
   const cast=.24*clamp(1-penumbra*1.46)
   data[k+2]=max(76,Math.round(data[k+2]*(1-contact)*(1-cast)))
   data[k+3]=max(data[k+3],Math.round(255*clamp(1.0-edge*.89)*clamp(b.h/h)))
  })
 }
 return texture
}
