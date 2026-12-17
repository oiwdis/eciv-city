import * as T from './three.module.min.js'
import {stamps} from './air.js'
import {ground} from './effects.js'

const {PI,cos,sin,min,max,floor,ceil,abs,sqrt,random}=Math
const V=T.Vector3, M=T.Matrix4, tau=PI*2
const up=new V(0,1,0),north=new V(0,0,-1)
const between=(a,b)=>a+(b-a)*random()
const drift=()=>2*random()-1
const point=p=>new V(p.x,p.y||0,p.z)

// Each ray ends in a thinner fork. Concentric stress fractures follow the
// neighboring rays rather than drawing a set of regular, concentric circles.
function impactAtlas(){
 const cv=document.createElement('canvas')
 cv.width=1536;cv.height=1024
 const c=cv.getContext('2d')
 let seed=67318
 const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const polar=(a,d)=>[d*cos(a),d*sin(a)]
 function line(pts,w,col){
  c.beginPath()
  for(const p of pts)c.lineTo(...p)
  c.lineJoin='bevel';c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function poly(pts,col){
  c.beginPath()
  for(const p of pts)c.lineTo(...p)
  c.closePath();c.fillStyle=col;c.fill()
 }
 function stone(x,y,rx,ry,col,n=17){
  const shape=[]
  for(let i=0;i<n;i++){
   const a=i*tau/n,l=.68+r()*.49
   shape.push([x+cos(a)*rx*l,y+sin(a)*ry*l])
  }
  poly(shape,col)
 }
 function circle(d,col){
  c.fillStyle=col;c.beginPath();c.arc(0,0,d,0,tau);c.fill()
 }
 function fracture(){
  const rays=[],n=13+floor(r()*6)
  const etch=(p,w)=>{
   line(p,w*1.83+.45,'#142833b3')
   c.save();c.translate(w*.24,-w*.47)
   line(p,w,'#dbfafff4');c.restore()
  }
  for(let i=0;i<n;i++){
   let a=(i+.75*r())*tau/n
   const d=(i%3?(.51+.44*r()):(.83+.16*r()))*241
   const ray=[]
   for(let j=0;j<=9;j++){
    const l=d*(.078+.922*(j/9)**1.36)
    a+=.135*(r()-.5)
    ray.push(polar(a,l))
    if(j){
     etch(ray.slice(-2),.96+(9-j)*.25)
     if(r()<.56){
      const angle=a+(r()>.5?1:-1)*(.36+.54*r()),len=(15+42*r())*(1-l/245)
      const [x,y]=ray[j]
      etch([ray[j],[x+cos(angle)*len*.45,y+sin(angle)*len*.45],
       [x+cos(angle+.25)*len,y+sin(angle+.25)*len]],1.05)
     }
    }
   }
   rays.push(ray)
  }
  for(let i=0;i<n;i++){
   const a=rays[i],b=rays[(i+1)%n]
   for(let j=1;j<9;j++){
    if(r()<j*.086)continue
    const u=a[j],v=b[j],k=.44+.122*r()
    etch([u,[(u[0]+v[0])*k,(u[1]+v[1])*k],v],2.15-.16*j)
    if(r()<.42)poly([u,v,a[j+1]],r()<.45?'#bcffff38':'#0b385723')
   }
  }
  for(let k=0;k<340;k++){
   const a=r()*tau,d=13+r()**2*66,[x,y]=polar(a,d)
   stone(x,y,1+r()*3,1+r()*(5-d*.048),r()>.18?'#efffffdd':'#203c51a8',4)
  }
  stone(0,0,22,23,'#eaffff')
  stone(0,0,15,16,'#081525')
  stone(0,0,10,11,'#020606')
 }
 function chip(){
  stone(0,0,155,168,'#443a3238',21)
  for(let i=0;i<130;i++){
   const a=r()*tau,d=82+r()*137
   stone(...polar(a,d),3+r()*10,3+r()*10,r()<.62?'#e0d6bbbc':'#2d2a2599',5)
  }
  for(let i=0;i<9;i++){
   const a=r()*tau
   line([polar(a,68),polar(a-.13,136),polar(a,160+r()*65)],2+3*r(),'#26180d99')
  }
  const cols=['#baa996','#71665b','#e3d7c7','#8e8074','#5b5144','#dbcdb8']
  stone(0,0,128,121,'#8b8074')
  for(let i=0;i<99;i++){
   const a=r()*tau,d=49+r()*87
   stone(...polar(a,d),12+r()*22,7+r()*20,cols[floor(r()*6)],6)
  }
  stone(0,0,92,81,'#392f26');stone(0,-11,68,62,'#1b1612')
  stone(0,-14,48,40,'#090807')
 }
 function dent(){
  const f=c.createLinearGradient(0,-160,0,160)
  ;['#060a1288','#000409e5','#434749ed','#e5f1f5e5','#f9f9f844'].forEach((q,i)=>f.addColorStop(i*.25,q))
  stone(0,0,157,160,f,34)
  for(let i=0;i<110;i++){
   const a=tau*r()
   line([polar(a,75),polar(a+.12,103+r()*93)],1+3*r(),r()>.52?'#02050891':'#e6f8ffc9')
  }
  const g=c.createLinearGradient(0,-100,0,100)
  g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#777e83');g.addColorStop(1,'#12191f')
  stone(0,0,98,101,g);stone(0,0,79,77,'#171e26');stone(0,-13,55,52,'#020606')
 }
 function split(){
  for(let i=0;i<83;i++){
   const y=(r()-.5)*145,x=(r()-.5)*142,d=(55+106*r())*(r()>.5?1:-1)
   poly([[x,y],[x+d,y-8*r()],[x+3,y-4-9*r()]],r()>.5?'#3f210de1':'#efbe82d0')
  }
  stone(0,0,67,42,'#784120')
  stone(-1,-6,51,31,'#21130d')
  stone(-3,-8,34,24,'#0e0905')
 }
 for(const [i,draw] of [fracture,fracture,fracture,chip,dent,split].entries()){
  c.save();c.translate(256+512*(i%3),256+512*floor(i/3))
  c.beginPath();c.rect(-252,-252,504,504);c.clip();draw();c.restore()
 }
 const atlas=new T.CanvasTexture(cv)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 return atlas
}

function basis(normal){
 const n=point(normal).normalize()
 if(!n.lengthSq())n.copy(up)
 const u=new V().crossVectors(abs(n.y)>.97?north:up,n).normalize()
 return {u,v:new V().crossVectors(n,u),n}
}
function attach(owner,transform){
 if(owner){
  owner.updateWorldMatrix(true,false)
  transform.premultiply(new M().copy(owner.matrixWorld).invert())
 }
 return transform
}
function belongs(a,parent){
 while(a){if(a===parent)return true;a=a.parent}
 return false
}
function displayed(a){
 while(a.visible&&a.parent)a=a.parent
 return !!a.isScene
}

// A single batch draws marks on both scenery and moving props. The UV crop
// keeps a crack against a mullion from continuing into the neighboring pane.
function markings(g){
 const list=[],capacity=148,rect=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 const shape=new T.PlaneGeometry()
 shape.setAttribute('sliceUV',rect)
 const mat=new T.ShaderMaterial({
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),sheet:{value:impactAtlas()},day:{value:1}},
  depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,fog:true,
  vertexShader:`
    attribute vec4 sliceUV;
    varying vec2 tx;
    #include <fog_pars_vertex>
    void main(){
     tx=sliceUV.xy+uv*sliceUV.zw;
     vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*mvPosition;
     #include <fog_vertex>
    }`,
  fragmentShader:`
    varying vec2 tx;
    uniform sampler2D sheet;
    uniform float day;
    #include <fog_pars_fragment>
    void main(){
     vec4 pigment=texture2D(sheet,tx);
     if(pigment.a<.036)discard;
     gl_FragColor=vec4(pigment.rgb*day,pigment.a);
     #include <fog_fragment>
    }`
 })
 const mesh=new T.InstancedMesh(shape,mat,capacity)
 mesh.frustumCulled=false;mesh.renderOrder=6;mesh.visible=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 rect.setUsage(T.DynamicDrawUsage)
 g.scene.add(mesh)
 function add(h,tile,size){
  const {point:at,normal,pane}=h,owner=h.parent||pane?.parent
  const {u,v,n}=basis(pane?.normal||normal)
  const p=point(at)
  let left=-size/2,right=size/2,bot=left,top=right
  if(pane?.center){
   const delta=p.clone().sub(pane.center)
   const halfW=pane.width/2,halfH=pane.height/2
   left=max(left,-halfW-delta.dot(u));right=min(right,halfW-delta.dot(u))
   bot=max(bot,-halfH-delta.dot(v));top=min(top,halfH-delta.dot(v))
   if(right<=left||top<=bot)return
   p.addScaledVector(u,(left+right)*.5).addScaledVector(v,(top+bot)*.5)
  }
  if(!pane){
   const a=tile===5?drift()*.13:random()*tau
   u.applyAxisAngle(n,a);v.applyAxisAngle(n,a)
  }
  p.addScaledVector(n,n.dot(normal)<0?-.009:.009)
  const w=right-left,d=top-bot
  const m=new M().makeBasis(u.multiplyScalar(w),v.multiplyScalar(d),n).setPosition(p)
  if(list.length>=capacity)list.shift()
  list.push({pane,owner,m:attach(owner,m),track:pane?.sliding?point(pane.center):null,
   uv:[(tile%3+.5+left/size)/3,(1.5-floor(tile/3)+bot/size)/2,w/size/3,d/size/2]})
 }
 function remove(match){
  for(let i=list.length-1;i>=0;i--)if(match(list[i]))list.splice(i,1)
 }
 const world=new M()
 function draw(){
  let k=0
  mat.uniforms.day.value=(.99-.69*(g.night||0))*(1-.27*(g.weather||0))
  for(const {m,owner,uv,pane,track} of list){
   if(owner){
    if(!displayed(owner))continue
    owner.updateWorldMatrix(true,false)
    world.multiplyMatrices(owner.matrixWorld,m)
   }else world.copy(m)
   const e=world.elements
   // Sliding dividers share the room mesh. Their leaf moves within the mesh,
   // so the parent transform alone would leave cracks hanging over the gap.
   if(track){
    e[12]+=pane.center.x-track.x
    e[14]+=pane.center.z-track.z
   }
   if(abs(e[12]-g.player.x)>134||abs(e[14]-g.player.z)>134)continue
   mesh.setMatrixAt(k,world);rect.setXYZW(k++,...uv)
  }
  mesh.visible=k>0;mesh.count=k
  if(k)mesh.instanceMatrix.needsUpdate=rect.needsUpdate=true
 }
 return {add,remove,draw,list}
}

// One mesh batches lit glass triangles, splinters, flaked concrete and litter.
// Fragment vertices start flush against the original pane in its tangent frame.
// Face normals are recomputed after tumbling for the same sky lighting as cars.
function fragments(g){
 const geo=new T.BufferGeometry(),mobile=576,capacity=mobile+512
 function attr(name,d){
  const a=new T.BufferAttribute(new Float32Array(capacity*3*d),d)
  geo.setAttribute(name,a);a.setUsage(T.DynamicDrawUsage)
  return a
 }
 const pos=attr('position',3),nor=attr('normal',3),rgb=attr('color',3),style=attr('style',2)
 const corners=attr('corner',3)
 for(let i=0;i<capacity*3;i++)corners.setXYZ(i,+(i%3===0),+(i%3===1),+(i%3===2))
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.29,roughness:.11,side:T.DoubleSide,
   transparent:true,depthWrite:false,forceSinglePass:true,envMapIntensity:1.46})
 mat.onBeforeCompile=s=>{
  const code='varying vec3 bary; varying vec2 fragStyle;\n'
  s.vertexShader='attribute vec3 corner; attribute vec2 style;\n'+code+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    bary=corner;fragStyle=style;
  `)
  s.fragmentShader=code+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=mix(.84,.125,fragStyle.y);
  `).replace('#include <metalnessmap_fragment>',`
    float metalnessFactor=.33*fragStyle.y;
  `).replace('#include <opaque_fragment>',`
    vec3 inside=smoothstep(vec3(.0),max(fwidth(bary)*1.14,vec3(.019)),bary);
    float edge=(1.-min(inside.z,min(inside.x,inside.y)))*fragStyle.y;
    float glint=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=edge*vec3(.21,.37,.4)*(.27+diffuseColor.g)+glint*fragStyle.y*.39;
    diffuseColor.a=fragStyle.x*mix(.98,.51+.43*edge,fragStyle.y);
    #include <opaque_fragment>
  `)
 }
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=5
 g.scene.add(mesh)
 // Two circular pools keep a cascade of fresh debris from erasing all attached
 // glass. Positions, velocities, transforms and vertices are recycled in place.
 const slots=Array.from({length:capacity},()=>({
  active:false,center:new V(),velocity:new V(),transform:new M(),color:new T.Color(),
  vertices:new Float32Array(6),owner:null,pane:null
 }))
 const rotation=new T.Quaternion(),euler=new T.Euler(),base=new M()
 const radius=()=>[32,54,65,73][g.grade]||54
 const distanceSq=p=>(p.x-g.player.x)**2+(p.z-g.player.z)**2+((p.y||0)-(g.player.y||0))**2
 const cell=new Float32Array(2*13*11)
 const hues=[0x77b0b7,0xa7dada,0xc2e8ec,0x427489,0x51899b,0x99cbd6]
 const tint=()=>hues[floor(random()*hues.length)]
 let cursor=0,rimCursor=mobile,active=0,simulating=0
 function retire(f){
  if(!f.active)return
  f.active=false;f.owner=f.pane=null;active--
 }
 function spawn(at,frame,a,b,c,d,e,f,hue,glass,life,target,owner=null,pane=null){
  const x=(a+c+e)/3,y=(b+d+f)/3,{u,v,n}=frame
  const i=pane?rimCursor++:cursor++
  if(cursor>=mobile)cursor=0
  if(rimCursor>=capacity)rimCursor=mobile
  const q=slots[i]
  if(!q.active)active++
  q.active=true;q.owner=owner;q.pane=pane;q.ground=target
  q.glass=glass;q.life=life;q.age=0;q.falling=!pane;q.bounces=0
  const p=q.center.copy(at).addScaledVector(u,x).addScaledVector(v,y)
  q.transform.makeBasis(u,v,n).setPosition(p)
  const vtx=q.vertices
  vtx[0]=a-x;vtx[1]=b-y;vtx[2]=c-x;vtx[3]=d-y;vtx[4]=e-x;vtx[5]=f-y
  q.color.setHex(hue)
  q.crumble=0
  if(pane)attach(owner,q.transform)
  else{
   q.rx=drift()*11;q.ry=drift()*13;q.rz=drift()*12;q.heading=random()*tau
   if(glass)q.crumble=random()**1.45*.84
  }
  return q.velocity
 }
 function rim(p,owner=p?.parent){
  if(!p?.center||!p.normal||p.rim===false)return
  const frame=basis(p.normal),{n}=frame
  const center=point(p.center)
  if(p.face?.block)center.addScaledVector(n,-.045)
  const w=p.width,d=p.height
  if(!(w>0&&d>0))return
  // A narrow irregular fringe clings to opposing sill/jamb edges. Shorter
  // slivers on hinged glass follow the moving frame in its own local space.
  for(let edge=0;edge<4;edge++){
   const vertical=edge%2,span=vertical?d:w,units=min(11,max(3,ceil(span/.28)))
   const sign=edge<2?1:-1
   for(let k=0,next;k<units;k=next){
    next=min(units,k+between(.61,1.52))
    const mid=(k+next)/units*.5
    if(mid>.14&&mid<.86&&random()<.25)continue
    const tip=(.011+random()**1.52*.132)*(1+abs(mid-.5)**6*72)*min(1.6,w,d)*(p.vehicle?.77:1)
    const over=min(units,max(0,k+(next-k)*between(-.15,1.14)))
    const l=span*(k/units-.5),r=span*(next/units-.5),m=span*(over/units-.5)
    const v=sign*((vertical?w:d)*.5-.006)
    if(vertical)spawn(center,frame,v,l,v,r,v-sign*tip,m,tint(),true,Infinity,0,owner,p)
    else spawn(center,frame,l,v,r,v,m,v-sign*tip,tint(),true,Infinity,0,owner,p)
   }
  }
 }
 function shatter(h){
  const p=h.pane||{},center=point(p.center||h.point),frame=basis(p.normal||h.normal),{u,v,n}=frame
  const w=p.width||.56,d=p.height||.62,dist2=distanceSq(center)
  if(dist2>radius()**2)return
  const width=dist2>30*30?.63:g.grade===0?.45:.345
  const rows=min(8,max(2,ceil(d/width))),cols=min(9,max(3,ceil(w/width))),stride=2*(cols+1)
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const k=j*stride+i*2
   cell[k]=w*((i+(i&&i<cols?drift()*.359:0))/cols-.5)
   cell[k+1]=d*((j+(j&&j<rows?drift()*.359:0))/rows-.5)
  }
  const sign=n.dot(h.normal)<0?-1:1
  const street=ground(center.x,center.z),loaded=g.space?.loaded
  const onFacade=!!p.face?.block
  const roomFloor=onFacade&&loaded?.b===p.face.block&&loaded.a.y<center.y&&loaded.a.y+loaded.a.ceiling>center.y?loaded.a.y:null
  const support=roomFloor??h.ground??street
  const impact=point(h.point).sub(center),cx=u.dot(impact),cy=v.dot(impact)
  function falling(a,b,c){
   const x=(cell[a]+cell[b]+cell[c])/3-cx,y=(cell[a+1]+cell[b+1]+cell[c+1])/3-cy
   const kick=1/sqrt(.5+x*x+y*y)
   const side=random()<.29?sign:-sign
   const floor=onFacade&&side>0?street:support
   const velocity=spawn(center,frame,cell[a],cell[a+1],cell[b],cell[b+1],cell[c],cell[c+1],
     tint(),true,between(18,25),floor+random()*.013)
   velocity.copy(n).multiplyScalar(side*between(.26,2.8)*kick)
    .addScaledVector(u,x*kick*1.14+drift()*.83).addScaledVector(v,y*kick+between(-.8,1.29))
  }
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const a=j*stride+2*i,b=a+2,c=a+stride+2,d=a+stride
   if(random()<.5){falling(a,b,c);falling(a,c,d)}
   else{falling(a,b,d);falling(b,c,d)}
  }
  rim(p,h.parent||p.parent)
 }
 function scatter(h,type){
  const at=point(h.point)
  if(distanceSq(at)>radius()**2)return
  const frame=basis(h.normal||up),{n}=frame
  const support=h.ground??ground(at.x,at.z),litter=type==='litter',leaf=type==='leaf',long=type==='wood'||leaf
  const count=litter?32:leaf?18:12
  const colors=litter?[0xd9d1bb,0x53748a,0xd8bb87,0xe56351,0xf9f3eb,0x75a787]:
    leaf?[0x3c6929,0x749536,0x5f8521,0x837436]:long?[0xaa662e,0xf3c781,0x764214,0xf2d5a1]:[0xc4bca3,0x605956,0x938a7d]
  at.addScaledVector(n,.035)
  for(let i=0;i<count;i++){
   const w=litter?between(.085,.24):long?between(.071,.22):between(.025,.076)
   const d=w*(litter?.86:long?.14:.7),a=drift()*w*.4
   const vel=spawn(at,frame,-w*.45,d*.18,w*.58,d*.25,a,-d*.67,colors[floor(random()*colors.length)],false,litter?23:9.5,support+random()*.009)
   vel.copy(n).multiplyScalar(between(.42,2.48))
   vel.x+=drift()*2;vel.y+=between(.31,2.8);vel.z+=drift()*2
  }
 }
 function update(dt){
  let k=0,previous=null
  simulating=0
  if(!active&&!mesh.visible)return
  const limit=radius()**2
  for(let i=0;i<capacity;i++){
   const f=slots[i]
   if(!f.active)continue
   f.age+=dt
   if(f.age>f.life){retire(f);continue}
   const s=f.velocity,p=f.center
   if(f.pane){
    if(f.owner){
     if(!displayed(f.owner))continue
     if(previous!==f.owner){
      previous=f.owner
      previous.updateWorldMatrix(true,false)
     }
     base.multiplyMatrices(f.owner.matrixWorld,f.transform)
    }else base.copy(f.transform)
   }else{
    // Retire out-of-range particles rather than simulating unseen piles or
    // reviving them mid-fall when the player returns to this street.
    if(distanceSq(p)>limit){retire(f);continue}
    if(f.falling){
     simulating++
     s.y-=9.81*dt
     p.addScaledVector(s,dt)
     if(p.y<=f.ground){
      p.y=f.ground+.008
      s.x*=.65;s.z*=.65;s.y*=-.29
      if(++f.bounces>=2||s.y<.53){
       f.falling=false
       f.transform.makeRotationFromEuler(euler.set(-PI/2,f.heading,0,'YXZ')).setPosition(p)
      }
     }
    }
    if(f.falling){
     const t=f.age
     rotation.setFromEuler(euler.set(f.rx*t,f.ry*t,f.rz*t,'YXZ'))
     base.makeRotationFromQuaternion(rotation).premultiply(f.transform).setPosition(p)
    }else base.copy(f.transform)
   }
   const a=base.elements
   if(abs(a[12]-g.player.x)>76||abs(a[14]-g.player.z)>76)continue
   const scale=1-f.crumble*min(1,f.age*3.6),fade=min(1,(f.life-f.age)*.5)
   for(let j=0;j<6;j+=2){
    const x=f.vertices[j]*scale,y=f.vertices[j+1]*scale
    pos.setXYZ(k,x*a[0]+y*a[4]+a[12],x*a[1]+y*a[5]+a[13],x*a[2]+y*a[6]+a[14])
    nor.setXYZ(k,a[8],a[9],a[10])
    rgb.setXYZ(k,f.color.r,f.color.g,f.color.b)
    style.setXY(k,fade,+f.glass);k++
   }
  }
  mesh.visible=!!k;geo.setDrawRange(0,k)
  if(k)for(const a of [pos,nor,rgb,style]){
   a.clearUpdateRanges();a.addUpdateRange(0,k*a.itemSize);a.needsUpdate=true
  }
 }
 function clear(parent){
  for(const f of slots)if(f.active&&belongs(f.owner,parent))retire(f)
 }
 function release(pane){
  for(let i=mobile;i<capacity;i++)if(slots[i].pane===pane)retire(slots[i])
 }
 function stats(){
  let shards=0,rims=0,resting=0,debris=0
  for(const f of slots)if(f.active){
   if(f.pane)rims++
   else if(f.glass){shards++;if(!f.falling)resting++}
   else debris++
  }
  return {shards,rims,resting,debris,simulating,capacity:mobile,rimCapacity:capacity-mobile}
 }
 return {shatter,rim,scatter,update,clear,release,stats,near:p=>distanceSq(p)<=radius()**2}
}

// Dust, mist and spray use the existing generated particle sheet. The water
// columns are time-parametrized jets, so a dropped frame never loses a stream.
export function makeDamage(g){
 const marks=markings(g),bits=fragments(g),mist=stamps(g.scene,1250)
 const emitters=[],clouds=[]
 const interior=new Map(),facades=new Set()
 let elapsed=0
 const fx=(kind,p,s=1)=>g.fx.burst(kind,p.x,p.y,p.z,s)
 function puff(h,sand){
  const {point:p,normal:n}=h
  for(let i=0;i<(sand?16:8);i++){
   if(clouds.length>=84)clouds.shift()
   const v=point(n).multiplyScalar(between(.5,1.7)).add(new V(drift()*.82,.25,drift()*.82))
   clouds.push({p:point(p),v,life:between(.32,.84),age:0,size:between(.16,.42),sand,rot:random()*tau})
  }
 }
 function spray(at,seconds=12){
  if(emitters.length>=5)emitters.shift()
  const p=point(at)
  emitters.push({p,life:seconds,t:0,noise:0,floor:ground(p.x,p.z)})
  fx('splash',p)
 }
 function scatter(p,floor){
  bits.scatter({point:p,normal:up,ground:floor},'litter')
 }
 function flow(dt){
  for(let i=clouds.length-1;i>=0;i--){
   const c=clouds[i]
   c.age+=dt
   if(c.age>=c.life){clouds[i]=clouds[clouds.length-1];clouds.pop();continue}
   c.p.addScaledVector(c.v,dt)
   c.v.multiplyScalar(max(0,1-2.1*dt))
   const f=c.age/c.life,size=c.size*(.43+f*1.77),{x,y,z}=c.p
   mist.put(x,y,z,size,size,c.rot+f*.39,0,0,c.sand?.87:.55,c.sand?.62:.5,c.sand?.31:.43,.64*(1-f))
  }
  for(let i=emitters.length-1;i>=0;i--){
   const h=emitters[i],p=h.p
   h.t+=dt
   if(h.t>=h.life){emitters.splice(i,1);continue}
   const range=p.distanceTo(g.camera.position)
   if(range>86)continue
   const fall=min(1,(h.life-h.t)*.79)
   const pressure=.87*fall+.12+.05*sin(h.t*6)
   if(h.t>=h.noise){
    h.noise=h.t+.61
    g.sound.fx('hydrant',pressure*min(1,5.7/(range+.3)))
   }
   // A narrow stream at the source expands into slower, wider mist.
   const streams=g.grade===0?3:5
   for(let k=0;k<streams;k++)for(let j=0;j<18;j++){
    const f=(j+(h.t*22)%1)/18,a=k*2.39996+sin(h.t*6-f*4)*.55
    if(.41*f>h.t)continue
    const spread=(.019+f*f*.31)*pressure,w=.085+.12*f
    mist.put(p.x+cos(a)*spread,p.y+f*(2.28+.39*sin(k*4.67))*pressure,p.z+sin(a)*spread,
       w,.42,cos(a)*f*.53,0,2,.56,.84,1.1,(1-f*f)*.72)
   }
   const count=g.grade===0?76:133
   for(let j=0;j<count;j++){
    const angle=j*2.39996,rate=7.05+sin(j*1.631)*.85
    const age=(h.t+j*.16736)%1.77
    if(age>h.t)continue
    const y=p.y+age*(rate*pressure-4.905*age)
    if(y<h.floor)continue
    const spread=(.093+age*(.78+.66*sin(j*.471)))*pressure
    const x=p.x+cos(angle)*spread+age*.36,z=p.z+sin(angle)*spread
    const vapor=j%4===0,w=vapor?.215+age*.28:.037+.02*cos(j*.81)
    mist.put(x,y,z,w,vapor?w:.23-.086*age,sin(angle)*age*.91,0,vapor?0:2,.68,.89,1.09,vapor?.38:.86)
   }
   const wet=1.5+min(h.t*.86,3.6)
   mist.put(p.x,h.floor+.023,p.z,wet,wet,0,1,5,.12,.23,.27,.44*fall)
   if(h.t>.89)for(let j=0;j<6;j++){
    const f=(h.t+j*.45)%1,a=2.41*j,d=.74+sin(j)*.45
    mist.put(p.x+.32+d*cos(a),h.floor+.028,p.z+d*sin(a),f,f,a,1,9,.68,.89,1,.37*(1-f)*fall)
   }
  }
  mist.flush()
 }
 function clear(parent){
  if(!parent)return
  marks.remove(m=>belongs(m.owner,parent));bits.clear(parent)
 }
 // Streamed partitions are rebuilt from a stable room id. Save only scalar
 // damage and world coordinates, never a reference to a room or its meshes.
 function restore(pane){
  pane.interior=true
  const state=interior.get(pane.id)
  if(!state)return
  pane.hits=state.hits
  if(state.broken){
   pane.broken=true;pane.shatter?.({pane,point:pane.center,normal:pane.normal})
   bits.rim(pane)
  }else for(const {offset,normal,tile,size} of state.marks)
   marks.add({point:point(pane.center).add(offset),normal,pane},tile,size)
 }
 function resetDistant(dt){
  if(!facades.size)return
  elapsed+=dt
  if(elapsed<1)return
  elapsed=0
  const fab=g.city.fabric,loaded=g.space?.loaded?.b
  for(const pane of facades){
   if(pane.face.block===loaded)continue
   const d=(g.player.x-pane.center.x)**2+(g.player.z-pane.center.z)**2
   if(d<160**2||!fab.repair(pane))continue
   marks.remove(m=>m.pane===pane)
   bits.release(pane);facades.delete(pane)
  }
 }
 function hit(h,force=false,id){
  const {point:p,pane,material:kind}=h
  const volume=min(1,12/(g.camera.position.distanceTo(p)+1))
  if(kind==='glass'){
   if(pane?.broken)return 'open'
   if(pane?.face?.block)facades.add(pane)
   let state
   if(pane){
    pane.hits=(pane.hits||0)+1
    if(pane.interior){
     state=interior.get(pane.id)||{marks:[]}
     state.hits=pane.hits
     interior.set(pane.id,state)
    }
   }
   const threshold=h.threshold??(id===0?3:id===1||id===4?1:2)
   if(!pane||force||pane.hits>=threshold){
    if(state){state.broken=true;state.marks.length=0}
    if(pane)marks.remove(m=>m.pane===pane)
    bits.shatter(h)
    if(pane){pane.broken=true;pane.shatter?.(h)}
    g.sound.fx('glass',volume)
    if(bits.near(p))fx('glass',p)
    return 'shatter'
   }
   const scale=min(2.14,max(.49,max(pane.width,pane.height)*.84)),tile=floor(random()*3)
   marks.add(h,tile,scale)
   if(state)state.marks.push({offset:point(p).sub(pane.center),normal:point(h.normal),tile,size:scale})
   g.sound.fx('crack',volume)
   if(bits.near(p))fx('glass',p,.36)
   return 'crack'
  }
  if(kind==='water'){
   fx('splash',p,1.18);g.sound.fx('splash',.52*volume)
  }else if(kind==='sand'){
   puff(h,true)
  }else if(kind==='leaf'){
   bits.scatter(h,'leaf')
  }else if(kind==='metal'){
   marks.add(h,4,between(.171,.236));fx('spark',p,1.17);g.sound.fx('metal',volume)
  }else if(kind==='wood'){
   marks.add(h,5,between(.27,.41));bits.scatter(h,'wood');g.sound.fx('splinter',volume)
  }else{
   marks.add(h,3,between(.24,.39));bits.scatter(h,'concrete');puff(h,false)
  }
  return kind
 }
 // Only on an explosion event. Cull by the glass strip first, then look up
 // the overlapping rows and columns. Don't construct the city's pane grid.
 function blast(source,radius=7.5){
  if(!(radius>0))return 0
  const fab=g.city.fabric,x=source.x,y=(source.y||0)+.78,z=source.z,limit=radius**2
  let count=0
  function nearby(pane,floor){
   if(!pane||pane.broken)return
   const p=pane.center,n=pane.normal,dx=x-p.x,dz=z-p.z
   const lateral=max(0,abs(dx*n.z-dz*n.x)-pane.width/2)
   const height=max(0,abs(y-p.y)-pane.height/2)
   const depth=dx*n.x+dz*n.z
   if(lateral*lateral+height*height+depth*depth>limit)return
   const normal=depth<0?n.clone().negate():n
   if(pane.face)fab.panes.set(pane.id,pane)
   hit({pane,material:'glass',point:p,normal,ground:floor??pane.ground},true)
   count++
  }
  for(const a of fab.faces){
   if(abs(y-a.y)>radius+a.h/2||abs((x-a.x)*a.nx+(z-a.z)*a.nz)>radius)continue
   const u=(x-a.x)*a.nz-(z-a.z)*a.nx
   if(abs(u)>a.w/2+radius)continue
   const mid=u+a.w*.5,y0=y-a.y+a.h*.5
   const lo=max(0,floor((mid-radius)/a.sx)),hi=min(a.n-1,floor((mid+radius)/a.sx))
   const top=min(a.ny-1,floor((y0+radius)/a.sy))
   for(let j=max(0,floor((y0-radius)/a.sy));j<=top;j++)
    for(let i=lo;i<=hi;i++)nearby(fab.pane(a,i,j,false))
  }
  const loaded=g.space?.loaded
  if(loaded?.room.panes)for(const pane of loaded.room.panes)nearby(pane,loaded.a.y)
  for(const pane of g.pier?.panes||[])nearby(pane,.14)
  if(abs(x+447)<radius+26&&abs(z-27)<radius+26)g.observation?.visitPanes?.(nearby)
  const position=new V(),center=new V(x,y,z)
  for(const c of g.cars||[]){
   if(!c.active||abs(c.x-x)>radius+5||abs(c.z-z)>radius+5)continue
   c.model.updateMatrixWorld(true)
   for(const spec of c.model.userData.parts.panes){
    if(spec.state?.broken)continue
    position.copy(spec.center).applyMatrix4(spec.mesh.matrixWorld)
    if(position.distanceToSquared(center)<=limit){g.auto.breakPane(c,spec);count++}
   }
  }
  return count
 }
 function update(dt){
  resetDistant(dt);marks.draw();bits.update(dt);flow(dt)
 }
 function stats(){
  return {marks:marks.list.length,...bits.stats(),sprays:emitters.length,dust:clouds.length}
 }
 return {update,hit,spray,scatter,clear,removeMarks:clear,stats,restore,blast}
}
