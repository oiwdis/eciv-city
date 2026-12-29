// Verify the shipping save initializer and serializer with a private memory
// store. No WebGL renderer or global game object is needed by these checks.
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as T from '../source/three.module.min.js'
import {makeLife,expansionState,launches} from '../source/life.js'
import {makeSaga} from '../source/saga.js'
import {districts,districtAt,land} from '../source/atlas.js'
import {fleet,looks,spec} from '../source/motors.js'
import {makeCity} from '../source/city.js'
import {makePier} from '../source/pier.js'
import {makeActions} from '../source/actions.js'
import {makeSpace} from '../source/space.js'
import {makeDamage} from '../source/damage.js'
import {makeAuto} from '../source/auto.js'
import {makeBanks} from '../source/banks.js'
import {makeStrike} from '../source/strike.js'
import {initWorld,dist} from '../source/world.js'
import {initPlayer,parkData,interact,updatePlayer,nearby} from '../source/play.js'
import {floorData} from '../source/fabric.js'

const stub=new Proxy(function(){return stub},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:stub,set:()=>true})
globalThis.Path2D=class{}
globalThis.document={createElement(){return {getContext(){return stub}}}}
const saveKey='eciv.city.save.1',storage=new Map()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 getItem(k){assert.equal(k,saveKey);return storage.get(k)??null},
 setItem(k,v){assert.equal(k,saveKey);storage.set(k,v)}
}})
const record=()=>JSON.parse(storage.get(saveKey))
const save=data=>storage.set(saveKey,JSON.stringify(data))
const src=new URL('../source/',import.meta.url)
const entry=readFileSync(new URL('main.js',src),'utf8')
const from=entry.indexOf('const scene=new T.Scene()'),to=entry.indexOf('let renderer,ui,studio')
assert.ok(from>0&&to>from,'main.js startup section changed')
const dir=mkdtempSync(join(tmpdir(),'eciv-life-'))
const file=join(dir,'startup.mjs')
// The actual object construction, save method, and default settings all come
// directly from the entry point. Keep browser startup and the render loop out.
const header=[
 entry.slice(entry.indexOf('function equip('),entry.indexOf('function wheelMove(')),
 'import * as T from "'+src+'three.module.min.js"',
 'import {Sound} from "'+src+'audio.js"',
 'import {clamp} from "'+src+'world.js"',
 'import {caps} from "'+src+'play.js"',
 'import {expansionState} from "'+src+'life.js"',
 'import {historyFrom} from "'+src+'crew.js"'
].join('\n')
writeFileSync(file,header+'\n'+entry.slice(from,to)+'\nexport default g\n')
let count=0
async function boot(){return (await import(pathToFileURL(file).href+'?instance='+(++count))).default}
function world(g){
 const fall=new T.Texture()
 g.city=makeCity(g.scene,{assets:{bark:fall,barkN:fall,stucco:fall}},null,true)
 g.pier=makePier(g.scene);g.city.boxes.push(...g.pier.boxes)
 g.damage=makeDamage(g);g.auto=makeAuto(g);g.ragdolls={has(){return false},clear(){}}
 initPlayer(g);initWorld(g)
 g.space=makeSpace(g);g.banks=makeBanks(g,record());g.strike=makeStrike(g)
 g.crew={people:[],mapSet(){}}
 g.actions=makeActions(g)
 g.panel=name=>{g.menu=name};g.request=()=>{}
 g.life=makeLife(g);g.saga=makeSaga(g)
 g.menu='';g.t=5
 return g
}
function controls(g){
 const player=g.player,life=g.life
 function menu(){
  const buttons=[]
  life.panel({W:1360,H:820,c:stub,fit(){},stroke(){},icon(){},hit(){},portrait(){},box(){},txt(){},caps(){},lineText(){},dot(){},
   btn(x,y,w,h,label,fn,right,primary,disabled){buttons.push({label:label.trim(),fn,right,disabled})}
  },()=>{g.menu=''})
  return buttons
 }
 const open=tab=>life.open(tab)
 function item(name){
  const rows=menu(),r=rows.find(o=>o.label===name)||rows.find(o=>o.label.startsWith(name+' '))
  assert.ok(r,'Missing '+name+' in '+rows.map(o=>o.label).join(', '))
  return r
 }
 function choose(name,price){
  const r=item(name),before=g.money
  assert.ok(!r.disabled,name+' is disabled')
  r.fn()
  if(life.confirming){
   assert.equal(g.money,before,'No payment before checkout')
   const review=item('Confirm')
   if(review.disabled){assert.equal(price,0);assert.ok(life.key('Escape'))}
   else review.fn()
   assert.equal(life.confirming,false)
  }
  if(price!==undefined)assert.equal(before-g.money,price,name+' price, feedback '+life.feedback)
 }
 const place=o=>{
  g.car=null;g.space.cancel();g.menu=''
  Object.assign(player,{x:o.x,z:o.z,y:0,dy:0,speed:0,roomBound:false})
  g.actions.refresh()
 }
 const use=label=>{
  g.actions.refresh()
  const n=g.prompt?.n||0
  for(let i=0;i<n&&!g.prompt?.name.includes(label);i++)g.actions.cycle(1)
  assert.ok(g.prompt?.name.includes(label),'Expected "'+label+'" got '+g.prompt?.name)
  g.actions.use()
 }
 return {open,menu,item,choose,place,use}
}
const pass=label=>console.log('PASS',label)
function checkRooftops(g){
 const c=g.cars.find(v=>v.type==='heli'),p=g.player
 const dt=1/60
 function frames(count,...keys){
  g.keys=new Set(keys)
  for(let i=0;i<count;i++){
   g.t+=dt;g.frame++
   updatePlayer(g,dt)
   g.space.update(dt)
  }
 }
 function approach(b,spot,height=10){
  g.space.cancel()
  g.car=c
  Object.assign(c,spot,{y:Math.min(169,floorData(b,b.levels).y+height),yaw:b.yaw,vy:0,speed:0,landedRoof:null})
  frames(1)
 }
 const buildings=g.city.fabric.buildings
 const hangar=buildings.find(b=>b.title==='Sora Hangar 1')
 const roof=floorData(hangar,hangar.levels)
 approach(hangar,roof.world(0,3),.1)
 c.speed=10
 c.vy=-2
 frames(1,'Space')
 assert.match(c.roofHint,/Slow down/)
 assert.ok(c.y>roof.y&&!c.landedRoof)
 for(const spot of [roof.world(roof.w/2-.2,0),roof.world(0,-roof.d/2+2.3),roof.world(roof.w/2-2.5,-roof.d/2+2)]){
  approach(hangar,spot)
  frames(300,'Space')
  assert.ok(c.y>roof.y&&!c.landedRoof)
  interact(g)
  assert.ok(g.car===c&&!g.inside,'no midair exit')
 }
 pass('Helicopter rejects fast approaches, roof edges, stair housing and ventilation equipment')
 for(const b of [hangar,buildings.find(b=>b.site==='skyHome'),buildings.find(b=>b.h===166),
  buildings.find(b=>b.kind==='block'),buildings.find(b=>b.kind==='villa')]){
  const a=floorData(b,b.levels)
  const spot=a.world(0,a.d*.2)
  approach(b,spot)
  frames(330,'Space')
  assert.ok(c.landedRoof===b,b.title+' touchdown')
  assert.equal(c.y,a.y)
  assert.equal(c.vy,0)
  assert.equal(c.damage,0)
  frames(30,'KeyW','KeyD','Space')
  assert.equal(dist(c,spot),0)
  assert.equal(c.yaw,b.yaw)
  interact(g)
  frames(2)
  assert.ok(!g.car&&g.inside?.roof&&g.inside.b===b&&p.model.visible)
  assert.equal(p.y,a.y)
  assert.ok(!g.space.solid(p.x,p.z,.29,p.y+.15))
  const side=a.local(p).x<0?-1:1
  frames(20,side<0?'KeyA':'KeyD')
  assert.ok(dist(p,c)>2.5,'walk away from skids')
  frames(90,side<0?'KeyD':'KeyA')
  assert.ok(dist(p,c)>1.3,'parked helicopter blocks walking')
  if(b===hangar){
   g.actions.travel(0,'lift')
   frames(60)
   assert.equal(g.inside.f,0)
   Object.assign(p,spot)
   nearby(g)
   assert.ok(!g.near,'cannot board from underneath the helicopter')
   g.actions.travel(b.levels,'lift')
   frames(60)
   assert.ok(g.inside.roof)
   Object.assign(p,a.world(-2,a.d*.2))
  }
  interact(g)
  frames(75)
  assert.ok(g.car===c&&!g.inside&&g.flight&&c.landedRoof===b,'reboard on '+b.title)
  frames(45,'ShiftLeft')
  assert.ok(!c.landedRoof&&c.y>a.y+2,'lift off from '+b.title)
 }
 pass('Rooftop landing, walking, elevator return, boarding and takeoff on five buildings')
 approach(hangar,roof.world(0,1))
 frames(330,'Space')
 interact(g)
 assert.ok(g.inside?.roof)
 g.actions.travel(0,'stairs')
 frames(80)
 assert.equal(g.inside.f,0)
 g.space.leave()
 assert.ok(!g.inside)
 g.exp.owned.push('heli')
 assert.ok(g.life.requestVehicle('heli'))
 assert.ok(!c.landedRoof&&!c.roofHint&&c.y===0)
 pass('Stairway to ground level and helicopter redelivery to the airport')
}
try{
 const fresh=await boot()
 assert.deepEqual(fresh.kills,{humans:0,animals:0})
 save({kills:{humans:-1,animals:'42'}})
 assert.deepEqual((await boot()).kills,{humans:0,animals:0})
 assert.deepEqual(fresh.tickets,{count:0,fines:0})
 save({tickets:{count:3,fines:180}})
 assert.deepEqual((await boot()).tickets,{count:3,fines:180})
 save({tickets:{count:-2,fines:'9'}})
 assert.deepEqual((await boot()).tickets,{count:0,fines:0})
 assert.equal(fresh.grade,1);assert.equal(fresh.blood,true);assert.equal(fresh.hero,0)
 assert.equal(fresh.outfit,0);assert.equal(fresh.money,350)
 for(const grade of [0,1,2,3]){save({grade});assert.equal((await boot()).grade,grade)}
 storage.set(saveKey,'{bad');assert.equal((await boot()).grade,1)
 const bad=expansionState({exp:{hero:8,styles:[-1,9],tools:[76,-20],tint:98,owned:['unknown','sedan'],homes:{maris:{equipment:10,car:{id:'invalid'}}}}})
 assert.equal(bad.hero,0);assert.equal(bad.homes.maris.car,null)
 assert.deepEqual(bad.styles,[0,5]);assert.deepEqual(bad.tools,[24,0]);assert.deepEqual(bad.owned,['sedan'])
 pass('Fresh Medium, all four preset IDs, broken save fallback, legacy normalization')
 const old={version:'1.5',played:true,money:15200,bank:410,progress:6,fares:2,outfit:4,blood:false,found:[0,3],station:1,
  garage:{type:'sedan',color:0x453f24},reserve:[0,0,91,92,93,94],clips:[0,0,9,11,4,17],bankCooldowns:{155:Date.now()+60000}}
 save(old)
 const g=world(await boot()),life=g.life,e=g.exp
 assert.deepEqual(g.kills,{humans:0,animals:0})
 g.kills={humans:7,animals:12}
 const {open,menu,item,choose,place,use}=controls(g)
 assert.ok(g.introDone);assert.equal(g.grade,1);assert.equal(g.hero,0)
 assert.ok(e.homes.maris&&e.homes.coralHome);assert.ok(e.mail.length&&e.feed.length)
 assert.deepEqual(e.styles,[4,1]);assert.equal(g.saga.done,0)
 assert.equal(life.homes.length,6);assert.equal(life.services.length,4)
 assert.equal(new Set(life.icons.map(q=>q.bid)).size,10)
 for(const q of life.icons){assert.ok(Number.isInteger(q.bid),q.id);assert.ok(land(q.x,q.z))}
 for(const [id,x,z] of launches){
  const group=g.cars.filter(c=>c.terminal===id)
  assert.equal(group.length,1);assert.equal(dist(group[0],{x,z}),0)
 }
 assert.ok(g.save());assert.ok(record().version>=3)
 for(const k of ['money','bank','garage','progress','fares','reserve','clips','found','blood','station','outfit','bankCooldowns'])assert.deepEqual(record()[k],old[k],k)
 pass('Version 1.5 to current save, old garage and inventory, all properties, shops and launch points')
 const before=g.player.model
 g.stars=1;const orig={x:g.player.x,z:g.player.z};life.travel(7)
 assert.equal(dist(g.player,orig),0)
 g.clearHeat()
 for(const d of districts){
  life.travel(districts.indexOf(d));g.t+=.75;life.update(.016)
  const p=g.player
  assert.equal(districtAt(p.x,p.z).id,d.id)
  assert.ok(dist(p,d)<30&&land(p.x,p.z)&&!g.solid(p.x,p.z,.3),'Unsafe arrival in '+d.id)
  assert.ok(!g.waypoint&&!g.inside)
 }
 g.job={id:1};assert.equal(g.switchHero(1),false);g.job=null
 assert.ok(g.switchHero(1));assert.ok(life.switching);assert.equal(g.hero,0)
 g.t+=.6;assert.ok(life.camera(g.camera));assert.equal(g.hero,1)
 g.t+=.6;assert.ok(life.camera(g.camera));assert.ok(!life.switching)
 assert.notEqual(g.player.model,before);assert.equal(g.outfit,1)
 assert.ok(e.feed[0].text.includes('Isa Marr'))
 pass('Nine clear travel arrivals, pursuit and job locks, hero camera transition and feed reaction')
 open('directory');choose('Duskline Studio')
 const originalCash=g.money,oldStyle=g.outfit
 item('Shell cream').fn()
 assert.ok(life.confirming);assert.equal(g.money,originalCash);assert.equal(g.outfit,oldStyle)
 const stale=item('Confirm').fn
 assert.ok(life.key('Escape'));stale()
 assert.ok(!life.confirming);assert.equal(g.money,originalCash);assert.equal(g.outfit,oldStyle)
 assert.ok(life.key('Escape'));assert.equal(life.tab,'directory')
 pass('Checkout preview and cancellation preserve balance and style, stale confirmation ignored, nested back returns to directory')
 choose('Duskline Studio');choose('Shell cream',15)
 for(const name of ['Hat','Glasses','Tattoo','Haircut'])choose(name,12)
 assert.equal(g.outfit,3);assert.equal(item('Shell cream').right,'Worn')
 for(const k of Object.keys(looks)){assert.equal(e.looks[1][k],1);assert.equal(e.looks[0][k],0)}
 assert.ok(g.switchHero(0,true));assert.equal(g.outfit,4)
 assert.ok(g.switchHero(1,true));assert.equal(g.outfit,3)
 open('food');g.hp=40
 choose('Cold guava',4);assert.equal(g.hp,55);choose('Sunset plate',16);assert.equal(g.hp,100);assert.ok(item('Cold guava').disabled)
 assert.ok(life.stands.length)
 const cart=life.stands[0]
 cart.clerk.down=-.32 // The real actor timer keeps counting below zero after recovery.
 place(cart);g.hp=22;const lunch=g.money;use('Buy lunch')
 assert.equal(g.hp,54);assert.equal(lunch-g.money,8)
 pass('Separate outfits and all four style slots, meal prices, healing cap and vendor through E')
 open('directory');choose('Bank balance')
 const atm=g.waypoint
 assert.equal(atm.label,'Cash point')
 place(atm)
 const cash=g.money,bank=g.bank
 use('Deposit $50');assert.equal(g.money,cash-50);assert.equal(g.bank,bank+50)
 use('Withdraw $50');assert.equal(g.money,cash);assert.equal(g.bank,bank)
 use('Deposit $50');assert.equal(record().bank,bank+50)
 const low=g.money;g.money=7;use('Deposit $50');assert.equal(g.money,7);assert.equal(g.bank,bank+50);g.money=low
 const funds=g.bank;g.bank=17;use('Withdraw $50');assert.equal(g.bank,17);assert.equal(g.money,low);g.bank=funds
 const selectContact=name=>life.route(life.contacts().find(q=>q.name===name))
 assert(!life.contacts().some(o=>o.name==='Juno Frost'))
 selectContact('Mina Voss');assert.match(g.waypoint.label,/Mina Voss/)
 g.saga.data.chapter=1
 selectContact('Juno Frost')
 const contact=g.saga.stories[1]
 assert.deepEqual([g.waypoint.x,g.waypoint.z],[contact.x,contact.z])
 assert(g.waypoint.label.includes(contact.title))
 g.saga.data.chapter=0
 selectContact('Mina Voss')
 pass('Nearest ATM, deposit, withdrawal, insufficient funds guard, contact GPS routing')
 g.menu='';g.armor=12;g.device=2;life.useTool()
 assert.equal(g.armor,40);assert.equal(e.tools[1],4);life.useTool();assert.equal(e.tools[1],4)
 open('kit');choose('Aegis',24);choose('Resonance module',79);choose('Prism attachment',9)
 assert.equal(e.tools[1],10);assert.equal(e.tint,1);assert.ok(item('Resonance module').disabled)
 g.t+=1;g.menu='';life.useTool();assert.equal(g.armor,88)
 g.t+=1;g.armor=100;life.useTool();assert.equal(e.tools[1],9)
 place({x:0,z:0});const n=g.makeContact(undefined,0,1)
 Object.assign(n,{active:true,x:0,z:1,hp:90,panic:0,down:0})
 g.device=1;g.t+=1;life.useTool()
 assert.ok(n.down>0);assert.equal(e.tools[0],4);g.clearHeat();n.active=false
 open('kit')
 for(let i=0;i<3;i++)choose('Aegis',24)
 assert.equal(e.tools[1],24);assert.ok(item('Aegis').disabled)
 choose('Ammo pack',28)
 assert.deepEqual(g.reserve,[0,0,115,116,117,118])
 pass('Devices, cooldown, refill, upgraded effect, charge cap, prism and reserve purchase')
 open('directory');choose('Sundial Realty')
 const h=life.homes.find(o=>o.id==='cypressHome')
 choose(h.name);const prior=g.money
 g.money=10;choose('Buy property',0);assert.ok(!e.homes[h.id]);g.money=prior
 choose('Buy property',h.price)
 assert.ok(e.homes[h.id]);assert.ok(item('Save game').disabled)
 place(h);assert.equal(life.house().id,h.id);use('Manage '+h.name)
 choose('Save game',0)
 const stored=g.reserve.slice()
 g.weapon=3;g.device=0;choose('Stash equipment',0)
 assert.deepEqual(e.homes[h.id].stash,stored);assert.equal(g.weapon,0);assert.ok(g.reserve.every(v=>v===0))
 assert.equal(record().exp.homes[h.id].put,true)
 assert.equal(life.locker(3)?.id,h.id);assert.equal(life.locker(4),undefined)
 assert.equal(record().exp.homes[h.id].held,true)
 pass('Property purchase, proximity lock, home save, inventory moved to home storage')
 open('fleet')
 const seen=new Set()
 for(let k=0;k<Math.ceil(fleet.length/8);k++){
  for(const r of menu())if(fleet.some(v=>v.name===r.label))seen.add(r.label)
  choose('Next')
 }
 assert.equal(seen.size,fleet.length);assert.ok(fleet.length>=40)
 assert.equal(life.requestVehicle('pip'),false,'No free unowned deliveries')
 const model=spec('pip')
 choose(model.name,model.price);assert.ok(e.owned.includes('pip'))
 let c=g.cars.find(v=>v.personal&&v.id==='pip')
 assert.ok(c?.active);assert.equal(c.color,model.color)
 open('fleet');choose(model.name,0)
 assert.equal(g.cars.filter(v=>v.personal&&v.active&&v.id==='pip').length,1)
 g.car=c
 assert.equal(g.switchHero(0),false)
 open('garage')
 c.speed=3;choose('Wheels',0);assert.ok(!c.mods?.wheels)
 c.speed=0;g.stars=2;g.heat=1.9;c.damage=.45
 choose('Blue hour',38);assert.equal(g.stars,0);assert.equal(c.damage,0);assert.equal(c.color,0x396898)
 choose('Wheels',32);assert.equal(c.mods.wheels,1)
 for(let i=1;i<=3;i++){choose('Engine upgrade',66);assert.equal(c.mods.engine,i)}
 assert.ok(item('Engine upgrade').disabled)
 open('homes');choose(h.name);choose('Store nearby vehicle',0)
 const parked=parkData(c)
 assert.deepEqual(e.homes[h.id].car,parked)
 assert.equal(parked.id,'pip')
 assert.deepEqual(record().garage,parked);g.car=null
 pass('All vehicle listings, exact model, free redelivery, motion lock, paint, wheels, three engine stages and home garage')
 g.t+=1;g.menu='';g.stars=3;life.update(.02);assert.ok(e.feed.some(m=>m.text.includes('3-star')))
 g.clearHeat();g.t+=1;life.update(.02);assert.ok(e.feed.some(m=>m.text.includes('Patrols return')))
 for(let i=0;i<28;i++)g.post('Mina Voss','Testing '+i,true)
 const witness=g.post('Vale Rell','Caught this near the pier.')
 witness.photo='cGhvdG8='
 assert.equal(e.feed[0],witness)
 assert.equal(e.mail.length,18)
 assert.ok(g.save())
 const saved=record(),loaded=world(await boot()),again=controls(loaded)
 assert.deepEqual(loaded.kills,{humans:7,animals:12})
 for(const k of ['hero','styles','looks','feed','mail','owned','tools','enhanced','tint','afterlight'])assert.deepEqual(loaded.exp[k],saved.exp[k],k)
 for(const k of ['grade','bank','money','reserve','garage','outfit','clips','progress','blood'])assert.deepEqual(loaded[k],saved[k],k)
 assert.equal(loaded.hero,1);assert.equal(loaded.outfit,3)
 assert.deepEqual(loaded.exp.homes[h.id].car,parked)
 assert.deepEqual(loaded.exp.homes[h.id].stash,stored)
 assert.equal(loaded.life.locker(3)?.id,h.id)
 again.place(h);again.use('Manage '+h.name)
 again.choose('Retrieve equipment',0)
 assert.equal(loaded.weapon,3);assert.deepEqual(loaded.reserve,stored)
 assert.equal(loaded.life.locker(3),undefined)
 assert.equal(loaded.exp.homes[h.id].put,false)
 again.choose('Stash equipment',0)
 loaded.life.replaceSlot(3)
 assert.equal(loaded.life.locker(3),undefined)
 loaded.reserve[2]=999;again.choose('Retrieve equipment',0)
 assert.equal(loaded.reserve[2],1000)
 assert.equal(loaded.exp.homes[h.id].stash[2],stored[2]-1);assert.ok(loaded.exp.homes[h.id].put)
 loaded.reserve[2]=1;again.choose('Retrieve equipment',0);assert.deepEqual(loaded.reserve,stored)
 again.choose('Retrieve stored car',0)
 const returned=loaded.cars.find(v=>v.personal&&v.id==='pip')
 assert.ok(returned?.active);assert.deepEqual(parkData(returned),parked)
 assert.deepEqual([...storage.keys()],[saveKey])
 pass('Exact save key, feed and mail bounds, reload into second world, stored car and inventory retrieval')
 checkRooftops(loaded)
}finally{
 unlinkSync(file);rmdirSync(dir)
}

