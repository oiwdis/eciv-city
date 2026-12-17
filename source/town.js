import * as T from './three.module.min.js'
import {districts,land,roadAt} from './atlas.js'
import {fleet} from './motors.js'
const {sin,cos,max,min,hypot,PI}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
function pet(){
 const root=new T.Group(),body=new T.Group(),feet=[]
 root.add(body)
 const coat=new T.MeshStandardMaterial({color:0xa56232,roughness:.98}),bib=new T.MeshStandardMaterial({color:0xe9ce99}),dark=new T.MeshStandardMaterial({color:0x35241e})
 const ball=new T.SphereGeometry(1,10,7)
 function part(x,y,z,w,h,d,mat=coat){
  const o=new T.Mesh(ball,mat)
  o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=true;body.add(o)
  return o
 }
 part(0,.356,.03,.14,.16,.316);part(0,.46,-.156,.125,.166,.144,bib)
 part(0,.581,-.223,.139,.145,.144)
 part(0,.537,-.351,.075,.065,.112,bib);part(0,.582,-.428,.052,.032,.036,dark)
 const tail=part(0,.482,.367,.041,.044,.178,bib);tail.rotation.x=-.9
 for(const s of [-1,1]){
  part(s*.072,.619,-.341,.016,.017,.012,dark)
  part(s*.12,.665,-.202,.048,.107,.057,dark).rotation.z=-s*.44
  for(const d of [-1,1])feet.push(part(s*.082,.185,d*.19,.048,.179,.053))
 }
 root.visible=false
 return {root,walk(t,k){
  body.position.y=.012*sin(t*2)*k;tail.rotation.y=.44*sin(t*1.17)
  feet.forEach((f,i)=>{const a=sin(t+i*PI+(i>1?PI:0))*k;f.rotation.x=.44*a;f.position.z=(i%2?.18:-.16)-a*.09;f.position.y=.19-.018*a*a})
 }}
}
function kiosk(){
 const group=new T.Group(),temp=new T.Object3D(),bins=new Map()
 function put(shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
  temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz);temp.scale.set(w,h,d);temp.updateMatrix()
  if(!bins.has(shape))bins.set(shape,[])
  bins.get(shape).push([temp.matrix.clone(),new T.Color(color)])
 }
 const block=(...args)=>put('box',...args)
 const trim=(...args)=>put('steel',...args)
 const citrus=(...args)=>put('fruit',...args)
 const steel=0xbac3c3,base=0x036962,paint=0x009b8a,paper=0xfff2d5,orange=0xf15b39
 // Enamel steel box, rolled edge and paneled sides.
 block(0,.636,0,.771,.607,1.69,base)
 trim(0,.932,0,.851,.089,1.762,steel)
 trim(0,.333,0,.79,.05,1.709,0x727874)
 for(const i of [-1,1]){
  for(let j=-8;j<=8;j++)block(i*.387,.636,j*.095,.012,.52,.091,paint)
  for(const j of [-1,1]){
   trim(i*.38,.636,j*.83,.034,.56,.029,steel)
   trim(i*.25,1.61,j*.753,.029,1.28,.029,steel)
   for(let k=0;k<3;k++)trim(i*.397,.39+k*.248,j*.818,.008,.016,.017,0xe1dbbd)
   const wheel=(x,r,w,c)=>put('wheel',i*x,.227,j*.55,r,w,r,c,0,0,PI/2)
   wheel(.383,.225,.099,0x262528);wheel(.44,.153,.017,0xbfc7bf)
   wheel(.451,.111,.009,0x505d60);wheel(.46,.067,.029,0xe0cf94)
   for(let k=0;k<5;k++)citrus(i*.468,.227+.085*cos(k*1.2566),j*.55+.085*sin(k*1.2566),.013,.015,.015,steel)
  }
  trim(0,2.158,i*.753,.97,.043,.054,steel)
 }
 // Sloped striped awning with a scalloped valance.
 for(let i=-7;i<=7;i++){
  const color=i%2?orange:paper
  for(const s of [-1,1]){
   block(.329*s,2.242,i*.134,.698,.042,.134,color,0,0,-s*.292)
   block(.652*s,2.092,i*.134,.024,.13,.134,color)
   put('wheel',.652*s,2.027,i*.134,.067,.024,.067,color,0,0,PI/2)
  }
 }
 // Produce in a wood crate, stacked cups, bottled drinks and napkins.
 block(-.126,1.029,-.386,.41,.094,.726,0xb16c37)
 for(const s of [-1,1])block(-.126+s*.2,1.063,-.386,.025,.13,.721,0xd79957)
 for(let j=0;j<5;j++)for(let k=0;k<3;k++){
  const t=j*3+k
  citrus(-.25+.12*k,1.133+.016*sin(t),-.65+.13*j,.069,.071,.065,[0xe6bc32,0xf79416,0x87a726][t%3])
 }
 for(let i=0;i<4;i++){
  put('wheel',-.17,1.102,.17+.112*i,.047,.239,.047,[0x9db34e,0xff7927,0xb32d37,0xfbb52b][i])
  put('wheel',-.17,1.233,.17+.112*i,.024,.044,.024,paper)
  put('wheel',-.17,1.111,.17+.112*i,.049,.087,.049,paper)
 }
 for(let i=0;i<6;i++)put('wheel',.104,1.045+i*.019,.55,.054,.128,.054,i%2?0xf9f1db:0xb5b4ab)
 trim(.139,1.082,.044,.156,.186,.234,steel)
 block(.139,1.2,.044,.062,.067,.135,paper)
 const art=document.createElement('canvas')
 art.width=768;art.height=192
 const c=art.getContext('2d')
 c.fillStyle='#073937';c.fillRect(0,0,768,192)
 c.strokeStyle='#ffe198';c.lineWidth=5;c.strokeRect(7,7,754,178)
 c.textAlign='center';c.fillStyle='#fff7da';c.font='italic 900 99px Georgia';c.fillText('Jetty Lunch',303,111)
 c.font='bold 29px Arial';c.fillStyle='#fed87f';c.fillText('G U A V A    •    C I T R U S    •    I C E',296,158)
 c.fillStyle='#ee633f';c.beginPath();c.arc(666,96,76,0,6.29);c.fill()
 c.fillStyle='#fff8d7';c.font='900 75px Arial';c.fillText('$8',666,121)
 const face=new T.CanvasTexture(art);face.colorSpace=T.SRGBColorSpace
 const label=new T.Mesh(new T.PlaneGeometry(1.41,.3525),new T.MeshStandardMaterial({map:face,roughness:.56,emissiveMap:face,emissive:0x4f452e}))
 label.position.set(-.402,.637,0);label.rotation.y=-PI/2;group.add(label)
 for(const [shape,parts] of bins){
  const geo=shape==='wheel'?new T.CylinderGeometry(1,1,1,18):shape==='fruit'?new T.SphereGeometry(1,10,7):new T.BoxGeometry(1,1,1)
  const mat=new T.MeshStandardMaterial({roughness:shape==='steel'?.34:.68,metalness:shape==='steel'?.79:.07})
  const mesh=new T.InstancedMesh(geo,mat,parts.length)
  for(const [i,[matrix,color]] of parts.entries()){mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)}
  mesh.receiveShadow=mesh.castShadow=true;group.add(mesh)
 }
 return group
}
export function makeTown(g,icons){
 const p=g.player,dog=pet(),cart=kiosk(),stands=[],atms=g.actions.points.filter(q=>q.kind==='atm')
 for(const d of districts){
  const a=roadAt(d.x,d.z,true)
  for(const k of [22,34,-18,-31,43,64,-62]){
   const x=a.x+10.67,z=a.z+k
   if(!land(x,z)||g.solid(x,z,1.05)||g.solid(x+1,z,.48))continue
   const clerk=g.makeContact(null,x+.96,z,PI/2)
   clerk.job='Street vendor'
   g.indexBoxes?.([{x,z,w:.81,d:1.77,h:1.08,material:'metal'}])
   stands.push({x,z,clerk,kind:'vendor',name:'Jetty cart'});break
  }
 }
 const garage=fleet.filter(m=>!m.air&&!m.water&&m.type!=='cruiser')
 for(const [i,d] of districts.entries())if(i>=2){
  for(const [j,k] of [-62,-41,-22,18,44,71].entries()){
   const a=roadAt(d.x,d.z+k,true),s=j%2===0?1:-1,x=a.x+6.85*s,z=a.z
   if(!land(x,z)||Math.abs(z-Math.round(z/100)*100)<14||g.solid(x,z,2)||g.cars.some(c=>distance(c,{x,z})<5))continue
   const lot={keys:['sport','sever','pip'],country:['pickup','truck','sprig'],port:['truck','porter','van'],rough:['suv','weald','bike'],airport:['van','toll','ambulance']}[d.id]
   const c=g.spawn(lot&&j%2?lot[(j-1)/2]:garage[(i*6+j)%garage.length].id,x,z,s>0?0:PI)
   c.locked=j%3===0
  }
 }
 const nearest=arr=>arr.reduce((best,a)=>!best||distance(p,a)<distance(p,best)?a:best,null)
 const fog=new T.Mesh(new T.ConeGeometry(1,1,30,1,true),new T.MeshBasicMaterial({color:0xf4f2cd,transparent:true,opacity:.022,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}))
 // A softly attenuated contact pool keeps the road markings readable.
 const beamData=new Uint8Array(96*96)
 for(let i=0;i<beamData.length;i++){
  const r=hypot(i%96-47.5,Math.floor(i/96)-47.5)/48
  beamData[i]=Math.round(255*max(0,1-r*r)**2*(.78+.22*Math.exp(-r*r*26)))
 }
 const falloff=new T.DataTexture(beamData,96,96,T.RedFormat)
 falloff.minFilter=falloff.magFilter=T.LinearFilter;falloff.needsUpdate=true
 const spot=new T.Mesh(new T.CircleGeometry(1,32),new T.ShaderMaterial({uniforms:{glow:{value:falloff},strength:{value:0}},
  vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D glow;uniform float strength;varying vec2 tex;void main(){float a=texture2D(glow,tex).r;gl_FragColor=vec4(.97,.87,.6,a*strength);}',
  transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 spot.rotation.x=-PI/2
 spot.visible=fog.visible=cart.visible=false
 const axis=new T.Vector3(0,1,0),up=new T.Vector3()
 g.scene.add(fog,spot,cart,dog.root)
 let owner=null
 function update(dt){
  const v=nearest(stands)
  cart.visible=!g.inside&&v&&distance(v,p)<74
  if(cart.visible)cart.position.set(v.x,.095,v.z)
  if(!owner||!owner.active||owner.hp<=0||owner.saga||distance(owner,p)>55){
   owner=g.people.find(n=>n.active&&n.role==='civilian'&&!n.guest&&!n.saga&&n.hp>0&&n.i%4===1&&distance(n,p)<42)
  }
  dog.root.visible=false
  if(owner&&!g.inside){
   const n=owner,x=n.x+.78*cos(n.yaw)+.28*sin(n.yaw),z=n.z-.78*sin(n.yaw)+.28*cos(n.yaw)
   if(land(x,z)&&!g.solid(x,z,.35)&&!g.cars.some(c=>c.active&&distance(c,{x,z})<2.54)){
    const r=dog.root;r.visible=true
    r.position.set(x,max(n.y,.084),z);r.rotation.y=n.yaw
    dog.walk(g.t*10,min(1,Math.abs(n.speed||0)*.7))
   }
  }
  spot.visible=fog.visible=g.heli.visible&&!g.inside
  if(fog.visible){
   const at=g.heli.position
   spot.position.set(g.last.x+3.5*sin(g.t*1.4),.175,g.last.z+3.5*cos(g.t*.93))
   up.subVectors(at,spot.position)
   fog.position.lerpVectors(spot.position,at,.5)
   fog.scale.set(3.81,up.length(),3.81)
   fog.quaternion.setFromUnitVectors(axis,up.normalize())
   spot.scale.set(4.68,4.68,1);spot.material.uniforms.strength.value=.067+.22*g.night
  }
 }
 return {stands,update,nearby(offer){const v=nearest(stands);if(v&&v.clerk.hp>0&&!(v.clerk.down>0))offer(v,-.93)},vendor:()=>nearest(stands)||icons.at(-2),atm:()=>({...nearest(atms)||icons[0],name:'Cash point'})}
}
