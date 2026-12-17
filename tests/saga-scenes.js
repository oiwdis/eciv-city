// Only concatenated into the private QA entrypoint. This fixture positions the
// actor for a shot and rotates the camera. Story transitions and combat outcomes
// still require live keyboard / mouse events and real in-engine simulation.
import {land as sagaLand} from './atlas.js'
testRec.saga=(()=>{
 const p=g.player
 const a=()=>g.saga
 const distance=(x,y)=>Math.hypot(x.x-y.x,x.z-y.z)
 let seats=0
 const point=(x,z)=>({x,z})
 function place(x,z,yaw=0,pitch=.13){
  const y=g.inside?.a.y||0
  Object.assign(p,{x,z,yaw,y,base:y,dy:0,speed:0,vx:0,vz:0,roomBound:!!g.inside})
  Object.assign(g,{yaw,pitch,snap:true})
  cameraUpdate(.03,true)
  seats++
 }
 function face(q,r=1.78,angle=.02,pitch=.18){
  const test=g.inside?g.space.solid:g.solid
  for(let i=0;i<40;i++){
   const yaw=angle+(i%2?-1:1)*Math.ceil(i*.5)*.38,range=i>32?r*.67:r
   const x=q.x+Math.sin(yaw)*range,z=q.z+Math.cos(yaw)*range
   if(test(x,z,.32,(g.inside?.a.y||0)+.18))continue
   if(!g.inside&&!sagaLand(x,z))continue
   if(g.cars.some(c=>c.active&&c.indoorId===g.inside?.b.id&&distance(c,{x,z})<1.3))continue
   let bad=false
   for(let j=.18;j<range-.3;j+=.25){
    if(test(q.x+Math.sin(yaw)*j,q.z+Math.cos(yaw)*j,.062,(g.inside?.a.y||0)+1.44)){bad=true;break}
   }
   if(bad&&i<32)continue
   place(x,z,yaw,pitch)
   return
  }
  place(q.x+Math.sin(angle)*r,q.z+Math.cos(angle)*r,angle,pitch)
 }
 function stage(tag){
  seats=0
  const z=a(),id=Number(tag.split('-')[1])-1
  if(z.active)z.cancel()
  g.actions.cancel();g.space.cancel();g.clearHeat();g.clearTeam();g.ragdolls.clear(p);g.banks.cancel()
  Object.assign(g,{menu:'',entry:null,car:null,job:null,swim:false,death:null,waypoint:null,inbox:null,subtitle:null,loot:null,msgUntil:0,
   hp:100,armor:100,weapon:0,device:0,lastShot:-100,danger:-100,aim:false,fire:false,tap:false,hour:[15.2,16,10.1,16.5,13.7][(id||0)%5]||14.7,forecast:0,weather:0,wet:0,change:g.t+500,
   shake:0,bust:0,fade:0,hitTime:0,actionTime:0,delay:0,reload:0,cut:0,blood:false})
  g.clips[5]=30;g.reserve[5]=180;g.keys.clear()
  if(tag.startsWith('story-')||tag==='side-delivery'||tag==='deposit-loud'){
   const index=tag==='side-delivery'?15:tag==='deposit-loud'?8:id,o=z.stories[index]
   // Independent named reruns can start from the corresponding migrated save.
   if(index<15&&z.done!==index)z.data.chapter=index
   if(tag==='deposit-loud'){
    for(const car of g.cars)if(car.traffic||Math.hypot(car.x-107.9,car.z+169)<5)car.active=false
    g.special('sport',107.9,-169,0,0xe46142)
   }
   face(o,2.43,.46,.09)
  }else if(tag.startsWith('hideout-')){
   const d=z.dens[id]
   face(d.door,1.44,d.b.yaw,.14)
  }else if(tag==='territory-war'){
   const q=z.warPoints[3]
   place(q.x,q.z+14,0,.105)
  }else if(tag==='postcard')face(z.cards[7],2,.3,.27)
  else if(tag.startsWith('street-')){
   place(811,151,0)
   z.event(['street-theft','street-crash','street-directions'].indexOf(tag))
   face(z.eventState.q,2.42,.75,.12)
  }else if(tag==='side-store'){
   const b=g.city.fabric.buildings.find(b=>b.hero==='store')
   face(b.doors[0],1.46,b.yaw,.1)
  }
 }
 function align(key){
  const s=a().sceneState,o=s?.q,k=s?.task?.kind
  if(key==='store'){
   const n=g.inside.room.people.find(b=>b.job==='cashier')
   face(n,2.37,n.yaw+Math.PI,.12)
   return
  }
  if(!o)return
  if(k==='ride'){
   const c=s.ride
   if(c.type==='boat')place(-884,-151.99,0,.18)
   else if(c.type==='airboat')place(-282,1050,Math.PI,.17)
   else face(c,2.18,c.yaw-Math.PI/2,.22)
  }else if(k==='building'||k==='bank')face(o,1.17,o.b.yaw,.09)
  else if(k==='bankFile')face(o,.89,g.inside.b.yaw,.13)
  else if(k==='exit')face(o,.84,g.inside.b.yaw+Math.PI,.11)
  else if(k==='roof')face(o,.86,g.inside.b.yaw,.13)
  else if(k==='escape'||k==='visit')face(o,3.85,.18,.12)
  else if(k==='get'||k==='room'||s.pickup)face(o,2.25,Math.atan2(p.x-o.x,p.z-o.z),.29)
 }
 function look(){
  const s=a().sceneState
  if(!s||s.pickup||!s.guard||g.menu)return
  const n=s.guard.filter(n=>n.hp>0&&n.active).sort((x,y)=>distance(x,p)-distance(y,p))[0]
  if(!n)return
  const d=Math.max(.55,distance(n,p))
  g.yaw=Math.atan2(p.x-n.x,p.z-n.z)+Math.asin(Math.min(.99,.7/d))
  g.pitch=Math.atan2(.26,Math.max(.5,d-.1));g.snap=true;g.look=g.t
  cameraUpdate(.03,true)
 }
 function read(){
  const z=a(),s=z.sceneState,o=s?.q,c=g.car
  return {t:g.t,step:s?.step,progress:s?.progress,kind:s?.task?.kind||s?.kind,title:s?.title,label:s?.label,
   cash:g.money,hp:g.hp,hero:g.hero,stars:g.stars,mood:g.death?.label,report:z.report?.title,reason:z.report?.reason,
   chapter:z.done,menu:g.menu,page:z.panelName,cut:!!z.cinematic,car:c?.type,entry:!!g.entry,ride:s?.ride?.id,
   prompt:g.prompt?.name,alive:s?.guard?.filter(n=>n.hp>0&&n.active).length,pickup:s?.pickup,near:g.near?.id,
   weapon:g.weapon,mag:g.clips[5],reserve:g.reserve[5],reload:g.reload,door:g.inside?.title,travel:!!g.travel,lift:!!g.lift,
   x:p.x,z:p.z,yaw:c?.yaw||g.yaw,speed:c?.speed,gap:o&&distance(p,o),gx:o?.x,gz:o?.z,
   status:g.menu==='saga'&&z.panelName==='complete'?'win':g.menu==='saga'&&z.panelName==='fail'?'loss':'',
   owners:z.data.owners,events:z.data.events,deliveries:z.data.deliveries,notes:z.data.notes,raids:z.data.raided,seats,
   guards:s?.guard?.map(n=>[n.hp,Math.round(n.x*10)/10,Math.round(n.z*10)/10])}
 }
 return {stage,read,align,look}
})()

