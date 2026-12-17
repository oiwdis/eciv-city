import {jobs,begin,cancel,reward,updateJob} from './jobs.js'
export const order=[0,1,2,3,4,5,9,6,7,8]
const roster=[
 ['Lio Venn',-389.5,85,'Ivo is still on Sunwash. Bring four wheels. Once the patrol loses you, meet us at the lockup.'],
 ['Sera Dane',-288,-163,'There’s a blue coupe in Citrine. My buyer wants that exact car delivered to New Hue.'],
 ['Dario Ash',11,357,'Our berth numbers are on the loading ledger. Clear the Coil crew out of Gantry Harbor.'],
 ['Mika Bay',-313,-355,'Follow the orange van along the Coastway. I need fourteen seconds close to their courier.'],
 ['Runa Sol',210,389,'Take the east launch past the four channel marks. I’ll pick up the schedule near Sunwash.'],
 ['Ivo Pell',-111,357,'Clear the pier, take the payroll cases and get back to Maris with nobody on your tail.'],
 ['Rafe Azul',-411,-31,'Run the coastal checkpoints in seventy-five seconds. First place pays an extra $150.'],
 ['Nel Moss',89,169,'Ninety seconds through Crown Center. Collect every gate. Beat the violet car for another $150.'],
 ['Jan Olan',210,-65,'I’ve got a passenger waiting. Bring a four-wheeler and take them across town.'],
 ['Cleo Mar',-89,65,'One last account at Ostra Vale. Get the bag out and lose the patrol. You keep the haul plus my fee.'],
 ['Tess Roan',-390.3,145.7,'That gold coupe is yours for a spin. Drive up the strip to Lio. I’ll show you how to use your phone on the way.']
]
const d=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const isStory=id=>id<6||id===9
export const unlocked=(g,id)=>id===9?g.progress>=6:id>=6||id<=g.progress
export const nextJob=g=>g.progress<6?g.progress:g.progress===6?9:8
export function historyFrom(saved){
 const progress=Number.isInteger(saved?.progress)?Math.min(7,Math.max(0,saved.progress)):0
 const completed=order.filter((id,i)=>i<progress||id>=6&&id<=8&&(saved?.completed?.includes?.(id)||id===8&&saved?.fares>0))
 return {progress,completed,introDone:typeof saved?.introDone==='boolean'?saved.introDone:!!(saved?.played||progress)}
}
function snapshotCar(c){
 if(!c)return null
 const {x,y,z,yaw,speed,locked,reserved,driver,noEntry,active}=c
 return {ref:c,x,y,z,yaw,speed,locked,reserved,driver,noEntry,active}
}
function reviveCar(g,state){
 if(!state)return null
 const {ref,...pose}=state
 g.auto.reset(ref)
 Object.assign(ref,pose,{damage:0,hit:0,traffic:false,fire:0,wreck:0,side:0,steer:0,alarm:0,air:0})
 return ref
}
export function makeCrew(g,branches){
 const p=g.player,branch=branches.find(b=>b.story)
 const people=roster.map(([name,x,z,quote],id)=>{
  // Find a clear patch of pavement close to each specified street corner.
  for(let i=0;i<30&&g.solid(x,z,.5);i++){
   x=roster[id][1]+Math.sin(i*2.4)*Math.sqrt(i)*.72
   z=roster[id][2]+Math.cos(i*2.4)*Math.sqrt(i)*.72
  }
  const n=g.makeContact(id,x,z,id===10?Math.PI:Math.atan2(x-100*Math.round(x/100),z-100*Math.round(z/100)),name)
  return {id,name,x,z,quote,n}
 })
 let idle=0,notified=false,cp=null,began=0,tries=0,loss=null,selected=nextJob(g)
 const mentor=people[10],first=people[0],introCar=g.cars[0]
 const destination={x:-395,z:86},isPlaying=()=>g.menu!=='title'&&!g.death
 const track=(id)=>{const a=people[id];return {x:a.n.x,z:a.n.z,label:a.name,contact:id}}
 const resume=()=>{g.menu='';g.keys.clear();g.request()}
 function finishIntro(silent=false){
  if(!g.guide)return
  if(g.guide.borrow&&introCar===g.cars[0]&&!g.car&&!g.entry)introCar.locked=true
  g.introDone=true;g.guide=null;g.waypoint=null;g.save()
  if(!silent)g.notify('Free roam   ·   J opens Jobs')
 }
 function start(){
  if(g.introDone)return
  g.guide={step:0,borrow:false}
  g.yaw=Math.atan2(p.x-mentor.x,p.z-mentor.z)
  guide()
 }
 function advance(step){
  if(g.guide&&g.guide.step<step){g.guide.step=step;g.sound.fx('pickup')}
 }
 function guide(){
  const a=g.guide
  if(!a)return
  if(a.step===0&&d(p,mentor)<2.24)advance(1)
  if(a.step<=2&&g.car){a.borrow=false;advance(3)}
  if(a.step===3&&g.car&&d(p,destination)<18&&Math.abs(g.car.speed)<6)advance(4)
  if(a.step===4&&g.menu==='phone')advance(5)
  if(a.step===5&&g.menu==='map')advance(6)
  const ride=(!introCar.active||introCar.damage>=1)?g.cars.filter(o=>o.active&&!o.traffic&&o.damage<1&&o.type!=='boat').sort((a,b)=>d(a,p)-d(b,p))[0]||destination:introCar
  const labels=['W A S D   ·   Walk to Tess','E   ·   Talk to Tess','F   ·   Get into a car',p.z<destination.z?'Return to Lio’s corner':'Drive north to Lio’s corner','M   ·   Open your phone','Choose Map on your phone','Set a route on the city map','Open Jobs with J and set Lio’s waypoint',g.car?'Stop and press F to get out':'E   ·   Meet Lio and accept his job']
  const step=a.step
  a.goal={...(step<2?track(10):step===2?{x:ride.x,z:ride.z}:step===3?destination:track(0)),label:step===3&&!g.car?'F   ·   Get back into a car':step===3&&d(p,destination)<Math.min(46,10+g.car.speed**2/32)&&Math.abs(g.car.speed)>5?'Space   ·   Brake at Lio’s corner':labels[step]}
 }
 function mapSet(){
  if(g.guide?.step===6)advance(7)
  guide()
 }
 function talk(n){
  const who=people[n.contactId]
  if(!who||!n.active||n.hp<=0)return
  if(who===mentor&&!g.guide){g.notify('Tess   /   Check Jobs on your phone. Lio knows the coast.');g.sound.voice?.(10,'friendly');return}
  g.offer=who;g.panel('offer');g.sound.voice?.(who.id,'friendly')
 }
 function block(id){
  if(g.saga?.active)return 'Finish the Afterlight assignment first'
  if(id===10)return ''
  if(!unlocked(g,id))return 'Finish '+jobs[nextJob(g)][0]+' first'
  if(g.banks.active)return 'Finish your escape first'
  if(g.job)return g.job.id===id?'Already under way':'Finish or end your current job'
  if(id===9&&g.banks.remaining(branch))return 'Branch closed for '+g.banks.remaining(branch)+' s'
  return ''
 }
 function accept(){
  const id=g.offer?.id
  if(id==null||block(id))return
  g.offer=null;resume()
  if(id===10){
   if(g.guide&&g.guide.step<3){
    g.guide.borrow=!!introCar.locked;introCar.locked=false;advance(2);guide()
   }
   return
  }
  finishIntro(true)
  g.inbox=null;idle=tries=0;notified=false;cp=null;began=g.t
  begin(g,id);g.cut=0;if(g.job)g.job.assigned=true;checkpoint()
 }
 function select(id){
  if(unlocked(g,id))selected=id
 }
 function waypoint(id){
  if(!unlocked(g,id))return
  const goal=g.job?.id===id?g.job.goal:track(id)
  if(!goal)return
  if(id===0&&g.guide?.step>=6)advance(8)
  g.waypoint={...goal}
  selected=id;g.inbox=null
  g.notify('GPS   ·   '+goal.label);resume();guide()
 }
 function checkpoint(){
  const j=g.job
  if(!j||g.death||g.inside||g.entry||g.ride||g.travel||g.banks.active)return
  const stage=j.id===3&&j.sync>7?'tail':j.step
  if(cp?.stage===stage&&cp.id===j.id)return
  // Save just the data needed to restore this objective, never finance or collectibles.
  const {x,y,z,yaw}=p
  cp={stage,id:j.id,step:j.step,sync:j.sync,elapsed:j.elapsed,lap:j.lap,raceLeg:j.raceLeg,
   place:{x,y,z,yaw},look:g.yaw,car:snapshotCar(g.car),ride:snapshotCar(j.ride),racer:snapshotCar(j.racer),
   hp:g.hp,armor:g.armor,stars:g.stars,foes:g.people.filter(n=>n.team&&n.hp>0).map(n=>[n.x,n.z])}
 }
 function complete(j,amount){
  cp=null;g.waypoint=null;g.cut=0;selected=nextJob(g);notified=false;idle=0
  if(!j.assigned)return
  const elapsed=Math.max(1,Math.round(g.t-began))
  const rating=tries?'Persistence':g.hp>=85&&elapsed<180?'Flawless':g.hp>50?'Clean finish':'Close call'
  g.receipt={id:j.id,amount,elapsed,rating,bag:j.bag||0}
  g.panel('receipt')
 }
 function fail(j,reason){
  g.waypoint=null;idle=0;notified=false
  if(j.id===9)g.banks.cancel()
  if(!j.assigned||reason==='Job cancelled'){cp=null;return}
  loss={id:j.id,reason,step:cp?.step??0}
  if(!g.death)showFailure()
 }
 function showFailure(){g.failure=loss;loss=null;g.panel('failure')}
 function retry(){
  const id=g.failure.id,s=cp
  g.failure=null;resume();g.space.cancel();g.actions.cancel();g.clearHeat();g.clearTeam()
  g.ragdolls.clear(p);g.car=g.entry=g.loot=g.travel=null;g.fade=g.reload=g.hitTime=0
  const place=s?.place||track(id)
  Object.assign(p,{y:0,dy:0,vx:0,vz:0,speed:0,lastImpact:null,...place})
  g.yaw=s?.look||0;g.pitch=.12;g.hp=Math.max(s?.hp||0,65);g.armor=s?.armor||0
  g.snap=true;g.cover=g.crouch=false;tries++;g.msgUntil=0
  // A contact is always a safe fallback if the first checkpoint wasn't reached.
  begin(g,id);g.cut=0
  const j=g.job
  if(!j)return
  j.assigned=true
  if(!s){checkpoint();return}
  if(s.step>0){
   g.clearTeam()
   if(s.foes.length)for(const [x,z] of s.foes)g.enemy(x,z)
  }
  if(j.ride&&s.ride&&j.ride!==s.ride.ref){j.ride.active=j.ride.reserved=false}
  Object.assign(j,{step:s.step,sync:s.sync,elapsed:s.elapsed,lap:s.lap,raceLeg:s.raceLeg,ride:reviveCar(g,s.ride),racer:reviveCar(g,s.racer)})
  g.car=s.car?.ref===s.ride?.ref?j.ride:reviveCar(g,s.car)
  if(s.stars)g.alert(s.stars)
  updateJob(g,0)
 }
 function update(dt){
  if(!isPlaying())return
  if(loss){showFailure();return}
  if(g.job){checkpoint();idle=0;return}
  if(g.guide){guide();return}
  if(g.banks.active||g.menu)return
  if(g.saga?.active){idle=0;return}
  idle+=dt
  if(idle>=120&&!notified){
   const id=nextJob(g)
   notified=true;g.sound.fx('phone');g.inbox={id,from:people[id].name,text:'I’ve got a job for you. '+jobs[id][0]+' pays $'+jobs[id][2].toLocaleString('en-US')+'.',until:g.t+9}
  }
 }
 g.canRobBank=b=>!g.saga?.active&&(b.story?g.job?.id===9:!g.job)
 g.onBankStart=()=>{finishIntro(true);g.inbox=null;idle=0}
 g.onBankEscape=(b,amount)=>{
  if(b.story&&g.job?.id===9){g.job.bag=amount;reward(g,g.job)}
  else{g.receipt={id:null,name:b.name,amount,elapsed:0,rating:'Escaped',bag:0};g.panel('receipt')}
 }
 g.onBankLost=b=>{if(b.story&&g.job?.id===9)cancel(g,'The bag was lost')}
 function route(){
  const bank=g.banks.active
  if(bank?.phase==='escape')return {x:-388,z:167,label:'Maris Apartments'}
  if(g.job?.id===9&&g.inside?.b.branch===branch&&!bank)return g.inside.points.find(o=>o.kind==='counter')||g.job.goal
  return g.banks.hud?.goal||g.job?.goal||g.guide?.goal||g.waypoint
 }
 return {people,branch,branches,complete,fail,start,update,route,select,waypoint,block,accept,talk,retry,finishIntro,mapSet,guide,get selected(){return selected},get next(){return nextJob(g)},get objective(){return g.banks.hud||g.job?.goal||g.guide?.goal||g.waypoint}}
}

