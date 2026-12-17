// Run with node outputs/tests/ui-jobs.mjs. These checks drive the release mission,
// prompt and UI callbacks directly, using fixed locations and a text-only canvas.
import assert from 'node:assert/strict'
import {begin,cancel,updateJob,sites,jobs} from '../source/jobs.js'
import {makeActions} from '../source/actions.js'
import {makeCrew,historyFrom} from '../source/crew.js'
import {makeBanks,branches} from '../source/banks.js'
import {caps} from '../source/play.js'
import {interfaceLayer} from '../source/ui.js'
const nop=()=>{}
let count=0
function check(name,run){run();count++;console.log('pass',name)}
function game(){
 const saves=[],p={x:0,y:0,z:0,yaw:0}
 const g={
  player:p,t:0,hour:12,startedAt:0,keys:new Set(),menu:'',money:350,bank:0,hp:100,armor:0,stars:0,
  progress:0,fares:0,cut:0,weapon:0,clips:caps.slice(),reserve:[0,0,0,0,0,0],reload:0,
  cars:[],people:[],jumps:[],found:[],sound:{fx:nop},space:{doors:[]},city:{fabric:{points:[]}},pier:{points:[]},
  special(type,x,z){const c={type,x,z,speed:0,damage:0,reserved:true,active:true};g.cars.push(c);return c},
  enemy(x,z){g.people.push({team:true,active:true,hp:90,x,z})},clearTeam(){g.people=[]},
  notify(s){g.message=s},save(){saves.push([g.progress,g.money]);return true},request:nop,
  crime(n){g.stars+=n},clearHeat(){g.stars=0},spin:0,yaw:0
 }
 g.actions=makeActions(g)
 function go(q=g.job.goal,dt=.02){p.x=q.x;p.z=q.z;updateJob(g,dt)}
 return {g,p,saves,go}
}
const sedan={type:'sedan',speed:0,damage:0}
check('story order, cancellation and quick payouts leave no false ending',()=>{
 const {g,go}=game()
 begin(g,1);assert.ok(!g.job)
 begin(g,0);const current=g.job
 for(const bad of [-1,NaN,1,.5,9]){begin(g,bad);assert.equal(g.job,current)}
 cancel(g);assert.equal(g.cut,0);assert.equal(g.money,350)
 g.car=sedan;begin(g,0);go();assert.equal(g.job.step,1)
 go();assert.equal(g.progress,0);g.clearHeat();go()
 assert.equal(g.cut,0);assert.equal(g.money,900)
 begin(g,0);go();g.clearHeat();go()
 assert.equal(g.progress,1);assert.equal(g.money,1450)
})
check('all six jobs pay once, save the correct totals and advance the active route',()=>{
 const {g,p,go,saves}=game()
 let money=g.money
 for(let id=0;id<6;id++){
  g.car=null
  begin(g,id)
  if(id===0){
   g.car={type:'bike'};go();assert.equal(g.job.step,0)
   g.car=sedan;go();g.clearHeat();go()
  }
  if(id===1){g.car=g.job.ride;updateJob(g,.05);go()}
  if(id===2||id===5){
   go();assert.equal(g.people.length,id===2?4:5)
   for(const n of g.people)n.hp=0
   updateJob(g,.05)
   if(id===5){
    go();assert.equal(g.job.step,3);go();assert.ok(g.job)
    g.clearHeat();go()
   }
  }
  if(id===3){
   g.car=sedan
   for(let k=0;k<144&&g.job;k++)go(g.job.ride,.1)
  }
  if(id===4){
   g.car=g.job.ride;updateJob(g,.02)
   for(let k=0;k<4;k++)go()
  }
  updateJob(g,.1);money+=jobs[id][2]
  assert.equal(g.job,null);assert.equal(g.progress,id+1)
  assert.equal(g.money,money);assert.equal(saves.length,id+1)
  assert.deepEqual(saves.at(-1),[id+1,money])
  assert.equal(g.cut,id===5?4:0)
 }
})
check('starting supplies respect higher balances, set minimums and interrupt a pending reload',()=>{
 const {g}=game()
 g.progress=2;g.weapon=5;g.clips[5]=1;g.reload=.8;g.reserve[2]=144
 begin(g,2)
 assert.deepEqual([g.clips[5],g.reserve[5],g.reserve[2],g.armor,g.reload],[30,120,144,60,0])
 g.armor=100;g.reserve[5]=240;begin(g,2)
 assert.deepEqual([g.reserve[5],g.armor],[240,100])
})
check('lost courier and expired races release reserved vehicles without a payout',()=>{
 const {g,go}=game();g.progress=3;g.car=sedan
 begin(g,3);const van=g.job.ride;van.damage=1;updateJob(g,.05)
 assert.ok(!van.reserved&&!g.job)
 for(const id of [6,7]){
  begin(g,id);go();const rival=g.job.racer
  updateJob(g,91);assert.ok(!g.job&&!rival.active&&!rival.reserved)
 }
 assert.equal(g.money,350)
})
check('races award first place once and fares rotate without advancing the story',()=>{
 const {g,go}=game();g.car=sedan
 for(const id of [6,7]){
  const cash=g.money;begin(g,id)
  if(id===7)g.job.raceLeg=g.job.course.length
  for(let k=0;k<9&&g.job;k++)go()
  assert.equal(g.money,cash+jobs[id][2]+(id===6?150:0))
 }
 const cash=g.money,starts=[]
 for(let i=0;i<4;i++){begin(g,8);starts.push(g.job.fare[4]);go();go()}
 assert.equal(new Set(starts).size,3);assert.equal(starts[0],starts[3])
 assert.equal(g.fares,4);assert.equal(g.money,cash+4*260);assert.equal(g.progress,0)
})
check('two consecutive withdrawals stay selected and cannot overdraft',()=>{
 const {g}=game(),a=g.actions
 a.add({x:0,z:0,kind:'atm'});a.use();a.use()
 assert.deepEqual([g.money,g.bank],[250,100])
 a.cycle(1)
 for(let i=0;i<3;i++){assert.match(g.prompt.name,/Withdraw/);a.use()}
 assert.deepEqual([g.money,g.bank],[350,0])
})
check('store purchase fills ammo and armor, clears reload and rejects duplicate charges',()=>{
 const {g,p}=game()
 g.clips[2]=0;g.reload=.8;Object.assign(p,sites[1])
 g.actions.use();g.actions.use()
 assert.equal(g.money,285);assert.deepEqual(g.clips,caps);assert.equal(g.reserve[5],240)
 assert.equal(g.armor,100);assert.equal(g.reload,0)
})
check('wheel tickets reject short payments and cancel reload when boarding',()=>{
 const {g,p}=game()
 Object.assign(p,g.actions.ticket);g.money=9;g.reload=.34;g.weapon=3
 g.actions.use();assert.ok(!g.ride);assert.equal(g.money,9)
 g.money=10;g.actions.use();assert.ok(g.ride)
 assert.deepEqual([g.money,g.reload,g.weapon],[0,0,0])
})

// Record rendered strings and interact with the same buttons as the browser.
Object.assign(globalThis,{innerWidth:1200,innerHeight:760,devicePixelRatio:1,document:{pointerLockElement:null}})
function screen(g){
 // The text-only canvas does not apply translation matrices. Hit-test the settled positions.
 g.reduceMotion=true
 const labels=[]
 const ctx=new Proxy({measureText:s=>({width:8*s.length}),fillText:(s,x,y)=>labels.push({s,x,y})},{get:(obj,key)=>obj[key]||nop})
 document.createElement=()=>({getContext:()=>ctx})
 g.exp??={mail:[],feed:[]};g.hero??=0;g.saga??={done:0,nearby:nop,marks:nop,icons:()=>[],route:()=>null,tracker:nop};g.life??={overlay:nop,nearby:nop,house:()=>g.inside?.a?.hero==='home'}
 const ui=interfaceLayer(g,{getContext:()=>ctx})
 g.panel=ui.open
 ui.resize()
 const draw=()=>{labels.length=0;ui.draw();return labels.map(q=>q.s)}
 const click=s=>{
  const v=labels.find(q=>q.s===s)
  assert.ok(v,'missing button '+s)
  const scale=Math.min(innerWidth/1300,innerHeight/806)*(g.uiScale||1)
  ui.click({clientX:v.x*scale,clientY:v.y*scale})
 }
 return {ui,draw,click}
}
check('controls document jog, walk, run and sprint modifiers',()=>{
 const {g}=game(),{ui,draw}=screen(g)
 ui.open('controls');const list=draw()
 for(const label of ['Jog by default or steer','Z  /  X','Hold to walk  /  run','SHIFT','Sprint'])assert.ok(list.includes(label))
})
check('HUD shows current cash and ammo during a reload and differentiates entry from exit',()=>{
 const {g}=game(),{draw}=screen(g)
 g.weapon=3;g.clips[3]=4;g.reserve[3]=142;g.reload=.39;g.money=132000
 g.near={type:'cruiser',cop:true}
 const hud=draw()
 for(const label of ['$132,000','4 / 142','RELOADING','F   Carjack cruiser'])assert.ok(hud.includes(label))
 g.entry={mode:'exit'};assert.ok(draw().includes('Exiting vehicle…'))
})
check('kill totals briefly appear alongside the offscreen GPS distance',()=>{
 const {g,p}=game(),{draw}=screen(g)
 g.kills={humans:2,animals:4};g.lastKill=g.t
 g.waypoint={x:p.x+100,z:p.z};g.project=()=>({x:0,y:0,z:2})
 const hud=draw()
 for(const label of ['KILLS','Humans 2   Animals 4','GPS   100 m'])assert.ok(hud.includes(label),label)
 g.t+=3.6
 assert.ok(!draw().includes('KILLS'))
})
function phoneGame(progress=3){
 const {g,p}=game()
 Object.assign(g,historyFrom({played:true,progress}),{
  solid:()=>false,project:()=>({x:.15,y:.2,z:.5}),
  makeContact(contactId,x,z,yaw,name){
   const n={contactId,name,x,z,yaw,hp:100,active:true,model:{visible:true}}
   g.people.push(n);return n
  }
 })
 g.banks=makeBanks(g);g.crew=makeCrew(g,branches)
 return {g,p,...screen(g)}
}
check('Jobs respects locks, routes to the next giver and waits for an in-person offer',()=>{
 const {g,p,ui,draw,click}=phoneGame()
 ui.open('jobs')
 const labels=draw()
 for(const s of ['Available','Completed','Locked','Set waypoint','$1,450'])assert.ok(labels.includes(s),s)
 click('White Water');assert.equal(g.crew.selected,3);assert.equal(g.menu,'jobs');assert.ok(!g.job)
 ui.key('Enter');assert.equal(g.waypoint.contact,3);assert.ok(!g.job)
 p.x=g.waypoint.x;p.z=g.waypoint.z+.95
 g.actions.handle('KeyE');assert.equal(g.menu,'offer')
 const offer=draw();assert.ok(offer.includes('Running Lights')&&offer.includes('Accept job'))
 ui.key('KeyE');assert.equal(g.job.id,3);assert.ok(g.job.assigned)
 assert.ok(draw().includes(g.job.goal.label))
 ui.open('jobs');assert.ok(draw().includes('Active'))
 click('Set waypoint');assert.deepEqual(g.waypoint,g.job.goal)
})
check('phone Jobs accepts pointer selection and keyboard navigation skips locked jobs',()=>{
 const {g,ui,draw,click}=phoneGame(0)
 ui.open('phone');draw();click('Jobs');draw()
 ui.key('ArrowDown');assert.equal(g.crew.selected,6)
 ui.key('ArrowUp');assert.equal(g.crew.selected,0)
 click('Night Fare');assert.equal(g.crew.selected,8);draw()
 click('Set waypoint');assert.equal(g.waypoint.contact,8);assert.equal(g.menu,'')
})
check('nudge opens the suggested job and an inactive offer can be deferred',()=>{
 const {g,ui,draw,click}=phoneGame(1)
 g.crew.update(120);assert.equal(g.inbox.id,1)
 ui.open('phone');draw();click('View job');assert.equal(g.crew.selected,1)
 draw();click('Set waypoint');assert.equal(g.inbox,null)
 g.crew.talk(g.crew.people[1].n);draw();click('Later')
 assert.equal(g.menu,'');assert.ok(!g.job&&!g.offer)
})
check('contact and bank icons draw on the map and the selected contact sets a route',()=>{
 const {g,ui,draw,click}=phoneGame(1)
 ui.open('map');const labels=draw()
 // Markers now use vector paths. Check the legend and address selection
 // without depending on a particular glyph in the host operating system.
 assert.ok(labels.includes('Job')&&labels.includes('Bank')&&labels.includes('Fast travel'))
 click('Jobs');draw()
 ui.key('BracketRight');assert.ok(draw().includes('Lio Venn'))
 ui.key('BracketRight');assert.ok(draw().includes('Sera Dane'))
 ui.key('KeyE');assert.equal(g.waypoint?.contact,1)
 ui.key('Escape');assert.ok(draw().includes('GPS ROUTE'))
})
check('phone saves from inside the apartment and sets a waypoint away from home',()=>{
 const {g,saves}=game(),{ui,draw,click}=screen(g)
 ui.open('phone');draw();click('Save at home')
 assert.equal(g.waypoint.x,sites[0].x);assert.equal(saves.length,0)
 g.inside={a:{hero:'home'}};g.waypoint=null
 ui.open('phone');draw();click('Save at home')
 assert.equal(saves.length,1);assert.equal(g.waypoint,null)
})
check('failed local save keeps the game open',()=>{
 const {g}=game(),{ui,draw,click}=screen(g)
 g.save=()=>false;ui.open('pause');draw();click('Quit');draw();click('Save & return to title')
 assert.equal(g.menu,'')
})
console.log(count,'UI and job checks passed')
