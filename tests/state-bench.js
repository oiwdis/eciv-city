// This file is only appended to the temporary measurements bundle.
import {districts as benchDistricts} from './atlas.js'
import {rasterSize as sceneDimensions} from './light.js'
const benchPoints=[
 [10.73,31,.085,15],[-409.85,103,-.112,16.35],[-889.81,-267,.077,17.34],
 [-310.4,916,3.14,14.96],[789.67,-162,.04,16.33],[710.6,881,3.12,16],
 [810.2,228,.085,18.08],[10.39,-861,.085,15.7],[810.5,-878,-1.5,17.2]
]
function diagnose(){
 const p=g.player
 return {x:p.x,z:p.z,t:g.t,life:g.hp,weather:g.weather,hour:g.hour,grade:g.grade,menu:g.menu,stars:g.stars,
  heli:g.heli.visible,stops:g.cars.filter(q=>q.active&&q.block).length,car:g.car?.id,gang:g.saga.sceneState?.guard?.filter(n=>n.active&&n.hp>0).length,
  near:g.people.filter(n=>n.active&&n.model.visible&&Math.hypot(n.x-p.x,n.z-p.z)<45).length,
  inside:!!g.inside,preload:g.space.loaded?.b.id,traffic:g.cars.filter(q=>q.active&&q.traffic).length,stream:g.city.region.stats(),position:[camera.position.x,camera.position.y,camera.position.z],raster:sceneDimensions(g.grade,innerWidth,innerHeight,devicePixelRatio,g.scale)}
}
function choosePoint(id,grade){
 const p=g.player
 if(g.saga.active)g.saga.cancel()
 if(g.car){g.car.active=false;g.car.speed=0;g.car=null}
 if(g.death)throw Error('Death before measurement')
 if(g.menu||g.grade!==grade){g.menu='';g.grade=grade;g.resize()}
 g.ragdolls.clear(p);g.clearHeat();g.keys.clear();g.space.cancel()
 Object.assign(g,{hp:100,armor:100,entry:null,forecast:0,weather:0,wet:0,cyclone:false,change:g.t+120,swim:false,flight:false,snap:true,pitch:.131})
 let [x,z,yaw,hour]=benchPoints[id]||benchPoints[1]
 if(id===9){
  x=-196.85;z=290;yaw=0;hour=19.6
  const c=g.spawn('sever',x,z,0)
  Object.assign(g,{car:c})
  c.reserved=true;g.alert(5,{x,z})
 }else if(id===10){
  const w=g.saga.warPoints[3]
  x=w.x;z=w.z+10;yaw=0;hour=15.6
 }else if(id===11){
  g.forecast=g.weather=g.wet=1;g.cyclone=true;hour=22.4
 }else if(id===12){
  x=-422;z=149;yaw=.07;hour=17.36
 }
 if(id<9&&g.solid(x,z,.33)){
  for(let i=1;i<36;i++)if(!g.solid(x,z+i*.55,.35)){z+=i*.55;break}
 }
 Object.assign(g,{yaw,hour})
 Object.assign(p,{x,z,yaw,y:0,base:0,dy:0,vx:0,vz:0,speed:0})
 p.model.visible=!g.car
 if(id===10)g.saga.startWar(3,1)
 if(id===12)for(const [i,n] of g.people.filter(q=>q.pool&&!q.saga&&!q.beat&&q.role==='civilian').entries()){
  const a=x+(i%5)*2.26-4.3,b=z-Math.floor(i/5)*4.94-5.2
  if(g.solid(a,b,.32))continue
  Object.assign(n,{x:a,y:0,z:b,hp:80,active:true,behavior:['phone','run','talk','stretch','walk'][i%5],yaw:i%3?0:Math.PI,course:null,panic:0,down:0})
 }
 cameraUpdate(.05,true)
}
globalThis.bench={choosePoint,diagnose,names:[...benchDistricts.map(d=>d.name),'Five stars','Gang war','Hurricane night','Boardwalk crowd']}
