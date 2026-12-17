// Exclusive to a disposable review bundle. No production modules import this.
function uiFixture(id){
 const old=typeof ui.changeScale!=='function'
 if(g.photo)studio.close()
 Object.assign(g,{menu:'',job:null,guide:null,death:null,dialogue:null,subtitle:null,entry:null,wheel:false,switchWheel:false,loot:null,arcade:null,lift:null,car:null,reporting:null,stars:0,search:0,weapon:0,cut:0,prompt:null,near:null,waypoint:null,startedAt:g.t-30,fade:0,msgUntil:0})
 g.keys.clear();Object.defineProperty(g.space,'windowPrompt',{configurable:true,writable:true,value:''});g.hp=71;g.armor=47
 const offer=g.crew.people[0],s=g.saga,n=offer.n
 g.saga.fixture(null,null)
 if(id==='garage')g.car=g.cars.find(a=>a.active&&a.type==='sport')||g.cars[0]
 const simple='title phone jobs pause controls settings map credits stats files load quit reset money delivery properties contacts mail feed'.split(' ')
 if(id==='territory'){g.panel('map');if(!old)ui.key('KeyT');return}
 if(id==='play'){g.uiFreeze=false;return}
 g.uiFreeze=true
 if(['hud','ammo','enter','talk','loot','vault','car','death','busted','subtitle','objective','notice','wheel','switch','wanted','witness','arcade','lift','intro','start','war','den'].includes(id)){
  if(id==='hud'){g.near={type:'sport'};g.prompt={name:'Talk to Tess'};g.waypoint={x:-389,z:85,label:'Lio Venn'}}
  if(id==='ammo'){g.weapon=2;g.clips[2]=11;g.reserve[2]=90}
  if(id==='enter')g.prompt={name:'Enter Maris Apartments'}
  if(id==='talk')g.prompt={name:'Talk'}
  if(id==='loot')g.prompt={name:'Loot'}
  if(id==='vault')g.space.windowPrompt='Space   Jump through'
  if(id==='death'||id==='busted')g.death={label:id==='death'?'Wasted':'Busted',left:2,fee:75}
  if(id==='subtitle')g.subtitle={name:'Mina Voss',text:'The last ferry leaves at sunset. I’ll meet you at the landing.',until:g.t+5,mood:'friendly'}
  if(id==='intro')g.guide={step:1,goal:{x:-390,z:145,label:'Talk to Tess'}}
  if(id==='objective'||id==='start'){g.job={id:0,step:1,goal:{label:'Drive to the lockup',x:-388,z:167}};if(id==='start')g.cut=1}
  if(id==='car'){g.car=g.cars.find(a=>a.active&&a.type==='sport')||g.cars[0];g.prompt={name:'Honk'}}
  if(id==='notice')g.notify('Checkpoint reached   ·   Sunwash Beach')
  if(id==='wanted'){g.stars=3;g.search=1.8;g.last={x:g.player.x,z:g.player.z}}
  if(id==='witness')g.reporting={elapsed:2,duration:3.7,actor:n}
  if(id==='wheel'){g.choice=6;g.wheel=true}
  if(id==='switch')g.switchWheel=true
  if(id==='arcade')g.arcade={time:1,score:12,lane:1,rows:[{lane:0,y:.3},{lane:2,y:.1}]}
  if(id==='lift'){g.inside={b:{levels:5},f:0,title:'Maris Apartments',a:{},room:{}};g.lift={to:1}}
  if(id==='war'||id==='den')g.saga.fixture(null,null,id)
  return
 }
 if(id==='photo'){studio.open();return}
 if(id==='dialogue'){g.dialogue={name:'Lio Venn',role:'Local',index:0,mood:'friendly',n};g.panel('social');return}
 if(id==='offer'){g.offer=offer;g.panel(id);return}
 if(id==='receipt'){g.receipt={id:0,name:'Running Lights',elapsed:96,rating:'Clean run',amount:650,bag:0};g.panel(id);return}
 if(id==='failure'){g.failure={id:3,reason:'The target escaped.',step:1};g.panel(id);return}
 if(id.startsWith('saga-')){
  const k=id.slice(5)
  s.fixture(s.stories[8],{title:'A Name in Salt',grade:'Clean run',reward:420,closing:s.stories[0].closing,reason:'The target escaped.',extra:'Sunwash Beach',elapsed:82})
  s.show(k);return
 }
 if(old&&['mail','contacts','feed'].includes(id))return g.life.open(id)
 if(simple.includes(id))return g.panel(id)
 if(id==='property'&&!old)return g.life.showProperty(0)
 return g.life.open(id)
}
globalThis.galleryTest={
 ready(id){if(g.lift)g.inside=null;uiFixture(id)},
 run(){if(g.lift)g.inside=null;uiFixture('play')},
 inspect(){return {menu:g.menu,guide:g.guide?.step,money:g.money,grade:g.grade,scale:g.uiScale,hero:g.hero,life:g.life.tab,dialogue:g.dialogue?.name,station:g.station,health:g.hp,t:g.t,car:!!g.car,saga:g.saga.panelName,chapter:g.saga.done,status:g.saga.sceneState?.step,confirm:g.life.confirming}},
 jump(x,z,yaw=0){Object.assign(g.player,{x,z,y:0,dy:0,vx:0,vz:0,yaw});Object.assign(g,{yaw,pitch:.15,snap:true});g.actions.refresh()},
 settings(n){g.reduceMotion=true;g.uiScale=n;ui.resize()},
 pose(id){
  const car=id==='car',enter=id==='enter',home=g.life.homes[0]
  const b=g.space.doors.find(d=>d.b.id===home.bid)?.b
  const yaw=enter?b.yaw:0
  const pos=enter?home:car?g.special('sport',-396.85,86,0,0x284685):{x:-394,z:130}
  if(car){g.car=pos;pos.driver=pos.locked=false}
  Object.assign(g.player,{x:pos.x,z:pos.z,yaw,y:0,dy:0,speed:0,vx:0,vz:0})
  Object.assign(g,{pitch:enter?.064:.15,yaw,snap:true})
  for(let i=0;i<8;i++)logic(.02)
  cameraUpdate(.02,true);render();uiFixture(id)
  if(car)g.car=pos
 },
 draw(){ui.draw()}
}
