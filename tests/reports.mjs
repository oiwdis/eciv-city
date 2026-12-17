// Run directly with Node. The production graph has no import of this file.
import assert from 'node:assert/strict'
import {PerspectiveCamera,Group,Vector3} from '../source/three.module.min.js'
import {advanceReport,installReports,entry,course,hidden,clearMemory,searchTimer} from '../source/reports.js'
import {updateWorld,dist,line} from '../source/world.js'
import {beginCars,wallContact} from '../source/contacts.js'
import {streetLife} from '../source/streetlife.js'
let passed=0
function check(title,test){
 test()
 console.log('PASS',title)
 passed++
}
function makeActor(x,z,role='civilian'){
 const model=new Group()
 model.userData.pose=()=>{}
 return {x,y:0,z,role,hp:75,active:true,model,cd:1,panic:0,hit:0,down:0,anim:'idle',time:0,speed:0,yaw:0,i:7,guest:true,behavior:'idle'}
}
function fixture(){
 const camera=new PerspectiveCamera(65,16/9,.09,1000)
 const g={camera,player:{x:0,y:0,z:43},people:[],cars:[],items:[],keys:new Set(),t:1,frame:1,yaw:0,stars:0,heat:0,grade:1,night:0,
  dispatch:0,since:0,bust:0,search:0,radius:68,los:()=>true,solid:()=>false,passenger:makeActor(0,0),cases:{},heli:new Group(),
  ragdolls:{has:()=>false,clear(){}},sound:{fx(){}},auto:{reset(){},update(){},collide(){return false}},
  notify(){},enemy(x,z){this.arrival={x,z}},clearHeat(){this.stars=this.heat=this.search=0}}
 g.heli.visible=false
 g.heli.userData.drive=()=>{}
 g.orient=yaw=>{
  g.yaw=yaw;camera.position.set(g.player.x+5*Math.sin(yaw),2,g.player.z+5*Math.cos(yaw))
  camera.rotation.set(0,yaw,0,'YXZ');camera.updateMatrixWorld()
 }
 g.orient(0)
 installReports(g)
 return g
}
check('unseen event does not dispatch police or add stars',()=>{
 const g=fixture()
 assert.equal(g.crime(2),'unseen')
 assert(g.unseenUntil>g.t)
 for(let i=0;i<600;i++){g.t+=.02;updateWorld(g,.02)}
 assert(!g.reporting&&!g.arrival&&!g.stars)
})
check('a person behind an obstruction cannot report',()=>{
 const g=fixture()
 g.people=[makeActor(0,48),makeActor(2,47,'cop')];g.los=()=>false
 assert.equal(g.crime(),'unseen')
 assert(!g.stars)
})
check('day and night differ, urgent calls preserve the original location',()=>{
 const g=fixture(),n=makeActor(0,66)
 g.people=[n];g.night=1
 assert.equal(g.crime(),'unseen')
 g.night=0
 assert.equal(g.crime(),'pending')
 assert.equal(g.reporting.actor,n)
 updateWorld(g,.02)
 assert.equal(n.anim,'phone')
 g.player.z=245
 advanceReport(g,3.5);assert.equal(g.stars,0)
 advanceReport(g,.1);assert.equal(g.stars,1)
 assert.deepEqual(g.last,{x:0,z:43})
 assert.equal(g.reporting,null)
})
check('nearby officer and patrol car bypass ordinary reporting',()=>{
 const g=fixture(),cop=makeActor(3,42,'cop')
 g.people=[makeActor(0,42),cop]
 assert.equal(g.crime(1),'police')
 assert.equal(g.stars,1)
 cop.hp=0
 g.cars=[{cop:true,damage:0,x:6,z:51,active:true}]
 assert.equal(g.crime(2),'police')
 assert.equal(g.stars,3)
})
check('interrupted, injured and deceased callers cannot complete the call',()=>{
 for(const why of ['scare','down','dead','angry','aim']){
  const g=fixture(),n=makeActor(0,40)
  g.people=[n];g.crime(.4)
  advanceReport(g,2)
  if(why==='scare')g.scare(n)
  if(why==='down')n.down=2
  if(why==='angry')n.angryUntil=g.t+1
  if(why==='dead')n.hp=0
  if(why==='aim'){g.aim=true;g.weapon=2}
  advanceReport(g,.2);advanceReport(g,20)
  assert(!g.reporting&&!g.stars&&g.reportStoppedUntil>g.t,why)
 }
})
check('ordinary bystanders can report a robbery or looting, targeted person cannot self-report',()=>{
 const g=fixture(),n=makeActor(0,41)
 g.people=[n]
 const event={point:n,victim:n,exclude:n}
 assert.equal(g.crime(1,event),'unseen')
 n.hp=0;n.role='cop'
 assert.equal(g.crime(.5,event),'unseen')
 g.people.push(makeActor(3,43))
 assert.equal(g.crime(.5,event),'pending')
 advanceReport(g,3.61)
 assert.equal(g.stars,1)
})
check('indoor events use room residents and local camera hook only',()=>{
 const g=fixture()
 g.people.push(makeActor(0,44,'cop'))
 g.inside={a:{y:0},b:{},f:0,room:{people:[makeActor(1,44)]}}
 g.space={solid:()=>true}
 assert.equal(g.crime(),'unseen')
 g.space.solid=()=>false
 assert.equal(g.crime(),'pending')
 g.banks={witness:()=>true}
 assert.equal(g.crime(),'camera')
 assert(!g.reporting&&g.stars===1)
 g.banks.active=true;g.inside.b.branch=true
 assert.equal(g.crime(3),'alarm')
 assert.equal(g.stars,1)
 g.alert(3);assert.equal(g.stars,4)
})
check('the same caller takes successive reports without restarting or instant escalation',()=>{
 const g=fixture()
 g.people=[makeActor(5,43),makeActor(0,44)]
 g.crime(.6);advanceReport(g,2);g.crime(.6)
 assert.equal(g.reporting.actor,g.people[1])
 assert.equal(g.reporting.elapsed,2)
 assert.equal(g.stars,0)
 advanceReport(g,2);assert.equal(g.stars,2)
})
check('recycled actors do not retain hostility, loot or short-term memory',()=>{
 const g=fixture(),n=makeActor(2,0)
 Object.assign(n,{hp:0,looted:true,robbed:true,angryUntil:13,greetedUntil:22,scaredUntil:4})
 assert(!g.checkDeath(n,34.9))
 assert(g.checkDeath(n,.11))
 assert(!n.active&&!n.model.visible)
 clearMemory(n)
 assert(!n.looted&&!n.robbed&&!n.angryUntil&&!n.scaredUntil&&!n.greetedUntil)
})
check('friendly speech turns a passerby to face the player, danger interrupts it',()=>{
 const g=fixture(),n=makeActor(2,43)
 n.behavior='walk';n.guest=false
 g.people=[n]
 g.subtitle={n,mood:'friendly',until:g.t+3.65}
 updateWorld(g,.02)
 assert.equal(n.anim,'talk')
 assert(n.yaw>0)
 g.scare(n)
 updateWorld(g,.02)
 assert.equal(n.anim,'run')
})
check('a scared bystander flees even while remembering an insult',()=>{
 const g=fixture(),n=makeActor(0,42)
 n.angryUntil=g.t+22;n.scaredUntil=g.t+22
 g.people=[n]
 updateWorld(g,.02)
 assert.equal(n.anim,'run')
 assert(n.z<42)
})
check('a missing contact returns at home only when the camera has turned away',()=>{
 const g=fixture(),n=makeActor(7,41)
 Object.assign(n,{contactId:0,home:{x:0,z:33,yaw:0},hp:0,active:false,retry:0,looted:true})
 g.people=[n]
 updateWorld(g,.02)
 assert(!n.active)
 g.orient(Math.PI)
 updateWorld(g,.02)
 assert(n.active&&n.hp===100&&!n.looted)
 assert.equal(n.z,33)
 assert.equal(n.x,0)
})
check('lost sight means search at last known position and a gradual star reduction',()=>{
 const g=fixture()
 g.alert(4);g.player.x=383
 g.t+=2;searchTimer(g,3,false)
 assert.equal(g.stars,3);assert(g.search>0&&g.last.x===0)
 searchTimer(g,.01,true);assert(!g.search&&g.last.x===383)
 g.t+=2;searchTimer(g,20,false);assert.equal(g.stars,0)
})
check('offscreen lane entries on principal streets and at map corners',()=>{
 const g=fixture()
 let entries=0
 for(const [x,z] of [[0,0],[-399,163],[192,47],[395,388],[22,392],[-400,-400],[398,-391],[-410,396]]){
  g.player.x=x;g.player.z=z;g.alert(1)
  for(let i=0;i<24;i++){
   g.orient(i*Math.PI/12)
   const c=entry(g)
   if(!c)continue
   const screen=new Vector3(c.x,1,c.z).project(g.camera)
   assert(Math.abs(screen.x)>1||screen.z>1||screen.z<0)
   assert(hidden(g,c,7))
   assert(dist(c,g.player)>=40)
   const offset=c.axis==='x'?c.z-line(c.z):c.x-line(c.x)
   const dir=c.axis==='x'?-Math.sin(c.yaw):-Math.cos(c.yaw)
   assert(Math.abs(offset-dir*(c.axis==='x'?3.15:-3.15))<1e-5)
   assert(Math.min(Math.abs(c.x-line(c.x)),Math.abs(c.z-line(c.z)))<3.2)
   entries++
  }
 }
 assert(entries>=140,entries)
})
check('outdoor patrols use street geometry while the player is inside',()=>{
 const g=fixture(),c={x:0,z:5,yaw:0,y:0,speed:1}
 const wall={x:0,z:0}
 g.inside={a:{y:0},b:{},f:0,room:{people:[]}}
 g.space={solid:()=>wall}
 assert(!wallContact(g,c,0,4))
 c.indoorId=0
 assert.equal(wallContact(g,c,0,4).b,wall)
})
check('road turns use actual grid intersections',()=>{
 const turns=course({axis:'z',x:3.1,z:157},{x:101,z:224})
 assert(turns.length===3)
 assert(turns[0].z===200&&turns[1].x===100&&turns[2].z===224)
})
check('live cruisers close the distance, then a roadblock and air unit join',()=>{
 const g=fixture()
 for(let i=0;i<5;i++){
  const model=new Group()
  model.userData.parts={}
  model.userData.drive=()=>{}
  g.cars.push({i,cop:true,type:'cruiser',model,active:false,x:0,z:0,hit:0,alarm:0,speed:0})
 }
 g.alert(3)
 const run=n=>{for(let i=0;i<n;i++){g.frame++;g.t+=.02;beginCars(g);updateWorld(g,.02)}}
 run(1)
 assert(g.arrival&&hidden(g,g.arrival))
 assert(g.cars[0].active&&hidden(g,g.cars[0],7))
 const start=dist(g.cars[0],g.player)
 run(97)
 assert(dist(g.cars[0],g.player)<start-22)
 run(120)
 assert(g.cars.some(c=>c.block&&c.active))
 assert(!g.heli.visible);g.alert(1);run(1)
 assert(g.heli.visible&&hidden(g,g.heli.position,9))
 g.alert(5);assert.equal(g.stars,5)
})
check('active lobby alert holds three stars and responders stand clear of the door',()=>{
 const g=fixture(),branch={x:0,z:43},npc=makeActor(0,53,'cop')
 g.inside={a:{y:0},b:{branch},f:0,room:{people:[]}}
 g.people.push(npc)
 g.banks={active:{branch,alerted:true,phase:'fill'}}
 g.los=()=>false;g.alert(3,branch)
 for(let i=0;i<750;i++){g.frame++;g.t+=.02;beginCars(g);updateWorld(g,.02)}
 assert.equal(g.stars,3);assert.equal(g.search,0)
 assert(dist(npc,branch)>5&&dist(npc,branch)<6)
 g.inside=null;g.banks.active.phase='escape'
 for(let i=0;i<750;i++){g.frame++;g.t+=.02;beginCars(g);updateWorld(g,.02)}
 assert.equal(g.stars,0)
})
function crowd(count=1){
 const g=fixture(),posts=[]
 g.social={name:n=>'Local '+n.i}
 g.post=(from,text)=>{const item={from,text};posts.push(item);return item}
 g.streetLife=streetLife(g)
 for(let i=0;i<count;i++)g.people.push({...makeActor(i*1.4,59),i,pool:true,guest:false})
 const run=frames=>{
  for(let i=0;i<frames;i++){
   g.t+=.02;g.frame++;updateWorld(g,.02)
  }
 }
 return {g,posts,run,n:g.people[0]}
}
check('passersby talk, turn toward a crash and publish one eyewitness post',()=>{
 const {g,posts,run}=crowd(6)
 run(2)
 assert(g.people.some(n=>n.anim==='talk'))
 g.disturbance={time:g.t+.02,x:4,z:46}
 run(26)
 assert.equal(g.people.filter(n=>n.filming).length,3)
 assert.equal(posts.length,0)
 run(54)
 assert.equal(posts.length,1)
 assert.match(posts[0].from,/Local /)
 assert.match(posts[0].text,/Crown Center/)
 assert.equal(g.streetPhoto.item,posts[0])
 assert.equal(g.streetPhoto.point.x,4)
 assert.equal(g.stars,0)
 run(200)
 assert(!g.people.some(n=>n.filming))
 g.streetLife.notice('jump',g.player);run(100)
 assert.equal(posts.length,1)
 run(850)
 g.streetLife.notice('jump',g.player);run(100)
 assert.equal(posts.length,2)
})
check('no recording through walls, after injury, during a police call or after recycling',()=>{
 for(const block of ['wall','hit','call','recycle','inside']){
  const {g,n,posts,run}=crowd()
  g.streetLife.notice('fire',g.player);run(24)
  assert(n.filming)
  if(block==='wall')g.los=()=>false
  if(block==='hit')n.hit=.3
  if(block==='call')g.crime(.3,{observer:n})
  if(block==='recycle')g.streetLife.forget(n)
  if(block==='inside')g.inside={room:{people:[]}}
  run(70)
  assert.equal(posts.length,0,block)
  assert(!n.filming,block)
 }
})
check('police, dead actors and bystanders in immediate danger do not film',()=>{
 const {g,n,run,posts}=crowd()
 n.z=45
 g.people.push(makeActor(6,57,'cop'),{...makeActor(2,61),hp:0,dead:2,active:false})
 g.lastShot=g.t+.02;run(70)
 assert.equal(posts.length,0)
 assert(!g.people.some(n=>n.filming))
})
console.log('PASS',passed,'report and response scenarios')
