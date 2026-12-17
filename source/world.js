import {seaSurface} from './pilot.js'
import {streetLife} from './streetlife.js'
import {land,signalAt,districtAt} from './atlas.js'
import {spec,marine,airborne} from './motors.js'
import {outer,edgePlace,spawnLane,turnLane,outsideCourse,footEntry,dispatchLane} from './roads.js'
import {installReports,advanceReport,clearMemory,course,entry,hidden,searchTimer} from './reports.js'
import {street,slope} from './ground.js'
import {impactPeople,blockedCar,knock,blast,wallContact} from './contacts.js'
import {pierPoint,onPier} from './wheel.js'
import * as T from './three.module.min.js'
import {human,vehicle} from './models.js'
import {sites,ramps,relics,kits,cancel} from './jobs.js'
export const {sin,cos,abs,atan2,hypot,random,PI,min,max,round}=Math
export const clamp=(v,l=0,h=1)=>min(h,max(l,v)),mix=(a,b,t)=>a+(b-a)*clamp(t),turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*clamp(t)
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),line=x=>clamp(round(x/100)*100,-400,400),pick=a=>a[Math.floor(random()*a.length)]
const models=['compact','sedan','sport','pickup','van','bike','cruiser']
export const paints=[0xffb02f,0x0d857e,0xd62a20,0xdadad0,0x344050,0x367ac2,0x721945,0x10161e]
export const dry=land
const laneSign=()=>random()>.5?1:-1
const names=['compact','sedan','sport','pickup','van','bike','sedan']
function actor(role,i){
 const model=human((i*13+11)%97,i%6,role)
 return {role,model,x:0,y:0,z:0,yaw:0,hp:100,pool:role==='civilian',active:role==='civilian',time:0,anim:'idle',i,cd:0,hit:0,panic:0,down:0,speed:0}
}
export function pose(n,anim,dt,weapon=0,amount=1){
 if(n.anim!==anim){n.time=0;n.anim=anim}else n.time+=dt
 const m=n.model
 m.userData.floorBound=!!n.roomBound
 m.userData.groundAt=n.roomBound?n.stairField:street
 m.userData.floorLevel=n.base||0
 m.position.set(n.x,(n.y||0)+(!n.roomBound&&onPier(n.x,n.z)?.134:0),n.z);m.rotation.set(0,n.yaw,0)
 m.userData.pose(anim,n.time,weapon,amount,dt,n.speed||0,n.ducking||false)
}
// Choose the most separated appearance when spawning, never swap a skin
// on a visible pedestrian while the player approaches.
function separateAppearance(g,n,x,z){
 const start=n.role==='cop'?1:n.role==='rival'?4:7,size=start===7?20:3
 const d=n.model.userData,i=d.avatar-start
 let best=d.avatar,distance=-1
 for(let k=0;k<size;k++){
  const candidate=start+((i+(size===20?7:1)*k+size)%size)
  let gap=625
  for(const o of g.people){
   if(o===n||!o.active||o.model.userData.avatar!==candidate)continue
   gap=Math.min(gap,(x-o.x)**2+(z-o.z)**2)
  }
  if(gap>distance){best=candidate;distance=gap}
  if(distance>=625)break
 }
 if(best!==d.avatar)d.changeSkin(best)
}
function pedestrian(g,n,first=false){
 g.streetLife?.forget(n)
 clearMemory(n);n.course=null;n.threat=null
 g.ragdolls?.clear(n);n.recoverAt=0;n.lastImpact=null;n.avoid=0;n.model.visible=false
 const p=g.player
 let x,z
 const beyond=outer(p)
 if(beyond){
  const spot=edgePlace(g,n,first)
  if(!spot){n.active=false;n.retry=g.t+1.25;return}
  x=spot.x;z=spot.z;n.yaw=spot.yaw
 }else for(let i=0;i<15;i++){
  const vertical=n.i%3!==2,step=laneSign(),r=(first?7:23)+random()*64
  x=clamp(vertical?line(p.x+(random()-.5)*126)+step*(10.75+random()*1.95):p.x+laneSign()*r,-412,412)
  z=clamp(!vertical?line(p.z+(random()-.5)*126)+step*(10.75+random()*1.95):p.z+laneSign()*r,-412,412)
  n.yaw=vertical?(laneSign()<0?0:PI):laneSign()*PI/2
  if(g.solid(x,z,.28)||blockedCar(g,x,z)||g.people.some(o=>o.active&&o!==n&&dist(o,{x,z})<.85))continue
  if(!first&&i<14&&(dist(p,{x,z})<32||inSight(g,x,z)))continue
  break
 }
 const strand=!beyond&&p.x<-348&&n.i%4===0
 if(strand){x=-421;z=clamp(p.z+laneSign()*((first?5:28)+random()*78),-380,380);n.yaw=n.i%8?PI:0}
 n.behavior=strand?n.i%12?'run':'sit':n.i%5?'walk':n.i%3===0?'stretch':'phone'
 if(n.behavior==='sit'){
  x=-425;z=clamp(line(z-36),-400,300)+36;n.yaw=-PI/2
  if(g.people.some(m=>m!==n&&m.active&&dist(m,{x,z})<1.4))z+=28
 }
 if(!beyond&&!first&&dist(p,{x,z})<19){if(abs(cos(n.yaw))>.5)z+=z>0?-33:33;else x+=x>0?-33:33}
 if(!beyond&&!first&&(inSight(g,x,z)||(n.role==='cop'&&!hidden(g,{x,z})))){n.active=false;n.retry=g.t+1.3;return}
 separateAppearance(g,n,x,z)
 const data=n.model.userData
 n.shift=shift(g,n,strand);n.season=shiftPeriod(g.hour)
 data.bag=n.role==='civilian'&&n.i%7===2
 data.smoke=n.role==='civilian'&&!data.bag&&n.i%6===4
 Object.assign(n,{x,z,hit:0,down:0,hp:75,cd:0,panic:0,speed:0,dead:0,active:true,team:false,driver:false})
}
// One clock drives both the roster change and the role assignment,
 // including the switch from the overnight crew to early commuters.
function shiftPeriod(hour){return hour<5?0:hour<17?1:2}
function shift(g,n,strand){
 const a=districtAt(g.player.x,g.player.z).id
 if(n.role!=='civilian')return 'patrol'
 if(shiftPeriod(g.hour)!==1)return a==='beach'||a==='rough'?'night crowd':'late shift'
 if(a==='port'||a==='airport')return 'worker'
 if(a==='swamp'||a==='country')return 'local'
 if(a==='keys'||strand)return 'beachgoer'
 return 'commuter'
}
function inSight(g,x,z){
 const p=g.player,dx=x-p.x,dz=z-p.z
 return -sin(g.yaw)*dx-cos(g.yaw)*dz>hypot(dx,dz)*.38 && g.los(p,{x,z})
}
function resetTraffic(g,c,first=false){
 if(!first)g.auto.reset(c)
 delete c.indoorId
 c.corner=c.lastNode=null
 if(outer(g.player)){
  if(!spawnLane(g,c,first)){c.active=c.traffic=false;c.retry=g.t+.72;return}
  Object.assign(c,{traffic:true,damage:0,fire:0,hit:0,alarm:0,swerve:0,driver:true,blocked:0,air:0,y:0,wreck:0})
  return
 }
 c.active=true
 const p=g.player,vertical=!!(c.i%2),side=laneSign(),r=(first?18:65)+random()*70
 c.yaw=vertical?(side===1?0:PI):side*PI/2
 const axis=line((vertical?p.x:p.z)+(random()-.5)*230)
 let span=clamp((vertical?p.z:p.x)+laneSign()*r,-387,387)
 const avoid=vertical?p.z:p.x
 if(abs(span-avoid)<(first?17:51))span=clamp(avoid-Math.sign(avoid||1)*r,-387,387)
 for(let i=0;i<5;i++){
  if(!g.cars.some(o=>o!==c&&o.active&&abs((vertical?o.z:o.x)-span)<9&&abs((vertical?o.x:o.z)-axis)<6))break
  span+=span>310?-13:13
 }
 c.x=vertical?axis+side*3.15:span
 c.z=vertical?span:axis-side*3.15
 c.flow=vertical?'z':'x';c.dir=-side;c.lane=axis;c.speed=9+random()*5;c.vmax=abs(axis)===400?20:12+random()*4
 c.traffic=true;c.damage=0;c.fire=0;c.hit=0;c.alarm=0;c.swerve=0;c.driver=true;c.blocked=0;c.air=0;c.y=0;c.wreck=0
}
function createCar(g,id,x,z,yaw,color,mods={}){
 const s=spec(id),type=s.type
 color??=s.color
 const model=vehicle(s.id,color,mods)
 model.visible=false;g.scene.add(model)
 const c={model,type,id:s.id,mods,x,z,yaw,color,speed:0,damage:0,steer:0,side:0,air:0,hit:0,y:0,fire:0,alarm:0,active:true,i:g.cars.length,swerve:0,wreck:0,lean:0}
 g.cars.push(c)
 return c
}
function getBounds(g,x,z,r=0,h=.12){
 const hit=g.grid.get(Math.floor(x/20)*1000+Math.floor(z/20))
 if(hit)for(const b of hit)if(!b.dead&&h<b.h&&abs(x-b.x)<b.w/2+r&&abs(z-b.z)<b.d/2+r)return b
}
function buildGrid(g){
 g.grid=new Map()
 g.indexBoxes=boxes=>{for(const b of boxes){
  for(let x=Math.floor((b.x-b.w/2-3)/20);x<=Math.floor((b.x+b.w/2+3)/20);x++)
  for(let z=Math.floor((b.z-b.d/2-3)/20);z<=Math.floor((b.z+b.d/2+3)/20);z++){
   let k=x*1000+z
   if(!g.grid.has(k))g.grid.set(k,[])
   g.grid.get(k).push(b)
  }
 }
 }
 g.indexBoxes(g.city.boxes)
 g.solid=(x,z,r,h)=>getBounds(g,x,z,r,h)
 g.los=(a,b)=>{
  if(g.ride&&(a===g.player||b===g.player))return false
  if(g.strike?.visible&&g.space?.loaded&&(g.inside||a.indoorId!=null||b.indoorId!=null||g.space.loaded.room.people.includes(a)||g.space.loaded.room.people.includes(b)))return g.strike.visible(a,b)
  if(g.inside&&(a===g.player||b===g.player))return false
  const d=dist(a,b),steps=Math.ceil(d/1.55)
  for(let i=1;i<steps;i++)if(getBounds(g,mix(a.x,b.x,i/steps),mix(a.z,b.z,i/steps),0,1.36))return false
  return true
 }
}
function collectible(g,x,z,type,i){
 const geom=type==='relic'?new T.TorusGeometry(.33,.076,7,16):new T.OctahedronGeometry(.33)
 const col=type==='relic'?0xffaa30:0x49e8be
 const obj=new T.Mesh(geom,new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1.3,roughness:.25,metalness:.4}))
 g.scene.add(obj)
 return {x,z,type,i,obj}
}
export function initWorld(g){
 buildGrid(g)
 g.streetLife=streetLife(g)
 g.spawn=(...args)=>createCar(g,...args)
 g.special=(type,x,z,yaw,color)=>{
  const reusable=g.cars.find(c=>c!==g.car&&!c.saga&&c.id===type&&c.purpose==='job')
  const c=reusable||createCar(g,type,x,z,yaw,color)
  if(reusable)g.auto.reset(c)
  delete c.indoorId
  Object.assign(c,{x,z,yaw,active:true,speed:0,damage:0,wreck:0,fire:0,locked:false,alarm:0,traffic:false,driver:false,reserved:true,purpose:'job',y:0})
  return c
 }
 const stored=g.garage
 const car=createCar(g,stored?.id||stored?.type||'sport',-394,148,0,stored?.color||paints[0],stored?.mods)
 car.locked=!stored;car.home=true
 createCar(g,'boat',234,461,-2.9,0x49a9ad)
 for(let i=0;i<43;i++){
  const x=i<4?-400:100*((i*5)%9-4)
  const z=i<4?[119,72,32,186][i]:((i%8)-4)*100+25+((i*33)%52)
  const side=i<3||i%2===0?-1:1
  const c=createCar(g,names[(i+5)%7],x+side*7,z,side<0?PI:0,paints[(i*3+5)%8])
  c.locked=i%3===0
 }
 for(let i=0;i<19;i++){
  const c=createCar(g,['compact','sedan','ravel','pickup','van','suv','sport','stave','sprig','ambulance','toll','flare','truck','heron','weald','crest','dulse','porter','corra'][i],0,0,0,paints[(i+2)%8])
  c.pool=true;resetTraffic(g,c,true)
 }
 for(let i=0;i<5;i++){
  const c=createCar(g,i>=3?'response':'cruiser',0,0,0,i>=3?0x284254:0xeff4f3)
  c.cop=true;c.active=false
 }
 g.passenger=actor('civilian',52)
 g.passenger.model.visible=false;g.scene.add(g.passenger.model)
 g.cases=new T.Group()
 const caseBody=new T.MeshStandardMaterial({color:0x302b32,roughness:.31,metalness:.35})
 const caseTrim=new T.MeshStandardMaterial({color:0xcb9849,roughness:.32,metalness:.57})
 for(let k of [-1,1]){
  for(const [y,w,h,d,m] of [[.185,.62,.37,.38,caseBody],[.24,.65,.053,.39,caseTrim],[.412,.22,.069,.062,caseTrim]]){
   const bag=new T.Mesh(new T.BoxGeometry(w,h,d),m);bag.position.set(.4*k,y,0);bag.castShadow=true;g.cases.add(bag)
  }
 }
 g.cases.position.set(-150,.06,482);g.cases.visible=false;g.scene.add(g.cases)
 g.heli=vehicle('heli',0x273847);g.heli.visible=false;g.scene.add(g.heli)
 // Keep the original actor IDs stable, including patrols and pier visitors.
 const roster=[['civilian',0,29],['cop',29,8],['rival',37,5],['civilian',72,8]]
 for(const [role,first,count] of roster)for(let i=first;i<first+count;i++){
  const n=actor(role,i)
  if(n.pool)pedestrian(g,n,true)
  n.model.visible=false
  g.people.push(n);g.scene.add(n.model)
 }
 // Low-key foot patrols make witnessing an offense possible at zero heat.
 for(let i=0;i<3;i++){
  const n=actor('cop',60+i)
  Object.assign(n,{active:true,beat:true,x:-410.9+i*100,z:132+i*18,yaw:PI,behavior:'walk'})
  g.people.push(n);g.scene.add(n.model)
 }
 // Regular visitors and the ticket line share the same reactions as passersby.
 const lineUp=[[2.1,6.3,1.57,'phone'],[3.45,6.3,1.57,'idle'],[5.25,5.95,-.97,'talk'],[5.78,4.9,2.4,'talk'],[-5.55,7.25,0,'idle'],[-14,6.48,1.8,'stretch'],[11.35,6.37,1.65,'phone']]
 for(const [i,[x,z,a,behavior]] of lineUp.entries()){
  const n=actor('civilian',45+i)
  Object.assign(n,pierPoint(x,z),{yaw:.51+a,behavior,pool:false,guest:true,time:i*.67})
  n.model.visible=false;g.people.push(n);g.scene.add(n.model)
 }
 g.items=[...relics.map(([x,z],i)=>collectible(g,x,z,'relic',i)),...kits.map(([x,z],i)=>collectible(g,x,z,'cash',i))]
 g.clearTeam=()=>{for(const n of g.people)if(n.team&&!n.saga){n.team=false;if(n.hp>0){g.ragdolls.clear(n);n.active=n.model.visible=false}}}
 g.enemy=(x,z,role='rival')=>{
  // A checkpoint retry can request a whole team before the last group has
  // timed out. Reuse inactive slots first, then the oldest unassigned body.
  let n=g.people.find(n=>n.role===role&&!n.active&&!n.beat&&!n.saga)
  if(!n)for(const old of g.people){
   if(old.saga||old.role!==role||old.hp>0||old.beat||old.team)continue
   if(role==='cop'&&old.model.visible&&!hidden(g,old))continue
   if(!n||old.dead>n.dead)n=old
  }
  if(n){g.ragdolls.clear(n);clearMemory(n)}
  if(n){
   n.model.userData.reloading=n.model.userData.firedUntil=0
   n.heldId=null
   if(g.solid(x,z,.26)||blockedCar(g,x,z))for(let i=1;i<=40;i++){
    const tx=x+cos(i*2.4)*Math.sqrt(i)*.68,tz=z+sin(i*2.4)*Math.sqrt(i)*.68
    if(dry(tx,tz)&&!g.solid(tx,tz,.265)&&!blockedCar(g,tx,tz)){x=tx;z=tz;break}
   }
  }
  if(n)separateAppearance(g,n,x,z)
  if(n&&role==='cop'){
   n.weapon=g.stars===5?3:2
   const {rig}=n.model.userData
   if(g.stars===5&&rig?.head&&!rig.response){
    const cap=rig.response=new T.Group()
    const helmet=new T.Mesh(new T.SphereGeometry(.136,14,9,0,PI*2,0,1.64),new T.MeshStandardMaterial({color:0x172a38,roughness:.67}))
    helmet.scale.z=1.15;cap.add(helmet);cap.position.y=.161;rig.head.add(cap)
    const band=new T.Mesh(new T.BoxGeometry(.211,.052,.029),new T.MeshStandardMaterial({color:0x2c454f,roughness:.31}))
    band.position.set(0,-.009,-.136);cap.add(band)
   }
   if(rig?.response)rig.response.visible=g.stars===5
  }
  if(n)Object.assign(n,{tactical:role==='cop'&&g.stars===5,lastImpact:null,avoid:0,recoverAt:0,active:true,hp:role==='cop'?g.stars===5?118:74:90,x,z,cd:.9+random(),down:0,dead:0,team:role==='rival',hit:0,panic:0})
 }
 g.eject=c=>{
  const n=g.people.filter(n=>n.pool&&!n.driver&&n.hp>0&&n!==g.reporting?.actor).sort((a,b)=>dist(b,g.player)-dist(a,g.player))[0]
  if(!n)return
  g.streetLife.forget(n);g.ragdolls.clear(n);clearMemory(n)
  const driver=c.model.userData.parts?.interior?.driver?.figure?.userData.avatar
  if(driver>=7)n.model.userData.changeSkin(driver)
  n.model.userData.bag=n.model.userData.smoke=false
  Object.assign(n,{active:true,driver:true,lastImpact:null,recoverAt:0,course:null,x:c.x-1.56*cos(c.yaw),z:c.z+1.56*sin(c.yaw),down:1.8,hp:70,panic:10,behavior:'walk',fight:random()<.25,hit:0,dead:0,yaw:c.yaw})
  return n
 }
 g.makeContact=(contactId,x,z,yaw=0,name='')=>{
  const n=actor('civilian',g.people.length+100)
  Object.assign(n,{contactId,name,home:{x,z,yaw},x,z,yaw,pool:false,guest:true,behavior:'idle',dead:0})
  n.model.visible=false;g.people.push(n);g.scene.add(n.model)
  return n
 }
 installReports(g)
 g.clearHeat=()=>{
  g.reporting=null;g.unseenUntil=g.reportStoppedUntil=g.searchLimit=g.searchPeak=0
  g.stars=0;g.heat=0;g.search=0;g.bust=0;g.since=0;g.dispatch=0
  for(const c of g.cars)if(c.cop){c.active=c.model.visible=false}
  for(const n of g.people)if(n.role==='cop'&&!n.beat&&n.hp>0){g.ragdolls.clear(n);n.active=n.model.visible=false}
  g.heli.visible=false
 }
}
// Side roads and traffic turning back from the map boundary yield to
// approaching vehicles on the highway. Keep the stopping line outside both lanes.
export function crossingSpeed(g,c,next,gap,v){
 if(Math.abs(next)!==400||Math.abs(c.lane)===400||gap>36||gap<7)return v
 const longitudinal=c.flow==='z'
 const stop=Math.max(0,gap-10)
 const arrival=stop/Math.max(4,Math.abs(c.speed))
 for(const a of g.cars){
  if(a===c||!a.active||a.type==='boat'||a.indoorId!==undefined)continue
  const lateral=Math.abs((longitudinal?a.z:a.x)-next)
  if(lateral>8.7)continue
  const speed=-a.speed*(longitudinal?sin(a.yaw):cos(a.yaw))
  if(abs(speed)<3)continue
  const eta=(longitudinal?c.x-a.x:c.z-a.z)/speed
  if(eta>=-.22&&eta<arrival+2.23)return min(v,stop*1.41)
 }
 return v
}
function driveTraffic(g,c,dt,d){
 if(d>175){resetTraffic(g,c);return}
 const z=c.flow==='z',u=c[c.flow],speed=c.speed
 let v=c.vmax*(1-.17*(c.flats||0))
 const next=100*(c.dir>0?Math.ceil(u/100):Math.floor(u/100)),gap=abs(next-u)
 const signal=signalAt(z?c.lane:next,z?next:c.lane)&&(g.t%16<8)!==z
 if(turnLane(c,dt,signal&&gap>9))return
 if(gap>9&&gap<24&&signal)v=gap<13?0:min(v,(gap-13)*1.6)
 if(d<33){
  const p=g.player,along=(p[c.flow]-u)*c.dir,side=(z?p.x-c.x:p.z-c.z)
  if(along>0&&along<16&&abs(side)<2.4){
   v=0
   if(c.blocked<=0){g.sound.fx('horn',clamp(1-d/38));c.blocked=3}
   if(along>4&&speed>7)c.swerve=side>0?-1:1
  }
  if(g.t-g.danger<1.6){v=c.vmax*1.45;c.swerve=Math.sign(c.i%2-.5)}
 }
 for(const other of g.cars)if(other!==c&&other.active&&abs(z?other.x-c.x:other.z-c.z)<1.92){
  const a=(other[c.flow]-u)*c.dir
  if(a>0&&a<7.6)v=min(v,max(0,(a-4.8)*2.25))

 }
 v=crossingSpeed(g,c,next,gap,v)
 c.blocked-=dt;c.swerve=mix(c.swerve,0,dt*.85)
 c.speed=mix(speed,v,dt*(v<speed?5.8:1.4));c[c.flow]+=c.dir*c.speed*dt
 const axis=z?'x':'z'
 c[axis]=mix(c[axis],c.lane+(z?-1:1)*c.dir*3.15+c.swerve*3.3,dt*3.3)
 if(!dry(c.x,c.z)||abs(c[c.flow])>1220){resetTraffic(g,c);return}
}
function patrol(g,c,d,dt){
 if(d>160){c.active=false;c.model.visible=false;return}
 if(c.block||!g.stars||!g.last){c.speed=0;return}
 const spot=g.last
 if(!c.track||dist(spot,c.track)>8){
  c.track={x:spot.x,z:spot.z}
  c.path=outer(c)||outer(c.track)?outsideCourse(c,c.track):course(c,c.track)
 }
 if(c.path.length>1&&dist(c,c.path[0])<5.8)c.path.shift()
 const q=c.path[0]
 if(!q){c.speed=0;return}
 c.axis=q.axis
 const steering=atan2(c.x-q.x,c.z-q.z)
 c.yaw=turn(c.yaw,steering,dt*5.3)
 const gap=dist(c,q)
 const remaining=c.path.length>1?max(9,gap*.74):max(0,gap-6.5)
 // Stop on the road, even when the last reported location is off the grid.
 const speed=min(remaining*1.65,17+g.stars*3.1)*clamp(cos(c.yaw-steering)+.15,.14,1)
 c.speed=mix(c.speed,speed,dt*(speed>c.speed?2.25:6))
 const x=c.x-sin(c.yaw)*c.speed*dt,z=c.z-cos(c.yaw)*c.speed*dt
 if(dry(x,z)&&!wallContact(g,c,x,z)){c.x=x;c.z=z}
 else{c.speed=0;c.track=null}
}
export function hurtCar(g,c,amount,byPlayer=false){
 if(c.damage>=1)return
 c.damage=clamp(c.damage+amount)

 if(c.damage>=1){c.speed=0;c.fire=2.2;c.traffic=false;c.playerWreck=byPlayer}
}
function updateCars(g,dt){
 const p=g.player
 g.siren=0;g.headCar=null
 let headDist=46
 for(const c of g.cars){
  const d=dist(p,c),own=c===g.car
  if(c.pool&&!own&&!c.reserved&&!c.traffic&&(d>155||!c.active)&&c!==g.entry?.c&&!(c.retry>g.t))resetTraffic(g,c)
  if(!c.active||c.indoorId!==undefined&&g.space?.loaded?.b.id!==c.indoorId&&c.damage<1){c.model.visible=false;continue}
  c.hit-=dt;c.alarm-=dt
  if(c.alarm>0&&g.t%.67<dt)g.sound.fx('alarm',clamp(1-d/45))
  if(c.damage>=1){
   c.fire-=dt
   if(c.fire<=0&&!c.wreck){
    if(d<90){
     g.damage?.blast?.(c,7.5)
     g.streetLife?.notice('fire',c)
     g.sound.fx('explosion',clamp(1-d/95));g.fx.burst('explosion',c.x,c.y+.78,c.z)
     if(own){g.car=null;p.x+=2.45*cos(c.yaw);p.z-=2.45*sin(c.yaw)}
     if(d<8&&!g.ride&&!!g.inside===(c.indoorId!==undefined))blast(g,c,p)
     const neighbors=c.indoorId===undefined?g.people:g.inside?.b.id===c.indoorId?g.inside.room.people:[]
     for(const n of neighbors)if(n.active&&n.hp>0&&dist(n,c)<7)blast(g,c,n)
     g.shake=max(g.shake,clamp(1-d/24))
    }

    c.wreck=1
   }
   if(c.wreck&&c.fire<-15){if(c.pool)resetTraffic(g,c);else if(c.cop)c.active=false}
  }else if(!own&&c!==g.entry?.c){
   if(c.cop)patrol(g,c,d,dt)
   else if(c.traffic)driveTraffic(g,c,dt,d)
   else if(!c.reserved&&abs(c.speed)>.01)c.speed=mix(c.speed,0,dt*7)
  }
  if(!c.active){c.model.visible=false;continue}
  if(d<70&&c.damage>.55&&g.t%.075<dt){
   g.fx.burst('smoke',c.x-sin(c.yaw),c.y+.89,c.z-cos(c.yaw),c.wreck?.44:1)
   if(c.damage>.83&&!c.wreck)g.fx.burst('fire',c.x-sin(c.yaw),c.y+.85,c.z-cos(c.yaw))
  }
  if(c.cop&&c.damage<1)g.siren=max(g.siren,clamp(1-d/79))
  if(d<headDist&&c.traffic){headDist=d;g.headCar=c}
  if(!own&&!marine(c)&&!airborne(c)&&c.active&&c.damage<1&&d<144){
   for(const a of g.cars)if(a.i>c.i&&a.active&&a!==g.car&&a.indoorId===c.indoorId&&!marine(a)&&!airborne(a)&&abs(a.x-c.x)<6&&abs(a.z-c.z)<6){
    if(g.auto.collide(c,a)&&max(abs(a.fromSpeed),abs(c.fromSpeed))>5)g.disturbance={x:c.x,z:c.z,time:g.t}
   }
  }
  if(d<175)g.auto.update(c,dt)
  if(d<124&&c.y<1.5&&!marine(c))impactPeople(g,c,dt)
  const m=c.model
  m.visible=d<[87,129,171,183][g.grade]
  if(!m.visible)continue
  if(marine(c))c.y=seaSurface(c.x,c.z,g.t,g.wet)-.03
  else if(!own&&!airborne(c))c.y=c.indoorId!==undefined?.086:0
  m.userData.parts.driverId=c.i*13+7
  if(c.type==='heli')m.userData.parts.landedRoof=!!c.landedRoof
  m.userData.parts.cabin=own?g.cabin?.pose:null
  if(own){
   m.userData.parts.unoccupied=false
   m.userData.parts.outfit=g.outfit||0;m.userData.parts.hero=g.hero;m.userData.parts.look=g.exp?.looks?.[g.hero]
  }
  m.position.set(c.x,c.y,c.z)
  m.rotation.set(c.flightTilt??((c.air||0)*.016+(marine(c)?.034*sin(g.t*2):0)),c.yaw,c.lean*(airborne(c)?.44:.052),'YXZ')
  if(d<48||g.frame%4===c.i%4)m.userData.drive(g.t,c.speed,c.steer,c.damage,g.night,c.cop||c.alarm>0,c.lean,g.weather,own?2:m.userData.parts.unoccupied?0:c.driver||c.cop||c.traffic||c.reserved&&abs(c.speed)>.02?1:0)
 }
}
function sendOfficer(g,spot){
 if(outer(spot)){
  const q=footEntry(g,spot)
  if(q)g.enemy(q.x,q.z,'cop')
  return
 }
 // Foot patrols enter by pavement. Do not materialize a new actor in the
 // door of a visible cruiser, even if its passenger seat is occluded.
 for(let i=0;i<12;i++){
  const side=i%2?1:-1,dir=i%4<2?-1:1
  const q=24+5*Math.floor(i/4),vertical=i%3!==2
  const x=vertical?line(spot.x)+10.94*side:clamp(spot.x+dir*q,-410,410)
  const z=vertical?clamp(spot.z+dir*q,-410,410):line(spot.z)+10.94*side
  const at={x,z}
  if(!dry(x,z)||dist(g.player,at)<20||!hidden(g,at)||g.solid(x,z,.27)||blockedCar(g,x,z))continue
  if(g.people.some(n=>n.active&&dist(n,at)<2.5))continue
  g.enemy(x,z,'cop')
  return
 }
}
function police(g,dt){
 if(!g.stars)return
 const p=g.player,stars=g.stars
 g.since+=dt;g.dispatch-=dt
 const patrols=g.cars.filter(c=>c.cop&&c.active&&c.damage<1)
 if(g.dispatch<=0){
  const c=g.cars.find(c=>c.cop&&!c.active)
  if(c&&patrols.length<min(stars+1,5)){
   const block=stars>=3&&patrols.length>=2&&!patrols.some(a=>a.block)
   const start=outer(g.last)?dispatchLane(g,block,patrols.length):entry(g,block,patrols.length)
   if(start){
    g.auto.reset(c)
    Object.assign(c,start,{active:true,damage:0,fire:0,wreck:0,block,speed:block?0:12,track:null,path:[],y:0,side:0,lean:0})
   }
  }
  if(g.people.filter(n=>n.active&&n.hp>0&&!n.beat&&n.role==='cop').length<stars)sendOfficer(g,g.last)
  g.dispatch=stars>=3?1.95:3.85
 }
 if(stars>=4){
  if(!g.heli.visible){
   const q={x:p.x+sin(g.yaw)*96,y:34,z:p.z+cos(g.yaw)*96}
   if(hidden(g,q,9)){
    g.heli.position.set(q.x,q.y,q.z)
    g.heli.visible=true
   }
  }
  if(g.heli.visible){
   const u=g.t*.41,spot=g.last,at=g.heli.position
   const dx=spot.x+26*cos(u)-at.x,dz=spot.z+26*sin(u)-at.z,k=min(1,dt*31/max(.01,hypot(dx,dz)))
   at.set(at.x+k*dx,mix(at.y,24+sin(u),dt),at.z+k*dz);g.heli.rotation.y=PI/2-u
   g.heli.userData.drive(g.t,14,0,0,g.night,true,0,0)
  }
 }else g.heli.visible=false
 const radius=39+stars*2-13*g.night
 const seen=patrols.some(c=>dist(c,p)<radius&&g.los(c,p))||g.people.some(n=>n.active&&n.hp>0&&!g.ragdolls.has(n)&&n.role==='cop'&&dist(n,p)<radius&&g.los(n,p))
 const aerial=g.heli.visible&&(!g.inside||g.inside.roof)&&g.t-g.seen<1.12&&dist(g.heli.position,p)<44&&g.los(g.heli.position,p)
 // Keep the live job alert at the branch until the bag actually leaves.
 // The bank, not an invisible indoor player, stays the dispatch destination.
 const raid=g.banks?.active
 if(raid?.alerted&&raid.phase!=='escape'&&g.inside?.b.branch===raid.branch){
  g.seen=g.t;g.search=0;g.searchPeak=0
  g.last={x:raid.branch.x,z:raid.branch.z}
 }else searchTimer(g,dt,seen||aerial)
}
// Steering probes are wider and longer than a single integration step. Keep the original
// destination after going around a blocker instead of spinning the pedestrian on contact.
function stepPerson(g,n,dt,yaw,speed){
 const dx=n.x,dz=n.z,delta=dt*speed
 const room=n.indoorId!=null&&g.space.loaded?.b.id===n.indoorId?g.space.loaded:null
 const open=(x,z)=>{
  if(room?g.space.solid(x,z,.263,n.y+.2):!dry(x,z)||slope(x,z)>.21||g.solid(x,z,.263))return false
  if(blockedCar(g,x,z,n.indoorId))return false
  if(room)for(const a of room.room.people)if(a.active&&a.hp>0&&hypot(a.x-x,a.z-z)<.62&&hypot(a.x-x,a.z-z)<dist(n,a))return false
  if((g.inside||null)===room&&!g.car&&hypot(g.player.x-x,g.player.z-z)<.61&&hypot(g.player.x-x,g.player.z-z)<dist(n,g.player))return false
  for(const a of g.people)if(a!==n&&a.active&&a.hp>0&&a.indoorId===n.indoorId&&abs(a.x-x)<.64&&abs(a.z-z)<.64&&
    hypot(a.x-x,a.z-z)<.62&&hypot(a.x-x,a.z-z)<dist(n,a))return false
  return true
 }
 let heading=yaw
 if(speed){
  const probe=a=>open(dx-sin(a)*.57,dz-cos(a)*.57)&&open(dx-sin(a)*delta,dz-cos(a)*delta)
  if(!probe(yaw)){
   const side=n.i%2?1:-1
   let ok=false
   for(const offset of [.77,-.77,1.45,-1.45,2.24,-2.24,PI]){
    heading=yaw+side*offset
    if(probe(heading)){ok=true;break}
   }
   if(!ok)speed=0
   if(n.role==='civilian'&&!n.panic&&!n.guest)n.course=heading
  }
 }
 n.yaw=turn(n.yaw,heading,dt*(speed?8:11))
 if(!speed)return 0
 const step=delta*clamp((cos(n.yaw-heading)+.2)/1.2,.08,1)
 const x=dx-sin(n.yaw)*step,z=dz-cos(n.yaw)*step
 if(!open(x,z))return 0
 n.x=x;n.z=z;return step/dt
}
function updatePeople(g,dt){
 const p=g.player
 let arrest=false
 for(const n of g.people){
  if(!n.active){
   n.model.visible=false
   if(g.t>n.retry){
    if(n.pool||n.beat&&!g.stars)pedestrian(g,n)
    else if(n.home&&dist(p,n.home)>7&&(dist(p,n.home)>132||hidden(g,n.home,1))&&!blockedCar(g,n.home.x,n.home.z)){
     clearMemory(n)
     Object.assign(n,n.home,{active:true,hp:100,recoverAt:0,down:0,dead:0,panic:0,hit:0,lastImpact:null,speed:0})
    }
   }
   continue
  }
  const firstFall=n.hp<=0&&!n.dead
  if(n.hp<=0&&g.checkDeath(n,dt))continue
  const d=dist(n,p),cop=n.role==='cop',hostile=(cop&&(!n.beat||g.stars>0))||n.team
  if(n.beat&&g.stars&&d>105){n.model.visible=false;continue}
  if((n.pool||n.beat)&&d>122&&n!==g.reporting?.actor){pedestrian(g,n);n.course=null;if(n.beat)n.behavior='walk';continue}
  if(cop&&!n.beat&&d>125){g.ragdolls.clear(n);n.active=n.model.visible=false;continue}
  const range=[58,85,110,123][g.grade]
  if(n.pool&&n.season!==shiftPeriod(g.hour)){n.season=shiftPeriod(g.hour);n.shift=shift(g,n,n.x< -418&&n.x> -427)}
  n.model.visible=d<range+(n.model.visible?8:0)||hostile&&d<57
  if(!n.model.visible&&!hostile&&!g.ragdolls.has(n))continue
  n.cd-=dt;n.hit-=dt;n.down-=dt;n.panic-=dt
  const rig=n.model.userData
  n.filming=rig.filming=false
  rig.lookAtPoint=null
  rig.focus=d<8?p:null
  if((firstFall||n.down>0&&!(n.recoverAt>g.t))&&!g.ragdolls.has(n)){
   knock(g,n,{duration:n.down>0?n.down:3,dead:n.hp<=0,...n.lastImpact})
  }
  if(g.ragdolls.has(n)){
   n.speed=0
   continue
  }
  if(n.saga&&g.saga?.actor(n,dt))continue
  let anim='idle',speed=0,yaw=n.yaw
  const reaction=g.streetLife?.reaction(n)
  if(n.hp<=0)anim='fall'
  else if(n.down>0)anim='fall'
  else if(n.hit>0)anim='hit'
  else if(g.reporting?.actor===n){
   anim='phone';yaw=atan2(n.x-g.reporting.point.x,n.z-g.reporting.point.z)
  }
  else if(g.subtitle?.n===n&&g.subtitle.until>g.t+2.2&&g.subtitle.mood==='friendly'&&n.panic<=0&&!hostile&&d<5&&!g.inside){
   yaw=atan2(n.x-p.x,n.z-p.z);anim='talk'
  }
  else if(g.space?.navigate?.(n,dt,hostile)){continue}
  else if(hostile){
   const see=d<(cop?39+g.stars*2-13*g.night:46)&&g.los(n,p)
   let target=!see&&cop&&g.last?g.last:p
   // Only move to cover at an exchange of fire, and periodically step back out.
   if(see&&d>6&&d<29&&g.t-g.lastShot<2.6&&(g.t+n.i*.51)%4.8<1.8&&g.strike?.cover){
    if(!(n.coverCheck>g.t)){n.coverCheck=g.t+.85;n.shelter=g.strike.cover(n,p)}
    if(n.shelter&&dist(n,n.shelter)>.52)target=n.shelter
   }
   rig.lookAtPoint=see?{x:p.x,y:p.y+1.2,z:p.z}:null
   yaw=atan2(n.x-target.x,n.z-target.z)
   if(see&&d<2.3&&cop&&(!g.car||abs(g.car.speed)<1.5))arrest=true
   if(!see&&cop&&dist(n,target)<(g.inside?5.8:2.5)){yaw=n.yaw+1.4*dt;anim='idle'}
   else if(target===n.shelter||!see||d>(cop&&g.stars<=1?1.75:14)){
    speed=cop?4.2:2.1;anim='run'
   }else if(!cop||g.stars>1){
    anim=g.t<rig.reloading?'reload':g.t<rig.firedUntil?'shoot':'aim'
    if(n.cd<=0&&see&&cos(n.yaw-yaw)>.97&&anim==='aim'&&g.combat.npc(n,random()<(g.cover?.08:g.car?.29:.65),cop?8:7)){
     n.cd=1.63+random()*1.35;anim='shoot'
    }
   }
  }else if(reaction){
   const {target}=reaction
   n.filming=reaction.anim==='phone'
   anim=reaction.anim;yaw=atan2(n.x-target.x,n.z-target.z)
   rig.lookAtPoint={x:target.x,y:(target.y||0)+1.35,z:target.z}
  }else if(n.home){
   const away=dist(n,n.home)
   if(away>16&&(hidden(g,n.home,1)||dist(p,n.home)>132)&&(hidden(g,n,1)||d>132)){
    Object.assign(n,n.home);n.panic=0
   }else if(away>.48){
    yaw=atan2(n.x-n.home.x,n.z-n.home.z);anim='walk';speed=1.65
   }else{
    yaw=d<6?atan2(n.x-p.x,n.z-p.z):n.home.yaw
    anim=n.panic>0||n.scaredUntil>g.t?'crouch':'idle'
   }
  }else{
   const crash=g.disturbance
   if(crash&&g.t-crash.time<.66&&dist(n,crash)<12){n.panic=4.2;n.threat=crash}
   if((g.t-g.danger<.52&&d<34)||(g.car&&abs(g.car.speed)>10&&d<7))n.panic=5+random()*5
   const angry=n.angryUntil>g.t,scared=n.scaredUntil>g.t
   if(n.panic>0||angry||scared){
    const threat=n.threat&&g.t-n.threat.time<2.8?n.threat:p
    yaw=atan2(threat.x-n.x,threat.z-n.z)
    if(!scared&&(angry||n.fight||n.i%13===2)&&d<7&&!g.car&&!g.inside&&!g.ride){
     yaw+=PI
     if(d>1.65){speed=3.5;anim='run'}else{if(n.cd<=0){n.cd=1.32;g.combat.melee(n,6)}anim=n.cd>.92?'punch':'idle'}
    }else if(!scared&&n.i%5===2)anim='crouch'
    else{anim='run';speed=4.4}
   }else{
    if(n.driver){n.driver=false;n.behavior='walk'}
    anim=n.behavior;yaw=n.course??n.yaw
    if(n.pool&&!n.driver&&n.i%6===3&&g.hour>=17&&n.shift!=='worker')anim='talk'
    else if(n.pool&&n.i%4===2&&(g.hour<9||g.hour>=16&&g.hour<18))anim='run'
    if(n.pool&&n.i%4===0&&g.hour<5&&n.shift!=='night crowd')anim='phone'
    if(!n.guest){
     const cycle=(g.t+n.i*7.7)%31
     if(anim==='walk'&&cycle<4.3&&Math.abs(n.x-line(n.x))>9.5&&Math.abs(n.z-line(n.z))>9.5)anim=n.i%2?'phone':'stretch'
     if(anim==='phone'&&cycle<7)anim='idle'
     if(anim==='stretch'&&cycle>6)anim=cycle>18?'phone':'idle'
    }
    speed=anim==='run'?3.25:anim==='walk'?1.24+.17*(n.i%4)+(n.shift==='commuter'?.19:0):0
   }
  }
  rig.filming=n.filming&&anim==='phone'
  n.speed=stepPerson(g,n,dt,yaw,speed)
  if(speed&&!n.speed)anim='idle'
  if(!hostile&&d>32&&n.anim===anim&&n.hp>0&&n.hit<=0&&n.panic<=0){
   n.poseLag=(n.poseLag||0)+dt
   if(n.poseLag<(d>57?.084:.049)){
    n.model.position.set(n.x,(n.y||0)+(onPier(n.x,n.z)?.134:0),n.z)
    n.model.rotation.y=n.yaw
    continue
   }
  }else n.poseLag=0
  const poseStep=n.poseLag||dt
  n.poseLag=0
  if(n.model.visible)pose(n,anim,poseStep,(cop||hostile)&&n.hp>0?(n.weapon||2):0,anim==='fall'?clamp((n.anim==='fall'?n.time:0)/.48):1)
 }
 g.bust=arrest?g.bust+dt:max(0,g.bust-dt*1.8)
 if(g.bust>2.6)g.die('Busted')
}
export function updateWorld(g,dt){
 advanceReport(g,dt);updateCars(g,dt);police(g,dt)
 g.streetLife?.update(dt)
 updatePeople(g,dt)
 const j=g.job,person=g.passenger
 g.cases.visible=j?.id===5&&j.step===2
 person.model.visible=!!j&&(j.id===0||j.id===8)&&!j.step
 if(person.model.visible){
  const [x,z]=j.id===0?[-410.45,52]:j.fare
  Object.assign(person,{x,z,yaw:Math.atan2(x-g.player.x,z-g.player.z)})
  pose(person,'phone',dt)
 }
 for(const q of g.items){
  const d=dist(g.player,q)
  q.obj.visible=d<50&&!(q.type==='relic'?g.found.includes(q.i):q.back>g.t)
  if(!q.obj.visible)continue
  q.obj.position.set(q.x,.97+.14*sin(g.t*3+q.i),q.z);q.obj.rotation.y=g.t*1.8
  if(d<2.4&&!g.death&&!g.inside&&!g.ride){
   if(q.type==='relic'){g.found.push(q.i);g.money+=125;g.notify('Tide ring  ·  '+g.found.length+' / 12   +$125')}
   else{q.back=g.t+160;g.money+=60;g.notify('Cash pickup  +$60')}
   g.sound.fx('pickup');g.save()
  }
 }
}
