const assert=require('node:assert/strict')
async function prepare(page){
 await page.evaluate(()=>{
  const {g,warp,steps,render,cameraUpdate}=QA
  window.G=g;g.menu='pause';g.grade=2;g.resize();g.startedAt=-100;g.hour=14.1;g.weather=g.forecast=g.wet=0;g.change=12000
  window.pause=()=>g.menu='pause'
  window.run=t=>{g.menu='';steps(t);pause()}
  window.B=g.city.fabric.buildings
  window.hero=name=>B.find(b=>b.hero===name)||B.find(b=>b.type===name&&!b.hero)
  window.move=(x,z,yaw=0)=>{g.menu='';warp(x,z,yaw);steps(.04);pause()}
  window.go=(name,f=0)=>{
   g.space.cancel();g.car=null;g.spin=0;g.weapon=0
   const b=typeof name==='string'?hero(name):name
   g.space.enter(b.doors[0]);if(f){g.actions.travel(f,'lift');run(1)}
   g.space.update(0);pause()
   return b
  }
  window.act=()=>{g.menu='';g.actions.use();pause()}
  window.V=(x,y,z)=>new g.player.model.position.constructor(x,y,z)
 })
}
async function doors(page){
 const info=await page.evaluate(()=>{
   let g=G,open=0,bad=[],exit=0,floors=0,point=0,roof=0,blocked=[],peak=0
   const choose=text=>{
     for(let i=0;i<g.prompt?.n;i++){if(g.prompt.name.startsWith(text)){g.actions.use();return true}g.actions.cycle(1)}
   }
   for(let b of B){
    for(let d of b.doors){
     const {x,z}=b.local(d)
     const place=b.world(x,z+d.side*1.7)
     const hit=g.solid(place.x,place.z,.3,1)
     if(hit)blocked.push([b.id,d.side,x,hit.h])
     Object.assign(g.player,place,{y:0});g.actions.refresh()
     if(!choose('Enter ')||g.inside?.b!==b){bad.push([b.id,d.side,x,'enter',g.prompt?.name]);g.space.cancel();continue}
     open++
     if(g.space.solid(g.player.x,g.player.z,.29,g.player.y+.15))bad.push([b.id,'spawn'])
     g.actions.refresh()
     if(choose('Leave ')&&!g.inside)exit++
     else bad.push([b.id,d.side,x,'leave',g.prompt])
     g.space.cancel()
    }
    const start=performance.now()
    for(let f=0;f<=b.levels;f++){
     const l=g.space.load(b,f)
     if(!l.roof){
      floors++
      for(let q of [l.room.lift,l.room.stairs,l.room.down])if(!q||!Number.isFinite(q.x))bad.push([b.id,f,'core']);else point++
      if(l.a.lit!==l.room.lightsOn)bad.push([b.id,f,'lights'])
     }else roof++
    }
    peak=Math.max(peak,(performance.now()-start)/(b.levels+1))
    g.space.unload()
   }
   const core=B.slice(0,316)
   return {base:[core.reduce((s,b)=>s+b.doors.length,0),core.reduce((s,b)=>s+b.levels,0),core.length],expected:[B.reduce((s,b)=>s+b.doors.length,0),B.reduce((s,b)=>s+b.levels,0),B.length],bad:bad.slice(0,16),badcount:bad.length,blocked:blocked.slice(0,12),blockedcount:blocked.length,open,exit,floors,roof,point,peak,retained:g.scene.children.filter(o=>o.name.startsWith('Interior')).length,panes:g.city.fabric.panes.size}
 })
 console.log('City census',JSON.stringify(info))
 const [doors,levels,buildings]=info.expected
 assert.deepEqual(info.base,[470,946,316])
 assert.deepEqual(info.expected,[908,1585,594])
 assert.deepEqual([info.open,info.exit,info.floors,info.roof,info.point,info.retained,info.badcount,info.blockedcount],[doors,doors,levels,buildings,levels*3,0,0,0])
 console.log('PASS',doors,'exterior doors both directions,',levels,'floors,',buildings,'roofs')
}
async function interactions(page){
 const watch=await page.evaluate(()=>{
 const g=G,p=g.player,log=[]
 const check=(name,value,more='')=>{log.push([name,!!value,more]);if(!value)console.log('MISS',name,JSON.stringify(more))}
 const set=o=>{Object.assign(p,{x:o.x,z:o.z,y:g.inside?.a.y||0,dy:0,speed:0});g.actions.refresh()}
 const click=name=>{
  for(let i=0;i<(g.prompt?.n||1);i++){
   if(g.prompt?.name.startsWith(name)){g.actions.use();return true}
   g.actions.cycle(1)
  }
  return false
 }
 const b=hero('bar'),q=b.world(0,b.d*.5+1.78)
 move(q.x,q.z,b.yaw);run(.26)
 check('Preload near door',g.space.loaded?.b===b)
 check('Bell',click('Ring doorbell'),g.prompt?.name)
 check('Lock from outside',click('Lock door')&&g.space.locks.has(b.doors[0]))
 check('No entry while locked',click('Locked')&&!g.inside)
 check('Unlock and enter',click('Unlock')&&click('Enter')&&g.inside?.b===b,g.prompt?.name)
 if(!g.inside)g.space.enter(b.doors[0])
 const point=kind=>g.inside.points.find(q=>q.kind===kind)
 let funds=g.money;g.hp=67
 set(point('drink'));check('Drink',click('Buy a drink')&&g.money===funds-3&&g.hp===82)
 set(point('sit'));check('Interior seating',click('Sit')&&g.rest?.kind==='sit')
 run(.23);g.actions.use()
 set(point('arcade'));check('Arcade start',click('Play Rift')&&g.arcade)
 if(g.arcade){
  const orig=g.arcade.lane;g.actions.handle('ArrowLeft');run(.3)
  check('Arcade steer',orig!==g.arcade.lane&&g.arcade.rows.length>0)
  g.actions.use()
 }
 const actors=g.inside.room.people
 g.aim=true;g.weapon=2;run(.27)
 check('All react',actors.every(n=>n.panic>0),actors.map(n=>n.panic))
 g.aim=false;g.weapon=0
 set(point('stairs'));check('Stairs',click('Stairs up'))
 run(1.4);check('Floor 2',g.inside?.f===1&&p.y>4&&p.y<5,p.y)
 set(point('lift'));click('Use elevator');if(g.lift)g.lift.to=b.levels;g.actions.use();run(1.09)
 check('Roof',g.inside?.roof&&p.y>b.h,p.y)
 set(point('lift'));click('Use elevator');if(g.lift)g.lift.to=0;g.actions.use();run(1.04)
 check('Lobby',g.inside?.f===0)
 set(point('exit'));check('Leave',click('Leave')&&!g.inside)
 move(-400,152);run(.18);check('Room evicted',!g.space.loaded)
 for(let [kind,prompt] of [['sit','Sit'],['lean','Lean'],['atm','ATM   /   Deposit'],['food','Fresh fruit'],['drink','Buy a drink'],['phone','Call the crew']]){
   const a=g.actions.points.find(q=>q.kind===kind)
   set(a);const cash=g.money,ok=click(prompt)
   check('Street '+kind,ok&&(['lean','sit'].includes(kind)?!!g.rest:kind==='phone'||cash>g.money))
   if(g.rest){run(.15);g.actions.use()}
   if(kind==='atm'){check('Withdrawing',click('ATM   /   Withdraw')&&g.money===cash&&g.bank===0)}
 }
 const c=g.cars[0]
 c.speed=0;set(g.auto.rear(c));run(.08)
 check('Trunk open',click('Open trunk')&&c.trunk,g.prompt?.name)
 run(.78);check('Hinge open',c.model.userData.parts.open===1)
 check('Trunk close',click('Close trunk')&&!c.trunk)
 g.car=c;g.actions.refresh();check('In-car horn',click('Honk'))
 g.car=null
 for(const b of B.filter(q=>q.hero)){
   const d=b.doors[0],q=b.world(0,b.d/2+1.59)
   move(q.x,q.z,b.yaw);g.actions.refresh()
   let ok=click('Enter ')
   check('Door '+b.title,ok&&g.inside?.b===b&&g.inside.room.people.length>0,[g.prompt?.name,p.y])
   if(g.inside&&b.hero==='home'){set(point('save'));check('Home save',click('Save at Maris'))}
   g.space.cancel()
 }
 const actionPose=()=>{
  const b=hero('beach'),q=b.world(4.2,b.d*.5+1.31)
  move(q.x,q.z,b.yaw);p.yaw=b.yaw
  return b
 }
 const target=actionPose();const was=g.city.fabric.uniforms.paneMask.value.image.data.filter(n=>n>128).length
 g.menu='';g.keys.add('ShiftLeft');check('Start dive',g.space.dive());g.keys.delete('ShiftLeft');pause()
 run(.86);check('Dive inside',g.inside?.b===target&&g.city.fabric.uniforms.paneMask.value.image.data.filter(n=>n>128).length>was,[p.x,p.y,p.z])
 g.space.cancel();g.clearHeat()
 const mx=hero('diner'),pos=mx.world(0,mx.d/2+3.37)
 g.car=c;c.y=0;c.damage=0;c.speed=0;c.hit=0;g.auto.reset(c)
 move(pos.x,pos.z,mx.yaw);c.yaw=mx.yaw;c.speed=12
 run(.4)
 check('Shopfront crash',g.inside?.b===mx&&g.car===c&&g.damage.stats().shards>0,[p.x,p.z,g.inside?.b.title])
 g.actions.refresh()
 check('Drive out',click('Drive outside')&&!g.inside&&g.car===c)
 g.car=null;g.space.cancel();g.clearHeat()
 const ticket=g.actions.ticket
 move(ticket.x,ticket.z+.43);g.money=9;act()
 check('Fare enforced',!g.ride&&g.money===9)
 g.money=15;act()
 check('Charged once',g.ride&&g.money===5)
 if(g.ride){
  const end=g.ride.end;run(16);g.actions.handle('KeyC')
  check('Boarded in correct cabin',g.ride?.cabin&&p.y>1.2)
  act();run(2)
  check('Early return',!g.ride&&p.y===0&&!g.solid(p.x,p.z,.28)&&g.t<end)
 }
 return log
})
assert.equal(watch.length,41)
 assert.deepEqual(watch.filter(r=>!r[1]),[])
 console.log('PASS 41 interactions')
}
async function impacts(page){
 await page.evaluate(()=>{
  const g=G,p=g.player,results=[]
  window.results=results
  window.check=(n,v,more='')=>{results.push([n,!!v,more]);if(!v)console.log('MISS',n,JSON.stringify(more))}
  window.shoot=(a,dir,force=false)=>{
   const h=g.strike.trace(a,dir.normalize())
   if(h){if(force&&h.pane)g.damage.hit(h,true);else h.apply()}
   return h
  }
  window.fab=g.city.fabric
  for(let kind of ['hydrant','meter','bin','sign','box','palm']){
   const a=fab.props.find(p=>p.kind===kind&&p.x< -380&&p.z>14&&p.z<120)||fab.props.find(p=>p.kind===kind)
   const pos=V(a.x-a.w*.5-1,a.y,a.z)
   move(pos.x,pos.z)
   const h=shoot(pos,V(1,0,0));run(.33)
   check('prop '+kind,h?.prop===a&&(a.dead||a.started||a.until),[a.x,a.z,h?.prop?.kind,h?.material])
  }
  for(let [name,x,z] of [['water',-491,45],['sand',-451,52],['wood',-420,89],['concrete',-398,80]]){
   const h=shoot(V(x,2,z),V(0,-1,0))
   check(name+' surface',h?.material===name,h?.material)
  }
  for(let [name,a] of [['bus shelter',fab.faces.find(a=>a.flat&&!a.block&&a.w>1.98&&a.h===2.32&&a.nx===1)],['phone',fab.faces.find(a=>a.flat&&!a.block&&a.h===2.33&&a.nz===1)],['tower',hero('office').panels.find(a=>a.y>16&&a.id<9)],['upper suite',hero('home').panels.find(a=>a.id===9||a.id===10)],['shopfront',hero('bar').panels.find(a=>a.id===11&&a.w>16)],['villa',hero('villa').panels.find(a=>a.id===11&&a.w>2.8&&a.nx===hero('villa').s)]]){
   if(!a){check(name,false,'missing');continue}
   const c=fab.pane(a,Math.floor(a.n*.31),Math.floor(a.ny*.58))
   const fire=()=>shoot(c.center.clone().addScaledVector(c.normal,.61),c.normal.clone().negate())
   const q=fire(),crack=c.hits===1&&!c.broken
   const r=fire()
   check(name,crack&&c.broken,[q?.pane?.id,c.id,r?.material,q?.material])
  }
  const pano=g.pier.panes[1]
  const a=shoot(pano.center.clone().addScaledVector(pano.normal,.82),pano.normal.clone().negate())
  check('ticket booth',a?.pane===pano,[a?.material,a?.pane?.id])
  const h=hero('diner')
  g.space.load(h)
  const f=h.panels.find(a=>a.id===11&&a.w>20&&a.nx===-1),pane=fab.pane(f,2,0)
  for(let i=0;i<2;i++)shoot(pane.center.clone().addScaledVector(pane.normal,.76),pane.normal.clone().negate())
  g.space.unload();g.space.load(h);const p2=fab.pane(f,2,0)
  check('broken after unloading',p2.broken&&!p2.hide)
  g.space.unload()
  for(let i=0;i<115;i++)g.damage.update(.02)
  const stats=g.damage.stats()
  check('shards settled',stats.resting>0,stats.resting)
  for(let i=0;i<1800;i++)g.damage.update(.02)
  check('glass cleanup',!g.damage.stats().shards,g.damage.stats())
  return results
 })
 await page.evaluate(()=>{
   const g=G,c=g.cars[0];window.car=c
   const model=c.model
   move(-391.2,147.7);g.hour=17.55;run(.06);g.weapon=2
   const p=model.userData.parts
   window.beam=(target,out)=>shoot(model.localToWorld(target.clone().addScaledVector(out,2.2)),out.clone().negate().transformDirection(model.matrixWorld))
   const spec=p.panes.find(q=>q.tag==='right-front')
   const pane=beam(spec.center,spec.normal);check('car crack',pane?.kind==='glass'&&spec.state?.hits===1,[pane?.kind,spec.state?.hits])
   const i=p.hubs.findIndex(h=>h.position.x>0)
   const hub=p.hubs[i],point=hub.position.clone();point.y+=p.r*.53
   let r=beam(point,V(1,0,0))
   check('puncture',r?.kind==='tire'&&c.flats===1,[r?.kind,i,c.flats])
   const [lo,hi]=p.headlights[0],center=V(0,0,0),temp=V(0,0,0)
   for(let k=lo;k<hi;k++)center.add(temp.fromBufferAttribute(p.mesh.geometry.attributes.position,k))
   center.divideScalar(hi-lo)
   const lamp=beam(center,V(0,0,-1))
   check('headlamp',lamp?.kind==='lamp'&&c.lamps===1,[lamp?.kind,c.lamps])
   let last
   for(let [y,z] of [[.71,-.19],[.628,.16],[.617,-.097],[.744,.002],[.7,.24]])last=beam(V(0,y,z),V(1,0,0))
   check('body',last?.kind==='metal',last?.kind)
   run(.06)
   return [results.slice(-4),c.damage,g.damage.stats()]
 })
 await page.evaluate(()=>{
  const c=car
  G.auto.crash(c,29);run(.11)
  check('crash removal',c.model.userData.parts.panes.some(q=>q.state?.broken))
  const ok=results.filter(q=>q[1]).length
  return [ok,results.length]
 })
 assert.deepEqual(await page.evaluate(()=>[results.length,results.filter(r=>!r[1])]),[25,[]])
 console.log('PASS 25 material and damage checks')
}
module.exports={prepare,doors,interactions,impacts}
