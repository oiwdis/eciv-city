// Afterlight owns a single finite-state contract at a time. No scene, avatar,
// or room reference enters a save. All interactions use the shared E stack.
import {dist,clamp,pose} from './world.js'
import {joinTraffic} from './traffic.js'
import {districts,byId,districtAt,roadAt,land} from './atlas.js'
import {factions,episodes,delivery,postcards} from './afterlight.js'
import {makeTurf,makeCargo,outside,floorPlace,passable} from './turf.js'
import {sagaView} from './saga-ui.js'
const {min,max,abs,floor,sin,cos,atan2,hypot,PI,round}=Math
const coin=n=>'$'+n.toLocaleString('en-US')
const clean=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b?v:a
const list=(v,b)=>Array.isArray(v)?Array.from(new Set(v.filter(o=>Number.isInteger(o)&&o>=0&&o<b))):[]
export function chapterData(old={}){
 old=old||{}
 return {chapter:clean(old.chapter,0,episodes.length),
  rep:factions.map((o,i)=>clamp(Number.isInteger(old.rep?.[i])?old.rep[i]:0,-100,100)),
  owners:factions.map((o,i)=>Number.isInteger(old.owners?.[i])&&factions[old.owners[i]]?old.owners[i]:i),
  discovered:list(old.discovered,10),raided:list(old.raided,10),notes:list(old.notes,postcards.length),
  events:clean(old.events,0,1000000),deliveries:clean(old.deliveries,0,1000000),
  stores:Object.fromEntries(Object.entries(old.stores||{}).filter(([k,t])=>/^\d+$/.test(k)&&t>Date.now()&&t<Date.now()+360001))}
}
export function makeSaga(g){
 const p=g.player,data=g.exp.afterlight=chapterData(g.exp.afterlight)
 const turf=makeTurf(g,data),cargo=makeCargo(g),note=makeCargo(g)
 const buildings=g.city.fabric.buildings
 const dens=factions.flatMap((f,k)=>f.dens.map((name,j)=>{
  const b=buildings.find(o=>o.site===f.id+(j+1)),id=k*2+j
  if(b){
   b.title=name
   // Two villa shells have been converted by their occupants. The island
   // crew runs a private club and the marsh crew uses a freight floor.
   if(b.site==='keys2')b.type='bar'
   if(b.site==='swamp1')b.type='warehouse'
  }
  return {id,faction:k,name,b,door:b?.doors[0],boss:j?f.second:f.boss}
 }))
 const stories=[...episodes,delivery].map((o,id)=>{
  const point=outside(g,o.x,o.z)
  return {...o,...point,id,place:districtAt(point.x,point.z).name}
 })
 const cards=districts.map((d,id)=>{
  const [title,text]=postcards[id]
  return {id,title,text,place:d.name,...outside(g,d.x+(id%2?-12:12),d.z+(id%3===1?28:-28),.4,false)}
 })
 const warPoints=factions.map(f=>{
  const d=byId[f.id]
  return {...outside(g,d.x+11,d.z+29.5,.62,false),name:d.name}
 })
 let scene=null,cut=null,report=null,page='home',offer=null,aimed=-1,incident=null,incidentAt=42,card=null
 let retries=0,pending=null,updated=0,deferredRoom=null
 const cast=new Map()
 const busy=()=>g.job||g.banks?.active||g.guide||g.ride||g.death
 const text=(author,message)=>g.post?.(author,message,true)
 const feed=(author,message)=>g.post?.(author,message,false)
 const resume=()=>{g.menu='';g.keys.clear();g.request?.()}
 const show=(name='home')=>{page=name;g.panel('saga',g.menu==='saga')}
 function waypoint(q,label){
  if(scene||busy()){g.notify('Finish your current assignment first');return}
  if(q.id!==undefined&&stories[q.id]===q)aimed=q.id
  g.waypoint={x:q.x,z:q.z,label}
  g.crew?.mapSet();g.sound.fx('pickup');resume()
 }
 function track(id){
  if(id===episodes.length||id<=data.chapter)waypoint(stories[id],stories[id].contact+' · '+stories[id].title)
 }
 function icons(){
  const rows=[]
  if(!scene&&!busy()){
   for(const id of new Set([data.chapter,episodes.length,aimed])){
    const a=stories[id]
    if(a)rows.push({x:a.x,z:a.z,name:a.contact+' · '+a.title,symbol:a.hero<0?'D':'A',color:a.hero<0?'#6fe0ca':'#ffb455'})
   }
   if(incident&&!incident.done)rows.push({x:incident.q.x,z:incident.q.z,name:incident.title,symbol:'?',color:'#a2eeef'})
  }
  for(const i of data.discovered){
   const o=dens[i]
   if(o.door)rows.push({x:o.door.x,z:o.door.z,name:o.name+(data.raided.includes(i)?' · Cleared':''),symbol:data.raided.includes(i)?'✓':'◆',color:factions[o.faction].color})
  }
  return rows
 }
 function refreshCast(){
  const ids=new Set([data.chapter,episodes.length,aimed])
  for(const [id,n] of cast){
   if(cut&&cut.n===n)continue
   if(!ids.has(id)||dist(p,n)>85||!n.active||n.hp<=0&&dist(p,n)>17){
    turf.remove(n);cast.delete(id)
   }
  }
  if(scene||busy()||g.inside)return
  for(const id of ids){
   const o=stories[id]
   if(!o||cast.has(id)||dist(o,p)>61)continue
   const n=turf.hire(o,{style:7+(id*7)%20,name:o.contact,job:o.hero<0?'Dispatcher':'Afterlight',squad:'giver',hp:100})
   cast.set(id,n)
  }
 }
 function route(){
  if(!scene||cut)return null
  const {q,label}=scene
  return q?{x:q.x,z:q.z,y:q.y??0,label}:null
 }
 function clearIncident(){
  if(!incident)return
  turf.clear('street',true)
  for(const c of incident.cars)turf.release(c)
  incident=null;incidentAt=g.t+88+Math.random()*90
 }
 function cleanScene(keep=false){
  if(!scene)return
  for(const k of ['war','encounter','guards','wave'])turf.clear(k,keep)
  for(const c of [scene.ride,scene.target])turf.release(c)
  cargo.hide();cut=null;scene=null
  g.snap=true;g.waypoint=null
 }
 function payment(amount){
  g.money+=amount;g.sound.fx('pay');g.save()
 }
 function loseRep(i,amount){
  if(!factions[i])return
  data.rep[i]=clamp(data.rep[i]-amount,-100,100)
 }
 function performanceOf(s){
  return {kind:s.kind,seconds:max(0,floor(g.t-s.started)),retries,step:s.step||0,
   ally:s.ally,place:s.story?.place||warPoints[s.region]?.name||districtAt(p.x,p.z).name,
   objectives:s.story?.steps.length||0,den:s.den?.id,client:s.story?.contact}
 }
 function win(){
  const s=scene
  let extra='',closing=s.story?.closing||'',reward=s.reward
  if(s.kind==='story'){
   const a=s.story
   if(a.id===data.chapter)data.chapter++
   const next=episodes[data.chapter]
   extra=next?'Next   /   '+next.contact+' in '+stories[data.chapter].place:'All fifteen chapters completed'
   if(next)text(next.contact,'Meet me in '+stories[data.chapter].place+'. '+next.brief)
   feed(a.contact,closing)
  }else if(s.kind==='delivery'){
   data.deliveries++;extra='Deliveries completed   /   '+data.deliveries
  }else if(s.kind==='raid'){
   const i=s.den.faction
   if(!data.raided.includes(s.den.id))data.raided.push(s.den.id)
   loseRep(i,23);loseRep((i+1)%5,-12)
   closing=s.den.name+' is empty. '+s.den.boss+' left the crew’s share in the case.'
   extra=factions[i].name+'   /   '+turf.mood(i)+'   ·   '+data.raided.length+' of 10 cleared'
   feed('Night Wire',s.den.name+' has gone silent. The street is watching '+factions[i].name+'.')
  }else if(s.kind==='war'){
   data.owners[s.region]=s.ally
   loseRep(s.enemy,32);loseRep(s.ally,-32)
   extra=factions[s.ally].name+'   /   '+turf.mood(s.ally)+'    ·    '+factions[s.enemy].name+'   /   '+turf.mood(s.enemy)
   closing=factions[s.ally].name+' now patrol '+warPoints[s.region].name+'. The old crew has pulled out.'
   feed('Night Wire',closing)
  }else if(s.kind==='store'){
   data.stores[s.store]=Date.now()+360000
   feed('Night Wire','A shop in '+districtAt(p.x,p.z).name+' just closed early.')
   cleanScene();payment(reward);g.notify('Cash drawer  +'+coin(reward)+'   ·   Leave the store')
   return
  }
  report={...performanceOf(s),title:s.title,closing,reward,extra,grade:retries?'Second wind':g.injured>s.started?'Hard earned':'Clean run'}
  cleanScene(true);payment(reward)
  pending=null;g.sound.fx('success');show('complete')
 }
 function fail(reason,again=true){
  if(!scene)return
  const s=scene
  pending=again&&s.checkpoint?{...s.checkpoint,reason}:null
  report={...performanceOf(s),title:s.title,reason}
  cleanScene();g.sound.fx('fail')
  if(pending&&!g.death)show('fail')
  else g.notify(reason+(pending?'  ·  Retry from Afterlight':''),3)
 }
 function cancel(){
  if(scene?.kind==='raid')deferredRoom=g.inside
  cleanScene();pending=null;resume();g.notify('Assignment closed')
 }
 function checkpoint(s){
  const l=g.inside,c=s.ride
  const pos={x:p.x,z:p.z,yaw:g.yaw,b:l?.b,f:l?.f||0}
  s.checkpoint={kind:s.kind,id:s.story?.id,step:s.step,loud:s.loud,region:s.region,ally:s.ally,den:s.den?.id,pos,
   ride:c&&{ref:c,x:c.x,z:c.z,yaw:c.yaw,id:c.terminal||c.id,color:c.color,driving:g.car===c}}
 }
 function resetRide(saved){
  const car=saved.ref
  // Only a scene's own slots may be returned to its pool. The berth remains
  // available to free play, including after a failed launch far out at sea.
  if(car.terminal===saved.id){
   g.auto.reset(car)
   Object.assign(car,{x:saved.x,z:saved.z,yaw:saved.yaw,y:0,speed:0,steer:0,side:0,air:0,
    damage:0,fire:0,wreck:0,alarm:0,hit:0,active:true,driver:false,traffic:false})
  }else if(!car.terminal&&(!car.saga||car.saga==='story'||car.saga==='released')){
   // release() leaves the player's current ride in the world on purpose.
   // On retry, release that same chassis before looking for a clear space.
   car.saga='story'
   turf.release(car)
  }
 }
 function retry(){
  if(!pending||busy())return
  const a=pending;pending=null;retries++
  if(scene)cleanScene()
  g.actions.cancel();g.space.cancel();g.ragdolls.clear(p);g.clearHeat()
  if(g.car)g.car.speed=0
  if(g.entry?.c){
   const parts=g.entry.c.model.userData.parts
   if(g.entry.door)g.entry.door.hinge.rotation.y=0
   parts.boarding=null
  }
  g.car=g.entry=g.loot=g.travel=g.climb=null
  g.swim=g.flight=false;g.reload=g.actionTime=g.hitTime=0
  if(a.pos.b){
   const door=a.pos.b.doors[0]
   g.space.locks.delete(door);g.space.enter(door)
   if(a.pos.f)g.inside=g.space.load(a.pos.b,a.pos.f)
  }
  const y=g.inside?.a.y||0
  Object.assign(p,{x:a.pos.x,z:a.pos.z,yaw:a.pos.yaw,y,base:y,roomBound:!!g.inside,dy:0,vx:0,vz:0,speed:0,down:0})
  p.model.visible=true
  Object.assign(g,{yaw:p.yaw,pitch:.11,hp:100,armor:max(g.armor,45),snap:true,crouch:false,cover:false,fire:false,tap:false,aim:false})
  resume()
  if(a.kind==='raid'){raid(dens[a.den],true);return}
  if(a.kind==='war'){startWar(a.region,a.ally,true);return}
  const o=stories[a.id]
  if(o.hero>=0&&g.hero!==o.hero)g.switchHero(o.hero,true)
  scene=chapter(o,a.loud)
  scene.step=a.step;scene.b=a.pos.b
  if(a.ride)resetRide(a.ride)
  if(a.ride&&o.steps[a.step].kind!=='ride'){
   const c=a.ride
   scene.ride=turf.park(c.id,c.x,c.z,c.yaw,c.ref.color??c.color,'story')
   if(c.driving){
    g.car=scene.ride;g.yaw=c.yaw;g.car.driver=false;p.model.visible=false
    p.x=g.car.x;p.z=g.car.z
   }
  }
  step()
  if(a.loud&&['exit','escape'].includes(scene?.task?.kind))g.alert(3,p)
 }
 function chapter(o,loud){
  return {kind:o.hero<0?'delivery':'story',step:0,title:o.title,story:o,loud,started:g.t,limit:o.limit,reward:o.reward+(loud?660:0)}
 }
 function prepare(){
  pending=null;retries=0;g.waypoint=null;aimed=-1;offer=null
  clearIncident();turf.endPatrol();note.hide();card=null
 }
 function accept(loud=false){
  if(!offer||scene||busy()||g.car||g.inside)return
  const o=offer,n=cast.get(o.id)
  if(!n||!turf.live(n)||dist(p,n)>3.4){resume();g.notify('Meet '+o.contact+' in person');return}
  if(o.hero>=0&&g.hero!==o.hero&&!g.switchHero(o.hero,true))return
  prepare();resume()
  p.yaw=atan2(p.x-n.x,p.z-n.z);p.speed=p.vx=p.vz=0
  n.yaw=p.yaw+PI;n.cdTalk=g.t+3.75
  g.weapon=0;g.device=0;g.aim=g.fire=g.tap=false;g.sound.fx('phone')
  scene=chapter(o,loud);cut={start:g.t,story:o,n,duration:6.8}
  offer=null
 }
 function skip(){
  if(!cut)return
  cut.n.cdTalk=0;cut=null;g.snap=true
  scene.started=g.t
  step()
 }
 function chooseBuilding(o,d){
  const special=buildings.find(b=>d==='port'?b.site==='cargo':d==='suburbs'&&b.site==='coralHome')
  if(special)return special
  const candidates=buildings.filter(b=>!b.site&&!b.branch&&!b.hero&&b.doors.length&&districtAt(b.x,b.z).id===d)
  const preferred=candidates.filter(b=>d==='downtown'?b.levels>=4&&b.kind==='office':d==='port'?b.kind==='warehouse':['villa','apartment','house'].includes(b.kind))
  return (preferred.length?preferred:candidates).slice().sort((a,b)=>dist(o,a.doors[0])-dist(o,b.doors[0]))[0]
 }
 function roomPoint(kind){return g.inside?.points.find(o=>o.kind===kind)}
 function destination(s,k){
  const l=g.inside
  if(k.kind==='bank')return buildings.find(b=>b.id===215)?.doors[0]
  if(k.kind==='building')return chooseBuilding(s.story,k.district)?.doors[0]
  if(k.kind==='bankFile')return roomPoint(s.loud?'counter':'vault')
  if(k.kind==='room')return l&&floorPlace(g,{x:p.x,z:p.z,sagaDir:l.roof?-1:1},l.roof?4:4.7,.5,l.room.people)
  if(k.kind==='exit')return roomPoint('exit')||roomPoint('lift')
  if(k.kind==='roof')return roomPoint('lift')
  if(k.kind==='roomFight')return {x:p.x,z:p.z}
  if(k.kind==='get')return outside(g,k.x,k.z)
  return k
 }
 function step(){
  const s=scene
  const k=s.task=s.story.steps[s.step]
  if(!k){win();return}
  cargo.hide()
  s.label=k.label;s.startedStep=g.t;s.progress=null;s.pickup=false;s.taken=0;s.guard=null
  if(k.kind==='ride'){
   turf.release(s.ride)
   s.ride=turf.park(k.id,k.x,k.z,k.yaw,s.story.id===11?0x3eabab:k.id==='boat'?0xeaddcc:0xea8743,'story')
   s.q=s.ride
  }else if(k.kind==='chase'){
   const yaw=atan2(-k.dx,-k.dz)
   s.target=turf.park('van',k.x,k.z,yaw,0x853770,'chase')
   s.target.driver=s.target.noEntry=true
   s.q=s.target;s.sync=s.lost=s.distance=0;s.progress=0
  }else{
   s.q=destination(s,k)
   if(!s.q){fail('The meeting place is unavailable',false);return}
   if(k.kind==='building'||k.kind==='bank'){s.b=s.q.b;s.label='Enter '+s.b.title}
   if(k.kind==='roof')s.label='Elevator  ·  E, then ← twice to Roof'
   if(k.kind==='bankFile'){
    s.label=s.loud?'Demand the cash bag':'Present the signed claim'
    s.quiet=g.lastAlert
   }
   if(k.kind==='get'||k.kind==='room'){
    s.pickup=true;cargo.show(s.q,k.prop)
   }
  }
  checkpoint(s)
 }
 function next(){
  if(!scene)return
  const s=scene
  if(s.task.kind==='chase'){
   const c=s.target
   Object.assign(c,{reserved:false,noEntry:false,flow:'z',dir:s.task.dz,lane:round(c.x/100)*100,saga:'coasting'})
   joinTraffic(c)
   s.target=null
  }
  if(s.guard){turf.clear('encounter',true);loseRep(s.task.faction,7)}
  g.sound.fx('pickup');s.step++;step()
 }

 function storyUpdate(dt){
  const s=scene,k=s.task,l=g.inside
  if(s.limit&&g.t-s.started>=s.limit){fail('The deadline passed');return}
  if((k.kind==='ride'||k.kind==='gate'||k.kind==='chase')&&(!s.ride.active||s.ride.damage>=1)){fail('The vehicle was lost');return}
  if(k.kind==='ride'){
   if(g.car===s.ride)next()
  }else if(k.kind==='gate'){
   if(g.car!==s.ride){
    s.q=s.ride;s.label='Return to the assigned vehicle'
   }else{
    s.q=k;s.label=k.label
    if(dist(g.car,k)<k.r)next()
   }
  }else if(k.kind==='chase'){
   const c=s.target
   if(c.damage>=1||!c.active){fail('The lead was lost');return}
   const gap=dist(p,c)
   c.speed=min(12,c.speed+dt*5)
   const advance=c.speed*dt
   c.x+=k.dx*advance;c.z+=k.dz*advance;s.distance+=advance
   if(gap<39&&g.car===s.ride&&abs(s.ride.speed)>2){
    s.sync+=dt;s.lost=0;s.label=k.label
   }else{
    s.lost+=dt;s.label=gap>=39?'Catch the plum van':g.car!==s.ride?'Return to the chase car':'Follow the plum van'
   }
   s.progress=clamp(s.sync/5.5)
   if(s.lost>5.8||s.distance>105){fail('The van pulled away');return}
   if(s.sync>=5.5)next()
  }else if(k.kind==='visit'){
   if(!l&&dist(p,k)<k.r)next()
  }else if(k.kind==='fight'||k.kind==='roomFight'){
   if(k.kind==='roomFight'&&(l?.b!==s.b||l.f!==s.checkpoint.pos.f)){fail('You left the exchange floor');return}
   if(!s.guard){
    if(k.kind==='fight'&&(l||dist(p,k)>30))return
    if(k.kind==='roomFight')evacuate(l)
    s.guard=turf.fight(k.kind==='fight'?k:p,k.faction,k.count,'encounter',k.kind==='fight'?null:l,{boss:k.kind==='roomFight'})
    g.sound.fx('alarm')
   }
   const n=closest(s.guard)
   if(!n){next();return}
   if(dist(p,n)>92){fail('The crew got away');return}
   s.q=n;s.progress=clamp(1-s.guard.filter(turf.live).length/k.count)
  }else if(k.kind==='building'||k.kind==='bank'){
   if(l&&l.b===s.b){
    if(!l.f&&!g.travel)next()
    else if(l.f){s.q=roomPoint('lift');s.label='Take the elevator to Ground'}
   }else if(s.q.b!==s.b){
    s.q=s.b.doors[0];s.label='Enter '+s.b.title
   }
  }else if(k.kind==='roof'){
   if(l?.b!==s.b){fail('You left the tower');return}
   if(l.roof&&!g.travel){next();return}
   s.q=roomPoint('lift')
   s.label=l.f?'Elevator  ·  Select Roof and press E':'Elevator  ·  E, then ← twice to Roof'
  }else if(k.kind==='room'||k.kind==='bankFile'){
   if(!l||s.b!==l.b||s.checkpoint.pos.f!==l.f){fail('You left the floor without the file');return}
   if(k.kind==='bankFile'){
    if(!s.loud&&(g.lastAlert!==s.quiet||g.aim&&g.weapon>=2||g.stars>0)){fail('The bank recognized the threat');return}
    if(s.taken){
     if(dist(p,s.q)>3.6){fail('You left the bag behind');return}
     s.progress=clamp((g.t-s.taken)/(s.loud?3.2:1.7))
     if(s.progress===1)next()
    }
   }
  }else if(k.kind==='exit'){
   if(!l){next();return}
   s.q=roomPoint('exit')||roomPoint('lift')
  }else if(k.kind==='escape'){
   s.label=g.stars?'Lose the police':k.label
   if(!l&&dist(p,k)<6&&!g.stars)next()
  }
 }
 function closest(rows){
  let first=null,r=Infinity
  for(const n of rows)if(turf.live(n)&&dist(p,n)<r){r=dist(p,n);first=n}
  return first
 }
 function evacuate(l){
  for(const n of l.room.people)if(n.hp>0){n.panic=8;n.active=n.model.visible=false}
 }
 function discover(o){
  if(data.discovered.includes(o.id))return
  data.discovered.push(o.id);g.save();g.sound.fx('phone')
  g.notify('Hideout found  ·  '+o.name+'   /   '+factions[o.faction].name,3)
  text('Night Wire',o.name+' belongs to '+factions[o.faction].name+'. '+o.boss+' has the keys.')
 }
 function raid(o,again=false){
  if(!g.inside||busy()||scene||g.car||g.travel||g.inside.b!==o.b||g.inside.f||data.raided.includes(o.id))return
  if(!again)prepare()
  discover(o);evacuate(g.inside)
  scene={kind:'raid',den:o,title:o.name,reward:970+o.id*57,started:g.t,q:p,label:'Hold off the sentries',step:0}
  const s=scene
  checkpoint(s)
  s.origin={x:p.x,z:p.z,sagaDir:g.inside.b.local(p).z<0?-1:1}
  s.guard=turf.fight(s.origin,o.faction,2,'guards',g.inside)
  s.stash=floorPlace(g,s.origin,7,-1.5,s.guard)
  cargo.show(s.stash,'chest');s.q=closest(s.guard)
  g.sound.fx('alarm');g.notify(factions[o.faction].name+'   /   Alarm raised')
 }
 function raidUpdate(){
  const s=scene,o=s.den,l=g.inside
  if(!l||l.b!==o.b||l.f!==0){fail('You left the hideout');return}
  if(!s.step&&(!s.guard.every(turf.live)||g.t-s.started>9)){
   s.step=1
   const backup=turf.fight(s.origin,o.faction,2,'wave',l,{boss:true,second:true,name:o.boss,avoid:[...s.guard,s.stash]})
   s.guard.push(...backup);g.sound.fx('alarm')
   g.notify('Reinforcements   ·   '+o.boss+' has arrived')
  }
  const n=closest(s.guard),alive=s.guard.filter(turf.live)
  s.progress=clamp((s.guard.length-alive.length)/4)
  s.q=n||s.stash;s.pickup=!n
  s.label=n?(n.boss?'Face '+n.name:'Clear the room   ·   '+alive.length+' left'):'Collect the crew stash'
 }
 function startWar(region,ally,again=false){
  if(scene||busy()||!factions[region]||!factions[ally]||data.owners[region]===ally)return
  if(!again){prepare();resume()}
  const q=warPoints[region],enemy=data.owners[region]
  scene={kind:'war',title:q.name+' takeover',label:'Meet '+factions[ally].name+' on foot',q,post:q,region,ally,enemy,step:0,reward:1640,started:g.t}
  text(factions[ally].boss,'Meet us at the street marker in '+q.name+'. We’ll stand with you.')
 }
 function warUpdate(){
  const s=scene
  if(!s.step){
   if(g.inside||g.car||dist(p,s.post)>18)return
   s.step=1;checkpoint(s)
   const a=s.post
   s.guard=turf.fight(a,s.enemy,4,'war',null,{boss:true})
   s.backup=turf.fight({x:a.x-1.2,z:a.z+15},s.ally,2,'war',null,{ally:true})
   cargo.show(a,'case');g.notify(factions[s.ally].name+'   /   Allies on scene')
  }
  if(dist(p,s.post)>78||g.inside){fail('You left the block');return}
  const n=closest(s.guard)
  s.q=n||s.post;s.pickup=!n;s.progress=clamp(1-s.guard.filter(turf.live).length/4)
  s.label=n?'Drive out '+factions[s.enemy].name:'Claim the block for '+factions[s.ally].name
 }
 function robShop(n){
  if(scene||busy()||g.car||!g.inside||!turf.live(n)||g.weapon<2)return
  const store=g.inside.b.id
  if(data.stores[store]>Date.now()){g.notify('The drawer is empty');return}
  prepare()
  scene={kind:'store',title:g.inside.b.title,label:'Stay by the till',q:{x:n.x,z:n.z},clerk:n,started:g.t,store,reward:118+store%13*11,progress:0}
  n.scaredUntil=g.t+42;n.panic=5
  g.crime(1.06,{victim:n});g.sound.fx('alarm')
 }
 function storeUpdate(){
  const s=scene
  if(!g.inside||s.store!==g.inside.b.id||dist(p,s.q)>4.7||s.clerk.hp<=0){
   fail('The till closed',false);return
  }
  s.progress=clamp((g.t-s.started)/3.25)
  if(s.progress===1)win()
 }
 function event(id=Math.floor(Math.random()*3)){
  if(scene||busy()||g.inside||g.death)return
  clearIncident()
  const names=['A bag snatch','A bent fender','Lost in town']
  const lines=['Interrupt robbery','Call a tow','Give directions']
  const street=roadAt(p.x,p.z),sign=cos(g.yaw)<0?1:-1
  if(!street||street.d>54)return
  const x=street.x+(street.vertical?0:19*sign),z=street.z+(street.vertical?19*sign:0)
  const q=outside(g,x+(street.vertical?11:0),z+(street.vertical?0:11),.5)
  if(!land(q.x,q.z)||g.solid(q.x,q.z,.4))return
  const n=turf.hire(q,{squad:'street',name:['Rena Os','Tay Moss','Jada Pell'][id],streetRole:id===0?'victim':'call'})
  const a=incident={id,n,q,cars:[],title:names[id],label:lines[id],expires:g.t+76}
  if(id===0){
   const b=outside(g,q.x+.87,q.z+.57,.31)
   a.other=turf.hire(b,{squad:'street',name:'Bag snatcher',faction:3,job:'Thief',yaw:atan2(b.x-q.x,b.z-q.z)})
  }
  if(id===1){
   for(let j=0;j<2;j++){
    const c=turf.park(j?'pickup':'compact',x+(street.vertical?6:4.3*j),z+(street.vertical?4.3*j:6),street.vertical?j?-.22:.27:j?1.22:1.74,j?0x6a8a98:0xede2c8,'street')
    if(!c)continue
    c.damage=.61;c.noEntry=true;c.alarm=1.4;a.cars.push(c)
   }
   if(a.cars.length)g.sound.fx('crash')
   else{a.id=2;a.title=names[2];a.label=lines[2]}
  }
  g.notify(a.title+'   /   Check the ? marker')
 }
 function help(){
  const a=incident
  if(!a||a.done||scene||busy())return
  a.done=true;a.expires=g.t+9
  a.n.streetRole=null;a.n.cdTalk=g.t+2.5
  if(a.other)a.other.streetRole='runner'
  for(const c of a.cars){c.alarm=0;c.noEntry=false}
  const quote=['That bag has my rent in it. Thank you.','They’re sending a tow. I can get my kid home now.','The boardwalk goes all the way down there? Thanks!'][a.id]
  text(a.n.name,quote);data.events++
  payment(90+15*a.id);g.notify(a.n.name+'   /   '+quote,4)
 }
 function takeCard(q){
  if(data.notes.includes(q.id))return
  data.notes.push(q.id);note.hide();card=null
  payment(data.notes.length===postcards.length?950:125)
  text(q.title,q.text)
  g.notify('Postcard   /   '+q.title+'   ·   '+data.notes.length+' of '+postcards.length,3)
 }
 function nearby(offerAction){
  if(g.car||g.ride||g.wheel||g.death||g.travel||g.entry||g.climb||cut||g.loot)return
  const add=(q,label,run,delta=-9)=>{
   if(q&&dist(p,q)<=3.04)offerAction({x:q.x,z:q.z,kind:'saga',label,run},delta)
  }
  if(g.inside){
   for(const n of turf.slots)if(n.place===g.inside&&n.active&&n.hp<=0&&!n.looted&&dist(p,n)<=1.62)offerAction({x:n.x,z:n.z,kind:'loot',n},-1.52)
  }
  const s=scene
  if(s){
   if(s.pickup&&(s.kind==='raid'||s.kind==='war'||(s.task.kind==='room')===!!g.inside)&&passable(g,p,s.q,g.inside,.05)){
    add(s.q,s.label,()=>{if(scene===s&&s.pickup)s.task?next():win()})
   }
   if(s.task?.kind==='bankFile'&&!s.taken&&g.inside?.b===s.b)add(s.q,s.label,()=>{
    s.taken=g.t;s.progress=0
    if(s.loud){g.alert(3,s.q);g.sound.fx('alarm');s.label='Hold the bag until full'}
    else{g.sound.fx('doorbell');s.label='Wait for the sealed claim'}
   })
   return
  }
  if(busy())return
  if(g.inside){
   if(!g.inside.b.branch&&!dens.some(o=>o.b===g.inside.b)&&g.weapon>=2)for(const n of g.inside.room.people){
    if(turf.live(n)&&['cashier','shopkeeper','bartender','server'].includes(n.job)&&dist(p,n)<2.97)
     add(n,'Rob the till',()=>robShop(n),-1.3)
   }
   return
  }
  for(const [id,n] of cast)if(turf.live(n)&&dist(p,n)<3.05)add(n,stories[id].contact+'  ·  '+stories[id].title,()=>{
   offer=stories[id];show('offer')
  })
  if(incident&&!incident.done&&turf.live(incident.n))add(incident.n,incident.label,help)
  if(card)add(card,'Read “'+card.title+'”',()=>card&&takeCard(card))
 }
 function passive(){
  if(deferredRoom!==g.inside)deferredRoom=null
  if(g.inside){
   if(g.inside===deferredRoom)return
   const o=dens.find(d=>d.b===g.inside.b)
   if(o)raid(o)
  }else{
   for(const o of dens)if(o.door&&dist(o.door,p)<6.8)discover(o)
   const q=cards.find(r=>!data.notes.includes(r.id)&&dist(p,r)<37)
   if(q!==card){card=q;if(q)note.show(q,'mail');else note.hide()}
  }
  if(incident&&(g.t>incident.expires||dist(incident.q,p)>112||!turf.live(incident.n)))clearIncident()
  if(!incident&&g.t>=incidentAt&&!g.inside&&!g.car&&!g.stars&&g.t-g.startedAt>=31){
   incidentAt=g.t+73;event()
  }
 }
 function update(dt){
  if(scene&&g.death){fail(g.death.label==='Busted'?'You were arrested':'You were knocked out');return}
  turf.update(dt,!!(scene||busy()))
  if(g.t>=updated){
   refreshCast();updated=g.t+.29
   if(!scene&&!busy())passive()
  }
  if(!scene)return
  if(cut){
   p.speed=p.vx=p.vz=0;p.yaw=atan2(p.x-cut.n.x,p.z-cut.n.z)
   pose(p,g.t-cut.start>3.7?'talk':'idle',dt)
   if(g.t-cut.start>=cut.duration)skip()
  }else if(scene.kind==='raid')raidUpdate()
  else if(scene.kind==='war')warUpdate()
  else if(scene.kind==='store')storeUpdate()
  else storyUpdate(dt)
 }
 g.actions.register('saga',o=>o.label,o=>o.run(),3.1)
 const api={data,stories,dens,warPoints,cards,turf,update,actor:turf.actor,open:()=>show(),show,accept,skip,track,waypoint,
  nearby,icons,route,resume,retry,restart(){pending=scene?.checkpoint;retry()},cancel,startWar,event,cast,
  get done(){return data.chapter},get active(){return !!scene},get cinematic(){return cut},
  get sceneState(){return scene},get crewOffer(){return offer},get panelName(){return page},get report(){return report},
  get pending(){return pending},get eventState(){return incident},get note(){return card},get blocked(){return !!busy()}
 }
 return Object.assign(api,sagaView(g,api))
}

