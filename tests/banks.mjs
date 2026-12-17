// Bank playthroughs use production door streaming, action selection, city geometry,
// witness dispatch and bank state. Only display, audio and the passage of time are stubbed.
import assert from 'node:assert/strict'
import * as T from '../source/three.module.min.js'
import {makeCity} from '../source/city.js'
import {makeBanks,branches} from '../source/banks.js'
import {makeSpace} from '../source/space.js'
import {makeStrike} from '../source/strike.js'
import {makeActions} from '../source/actions.js'
import {installReports,observer} from '../source/reports.js'

const stub=new Proxy(function(){return stub},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:stub,set:()=>true})
globalThis.document={createElement(){return {getContext(){return stub}}}}
const scene=new T.Scene(),fallback=new T.Texture()
const city=makeCity(scene,{assets:{bark:fallback,barkN:fallback,stucco:fallback}})
const buildings=city.fabric.buildings
const g={
 scene,city,t:0,frame:0,player:{x:0,z:0,y:0},weapon:0,lastShot:-100,night:0,grade:1,stars:0,heat:0,
 weather:0,sun:new T.Vector3(.5,.5,.5),sound:{fx(){}},notify(msg){g.notice=msg},
 damage:{clear(){},hit(){}},auto:{trace(){}},observation:{},pier:{panes:[],points:[]},money:91,
 people:[],cars:[],los:()=>true,combat:{melee(n,amount){assert.equal(n.job,'guard');assert.equal(amount,5);g.confronted=true}},
 save(){g.saved=JSON.parse(JSON.stringify({bankCooldowns:g.banks.cooldowns,money:g.money}))},
 onBankEscape(b,amount){g.escaped={b,amount}},onBankLost(b){g.lost=b}
}
installReports(g)
g.space=makeSpace(g)
g.banks=makeBanks(g,null)
g.strike=makeStrike(g)
g.actions=makeActions(g)
const tick=seconds=>{
 let left=seconds
 while(left>1e-6){
  const dt=Math.min(.05,left)
  g.t+=dt;g.frame++;left-=dt
  g.space.update(dt);g.banks.update(dt)
 }
}
function press(label){
 g.actions.refresh()
 if(label)assert.match(g.prompt?.name||'',label)
 assert.equal(g.actions.handle('KeyE'),true)
}
function enter(b){
 const building=buildings[b.id]
 assert.equal(building.branch,b)
 assert.equal(building.title,b.name)
 assert.deepEqual([building.doors[0].x,building.doors[0].z],[b.x,b.z])
 assert.equal(building.s,b.s)
 g.weapon=0;g.aim=false;g.death=null;g.yaw=b.s*Math.PI/2
 Object.assign(g.player,{x:b.x+b.s*1.89,z:b.z,y:0})
 tick(.1)
 press(new RegExp('Enter '+b.name))
 tick(.1)
 assert.equal(g.inside.b,building)
 const room=g.inside.room
 assert.equal(room.people.filter(n=>n.job==='teller').length,2)
 assert.equal(room.people.filter(n=>n.job==='guard').length,1)
 assert.equal(room.monitors.length,2)
 assert.equal(g.banks.witness(g.player),true)
 assert.equal(observer(g,g.player),'camera')
 assert.equal(g.banks.active,null)
 return room
}
function walk(x,z){
 const at=g.inside.b.world(x,z)
 assert(!g.space.solid(at.x,at.z,.3,.12),'blocked at '+x+' / '+z)
 Object.assign(g.player,at);tick(.051)
}
function leave(b){
 walk(0,12.72);press(/Leave/);tick(.1)
 assert.equal(g.inside,null)
 assert.equal(g.banks.active?.phase,'escape')
 assert.equal(g.banks.active.branch,b)
}
function unobservedInRoom(room){
 for(const m of room.monitors){
  assert.equal(g.banks.witness(),true)
  const ray=g.strike.trace(new T.Vector3(m.x,m.y,m.z+.7),new T.Vector3(0,0,-1),1.05)
  assert.equal(ray?.material,'metal')
  assert.equal(ray?.monitor,m)
  ray.apply()
  assert(m.broken)
 }
 assert.equal(g.banks.witness(),false)
}
function payout(b,amount,before){
 assert.equal(g.money,before,'carried cash cannot already be spendable')
 assert.equal(g.banks.remaining(b),0)
 assert(g.stars>=3)
 g.stars=g.heat=0;tick(.1)
 assert.equal(g.money,before,'no payment on the threshold')
 g.player.x=b.x+b.s*39;tick(.1)
 assert.equal(g.banks.active,null)
 assert.equal(g.banks.hud,null)
 assert.equal(g.money,before+amount)
 assert.equal(g.saved.money,g.money)
 assert.deepEqual(g.escaped,{b,amount})
 assert(g.banks.remaining(b)>=359)
 const reloaded=makeBanks(g,g.saved)
 assert(reloaded.remaining(b)>=359)
 assert.equal(reloaded.active,null)
 tick(.3);assert.equal(g.money,before+amount)
 g.banks=reloaded
}
assert.equal(branches.length,3)
assert.equal(branches.filter(b=>b.story).length,1)
const [story,shop,office]=branches
assert.equal(makeBanks(g,{bankCooldowns:{[story.id]:'x'}}).remaining(story),0)
assert.equal(makeBanks(g,{bankCooldowns:{[story.id]:Date.now()-1}}).remaining(story),0)
g.canRobBank=b=>!b.story
enter(story)
walk(0,5.68);press(/Speak to the crew/)
assert.equal(g.banks.active,null)
g.canRobBank=()=>true
press(/Rob Ostra Vale Bank/)
assert.equal(g.banks.hud.title,story.name)
assert.equal(observer(g,g.player),'alarm')
tick(.95);assert.equal(g.stars,0)
tick(.26);assert.equal(g.stars,3)
assert.equal(g.banks.active.amount,150)
walk(5.8,.93);press(/Wait for the tellers/)
const held=g.banks.active.amount
tick(1);assert.equal(g.banks.active.amount,held)
walk(0,5.89);tick(7.15)
assert.equal(g.banks.active.phase,'ready')
assert.equal(g.banks.active.amount,1200)
assert(g.confronted)
walk(6,1);press(/Open vault/)
tick(3)
assert.equal(g.banks.active.amount,1200)
assert(Math.abs(g.banks.hud.progress-.5)<.01)
walk(0,6);tick(1.05)
assert(Math.abs(g.banks.active.vault-3)<1e-6)
walk(6,1);tick(3.15)
assert.equal(g.banks.active.phase,'full')
assert.equal(g.banks.active.amount,2700)
press(/Vault emptied/)
assert.equal(g.banks.active.amount,2700)
leave(story);payout(story,2700,91)
enter(story);walk(0,5.74);press(/Reopens in/)
assert.equal(g.banks.active,null)
g.space.cancel()
console.log('PASS story lock · bank staff · guard · timed bag · timed vault · escape-only payout · saved cooldown')
const room=enter(shop)
unobservedInRoom(room)
walk(0,5.75);press(/Rob Sunwash Mutual/)
tick(2.1);assert.equal(g.banks.active.amount,300)
leave(shop)
assert.equal(g.stars,0)
tick(4.1);assert.equal(g.stars,3)
payout(shop,300,2791)
console.log('PASS bank props · delayed alert · early exit · partial payment · separate cooldowns')
enter(office)
g.weapon=2;g.aim=true
g.yaw+=Math.PI/2;tick(.6)
assert.equal(g.banks.active,null)
g.yaw-=Math.PI/2;tick(.12)
assert.equal(g.banks.active,null)
tick(.16);assert.equal(g.banks.active?.branch,office)
walk(0,6);tick(2.1)
assert(g.banks.active.amount>0)
g.death={};tick(.05)
assert.equal(g.lost,office)
assert.equal(g.banks.active,null)
assert.equal(g.banks.remaining(office),0)
assert.equal(g.money,3091)
g.space.cancel()
g.heat=g.stars=0
enter(office)
walk(0,6);press(/Rob Verdant Quay/)
tick(8.1);leave(office)
payout(office,1200,3091)
console.log('PASS aimed start · death forfeiture · retry · three names & entrances · counter-only payout')
const store=buildings.find(b=>b.hero==='store')
g.space.enter(store.doors[0]);tick(.1)
assert.equal(g.inside.room.monitors.length,1)
assert.equal(observer(g,g.player),'camera')
unobservedInRoom(g.inside.room)
const resident=g.inside.room.people[0]
resident.hp=0;tick(34)
assert.equal(resident.active,true)
tick(1.3);assert.equal(resident.active,false)
g.space.cancel()
console.log('PASS shop prop · streamed room resident cleanup')

// Exercise the real story contact, controller, travel, objective and receipt together.
// Only the approach to the front door and the end of the outdoor pursuit are staged.
import {makeCrew} from '../source/crew.js'
import {jobs,updateJob} from '../source/jobs.js'
import {updatePlayer} from '../source/play.js'
import {human} from '../source/models.js'
Object.assign(g,{
  keys:new Set(),progress:6,completed:[0,1,2,3,4,5],money:100,hp:100,armor:35,
  ragdolls:{has(){return false},clear(){}},clearTeam(){},request(){},panel(key){g.menu=key},
  solid(){return false},makeContact(id,x,z,yaw,name){return {x,z,yaw,name,contactId:id,active:true,hp:100}},
  shake:0,foot:0,muzzle:0,confirm:0,delay:0,hitTime:0,actionTime:0,cut:0,flash:0
})
g.player.model=human(1,0,'player')
g.player.time=0
g.banks=makeBanks(g,null)
g.crew=makeCrew(g,branches)
const offer=g.crew.people[9]
g.crew.talk(offer.n)
assert.equal(g.menu,'offer')
g.crew.accept()
assert.equal(g.job.id,9)
assert(g.job.assigned)
enter(story)
function advance(input,seconds){
 g.keys=new Set(input)
 const dt=1/60
 for(let step=0;step<Math.round(seconds*60);step++){
  g.t+=dt;g.frame++;updatePlayer(g,dt);updateJob(g,dt)
  g.space.update(dt);g.banks.update(dt);g.crew.update(dt)
 }
}
advance(['KeyW'],2.6);advance([],.12)
press(/Rob Ostra Vale Bank/)
advance([],8.2)
assert.equal(g.job.step,1)
assert.equal(g.banks.active.amount,1200)
advance(['KeyS'],2.54);advance([],.12)
press(/Leave/)
tick(.1)
assert.equal(g.banks.active.phase,'escape')
assert.equal(g.money,100)
g.player.x=story.x+47
g.stars=g.heat=0
tick(.1)
assert.equal(g.job,null)
assert.equal(g.menu,'receipt')
assert.equal(g.receipt.bag,1200)
assert.equal(g.receipt.amount,jobs[9][2])
assert.equal(g.money,1300+jobs[9][2])
assert.equal(g.saved.money,g.money)
assert.equal(g.progress,7)
assert.deepEqual(g.completed,[0,1,2,3,4,5,9])
console.log('PASS Closing Tide contact · W/E/S controller path · objective · cash plus separate story reward · receipt')
