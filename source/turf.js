// Bounded cast and stage furniture shared by contracts, patrols and territorial disputes.
import * as T from './three.module.min.js'
import {districtAt,land,roadAt,roadUnder,byId} from './atlas.js'
import {pose,dist,turn,clamp} from './world.js'
import {blockedCar} from './contacts.js'
import {factions} from './afterlight.js'
import {street} from './ground.js'
const {min,max,abs,floor,sin,cos,atan2,hypot,PI,sqrt}=Math
const paintCache=new WeakMap()
function outfit(n,gang,index){
 const data=n.model.userData,rig=data.rig
 if(!rig||!data.changeSkin)return
 data.role=gang?'rival':'civilian'
 data.changeSkin(index)
 if(!gang||!rig.mesh.material?.map)return
 const base=rig.mesh.material
 let colors=paintCache.get(base)
 if(!colors)paintCache.set(base,colors=new Map())
 if(!colors.has(gang.paint)){
  const mat=base.clone(),c=new T.Color(gang.paint)
  const compile=base.onBeforeCompile
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()
  mat.onBeforeCompile=(shader,renderer)=>{
   compile.call(base,shader,renderer)
   shader.uniforms.tintWardrobe?.value.set(c.r,c.g,c.b,2)
  }
  colors.set(gang.paint,mat)
 }
 rig.mesh.material=colors.get(gang.paint)
 if(rig.far)rig.far.material=rig.mesh.material
}
export function outside(g,x,z,r=.5,avoidCars=true){
 for(let i=0;i<280;i++){
  const a=i*2.4,d=sqrt(i)*.39
  const X=x+d*cos(a),Z=z+d*sin(a)
  if(!land(X,Z)||g.solid(X,Z,r)||avoidCars&&blockedCar(g,X,Z,undefined,r))continue
  return {x:X,z:Z}
 }
 return {x,z}
}
export function passable(g,p,q,room,r=.24){
 const d=dist(p,q),test=room?g.space.solid:g.solid
 for(let c=.35;c<d;c+=.4){
  const x=p.x+(q.x-p.x)*c/d,z=p.z+(q.z-p.z)*c/d
  if(test(x,z,r,(room?.a.y||0)+1))return false
 }
 return true
}
// Find a patch of walkable floor with a clear line back to the arrival point.
// Larger pieces of cargo use this as well, so they cannot be left in a counter.
export function floorPlace(g,origin,ahead=6,side=0,reserve=[]){
 const l=g.inside,b=l.b,start=b.local(origin)
 let best=Infinity,spot
 const sign=origin.sagaDir||1
 for(let i=0;i<425;i++){
  const u=side+cos(i*2.4)*sqrt(i)*.42,v=ahead+sin(i*2.4)*sqrt(i)*.42
  const q=b.world(start.x+u,start.z-v*sign)
  const score=(u-side)**2+(v-ahead)**2
  if(score>=best||g.space.solid(q.x,q.z,.37,l.a.y+.25)||dist(origin,q)<1.45)continue
  if(reserve.some(n=>n.active!==false&&dist(q,n)<1.25))continue
  if(!passable(g,origin,q,l,.11))continue
  best=score;spot=q
  if(best<.01)break
 }
 return {...(spot||b.world(l.room.spawn.x,l.room.spawn.z)),y:l.a.y}
}
// Static crews park along their own kerb. A 33 m offset from the player
// can otherwise place the patrol across the next intersecting carriageway.
// Search along the kerb even when the parked vehicle is slightly crooked.
export function curbParking(g,q){
 const alongX=Math.abs(Math.sin(q.yaw))>.71
 for(const step of [0,5,-5,10,-10,15,-15,20,-20,25,-25,30,-30,35,-35]){
  const x=q.x+(alongX?step:0),z=q.z+(alongX?0:step)
  const along=alongX?x:z
  if(abs(along-Math.round(along/100)*100)<15)continue
  if(!roadUnder(x,z,8.5)||!land(x,z)||g.solid(x,z,1.4)||blockedCar(g,x,z,undefined,2.95))continue
  return {x,z}
 }
 return null
}
function carPosition(g,q){
 if(!land(q.x,q.z))return q
 for(const a of [0,4,-4,8,-8,12,-12,16,-16]){
  const x=q.x+sin(q.yaw)*a,z=q.z+cos(q.yaw)*a
  if(land(x,z)&&!g.solid(x,z,1.27)&&!blockedCar(g,x,z,undefined,1.94))return {x,z}
 }
 return q
}
export function makeTurf(g,data){
 const p=g.player,slots=[],vehicles=[]
 let patrol=null,patrolAt=0
 const live=n=>n?.active&&n.hp>0
 const mood=i=>data.rep[i]>=20?'Friendly':data.rep[i]<=-20?'Hostile':'Neutral'
 function park(id,x,z,yaw,color,kind){
  if(kind==='story'&&(id==='boat'||id==='airboat')){
   // Borrow the existing slip when occupied. Never stack a second craft
   // over the launch the player will actually board with F.
   const launch=g.cars.find(c=>c.terminal===id&&c.active&&c.damage<1&&dist({x,z},c)<5.5)
   if(launch){launch.saga=kind;launch.reserved=true;launch.locked=false;launch.noEntry=false;return launch}
  }
  const point=kind==='patrol'||kind==='street'?curbParking(g,{x,z,yaw}):carPosition(g,{x,z,yaw})
  if(!point)return null
  let c=vehicles.find(o=>o!==g.car&&o!==g.entry?.c&&(o.saga===kind||o.saga==='released')&&o.id===id&&!o.active&&o.color===color)
  if(c){
   g.auto.reset(c);delete c.indoorId
   Object.assign(c,{x:point.x,z:point.z,yaw,speed:0,damage:0,steer:0,side:0,air:0,hit:0,y:0,fire:0,alarm:0,active:true,swerve:0,wreck:0,lean:0,traffic:false,driver:false,locked:false,noEntry:false})
  }else{
   c=g.spawn(id,point.x,point.z,yaw,color)
   vehicles.push(c)
  }
  c.saga=kind;c.reserved=true
  return c
 }
 function release(c){
  if(!c||!c.saga)return
  if(c.terminal){c.saga=null;return}
  c.reserved=false;c.noEntry=false;c.driver=false
  if(c!==g.car&&c!==g.entry?.c){c.active=false;c.speed=0;c.model.visible=false}
  else c.saga=null
 }
 function remove(n){
  if(!n)return
  g.ragdolls.clear(n)
  if(g.reporting?.actor===n)g.reporting=null
  n.active=n.model.visible=n.team=false
  n.squad=null;n.place=null;n.indoorId=undefined;n.retry=Infinity;n.crossing=null
 }
 function hire(q,opts={}){
  let n=slots.find(o=>!o.active&&!o.squad)
  if(!n&&slots.length>=24)n=slots.find(o=>o.hp<=0&&o.squad==='body')
  if(!n){
   n=g.makeContact(undefined,q.x,q.z)
   slots.push(n)
  }
  remove(n)
  const gang=factions[opts.faction],region=opts.room
  const style=opts.style??(gang?4+(opts.faction+n.i)%3:7+n.i%20)
  const yaw=opts.yaw??atan2(q.x-p.x,q.z-p.z)
  Object.assign(n,{
   saga:true,home:null,active:true,hp:opts.hp||88,hit:0,dead:0,panic:0,down:0,cd:1.2+.16*(n.i%4),time:0,
   lastImpact:null,fight:false,anim:'idle',speed:0,yaw,x:q.x,z:q.z,base:region?.a.y||0,y:region?.a.y||0,roomBound:!!region,
   gunAt:0,heldId:null,weapon:opts.weapon||2,role:gang?'rival':'civilian',name:opts.name||gang?.name||'Resident',
   job:opts.job||gang?.name||'Local',indoorId:region?.b.id,territory:opts.faction,place:region,scaredUntil:0,angryUntil:0,
   looted:false,robbed:false,anchor:{...q},squad:opts.squad||'crew',boss:!!opts.boss,team:!!opts.hostile,
   ally:!!opts.ally,walkTarget:null,swing:-Infinity,coverAt:0,shelter:null,activeThreat:null,thinkAt:0,sight:false,cdTalk:0,forgetAt:0,stuck:0,streetRole:opts.streetRole
  })
  const d=n.model.userData
  d.bag=d.smoke=false;d.reloading=d.firedUntil=0
  outfit(n,gang,style)
  n.model.visible=dist(p,n)<78
  pose(n,'idle',.016)
  return n
 }
 function fight(q,faction,count,squad='encounter',room=null,options={}){
  const row=[],gang=factions[faction]
  for(let i=0;i<count;i++){
   const boss=options.boss&&i===count-1
   const lane=i%2?-1:1,side=lane*(.88+floor(i/2)*1.8)
   const point=room?floorPlace(g,q,4.5+i*1.48+Number(!!options.second)*1.3,side,[...row,...(options.avoid||[])]):
    outside(g,q.x+side,q.z-(i+1)*2.28,.34)
   row.push(hire(point,{squad,faction,room,boss,hostile:!options.ally,ally:options.ally,
    name:boss?options.name||gang.boss:gang.name,weapon:gang.kit[i%2],hp:boss?100:options.ally?88:62,
    style:boss?7+(faction*3+(options.second?1:0))%20:4+(faction+i)%3}))
  }
  return row
 }
 function walk(n,q,speed,dt){
  const s=atan2(n.x-q.x,n.z-q.z),l=n.place
  if(dist(n,q)<.52)return false
  for(const off of [0,.7,-.7,1.38,-1.38,1.78,-1.78]){
   const angle=s+off,dx=-sin(angle),dz=-cos(angle),x=n.x+.39*dx,z=n.z+.39*dz
   if(l?g.space.solid(x,z,.28,n.y+.3):!land(x,z)||g.solid(x,z,.28))continue
   if(blockedCar(g,x,z,n.indoorId,.25))continue
   if(!g.car&&hypot(p.x-x,p.z-z)<.56)continue
   if(g.people.some(o=>o!==n&&live(o)&&o.indoorId===n.indoorId&&hypot(x-o.x,z-o.z)<.56))continue
   if(l?.room.people.some(o=>live(o)&&hypot(x-o.x,z-o.z)<.56))continue
   n.x+=dx*min(.32,speed*dt);n.z+=dz*min(.32,speed*dt)
   n.speed=speed;n.yaw=turn(n.yaw,angle,dt*13)
   return true
  }
  return false
 }
 function actor(n,dt){
  if(n.hp<=0||n.down>0)return false
  const gang=factions[n.territory]
  const d=dist(p,n),m=n.model.userData
  n.speed=0
  let anim='idle',gear=0
  if(n.hit>0)anim='hit'
  else if(n.streetRole==='runner'){
   const target={x:n.x+(n.x-p.x)*2,z:n.z+(n.z-p.z)*2}
   anim=walk(n,target,4.6,dt)?'run':'crouch'
  }else if(n.streetRole==='victim')anim='crouch'
  else if(n.streetRole==='call')anim='phone'
  else if(!gang){
   if(d<8){n.yaw=turn(n.yaw,atan2(n.x-p.x,n.z-p.z),dt*6);anim=n.cdTalk>g.t?'talk':'idle'}
   else anim=n.i%3?'idle':'phone'
  }else{
   if(n.squad==='patrol'&&!n.team){
    if(n.hp<88||n.angryUntil>g.t||mood(n.territory)==='Hostile'||g.stars>=3&&mood(n.territory)!=='Friendly'){
     n.team=true;n.forgetAt=g.t+18;n.cd=1.15
    }
   }
   if(n.team||n.ally){
    gear=n.weapon
    if(g.t>=n.thinkAt||!live(n.activeThreat)&&n.activeThreat!==p){
     n.thinkAt=g.t+.16
     let target=n.ally?null:p,gap=target?d:Infinity
     if(n.squad==='war')for(const a of slots)if(live(a)&&a.squad==='war'&&a.ally!==n.ally){
      const at=dist(n,a)
      if(at<gap){target=a;gap=at}
     }
     n.activeThreat=target
     n.sight=!!target&&gap<36&&g.los(n,target)
     if(n.sight&&gap>5.5&&g.strike?.cover&&n.coverAt<=g.t&&[1,2].includes(n.territory)){
      n.coverAt=g.t+1.8;n.shelter=g.strike.cover(n,target)
     }
    }
    const a=n.activeThreat
    if(a){
     const gap=dist(n,a),angle=atan2(n.x-a.x,n.z-a.z)
     n.yaw=turn(n.yaw,angle,dt*10)
     const melee=n.weapon===1
     m.lookAtPoint={x:a.x,y:(a.y||0)+1.22,z:a.z}
     let target=a
     if(n.shelter&&n.cd>1.12&&dist(n,n.shelter)>.6)target=n.shelter
     else if(n.territory===4&&gap>12&&n.sight)target={x:a.x+cos(angle)*3.2,z:a.z-sin(angle)*3.2}
     const close=gap<(melee?1.4:gang.range)
     if((!n.sight||!close||target===n.shelter)&&gap>.92&&walk(n,target,gang.pace,dt))anim=gang.pace>2.8?'run':'walk'
     else if(n.sight){
      gear=n.weapon
      anim=melee?'idle':g.t<m.reloading?'reload':g.t<m.firedUntil?'shoot':'aim'
      if(n.cd<=0&&cos(n.yaw-angle)>.93){
       if(melee){
        if(a===p){g.combat.melee(n,5);n.swing=g.t}
        else if(gap<1.67){a.hp-=8;a.hit=.19;n.swing=g.t}
        n.cd=1.2
       }else if(g.combat.npc(n,Math.random()<(a===p?.47:.78),a===p?6:8,a===p?null:a)){
        n.cd=gang.delay+Math.random()*.72
        anim='shoot'
       }
      }
      if(melee&&g.t-n.swing<.39)anim='punch'
     }
    }
   }else if(n.squad==='patrol'){
    const a=n.anchor
    if(!n.walkTarget||dist(n,n.walkTarget)<1||n.switchAt<g.t){
     n.switchAt=g.t+8;n.reverse=!n.reverse
     const spot=roadAt(a.x,a.z)
     const u=n.reverse?8:-8
     n.walkTarget=outside(g,a.x+(spot.vertical?0:u),a.z+(spot.vertical?u:0),.34)
    }
    if(d<3){n.yaw=turn(n.yaw,atan2(n.x-p.x,n.z-p.z),dt*7);anim='talk'}
    else anim=walk(n,n.walkTarget,1.47,dt)?'walk':'idle'
   }
  }
  pose(n,anim,dt,gear)
  return true
 }
 function clear(group,keepBodies=false){
  for(const n of slots)if(n.squad===group){
   if(keepBodies&&n.hp<=0&&n.active){n.squad='body';n.team=false}
   else remove(n)
  }
 }
 function endPatrol(){
  if(!patrol)return
  clear('patrol',true)
  release(patrol.c);patrol=null
 }
 function update(dt,occupied){
  if(g.t<patrolAt)return
  patrolAt=g.t+.55
  for(const n of slots)if(n.squad==='body'&&(!n.active||dist(p,n)>86||n.place&&g.inside!==n.place))remove(n)
  for(const c of vehicles)if(c!==g.car&&c!==g.entry?.c&&!c.reserved){
   if(c.saga==='coasting'&&dist(c,p)>117){c.traffic=false;c.active=false;c.saga='released'}
   else if(!c.saga&&!c.traffic&&dist(c,p)>216){c.active=false;c.saga='released'}
  }
  const d=districtAt(p.x,p.z)
  const region=factions.findIndex(o=>o.id===d.id)
  if(patrol&&(occupied||region!==patrol.region||patrol.index!==data.owners[region]||dist(patrol,p)>88))endPatrol()
  if(occupied||patrol||region<0||g.inside||g.death||g.guide)return
  const index=data.owners[region],gang=factions[index],street=roadAt(p.x,p.z)
  if(!gang||street.d>60)return
  const sign=Math.cos(g.yaw)>=0?1:-1
  const x=street.x+(street.vertical?0:sign*33),z=street.z+(street.vertical?sign*33:0)
  const side=street.vertical?{x:1,z:0}:{x:0,z:1}
  const curb=outside(g,x+side.x*10.6,z+side.z*10.6,.42)
  if(!land(curb.x,curb.z)||g.solid(curb.x,curb.z,.31))return
  const c=park(gang.ride,x+side.x*6.5,z+side.z*6.5,street.vertical?0:-PI/2,gang.paint,'patrol')
  if(!c)return
  patrol={index,region,c,...curb}
  for(let k=0;k<3;k++){
   const q=outside(g,curb.x+k*3*side.z,curb.z+k*3*side.x,.42)
   hire(q,{squad:'patrol',faction:index,weapon:gang.kit[k%2],hp:88,style:4+(index+k)%3})
  }
 }
 return {update,actor,park,release,hire,remove,fight,live,clear,endPatrol,slots,mood,get patrol(){return patrol}}
}
// Reuse two small cases for every ground pickup and the raid stash. The metal
// bands, handle and page edges are real geometry and follow the streamed floor.
export function makeCargo(g){
 const mats=new Map(),geometry=new T.BoxGeometry()
 const group=new T.Group()
 const parts=[]
 function part(x,y,z,w,h,d,color){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.43,metalness:color===0xe4b765?.54:.14}))
  const m=new T.Mesh(geometry,mats.get(color))
  m.scale.set(w,h,d);m.position.set(x,y,z)
  m.castShadow=m.receiveShadow=true
  group.add(m);parts.push(m)
 }
 part(0,.15,0,.69,.295,.44,0x283440)
 part(0,.312,0,.707,.024,.447,0x526373)
 for(const x of [-.235,.235]){
  part(x,.165,0,.043,.315,.466,0xe4b765)
  part(x,.186,.237,.082,.086,.022,0x101b25)
 }
 part(0,.174,.24,.17,.034,.035,0xe4b765)
 part(0,.346,.025,.29,.035,.21,0xf8e8c3)
 part(.04,.366,.023,.31,.009,.18,0xd9944b)
 part(.145,.373,.023,.025,.005,.178,0xc84431)
 group.visible=false;g.scene.add(group)
 return {model:group,hide(){group.visible=false},show(q,prop){
  group.visible=true
  group.position.set(q.x,(q.y??street(q.x,q.z))+.018,q.z)
  group.rotation.y=Math.atan2(g.player.x-q.x,g.player.z-q.z)
  const small=prop==='mail'||prop==='survey'
  group.scale.setScalar(small?.66:prop==='chest'?1.3:1)
 }}
}
