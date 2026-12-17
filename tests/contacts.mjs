// Run with node outputs/tests/contacts.mjs. No browser, server or asset fetches.
import assert from 'node:assert/strict'
import {beginCars,impactPeople,blast,wallContact,inVehicle,sweep} from '../source/contacts.js'
import {hurtCar} from '../source/world.js'
import {Scene} from '../source/three.module.min.js'
import {makeWildlife} from '../source/wildlife.js'

let checks=0
const test=(label,fn)=>{fn();checks++;console.log('pass',label)}
const dt=1/60
function setup({speed=8,side=0,playerHit=false,witness='',height=0,visible=true,yaw=0}={}){
 const d=Math.sign(speed),s=Math.sin(yaw),a=Math.cos(yaw)
 const victim={x:side*a,z:-side*s,y:0,hp:100,down:0,role:'civilian',active:true}
 const player=playerHit?{x:victim.x,z:victim.z,y:0}:{x:0,z:0,y:0}
 const c={x:s*2.57*d,z:a*2.57*d,y:height,yaw,speed,type:'sedan',damage:0,active:true}
 const people=playerHit?[]:[victim],cars=[c],events=[]
 const observer={x:2,z:3,y:0,active:true,hp:100,role:'cop',cop:true,damage:0}
 if(witness==='cop')people.push(observer)
 if(witness==='patrol')cars.push(observer)
 const g={cars,people,player,hp:100,car:playerHit?null:c,menu:'',t:1,
  heli:{visible:witness==='heli',position:{x:4,z:7}},los:()=>visible,
  crime:amount=>events.push({type:'crime',amount}),
  sound:{fx(){}},hurt(d){g.hp-=d},
  ragdolls:{has(){return false},start(n,options){events.push({type:'down',n,...options})}},
  auto:{dent(car,position,force){events.push({type:'dent',car,position,force})}}}
 function update(){
  beginCars(g)
  c.x-=s*speed*dt;c.z-=a*speed*dt
  impactPeople(g,c,dt)
 }
 return {victim,player,c,g,events,update,part:name=>events.find(e=>e.type===name)}
}
test('slow contact knocks down and dents, without lethal damage',()=>{
 const s=setup({speed:3});s.update()
 assert.ok(s.victim.hp>=94&&s.victim.hp<100&&s.victim.down>1)
 assert.ok(s.part('down').vy<1)
 assert.equal(s.part('dent').car,s.c)
 assert.ok(s.part('dent').force>.09&&s.part('dent').force<.2)
 assert.ok(s.c.damage>0&&s.c.speed<3)
 assert.ok(!s.part('crime'))
 assert.equal(s.g.kills?.humans||0,0)
})
test('only player vehicle fatalities count, once per victim',()=>{
 for(const own of [true,false]){
  const s=setup({speed:36})
  if(!own){s.g.car=null;s.player.x=20}
  s.update()
  assert.ok(s.victim.hp<=0)
  s.update()
  assert.equal(s.g.kills?.humans||0,own?1:0)
 }
})
test('explosion credit follows the lethal vehicle damage, even after exit',()=>{
 for(const player of [true,false]){
  const {g,c,victim}=setup()
  hurtCar(g,c,1,player)
  g.car=null
  blast(g,c,victim)
  blast(g,c,victim)
  assert.ok(victim.hp<=0)
  assert.equal(g.kills?.humans||0,player?1:0)
 }
})
function streetScene(x,z,settings){
 const s=setup(settings),{g,c}=s
 g.scene=new Scene()
 g.solid=()=>false
 g.people=[]
 Object.assign(g.player,{x,z})
 c.active=false
 g.wildlife=makeWildlife(g)
 g.wildlife.update(dt)
 g.wildlife.draw()
 const mesh=g.scene.getObjectByName('Street wildlife')
 assert.ok(mesh.visible&&mesh.count>0&&mesh.count<=mesh.instanceMatrix.count)
 assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
 c.active=true
 return s
}
test('wildlife in three habitats can be struck in forward and reverse',()=>{
 for(const [kind,x,z] of [['pigeon',-392,152],['gull',-900,-300],['rabbit',0,-900]]){
  for(const speed of [35,-12]){
   const {g,c,update}=streetScene(x,z,{speed})
   const n=g.wildlife.animals.find(a=>a.kind===kind)
   assert.ok(n,kind)
   g.wildlife.animals.splice(0,g.wildlife.animals.length,n)
   c.x=n.x;c.z=n.z+2.57*Math.sign(speed)
   update();update()
   assert.equal(n.deadAt,g.t)
   assert.deepEqual(g.kills,{humans:0,animals:1})
  }
 }
})
test('wildlife ignores high vehicles and stationary cars, traffic earns no credit',()=>{
 for(const [speed,height] of [[0,0],[25,2],[25,0]]){
  const {g,c,update}=streetScene(-392,152,{speed,height})
  const n=g.wildlife.animals[0]
  g.car=null
  c.x=n.x;c.z=n.z+2.57
  update()
  assert.equal(n.deadAt!=null,speed>0&&!height)
  assert.equal(g.kills?.animals||0,0)
 }
})
test('pigeons take flight near pedestrians and escape ground traffic',()=>{
 const {g,c,update}=streetScene(-392,152,{speed:28})
 g.car=null
 const n=g.wildlife.animals[0]
 Object.assign(g.player,{x:n.x+1,z:n.z})
 for(let i=0;i<35;i++){g.t+=dt;g.wildlife.update(dt)}
 assert.ok(n.lift>.55)
 c.x=n.x;c.z=n.z+2.57
 update()
 assert.equal(n.deadAt,undefined)
 g.t+=6;g.wildlife.update(dt)
 assert.ok(!g.wildlife.animals.includes(n))
})
test('high contact transfers greater forward speed and vertical momentum',()=>{
 const s=setup({speed:22,side:.47});s.update()
 const down=s.part('down'),dent=s.part('dent')
 assert.ok(down.vy>3&&down.vz< -9&&down.vx>0)
 assert.ok(down.duration>2&&down.car===s.c)
 assert.ok(dent.force>.25&&dent.position.side>0)
 assert.ok(s.victim.hp<50&&s.victim.hp>0)
})
test('reversing and turning the car reverse the impact direction',()=>{
 for(const yaw of [0,.6,Math.PI/2,Math.PI]){
  const s=setup({speed:-19,yaw});s.update()
  const f=s.part('down')
  assert.ok(f.vx*Math.sin(yaw)+f.vz*Math.cos(yaw)>5)
 }
})
test('side near miss, stationary vehicle and airborne vehicle do not hit',()=>{
 for(const settings of [{side:1.36,speed:27},{speed:0},{speed:22,height:2.7}]){
  const s=setup(settings);s.update();assert.equal(s.events.length,0)
 }
})
test('bystander requires a visible police witness for a wanted event',()=>{
 for(const witness of ['cop','patrol','heli','']){
  for(const visible of [true,false]){
   const s=setup({speed:12,witness,visible});s.update()
   assert.equal(!!s.part('crime'),visible&&!!witness)
  }
 }
})
test('traffic can knock down the player without a wanted event',()=>{
 const s=setup({speed:14,playerHit:true,witness:'cop'});s.update()
 assert.equal(s.part('down').n,s.player);assert.ok(s.g.hp<100)
 assert.ok(!s.part('crime'));assert.equal(s.player.dy,0)
})
test('explosion impulse falls off with distance, respects geometry and range',()=>{
 const s=setup(),center={x:0,z:0},v=s.victim
 v.x=2
 blast(s.g,center,v)
 assert.ok(s.part('down').dead&&s.part('down').vx>7)
 s.events.length=0
 v.x=6;s.g.los=()=>false;blast(s.g,center,v)
 assert.equal(s.events.length,0)
 v.x=9;s.g.los=()=>true;blast(s.g,center,v)
 assert.equal(s.events.length,0)
 s.player.z=-5;blast(s.g,center,s.player)
 assert.ok(s.part('down').vz<0&&s.g.hp<100)
})
test('nose and rear are tested against the environment at full body length',()=>{
 const b={x:0,z:0,w:5,d:.12,h:5}
 for(const dir of [-1,1]){
  const s=setup({speed:dir*11})
  s.g.solid=(x,z,r)=>Math.abs(z)<r+b.d/2?b:null
  assert.equal(wallContact(s.g,s.c,0,dir*2.15)?.b,b)
  assert.equal(wallContact(s.g,s.c,0,dir*3.1),undefined)
  assert.ok(inVehicle(s.c,s.c.x,s.c.z))
 }
})

test('local contact normal catches a side scrape and excludes a separating flank',()=>{
 const c={x:.19,z:-.4,fromX:0,fromZ:0,yaw:0,type:'sedan'}
 assert(sweep(c,{x:1.16,z:1.88},c.x,c.z))
 assert(!sweep(c,{x:-1.16,z:-1.88},c.x,c.z))
 assert(!sweep(c,{x:1.35,z:2.55},c.x,c.z))
})
test('20 km/h stays a knockdown, with increasing launch velocity at 50, 80 and 120',()=>{
 let forward=0,up=0
 for(const kmh of [20,50,80,120]){
  const s=setup({speed:kmh/3.6})
  s.update()
  const f=s.part('down')
  assert(f.vy>up&&-f.vz>forward)
  assert(kmh===20?f.vy<1:f.vy>3)
  assert(s.part('dent')&&s.c.damage>0)
  up=f.vy;forward=-f.vz
 }
})

test('explosion stays on the same indoor floor and respects walls',()=>{
 const {g,c,victim}=setup()
 g.inside={b:{id:94},f:0,a:{y:.086}};c.indoorId=94
 g.space={solid:()=>true}
 blast(g,c,victim);assert.equal(victim.hp,100)
 g.inside.f=1;g.space.solid=()=>false
 blast(g,c,victim);assert.equal(victim.hp,100)
 g.inside.f=0;blast(g,c,victim);assert(victim.hp<=0)
})
console.log(checks,'contact scenarios passed')
