import {districtAt} from './atlas.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const captions={
 crash:['That crunch was louder than the music in my headphones.', 'Just heard tires squeal and then this. Take the next street over.'],
 fire:['Felt the heat from across the street. Give this block some space.', 'That car just went up in flames. Stay clear.'],
 shots:['Was walking home when the shots started. Heading inside.', 'Heard gunfire down the block. Everybody ducked.'],
 chase:['Lost count of the sirens going past me.', 'That driver has the whole patrol on their tail.'],
 jump:['All four wheels off the ground. Did anyone else see that?', 'I looked up and there was a car in the air.'],
 stop:['Someone just got pulled over right outside the cafe. Lights and everything.', 'Watching a driver get a ticket. Slow down, people.'],
 flee:['Cruiser lit them up and they just floored it.', 'That driver did not stop for the patrol car. At all.']
}

// One street incident at a time. The crowd and the police call are independent.
export function streetLife(g){
 let event=null,nextPost=0,nextChat=0,nextChase=0
 const observers=new Map(),pairs=new Map()
 const available=n=>n.active&&n.role==='civilian'&&!n.saga&&!n.home&&!n.team&&!n.driver&&n.contactId==null&&
  n.indoorId==null&&n.hp>0&&!(n.down>0||n.hit>0||n.recoverAt>g.t||n.angryUntil>g.t||n.scaredUntil>g.t||n.fight)&&
  n!==g.reporting?.actor&&n!==g.subtitle?.n&&!g.ragdolls.has(n)
 function eligible(n,point,kind){
  if(!available(n))return false
  const gap=distance(n,point)
  return gap>(kind==='shots'||kind==='fire'?13:7)&&gap<36&&distance(g.player,n)<54&&g.los(n,point)
 }
 function notice(kind,at){
  if(g.menu||g.death||g.inside||at.indoorId!=null||distance(g.player,at)>40)return
  if(event&&event.until>g.t&&kind!=='fire')return
  if(kind==='fire'&&event?.kind==='fire'&&g.t-event.start<1)return
  const point={x:at.x,z:at.z,y:at.y||0}
  const crowd=g.people.filter(n=>eligible(n,point,kind)).sort((a,b)=>distance(a,point)-distance(b,point))
  if(!crowd.length)return
  event={kind,start:g.t,until:g.t+4.8,point,follow:kind==='chase'||kind==='jump'||kind==='flee'?at:null}
  observers.clear()
  for(const [i,n] of crowd.slice(0,5).entries()){
   observers.set(n,{raise:g.t+.15+i*.13,filmed:0,watch:i>=3})
  }
 }
 function mingle(){
  const unsafe=n=>g.t-g.danger<.52&&distance(n,g.player)<34||
   g.car&&Math.abs(g.car.speed)>10&&distance(n,g.player)<7||
   g.disturbance&&g.t-g.disturbance.time<.66&&distance(n,g.disturbance)<12
  // Neighbours take turns talking, then resume their own walking routes.
  for(const [n,q] of pairs){
   if(q.until<=g.t||!available(n)||unsafe(n)||n.panic>0||observers.has(n)||distance(n,q.other)>3.5){
    pairs.delete(n);pairs.delete(q.other)
   }
  }
  if(g.t<nextChat||pairs.size>=8||g.weather>.68)return
  nextChat=g.t+.85
  const locals=g.people.filter(n=>n.pool&&available(n)&&!(n.panic>0)&&!pairs.has(n)&&!observers.has(n)&&
   n.behavior!=='sit'&&!unsafe(n)&&distance(n,g.player)<50)
  for(const n of locals){
   const other=locals.find(a=>a!==n&&distance(a,n)>.95&&distance(a,n)<2.65&&g.los(a,n))
   if(!other)continue
   const until=g.t+5+n.i%5
   pairs.set(n,{other,until,lead:true});pairs.set(other,{other:n,until,lead:false})
   break
  }
 }
 function update(dt){
  if(g.menu||g.death||g.inside){event=null;observers.clear();pairs.clear();return}
  const crash=g.disturbance
  if(crash&&crash.time===g.t)notice('crash',crash)
  if(g.lastShot===g.t)notice('shots',g.player)
  if(g.car&&g.stars>=2&&!g.search&&Math.abs(g.car.speed)>10&&g.t>=nextChase){
   nextChase=g.t+2
   if(g.cars.some(c=>c.active&&c.cop&&c.damage<1&&distance(c,g.player)<38))notice('chase',g.car)
  }
  if(event&&event.until<=g.t){event=null;observers.clear()}
  if(event){
   const {kind,point,follow}=event
   if(follow&&follow.active&&distance(point,follow)<12)Object.assign(point,{x:follow.x,z:follow.z,y:follow.y})
   for(const [n,state] of observers){
    if(!eligible(n,point,kind)||g.car&&Math.abs(g.car.speed)>8&&distance(n,g.player)<8){
     observers.delete(n);continue
    }
    if(n.filming&&g.t>=state.raise)state.filmed+=dt
    if(state.filmed<.9||event.posted||g.t<nextPost)continue
    const from=g.social.name(n),where=districtAt(point.x,point.z).name
    const line=captions[kind][(n.i+Math.floor(g.t))%2]
    const item=g.post(from,where+'  ·  '+line)
    event.posted=true;nextPost=g.t+18
    if(item){
     g.streetPhoto={n,point:{...point},item}
     if(!(g.msgUntil>g.t))g.notify('Sandwire   ·   '+from+' posted nearby',3)
    }
   }
  }
  mingle()
 }
 function reaction(n){
  const state=observers.get(n)
  if(state&&g.t>=state.raise)return {target:event.point,anim:state.watch?'idle':'phone'}
  const q=pairs.get(n)
  if(q&&!(n.panic>0))return {target:q.other,anim:((q.until-g.t)%3.6<1.8)===q.lead?'talk':'idle'}
 }
 function forget(n){
  observers.delete(n)
  const q=pairs.get(n)
  if(q){pairs.delete(q.other);pairs.delete(n)}
 }
 return {notice,update,reaction,forget}
}
