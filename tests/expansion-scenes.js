import {districts as regions,route as plan,land as dry} from './atlas.js'
import {launches as berths} from './life.js'
function inspect(){
 const p=g.player,c=g.car
 return {menu:g.menu,guide:g.guide?.step,stars:g.stars,zone:districtAt(p.x,p.z).id,shift:g.hero,swim:g.swim,x:p.x,y:p.y,z:p.z,angle:g.yaw,money:g.money,hp:g.hp,armor:g.armor,device:g.device,garage:g.garage,exp:g.exp,clock:g.t,weather:g.weather,inside:g.inside?.title,goal:g.waypoint,info:g.message,search:g.search,death:!!g.death,flight:g.flight,c:c&&{id:c.id,type:c.type,x:c.x,y:c.y,z:c.z,yaw:c.yaw,v:c.speed,d:c.damage},traffic:g.cars.filter(c=>c.active&&c.traffic).length,police:g.people.filter(n=>n.role==='cop'&&n.active).length,heli:g.heli.visible,blks:g.cars.filter(c=>c.block&&c.active).length,npc:g.people.filter(n=>n.active&&n.model.visible).length,draw:renderer.renderer.info.render}
}
function travelQA(x,z,yaw=0,hour=16.1,pitch=.134){
 if(g.car){g.car.speed=0;g.car=null;g.player.model.visible=true}
 g.guide=null;g.keys.clear();g.aim=g.fire=g.tap=g.swim=g.flight=false;g.menu='';g.death=g.travel=g.entry=g.rest=null;g.toss?.cancel?.()
 g.clearHeat();g.space.cancel();g.actions.cancel()
 Object.assign(g.player,{x,z,yaw,y:0,dy:0,base:0,vx:0,vz:0,speed:0})
 Object.assign(g,{hour,pitch,yaw,snap:true,change:g.t+360,weather:0,forecast:0,wet:0,cyclone:false,waypoint:null})
}
Object.assign(testRec,{supply(){g.money=2500;g.hp=42;g.armor=15},inspect,travel:travelQA,regions,berths,sites(){return [...g.life.homes,...g.life.services]},setup(){
 return {buildings:g.city.fabric.buildings.length,stands:g.actions.points.filter(o=>o.kind==='atm').slice(0,2),cars:g.cars.length,launch:berths.map(([type,x,z])=>[type,x,z,dry(x,z),!!g.solid(x,z,1.3)]),areas:regions.map(d=>[d.name,dry(d.x,d.z),!!g.solid(d.x,d.z,.4)])}
}})
function modelAt(id,x,z,yaw=0){
 const c=g.special(id,x,z,yaw,0x9c3732)
 c.driver=false;c.damage=0;c.locked=false
 return c
}
function QAseat(c){
 g.car=c;g.flight=false;g.swim=false;g.player.model.visible=false
 g.yaw=c.yaw;g.pitch=.163;g.snap=true
 Object.assign(g.player,{x:c.x,z:c.z,yaw:c.yaw})
}
const idle=()=>{g.keys.clear();g.fire=g.tap=g.aim=false}
Object.assign(testRec,{
 ready(){return {entry:!!g.entry,menu:g.menu,dead:!!g.death,shift:g.hero,t:g.t,stars:g.stars,car:g.car?.type}},
 restore(){
  if(recording?.state==='recording')recording.stop();track?.stop()
  if(g.menu==='pause'){g.menu='';g.request()}
  g.ragdolls.clear(g.player)
  g.keys.clear()
 },
 proof(){return {slot:g.weapon,radio:g.station,live:g.sound.station,tactical:g.people.filter(n=>n.active&&n.tactical&&n.model.userData.rig?.response?.visible).length,hp:g.hp,stars:g.stars,balance:g.bank,hide:g.search,active:g.saga.active,gps:g.waypoint,job:g.job?.step,message:g.message,prompt:g.prompt?.name,name:g.near?.id,car:g.car?.id,menu:g.menu,money:g.money,driver:g.player.model.visible,role:g.hero,shot:g.stars,jumps:g.jumps,inside:g.inside?.title,food:g.hp,doors:g.city.fabric.buildings.length}},
 service(id){
  if(id==='radio'){
   travelQA(-196.8,290,0,17.2);QAseat(modelAt('sever',-196.85,290));g.station=1;return
  }
  if(id==='bystanders'){
   travelQA(-422,148,.04,16.955,.067)
   const cast=g.people.filter(n=>n.pool&&!n.saga&&n.role==='civilian'&&n.i%8===1)
   for(const [i,n] of cast.entries()){
    const x=-425+i*1.74,z=135-i*.74
    Object.assign(n,{x,z,y:0,hp:75,active:true,behavior:'idle',season:-1,yaw:Math.PI,course:null,panic:0,down:0,driver:false,dead:0,fight:false,angryUntil:0,scaredUntil:0})
   }
   return
  }
  if(id==='swim'){travelQA(-487,192,1.45,16.28,.119);return}
  if(id==='nightstorm'){travelQA(-410.6,128,-.038,21.4,.129);g.weather=g.forecast=g.wet=1;g.cyclone=true;return}
  if(id==='crowd'){
   travelQA(-421,151,.147,17.1)
   for(const [i,n] of g.people.filter(q=>q.pool&&!q.saga&&!q.beat&&q.role==='civilian').entries()){
    const x=-425+(i%5)*2.3,z=145-Math.floor(i/5)*4.7
    if(!g.solid(x,z,.4))Object.assign(n,{x,z,y:0,hp:75,active:true,behavior:['phone','run','talk','stretch','walk'][i%5],yaw:i%3?0:Math.PI,course:null,panic:0,down:0})
   }
   return
  }
  if(id==='cashpoint'||id==='vendor'){
   const a=id==='cashpoint'?g.actions.points.find(q=>q.kind==='atm'):g.life.stands[0]
   travelQA(a.x-1.06,a.z,-Math.PI/2)
   g.money=540;g.bank=120;g.hp=39;return
  }
  if(id==='pursuit'){
   // Use the outside lane of the northbound crossing. Keep the
   // dispatch, traffic, impact and search systems active throughout.
   travelQA(107.9,-169,0,19.9)
   QAseat(modelAt('sever',107.9,-169));g.hp=g.armor=100
   return
  }
  if(id==='stunt'){
   travelQA(596,396,0)
   QAseat(modelAt('sever',596,396))
   return
  }
  if(id==='storage'||id==='policeStation'||id==='hospital'){
   const h=id==='storage'?g.city.fabric.buildings.find(b=>b.site==='coralHome'):g.city.fabric.buildings.find(b=>b.site===id)
   const d=h.doors[0],q=h.world(h.local(d).x,h.d/2+1.6)
   travelQA(q.x,q.z,h.yaw);return
  }
  if(id==='race'||id==='taxi'){
   const race=id==='race'
   const x=race?-396.81:203.15,z=race?77:-30
   travelQA(x,z,0);QAseat(modelAt(race?'sport':'toll',x,z));g.offer=g.crew.people[race?6:8];g.crew.accept()
   if(!g.job)throw Error('Side contract unavailable')
   return
  }
 },
 nextLeg(){
  const a=g.job?.goal,c=g.car
  if(!a||!c)return
  const side=a.x===-400?3.1:-3.1
  Object.assign(c,{x:a.x+side,z:a.z+23,yaw:0,speed:0,steer:0,side:0})
  Object.assign(g.player,{x:c.x,z:c.z,yaw:0});g.yaw=0;g.snap=true
 },
 noise(){g.danger=g.t},
 crowd(){return g.people.filter(n=>n.pool&&n.role==='civilian'&&n.i%8===1&&n.active&&n.model.visible&&Math.hypot(n.x-g.player.x,n.z-g.player.z)<25).map(n=>[n.shift,!!n.model.userData.filming,n.i])},
 alert(){g.alert(5)},
 swim(){return g.swim},
 cinema(id,x,z,yaw,hour,pitch,grade=2){
  travelQA(x,z,yaw,hour,pitch)
  g.grade=grade;g.resize();g.msgUntil=0;g.startedAt=-31;g.inbox=null
  g.hp=100;g.armor=65
  return [id,!!g.solid(x,z,.31),dry(x,z),districtAt(x,z).id]
 },
 look(yaw,pitch){g.yaw=yaw;g.pitch=pitch;g.snap=true}
})
// Export an uncropped print with the exact same topology as navigation.
import {basemap as roadPrint} from './chart.js'
import {sites as oldPlaces} from './jobs.js'
testRec.exportMap=()=>{
 const print=roadPrint(g.city),c=print.getContext('2d')
 const yellow='#ffd079',cream='#fff6dd',ice='#98f1de',navy='#041721'
 c.textBaseline='middle'
 const type=(s,x,y,size=22,ink=cream,align='left',weight=700)=>{
  c.textAlign=align;c.font=weight+' '+size+'px Arial';c.fillStyle=ink;c.fillText(s,x,y)
 }
 const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
 const dot=(x,y,r,ink)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=ink;c.fill()}
 const mark=(x,z,symbol,fill=ice)=>{
  dot(x,z,19,navy);dot(x,z,16,fill);type(symbol,x,z+1,22,navy,'center',900)
 }
 function line(x,y,a,b,width=2,color=ice){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
 }
 c.setTransform(1,0,0,1,1536,1536)
 box(-1536,-1536,3072,186,navy);box(-1536,1334,3072,202,navy)
 type('ECIV CITY',-1448,-1442,88,cream,'left',900)
 type('COASTAL STATE     /     ROAD ATLAS',1452,-1440,31,ice,'right',800)
 const positions=[[52,-490],[-531,76],[-964,562],[-329,1213],[656,-486],[792,1250],[787,453],[-554,-1139],[669,-1147]]
 for(const [i,d] of regions.entries()){
  const [x,y]=positions[i],label=d.name.toUpperCase()
  type('',0,0,26);const w=c.measureText(label).width+95
  box(x-w/2,y-23,w,46,navy);box(x-w/2,y-23,56,46,ice)
  type(String(i+1).padStart(2,'0'),x-w/2+28,y,23,navy,'center',900)
  type(label,x+27,y,26,cream,'center',800)
 }
 for(const q of [...oldPlaces.slice(1),...g.life.icons])mark(q.x,q.z,q.symbol)
 for(const [id,x,z] of berths)mark(x,z,id==='plane'?'✈':id==='heli'?'✣':'B',yellow)
 for(const q of g.crew.branches)mark(q.x,q.z,'$',yellow)
 mark(g.actions.ticket.x,g.actions.ticket.z,'W',yellow)
 const sites=[['Driftlight Marina',-813,-184],['Suncord Oval',-800,-1072],['Crest Court',-369,-834],['Nightglass',634,133],['Sunseed Academy',663,-375],['Crescent Walk',985,-146],['Rail yard',1144,754],['Tidewater Pier',-600,16],['Runway',1057,-786],['Pump house',-218,828]]
 for(const [s,x,y] of sites){
  type('',0,0,19);const w=c.measureText(s).width+20
  box(x-w/2,y-15,w,30,'#072130df');type(s,x,y,19,cream,'center')
 }
 for(const [i,s] of ['L U M A    S O U N D','T H E    N A R R O W S','M A R I S    B A Y'].entries()){
  const [x,y]=[[-1025,-542],[-694,1121],[0,525]][i]
  type(s,x,y,18,'#81bed1','center')
 }
 type('N',1385,-1166,32,cream,'center',900)
 line(1385,-1128,1385,-1023,6,cream);line(1385,-1130,1367,-1074,6,cream);line(1385,-1130,1403,-1074,6,cream)
 const key=[['H','Home'],['D','Dealer'],['G','Garage'],['V','Style'],['S','Food'],['+','Supply'],['$','Bank'],['B','Marina'],['W','Wheel'],['P','Station'],['✚','Clinic']]
 for(const [i,[k,label]] of key.entries()){
  const x=-1423+i*218,y=1411
  mark(x,y,k,['$','B','W'].includes(k)?yellow:ice)
  type(label,x+34,y,23)
 }
 type('A — Z     /     NINE DISTRICTS     •     630 ROAD SEGMENTS     •     7.2 KM OUTER CIRCUIT',-1443,1480,17,'#8eb5ba')
 const l=930
 for(let i=0;i<5;i++)box(l+i*100,1423,100,11,i%2?ice:cream)
 for(const i of [0,250,500])type(i+' m',l+i,1466,20,cream,i===0?'left':i===500?'right':'center')
 return print.toDataURL('image/png').split(',')[1]
}
