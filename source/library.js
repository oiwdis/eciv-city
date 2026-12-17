import * as T from './three.module.min.js'
import {file,geometry,texture,detail} from './scans.js'

// All model origins sit on the ground. Dims are pre-compression extents in m,
// except tree stock which is individually rescaled to the city canopy.
const dims={
 coconut:[1.1828,1.8438,1.1273],
 fan:[0.8399,1.8955,0.8628],
 date:[1.2588,1.9045,1.1413],
 hedge:[0.6006,0.4243,0.5256],
 sprig:[0.8962,0.4997,1.1419],
 fern:[0.8743,0.349,0.7652],
 flower:[0.2174,0.2671,0.2508],
 grass:[0.1278,0.1207,0.1181],
 pot:[0.5874,1.3365,0.6336],
 aloe:[0.1679,0.2675,0.1848],
 bench:[1.1649,0.8893,0.4965],
 can:[0.778,0.9062,0.5563],
 lamp:[0.7043,3.8706,0.3865],
 crate:[0.5291,0.464,1.1663],
 barrel:[0.6339,0.9305,0.6386],
 sack:[0.5281,0.575,0.4629],
 chair:[0.6419,0.8798,0.6276],
 stool:[0.4832,0.7505,0.486],
 couch:[1.5715,0.7965,0.658],
 table:[0.6,0.39,1.2018],
 worklamp:[0.2017,0.8926,0.6139],
 shelf:[1.374,2.0634,0.5813],
 armchair:[0.8203,1.0229,0.9866],
 volumes:[0.1193,0.2374,0.1631],
 pendant:[0.5496,1.3554,0.5496],
}
const palm=['coconut','fan','date']
const foliage=['hedge','sprig','fern','flower','grass']
const metal=['lamp','can','barrel','pendant','worklamp']
const port=['barrel','crate']
const home=['couch','table','volumes','shelf','armchair','pot','stool','aloe','worklamp','pendant']
const {sin,cos,PI,floor,max,abs}=Math
const noise=(x,z,k=0)=>{let s=sin(x*45.413+z*98.54+k*17.131)*17932.19;return s-floor(s)}
const phase=(x,z,k=0)=>noise(x,z,k)*PI*2
const green=new T.Color()
const tile=new T.Object3D()
function transform(id,x,y,z,yaw,w,h,d){
 const size=dims[id]
 tile.position.set(x,y,z);tile.rotation.set(0,yaw,0)
 tile.scale.set(w/size[0],h/size[1],d/size[2])
 tile.updateMatrix()
 return tile.matrix.clone()
}
function material(id,map,normalMap,uniforms){
 const tree=palm.includes(id),cut=foliage.includes(id),grass=id==='grass'
 const plant=tree||cut,interior=home.includes(id),lamp=id==='lamp',frame=id==='can'||id==='barrel'
 const m=new T.MeshStandardMaterial({
  map,normalMap,normalScale:new T.Vector2(plant?.57:.83,plant?-.57:-.83),
  alphaTest:cut?(grass?.22:.35):0,roughness:.74,metalness:metal.includes(id)?frame?.27:.39:.015,
  side:plant||id==='can'||id==='pot'?T.DoubleSide:T.FrontSide
 })
 m.name='CC0 · '+id
 const vertex=`
  #include <begin_vertex>
  vec3 relative=position;
  relative.y/=assetHeight;
  float age=clamp(relative.y,0.,1.);
  vec3 base=instanceMatrix[3].xyz;
  float blendWind=smoothstep(assetWind.z,.99,age);
  float front=dot(base.xz,vec2(.073,.036))-assetClock*.67;
  float gust=sin(front)*(.64+.26*sin(front*.51+assetClock*.45)+.37*assetRain)+.21*cos(front*1.74+.43);
  float flutter=sin(assetClock*(2.55+assetRain)+dot(base.xz,vec2(.73,1.35))+relative.x*7.+age)*.23;
  transformed.xz+=vec2(1.,.57)*assetWind.x*blendWind*(gust+flutter)*(1.+1.58*assetRain);
  transformed.xz+=vec2(.51,.237)*assetWind.y*age*age;
  transformed.y-=abs(gust)*.14*blendWind*assetWind.x;
  transformed.y+=assetWind.x*blendWind*flutter;
 `
 const inject=s=>{
  Object.assign(s.uniforms,{assetClock:uniforms.now,assetRain:uniforms.wet,assetHeight:{value:dims[id][1]},
   assetWind:{value:new T.Vector3(tree?.014:grass?.016:dims[id][1]*.087,tree?.107:0,tree?.31:.05)}})
  s.vertexShader='uniform float assetClock,assetRain,assetHeight; uniform vec3 assetWind;\n'+s.vertexShader.replace('#include <begin_vertex>',vertex)
 }
 m.customProgramCacheKey=()=>['library',plant,tree,lamp,interior].join('-')
 m.onBeforeCompile=s=>{
  if(plant)inject(s)
  Object.assign(s.uniforms,{assetRain:uniforms.wet,assetSun:uniforms.sunDir,assetDark:uniforms.night})
  s.vertexShader='varying vec3 vSource;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvSource=position;')
  s.fragmentShader='varying vec3 vSource; uniform float assetRain,assetDark;uniform vec3 assetSun;\n'+s.fragmentShader
  if(tree){
   s.uniforms.barkPhoto=uniforms.bark
   s.fragmentShader='uniform sampler2D barkPhoto;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float trunk=1.-smoothstep(.759,1.046,vSource.y);
    vec2 ringUV=vec2(atan(vSource.x,vSource.z)*.15915494,-vSource.y*7.6);
    vec3 bark=texture2D(barkPhoto,ringUV).rgb*1.72;
    diffuseColor.rgb=mix(diffuseColor.rgb,bark*vec3(1.16,1.08,.99),trunk*.94);
   `)
  }
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec4 surfaceFit=texture2D(normalMap,vMapUv);
   diffuseColor.rgb*=mix(.81,1.,surfaceFit.b);
   ${cut?'diffuseColor.rgb*=1.45;':''}
   roughnessFactor=clamp(.12+surfaceFit.a*.82${interior?'':'-assetRain*.34'},.13,.99);
   ${interior?'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.118,.097,.069);':'diffuseColor.rgb*=1.-assetRain*.19;'}
   ${lamp?'totalEmissiveRadiance+=vec3(5.8,3.7,1.62)*assetDark*smoothstep(3.08,3.13,vSource.y)*(1.-smoothstep(3.55,3.60,vSource.y));':''}
  `)
  if(plant)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float leaf=smoothstep(.01,.055,diffuseColor.g-diffuseColor.b);
   float rim=max(0.,dot(-normal,normalize(mat3(viewMatrix)*assetSun)));
   outgoingLight+=diffuseColor.rgb*leaf*(.166+.55*rim)*vec3(.98,1.,.65)*(1.-assetDark);
   #include <opaque_fragment>
  `)
 }
 if(plant){
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:cut?map:null,alphaTest:m.alphaTest,side:T.DoubleSide})
  depth.onBeforeCompile=inject
  m.userData.windDepth=depth
 }
 return m
}

export async function createLibrary(renderer,progress=()=>{},assets={}){
 const uniforms={bark:{value:assets.bark},wet:{value:0},now:{value:0},night:{value:0},sunDir:{value:new T.Vector3(.31,.83,.18)}}
 const models=new Map(),loads=new Map()
 async function load(id){
  if(loads.has(id))return loads.get(id)
  const read=async suffix=>file('cc_'+id+suffix)
  const promise=Promise.all([read('.meshopt'),read('_diff.ktx2'),read('_nr.ktx2'),palm.includes(id)&&read('_low.meshopt')]).then(([g,c,n,l])=>{
   const color=texture(c,renderer.bc),nr=texture(n,renderer.bc)
   detail('cc_'+id+'_diff.ktx2',color);detail('cc_'+id+'_nr.ktx2',nr)
   renderer.upload(color);renderer.upload(nr)
   const model={id,geo:geometry(g),low:l?geometry(l):null,mat:material(id,color,nr,uniforms)}
   models.set(id,model)
   return model
  })
  loads.set(id,promise)
  return promise
 }
 async function stream(ids,tick=()=>{}){
  for(let i=0;i<ids.length;i+=3){
   await Promise.all(ids.slice(i,i+3).map(load))
   tick(Math.min(ids.length,i+3),ids.length)
   if(i+3<ids.length)await new Promise(ok=>requestAnimationFrame(ok))
  }
 }
 // Shared coastal stock is visible from the first frame. Harbor stock is
 // requested on approach. Indoor fittings are only instanced in active rooms.
 const initial=Object.keys(dims).filter(id=>!port.includes(id)&&!home.includes(id))
 await stream(initial,progress)
 function batch(root,id,items,low=false){
  const model=models.get(id)
  const m=new T.InstancedMesh(low?model.low:model.geo,model.mat,items.length)
  m.name='ECIV · '+id
  if(model.mat.userData.windDepth)m.customDepthMaterial=model.mat.userData.windDepth
  items.forEach(({matrix,link,color},i)=>{
   m.setMatrixAt(i,matrix)
   m.setColorAt(i,green.set(color??0xffffff))
   if(link)link.parts.push({mesh:m,slot:i,matrix})
  })
  m.castShadow=m.receiveShadow=true
  m.computeBoundingSphere();m.boundingSphere.radius+=1.2
  root.add(m)
  return m
 }
 function room(root,p){
  const groups=new Map(),owned=[]
  let closed=false
  function place(id,x,y,z,w,h,d,yaw=0,color){
   const pos=p.here(x,z),matrix=transform(id,pos.x,y,pos.z,p.angle()+yaw,w,h,d)
   if(!groups.has(id))groups.set(id,[])
   groups.get(id).push({matrix,color})
  }
  function finish(){
   for(const [id,items] of groups){
    const instantiate=()=>{if(!closed)owned.push(batch(root,id,items))}
    if(models.has(id))instantiate()
    else load(id).then(instantiate)
   }
   groups.clear()
  }
  function dispose(){
   closed=true
   for(const mesh of owned){root.remove(mesh);mesh.dispose()}
   owned.length=0
  }
  return {place,finish,dispose}
 }
 function streets(scene,fabric){
  const stock=new Map(),sparse=[],dynamic=[]
  const fixed=['can',...palm]
  const range={lamp:154,chair:56,barrel:111,crate:118,grass:23,flower:42,fern:53,hedge:77,sprig:69,bench:84,sack:40}
  function add(id,x,y,z,yaw,w,h,d,color,link){
   const matrix=transform(id,x,y,z,yaw,w,h,d)
   if(palm.includes(id)){
    // Windward growth is stronger along the exposed coastal belt.
    const tilt=(noise(z,x)-.47)*(x< -400?.268:.166)
    matrix.elements[4]+=h*tilt
    matrix.elements[6]+=h*.087*(noise(x,z,4)-.43)
   }
   if(!stock.has(id))stock.set(id,new Map())
   const cells=stock.get(id),cx=floor(x/70),cz=floor(z/70),k=cx*100+cz
   if(!cells.has(k))cells.set(k,{x:cx*70+35,z:cz*70+35,items:[]})
   cells.get(k).items.push({matrix,x,z,color,link})
  }
  function tree(x,z,scale,yaw,link){
   const choice=noise(x,z),ground=x< -428?-.002:x<-414?.071:.067
   for(let i=0;i<3;i++){
    const yaw=phase(x,z,3+i),r=.67+noise(z,x,i)*.49
    if(x>-428&&x< -414||x> -414&&abs(x-100*Math.round(x/100))<10.4)continue
    add('fern',x+r*sin(yaw),ground+.004,z+r*cos(yaw),yaw+i,.28,.037,.59,0xeea359)
   }
   // Break up the hard seam between tree wells and the pavement.
   const planted=x<=-428||x>=-414&&abs(x-100*Math.round(x/100))>=9.5
   if(planted)for(let i=0;i<14;i++){
    const turn=i*2.39996+choice*6.28,d=.18+noise(x,z,i)*.51
    const blade=.16+noise(z,x,i+8)*.29
    add('grass',x+d*sin(turn),ground-.012,z+d*cos(turn),turn,.24+blade*.42,blade,.25,choice<.41?0xe3cb92:0xb0cd85)
   }
   if(x< -412){
    for(let i=0;i<6;i++){
     const yaw=i*1.047+choice
     add(i%3===0?'hedge':'fern',x+.47*sin(yaw),ground,z+.47*cos(yaw),yaw,.79,.28+noise(x,z,i)*.39,.77,0xdde9bb)
    }
   }

   // Mix feather and fan palms with the long, split-leaf coastal cultivar.
   if(choice<.36||(x< -428&&choice<.91))return false
   const id=choice<.58?'fan':choice<.79?'coconut':'date'
   const height=(id==='fan'?10.94:12.83)*scale*(.88+noise(z,x,31)*.26)
   const width=(id==='fan'?5.72:id==='date'?7.87:7.32)*scale
   add(id,x,x< -428?-.015:.058,z,yaw,width,height,width,id==='fan'?0xf4f0d0:0xd8e3c1,link)
   return true
  }
  function bed(x,y,z,s,yaw){
   const beach=x< -428
   const n=noise(x,z),id=n<.28?'fern':n<.57?'sprig':'hedge'
   const h=s*(id==='fern'?.72:.98),w=s*1.38
   add(id,x,y,z,yaw,w,h,w,beach?0xcdcb8c:0xc9dda9)
   if(!beach&&y<.36)for(let j=0;j<9;j++){
    const a=phase(x,z,j),r=(.31+noise(z,x,j)*.31)*s
    add('grass',x+r*sin(a),y-.011,z+r*cos(a),a,.31,.16+.14*noise(x,z,j),.33,0xcad79b)
   }
   if(beach)for(let j=0;j<10;j++){
    const angle=phase(x,z,j),r=.5+noise(z,x,j)*.7
    add('grass',x+r*sin(angle),-.012,z+r*cos(angle),angle,.41,.27+noise(x,z,j)*.29,.42,0xf7dca8)
   }else if(y>.4&&n>.43){
    for(let j=0;j<3;j++)add('flower',x+.22*cos(j*1.23),y+.033,z+.26*sin(j*1.51),yaw+j*1.33,.36,h+.102+j*.063,.37,0xffe1bf)
   }
  }
  function villa(x,z,d,s){
   for(const side of [-1,1]){
    const start=z+side*.118*d
    for(let j=0;j<9;j++){
     const q=x-s*.83+s*.12*cos(j*2.4),r=start+side*(j+.5)*d*.054
     const yaw=phase(q,r),k=noise(r,q)
     add(j%3?'hedge':'sprig',q,.07,r,yaw,1.44,1.29+k*.67,1.62,k>.55?0x9db782:0xc4d296)
     if(j%2)bed(x+s*.39,.067,r,.65,yaw)
     else add('fern',x+s*.36,.057,r,yaw,.81,.372,.845,0xd9dfa9)
    }
    for(let j=0;j<52;j++){
     const xx=x+s*(.24+noise(x,z,j)*2.04),zz=start+side*(.53+noise(z,x,j)*d*.399)
     add('grass',xx,.063,zz,phase(xx,zz),.29,.132+.131*noise(zz,xx),.28,0xe5d6a2)
    }
   }
  }
  function finish(){
   for(const [id,cells] of stock){
    if(fixed.includes(id)){
     for(const {x,z,items} of cells.values()){
      const high=batch(scene,id,items),low=palm.includes(id)?batch(scene,id,items,true):null
      sparse.push({x,z,high,low})
     }
    }else{
     const cellsArray=Array.from(cells.values())
     const capacity=id==='grass'?1200:id==='hedge'?700:310
     dynamic.push({id,cells:cellsArray,capacity,range:range[id]||56})
    }
   }
   stock.clear()
  }
  let prefetchX=-1e3,prefetchZ=-1e3,nearPort=false,bucketX=-1e3,bucketZ=-1e3,lastTier=-1
  function update(x,z,t,night,wet,tier,sun){
   uniforms.now.value=t;uniforms.wet.value=wet;uniforms.night.value=night
   if(sun)uniforms.sunDir.value.copy(sun)
   if(!nearPort&&z>218){
    nearPort=true
    stream(port).then(()=>{lastTier=-1})
   }
   if(abs(x-bucketX)+abs(z-bucketZ)<1.28&&lastTier===tier)return
   // Prefetch the furniture stock matching each nearby neighborhood before
   // opening a door. Direct fast travel may reach the room before its uploads.
   if(bucketX===-1e3||Math.hypot(x-prefetchX,z-prefetchZ)>12){
    prefetchX=x;prefetchZ=z
    const queue=new Set()
    for(const building of fabric.buildings){
     if(abs(building.x-x)>63||abs(building.z-z)>63)continue
     const type=building.type
     if(['hotel','apartment','office','villa'].includes(type)){
      for(const id of home)if(id!=='stool')queue.add(id)
     }else if(type==='restaurant'||type==='bar'){
      queue.add('stool');queue.add('pot');queue.add('pendant')
     }else if(type==='shop'){queue.add('pendant');queue.add('pot')}
    }
    const missing=[...queue].filter(id=>!loads.has(id))
    if(missing.length)stream(missing)
   }
   bucketX=x;bucketZ=z;lastTier=tier
   const amount=[.46,.72,1,1.21][tier]||1
   for(const {x:cx,z:cz,high,low} of sparse){
    const dx=max(0,abs(x-cx)-35),dz=max(0,abs(z-cz)-35),d=Math.hypot(dx,dz)
    high.visible=d<(low?52:95)*amount
    high.castShadow=d<55*amount
    if(low){low.visible=!high.visible&&d<434*amount;low.castShadow=d<98*amount}
   }
   for(const pool of dynamic){
    const {id,cells,capacity}=pool
    if(!models.has(id))continue
    const r=pool.range*amount,r2=r*r
    let m=pool.mesh,count=0
    for(const cell of cells){
     if(abs(cell.x-x)>r+35||abs(cell.z-z)>r+35)continue
     for(const it of cell.items){
      const dx=it.x-x,dz=it.z-z,ds=dx*dx+dz*dz
      if(ds>r2||count===capacity)continue
      if(!m){
       const {geo,mat}=models.get(id)
       m=pool.mesh=new T.InstancedMesh(geo,mat,capacity)
       m.name='ECIV · '+id
       m.instanceMatrix.setUsage(T.DynamicDrawUsage)
       if(mat.userData.windDepth)m.customDepthMaterial=mat.userData.windDepth
       m.receiveShadow=true;m.castShadow=id!=='grass'&&id!=='flower'
       scene.add(m)
      }
      if(id==='grass'&&ds>.55*r2){
       const f=(1.-ds/r2)/.45
       tile.matrix.copy(it.matrix).scale(tile.scale.set(f,f,f));m.setMatrixAt(count,tile.matrix)
      }else m.setMatrixAt(count,it.matrix)
      m.setColorAt(count++,green.set(it.color??0xffffff))
     }
    }
    if(m){
     m.visible=!!count;m.count=count
     if(count){
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
      m.computeBoundingSphere();m.boundingSphere.radius+=1.2
     }
    }
   }
  }
  return {add,tree,bed,villa,finish,update}
 }
 return {streets,room}
}
