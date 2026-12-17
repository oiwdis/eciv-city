import * as T from './three.module.min.js'

const {PI,sin,cos,abs}=Math,tau=2*PI,V=T.Vector3
const count=28,R=19.6,H=23.4,depth=1.79,step=tau/count,angle=.51
export const pierPoint=(x,z)=>({x:-447+cos(angle)*x+sin(angle)*z,z:27-sin(angle)*x+cos(angle)*z})
export function onPier(x,z){
 const dx=x+447,dz=z-27,a=dx*cos(angle)-dz*sin(angle),b=dx*sin(angle)+dz*cos(angle)
 return (abs(a)<22.8&&abs(b)<8)||(a>2&&a<8.5&&b>=8&&x<-427.6)
}
const cream=0xe9e4d3,ice=0xf2f3ed,aqua=0x16808d,blue=0x104551,carbon=0x23333a,aluminum=0xb0bbbc,
 iron=0x536066,brass=0xe7a344,concrete=0xbab6ae,coral=0xc83d29,rubber=0x172128,paint=0xffffff
const P=(r,a,z=0)=>[r*cos(a),r*sin(a),z]
const cache=new Map(),unit=new T.BoxGeometry(),axis=new V(0,1,0),obj=new T.Object3D()
const circ=n=>{
 if(!cache.has(n))cache.set(n,new T.CylinderGeometry(1,1,1,n,1,false))
 return cache.get(n)
}
// Bake connected steel members together. Paint codes distinguish steel, glass,
// enamel and colored panels without one draw call per tube or bolt.
class Batch {
 pos=[];normal=[];rgb=[];idx=[];finish=[]
 vertex(x,y,z,nx,ny,nz,c,f){
  this.pos.push(x,y,z);this.normal.push(nx,ny,nz);this.rgb.push(c.r,c.g,c.b);this.finish.push(f)
 }
 add(geometry,col,f=0){
  obj.updateMatrix()
  const q=obj.matrix.elements,u=new T.Matrix3().getNormalMatrix(obj.matrix).elements
  const p=geometry.attributes.position.array,n=geometry.attributes.normal.array,c=new T.Color(col)
  const id=this.pos.length/3
  for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2],a=n[i],b=n[i+1],d=n[i+2]
   this.vertex(q[0]*x+q[4]*y+q[8]*z+q[12],q[1]*x+q[5]*y+q[9]*z+q[13],q[2]*x+q[6]*y+q[10]*z+q[14],
    u[0]*a+u[3]*b+u[6]*d,u[1]*a+u[4]*b+u[7]*d,u[2]*a+u[5]*b+u[8]*d,c,f)
  }
  for(const j of geometry.index.array)this.idx.push(id+j)
 }
 box(p,w,h,d,col,f=0,rz=0){
  obj.position.set(...p);obj.rotation.set(0,0,rz);obj.scale.set(w,h,d);this.add(unit,col,f)
 }
 tube(a,b,r,col,n=8,f=0){
  const v=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  obj.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
  obj.scale.set(r,v.length(),r);obj.quaternion.setFromUnitVectors(axis,v.normalize())
  this.add(circ(n),col,f)
 }
 disc(x,y,z,r,len,col,n=24,f=0){this.tube([x,y,z-len/2],[x,y,z+len/2],r,col,n,f)}
 // Lathed panel bands. The flattened ellipse leaves a broad window face.
 band(profile,col,f=0,n=20){
  const c=new T.Color(col)
  for(let i=0;i<profile.length-1;i++){
   const [y,r]=profile[i],[y2,r2]=profile[i+1],start=this.pos.length/3
   const h=y2-y,v=r-r2
   for(let j=0;j<=n;j++){
    const a=tau*j/n,xx=cos(a),zz=sin(a)
    for(const [u,w] of [[r,y],[r2,y2]])this.vertex(xx*u*1.16,w,zz*u,xx*h/1.16,v,zz*h,c,f)
    if(j){const a=start+j*2;this.idx.push(a-2,a-1,a,a,a-1,a+1)}
   }
  }
 }
 mesh(mat,instances=0){
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',this.pos,3],['normal',this.normal,3],['color',this.rgb,3],['coat',this.finish,1]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setIndex(this.idx);g.computeBoundingSphere()
  const mesh=instances?new T.InstancedMesh(g,mat,instances):new T.Mesh(g,mat)
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
 }
}
function finish(uniforms,glass=false){
 const m=glass?new T.MeshPhysicalMaterial({color:0x587b86,roughness:.094,metalness:.13,envMapIntensity:1.55,clearcoat:.75,transparent:true,opacity:.46,side:T.DoubleSide,depthWrite:false}):
  new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.42,side:T.DoubleSide})
 if(glass)return m
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader='attribute float coat; varying float ctype; varying vec3 localP; varying vec3 tint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    ctype=coat;localP=position;tint=vec3(1.);
    #ifdef USE_INSTANCING_COLOR
      tint=instanceColor;
    #endif
  `).replace('#include <color_vertex>',`
   #ifdef USE_COLOR
     vColor=color;
   #endif
  `)
  s.fragmentShader='varying vec3 tint; varying float ctype; varying vec3 localP; uniform sampler2D weathering; uniform float afterdark;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 steelUV=vec2(localP.x+localP.z*.84,-localP.y+.36*localP.z);
    vec3 dirt=texture2D(weathering,steelUV*.54).rgb;
    float dust=clamp(dot(dirt,vec3(.46,.46,.46)),0.,1.);
    float oxide=(1.-smoothstep(.004,.122,dust))*.50;
    if(ctype<.5){
      diffuseColor.rgb*=.85+.38*dust;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.221,.072,.028),oxide);
    }else if(ctype<1.5)diffuseColor.rgb*=.69+.73*dust;
    else if(ctype<2.5)diffuseColor.rgb*=tint;
    else if(ctype<3.5)diffuseColor.rgb*=.51+1.13*dust;
    else totalEmissiveRadiance+=afterdark*diffuseColor.rgb*3.6;
  `).replace('#include <metalnessmap_fragment>',`
    float metalnessFactor=ctype>2.5?.04:ctype>.5&&ctype<1.5?.77:.32;
    roughnessFactor=ctype>2.5?.84:ctype>1.5?.221:mix(.64,.29,dust);
  `)
 }
 return m
}

function supports(b,bolts){
 // Splayed steel legs stand on four independent cast plinths.
 for(const s of [-1,1]){
  for(const side of [-1,1]){
   const x=side*9.6,z=s*4.45
   b.box([x,.4,z],3.32,.54,2.64,concrete,3)
   b.box([x,.745,z],2.35,.15,1.75,iron,1)
   b.box([x,.865,z],1.95,.12,1.46,blue)
   for(const i of [-1,1])for(const j of [-1,0,1]){
    const u=x+i*.89,v=z+j*.66
    bolts.tube([u,.806,v],[u,.946,v],.096,aluminum,6,1)
    bolts.tube([u,.94,v],[u,.983,v],.048,carbon,6,1)
   }
   const p=q=>[x*(1-q),.89+(H-.89)*q,z*(1-q)+s*3.22*q]
   b.tube(p(0),p(1),.545,ice,22)
   for(const q of [.016,.078,.33,.655,.9]){
    b.tube(p(q),p(q+.011),.605,q<.08?aqua:blue,20)
    b.tube(p(q+.004),p(q+.007),.632,aluminum,20,1)
    if(q>.1)for(let i=-2;i<=2;i++){
     const [u,y,v]=p(q+.006)
     bolts.disc(u+side*.23*i,y+.101*i,v+s*(.624-.05*i*i),.041,.094,iron,6,1)
    }
   }
   b.tube(p(0),p(.073),.578,aqua,22)
   b.tube(p(.933),p(.99),.67,aqua,22)
   // Upper walkway, access ladder and kick plates.
   for(const k of [-1,1]){
    const a=p(.1),d=p(.82)
    b.tube([a[0]+k*.237,a[1],a[2]+s*.543],[d[0]+k*.237,d[1],d[2]+s*.543],.035,aluminum,7,1)
   }
   for(let i=0;i<48;i++){
    const [u,y,v]=p(.1+i*.015)
    bolts.tube([u-.245,y,v+s*.55],[u+.245,y,v+s*.55],.024,aluminum,6,1)
   }
   // Bracing stays on its own face, clear of the cabins' travel.
   if(side===1){
    for(const q of [.329,.652]){
     const [u,y,v]=p(q)
     b.tube([-u,y,v],[u,y,v],.152,cream,12)
    }
    const a=p(.33),b1=p(.65)
    for(const dir of [-1,1])b.tube([a[0]*dir,a[1],a[2]],[b1[0]*-dir,b1[1],b1[2]],.108,aqua,10)
   }
  }
  b.box([0,H-1.03,s*3.25],4.86,.28,1.51,blue)
  for(let i of [-1,1])b.tube([i*2.4,H-.93,s*3.71],[i*1.64,H+.65,s*3.71],.115,ice,12)
  // Bearing, retaining flange and concentric axle caps.
  for(const [d,r,w,c] of [[2.91,1.25,.48,iron],[3.25,1.42,.62,aqua],[3.65,1.26,.23,ice],[3.86,.97,.21,blue],[4.01,.82,.12,brass],[4.14,.59,.2,iron],[4.3,.48,.19,aluminum]])b.disc(0,H,s*d,r,w,c,48,1)
  for(let i=0;i<24;i++)bolts.disc(1.115*cos(tau*i/24),H+1.115*sin(tau*i/24),s*3.79,.071,.15,carbon,6,1)
 }
 b.disc(0,H,0,.78,6.96,iron,36,1)
}

function structure(b,detail){
 for(const s of [-1,1]){
  const z=s*depth
  b.disc(0,0,z,2.44,.71,blue,56)
  b.disc(0,0,z+s*.39,2.34,.13,cream,56)
  b.disc(0,0,z+s*.48,2.086,.14,aqua,56)
  b.disc(0,0,z+s*.61,1.73,.14,brass,56,1)
  for(let k=0;k<count;k++){
   const a=k*step,d=a+step
   for(const [r,radius,color] of [[R,.167,ice],[R-1.59,.13,aqua],[5.76,.079,cream],[12.83,.071,ice]]){
    b.tube(P(r,a,z),P(r,d,z),radius,color,r>15?10:6)
   }
   b.tube(P(R-1.59,a,z),P(R,d,z),.076,cream,8)
   b.tube(P(R,a,z),P(R-1.59,d,z),.073,cream,8)
   b.tube(P(R-1.59,a,z),P(R,a,z),.128,blue,9)
   b.tube(P(2.05,a,z),P(R-1.55,a,z),k%2?.115:.166,k%2?cream:ice,10)
   b.tube(P(2.1,a-step,z),P(5.76,a,z),.069,aluminum,7,1)
   b.tube(P(2.1,a+step,z),P(5.76,a,z),.069,aluminum,7,1)
   detail.tube(P(5.76,a,z),P(R-1.55,d,z),.037,iron,6,1)
   detail.tube(P(5.76,d,z),P(R-1.55,a,z),.037,iron,6,1)
   const [x,y]=P(R,a,z)
   b.disc(x,y,z,.32,.56,aqua,16)
   b.disc(x,y,z+s*.32,.197,.17,aluminum,12,1)
   for(const r of [2.26,5.76,12.83,R-1.59]){
    const [u,v]=P(r,a,z)
    detail.disc(u,v,z+s*(r<3?.526:.124),r<3?.084:.114,.106,iron,6,1)
   }
   if(s===1){
    b.disc(x,y,0,.134,depth*2.16,iron,10,1)
    // Cross ties are set inside the gondolas' swept volume.
    const mid=15.72
    for(let dir of [-1,1]){
     b.tube(P(mid,a,dir*z),P(mid,d,-dir*z),.082,cream,7)
     detail.tube(P(12.83,a,dir*z),P(5.76,d,-dir*z),.042,aluminum,6,1)
    }
    b.tube(P(mid,a,z),P(mid,a,-z),.12,iron,8,1)
   }
  }
 }
}
function pod(shell,glass){
 // Dimensions are relative to the freely suspended pivot above the cabin.
 shell.band([[-2.84,.03],[-2.73,.77],[-2.49,.969],[-1.936,1.02]],paint,2)
 shell.band([[-1.95,1.024],[-1.85,1.022]],cream)
 shell.band([[-2.585,.91],[-2.481,.98]],ice)
 shell.band([[-2.73,.76],[-2.635,.86]],iron,1)
 shell.band([[-.853,1.06],[-.742,1.08],[-.56,.885],[-.463,.31],[-.462,.01]],paint,2)
 shell.band([[-.814,1.076],[-.75,1.093]],aluminum,1)
 glass.band([[-1.852,1.014],[-1.37,1.056],[-.84,1.044]],0x88bfc6)
 shell.band([[-1.865,1.043],[-1.822,1.047]],iron,1)
 shell.band([[-.97,1.051],[-.892,1.066]],cream)
 for(let i=0;i<10;i++){
  const a=i*PI/5
  shell.tube([cos(a)*1.18,-1.87,sin(a)*1.02],[cos(a)*1.213,-.79,sin(a)*1.046],.038,cream,7)
 }
 for(const s of [-1,1]){
  shell.tube([0,0,.38*s],[.53,-.659,.38*s],.062,iron)
  shell.tube([0,0,.38*s],[-.53,-.659,.38*s],.062,iron)
  shell.disc(0,0,s*.4,.211,.16,aluminum,14,1)
  shell.disc(0,0,s*.49,.122,.042,carbon,10,1)
  shell.box([s*.651,-2.115,0],.436,.155,1.14,blue)
  shell.box([s*.876,-1.846,0],.146,.626,1.173,0x834129)
  shell.box([0,-1.038,s*.984],.69,.06,.044,0xfbda8b,4)
  shell.box([0,-2.2,s*1.009],.78,.39,.044,paint,2)
  shell.box([0,-2.154,s*1.04],.52,.042,.027,aluminum,1)
  for(const k of [-1,1])shell.tube([.418*k,-2.48,s*.91],[.418*k,-.866,s*.981],.034,iron,6,1)
 }
 shell.box([0,-2.56,0],1.45,.07,1.12,rubber)
 shell.disc(0,0,0,.136,1.07,blue,10)
}
function lamps(parent){
 const pos=[],phase=[],uv=[],idx=[]
 const emit=(p,a,r,size)=>{
  const first=pos.length/3
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   pos.push(...p);phase.push(a,r,size);uv.push(x,y)
  }
  idx.push(first,first+1,first+2,first,first+2,first+3)
 }
 for(let k=0;k<count;k++)for(const s of [-1,1]){
  for(let i=0;i<9;i++){
   const a=(k+i/9)*step
   emit(P(R-.045,a,s*(depth+.23)),a,1,.149)
   if(i%2===0)emit(P(R-1.64,a,s*(depth+.177)),a,.889,.113)
   if(i<5)emit(P(2.3,(k+i/5)*step,s*2.436),a,.114,.136)
  }
  for(let i=0;i<21;i++){
   const radius=3.08+i*.69
   emit(P(radius,k*step,s*(depth+.188)),k*step,radius/R,.115)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [name,data,n] of [['position',pos,3],['phase',phase,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,n))
 geo.setIndex(idx);geo.computeBoundingSphere()
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0},night:{value:0}},
  vertexShader:`
   varying vec2 p;varying vec2 wheel;uniform float time;attribute vec3 phase;
   void main(){
    wheel=phase.xy;p=uv;
    vec4 q=modelViewMatrix*vec4(position,1.);
    q.xy+=uv*phase.z*clamp(-q.z/66.,.93,3.6)*1.88;
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`
   varying vec2 p;varying vec2 wheel;uniform float time,night;
   void main(){
    float d=length(p);
    float a=wheel.x,r=wheel.y;
    float roll=.5+.5*sin(3.*a+time*.52+9.5*r);
    vec3 cyan=vec3(.014,.93,1.35),amber=vec3(1.8,.6,.08),pink=vec3(1.58,.075,.4);
    vec3 rim=mix(amber,vec3(1.51,1.29,.72),.5+.5*cos(a*8.-time*2.));
    vec3 c=mix(cyan,pink,smoothstep(.21,.84,roll));
    float pulse=.61+.79*pow(.5+.5*cos(13.*r-time*1.83-3.*a),2.);
    if(r>.87||r<.14){c=rim;pulse=1.12;}
    float v=(1.-smoothstep(.165,.37,d))*4.45+.71*exp(-4.6*d*d);
    gl_FragColor=vec4(c*v*night*pulse,1.);
   }`})
 const lights=new T.Mesh(geo,mat)
 parent.add(lights);lights.renderOrder=4
 return (t,night)=>{
  lights.visible=night>.018
  mat.uniforms.time.value=t;mat.uniforms.night.value=night
 }
}
// Ten panes share a single instanced draw with the rest of the fleet.
// Each adjacent pair of lathe segments spans one opening between uprights.
// Each cabin keeps a separate bit mask. Its triangle test and vertex shader
// consult that same mask, so broken panels stop catching subsequent hits.
function cabinPanels(g,wheel,windows,shells,steel){
 const anchors=[],panes=new Map()
 const caster=new T.Raycaster(),center=new V(-447,H,27),lost=new T.InstancedBufferAttribute(new Float32Array(count),1)
 const original=windows.geometry,geo=original.toNonIndexed()
 windows.geometry=geo
 original.dispose()
 const paneAt=face=>Math.floor(face/4)%10
 const flags=new Float32Array(geo.attributes.position.count)
 for(let i=0;i<flags.length;i++)flags[i]=1<<paneAt(Math.floor(i/3))
 geo.setAttribute('paneFlag',new T.BufferAttribute(flags,1))
 geo.setAttribute('lostPanes',lost)
 windows.material.onBeforeCompile=s=>{
  s.vertexShader='attribute float paneFlag; attribute float lostPanes;\n'+s.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   if(mod(floor(lostPanes/paneFlag),2.)>0.5)gl_Position=vec4(2.,2.,2.,1.);
  `)
 }
 function follow(i,matrix){
  const owner=anchors[i]
  if(!owner)return
  owner.matrix.copy(matrix);owner.matrixWorldNeedsUpdate=true
 }
 function anchor(i){
  let owner=anchors[i]
  if(!owner){
   owner=anchors[i]=new T.Object3D()
   owner.matrixAutoUpdate=false
   wheel.add(owner)
   windows.getMatrixAt(i,owner.matrix)
   owner.updateWorldMatrix(true,false)
  }
  return owner
 }
 function cabinPane(parent,i,slot){
  const key=i*10+slot,a=(slot+.5)*PI/5,xx=cos(a),zz=sin(a)
  let pane=panes.get(key)
  if(!pane){
   pane={id:'cabin/'+key,parent,width:2.11*sin(PI/10)*Math.hypot(1.16*zz,xx),height:.86,
    center:new V(),normal:new V(),broken:false,
    shatter(){
     lost.setX(i,lost.getX(i)|(1<<slot));lost.needsUpdate=true
    }}
   panes.set(key,pane)
  }
  pane.center.set(xx*1.219,-1.395,zz*1.052).applyMatrix4(parent.matrixWorld)
  pane.normal.set(xx/1.16,0,zz).transformDirection(parent.matrixWorld)
  return pane
 }
 function visitPanes(cb){
  wheel.updateMatrixWorld(true)
  for(let i=0;i<count;i++){
   const owner=anchor(i)
   for(let j=0;j<10;j++)if(!(lost.getX(i)&(1<<j))){
    const pane=cabinPane(owner,i,j)
    pane.ground=.14;cb(pane)
   }
  }
 }
 function trace(origin,dir,far=120,options={}){
  if(!wheel.visible||!windows.visible||origin.distanceToSquared(center)>(far+24)**2)return null
  caster.set(origin,dir);caster.far=far
  if(caster.ray.distanceSqToPoint(center)>576)return null
  wheel.updateMatrixWorld(true)
  const results=caster.intersectObjects([windows,shells,...steel.filter(o=>o.visible)],false)
  const hit=results.find(h=>{
   if(h.object!==windows)return true
   const slot=paneAt(h.faceIndex)
   return !options.ignoreGlass&&!(lost.getX(h.instanceId)&1<<slot)&&!options.seen?.has(panes.get(h.instanceId*10+slot))
  })
  if(!hit)return null
  const {object,point,distance,face,instanceId:cabin}=hit
  const kind=object===windows?'glass':object.geometry.attributes.coat.getX(face.a)===3?'concrete':'metal'
  const parent=cabin===undefined?object:anchor(cabin)
  const pane=object===windows?cabinPane(parent,cabin,paneAt(hit.faceIndex)):null
  const normal=face.normal.clone().transformDirection(parent.matrixWorld)
  if(normal.dot(dir)>0)normal.negate()
  const p=wheel.worldToLocal(point.clone())
  const ground=abs(p.x)<4.5&&abs(p.z)<2?.918:.137
  const contact={point,normal,parent,pane,material:kind,ground}
  return {kind,cabin,distance,point,pane,contact,apply(id){return g.damage.hit(contact,false,id)}}
 }
 return {trace,visitPanes,follow}
}
export function makeWheel(scene,assets,g){
 const wheel=new T.Group(),rotor=new T.Group()
 wheel.position.set(-447,0,27);wheel.rotation.y=angle;scene.add(wheel)
 rotor.position.y=H;wheel.add(rotor)
 const uniforms={afterdark:{value:0},weathering:{value:assets.slab}}
 const metal=finish(uniforms)
 const legs=new Batch(),bolts=new Batch(),rim=new Batch(),detail=new Batch()
 supports(legs,bolts);structure(rim,detail)
 const base=legs.mesh(metal),nuts=bolts.mesh(metal),ring=rim.mesh(metal),cross=detail.mesh(metal)
 wheel.add(base,nuts);rotor.add(ring,cross)
 nuts.castShadow=cross.castShadow=false
 const body=new Batch(),glass=new Batch()
 pod(body,glass)
 const shells=body.mesh(metal,count),windows=glass.mesh(finish(uniforms,true),count)
 windows.castShadow=false;windows.receiveShadow=false
 for(const o of [shells,windows]){
  o.boundingSphere=new T.Sphere(new V(0,H,0),24)
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);wheel.add(o)
 }
 for(let i=0;i<count;i++)shells.setColorAt(i,new T.Color([0xcf4528,0x15788a,0xf7a634,0x255176,0x2c9480,0xae3744,0xf1e9c9][i%7]))
 const panels=cabinPanels(g,wheel,windows,shells,[base,nuts,ring,cross])
 const glow=lamps(rotor)
 const boxes=[]
 for(const z of [-4.45,4.45])for(const x of [-9.6,9.6])boxes.push({...pierPoint(x,z),w:3.42,d:3.25,h:2.1})
 boxes.push({...pierPoint(0,0),w:9,d:4,h:1.86})
 return {boxes,trace:panels.trace,visitPanes:panels.visitPanes,update(x,z,t,night,wet,preset){
  const d=Math.hypot(x+447,z-27)
  wheel.visible=d<[256,362,480][preset]
  if(!wheel.visible)return
  const a=t*tau/240
  rotor.rotation.z=a;uniforms.afterdark.value=night
  glow(t,night)
  nuts.visible=d<86;cross.visible=d<[64,114,175][preset];windows.visible=d<191
  shells.castShadow=ring.castShadow=d<125
  obj.scale.set(1,1,1)
  for(let i=0;i<count;i++){
   const phase=a+i*step
   obj.position.set(R*cos(phase),H+R*sin(phase),0)
   obj.rotation.set(0,0,(.006+.013*wet)*sin(t*1.36+phase*4.6))
   obj.updateMatrix()
   shells.setMatrixAt(i,obj.matrix);windows.setMatrixAt(i,obj.matrix)
   panels.follow(i,obj.matrix)
  }
  shells.instanceMatrix.needsUpdate=true;windows.instanceMatrix.needsUpdate=true
 }}
}
