import assert from 'node:assert/strict'
import {crossingSpeed} from '../source/world.js'
import {driveTraffic,startTraffic,joinTraffic} from '../source/traffic.js'
import {signalCycle,roadUnder} from '../source/atlas.js'
import {vehicle} from '../source/models.js'
for(const z of [-1,1])for(const sign of [-1,1]){
 const a={active:true,type:'sedan',speed:21,yaw:sign*Math.PI*.5,x:sign*30,z:z*396}
 const side={lane:0,flow:'z',x:0,speed:11}
 const g={cars:[a]}
 assert.equal(crossingSpeed(g,side,z*400,10,12),0)
 assert.equal(crossingSpeed(g,side,z*400,13,12),3*1.41)
 a.x*=-1
 assert.equal(crossingSpeed(g,side,z*400,10,12),12)
 Object.assign(side,{flow:'x',z:0})
 Object.assign(a,{x:z*396,z:sign*27,yaw:sign===1?0:Math.PI})
 assert.equal(crossingSpeed(g,side,z*400,10,12),0)
 a.active=false
 assert.equal(crossingSpeed(g,side,z*400,10,12),12)
}
console.log('PASS all four highway approaches, entering and departing traffic')

const dt=.02
function street(t=0){
 const horns=[]
 const g={t,wet:0,cars:[],people:[],player:{x:12,z:40},sound:{fx:(id,v)=>{if(id==='horn')horns.push(v)}}}
 const car=(z=55,offset=1.94,speed=12)=>{
  const c={i:g.cars.length,active:true,type:'sedan',x:offset,z,y:0,flow:'z',dir:-1,lane:0,yaw:0,speed}
  joinTraffic(c)
  c.offset=offset
  c.junction={x:0,z:0,v:0,turn:0,straight:true,signal:true,committed:false}
  g.cars.push(c)
  return c
 }
 const tick=(seconds,after=()=>{})=>{
  for(let i=0;i<Math.round(seconds/dt);i++){
   g.t+=dt
   for(const c of g.cars)if(c.traffic)assert(driveTraffic(g,c,dt))
   after()
  }
 }
 return {g,car,tick,horns}
}
assert.deepEqual(signalCycle(7),{axis:'z',green:true,amber:false,left:1})
assert.equal(signalCycle(8).amber,true)
assert(!signalCycle(10).amber&&!signalCycle(10).green)
assert.equal(signalCycle(11).axis,'x')
assert.equal(signalCycle(22).axis,'z')
{
 const {g,car,tick,horns}=street(11)
 const first=car(44),second=car(59),third=car(75)
 tick(10,()=>{
  assert(first.z>16.8)
  assert(second.z-first.z>5.8&&third.z-second.z>5.8)
 })
 assert(first.z<17.3&&first.braking&&first.speed<.05)
 assert(second.braking&&third.braking)
 assert.equal(horns.length,0)
 tick(1.12)
 assert(first.speed<.1)
 tick(1.6)
 assert(first.speed>second.speed&&second.speed>third.speed)
 assert(g.t>22)
}
console.log('PASS full signal cycle, red queue, brake hold and staggered restart')
{
 const {car,tick}=street(8)
 const near=car(24),far=car(53,5.18)
 tick(5.5)
 assert(near.z<0&&far.z>17&&far.speed<.1)
}
console.log('PASS amber commitment and braking before the crosswalk')
{
 const {car,tick}=street(21)
 const left=car(17.12,1.94,0),through=car(-17.12,5.18,0)
 Object.assign(left.junction,{turn:-1,dir:-1})
 Object.assign(through,{dir:1,x:-5.18,yaw:Math.PI})
 tick(3)
 assert(left.braking&&left.z>17&&through.speed>3)
 let steering=false
 tick(7.8,()=>{
  assert(Math.hypot(left.x-through.x,left.z-through.z)>5)
  if(left.corner&&left.steer<-.1)steering=true
 })
 assert(steering&&left.flow==='x'&&left.x< -10)
}
console.log('PASS left turn yields to a stopped oncoming queue at green')
{
 const {g,car,tick,horns}=street()
 const c=car(70,1.94,10)
 g.player={x:1.94,z:48,y:0}
 tick(6.5)
 assert(c.z>51&&c.speed<.1)
 assert(horns.length>=1&&horns.length<=2)
 g.player.x=10
 tick(1.4)
 assert(c.speed>1)
}
{
 const {g,car,tick}=street()
 const c=car(70,1.94,11)
 g.people.push({x:5,z:54,y:0,active:true,hp:75,speed:2,yaw:Math.PI/2})
 tick(.5,()=>g.people[0].x-=2*dt)
 assert(c.braking&&c.speed<10)
}
console.log('PASS yielding to crossing pedestrians and delayed honks at a blocked lane')
{
 const {g,car,tick}=street()
 const c=car(79,5.18)
 const slow=car(57,5.18,4)
 slow.traffic=false
 tick(.26,()=>slow.z-=4*dt)
 assert(c.indicator===-1&&c.x===5.18)
 tick(4.4,()=>{
  slow.z-=4*dt
  assert(c.x>0)
  assert(Math.abs(c.x-slow.x)>2.1||Math.abs(c.z-slow.z)>4.8)
 })
 assert(c.offset===1.94&&c.z<slow.z)
 assert(g.t<8)
}
{
 const {car,tick}=street()
 const c=car(76,5.18),slow=car(56,5.18,4)
 slow.traffic=false
 car(84,1.94,19)
 tick(.4)
 assert(!c.change&&c.braking)
}
{
 const {g,car,tick}=street()
 const c=car(76,5.18)
 car(56,5.18,4).traffic=false
 g.people.push({x:1.94,z:62,active:true,hp:75})
 tick(.4)
 assert(!c.change&&c.braking)
}
console.log('PASS signalled overtake, safe clearance and fast car in the blind spot')
{
 const dry=street(),rain=street()
 const a=dry.car(75,1.94,12),b=rain.car(75,1.94,12)
 rain.g.wet=1
 dry.tick(.7);rain.tick(.7)
 assert(a.speed>b.speed+1)
}
{
 const {g,car,tick}=street()
 const c=car(25,5.18,6)
 Object.assign(c.junction,{turn:1,dir:1})
 tick(5,()=>assert(roadUnder(c.x,c.z,8)))
 assert(c.flow==='x'&&c.dir===1&&c.x>10&&Math.abs(c.z-5.18)<.01)
 c.indicator=2;c.blocked=6;c.sliding=1;c.change={to:1.94}
 startTraffic(g,c)
 assert(!c.indicator&&!c.change&&!c.blocked&&!c.sliding)
}
console.log('PASS wet-road pace, downtown right turn and recycled driver state')
{
 const model=vehicle('sedan'),parts=model.userData.parts
 const lights=()=>{
  const result=[0,0],attr=parts.mesh.geometry.attributes
  for(let i=0;i<attr.position.count;i++)if(attr.finish.getW(i)>7){
   result[Number(attr.position.getX(i)>0)]++
  }
  return result
 }
 const drive=t=>model.userData.drive(t,0,0,0,0,false,0,0,1)
 parts.indicator=1;drive(.1)
 const right=lights()
 assert(right[1]>0&&right[0]===0)
 drive(.45);assert.deepEqual(lights(),[0,0])
 parts.indicator=-1;drive(.81)
 const left=lights()
 assert(left[0]>0&&left[1]===0)
 parts.indicator=2;drive(.9);assert.deepEqual(lights(),[left[0],right[1]])
}
console.log('PASS independent left and right blinkers, flash interval and hazards')
