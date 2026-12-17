// Exercise the production campaign with an isolated city fixture. Run with
// node outputs/tests/crew.mjs. This file is outside the release import graph.
import assert from 'node:assert/strict'
import {makeCrew,historyFrom,order,nextJob,unlocked} from '../source/crew.js'
import {makeBanks,branches} from '../source/banks.js'
import {makeActions} from '../source/actions.js'
import {jobs,updateJob,cancel} from '../source/jobs.js'
import {installReports} from '../source/reports.js'
import {caps} from '../source/play.js'

let passed=0
function check(s,fn){fn();passed++;console.log('pass',s)}
const nop=()=>{}
const old=progress=>({played:true,progress})
function fixture(saved){
 const p={x:-392,y:0,z:152,yaw:0,speed:0,dy:0}
 const car={x:-394,y:0,z:148,yaw:0,type:'sport',speed:0,damage:0,locked:true,active:true}
 const g={
  t:1,keys:new Set(),hour:12,menu:'',yaw:0,player:p,hp:100,armor:45,money:350,fares:0,stars:0,heat:0,
  weapon:0,reserve:[0,0,90,180,30,180],clips:caps.slice(),people:[],cars:[car],found:[],jumps:[],
  ...historyFrom(saved),city:{fabric:{points:[]}},pier:{points:[]},
  space:{doors:[],solid:()=>false,cancel(){g.inside=g.travel=null}},
  ragdolls:{clear:nop,has:()=>false},solid:()=>false,auto:{reset:nop,rear:()=>null},
  sounds:[],sound:{fx:name=>g.sounds.push(name)},request:nop,panel:name=>g.menu=name,notify:s=>g.message=s,
  clearHeat:()=>g.heat=g.stars=0,clearTeam:()=>g.people=g.people.filter(n=>!n.team),
  enemy(x,z){g.people.push({x,z,role:'rival',hp:90,active:true,team:true})},
  special(type,x,z,yaw){
   let c=g.cars.find(c=>c!==g.car&&c.type===type&&c.purpose==='job')
   if(!c){c={};g.cars.push(c)}
   return Object.assign(c,{type,x,y:0,z,yaw,speed:0,reserved:true,active:true,damage:0,purpose:'job'})
  },
  makeContact(contactId,x,z,yaw,name){
   const n={contactId,x,y:0,z,yaw,name,active:true,hp:100,role:'civilian',model:{visible:true}}
   g.people.push(n);return n
  },
  saves:[],save(){
   const {introDone,money,progress,completed}=g
   g.saves.push({introDone,money,progress,completed:completed.slice()})
   return true
  }
 }
 installReports(g)
 g.actions=makeActions(g);g.banks=makeBanks(g,saved);g.crew=makeCrew(g,branches)
 g.crew.start()
 function approach(id){
  const o=g.crew.people[id]
  p.x=o.n.x;p.z=o.n.z+.91
  g.crew.update(.02);g.actions.refresh()
  assert.equal(g.prompt.name,'Talk to '+o.name)
  g.actions.handle('KeyE');assert.equal(g.menu,'offer');assert.equal(g.offer.id,id)
 }
 function accept(id){
  approach(id);g.crew.accept();assert.equal(g.menu,'')
  if(id!==10)assert.equal(g.job.id,id)
 }
 function tick(dt=.02,point){
  if(point){p.x=point.x;p.z=point.z}
  g.t+=dt;updateJob(g,dt);g.banks.update(dt);g.crew.update(dt)
 }
 return {g,p,car,approach,accept,tick}
}

check('existing saves infer story, taxi and intro history without skipping the new chapter',()=>{
 const source=Object.freeze({played:true,progress:6,fares:4,money:1760})
 const h=historyFrom(source)
 assert.deepEqual(h,{progress:6,completed:[0,1,2,3,4,5,8],introDone:true})
 assert.equal(source.money,1760);assert.equal(nextJob(h),9)
 assert.deepEqual(historyFrom({...h,completed:[...h.completed,6,6,7,91]}).completed,[0,1,2,3,4,5,6,7,8])
 assert.equal(historyFrom(old(0)).introDone,true)
 assert.equal(historyFrom({played:true,introDone:false}).introDone,false)
 assert.deepEqual(historyFrom(),{introDone:false,progress:0,completed:[]})
})
check('progress clamps malformed saves and identifies every unlocked story step',()=>{
 for(const v of [-5,.45,NaN,null,'3'])assert.equal(historyFrom({progress:v}).progress,0)
 assert.equal(historyFrom({progress:99}).progress,7)
 for(let i=0;i<=7;i++){
  const h=historyFrom({progress:i})
  assert.deepEqual(h.completed,order.slice(0,i))
  for(const [index,id] of order.entries())assert.equal(unlocked(h,id),index<=i||index>=7)
 }
})
check('new player completes all guide steps through the first in-person job',()=>{
 const {g,p,car,approach,tick}=fixture()
 assert.equal(g.guide.step,0);assert.equal(g.crew.route().contact,10)
 assert.match(g.guide.goal.label,/Walk to Tess/)
 approach(10);assert.equal(g.guide.step,1)
 g.crew.accept();assert.equal(g.guide.step,2);assert.ok(!car.locked)
 assert.equal(g.crew.route().x,car.x)
 g.car=car;tick(.1,car);assert.equal(g.guide.step,3)
 car.speed=16;tick(.1,{x:-395,z:89});assert.match(g.guide.goal.label,/Brake/)
 car.speed=0;tick();assert.equal(g.guide.step,4)
 g.menu='phone';g.crew.guide();assert.equal(g.guide.step,5)
 g.menu='map';g.crew.guide();assert.equal(g.guide.step,6)
 g.crew.mapSet();assert.equal(g.guide.step,7)
 g.menu='jobs';g.crew.waypoint(0);assert.equal(g.guide.step,8)
 assert.equal(g.waypoint.contact,0);assert.equal(g.job,undefined)
 g.car=null;approach(0);g.crew.accept()
 assert.equal(g.job.id,0);assert.ok(g.job.assigned&&!g.guide&&g.introDone)
 assert.ok(g.saves.at(-1).introDone);assert.equal(g.crew.route(),g.job.goal)
 assert.ok(Math.hypot(p.x-g.job.goal.x,p.z-g.job.goal.z)>15)
})
check('skip stores intro completion and restores a borrowed car lock',()=>{
 const {g,car,accept}=fixture()
 accept(10);assert.equal(car.locked,false)
 g.crew.finishIntro();assert.ok(car.locked&&g.introDone&&!g.guide)
 assert.match(g.message,/Free roam/);assert.equal(g.saves.length,1)
 const resumed=fixture(g.saves[0]);assert.ok(!resumed.g.guide)
})
check('a disabled loaner redirects the guide to a usable parked car',()=>{
 const {g,car,accept,tick}=fixture();accept(10)
 const spare={x:-394,z:136,type:'sedan',active:true,damage:0}
 g.cars.push({...spare,x:-390,z:144,traffic:true},spare)
 car.damage=1;tick();assert.equal(g.crew.route().z,spare.z)
 g.car=spare;tick();g.car=null;tick();assert.match(g.guide.goal.label,/Get back into a car/)
})
check('every job has a unique contact, a usable quote and a valid locked or open offer',()=>{
 const {g}=fixture(old(0))
 const contacts=order.map(id=>g.crew.people[id])
 assert.equal(new Set(contacts.map(o=>o.name)).size,order.length)
 for(const {id,n,quote} of contacts){
  assert.equal(n.contactId,id);assert.ok(quote.length>32)
  g.crew.talk(n);assert.equal(g.offer.n,n)
  assert.equal(!g.crew.block(id),unlocked(g,id))
  if(!unlocked(g,id)){g.crew.accept();assert.ok(!g.job);assert.equal(g.menu,'offer')}
  g.offer=null;g.menu=''
 }
 g.crew.waypoint(4);assert.ok(!g.waypoint)
 g.crew.people[0].n.active=false;g.crew.talk(g.crew.people[0].n);assert.ok(!g.offer)
})
check('idle text appears once after 120 active seconds and clears on route selection',()=>{
 const {g,tick}=fixture(old(2))
 g.menu='phone';tick(135);assert.ok(!g.inbox)
 g.menu='';tick(119.9);assert.ok(!g.inbox)
 tick(.11);assert.equal(g.inbox.id,2);assert.equal(g.inbox.from,g.crew.people[2].name)
 assert.ok(g.inbox.text.includes(jobs[2][0])&&g.inbox.text.includes('$1,200'))
 assert.equal(g.inbox.until,g.t+9)
 const first=g.inbox;tick(500);assert.equal(g.inbox,first)
 assert.equal(g.sounds.filter(s=>s==='phone').length,1)
 g.crew.waypoint(2);assert.equal(g.inbox,null);assert.equal(g.waypoint.contact,2)
 tick(125);assert.ok(!g.inbox)
})
check('guide, active job and recovery time do not consume the idle timer',()=>{
 const {g,tick,accept}=fixture()
 tick(300);assert.ok(!g.inbox)
 g.crew.finishIntro();accept(0);tick(300);assert.ok(!g.inbox)
 cancel(g);assert.ok(!g.failure)
 g.death={};tick(200);g.death=null
 tick(119);assert.ok(!g.inbox);tick(1);assert.equal(g.inbox.id,0)
})
check('success shows the cash and rating, saves new progress and pays once',()=>{
 const {g,car,accept,tick}=fixture(old(0))
 accept(0);g.car=car;tick(.05,g.job.goal)
 assert.equal(g.job.step,1);assert.match(g.job.goal.label,/Lose/)
 tick(.05,g.job.goal);assert.ok(g.job);g.clearHeat();tick()
 assert.equal(g.menu,'receipt');assert.equal(g.receipt.rating,'Flawless')
 assert.equal(g.receipt.amount,550);assert.equal(g.crew.next,1)
 tick(.2);assert.equal(g.money,900);assert.equal(g.saves.length,1)
 assert.deepEqual(g.saves[0].completed,[0]);assert.equal(g.saves[0].progress,1)
})
check('a failed chase restores the tail checkpoint and leaves finances and collectibles intact',()=>{
 const {g,p,car,accept,tick}=fixture(old(3));accept(3)
 g.car=car
 for(let i=0;i<82;i++)tick(.1,g.job.ride)
 assert.ok(g.job.sync>8)
 g.money+=52;g.found.push(2)
 const target=g.job.ride
 tick(9.2,{x:313,z:307})
 assert.equal(g.menu,'failure');assert.equal(g.failure.reason,'The courier escaped')
 assert.equal(g.failure.step,1);assert.equal(g.job,null);assert.equal(g.money,402)
 g.crew.retry();assert.equal(g.menu,'');assert.equal(g.job.ride,target);assert.equal(g.car,car)
 assert.ok(g.job.sync>7&&g.job.sync<7.25)
 assert.ok(Math.hypot(p.x-target.x,p.z-target.z)<5);assert.deepEqual(g.found,[2]);assert.equal(g.money,402)
 for(let i=0;i<74&&g.job;i++)tick(.1,g.job.ride)
 assert.equal(g.receipt.rating,'Persistence');assert.equal(g.money,402+jobs[3][2])
})
check('vehicle destruction gives the correct reason and restarts with a repaired target',()=>{
 const {g,accept,tick}=fixture(old(1));accept(1)
 const target=g.job.ride;target.damage=1;tick()
 assert.equal(g.failure.reason,'The target vehicle was destroyed');assert.ok(!target.reserved&&!g.job)
 g.crew.retry();assert.equal(g.job.ride,target);assert.ok(target.reserved&&target.locked)
 assert.equal(target.damage,0);assert.match(g.job.goal.label,/Steal the blue coupe/)
})
check('recovery defers the failure panel and retry restores remaining opponents',()=>{
 const {g,accept,tick}=fixture(old(5));accept(5)
 tick(.1,g.job.goal);assert.equal(g.job.step,1)
 const enemies=()=>g.people.filter(n=>n.team)
 assert.equal(enemies().length,5);g.death={};cancel(g,'Busted')
 assert.ok(!g.failure&&!g.job);assert.equal(enemies().length,0)
 g.death=null;tick();assert.equal(g.failure.reason,'Busted')
 g.crew.retry();assert.equal(g.job.step,1);assert.equal(enemies().length,5)
 assert.ok(g.job.assigned&&g.hp>=65)
})
check('a timed-out race restarts at the last cleared gate with a single rival',()=>{
 const {g,accept,car,tick}=fixture(old(1));accept(6);g.car=car
 tick(.1,g.job.goal);tick(6,g.job.goal)
 const gate=g.job.step,rival=g.job.racer
 tick(76);assert.equal(g.failure.reason,'You ran out of time')
 g.crew.retry();assert.equal(g.job.step,gate);assert.equal(g.job.racer,rival)
 assert.equal(g.job.elapsed,6);assert.equal(g.cars.filter(c=>c.active&&c.reserved).length,1)
})
check('bank story pays the bag and chapter fee separately, marks completion and enforces cooldown',()=>{
 const {g,p,accept,tick}=fixture(old(6)),b=g.crew.branch
 assert.equal(g.crew.next,9);assert.ok(!g.canRobBank(b))
 accept(9);assert.ok(g.canRobBank(b));assert.ok(!g.canRobBank(branches.find(a=>!a.story)))
 assert.match(g.crew.route().label,/Enter/)
 const counter={x:b.x,z:b.z,kind:'counter'}
 g.inside={f:0,b:{branch:b},points:[counter,{...counter,kind:'vault'}],room:{people:[{job:'teller',active:true,hp:84}],monitors:[{broken:false}]}}
 tick(.1,counter);assert.equal(g.crew.route(),counter)
 g.banks.counter();tick(8.2);assert.equal(g.stars,3)
 assert.equal(g.banks.active.amount,1200);assert.equal(g.money,350)
 g.inside=null;tick();assert.equal(g.banks.active.phase,'escape')
 assert.equal(g.crew.route().label,'Maris Apartments')
 g.clearHeat();p.x+=61;tick()
 assert.equal(g.menu,'receipt');assert.equal(g.receipt.amount,jobs[9][2]);assert.equal(g.receipt.bag,1200)
 assert.equal(g.money,350+1200+jobs[9][2]);assert.equal(g.progress,7)
 assert.deepEqual(g.completed,order.slice(0,7));assert.match(g.crew.block(9),/Branch closed/)
 assert.ok(g.banks.cooldowns[b.id]>Date.now())
 const reload=fixture({...g.saves.at(-1),bankCooldowns:g.banks.cooldowns})
 assert.match(reload.g.crew.block(9),/Branch closed/);assert.equal(reload.g.progress,7)
})
check('lost bank bag grants no credit, while a freeplay escape has a named receipt',()=>{
 const {g,accept}=fixture(old(6));accept(9)
 g.onBankLost(g.crew.branch);assert.equal(g.failure.reason,'The bag was lost')
 assert.equal(g.progress,6);assert.equal(g.money,350)
 const other=branches.find(b=>!b.story);g.onBankEscape(other,825)
 assert.equal(g.receipt.name,other.name);assert.equal(g.receipt.amount,825);assert.equal(g.progress,6)
})
console.log(passed+' campaign checks passed')
