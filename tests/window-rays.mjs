// Integration checks for the streamed world, game events and visible apertures.
// No test globals or fixtures are imported by the release build.
import assert from 'node:assert/strict'
import * as T from '../source/three.module.min.js'
import {makeCity} from '../source/city.js'
import {makeSpace} from '../source/space.js'
import {makeStrike} from '../source/strike.js'
import {makeAuto} from '../source/auto.js'
import {makeCombat} from '../source/combat.js'
import {makeDamage} from '../source/damage.js'
import {makeBanks} from '../source/banks.js'
import {makeCabin} from '../source/cabin.js'
import {installReports,observer} from '../source/reports.js'
import {human,vehicle} from '../source/models.js'
import {pose} from '../source/world.js'
import {makePier} from '../source/pier.js'
import {makeWheel} from '../source/wheel.js'

const V=T.Vector3
const stub=new Proxy(function(){return stub},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:stub,set:()=>true})
globalThis.document={createElement(){return {getContext(){return stub}}}}
const scene=new T.Scene(),fallback=new T.Texture()
const city=makeCity(scene,{assets:{bark:fallback,barkN:fallback,stucco:fallback}})
const {buildings}=city.fabric
const actor=role=>({x:0,y:0,z:0,yaw:0,hp:100,active:true,hit:0,down:0,time:0,speed:0,role,model:human(20,0,role)})
const p=actor('player'),camera=new T.PerspectiveCamera()
const g={scene,city,t:10,frame:0,player:p,weapon:2,lastShot:-100,camera,night:0,grade:1,stars:0,heat:0,
 weather:0,sun:new V(.5,.5,.5),sound:{fx(){}},notify(){},fx:{burst(){}},yaw:0,pitch:0,hp:100,
 observation:{},pier:{panes:[],points:[]},people:[],cars:[],los:()=>true,hit(n,amount){n.hp-=amount},hurt(n){g.hp-=n}}
installReports(g)
g.pier=makePier(scene)
city.boxes.push(...g.pier.boxes)
g.space=makeSpace(g);g.banks=makeBanks(g,null);g.damage=makeDamage(g);g.auto=makeAuto(g)
g.strike=makeStrike(g);g.combat=makeCombat(g)
const b=buildings[36]
function along(pane,dist,h=1.28){return pane.center.clone().addScaledVector(pane.normal,dist).setY(h)}
let count=0
const check=(message,f)=>{f();count++;console.log('PASS',message)}
const facade=b.panels.find(a=>a.id===11&&a.nx===-1&&a.w>20),cell=i=>city.fabric.pane(facade,i,0)
const outside=along(cell(4),3,0)
const aim=(n,from,target)=>{
 Object.assign(n,{x:from.x,y:from.y,z:from.z,yaw:Math.atan2(from.x-target.x,from.z-target.z)})
 const eye=from.clone().add(new V(0,1.28,0)),dir=target.clone().sub(eye).normalize()
 const muzzle=eye.clone().addScaledVector(dir,.43),eject=eye.clone().addScaledVector(dir,.19)
 n.model.userData.holdState=()=>({muzzle,eject,id:g.weapon})
 if(n===p){camera.position.copy(eye);camera.lookAt(target)}
}
const act=(id=2)=>{g.weapon=id;g.combat.shoot(id);g.t+=.21;g.combat.update(.21)}
const target=new V(-377.14,1.31,245.335)

const approx=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' ≠ '+b)
check('all exterior shell openings, both directions while loaded and from outside when unloaded',()=>{
 const counts={floors:0,loaded:0,loadedBlocked:0,distant:0,distantBlocked:0}
 for(const b of buildings)for(let f=0;f<b.levels;f++){
  const l=g.space.load(b,f)
  counts.floors++
  if(b.kind==='warehouse')assert.equal(l.room.windows.length,1)
  function probe(sign,phase){
   for(const {pane,bottom,top} of l.room.windows){
    const from=along(pane,.43*sign,l.a.y+(bottom+top)*.5)
    const h=g.strike.trace(from,pane.normal.clone().multiplyScalar(-sign),.89,{focused:true})
    if(h?.pane?.id===pane.id)counts[phase]++
    else{
     // Furniture and vegetation can legitimately be in front of a panel.
     assert(h?.parent===l.room.root||h?.prop,phase+' unexpected contact on '+pane.id)
     counts[phase+'Blocked']++
    }
   }
  }
  probe(1,'loaded');probe(-1,'loaded')
  g.space.unload()
  probe(1,'distant')
 }
 console.log('    ',JSON.stringify(counts))
 assert(counts.floors>900&&counts.loaded>70000&&counts.distant>37000)
 assert.equal(counts.loaded+counts.loadedBlocked,2*(counts.distant+counts.distantBlocked))
})
check('unloaded bank streams through a real facade and a single pane attenuates the contact',()=>{
 assert(!g.space.loaded)
 aim(p,outside,target)
 act()
 assert.equal(g.space.loaded?.b.id,b.id)
 const guard=g.space.loaded.room.people.find(n=>n.job==='guard')
 assert.equal(cell(4).hits,1)
 assert(!cell(4).broken)
 approx(guard.hp,84-44*.88)
 assert(g.strike.visible(p,guard))
 assert(g.strike.visible(guard,p))
 assert(observer(g,p))
})
const lobby=g.space.loaded
const street=actor('cop')
g.people.push(street);scene.add(street.model)
function position(n,q){Object.assign(n,{x:q.x,y:q.y,z:q.z});pose(n,'idle',.01)}
check('interior to exterior, and an already open pane imposes no penalty',()=>{
 g.inside=lobby
 position(street,outside)
 aim(p,along(cell(4),-2,.086),outside.clone().setY(1.24))
 assert.equal(observer(g,p),'police')
 act()
 approx(street.hp,100-44*.88);assert(cell(4).broken)
 act()
 approx(street.hp,100-44*.88-44);assert.equal(cell(4).hits,2)
})
check('an NPC event uses the same opening, attenuation and repeated-hit rule',()=>{
 const glass=cell(3)
 const interior=along(glass,-2,.086)
 position(p,interior);street.hp=100
 aim(street,along(glass,3,0),interior.clone().setY(1.31))
 for(let i=0;i<2;i++){
  assert(g.combat.npc(street,true,10))
  g.combat.update(1/60)
  assert.equal(glass.hits,i+1)
  approx(g.hp,100-(i+1)*10*.88)
 }
 assert(glass.broken)
})
check('opaque jamb occludes both actors and reports, transparent panels do not',()=>{
 const glass=cell(7),interior=along(glass,-2,.086),sidewalk=along(glass,3,0)
 position(p,interior);position(street,sidewalk)
 assert(g.strike.visible(street,p))
 const seam=.5*glass.face.sx
 interior.z+=seam;sidewalk.z+=seam
 position(p,interior)
 aim(street,sidewalk,interior.clone().setY(1.31))
 assert(!g.strike.visible(street,p));assert(!g.strike.visible(p,street))
 assert.notEqual(observer(g,p),'police')
 const before=g.hp
 assert(g.combat.npc(street,true,10));g.combat.update(.02)
 assert.equal(g.hp,before)
 assert(!glass.hits)
})
check('each of two partitions and the sliding door share the facade path in both directions',()=>{
 g.inside=null;street.active=false
 for(const i of [10,11,12]){
  const glass=cell(i),divider=lobby.room.panes[i-10],to=along(glass,-4,.086)
  assert.equal(!!divider.sliding,i===11)
  const from=along(glass,3,0)
  const n=actor('civilian')
  scene.add(n.model);position(n,to);g.people.push(n)
  aim(p,from,to.clone().setY(1.31));act()
  assert.equal(glass.hits,1);assert.equal(divider.hits,1)
  approx(n.hp,100-44*.88**2)
  g.inside=lobby
  position(n,from);aim(p,to,from.clone().setY(1.25));act()
  approx(n.hp,100-88*.88**2)
  assert(glass.broken&&divider.broken)
  n.active=false;g.inside=null
 }
})
check('melee waits for contact, can trigger the witness system and respects three different break thresholds',()=>{
 g.stars=g.heat=0
 for(const [i,id,hits] of [[5,0,3],[6,1,1],[9,4,1]]){
  const glass=cell(i)
  aim(p,along(glass,.86,0),along(glass,-1))
  for(let j=1;j<=hits;j++){
   act(id)
   assert.equal(glass.hits,j)
   assert.equal(!!glass.broken,j===hits)
  }
 }
 assert(g.stars||g.reporting)
})
check('solid interior props behind an opening are still contacted',()=>{
 const s=along(cell(2),3)
 const v=cell(2).normal.clone().negate()
 const seen=new Set()
 let h=g.strike.trace(s,v,40,{seen})
 assert.equal(h.pane?.id,cell(2).id)
 seen.add(h.pane)
 h=g.strike.trace(s,v,40,{seen})
 assert(h&&h.distance>3.2&&!h.pane)
 h.apply(2)
})
check('all three angled ticket panes open into space with a solid back wall',()=>{
 for(const pane of g.pier.panes){
  const s=pane.center.clone().addScaledVector(pane.normal,.82)
  const v=pane.normal.clone().negate()
  const h=g.strike.trace(s,v,4)
  assert.equal(h.pane?.id,pane.id);approx(h.distance,.82)
  const back=g.strike.trace(s,v,4,{seen:new Set([pane])})
  assert.equal(back?.material,'wood');assert(back.distance>3)
 }
})
check('cabin glass contacts from either side share an ID and expose a contact for thrown props',()=>{
 const wheel=g.observation=makeWheel(g.scene,{slab:fallback},g)
 wheel.update(-444,27,g.t,0,0,1)
 let pane
 wheel.visitPanes(q=>pane??=q)
 const query=(side,opts)=>wheel.trace(pane.center.clone().addScaledVector(pane.normal,side*.38),pane.normal.clone().multiplyScalar(-side),.82,opts)
 const a=query(1),b=query(-1)
 assert.equal(a?.contact.pane?.id,pane.id)
 assert.equal(b?.contact.pane?.id,pane.id)
 assert(!query(1,{seen:new Set([pane])}))
 a.apply(2);b.apply(2);assert(pane.broken)
 assert(!query(1))
})
check('exterior, interior and actual windshield contacts form one cabin event',()=>{
 g.space.unload();g.inside=null
 const model=vehicle('sedan',0xff9f1a),c={model,type:'sedan',x:0,z:0,y:0,active:true,damage:0,yaw:0,side:0,speed:0,hit:0,lean:0}
 g.car=c;g.cars.push(c);g.aim=true;g.yaw=g.pitch=0;g.weapon=2
 g.cabin=makeCabin(g);g.cabinState=g.cabin.state;g.cabin.update()
 const parts=model.userData.parts
 parts.cabin=g.cabin.pose
 model.userData.drive(g.t,0,0,0,0,false,0,0,2);model.updateMatrixWorld(true)
 assert(g.cabin.camera(camera))
 const from=g.cabinState().origin
 const actorAt=actor('civilian')
 position(actorAt,new V(from.x,0,-4))
 g.people.push(actorAt);scene.add(actorAt.model)
 act()
 const pane=parts.panes.find(q=>q.tag==='front').state
 assert.equal(pane.hits,1)
 approx(actorAt.hp,100-44*.88)
 act();assert(pane.broken)
 approx(actorAt.hp,100-88*.88)
 g.car=null;g.cars=[];actorAt.active=false
})
check('solid cover candidates hide the actor without standing in a pane',()=>{
 g.space.load(b,0)
 g.solid=(x,z,r)=>Math.abs(x-b.x)<b.d/2+r&&Math.abs(z-b.z)<b.w/2+r
 const n=along(cell(0),2,0),to=along(cell(0),-4,.086)
 assert(g.strike.visible(n,to))
 const s=g.strike.cover(n,to)
 assert(s&&!g.solid(s.x,s.z,.3)&&!g.strike.visible(s,to))
 const line=new V(to.x,to.y+1.28,to.z).sub(new V(s.x,s.y+1.28,s.z))
 const h=g.strike.trace(new V(s.x,s.y+1.28,s.z),line.clone().normalize(),line.length())
 assert(h&&!h.pane)
})
check('a very close hand animation cannot skip the window in either direction',()=>{
 const glass=cell(13)
 for(const i of [1,-1]){
  g.inside=i>0?null:g.space.loaded
  aim(p,along(glass,.28*i,.086),along(glass,-i*3))
  act()
  assert.equal(glass.hits,i===1?1:2)
 }
 g.inside=null
})
check('bus print, phone booth and elevated beach lookout films accept hits on both sides',()=>{
 const {faces}=city.fabric
 const picks=[faces.find(a=>a.flat&&!a.block&&a.h===2.32&&a.nx===1),
  faces.find(a=>a.flat&&!a.block&&a.h===2.33&&a.nz===1),
  faces.find(a=>!a.flat&&!a.block&&a.h===1.04&&a.nx===1)]
 for(const a of picks){
  const pane=city.fabric.pane(a,0,0)
  for(const sign of [1,-1]){
   const from=along(pane,.61*sign,pane.center.y)
   const h=g.strike.trace(from,pane.normal.clone().multiplyScalar(-sign),1)
   assert.equal(h?.pane?.id,pane.id)
   h.apply(2)
  }
  assert(pane.broken)
 }
})
console.log('PASS',count,'window collision and response scenarios')
