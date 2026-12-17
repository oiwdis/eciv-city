import * as T from './three.module.min.js'
import {districts,districtAt,land,roadAt} from './atlas.js'
import {looks,spec,validModel,streetCar} from './motors.js'
import {outfit,modVehicle,parkData} from './play.js'
import {blockedCar} from './contacts.js'
import {sites} from './jobs.js'
import {unlocked} from './crew.js'
import {protagonists,episodes} from './afterlight.js'
import {makeTown} from './town.js'
import {postcard} from './postcards.js'
import {catalog} from './storefront.js'
const {min,max,round,abs,PI,hypot}=Math
const dollars=v=>'$'+v.toLocaleString('en-US')
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const palettes=[0xef5b3d,0x117765,0xf3bb3a,0x396898,0x1c2530,0xc6c9bd,0x84425b]
const shades=['Blood orange','Tidewater','Marigold','Blue hour','Carbon','Salt','Loganberry']
const styles=['Coral service','Seaglass','Wine club','Shell cream','After dark','Wide sky']
const residences=[
 ['maris','Maris Apartments','Rio’s apartment',0],['coralHome','Lark House','Isa’s apartment',0],
 ['marinaHome','Pearl Cottage','Beach house',475],['cypressHome','Egret Landing','Swamp hideout',275],
 ['fieldHome','Tallow Farm','Farmhouse',365],['skyHome','Halo Six','Penthouse',950]
]
const stores=[['dealer','Slipstream Motors','D','fleet'],['threads','Duskline Studio','V','closet'],['food','Jetty Lunch','S','food'],['mod','Copper Yard','G','garage']]
export const launches=[
 ['boat',-884,-157,0],['airboat',-282,1056,PI],['plane',1000,-555,0],['heli',1050,-580,0]
]
const row=(v,a,b)=>min(b,max(a,v|0))
const items=(v)=>Array.isArray(v)?v:[]
export function expansionState(save){
 const e=save?.exp||{},hero=e.hero===1?1:0
 const styles=[row(e.styles?.[0]??save?.outfit,0,5),row(e.styles?.[1]??1,0,5)]
 const hats=[0,1].map(i=>Object.fromEntries(Object.keys(looks).map(k=>[k,row(e.looks?.[i]?.[k],0,3)])))
 const homes={maris:{},coralHome:{}}
 for(const [id] of residences)if(e.homes?.[id]){
  const h=e.homes[id]
  homes[id]={held:h.put===true&&h.held===true,equipment:row(h.equipment,0,5),car:h.car&&validModel(h.car.id||h.car.type)?h.car:null,stash:items(h.stash).slice(0,6).map(n=>row(n,0,1000)),put:h.put===true}
 }
 const messages=list=>items(list).filter(q=>typeof q?.from==='string'&&typeof q.text==='string').slice(0,18)
 return {hero,styles,looks:hats,homes,feed:messages(e.feed),mail:messages(e.mail),
  owned:items(e.owned).filter(validModel).slice(0,60),afterlight:e.afterlight,tools:[row(e.tools?.[0]??5,0,24),row(e.tools?.[1]??5,0,24)],enhanced:!!e.enhanced,tint:row(e.tint,0,4)}
}
export function makeLife(g){
 const e=g.exp,p=g.player
 let fare=null,feedback='',activeCar=null,swap=null
 const open=(id,index=0)=>{feedback='';if(['contacts','feed','mail'].includes(id))return g.panel(id);store.open(id,index);g.panel('life')}
 const close=()=>{g.menu='';g.keys.clear();g.request();feedback=''}
 const say=t=>{feedback=t;g.notify(t,2)}
 const post=g.post=(from,text,isText=false)=>{
  const list=isText?e.mail:e.feed
  if(list[0]?.text===text)return
  list.unshift({from,text,stamp:('0'+Math.floor(g.hour)).slice(-2)+':'+('0'+Math.floor(g.hour%1*60)).slice(-2)})
  if(list.length>18)list.pop()
  return list[0]
 }
 if(!e.mail.length)post('Mina Voss','There’s a bag at the ferry landing. Come by Sunwash when you have a minute.',true)
 if(!e.feed.length)post('Loopwatch','The new Luma crossing is open. Look down between the spans for the ferry wake.')
 const building=id=>g.city.fabric.buildings.find(b=>id==='maris'?b.hero==='home':b.site===id)
 function spot(id){
  const b=building(id),d=b?.doors[0]
  if(!d)return {...sites[0]}
  const a=b.world(0,b.d/2+1.8)
  return {x:a.x,z:a.z,bid:b.id}
 }
 const homes=residences.map(([id,name,kind,price])=>({...spot(id),id,name,kind,price,symbol:'H'}))
 const services=stores.map(([id,name,symbol,tab])=>({...spot(id),id,name,symbol,tab}))
 const icons=[...homes,...services]
 for(const a of icons)if(a.id!=='maris'){
  const b=building(a.id)
  if(b)b.title=a.name
 }
 const town=makeTown(g,icons)
 for(const [id,x,z,a] of launches){
  const c=g.spawn(id,x,z,a)
  c.reserved=true;c.terminal=id;c.locked=false
 }
 const near=q=>g.inside?g.inside.b.id===q.bid||q.id==='maris'&&g.inside.a.hero==='home':distance(p,q)<(g.car?23:5)
 const house=()=>homes.find(h=>near(h)&&e.homes[h.id])
 g.actions.register('private','Property',o=>open('property',o.index),24)
 g.actions.register('retail','Browse',o=>open(o.tab),24)
 g.actions.register('vendor','Buy lunch   $8',()=>buy(8,()=>{g.hp=min(100,g.hp+32);say('Fresh lunch   ·   '+round(g.hp)+' health')}),2.65)
 function nearby(offer){
  for(const [i,h] of homes.entries())if(near(h)){
   offer({x:p.x,z:p.z,kind:'private',label:(e.homes[h.id]?'Manage ':'Buy ')+h.name,index:i},g.car?-3:1.42)
  }
  for(const q of services)if(near(q)&&(!g.car||q.id==='mod'||q.id==='dealer'))offer({x:p.x,z:p.z,kind:'retail',label:q.name,tab:q.tab},-1.3)
  if(g.site&&['Ammo','Clothes','Repaint'].includes(g.site.type))offer({x:p.x,z:p.z,kind:'retail',label:'Browse   ·   '+g.site.name,tab:g.site.type==='Ammo'?'kit':g.site.type==='Repaint'?'garage':'closet'},3)
  if(!g.inside&&!g.car)town.nearby(offer)
 }
 function buy(price,fn){
  if(price>g.money)return say('Need '+dollars(price-g.money)+' more')
  if(fn()===false)return
  g.money-=price;g.sound.fx('pay');g.save()
 }
 function pin(q){g.waypoint={x:q.x,z:q.z,label:q.name};g.crew?.mapSet();close();g.notify('Route set   ·   '+q.name)}
 function switchHero(index,instant=false){
  if(g.hero===index)return true
  if(swap||g.entry||g.car||g.swim||g.ragdolls.has(p)||g.travel||g.rest||g.death||g.ride||!instant&&(g.job||g.saga?.active||g.guide||g.banks?.active)){
   say('Switch on foot between jobs');return false
  }
  e.styles[g.hero]=g.outfit
  const change=()=>{
   e.hero=g.hero=index;outfit(g,e.styles[index]);g.notify(protagonists[index],2)
   post('The Sandwire',protagonists[index]+' spotted in '+districtAt(p.x,p.z).name+'.');g.save()
  }
  if(instant)change()
  else{
   if(g.menu)close()
   g.aim=g.fire=g.tap=false;g.wheel=false
   swap={change,at:g.t,angle:g.yaw}
  }
  return true
 }
 g.switchHero=switchHero
 function camera(view){
  if(!swap)return false
  const k=min(1,(g.t-swap.at)/1.04),l=Math.sin(PI*k),a=swap.angle+2.37*l
  if(k>.48&&swap.change){swap.change();swap.change=null}
  const gap=g.inside?1.6:4.1-1.7*l
  view.position.set(p.x+gap*Math.sin(a),p.y+1.9+(g.inside?.4:2.6)*l,p.z+gap*Math.cos(a))
  view.lookAt(p.x,p.y+1,p.z);view.fov=56;view.updateProjectionMatrix();view.updateMatrixWorld()
  if(k>=1){g.snap=true;swap=null}
  return true
 }
 function travel(i){
  if(g.job||g.saga?.active||g.guide||g.stars||g.reporting||g.ticket||g.banks?.active||g.car||g.entry||g.ride||g.death||g.rest||g.travel||g.swim||g.ragdolls.has(p))return say('Travel on foot in free roam, clear of pursuit')
  const q=districts[i]
  if(!q)return
  // Stop on the pavement next to a junction, outside crossing traffic.
  let spot
  for(const sx of [1,-1])for(const sz of [1,-1]){
   const a=free(q.x+10.4*sx,q.z+15.9*sz,false)
   if(!spot&&a&&Math.hypot(q.x-a.x,q.z-a.z)>11&&Math.abs(q.x-a.x)>9.05&&Math.abs(q.z-a.z)>9.05)spot=a
  }
  spot??=free(q.x,q.z,false)
  if(!spot)return say('Arrival blocked')
  close();g.actions.cancel();g.space.cancel()
  g.keys.clear();g.cover=g.crouch=g.tap=g.fire=g.aim=false;g.climb=null
  Object.assign(p,spot,{yaw:q.yaw,y:0,dy:0,base:0,vx:0,vz:0,speed:0})
  g.yaw=q.yaw;g.pitch=.113;g.snap=true
  g.notify(q.name,2.1);g.waypoint=null;fare={q,at:g.t}
  post('Ferry desk','Next stop, '+q.name+'. The coast road is open in both directions.')
  g.save()
 }
 function free(x,z,vehicle){
  for(let k=0;k<42;k++){
   const a=k*2.4,r=k?Math.sqrt(k)*(vehicle?2:.82):0
   const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,L=vehicle?2.75:.48
   if(land(X,Z)&&!g.solid(X,Z,L)&&!blockedCar(g,X,Z,undefined,L)&&(!vehicle||distance(p,{x:X,z:Z})>3.2)&&
    !g.people.some(n=>n.active&&distance(n,{x:X,z:Z})<L+.52))return {x:X,z:Z}
  }
 }
 function deliver(data,loc=p){
  if(g.inside||g.entry||g.car||g.death||g.swim||g.ride||g.travel||g.job||g.saga?.active||g.guide){say('Collect on foot outside between jobs');return false}
  const id=data.id||data.type,m=spec(id)
  if(m.air||m.water){
   const c=g.cars.find(q=>q.terminal===m.type)
   if(c?.saga){say('Berth in use during a job');return false}
   const [,x,z,yaw]=launches.find(q=>q[0]===m.type)
   if(c&&c.id!==id){c.active=false;c.model.visible=false;c.terminal=null}
   // One reserved slot per hull or airframe. Return previously used craft
   // to the berth rather than leaving the last order stranded offshore.
   const next=g.cars.find(q=>q.id===id&&(q.fleetReturn||q.terminal)&&!q.saga)||g.spawn(id,x,z,yaw,data.color,data.mods)
   if(next.damage>0&&next.model.userData.parts.doors.length)g.auto.reset(next)
   Object.assign(next,{active:true,x,z,yaw,y:0,speed:0,side:0,lean:0,vy:0,air:0,damage:0,wreck:0,fire:0,alarm:0,hit:0,reserved:true,locked:false,terminal:m.type,fleetReturn:true,landedRoof:null,roofHint:''})
   pin({...next,name:m.name});return true
  }
  const a=roadAt(loc.x,loc.z)
  const spot=free(a.x+(a.vertical?6.3:4),a.z+(a.vertical?4:6.3),true)
  if(!spot||distance(spot,p)>66){say('Stand near a clear street');return false}
  const reusable=g.cars.find(q=>(q.personal||q.home&&g.garage)&&q.id===id&&q!==g.car&&!q.saga)
  const c=reusable||g.spawn(id,spot.x,spot.z,a.vertical?0:-PI/2,data.color,data.mods)
  if(reusable){
   g.auto.reset(c)
   Object.assign(c,{speed:0,side:0,y:0,damage:0,wreck:0,fire:0,alarm:0,air:0,hit:0,lean:0,steer:0})
   if(data.type)modVehicle(g,c,{color:data.color,engine:0,wheels:0,...data.mods})
  }
  delete c.indoorId
  Object.assign(c,spot,{personal:true,yaw:a.vertical?0:-PI/2,active:true,reserved:true,locked:false})
  activeCar=c;g.garage=parkData(c);pin({x:c.x,z:c.z,name:m.name})
  g.yaw=Math.atan2(p.x-c.x,p.z-c.z);g.pitch=.14;g.snap=true
  return true
 }
 function property(h){const own=e.homes[h.id];if(own)return
  buy(h.price,()=>{e.homes[h.id]={};post('Sundial Realty','New keys issued for '+h.name+'.',true);say('Purchased '+h.name)})
 }
 // Reserve storage is shared with the selected inventory slot. A player
 // may find a replacement in the world while the original stays at home.
 function locker(slot){
  if(!slot||slot>5)return
  return homes.find(h=>{
   const a=e.homes[h.id]
   return a?.held&&a.equipment===slot
  })
 }
 function replaceSlot(slot){
  const h=locker(slot)
  if(h)e.homes[h.id].held=false
 }
 function stash(h){
  const q=e.homes[h.id]
  if(!near(h))return say('Visit '+h.name+' first')
  g.reload=g.actionTime=0;g.device=0
  if(q.put){
   for(let i=2;i<6;i++){
    const left=q.stash[i]||0,take=min(left,1000-g.reserve[i])
    g.reserve[i]+=take;q.stash[i]-=take
   }
   q.put=q.stash.some(n=>n>0)
   if(q.held){g.weapon=g.choice=q.equipment;g.device=0;q.held=false}
   q.equipment=0
   say('Equipment retrieved')
  }else{
   q.stash=g.reserve.slice();q.put=true;q.equipment=g.weapon;q.held=!!g.weapon
   g.reserve.fill(0);g.weapon=g.choice=0;g.aim=g.tap=g.fire=false
   say('Reserve and equipment stored')
  }
  g.save()
 }
 function mod(c,change,price){
  if(!streetCar(c)||c.damage>=1)return say('Bring a road vehicle')
  if(abs(c.speed)>1)return say('Stop the vehicle first')
  buy(price,()=>{
   if(!modVehicle(g,c,change))return false
   if(change.color!==undefined)g.clearHeat()
   g.garage=parkData(c)
   say('Garage   ·   '+spec(c.id).name+' updated')
  })
 }
 function redraw(){outfit(g,g.outfit)}
 function style(k){buy(12,()=>{const q=e.looks[g.hero];q[k]=(q[k]+1)%4;redraw();say(looks[k][q[k]])})}
 function showVehicle(){return g.car||(g.near&&distance(g.near,p)<4.7?g.near:null)||(activeCar&&distance(activeCar,p)<16?activeCar:null)}
 function update(dt){
  town.update(dt)
  if(fare&&g.t-fare.at>.51)fare=null
  if(g.menu||g.death)return
  if(g.outfit!==e.styles[g.hero])e.styles[g.hero]=g.outfit
  if((g.stars||0)>lastStars)post('Windowseat','A '+g.stars+'-star response has reached '+districtAt(p.x,p.z).name+'.')
  if(!g.stars&&lastStars)post('Radio Maris','Patrols return to the main avenues.')
  lastStars=g.stars||0
  if(g.money>prior+94)post('Harbor Ledger',protagonists[g.hero]+' just collected '+dollars(g.money-prior)+' near '+districtAt(p.x,p.z).name+'.')
  prior=g.money
 }
 let lastStars=0,prior=g.money
 function overlay(t){
  const {W,H,box,caps,txt,icon,logo}=t
  if(fare){
   const k=row(Math.floor((g.t-fare.at)*200),0,100)/100
   box(0,0,W,H,'#07131f')
   // A wide crop retains the proportions of the hand-drawn destination.
   const h=Math.max(H, W*.55)
   postcard(t,(W-h/.55)/2,(H-h)/2,h/.55,h,{sky:fare.q.id},0)
   const veil=t.c.createLinearGradient(0,0,0,H)
   veil.addColorStop(0,'#07131fc9');veil.addColorStop(.38,'#07131f12');veil.addColorStop(.8,'#07131ff5')
   box(0,0,W,H,veil);logo(54,43,157)
   caps('Interdistrict express',56,H-160,'#62eed8',12)
   txt(fare.q.name,54,H-113,48,'#fff8ea',900)
   box(56,H-62,W-112,5,'#344657',3);box(56,H-62,(W-112)*k,5,'#62eed8',3)
   return
  }
  if(g.flight||g.car?.type==='heli'||g.car?.type==='plane'){
   box(W-256,H-278,230,59,'#07131fef',12)
   caps('Altitude   '+round(g.car?.y||0)+' m',W-240,H-259,'#62eed8',11)
   txt(g.car?.roofHint||'Shift   Climb      Space   Descend',W-240,H-237,12,'#fff8ea')
  }
  if(g.cyclone){
   const y=g.stars&&g.reporting?204:172
   box(W-246,y,220,34,'#07131ff2',10)
   icon('wind',W-226,y+17,17,'#ffb665')
   caps('Hurricane warning',W-208,y+18,'#ffb665',10)
  }
 }

 let toolTime=-1
 const halo=new T.Mesh(new T.RingGeometry(.95,1,56),new T.MeshBasicMaterial({color:0x52f9ff,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide}))
 halo.rotation.x=-PI/2;halo.visible=false;g.scene.add(halo)
 function useTool(){
  const i=g.device-1
  if(i<0||g.t<toolTime+.68||g.car||g.travel||g.swim||g.reload||g.entry||g.ride||g.rest)return
  if(!e.tools[i])return say('Empty   ·   U   Equipment')
  if(i===1&&g.armor>=100)return say('Armor full')
  toolTime=g.t;e.tools[i]--
  const range=e.enhanced?10:7
  halo.visible=true;halo.position.set(p.x,p.y+.18,p.z);halo.scale.setScalar(.1)
  halo.material.color.setHex([0x6ce9ff,0xff664a,0xffcc66,0xd3ee89,0xe4acff][e.tint])
  g.sound.fx(i?'pay':'pickup');g.action='punch';g.actionTime=.32
  if(!i)g.crime(.35)
  if(i)g.armor=min(100,g.armor+(e.enhanced?48:28))
  else for(const n of g.people)if(n.active&&n.hp>0&&distance(p,n)<range&&abs((n.y||0)-p.y)<2.3&&g.los(p,n)){
   n.panic=max(n.panic||0,6);n.hit=.44
   if(!g.ragdolls.has(n))n.down=max(n.down||0,1.45)
  }
  g.save()
 }
 function contacts(){
  const known=new Map()
  for(const q of g.saga.stories){
   if(q.id>g.saga.done&&q.id!==episodes.length)continue
   known.set(q.contact,{...q,name:q.contact,chapter:true})
  }
  return [...known.values(),...g.crew.people.filter(o=>o.id!==10&&unlocked(g,o.id))]
 }
 function route(q){
  if(!q.chapter)return pin(q)
  if(g.saga.active||g.saga.blocked)return say('Finish your current assignment first')
  g.saga.track(q.id)
 }
 function order(m){
  const own=e.owned.includes(m.id)
  let success=false
  buy(own?0:m.price,()=>{
   if(!deliver({id:m.id,color:m.color}))return false
   if(!own){e.owned.push(m.id);post('Slipstream Motors',m.name+' registered. Use the catalog for free delivery.',true)}
   success=true
  })
  return success
 }
 const requestVehicle=id=>validModel(id)&&e.owned.includes(id)&&order(spec(id))
 const showProperty=i=>{if(homes[i])open('property',i)}
 const store=catalog(g,{town,homes,services,styles,shades,palettes,showVehicle,style,mod,buy,pin,near,order,say,stash,parkData,deliver,property,outfit,close,
  clear(){feedback=''},get feedback(){return feedback}})
 return {open,panel:store.panel,key:store.key,get tab(){return store.tab},get confirming(){return store.confirming},contacts,route,atm:town.atm,pin,requestVehicle,showProperty,locker,replaceSlot,travel,camera,icons,homes,services,stands:town.stands,nearby,house,update(dt){
  update(dt)
  if(halo.visible){
   const k=min(1,(g.t-toolTime)/.59)
   halo.material.opacity=.65*(1-k);halo.scale.setScalar((e.enhanced?10:7)*k)
   if(k>=1)halo.visible=false
  }
 },overlay,useTool,get feedback(){return feedback},get switching(){return !!swap}}
}
