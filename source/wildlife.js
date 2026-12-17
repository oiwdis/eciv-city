import * as T from './three.module.min.js'
import {districtAt,parcel,roads,roadUnder} from './atlas.js'
import {blockedCar,recordKill,sweep} from './contacts.js'
import {street} from './ground.js'

const {abs,atan2,cos,hypot,max,min,sin,PI}=Math
const capacity=36
const tau=2*PI

// Fixed feeding spots keep the same flocks along a route without changing
// the city's traffic or mission random sequence.
function feedingSpots(){
 const spots=[]
 let seed=1871
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 function add(x,z,kind){
  const district=districtAt(x,z).id
  if(!kind){
   if(['country','suburbs','swamp'].includes(district))kind='rabbit'
   else if(['keys','port'].includes(district)||x< -422)kind='gull'
   else kind='pigeon'
  }
  spots.push({x,z,kind,phase:random()*tau,next:0})
 }
 add(-393.6,141,'pigeon')
 add(-401.8,127,'pigeon')
 for(const [x,z,u,v,type] of roads){
  if(type==='bridge'||type==='highway')continue
  for(const along of [25,75]){
   const across=(random()<.5?-1:1)*(random()<.52?3.15:8.65)
   const distance=along+random()*18-9
   add(x+(x===u?across:distance),z+(z===v?across:distance))
  }
 }
 for(let x=-1160;x<1220;x+=54)for(let z=-1190;z<1190;z+=54){
  if(parcel(x,z)&&!roadUnder(x,z,15))add(x,z)
 }
 return spots
}

export function makeWildlife(g){
 const spots=feedingSpots(),animals=[]
 const mesh=new T.InstancedMesh(new T.SphereGeometry(1,9,6),
  new T.MeshStandardMaterial({roughness:.79}),capacity*24)
 mesh.name='Street wildlife'
 mesh.frustumCulled=false
 mesh.castShadow=mesh.receiveShadow=true
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.visible=false
 g.scene.add(mesh)

 function open(x,z){
  return parcel(x,z)&&!g.solid(x,z,.25,.18)&&!blockedCar(g,x,z)
 }
 let nextScan=0
 function populate(){
  const p=g.player
  for(const spot of spots){
   if(animals.length>=capacity)break
   if(spot.next>g.t||abs(spot.x-p.x)>66||abs(spot.z-p.z)>66)continue
   const distance=hypot(spot.x-p.x,spot.z-p.z)
   if(distance>66||distance<4||spot.next&&distance<26)continue
   const count=spot.kind==='rabbit'?2:4,start=animals.length
   for(let i=0;i<count&&animals.length<capacity;i++){
    const phase=spot.phase+i*2.4
    const x=spot.x+sin(phase)*i*.54,z=spot.z+cos(phase)*i*.54
    if(!open(x,z))continue
    animals.push({kind:spot.kind,x,z,y:street(x,z),yaw:phase,phase,walk:0,lift:0,spot})
   }
   spot.next=animals.length>start?Infinity:g.t+6
  }
 }
 function kill(n,byPlayer){
  if(n.deadAt!=null)return
  n.deadAt=g.t
  if(byPlayer){
   recordKill(g,'animals')
   g.sound.fx('hit',.36)
  }
 }
 function flee(n,from){
  if(n.fleeAt!=null)return
  n.fleeAt=g.t+.15+.1*abs(sin(n.phase))
  n.yaw=atan2(from.x-n.x,from.z-n.z)+.45*sin(n.phase)
 }
 function impact(c,dx,dz,speed){
  for(const n of animals){
   if(n.deadAt!=null||n.lift>.55||abs(c.x-n.x)>9||abs(c.z-n.z)>9)continue
   if(speed>1.5&&sweep(c,n,dx,dz))kill(n,c===g.car)
   else if(hypot(c.x-n.x,c.z-n.z)<6.5)flee(n,c)
  }
 }
 function update(dt){
  const p=g.player
  if(g.t>=nextScan&&!g.inside&&p.y<20){
   populate()
   nextScan=g.t+.5
  }
  for(let i=animals.length-1;i>=0;i--){
   const n=animals[i],distance=hypot(n.x-p.x,n.z-p.z)
   const rabbit=n.kind==='rabbit'
   const fleeing=n.fleeAt==null?0:g.t-n.fleeAt
   if(distance>83||n.deadAt!=null&&g.t-n.deadAt>5||fleeing>5){
    animals.splice(i,1)
    if(!animals.some(other=>other.spot===n.spot))n.spot.next=g.t+24
    continue
   }
   if(n.deadAt!=null){
    n.lift=max(0,n.lift-9.81*(g.t-n.deadAt)*dt)
    n.y=street(n.x,n.z)+n.lift
    continue
   }
   if(!g.car&&!g.inside&&p.y<2&&distance<(rabbit?5:3))flee(n,p)
   const step=g.t*1.6+n.phase
   let speed=0
   if(fleeing>0){
    speed=rabbit?4.7:5.9
    if(!rabbit)n.lift=fleeing*3.55
   }else if(n.fleeAt==null&&sin(step)>.24){
    speed=rabbit?.72:.43
    n.yaw+=sin(step*.41)*dt
   }
   n.walk=speed
   if(speed){
    const x=n.x-sin(n.yaw)*speed*dt,z=n.z-cos(n.yaw)*speed*dt
    const clear=n.lift>.55?!g.solid(x,z,.24,n.lift):open(x,z)
    if(clear){n.x=x;n.z=z}
    else n.yaw+=PI*.61
   }
   n.y=street(n.x,n.z)+n.lift
  }
 }

 const point=new T.Vector3(),sphere=new T.Sphere(),ray=new T.Ray()
 function trace(origin,dir,limit){
  ray.set(origin,dir)
  let best=null
  for(const n of animals){
   if(n.deadAt!=null)continue
   sphere.center.set(n.x,n.y+.19,n.z)
   sphere.radius=n.kind==='pigeon'?.16:.22
   if(!ray.intersectSphere(sphere,point))continue
   const distance=origin.distanceTo(point)
   if(distance>=limit)continue
   limit=distance
   best={distance,point:point.clone(),apply:()=>kill(n,true)}
  }
  return best
 }

 const pose=new T.Object3D(),color=new T.Color()
 function draw(){
  let index=0
  for(const n of animals){
   const rabbit=n.kind==='rabbit',gull=n.kind==='gull',dead=n.deadAt!=null
   const t=g.t+n.phase,s=sin(n.yaw),c=cos(n.yaw)
   const scale=gull?1.38:1
   const stride=dead||!n.walk?0:sin(t*(n.walk>1?23:14))
   const hop=rabbit?abs(stride)*(n.walk>1?.135:.046):0
   const settle=dead?min(1,(g.t-n.deadAt)*6):0
   function part(x,y,z,w,h,d,tint,pitch=0,roll=0){
    pose.position.set(n.x+scale*(x*c+z*s),n.y+hop+scale*y*(1-.73*settle),n.z+scale*(z*c-x*s))
    pose.rotation.set(pitch,n.yaw,roll,'YXZ')
    pose.scale.set(w*scale,h*scale*(1-.48*settle),d*scale)
    pose.updateMatrix()
    mesh.setMatrixAt(index,pose.matrix)
    mesh.setColorAt(index++,color.set(tint))
   }
   if(rabbit){
    const fur=sin(n.phase)>0?0x977455:0x776251
    part(0,.175,.04,.133,.147,.221,fur)
    part(0,.275,-.15,.104,.111,.117,fur)
    part(0,.246,-.228,.071,.052,.058,0xd9be9b)
    part(0,.263,-.282,.024,.019,.017,0x372a28)
    part(0,.213,.251,.064,.069,.071,0xf3e5cd)
    for(const side of [-1,1]){
     part(side*.051,.427,-.11,.037,.137,.038,fur,.26,side*-.18)
     part(side*.051,.43,-.139,.021,.108,.012,0xcb9582,.26,side*-.18)
     part(side*.082,.295,-.208,.018,.02,.017,0x151111)
     part(side*.09,.128,.122,.075,.119,.113,fur)
     part(side*.097,.04,.069-stride*.075,.048,.038,.113,fur)
     part(side*.064,.063,-.099+stride*.055,.036,.064,.048,0xd3b28d,.38)
    }
    continue
   }
   const flying=n.lift>0&&!dead
   const peck=dead||n.walk?0:max(0,sin(t*4.2))**5
   const head=.312-.19*peck,front=-.107-.122*peck-.013*stride
   const breast=gull?0xf3f1e7:0x828a9d,neck=gull?breast:0x325c60
   const wing=gull?0xbac3c9:sin(n.phase)>0?0x979fad:0x626b7d
   const feet=gull?0xe99c35:0xbc554e
   part(0,.161,0,.096,.107,.18,breast,.16)
   part(0,.146,.194,.075,.024,.119,0x374252,.09)
   part(0,(head+.17)*.5,front*.74,.073,.104,.074,neck,-.2-peck*1.2)
   part(0,head,front,.065,.066,.074,gull?breast:0x465166)
   part(0,head-.014,front-.084,.025,.018,gull?.061:.038,gull?feet:0x393444,-.18)
   for(const side of [-1,1]){
    part(side*.055,head+.006,front-.029,.012,.013,.012,0xe8a040)
    part(side*.063,head+.006,front-.029,.008,.009,.008,0x141516)
    if(flying){
     const flap=sin(t*24)*.88
     for(const j of [1,2]){
      const reach=j===1?.104:.302
      part(side*(.055+reach*cos(flap)),.202+reach*sin(flap),j*.04,.128,.025,.093,j===1?wing:0x343948,0,side*flap)
     }
    }else{
     part(side*.072,.165,.051,.046,.076,.155,wing,-.14)
     for(const z of [.087,.132])part(side*.105,.167,z,.009,.062,.013,0x33394a,.36)
     part(side*.035,.051,side*stride*.043,.009,.047,.009,feet)
     part(side*.035,.012,side*stride*.043-.018,.017,.009,.033,feet)
    }
   }
  }
  mesh.count=index
  mesh.visible=index>0
  if(index){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
 return {animals,update,draw,impact,trace}
}
