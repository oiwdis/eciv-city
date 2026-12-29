import {makeCabin,hasCabin} from './cabin.js'
import {makeToss} from './toss.js'
import {trimBoom} from './boom.js'
import {loadAvatars,avatarWeather} from './avatars.js'
import {cameraTools} from './camera.js'
import {makeRagdolls} from './ragdoll.js'
import {makeCombat} from './combat.js'
import {beginCars} from './contacts.js'
import {makeAuto} from './auto.js'
import {makeSpace} from './space.js'
import {warmRoomArt} from './roomArt.js'
import {makeStrike} from './strike.js'
import {makeDamage} from './damage.js'
import {makeActions} from './actions.js'
import {makeLabels} from './labels.js'
import {makeWheel} from './wheel.js'
import {makePier} from './pier.js'
import * as T from './three.module.min.js'
import {loadScans,props,startMips,refine} from './scans.js'
import {makeSignals} from './signals.js'
import {makeCity} from './city.js'
import {createLibrary} from './library.js'
import {makeAir} from './air.js'
import {makeWildlife} from './wildlife.js'
import {witnessCamera} from './witness-camera.js'
import {Sound,stations} from './audio.js'
import {display} from './display.js'
import {lighting} from './light.js'
import {effects} from './effects.js'
import {interfaceLayer} from './ui.js'
import {initWorld,updateWorld,clamp,mix,dist,cos,sin,abs,max,min,hypot,PI,random} from './world.js'
import {initPlayer,updatePlayer,interact,useSite,reload,cover,jump,caps} from './play.js'
import {updateJob} from './jobs.js'
import {makeCrew,historyFrom} from './crew.js'
import {makeBanks,branches} from './banks.js'

const canvas=document.getElementById('world'),hud=document.getElementById('hud'),boot=document.getElementById('boot')
import {makeLife,expansionState} from './life.js'
import {makeSaga} from './saga.js'
import {districtAt} from './atlas.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.09,1200),V=T.Vector3
const key='eciv.city.save.1',sound=new Sound(),keys=new Set()
let saved
try{saved=JSON.parse(localStorage.getItem(key))}catch{}
const ammo=(key,initial)=>initial.map((v,i)=>{
 const n=saved?.[key]?.[i]
 return Number.isSafeInteger(n)&&n>=0&&n<=(key==='clips'?caps[i]:1000)?n:v
})
let reloading=false
const options=['grade','scale','upscale','volume','station','blood','sensitivity','uiScale','colorblind','subtitleScale','idleFade','reduceMotion','invertY']
const exp=expansionState(saved)
const count=value=>Number.isSafeInteger(value)&&value>=0?value:0
const g={exp,hero:exp.hero,device:0,switchWheel:false,
 kills:{humans:count(saved?.kills?.humans),animals:count(saved?.kills?.animals)},
 tickets:{count:count(saved?.tickets?.count),fines:count(saved?.tickets?.fines)},
 uiScale:clamp(Number(saved?.uiScale)||1,.8,1.3),subtitleScale:[1,1.2,1.4].includes(saved?.subtitleScale)?saved.subtitleScale:1,
 colorblind:!!saved?.colorblind,idleFade:saved?.idleFade!==false,reduceMotion:!!saved?.reduceMotion,invertY:!!saved?.invertY,
 reloadWorld(mode){
  try{
   const current=JSON.parse(localStorage.getItem(key)||'{}')||{}
   if(mode==='new'){
    const settings=Object.fromEntries(options.map(k=>[k,g[k]]))
    localStorage.setItem(key,JSON.stringify({...settings,startOnce:true}))
   }else if(mode==='load'&&current.played)localStorage.setItem(key,JSON.stringify({...current,startOnce:true}))
   else if(mode!=='quit')return false
   reloading=true;location.reload();return true
  }catch{return false}
 },
 scene,camera,sound,keys,player:{x:-392,z:152,y:0,yaw:.06,dy:0,time:0,speed:0},
 cars:[],people:[],car:null,entry:null,job:null,waypoint:null,death:null,
 menu:'title',startedAt:0,t:0,frame:0,hour:16.12,weather:0,wet:0,flash:0,forecast:0,change:110,night:0,
 spin:0,bank:saved?.bank||0,fares:saved?.fares||0,hp:100,armor:45,heat:0,stars:0,bust:0,seen:0,search:0,since:0,dispatch:0,get radius(){return 51+this.stars*13},
 actionTime:0,hitTime:0,delay:0,muzzle:0,confirm:0,weapon:0,choice:0,wheel:false,
 clips:ammo('clips',caps),reserve:ammo('reserve',[0,0,90,180,30,180]),reload:0,fire:false,aim:false,danger:-100,lastShot:-100,
 pitch:.131,yaw:.165,shake:0,look:-10,foot:0,cut:0,injured:-20,
 hasSave:!!saved?.played,...historyFrom(saved),money:saved?.money??350,outfit:exp.styles[exp.hero],garage:saved?.garage||null,
 jumps:saved?.jumps||[],found:saved?.found||[],station:Number.isInteger(saved?.station)?clamp(saved.station,0,3):1,grade:Number.isInteger(saved?.grade)?clamp(saved.grade,0,3):1,scale:clamp(Number(saved?.scale)||1,.55,1.25),upscale:!!saved?.upscale,blood:saved?.blood!==false,volume:Number.isFinite(saved?.volume)?clamp(saved.volume,0,100):75,sensitivity:Number.isFinite(saved?.sensitivity)?clamp(Math.round(saved.sensitivity),1,5):3,
 notify(s,duration=3){if(g.message!==s||g.msgUntil<g.t)g.sound.fx('notice',.62);g.message=s;g.msgUntil=g.t+duration},
 save(){
  try{
   exp.styles[g.hero]=g.outfit
   const data={played:g.hasSave,exp,version:3,completed:g.completed,introDone:g.introDone,bankCooldowns:g.banks?.cooldowns||saved?.bankCooldowns||{}}
   for(const k of ['progress','bank','money','clips','reserve','outfit','garage','found','jumps','fares','kills','tickets',...options])data[k]=g[k]
   localStorage.setItem(key,JSON.stringify(data));return true
  }catch{g.notify('Local saving unavailable');return false}
 },
 project:(x,y,z)=>new V(x,y,z).project(camera),
 equip,invalidate(){paint=true},
 resize(){renderer.resize(g.grade,g);ui.resize();paint=true},
 request(){
  if(!document.pointerLockElement&&hud.requestPointerLock){
   try{hud.requestPointerLock()?.catch(()=>{})}catch{}
  }
 },
 start(){
  g.hour=16.12;g.snap=true;g.startedAt=g.t;g.hasSave=true;g.menu='';g.request();keys.clear();g.crew.start();refine();g.save();cameraUpdate(.1,true)
 }
}
let renderer,ui,studio
let captureWitness
const loaderProgress=boot.querySelector('progress'),amount=document.querySelector('#amount')
const tips=['Open the city map with N to set a route or fast travel.','Press L for Afterlight. Your first stop is the Sunwash promenade.','Hold V to choose a courier. Tap V to switch quickly.','Visit your apartment to stash equipment and store a car.']
const loadTip=document.querySelector('#travelTip')
if(loadTip)loadTip.textContent=tips[Math.floor(Date.now()/1000)%tips.length]
function meter(){
 if(!boot.isConnected)return
 if(amount)amount.value=Math.round(loaderProgress.value*100)+'%'
 requestAnimationFrame(meter)
}
meter()
async function setup(){
 renderer=lighting(canvas,scene,camera);startMips(renderer)
 captureWitness=witnessCamera(renderer.renderer)
 const label=boot.querySelector('span'),bar=boot.querySelector('progress')
 const scans=await loadScans(renderer,(n,total)=>{
  label.textContent=n<5?'Lighting the coast':n<12?'Paving the streets':'Fitting street details'
  bar.value=.42*n/total
 })
 g.assets=scans.assets;renderer.setSky(scans.assets)
 renderer.present(await display(canvas))
 label.textContent='Outfitting the neighborhood'
 await loadAvatars(renderer,(n,total)=>{bar.value=.42+.26*n/total})
 label.textContent='Planting the boulevards'
 g.library=await createLibrary(renderer,(n,total)=>{bar.value=.68+.18*n/total},scans.assets)
 label.textContent='Building the city';bar.value=.88
 await new Promise(ok=>requestAnimationFrame(ok))
 warmRoomArt(renderer)
 g.props=props(scene,scans.assets);g.signals=makeSignals(scene)
 g.city=makeCity(scene,scans,g.library,true)
 g.observation=makeWheel(scene,scans.assets,g)
 g.pier=makePier(scene)
 g.city.boxes.push(...g.observation.boxes,...g.pier.boxes)
 g.air=makeAir(scene);g.fx=effects(scene)
 ui=interfaceLayer(g,hud);g.panel=ui.open;g.resize()
 label.textContent='Opening the boulevard';bar.value=.95
 await new Promise(ok=>requestAnimationFrame(ok))
 g.damage=makeDamage(g);g.auto=makeAuto(g)
 initPlayer(g);initWorld(g);g.ragdolls=makeRagdolls(g);g.combat=makeCombat(g)
 g.space=makeSpace(g);g.banks=makeBanks(g,saved);g.crew=makeCrew(g,branches)
 g.cabin=makeCabin(g);g.cabinState=g.cabin.state;g.toss=makeToss(g)
 g.strike=makeStrike(g);g.actions=makeActions(g);g.labels=makeLabels(g)
 studio=cameraTools(g,hud,renderer.renderer,render);g.closePhoto=studio.close;g.openPhoto=studio.open
 g.life=makeLife(g);g.saga=makeSaga(g)
 g.wildlife=makeWildlife(g)
 sound.volume(g.volume/100)
}
function weather(dt){
 g.hour=(g.hour+dt/60)%24
 if(g.t>=g.change){
  const forecast=random()
  g.forecast=g.forecast>.68?0:forecast<.42?1:forecast<.8?.46:0
  g.cyclone=g.forecast===1&&forecast<.111
  g.change=g.t+65+random()*90
 }
 g.weather=mix(g.weather,g.forecast,.125*dt)
 g.wet=clamp(g.wet+dt*(g.weather>.68?.12:-.012))
 if(g.weather>.85&&random()<(g.cyclone?.25:.078)*dt){g.flash=.33;sound.fx('thunder')}
}
function cameraUpdate(dt,snap=false){
 if(g.saga?.camera(camera)||g.life?.camera(camera)||g.cabin.camera(camera)||g.actions.camera(camera))return
 const transit=g.travel?.mode==='dive'&&g.travel.pane||g.breachCamera
 if(transit)snap=true
 if(g.snap){snap=true;g.snap=false}
 const p=g.player,car=g.car,title=g.menu==='title'
 const aim=g.aim&&!car,cp=cos(g.pitch),sp=sin(g.pitch),cy=cos(g.yaw),sy=sin(g.yaw)
 const gap=g.inside?(aim?1.34:car?5.66:3.31):car?(car.type==='plane'||car.type==='heli'?16.5:car.type==='boat'||car.type==='airboat'?9.15:car.type==='bike'?5.9:7.43)+abs(car.speed)*.029:aim?1.76:4.58
 const offset=car?0:aim?.70:.37
 const lift=g.travel?.lift??(g.swim?.79:car?1.74:aim?1.50:g.crouch||g.cover?1.12:1.61)
 const solid=transit?g.space.boom:g.inside?g.space.solid:g.solid,base=g.inside?.a.y||0
 const floor=transit?.22:base+.22,ceiling=!transit&&g.inside&&!g.inside.roof?base+g.inside.a.ceiling-.19:Infinity
 const eye=new V(p.x,clamp(p.y+lift,floor,ceiling),p.z)
 const target=trimBoom(eye,new V(p.x+offset*cy,eye.y,p.z-offset*sy),solid,floor,ceiling)
 const back=new V(sy*cp,sp,cy*cp),at=target.clone().addScaledVector(back,gap)
 trimBoom(target,at,solid,floor,ceiling)
 if(title){
  // A continuous elliptical dolly above the beachfront and hotel line.
  const a=g.reduceMotion?0:g.t*.039
  g.hour=17.82-.22*(1-cos(a))
  at.set(-425+19*sin(a),18+17*(1-cos(a))*.5,130-46*sin(a))
  target.set(-473+76*(1-cos(a)),6,24-20*sin(a))
 }else if(g.cut>0&&!car&&!g.aim){
  at.addScaledVector(new V(cy,.17,-sy),.94*g.cut)
 }
 at.y=max(.34,at.y)
 if(!title&&!aim&&!car&&!g.death&&g.cut<=0){
  const phase=g.t,walk=clamp(abs(p.speed||0)/4.8)
  const sway=.009*sin(phase*1.48)+walk*.019*sin(phase*7.15)
  at.x+=cy*sway;at.z-=sy*sway
  at.y+=.009*sin(phase*2.08)+.013*walk*sin(phase*14.3+.6)
 }
 const clipped=!title&&solid(camera.position.x,camera.position.z,.09,camera.position.y)
 const t=snap||title||g.aim||clipped||at.distanceToSquared(target)<gap*gap*.92?1:1-Math.exp(-dt*(car?12:19))
 camera.position.lerp(at,t)
 if(!title)trimBoom(eye,camera.position,solid,floor,ceiling)
 if(title)camera.lookAt(target)
 else camera.rotation.set(-g.pitch+(random()-.5)*g.shake*.105,g.yaw+(random()-.5)*g.shake*.105,0,'YXZ')
 camera.fov=mix(camera.fov,title?59:aim?48:car?62+min(10,abs(car.speed)*.23):62,snap?1:dt*10)
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function logic(dt){
 const title=g.menu==='title'
 g.t+=dt;g.frame++;beginCars(g)
 if(!title){
  weather(dt)
  if(keys.has('ArrowLeft'))g.yaw+=dt*1.95
  if(keys.has('ArrowRight'))g.yaw-=dt*1.95
  if(!g.saga?.cinematic&&!g.life?.switching)updatePlayer(g,dt)
 }else if(!g.car)updatePlayer(g,dt)
 if(!title&&!g.death)updateJob(g,dt)
 g.space.update(dt);updateWorld(g,dt);g.combat.update(dt);g.ragdolls.update(dt);g.strike.update(dt);g.toss.update(dt);g.damage.update(dt)
 if(!title)g.wildlife.update(dt)
 if(!title){g.banks.update(dt);g.crew.update(dt);g.saga?.update(dt);g.life?.update(dt)}
 g.actions.refresh()
 if(!title&&!g.death){
  if(g.waypoint&&!g.job&&!g.guide&&dist(g.player,g.waypoint)<(g.waypoint.contact!=null?1.65:6)){g.notify('Waypoint reached');g.waypoint=null}
 }
 g.fx.update(dt,g.t)
}
function render(){
 const p=g.photo?camera.position:g.player,detail=min(2,g.grade)
 avatarWeather(g.wet);renderer.update(g)
 g.space.loaded?.room.refreshLighting?.()
 g.city.update(p.x,p.z,g.t,g.night,g.wet,detail,g.sun,g.weather)
 g.pier.update(p.x,p.z,g.t,g.night,g.wet,detail)
 g.labels(p.x,p.z,g.t,g.night)
 g.observation.update(p.x,p.z,g.t+g.spin,g.night,g.wet,detail)
 g.signals.update(p.x,p.z,g.t,g.night,g.wet,detail)
 g.props(p.x,p.z)
 g.air.update(p.x,p.z,g.t,g.night,g.weather,detail)
 g.wildlife.draw()
 // When the boom is folded into the avatar, hide it for that draw only.
 const actor=g.player.model,shown=actor.visible
 if(shown&&!g.car&&!g.menu&&!g.death&&hypot(camera.position.x-p.x,camera.position.z-p.z)<.51)actor.visible=false
 // A seated face is behind the lens when looking ahead but the side view
 // intersects the driver's eyes. Collapse that bone only during this draw.
 const head=g.aim&&g.cabin.pose&&g.car?.model.userData.parts.interior?.driver.figure?.userData.rig.head
 if(head)head.scale.setScalar(.001)
 renderer.draw(g)
 if(head)head.scale.setScalar(1)
 actor.visible=shown
 if(g.streetPhoto)captureWitness(g).catch(()=>{}) // Keep the text post if readback fails.
}
let last=0,paint=true
function frame(now){
 const dt=last?clamp((now-last)/1000,0,.085):1/60
 last=now
 const playing=!g.menu||g.menu==='title'
 if(playing){
  let left=g.wheel||g.switchWheel?dt*.09:dt
  while(left>.000001){const h=min(left,1/40);logic(h);left-=h}
  cameraUpdate(dt);render()
 }else if(g.photo)studio.tick(dt)
 else if(paint){render();paint=false}
 let passing=0
 if(playing&&!g.inside)for(const c of g.cars){
  if(!c.active||c===g.car||!c.traffic||abs(c.x-g.player.x)>35||abs(c.z-g.player.z)>35)continue
  passing=max(passing,clamp((34-dist(c,g.player))/32)**2*clamp(abs(c.speed)/13))
 }
 sound.update(dt,{district:districtAt(g.player.x,g.player.z).id,cyclone:g.cyclone,passing,street:clamp((g.player.x+467)/96),wet:g.wet,room:g.inside&&!g.inside.roof?g.inside.a.type:null,speed:g.car?.speed||0,vehicle:g.car?.type||null,siren:g.siren||0,storm:g.weather,station:g.station,paused:!!g.menu,beach:clamp((-g.player.x-280)/170),night:g.night,helicopter:g.heli.visible?clamp(1-dist(g.heli.position,g.player)/170):0})
 ui.pad();ui.draw()
 if(boot.isConnected)boot.remove()
 requestAnimationFrame(frame)
}
function equip(w){
 const home=g.life?.locker(w)
 if(home){g.notify('Stored at '+home.name);return}
 if(g.weapon===w&&!g.device)return
 g.device=w>=6?w-5:0;g.weapon=g.device?0:w;g.reload=0;g.actionTime=0;g.tap=false;sound.fx('click')}
function wheelMove(dx,dy){
 g.wx=clamp(g.wx+dx,-190,190);g.wy=clamp(g.wy+dy,-190,190)
 if(hypot(g.wx,g.wy)>14)g.choice=(Math.round((Math.atan2(g.wy,g.wx)+PI/2)/(PI/4))+8)%8
}
function pause(){if(!g.menu){g.wheel=g.switchWheel=false;g.tap=g.fire=g.aim=false;ui.open('pause')}}
function input(){
 // A native cursor recenter on capture can report a full-window movement.
 let capturedAt=-Infinity
 addEventListener('resize',()=>{g.resize();paint=true})
 addEventListener('blur',()=>{ui.release();keys.clear();pause()})
 addEventListener('pagehide',()=>{if(!reloading)g.save()})
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement)capturedAt=performance.now()
  else if(!g.menu&&!g.arcade&&!g.lift&&document.hasFocus()&&performance.now()-capturedAt>180)pause()
 })
 addEventListener('contextmenu',e=>e.preventDefault())
 hud.addEventListener('mousedown',e=>{
  sound.start()
  if(g.menu){if(e.button===0)ui.click(e);paint=true;return}
  if(g.lift||g.arcade){ui.click(e);return}
  if(g.wheel||g.switchWheel){if(g.wheel){g.wheel=false;equip(g.choice)}else{g.switchWheel=false;g.switchHero(g.pickHero)}return}
  if(g.saga?.cinematic||g.life?.switching||g.swim||g.flight||g.wheel||g.loot||g.rest||g.travel||g.ride||g.lift||g.arcade||g.death||g.ragdolls.has(g.player))return
  if(!document.pointerLockElement)g.request()
  if(g.entry||g.car&&!hasCabin(g))return
  if(!g.car&&g.device){if(e.button===0)g.life.useTool();return}
  if(g.car&&(e.button===0||e.button===2)&&g.weapon<2)equip(2)
  if(e.button===0){g.fire=true;g.tap=true}
  if(e.button===2){
   if(g.car){g.pitch=.021;g.look=g.t}
   g.aim=true
  }
 })
 addEventListener('mouseup',e=>{if(ui.release())paint=true;if(e.button===0)g.fire=false;if(e.button===2)g.aim=false})
 addEventListener('mousemove',e=>{
  if(g.photo){studio.move(e);ui.move(e);return}
  if(g.menu){ui.move(e);return}
  if(g.lift||g.arcade){ui.move(e);return}
  if(g.switchWheel){if(Math.abs(e.movementX)>1)g.pickHero=e.movementX>0?1:0;return}
  if(g.wheel){wheelMove(e.movementX,e.movementY);return}
  if(!document.pointerLockElement&&!e.buttons)return
  if(performance.now()-capturedAt<150&&Math.hypot(e.movementX,e.movementY)>90)return
  const rate=g.sensitivity*.00083*(g.aim?.6:1)
  g.look=g.t;g.yaw-=e.movementX*rate;g.pitch=clamp(g.pitch+e.movementY*rate*(g.invertY?-1:1),g.ride?-1.22:-.82,g.ride?1.33:1.13)
 })
 addEventListener('wheel',e=>{if(g.menu&&!g.photo){e.preventDefault();ui.scroll(e.deltaY<0?-1:1);return}if(!g.menu&&(g.lift||g.prompt?.n>1)){e.preventDefault();if(!g.scrollAt||g.t-g.scrollAt>.16){g.scrollAt=g.t;g.actions.cycle(e.deltaY>0?1:-1)}}},{passive:false})
 addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const code=e.code
  if(g.photo){if(!e.repeat)studio.key(e);return}
  if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code))e.preventDefault()
  if(e.repeat)return
  sound.start()
  if(g.menu){if(['Space','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(code))e.preventDefault();ui.key(code,e.shiftKey);paint=true;return}
  if(g.death){if(['Enter','Space','Escape','KeyE'].includes(code))g.death.left=0;return}
  if(g.switchWheel||g.wheel){
   if(code==='Escape'){g.wheel=g.switchWheel=false;return}
   const dir=['KeyA','ArrowLeft','ArrowUp'].includes(code)?-1:['KeyD','ArrowRight','ArrowDown'].includes(code)?1:0
   if(g.switchWheel){if(dir)g.pickHero=dir>0?1:0;if(code==='Enter'){g.switchWheel=false;g.switchHero(g.pickHero)}return}
   if(dir)g.choice=(g.choice+8+dir)%8
   if(code==='Enter'||/^Digit[1-8]$/.test(code)){g.wheel=false;equip(code==='Enter'?g.choice:+code.slice(5)-1)}
   return
  }
  if(g.saga?.cinematic){g.saga.skip();return}
  if(g.life?.switching)return
  keys.add(code)
  if(!g.death&&!g.entry&&!g.ragdolls.has(g.player)&&g.actions.handle(code))return
  if(code==='KeyK'&&g.guide){g.crew.finishIntro();return}
  if(code==='KeyP'){studio.open();return}
  if(code==='Escape'){pause();return}
  if(g.death||g.entry||g.ragdolls.has(g.player))return
  if(code==='KeyV'){g.pickHero=1-g.hero;g.switchWheel=true;g.fire=g.aim=false;return}
  if(code==='KeyL')return g.saga.open()
  if(code==='KeyU')return g.life.open('directory')
  if(code==='KeyN')return ui.open('map')
  if(code==='KeyM'||code==='ArrowUp'||code==='KeyJ'){g.wheel=false;ui.open(code==='KeyJ'?'jobs':'phone');return}
  if(code==='KeyF'){interact(g);return}
  if(g.swim||g.flight)return
  if(code==='KeyG'){g.toss.release();return}
  if(g.car){
   if(hasCabin(g)){
    if(/^Digit[3-6]$/.test(code))equip(g.choice=Number(code.slice(5))-1)
    if(code==='KeyR')reload(g)
   }
   if(code==='KeyH')sound.fx('horn')
   if(code==='KeyT'){g.station=(g.station+1)%4;g.notify('Radio  ·  '+stations[g.station]);g.save()}
   return
  }
  if(code==='KeyC'){g.crouch=!g.crouch;g.cover=false}
  if(code==='KeyQ')cover(g)
  if(code==='Space')jump(g)
  if(code==='KeyR')reload(g)
  if(code==='Tab'){g.wheel=true;g.wx=g.wy=0;g.choice=g.device?g.device+5:g.weapon;g.fire=false}
  if(/^Digit[1-8]$/.test(code)){g.choice=Number(code.slice(5))-1;equip(g.choice)}
 })
 addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(e.code==='KeyV'&&g.switchWheel){g.switchWheel=false;g.switchHero(g.pickHero)}
  if(e.code==='Tab'&&g.wheel){g.wheel=false;equip(g.choice)}
 })
}
async function prepareDisplay(){
 const label=boot.querySelector('span'),bar=boot.querySelector('progress')
 const original=g.grade,scale=g.scale
 const turn=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const webkit=navigator.vendor?.includes('Apple')&&/AppleWebKit/.test(navigator.userAgent)
 if(webkit){
  // The two sun layouts produce different shader programs. Compile and draw
  // both behind the loader, including the shadow and full-screen passes.
  // A reduced viewport avoids allocating an extra full-size set of targets.
  const levels=original>=2?[1,original]:[2,original]
  for(const [i,grade] of levels.entries()){
   label.textContent=i?'Preparing the waterfront':'Warming the light and shadow passes'
   bar.value=.955+i*.026
   await turn()
   g.grade=grade;g.scale=i?scale:.36
   renderer.resize(grade,g);cameraUpdate(0,true)
   renderer.update(g)
   const webgl=renderer.renderer
   if(webgl.extensions.has('KHR_parallel_shader_compile')){
    // Share existing meshes with the compile list without changing parents.
    const batch=new T.Group()
    scene.traverseVisible(o=>{if(o.isMesh||o.isPoints||o.isLine)batch.children.push(o)})
    await webgl.compileAsync(batch,camera,scene)
   }
   render();await turn()
  }
 }else{
  label.textContent='Lighting the boulevard';bar.value=.976
  await turn()
  render()
 }
 bar.value=1
 await turn()
}
setup().then(async()=>{
 logic(1/60);cameraUpdate(1,true);await prepareDisplay();input();if(saved?.startOnce)g.start();requestAnimationFrame(frame)
}).catch(error=>{
 boot.textContent='Could not start ECIV CITY. Check WebGL 2 and keep the packs folder beside index.html.'
 throw error
})
