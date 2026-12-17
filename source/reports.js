// Gameplay observations. Keep a single pending call so its on-screen timer
// always belongs to the same person, even if several events overlap.
const {min,max,sin,cos,hypot}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const live=(g,n)=>n.active&&n.hp>0&&!(n.down>0)&&!g.ragdolls?.has(n)
export function clearMemory(n){
 n.looted=n.robbed=false
 n.greetedUntil=n.scaredUntil=n.angryUntil=0
 n.threat=null;n.fight=false
}
function clearPath(g,a,b){
 if(g.space?.loaded&&g.strike?.visible)return g.strike.visible(a,b)
 if(!g.inside)return g.los(a,b)
 const steps=Math.ceil(distance(a,b)/.4)
 for(let j=1;j<steps;j++){
  const u=j/steps
  if(g.space.solid(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u,.03,g.inside.a.y+1.47))return false
 }
 return true
}
export function observer(g,point,victim,exclude){
 if(g.inside?.b?.branch&&!g.inside.f&&g.banks?.active)return 'alarm'
 if(victim?.role==='cop'&&victim!==exclude)return 'police'
 const night=g.night||0,uniform=39-night*13
 // A loaded room shares its openings and sight lines with the street. Use
 // the same solid geometry for witness and patrol visibility checks.
 const cross=g.space?.loaded&&g.strike?.visible
 const people=cross?g.people.concat(g.space.loaded.room.people):g.inside?g.inside.room.people:g.people
 let radius=30-night*13,nearest=null
 for(const n of people){
  if(!live(g,n)||n===exclude)continue
  const cop=n.role==='cop'
  if(!cop&&(n.role!=='civilian'||n.scaredUntil>g.t||n.angryUntil>g.t))continue
  const d=hypot(distance(n,point),(n.y||0)-(point.y||0))
  if(d>(cop?uniform:radius)||!clearPath(g,n,point))continue
  if(cop)return 'police'
  nearest=n;radius=d
 }
 if(!g.inside||cross){
  for(const c of g.cars)if(c.cop&&c.active&&c.damage<1&&distance(c,point)<uniform&&clearPath(g,c,point))return 'police'
  if(g.heli?.visible&&distance(g.heli.position,point)<uniform&&clearPath(g,g.heli.position,point))return 'police'
 }
 if(g.banks?.witness(point))return 'camera'
 if(cross&&!g.inside&&g.space.loaded.room.monitors?.some(m=>!m.broken&&distance(m,point)<17&&clearPath(g,m,point)))return 'camera' 
 return nearest
}
export function unseen(g){
 if(!g.reporting&&!(g.reportStoppedUntil>g.t))g.unseenUntil=g.t+2.25
 return 'unseen'
}
export function installReports(g){
 g.unseenUntil=g.reportStoppedUntil=0;g.reporting=null
 g.checkDeath=(n,dt)=>{
  if(n.hp>0)return false
  n.dead=(n.dead||0)+dt
  if(n.dead<35)return false
  g.ragdolls?.clear(n)
  n.active=false;n.model.visible=false;n.retry=g.t+1.6
  return true
 }
 g.alert=(amount=1,point=g.player)=>{
  if(!g.stars)g.sound.fx('wanted')
  g.heat=min(5,max(.2,(g.heat||0)+amount));g.stars=Math.ceil(g.heat)
  g.search=0;g.seen=g.t;g.last={x:point.x,z:point.z}
  g.reporting=null;g.unseenUntil=g.reportStoppedUntil=0
  g.searchLimit=5.5+g.stars*2.2
 }
 g.scare=n=>{
  if(!n)return
  n.scaredUntil=max(n.scaredUntil||0,g.t+12);n.panic=9
  if(g.reporting?.actor===n)interrupt(g)
 }
 g.crime=(amount=.4,event={})=>{
  const {point=g.player,victim,exclude}=event
  if(g.reporting?.actor===victim&&victim)g.scare(victim)
  const who=event.observer||observer(g,point,victim,exclude)
  if(!who)return unseen(g)
  g.unseenUntil=g.reportStoppedUntil=0
  if(who==='alarm')return 'alarm'
  if(who==='police'||who==='camera'){
   g.alert(amount,point)
   return who
  }
  if(g.reporting){
   g.reporting.amount=min(5,g.reporting.amount+amount)
   return 'pending'
  }
  who.panic=max(who.panic||0,8)
  g.reporting={actor:who,point:{x:point.x,z:point.z},room:g.inside||null,elapsed:0,duration:3.6,amount}
  g.sound.voice?.(who.i??7,'scared')
  return 'pending'
 }
}
function interrupt(g){
 g.reporting=null;g.reportStoppedUntil=g.t+2;g.unseenUntil=0
}
export function advanceReport(g,dt){
 const call=g.reporting
 if(!call)return
 const {actor:n,room}=call
 if(!live(g,n)||n.scaredUntil>g.t||n.angryUntil>g.t){
  interrupt(g);return
 }
 const p=g.player,d=distance(n,p)
 if(g.aim&&g.weapon>=2&&d<8&&(g.inside||null)===room&&
     (p.x-n.x)*sin(g.yaw)+(p.z-n.z)*cos(g.yaw)>d*.956&&clearPath(g,n,p)){
  g.scare(n);return
 }
 call.elapsed+=dt
 if(call.elapsed>=call.duration)g.alert(call.amount,call.point)
}

// A cruiser enters on a lane of the closest road. Routes contain one waypoint
// per crossing that requires a turn, plus the stopping point on the last road.
const clamp=x=>max(-400,min(400,x))
const street=x=>clamp(Math.round(x/100)*100)
const road=(axis,side,along)=>axis==='x'?{x:along,z:side}:{x:side,z:along}
const across=a=>a==='x'?'z':'x'
function closest(p){
 const a=road('x',street(p.z),clamp(p.x)),b=road('z',street(p.x),clamp(p.z))
 return distance(a,p)<distance(b,p)?{...a,axis:'x'}:{...b,axis:'z'}
}
export function entry(g,block=false,serial=0){
 const target=closest(g.last),p=g.player
 for(const axis of [target.axis,across(target.axis)]){
  const cross=across(axis),center=street(target[cross])
  for(const far of [64,79,97,122]){
   for(const dir of [1,-1]){
    const travel=dir*(serial*2+far),along=target[axis]-travel
    if(Math.abs(along)>404)continue
    const side=center+(block?0:3.15*dir*(axis==='x'?1:-1))
    const q=road(axis,side,along)
    if(distance(q,p)<40||distance(q,p)>143||!hidden(g,q,7)||g.solid(q.x,q.z,1.8))continue
    if(g.cars.some(c=>c.active&&distance(c,q)<9)||g.people.some(n=>n.active&&distance(n,q)<4))continue
    return {...q,yaw:(axis==='x'?-Math.PI/2:Math.PI)+(dir<0?Math.PI:0)+(block?Math.PI/2:0),axis}
   }
  }
 }
 return null
}
export function course(c,p){
 const goal=closest(p),axis=c.axis,cross=across(axis)
 const corners=[],center=street(c[cross])
 if(axis!==goal.axis)corners.push(road(axis,center,goal[axis]))
 else if(center!==goal[cross]){
  const crossing=street(c[axis])
  corners.push(road(axis,center,crossing),road(axis,goal[cross],crossing))
 }
 corners.push(goal)
 let origin=c
 const path=[]
 for(const q of corners){
  if(distance(origin,q)>3.8){
   const dx=q.x-origin.x,dz=q.z-origin.z
   const axis=Math.abs(dx)>Math.abs(dz)?'x':'z'
   const side=q[across(axis)]+(axis==='x'?1:-1)*3.15*Math.sign(q[axis]-origin[axis])
   path.push({...road(axis,side,q[axis]),axis})
  }
  origin=q
 }
 return path
}
// Conservative view test with a margin for the camera boom, tall objects
// and yaw changes. Hidden positions are tested on dispatch, never per mesh.
export function hidden(g,q,margin=3){
 const camera=g.camera
 if(camera?.isPerspectiveCamera){
  const {position:a,matrixWorldInverse:{elements:m}}=camera
  const x=q.x-a.x,y=(q.y||1)-a.y,z=q.z-a.z
  const d=-(m[2]*x+m[6]*y+m[10]*z)
  const width=Math.tan(camera.fov*Math.PI/360)*Math.max(1,camera.aspect)
  if(d>=-margin&&Math.abs(m[0]*x+m[4]*y+m[8]*z)<=Math.max(0,d)*width+margin*(width+1))return false
 }
 const p=g.player
 return (p.x-q.x)*sin(g.yaw)+(p.z-q.z)*cos(g.yaw)<distance(p,q)*.15-margin
}
export function searchTimer(g,dt,seen){
 if(seen){
  g.last={x:g.player.x,z:g.player.z};g.seen=g.t;g.search=0;g.searchPeak=0
  g.searchLimit=5.5+g.stars*2.2
 }else if(g.t-g.seen>1.35){
  if(!g.search){g.searchPeak=g.stars;g.searchLimit=5.5+g.stars*2.2}
  g.search+=dt*(distance(g.last,g.player)>g.radius?1.5:1)
  if(g.search>=g.searchLimit){g.clearHeat();g.notify('Patrol lost');g.sound.fx('pay')}
  else{
   const remaining=Math.ceil(g.searchPeak*(1-g.search/g.searchLimit))
   g.stars=min(g.stars,remaining);g.heat=min(g.heat,remaining)
  }
 }
}
