import {preview} from './mip-list.js'
import {surfaceGLSL} from './surface.js'
import * as T from './three.module.min.js'
import {MeshoptDecoder} from './mesh.js'

// Classic external scripts carry the binary containers safely even on file://.
// Only this module keeps the bytes. No global asset registry or network API.
export {file,bytes,texture,geometry}
const sets=[
 ['day','day'],['sunset','sunset'],['night','night'],['storm','storm'],
 ['pbr','pbr_diff'],['pbrN','pbr_nr'],
 ['road','asphalt_02_diff_2k'],['roadN','asphalt_02_nr'],['scars','aerial_asphalt_01_diff_2k'],
 ['slab','concrete_pavement_02_diff_2k'],['slabN','concrete_pavement_02_nr'],
 ['stucco','white_stucco_diff_1k'],['stuccoN','white_stucco_nr'],
 ['bark','palm_bark_diff_1k'],['barkN','palm_bark_nr'],
 ['hydrant','fire_hydrant_diff_1k'],['hydrantN','fire_hydrant_nr'],['hydrantGeo','fire_hydrant',true],
 ['lid','water_manhole_cover_diff_1k'],['lidN','water_manhole_cover_nr'],['lidGeo','water_manhole_cover',true]
]
function bytes(text){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text)
 const s=atob(text),b=new Uint8Array(s.length)
 for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i)
 return b
}
// Launch without the largest level of each texture. Every preview is a
// complete, GPU-native KTX2. A single queue services the next detail level.
let staged=false,started=false,renderTarget=null
const upgrades=new Map()
export function startMips(renderer){staged=true;renderTarget=renderer}
export function detail(name,...maps){
 if(staged&&preview.has(name))upgrades.set(name,maps)
}
export function refine(){
 if(!staged||started)return
 started=true
 const next=()=>new Promise(ok=>requestAnimationFrame(ok))
 async function run(){
  const priority=name=>/asphalt_02|pavement|pbr_|palm_bark/.test(name)?0:/portrait|coconut|stucco/.test(name)?1:/avatar/.test(name)?2:3
  const targets=Array.from(upgrades.keys()).sort((a,b)=>priority(a)-priority(b))
  staged=false
  for(const name of targets){
   await next()
   const maps=upgrades.get(name)
   try{
    const pack=await file(name)
    for(let i=0;i<maps.length;i++){
     const t=maps[i]
     const hd=texture(maps.length===1?pack:pack[i?'surface':'map'],renderTarget.bc,false)
     await next()
     // Keep each material's original texture reference. Reallocate immutable
     // WebGL storage for the new dimensions between frames.
     t.dispose()
     t.image=hd.image;t.mipmaps=hd.mipmaps;t.needsUpdate=true
     renderTarget.upload(t)
    }
   }catch{/* Retain the native preview when optional detail is unavailable. */}
   upgrades.delete(name)
  }
 }
 setTimeout(run,1500)
}
function file(name){
 return new Promise((ok,fail)=>{
  const script=document.createElement('script')
  script.src='packs/'+(staged&&preview.has(name)?'launch/':'')+name+'.js'
  script.addEventListener('pack',e=>ok(e.detail),{once:true})
  script.onerror=()=>fail(new Error('Missing local pack '+name))
  script.onload=()=>script.remove()
  document.head.appendChild(script)
 })
}
// Fallback for devices which don't expose native BC block uploads.
function expand(b,w,h,bc3){
 const dst=new Uint8Array(w*h*4),palette=new Uint8Array(16),alpha=new Uint8Array(8)
 let off=0
 for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
  let a0=0,a1=0
  if(bc3){
   alpha[0]=b[off];alpha[1]=b[off+1]
   for(let j=2;j<8;j++)alpha[j]=alpha[0]>alpha[1]?((8-j)*alpha[0]+(j-1)*alpha[1])/7:j<6?((6-j)*alpha[0]+(j-1)*alpha[1])/5:j===7?255:0
   a0=b[off+2]|b[off+3]<<8|b[off+4]<<16;a1=b[off+5]|b[off+6]<<8|b[off+7]<<16
   off+=8
  }
  const p=b[off]|b[off+1]<<8,q=b[off+2]|b[off+3]<<8
  for(let j=0;j<2;j++){
   const u=j?q:p
   palette[j*4]=(u>>11)*255/31;palette[j*4+1]=((u>>5)&63)*255/63;palette[j*4+2]=(u&31)*255/31
  }
  for(let j=0;j<3;j++){
   const u=palette[j],v=palette[j+4]
   palette[j+8]=p>q||bc3?(2*u+v)/3:(u+v)/2
   palette[j+12]=p>q||bc3?(u+2*v)/3:0
  }
  for(let k=0;k<16;k++){
   if(x+(k&3)>=w||y+(k>>2)>=h)continue
   const j=((b[off+4+(k>>2)]>>(2*(k&3)))&3)*4,i=((y+(k>>2))*w+x+(k&3))*4
   dst[i]=palette[j];dst[i+1]=palette[j+1];dst[i+2]=palette[j+2];dst[i+3]=bc3?alpha[((k<8?a0:a1)>>(3*(k&7)))&7]:255
  }
  off+=8
 }
 return dst
}
function texture(data,gpu,isSky){
 const b=bytes(data),v=new DataView(b.buffer,b.byteOffset,b.length),u=i=>v.getUint32(i,true)
 const fmt=u(12),w=u(20),h=u(24),levels=u(40),isRGB=fmt===132||fmt===138,bc3=fmt===137||fmt===138
 if(b[0]!==171||w>2048||h>2048||![131,132,137,138].includes(fmt))throw Error('Invalid KTX2 header')
 const mips=[]
 for(let level=0;level<levels;level++){
  const i=80+level*24,start=u(i)
  mips.push({width:Math.max(1,w>>level),height:Math.max(1,h>>level),data:b.subarray(start,start+u(i+8))})
 }
 let t
 if(gpu){
  t=new T.CompressedTexture(mips,w,h,bc3?T.RGBA_S3TC_DXT5_Format:T.RGB_S3TC_DXT1_Format)
 }else{
  t=new T.DataTexture(expand(mips[0].data,w,h,bc3),w,h,T.RGBAFormat)
  t.generateMipmaps=true
 }
 if(isRGB)t.colorSpace=T.SRGBColorSpace
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.wrapS=T.RepeatWrapping;t.wrapT=isSky?T.ClampToEdgeWrapping:T.RepeatWrapping
 t.anisotropy=isSky?1:4;t.flipY=false;t.needsUpdate=true
 return t
}
function geometry({v,i,nv,ni}){
 const attrib=new Uint8Array(nv*32),idx=new Uint8Array(ni*4)
 MeshoptDecoder.decodeVertexBuffer(attrib,nv,32,bytes(v))
 MeshoptDecoder.decodeIndexBuffer(idx,ni,4,bytes(i))
 const g=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(new Float32Array(attrib.buffer),8)
 for(const [k,n,s] of [['position',3,0],['normal',3,3],['uv',2,6]])g.setAttribute(k,new T.InterleavedBufferAttribute(buffer,n,s))
 g.setIndex(new T.BufferAttribute(new Uint32Array(idx.buffer),1))
 g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
export async function loadScans(renderer,progress){
 const gpu=renderer.bc,assets={}
 for(let i=0;i<sets.length;i+=2){
  await Promise.all(sets.slice(i,i+2).map(async ([key,path,mesh])=>{
   const payload=await file(path+(mesh?'.meshopt':'.ktx2'))
   assets[key]=mesh?geometry(payload):texture(payload,gpu,i<4)
   if(!mesh){detail(path+'.ktx2',assets[key]);renderer.upload(assets[key])}
  }))
  progress(Math.min(i+2,sets.length),sets.length)
  await new Promise(r=>requestAnimationFrame(r))
 }
 const names=['road','roadN','pbr','pbrN']
 const uniforms=Object.fromEntries(names.map(k=>['scan_'+k,{value:assets[k]}]))
 return {assets,uniforms,header:'uniform sampler2D '+Object.keys(uniforms).join(',')+';\n'+surfaceGLSL,paint,normals}
}

const paint=`
 vec3 scanN=vec3(0.);
 float scanR=0.;
 bool finishScan=false;
 bool laneMark=id==19.;
 if(id==1.||laneMark){
  // World scale at the tire-contact layer and across a 30 m section of carriageway.
  vec2 asphalt=mat2(.93,.367,-.367,.93)*cityPos.xz*.233;
  vec2 macro=cityPos.xz/28.;
  vec3 mineral=texture2D(scan_road,asphalt).rgb;
  vec3 tread=ecivSample(12.,macro,1.).color;
  vec4 bump=texture2D(scan_roadN,asphalt);
  vec2 cell=mod(cityPos.xz+vec2(1.,4.),vec2(14.65,18.5));
  vec2 asphaltPatch=abs(cell-vec2(4.35,8.02))-vec2(1.05,1.61);
  float cut=max(asphaltPatch.x,asphaltPatch.y)+(speck.r-.5)*.114;
  float seam=1.-smoothstep(.005,.046,abs(cut));
  float seal=(1.-smoothstep(.0,.044,cut))*.20+.75*seam;
  float oil=pow(smoothstep(.6,.88,wear.r*.69+speck.r*.31),1.42);
  vec3 tar=mix(mineral*.66,tread*.45,.34);
  float mac=clamp(dot(tread,vec3(.33,.5,.17))*6.8,.18,1.62);
  tar*=mix(.45,1.14,mac)*vec3(.94,1.,1.075);
  tar*=1.-seal*.8-oil*.31;
  tar*=1.-glossy*.63;
  scanN=vec3(bump.x-.5,0.,.5-bump.y)*(.62-.54*wet);
  scanR=clamp(.55+bump.a*.37-oil*.35-seal*.26-.75*glossy,.09,.96);finishScan=true;
  if(laneMark){
   float erosion=speck.a*.28+speck.r*.34+wear.r*.25+min(.23,mineral.r*.88);
   float stripe=smoothstep(.335,.457,erosion)*(.51+mineral.g*1.11);
   diffuseColor.rgb=mix(tar,diffuseColor.rgb*(1.-.46*wet),clamp(stripe,0.,.9));
   paint.rgb=vec3(1.);
   scanR=clamp(.58-.38*wet,.15,.85);
  }else paint.rgb=tar;
 }else if(id==2.){
  vec2 uvp=(cityPos.xz+cityPos.y)*.248;
  bool cobble=cityPos.z>327.&&cityPos.x>-210.&&abs(cityOut.y)>.6;
  EcivSurface paving=ecivPBR(cobble?1.:13.,uvp,eye.xzy,cobble?.024:0.);
  vec4 nrm=vec4(paving.slope*.5+.5,.5,paving.roughness);
  vec3 tint=paving.color;
  vec2 mark=fract(cityPos.xz*1.33);
  float gum=1.-smoothstep(.012,.033,length(mark-vec2(.52,.37)));
  paint.rgb=tint*vec3(1.16,1.17,1.18)*(1.-.51*glossy)*(1.-gum*smoothstep(.43,.75,speck.r));
  scanN=vec3(nrm.x-.5,0.,.5-nrm.y)*.88;
  scanR=clamp(nrm.a*.58+.34-.65*glossy,.19,.94);finishScan=true;
 }else if(id==3.||id==4.||id==5.){
  bool deck=id==5.;
  vec2 st=cityPos.xz*(deck?vec2(.49,.35):vec2(.317));
  EcivSurface top=ecivPBR(deck?3.:id==4.?6.:5.,deck?st.yx:st,eye.xzy,deck?0.:-1.);
  if(deck){
   vec3 wood=top.color*vec3(3.58,2.71,2.04);
   paint.rgb=mix(paint.rgb,wood,.66)*(.86+.27*wear.r);
   glossy=.67*wet;
  }else if(id==4.){
   paint.rgb=mix(top.color*vec3(1.45,2.04,1.36),ecivSample(15.,st,2.).color,smoothstep(.62,.86,wear.r))*(1.-wet*.35);
  }else{
   paint.rgb*=clamp(top.color*4.3,.61,1.33)*(.91+.23*wear.r);
   float reach=smoothstep(-479.,-475.,cityPos.x+sin(cityPos.z*.34+now*.71)*.62+sin(now)*.44);
   paint.rgb*=.55+.45*reach;glossy=max(glossy,(1.-reach)*.78);
   float swash=cityPos.x+479.12+sin(now*1.35+cityPos.z*.26)*.63+wear.r*.72;
   float lace=1.-smoothstep(.026,.46,abs(swash+speck.r*.36));
   paint.rgb=mix(paint.rgb,vec3(.091,.31,.306),.73*(1.-smoothstep(-1.,0.,swash)));
   paint.rgb+=vec3(.62,.81,.75)*lace*(.24+.76*speck.r);
  }
  scanN=vec3(top.slope.x,0.,top.slope.y)*(deck?.31:.42);
  scanR=clamp(.18+.78*top.roughness-glossy*.74,.105,.94);finishScan=true;
 }else if(id==12.||id==15.){
  vec2 st=vec2(cityPos.x+cityPos.z,cityPos.y+cityPos.z*.28)*.28;
  EcivSurface steel=ecivPBR(4.,st,eye,0.);
  paint.rgb*=mix(vec3(1.),steel.color*1.93,smoothstep(.34,.74,wear.r)*.67);
  scanN=vec3(steel.slope,.0)*.16;scanR=steel.roughness*.8+.1-wet*.095;finishScan=true;
 }else if((id==0.||((id==9.||id==10.)&&!glassSurface))&&cityPos.y>.19&&abs(cityOut.y)<.42){
  vec3 side=vec3(cityOut.z,0.,-cityOut.x);
  vec2 uvm=vec2(dot(side,cityPos),-cityPos.y)*.356;
  bool brick=cityPos.z>288.&&facadeSize.x>4.&&facadeSize.y>1.5&&cityPos.x>-275.;
  EcivSurface plaster=ecivPBR(brick?0.:11.,uvm,vec3(dot(side,eye),-eye.y,abs(dot(cityOut,eye))),brick?.021:0.);
  if(brick)paint.rgb=mix(paint.rgb,plaster.color*1.58,.79);
  float drip=smoothstep(.57,.8,texture2D(grainTex,uvm*vec2(2.1,.073)).x);
  paint.rgb*=1.-.17*drip*(.39+.61*wear.r);
  vec4 nrm=vec4(plaster.slope*.5+.5,.5,plaster.roughness);
  paint.rgb*=clamp(plaster.color*1.56,vec3(.58),vec3(1.37));
  scanN=(side*(nrm.x-.5)+vec3(0.,nrm.y-.5,0.))*.48;
  scanR=nrm.a*.59+.33;finishScan=true;
 }
`
const normals=`
 if(finishScan){
  if(glossy>.18&&wet>.38){vec2 wave=fract(cityPos.xz*1.3)-.5;float age=fract(now*1.7+ecivNoise(floor(cityPos.xz*1.3)));scanN.xz+=wave*sin(length(wave)*102.-age*47.)*.125*(1.-age)*glossy;}
  normal=normalize(normal+mat3(viewMatrix)*scanN);
  roughnessFactor=scanR;
 }
`
export function props(scene,a){
 const fixtures=[]
 for(const id of ['hydrant','lid']){
  const h=id==='hydrant'
  const mat=new T.MeshStandardMaterial({map:a[id],normalMap:a[id+'N'],roughness:.59,metalness:h?.39:.74})
  mat.onBeforeCompile=s=>{
   s.uniforms.scanFinish={value:a[id+'N']}
   s.fragmentShader='uniform sampler2D scanFinish;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=.18+texture2D(scanFinish,vMapUv).a*.72;')
  }
  const geo=a[id+'Geo']
  const mesh=new T.InstancedMesh(geo,mat,24),obj=new T.Object3D()
  mesh.castShadow=h;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh);fixtures.push({h,mesh,obj})
 }
 return (x,z)=>{
  for(const {h,mesh,obj} of fixtures){
   let i=0
   for(let row=-400;row<=400;row+=100)for(let col=-400;col<=400;col+=100){
    for(const offset of h?[14.5,69.34]:[18.6,59.27]){
     const east=offset<30,xx=col+(h?9.84:east?2.8:-2.35),zz=row+offset
     if(zz>400||Math.hypot(xx-x,zz-z)>(h?48:84)||i>=24)continue
     obj.scale.setScalar(h?1.17:1.09)
     obj.position.set(xx,h?.067:-.029,zz)
     obj.rotation.y=h?-.92:row*.042
     obj.updateMatrix();mesh.setMatrixAt(i++,obj.matrix)
    }
   }
   mesh.count=i;mesh.visible=i!==0;mesh.instanceMatrix.needsUpdate=true
  }
 }
}
