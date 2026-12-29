// Run directly with Node. The production graph has no import of this file.
import assert from 'node:assert/strict'
import {PerspectiveCamera,Group} from '../source/three.module.min.js'
import {installReports} from '../source/reports.js'
import {installEnforcement,ranRedLight,speedLimit,posted,rejoin,FINES} from '../source/enforce.js'
import {updateWorld} from '../source/world.js'
import {vehicle} from '../source/models.js'
let passed=0
function check(title,test){
 test()
 console.log('PASS',title)
 passed++
}
const dt=.02
function fixture(){
 const camera=new PerspectiveCamera(65,16/9,.09,1000)
 const notes=[]
 const g={camera,player:{x:0,y:0,z:80},people:[],cars:[],items:[],keys:new Set(),t:12,frame:1,yaw:0,stars:0,heat:0,grade:1,night:0,
  money:500,dispatch:0,since:0,bust:0,search:0,radius:68,los:()=>true,solid:()=>false,passenger:{model:new Group()},cases:{},heli:new Group(),
  ragdolls:{has:()=>false,clear(){}},sound:{fx(){}},auto:{reset(){},update(){},collide(){return false}},
  notify(s){notes.push(s)},enemy(){},clearHeat(){this.stars=this.heat=this.search=0;this.ticket=null},save(){this.saved=true}}
 g.notes=notes
 g.incidents=[]
 g.streetLife={notice(kind,at){g.incidents.push([kind,at])},update(){},forget(){}}
 installReports(g)
 installEnforcement(g)
 return g
}
// The player's car heads north (-z) along the x=0 avenue in the right lane.
function playerCar(g,z=40,speed=12){
 const c={x:3.15,z,y:0,yaw:0,speed,type:'sedan',active:true}
 g.car=c;g.player.x=c.x;g.player.z=c.z
 return c
}
function cruiser(g,x=-3.15,z=-30){
 const c={x,z,y:0,yaw:Math.PI,speed:0,type:'sedan',cop:true,beat:true,active:true,damage:0,i:0}
 g.cars.push(c)
 return c
}
// Advance the player's car along -z and let enforcement observe each frame.
function roll(g,seconds,after=()=>{}){
 for(let i=0;i<Math.round(seconds/dt);i++){
  g.t+=dt
  if(g.car){g.car.z-=g.car.speed*dt;g.player.x=g.car.x;g.player.z=g.car.z}
  g.enforce.update(dt)
  after()
 }
}

check('a red light is entering a signalled crossing against the phase',()=>{
 const car={x:3.15,z:10.5},from={x:3.15,z:11.2}
 // 0-8 s green, 8-10 s amber, 10-11 s all red for the z avenue.
 assert.equal(ranRedLight(2,car,from),null)
 assert.equal(ranRedLight(9,car,from),null)
 assert.equal(ranRedLight(10.2,car,from),null,'a late amber is forgiven')
 assert.deepEqual(ranRedLight(10.5,car,from),{x:0,z:0,axis:'z'})
 assert.deepEqual(ranRedLight(14,car,from),{x:0,z:0,axis:'z'})
 // Already inside the box, or leaving it, is not a new violation.
 assert.equal(ranRedLight(14,{x:3.15,z:-11},{x:3.15,z:-10.5}),null)
 assert.equal(ranRedLight(14,{x:3.15,z:5},{x:3.15,z:5.7}),null)
 // Cross traffic on the x street has the green at the same moment.
 assert.equal(ranRedLight(14,{x:10.5,z:-3.15},{x:11.2,z:-3.15}),null)
})
check('posted limits match the traffic model',()=>{
 assert.equal(posted(speedLimit('street',100)),50)
 assert.equal(posted(speedLimit('street',400)),70)
 assert.equal(posted(speedLimit('highway',900)),80)
 assert.equal(posted(speedLimit('dirt',0)),40)
 assert.equal(speedLimit(undefined,0),0)
})
check('no cruiser in sight means no ticket',()=>{
 const g=fixture()
 playerCar(g,40)
 roll(g,3)
 assert(g.car.z<11)
 assert.equal(g.ticket,null)
 assert.equal(g.stars,0)
})
check('a beat cruiser pulls the player over and stopping pays the fine',()=>{
 const g=fixture(),c=cruiser(g),car=playerCar(g,40)
 roll(g,3)
 assert(g.ticket,'red light was witnessed')
 assert.equal(g.ticket.car,c)
 assert.equal(g.ticket.reason,'Ran a red light')
 assert.equal(g.ticket.fine,FINES.red)
 assert.equal(c.traffic,false)
 assert(g.notes.some(s=>s.startsWith('Pull over')))
 // Stop with the cruiser close behind.
 car.speed=0;c.x=car.x;c.z=car.z+9
 roll(g,1)
 assert.equal(g.ticket.phase,'pull','the stop needs a few seconds')
 roll(g,2)
 assert.equal(g.ticket.phase,'done')
 assert.equal(g.money,500-FINES.red)
 assert.deepEqual(g.tickets,{count:1,fines:FINES.red})
 assert.deepEqual(g.incidents.map(e=>e[0]),['stop'])
 assert.equal(g.incidents[0][1],car)
 assert(g.saved)
 assert.equal(g.stars,0)
 // The cruiser pulls back into its lane afterwards.
 c.yaw=0;c.x=4.6
 roll(g,3.5)
 assert.equal(g.ticket,null)
 assert.equal(c.traffic,true)
 assert.equal(c.flow,'z');assert.equal(c.dir,-1);assert.equal(c.lane,0)
 assert.equal(c.offset,5.18)
})
check('a short wallet pays what it can',()=>{
 const g=fixture(),c=cruiser(g),car=playerCar(g,40)
 g.money=25
 roll(g,3)
 car.speed=0;c.x=car.x;c.z=car.z+9
 roll(g,3)
 assert.equal(g.money,0)
 assert(g.notes.at(-1).includes('paid $25 of $60'))
 assert.deepEqual(g.tickets,{count:1,fines:25})
})
check('waiting at the roadside counts even if the cruiser cannot reach',()=>{
 const g=fixture(),c=cruiser(g),car=playerCar(g,40)
 roll(g,3)
 car.speed=0;c.x=car.x+40;c.z=car.z
 roll(g,9)
 assert.equal(g.ticket.phase,'pull')
 roll(g,1.2)
 assert.equal(g.ticket.phase,'done')
})
check('driving away from the stop starts a pursuit',()=>{
 const g=fixture(),c=cruiser(g),car=playerCar(g,40)
 roll(g,3)
 assert(g.ticket)
 car.speed=30
 roll(g,5)
 assert.equal(g.ticket,null)
 assert.equal(g.stars,1)
 assert(g.notes.includes('Failed to stop for police'))
 assert.equal(g.money,500)
 assert.deepEqual(g.incidents.map(e=>e[0]),['flee'])
 assert.equal(g.tickets,undefined)
})
check('repeat offences during a stop escalate',()=>{
 const g=fixture(),c=cruiser(g),car=playerCar(g,40)
 roll(g,3)
 const other={traffic:true,x:car.x,z:car.z-3}
 g.enforce.crash(other,9)
 assert.equal(g.ticket.fine,FINES.red+FINES.reckless)
 assert.equal(g.stars,0)
 g.enforce.crash(other,9)
 assert.equal(g.ticket,null)
 assert.equal(g.stars,1)
})
check('ramming traffic in front of a cruiser is reckless driving',()=>{
 const g=fixture(),c=cruiser(g,3,20)
 playerCar(g,30,0)
 const other={traffic:true,x:3,z:27}
 assert.equal(g.enforce.crash(other,3),null,'a nudge is ignored')
 assert.equal(g.enforce.crash({...other,cop:true},12),null,'hitting a cruiser is a crime, not a ticket')
 const t=g.enforce.crash(other,12)
 assert.equal(t.reason,'Reckless driving')
 assert.equal(t.fine,FINES.reckless)
})
check('speeding must be sustained and exceed the posted limit by a margin',()=>{
 const g=fixture(),c=cruiser(g,-3.15,-200)
 const car=playerCar(g,-110,21)
 roll(g,1.5)
 assert.equal(g.ticket,null,'76 km/h in a 50 is tolerated')
 car.speed=26
 roll(g,.6)
 assert.equal(g.ticket,null,'a short burst is tolerated')
 roll(g,.8)
 assert(g.ticket)
 assert.match(g.ticket.reason,/^Speeding {2}· {2}94 in a 50$/)
 assert.equal(g.ticket.fine,60)
})
check('races, story missions, pursuits and interiors are exempt',()=>{
 for(const set of [g=>g.job={racer:{}},g=>g.saga={active:true},g=>g.stars=1,g=>g.inside={}]){
  const g=fixture()
  cruiser(g);playerCar(g,40)
  set(g)
  roll(g,3)
  assert.equal(g.ticket,null)
 }
})
check('the stop ends if heat starts or the cruiser is wrecked',()=>{
 let g=fixture(),c=cruiser(g)
 playerCar(g,40);roll(g,3)
 g.stars=2;roll(g,.1)
 assert.equal(g.ticket,null)
 g=fixture();c=cruiser(g)
 playerCar(g,40);roll(g,3)
 c.damage=1;roll(g,.1)
 assert.equal(g.ticket,null)
 assert.equal(g.stars,0)
})
check('a cruiser off the road grid parks instead of rejoining',()=>{
 const c={x:50,z:50,yaw:0,active:true}
 assert.equal(rejoin({},c),false)
 assert(c.idle)
})
check('the world loop drives the cruiser to the stopped player',()=>{
 const g=fixture()
 g.radius=68
 const model=vehicle('cruiser',0xeff4f3)
 const c={model,type:'sedan',id:'cruiser',x:-3.15,z:-40,y:0,yaw:Math.PI,speed:0,damage:0,steer:0,side:0,air:0,hit:0,fire:0,alarm:0,
  active:true,i:0,swerve:0,wreck:0,lean:0,cop:true,beat:true}
 g.cars.push(c)
 const car=playerCar(g,40)
 roll(g,3)
 assert.equal(g.ticket?.car,c)
 car.speed=0
 const start=Math.hypot(c.x-car.x,c.z-car.z)
 let lit=0
 model.userData.drive=(t,speed,steer,damage,night,lights)=>{if(lights)lit++}
 for(let i=0;i<500&&g.ticket?.phase==='pull';i++){g.t+=dt;updateWorld(g,dt)}
 assert(lit>0,'lights and siren are on during the stop')
 assert(g.siren>0||g.ticket?.phase==='done')
 assert.equal(g.ticket?.phase,'done')
 assert(Math.hypot(c.x-car.x,c.z-car.z)<Math.min(start,26))
 assert.equal(g.money,440)
})
console.log('PASS '+passed+' enforcement checks')
