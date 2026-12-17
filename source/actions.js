import * as T from './three.module.min.js'
import {makeSocial} from './social.js'
import {pierPoint} from './wheel.js'
import {pose,dist,mix,clamp} from './world.js'
import {useSite,nearby} from './play.js'
const {PI,sin,cos,hypot,abs,floor,max,min}=Math
const V=T.Vector3
const front=.51,turn=240,interval=turn/28
const ticket={...pierPoint(-5.55,7.38),kind:'ticket'}
const stations=['Home','Ammo','Clothes','Repaint']
const services=['Save at Maris','Ammo + armor   $65','Change outfit','Repaint   $90']
export function makeActions(g){
 const p=g.player,fab=g.city.fabric,points=[...fab.points,...g.pier.points,ticket]
 const social=g.social=makeSocial(g)
 const types=new Map(),bins=new Map()
 let picks=[],last='',selected=0
 function register(kind,name,action,range=1.94){types.set(kind,{name,action,range})}
 function add(o){
  const id=floor(o.x/10)*1000+floor(o.z/10)
  if(!bins.has(id))bins.set(id,[])
  bins.get(id).push(o)
 }
 for(let d of g.space.doors){
  const b=d.b
  add({...d,kind:'enter',door:d})
  add({...b.world((b.kind==='villa'?1.12:1.24)+b.local(d).x,d.side*(b.d/2+.45)),kind:'bell',door:d})
  add({...b.world(-1.24+b.local(d).x,d.side*(b.d/2+.45)),kind:'lock',door:d})
 }
 for(let o of points)add(o)
 function charge(n,then){
  if(g.money<n){g.notify('You need $'+n);return}
  g.money-=n;then();g.sound.fx('pay');g.save()
 }
 const snack=(n,hp,name)=>charge(n,()=>{g.hp=min(100,g.hp+hp);g.notify(name+'  ·  Health '+Math.ceil(g.hp))})
 const rest=o=>{
  g.rest={...o,return:{x:p.x,y:p.y,z:p.z,yaw:p.yaw}}
  p.speed=0;g.crouch=g.cover=false
 }
 function stand(){
  if(g.rest){Object.assign(p,g.rest.return);g.rest=null;g.snap=true}
 }
 register('sit','Sit down',rest,1.87)
 register('lean','Lean on rail',rest)
 register('food','Fresh fruit   $6',()=>snack(6,30,'Fruit cup'),2.49)
 register('drink','Buy a drink   $3',()=>snack(3,15,'Cold drink'),2.3)
 register('phone','Call the crew',()=>{g.sound.fx('phone');g.notify(g.progress<6?'Ivo   /   Check Crew jobs for the next run':'Sera   /   The harbor is ours')})
 register('atm',()=> 'ATM   /   Deposit $50   ·   Balance $'+g.bank,()=>charge(50,()=>{g.bank+=50;g.notify('Deposited  ·  Balance $'+g.bank)}))
 register('withdraw',()=> 'ATM   /   Withdraw $50   ·   Balance $'+g.bank,()=>{
  if(g.bank<50){g.notify('Deposit funds first');return}
  g.bank-=50;g.money+=50;g.sound.fx('pay');g.save();g.notify('Cash withdrawn   +$50')
 })
 register('service',o=>o.type==='Repaint'&&(!g.car||g.car.type==='bike'||g.car.type==='boat')?'Bring a car for a repaint':services[stations.indexOf(o.type)],()=>useSite(g),12)
 register('save','Save at Maris',()=>{if(g.save()){g.sound.fx('pay');g.notify('Saved at Maris Apartments')}})
 register('trunk',o=>o.c.trunk?'Close trunk':'Open trunk',o=>g.auto.trunk(o.c),2.14)
 register('honk','Honk',()=>g.sound.fx('horn'))
 register('ticket','Ride the wheel   $10',()=>charge(10,board),3.08)
 register('enter',o=>(g.space.locks.has(o.door)?'Locked  ·  ':'Enter ')+o.b.title,o=>g.space.enter(o.door),2.84)
 register('exit','Leave',o=>g.space.leave(o.door),2.91)
 register('driveout','Drive outside',o=>g.space.leave(o.door,true),100)
 register('lock',o=>g.space.locks.has(o.door)?'Unlock door':'Lock door',o=>g.space.toggle(o.door),1.85)
 register('bell','Ring doorbell',o=>{g.sound.fx('doorbell');g.notify(o.door.b.title+'   ·   '+(g.space.locks.has(o.door)?'No answer':'Come in'))},1.9)
 register('arcade','Play Rift Taxi',()=>{g.arcade={time:0,lane:1,score:0,rows:[],next:0};g.sound.fx('success')},2.22)
 register('counter',()=>g.banks.counterLabel(),()=>g.banks.counter(),2.08)
 register('vault',()=>g.banks.vaultLabel(),()=>g.banks.vault(),2.08)
 register('contact',o=>'Talk to '+o.n.name,o=>g.crew.talk(o.n),3.04)
 register('talk',o=>'Talk   ·   '+social.name(o.n),o=>social.open(o.n),3.1)
 register('loot','Loot',o=>social.loot(o.n),1.62)
 register('stairs','Stairs',o=>travel(o.to,'stairs'),1.92)
 register('lift','Use elevator',()=>{g.lift={to:(g.inside.f+1)%(g.inside.b.levels+1)};g.sound.fx('doorbell')},2.14)
 function travel(to,mode){
  g.lift=null
  if(to===g.inside.f)return
  g.travel={to,mode,time:0};g.sound.fx(mode==='stairs'?'step':'enter')
 }
 function refresh(){
  picks=[];g.prompt=null;g.near=null
  if(g.subtitle?.until<=g.t)g.subtitle=null
  if(g.loot&&g.ragdolls?.has(p))g.loot=null
  if(g.loot||g.death||g.entry||g.travel||g.arcade||g.lift||g.ragdolls?.has(p))return
  if(g.ride){
   const r=g.ride
   if(g.t>=r.start&&g.t<r.end)g.prompt={name:'Finish ride    ·    C   Change view',n:1}
   return
  }
  if(g.rest){g.prompt={name:'Stand up',n:1};return}
  nearby(g)
  function offer(o,boost=0){
   const def=types.get(o.kind)
   if(!def)return
   const d=dist(p,o)
   if(d>def.range)return
   const name=o.label||(typeof def.name==='function'?def.name(o):def.name)
   const score=d+boost-((p.x-o.x)*sin(g.yaw)+(p.z-o.z)*cos(g.yaw))*.15
   picks.push({o,def,name,score})
  }
  if(g.car){
   if(g.inside)offer({...p,kind:'driveout',door:g.inside.b.doors[0]},-5)
   if(g.site?.type==='Repaint')offer({...g.site,kind:'service'},-13)
   offer({x:p.x,z:p.z,kind:'honk'})
  }else if(g.inside){
   // Talk is bound to the actual occupant, never to an empty desk.
   for(let q of g.inside.points)if(q.kind!=='talk')offer(q,q.kind==='counter'||q.kind==='vault'?-2:q.kind==='lock'?.34:0)
  }else{
   const key=floor(p.x/10)*1000+floor(p.z/10)
   for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++){
    const near=bins.get(key+1000*m+n)
    if(!near)continue
    for(let q of near){
     offer(q,q.kind==='enter'?-.75:0)
     if(q.kind==='atm')offer({...q,kind:'withdraw'},.01)
    }
   }
   if(g.site)offer({...g.site,kind:'service'},g.site.type==='Home'?.87:1.29)
   if(g.near){const a=g.auto.rear(g.near);if(a)offer({...a,kind:'trunk',c:g.near})}
  }
  g.life?.nearby(offer);g.saga?.nearby(offer)
  social.nearby(offer)
  picks.sort((a,b)=>a.score-b.score)
  // A balance, lock status or trunk label change should not change the next E action.
  const sig=picks.map(({o})=>o.kind+':'+(o.label||o.type||o.c?.i||o.n?.i||'')).join('|')
  if(last!==sig){selected=0;last=sig}
  if(picks.length)g.prompt={name:picks[selected].name,n:picks.length,index:selected}
 }
 function cycle(dir){
  if(g.lift){
   const n=g.inside.b.levels+1
   g.lift.to=(g.lift.to+dir+n)%n
  }else if(picks.length){selected=(selected+dir+picks.length)%picks.length;refresh()}
  g.sound.fx('click')
 }
 function use(){
  if(g.ride){
   const r=g.ride
   if(g.t>r.start&&g.t<r.end){g.spin+=r.end-g.t;r.start=g.t-turn;r.end=g.t;g.snap=true}
   return
  }
  if(g.rest)return stand()
  if(g.lift)return travel(g.lift.to,'lift')
  if(g.arcade){g.arcade=null;return}
  if(g.travel)return
  refresh()
  const item=picks[selected]
  if(!item)return
  g.fire=g.tap=g.aim=false
  item.def.action(item.o);refresh()
 }
 function board(){
  const ready=g.t+5.44
  const start=Math.ceil((ready+g.spin)/interval)*interval-g.spin
  g.ride={start,end:start+turn,walk:g.t,x:p.x,z:p.z}
  g.climb=null;g.weapon=0;g.reload=g.actionTime=0;g.cover=g.crouch=false;g.notify('Sunwash Wheel   ·   Boarding')
 }
 function ride(dt){
  const r=g.ride,t=g.t-r.start,off=g.t-r.end
  p.model.visible=true
  if(t<-.93){
   const u=clamp((g.t-r.walk)/4.56)
   const line=[{x:r.x,z:r.z},pierPoint(-3.41,7.32),pierPoint(-2.53,3.39),pierPoint(0,2.41)]
   const idx=min(2,floor(u*3)),a=line[idx],b=line[idx+1],k=u*3-idx
   Object.assign(p,{x:mix(a.x,b.x,k),y:idx===2?.57*k:0,z:mix(a.z,b.z,k),yaw:k===1?front:Math.atan2(a.x-b.x,a.z-b.z),speed:u===1?0:2.32})
   pose(p,u===1?'idle':'walk',dt)
  }else if(t<0){
   const u=clamp(1+t/.93)
   Object.assign(p,pierPoint(t*.51,2.41*(1-u)),{y:.59+.42*u+.26*sin(PI*u),yaw:front,speed:1.3})
   pose(p,'climb',dt)
  }else if(off<0){
   if(!r.seated){g.yaw=front+PI+.48;g.pitch=.204;g.snap=true;r.seated=true;g.sound.fx('doorbell')}
   const a=t*PI/120
   Object.assign(p,pierPoint(19.6*sin(a),0),{y:23.4-19.6*cos(a)-2.59,yaw:g.yaw,speed:0})
   pose(p,'sit',dt);p.model.visible=false
  }else{
   const k=clamp(off/1.72),a=clamp(k*2)
   Object.assign(p,pierPoint(-max(0,k-.46)*4.76,4.24*k),{y:1.01*(1-k),yaw:front+PI,speed:2.3})
   pose(p,'walk',dt)
   if(k===1){g.ride=null;g.snap=true;g.yaw=front+PI;g.pitch=.09;g.sound.fx('exit');g.notify('Back on the pier')}
  }
 }
 function camera(camera){
  const r=g.ride
  if(!r)return false
  if(g.t>=r.start&&g.t<r.end){
   const reach=r.cabin?.49:2.86
   camera.position.set(p.x+sin(front)*reach,p.y+1.24,p.z+cos(front)*reach)
   camera.rotation.set(-g.pitch,g.yaw,0,'YXZ')
   camera.fov=r.cabin?68:63
  }else{
   const q=pierPoint(-.19,11.2)
   camera.position.set(q.x,3.34,q.z);camera.lookAt(p.x,1.83,p.z);camera.fov=50
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  return true
 }
 function special(dt){
  p.speed=0
  if(g.loot)return social.collect(dt)
  if(g.travel)return g.space.travel(dt)
  if(g.ride)return ride(dt)
  if(g.rest){
   const s=g.rest
   if(['KeyW','KeyS','KeyA','KeyD'].some(k=>g.keys.has(k))){stand();return}
   Object.assign(p,{x:s.x,z:s.z,y:s.y||0,yaw:s.yaw||0})
   pose(p,s.kind==='sit'?'sit':'idle',dt)
   if(s.kind==='lean')p.model.rotation.x=-.188
   return
  }
  pose(p,'idle',dt)
  const a=g.arcade
  if(a&&!a.over){
   a.time+=dt
   if(a.time>=a.next){a.rows.push({lane:floor(Math.random()*3),y:0});a.next=a.time+max(.42,.82-a.score*.015)}
   for(let r of a.rows){
    r.y+=dt*(.54+min(.59,a.score*.024))
    if(r.y>.762&&r.y<.943&&r.lane===a.lane){a.over=true;g.sound.fx('fail');break}
    if(!r.counted&&r.y>.953){r.counted=1;a.score++;g.sound.fx('click')}
   }
   a.rows=a.rows.filter(q=>q.y<1.03)
  }
 }
 function handle(code){
  if(g.loot){
   if(['Escape','KeyW','KeyA','KeyS','KeyD'].includes(code))g.loot=null
   return true
  }
  if(g.arcade||g.lift){
   if(['Escape','KeyM','KeyP'].includes(code)){g.arcade=g.lift=null;g.keys.clear();return true}
   if(['Enter','KeyE'].includes(code)){use();return true}
   const dir=['ArrowLeft','KeyA','ArrowDown','KeyS','BracketLeft'].includes(code)?-1:['ArrowRight','KeyD','ArrowUp','KeyW','BracketRight'].includes(code)?1:0
   if(dir){if(g.arcade)g.arcade.lane=clamp(g.arcade.lane+dir,0,2);else cycle(dir)}
   return true
  }
  if(g.ride&&code==='KeyC'){g.ride.cabin=!g.ride.cabin;g.notify(g.ride.cabin?'Cabin view':'Panorama view');return true}
  if(code==='KeyE'){use();return true}
  if(code==='BracketLeft'||code==='BracketRight'){cycle(code==='BracketLeft'?-1:1);return true}
  return !!(g.ride||g.rest||g.travel)&&!['Escape','KeyP'].includes(code)
 }
 function cancel(){social.cancel();stand();g.ride=g.lift=g.arcade=null}
 return {register,add,refresh,use,cycle,handle,special,cancel,camera,points,ticket,travel}
}

