// Regression cases for actual E actions, menu callbacks, avatar rig and reporting.
// Run directly with node outputs/tests/social.mjs. Not imported by the game.
import assert from 'node:assert/strict'
import {makeActions} from '../source/actions.js'
import {human} from '../source/models.js'
import {Sound} from '../source/audio.js'
import {makeRagdolls} from '../source/ragdoll.js'
import {Vector3} from '../source/three.module.min.js'
import {caps} from '../source/play.js'
import {advanceReport,installReports,clearMemory} from '../source/reports.js'

const nop=()=>{}
let passed=0
function check(s,fn){fn();passed++;console.log('pass',s)}
function actor(i=1,x=0,z=-1){
 return {i,x,z,y:0,hp:100,role:'civilian',active:true,model:{visible:true,userData:{avatar:i}},panic:0}
}
function game(){
 const g={
  player:{x:0,y:0,z:0,yaw:0,dy:0,speed:0},t:5,yaw:0,hour:14,night:0,keys:new Set(),menu:'',money:350,
  hp:100,injured:-20,weapon:0,choice:0,reserve:[0,0,12,30,6,30],clips:caps.slice(),
  cars:[],people:[actor()],stars:0,heat:0,saves:0,sound:{fx:nop,voice:(...v)=>g.lastVoice=v},
  space:{doors:[],solid:()=>false},city:{fabric:{points:[]}},pier:{points:[]},
  notify:s=>g.message=s,save:()=>++g.saves,request:nop,solid:()=>false,los:()=>true
 }
 installReports(g)
 g.actions=makeActions(g)
 return g
}
function room(n){
 return {a:{y:0},b:{id:37},f:0,points:[],room:{people:[n]}}
}
function talk(g){
 g.actions.refresh();assert.match(g.prompt?.name,/^Talk/)
 g.actions.handle('KeyE');assert.equal(g.menu,'social')
 return g.dialogue
}
function body(g){
 const n=g.people[0];n.hp=0
 g.player.model=human(20,1,'player')
 g.actions.refresh();assert.equal(g.prompt.name,'Loot')
 return n
}
function step(g,count=48){
 for(let i=0;i<count&&g.loot;i++){g.t+=.02;g.actions.special(.02)}
}
function draw(){
 const buttons=[],labels=[]
 const c={save:nop,restore:nop,createLinearGradient:()=>({addColorStop:nop}),beginPath:nop,
  moveTo:nop,lineTo:nop,stroke:nop,measureText:s=>({width:s.length*9})}
 return {W:1260,H:760,c,box:nop,dot:nop,portrait:nop,icon:nop,fit:s=>labels.push(s),txt:s=>labels.push(s),caps:s=>labels.push(s),
  zone(x,y,w,h,fn,on=true){if(on)buttons.push(fn);return false},buttons,labels}
}
function random(numbers,run){
 const old=Math.random
 try{Math.random=()=>numbers.shift()??.56;run()}finally{Math.random=old}
}

check('three nearby visitors have distinct speakers, subtitles and voice seeds',()=>{
 const g=game(),names=new Set(),voices=new Set()
 for(const i of [45,46,47]){
  const n=actor(i);n.guest=true;g.people=[n]
  const d=talk(g);assert.equal(d.role,'Pier visitor')
  g.social.key('Digit1');assert.equal(g.menu,'')
  assert.equal(g.subtitle.n,n);assert.equal(g.subtitle.mood,'friendly')
  assert.equal(g.lastVoice[1],'friendly');names.add(g.subtitle.name);voices.add(g.lastVoice[0])
  const ui=draw();g.social.hud(ui)
  assert.ok(ui.labels.includes(d.name));assert.ok(ui.labels.includes(g.subtitle.text))
 }
 assert.equal(names.size,3);assert.equal(voices.size,3)
 g.t+=4;g.actions.refresh();assert.equal(g.subtitle,null)
})
check('repeat greetings, drawn equipment and star level affect mood',()=>{
 const g=game(),n=g.people[0]
 talk(g);g.social.key('Enter')
 const welcome=g.subtitle.text
 assert.ok(n.greetedUntil>g.t)
 talk(g);g.social.key('KeyE');assert.notEqual(g.subtitle.text,welcome)
 g.weapon=1;assert.equal(talk(g).mood,'scared');g.social.key('Escape')
 g.weapon=0;g.stars=2;g.social.key('Escape');assert.equal(talk(g).mood,'scared')
 g.social.key('Digit1');assert.equal(g.subtitle.mood,'scared')
 g.t+=31;g.stars=0;talk(g);g.social.key('Space');assert.equal(g.subtitle.text,welcome)
})
check('clickable menu and keyboard assign a named and distant waypoint',()=>{
 const g=game(),ui=draw();talk(g);g.social.draw(ui)
 assert.deepEqual(ui.labels.filter(t=>['Greet','Ask for directions','Insult','Rob'].includes(t)),['Greet','Ask for directions','Insult','Rob'])
 assert.ok(ui.labels.includes('Unarmed'));assert.equal(ui.buttons.length,4)
 random([0],()=>ui.buttons[1]());assert.equal(g.waypoint.label,'Maris Apartments')
 assert.ok(g.subtitle.text.includes(g.waypoint.label))
 talk(g);g.social.key('ArrowDown');random([.999],()=>g.social.key('Enter'))
 assert.equal(g.waypoint.label,'Sunwash Wheel')
 assert.ok(Math.hypot(g.waypoint.x,g.waypoint.z)>22)
})
check('insult response rolls fight or flee, stays angry and clears on recycle',()=>{
 for(const [roll,flight] of [[.1,false],[.97,true]]){
  const g=game(),n=g.people[0]
  talk(g);random([roll],()=>g.social.key('Digit3'))
  assert.equal(g.subtitle.mood,'angry');assert.ok(n.angryUntil>g.t)
  assert.equal(n.scaredUntil>g.t,flight)
  assert.equal(talk(g).mood,'angry');g.social.key('Digit1')
  g.t+=23;assert.equal(talk(g).mood,'friendly');g.social.key('Escape')
  clearMemory(n);assert.equal(n.angryUntil,0);assert.equal(n.greetedUntil,0)
 }
})
check('frightening an active caller interrupts reporting',()=>{
 const g=game();assert.equal(g.crime(1),'pending')
 assert.equal(talk(g).mood,'scared');g.social.key('Digit3');advanceReport(g,4)
 assert.ok(!g.reporting&&!g.stars&&g.reportStoppedUntil>g.t)
})
check('dialogue skips disabled replies on arrow keys, Tab, Shift+Tab and bumper navigation',()=>{
 const g=game(),d=talk(g)
 g.social.key('ArrowUp');assert.equal(d.index,2)
 g.social.key('Tab');assert.equal(d.index,0)
 g.social.key('Tab',true);assert.equal(d.index,2)
 g.social.key('ArrowDown');assert.equal(d.index,0)
 g.weapon=1;g.social.key('Tab',true);assert.equal(d.index,3)
 g.social.key('Escape')
})
check('rob checks drawn state, pays once, and avoids self-reporting',()=>{
 const g=game(),n=g.people[0]
 talk(g);g.social.key('Digit4')
 assert.equal(g.menu,'social');assert.equal(g.money,350)
 g.social.key('Escape');g.weapon=2;talk(g);g.social.key('Digit4')
 const reward=g.money
 assert.ok(reward>=358&&reward<=392&&n.robbed)
 assert.ok(!g.reporting&&!g.stars&&g.unseenUntil>g.t);assert.equal(g.saves,1)
 talk(g);g.social.key('Digit4');assert.equal(g.money,reward)
 const ui=draw();g.social.draw(ui);assert.ok(ui.labels.includes('Empty pockets'))
 clearMemory(n);assert.equal(n.robbed,false)
})
check('another pedestrian sees the theft and completes a delayed call',()=>{
 const g=game(),w=actor(2,0,8);g.people.push(w);g.weapon=2
 talk(g);g.social.key('Digit4');assert.equal(g.reporting.actor,w)
 assert.equal(g.stars,0);advanceReport(g,4);assert.equal(g.stars,1)
})
check('contact zero overrides a nearby person and prop, with alternate small talk',()=>{
 const g=game(),n=actor(7,.3,-2)
 n.contactId=0;n.name='Ivo';g.people.push(n)
 g.actions.add({kind:'food',x:0,z:0});g.crew={talk:o=>g.offer=o}
 g.actions.refresh();assert.equal(g.prompt.name,'Talk to Ivo')
 g.actions.handle('KeyE');assert.equal(g.offer,n)
 g.actions.handle('BracketLeft');assert.match(g.prompt.name,/Ivo/)
 g.actions.handle('KeyE');assert.equal(g.dialogue.role,'Crew contact')
})
check('shopkeepers use the same menu and remember an encounter across floor streaming',()=>{
 const g=game(),clerk=()=>({...actor(5,.1,-2.57),job:'cashier'})
 g.inside=room(clerk());assert.equal(talk(g).role,'cashier')
 g.social.key('Digit3');g.inside=room(clerk())
 assert.equal(talk(g).mood,'angry');g.social.key('Escape')
 g.t+=46;g.inside=room(clerk());assert.equal(talk(g).mood,'friendly')
})
check('bank actions preserve priority, staff block personal robbery and stay busy during a raid',()=>{
 const g=game()
 g.inside=room({...actor(),job:'teller'})
 g.inside.points.push({kind:'counter',x:0,z:-1.93},{kind:'vault',x:0,z:-4})
 g.banks={counterLabel:()=> 'Collect',counter:()=>g.done=true,vaultLabel:()=> 'Wait',vault:()=>g.wait=true}
 g.actions.refresh();assert.equal(g.prompt.name,'Collect')
 g.actions.handle('KeyE');assert.equal(g.done,true)
 g.actions.cycle(1);assert.equal(talk(g).role,'teller')
 g.weapon=2;g.social.key('Digit4');assert.equal(g.money,350)
 g.social.key('Escape');g.banks.active={}
 g.actions.refresh();assert.equal(g.prompt.n,1)
 g.player.z=-4;g.actions.handle('KeyE');assert.equal(g.wait,true)
})
check('walls, floor separation, unconscious actors and hidden actors cannot start dialogue',()=>{
 const g=game(),n=g.people[0]
 for(const flag of [{down:1},{active:false},{y:3},{x:5},{model:{visible:false}}]){
  g.people=[{...n,...flag}];g.actions.refresh();assert.equal(g.prompt,null)
 }
 g.people=[n];g.solid=()=>true;g.actions.refresh();assert.equal(g.prompt,null)
 n.hp=0;g.actions.refresh();assert.equal(g.prompt,null)
})
check('loot animation lowers and restores the hips, then awards once with no witnesses',()=>{
 const g=game(),n=body(g),hips=g.player.model.userData.rig.hips
 g.actions.handle('KeyE');assert.ok(g.loot);step(g,23)
 const ui=draw();g.social.hud(ui);assert.ok(ui.labels.includes('Searching'))
 assert.equal(g.player.anim,'loot');assert.ok(hips.position.y<.63)
 const hand=g.player.model.userData.rig.limbs[1].digit.getWorldPosition(new Vector3())
 assert.ok(hand.y>.11&&hand.y<.34&&hand.z<-.5&&Math.abs(hand.x)<.23)
 assert.equal(g.money,350);assert.ok(!n.looted)
 step(g);assert.ok(hips.position.y>.88&&n.looted&&!g.loot)
 assert.ok(g.money>=353&&g.money<=372);assert.match(g.message,/Picked up/)
 assert.ok(!g.reporting&&!g.stars&&g.unseenUntil>g.t)
 g.actions.handle('KeyE');assert.ok(!g.loot);assert.equal(g.saves,1)
})
check('settled physics bodies are lootable at the simulated position, then disappear',()=>{
 const g=game(),n=body(g)
 n.model=human(7,0,'civilian');n.model.position.set(n.x,n.y,n.z);n.yaw=0
 g.ragdolls=makeRagdolls(g);assert.ok(g.ragdolls.start(n,{dead:true,vz:-2}))
 for(let i=0;i<240;i++)g.ragdolls.update(1/60)
 const s=g.ragdolls.state(n);assert.ok(s.dead&&s.floorTouch&&s.velocity<2.7)
 g.player.x=n.x;g.player.z=n.z+.86
 g.actions.handle('KeyE');assert.ok(g.loot);step(g);assert.ok(n.looted)
 g.checkDeath(n,36);assert.ok(!n.active&&!g.ragdolls.has(n))
 g.actions.refresh();assert.equal(g.prompt,null)
})
check('patrol always drops the matching slot and rounds, no magazine refill or reserve overflow',()=>{
 const g=game(),n=body(g)
 n.role='cop';n.weapon=3;g.reserve[3]=998;g.clips[3]=5
 g.actions.handle('KeyE');step(g)
 assert.equal(g.choice,3);assert.equal(g.weapon,3);assert.equal(g.reserve[3],1000);assert.equal(g.clips[3],5)
 assert.match(g.message,/\+2 rounds/)
})
check('civilian tables offer cash alone, bonus rounds, or a rare equipment drop',()=>{
 for(const [roll,weapon,bonus] of [[[.5,.99,.99],0,0],[[.5,.99,.04,0],0,4],[[.5,.01],2,caps[2]]]){
  const g=game();body(g);g.actions.handle('KeyE')
  step(g,46);random(roll,()=>step(g,1))
  assert.equal(g.money,363);assert.equal(g.weapon,weapon);assert.equal(g.reserve[2],12+bonus)
 }
})
check('looting under observation reports a crime, and bodies expire after 35 seconds',()=>{
 const g=game(),n=body(g),w=actor(8,0,4);g.people.push(w)
 g.actions.handle('KeyE');step(g);assert.equal(g.reporting.actor,w)
 advanceReport(g,4);assert.equal(g.stars,1)
 assert.equal(g.checkDeath(n,34.8),false);assert.equal(g.checkDeath(n,.3),true)
 assert.ok(!n.active&&!n.model.visible)
 clearMemory(n);assert.equal(n.looted,false)
})
check('movement, damage, cancel, departure and corpse expiry interrupt payout',()=>{
 for(const cancel of [
  g=>g.actions.handle('KeyW'),g=>g.injured=g.t,g=>g.actions.handle('Escape'),
  g=>g.player.x=5,g=>g.checkDeath(g.people[0],36),g=>g.actions.cancel()]){
  const g=game(),n=body(g);g.actions.handle('KeyE');step(g,18);cancel(g);step(g)
  assert.ok(!g.loot&&!n.looted&&g.saves===0);assert.equal(g.money,350)
 }
})
check('voice envelopes respond to mood and debounce rapid overlapping calls',()=>{
 const s=new Sound(),notes=[]
 const frequency=()=>({setValueAtTime(v){this.base=v},exponentialRampToValueAtTime:nop})
 s.master={};s.c={state:'running',currentTime:1,createOscillator:()=>({frequency:frequency()})}
 s._filter=()=>({frequency:frequency()});s._gain=()=>({connect:nop})
 s._play=(src,out,t,amp,len)=>notes.push({t,amp,len,f:src.frequency.base})
 s.voice(3,'friendly');s.voice(3,'angry');assert.equal(notes.length,4)
 assert.ok(notes.every((r,i)=>r.f>0&&r.amp>0&&r.len>0&&(!i||r.t>notes[i-1].t)))
 s.c.currentTime++;s.voice(3,'scared');assert.equal(notes.length,8)
 assert.ok(notes[4].f>notes[0].f&&notes[4].len<notes[0].len)
 s.c.currentTime++;s.voice(3,'angry');assert.equal(notes.length,11)
 s.c.state='suspended';s.c.currentTime++;s.voice(1);assert.equal(notes.length,11)
})
console.log(passed+' social and loot checks passed')
