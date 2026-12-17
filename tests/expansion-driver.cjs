const assert=require('node:assert/strict')
module.exports=async({page,press,hold,wait,click,check,shot,start,stop,ensure,labels,output},args)=>{
 const state=()=>page.evaluate(()=>testRec.inspect()),kb=page.keyboard
 const stage=async(...args)=>{await page.evaluate(a=>testRec.travel(...a),args);await wait(600)}
 const places=await page.evaluate(()=>testRec.regions)
 const walk=async(key,ms=1400)=>{await hold(key,ms);await wait(184)}
 const film=async(id,body)=>{
  await start()
  if((await state()).menu==='pause')await press('Escape',340)
  await body();await stop(id);console.log('PASS',id)
 }
 const missed=[]
 for(const test of args)try{
  if(test==='export'||test==='map'){
   const data=await page.evaluate(()=>testRec.exportMap())
   require('node:fs').writeFileSync(require('node:path').join(output,'state-map.png'),Buffer.from(data,'base64'))
  }
  if(test==='coast'||test.startsWith('vista-')){
   const shots={
    sunwash:[-415,155,.414,18.07,.142,565],
    boardwalk:[-426,129,.378,17.92,.117,826],
    towers:[-184,198,-.647,16.95,.095,1710],
    quay:[697,945,2.90,17.72,.258,2130],
    city:[-148,477,-.36,18.69,.094,2590],
    lagoon:[-868,-148,-1.25,16.45,.135,432],
    light:[-405,140,.17,21.86,.101,308]
   }
   for(const [name,[x,z,yaw,h,pitch,rise]] of Object.entries(shots)){
    const key='vista-'+name
    if(test!=='coast'&&test!==key)continue
    await page.evaluate(q=>testRec.cinema(...q),[name,x,z,yaw,h,pitch,3])
    await wait(1240)
    await press('p',420)
    assert(await page.locator('#photo').isVisible())
    await press('h')
    assert(await page.locator('#photo').isHidden())
    await kb.down('Shift');await hold('e',rise);await kb.up('Shift')
    await film(key,async()=>{
     await kb.down('a');await wait(926);await shot(key)
     await wait(1724);await kb.up('a')
     assert.equal((await state()).menu,'photo')
    })
    await press('h');assert(await page.locator('#photo').isVisible());await press('Escape')
   }
  }
  if(test.startsWith('district-')||test==='districts'){
   const views={
    downtown:[-6.05,17.39,-.361,17.1,-.185],
    beach:[-409.88,144,-.105,16.8,.045],
    keys:[-889,-306.4,-1.66,15.7,-.022],
    swamp:[-284,1030.1,3.31,9.95,.058],
    suburbs:[805.5,-187,.14,15.42,-.095],
    rough:[646,209,-.19,19.3,-.07],
    port:[693.6,895,3.285,16.3,-.06],
    airport:[801,-893.6,-1.44,15.1,-.03],
    country:[-6,-886,.205,16.6,-.045]
   }
   for(const [id,q] of Object.entries(views)){
    const name='district-'+id
    if(test!=='districts'&&test!==name)continue
    const info=await page.evaluate(t=>testRec.cinema(...t),[id,...q])
    console.log('View',info);await wait(1570)
    if((await state()).menu==='pause')await press('Escape')
    await film(name,async()=>{
     await kb.down('w');await wait(1170);await shot(name)
     await wait(1020);await kb.up('w')
     await hold('ArrowLeft',193);await wait(430)
     const s=await state()
     assert(!s.menu&&!s.death&&!s.swim)
     assert.equal(id,s.zone)
     console.log('End',id,s.x,s.z)
    })
   }
  }
  if((await state()).menu==='pause')await press('Escape',385)
  const service=async id=>{await page.evaluate(id=>testRec.service(id),id);await wait(830)}
  const proof=()=>page.evaluate(()=>testRec.proof())
  if(test==='bystanders'){
   await service(test)
   const checkCrowd=()=>page.evaluate(()=>testRec.crowd())
   await film(test,async()=>{
    const day=await checkCrowd()
    console.log('Daytime roster',day)
    assert(day.some(q=>q[0]==='beachgoer'))
    await walk('z',1640)
    const evening=await checkCrowd()
    console.log('Evening roster',evening)
    assert(evening.some(q=>q[0]==='night crowd'))
    await page.evaluate(()=>testRec.noise())
    await wait(555)
    const recording=await checkCrowd()
    console.log('Recording',recording)
    assert(recording.some(q=>q[1]))
    await shot('bystanders');await hold('w',1190)
   })
  }
  if(test==='radio'){
   await service(test)
   await film(test,async()=>{
    for(const k of [1,2,3,0]){
     if(k!==1)await press('t')
     await wait(1380)
     const s=await proof()
     console.log('Radio',s.radio,s.live)
     assert(s.radio===k&&s.live===k)
     if(k===2)await shot(test)
    }
   })
  }
  if(['swim','nightstorm','cashpoint','vendor','stunt','storage','hospital','policeStation','crowd','race','taxi','pursuit'].includes(test)){
   await service(test)
   console.log('Start',test,await proof())
   await film(test,async()=>{
    if(test==='cashpoint'){
     const n=await proof()
     await press('e',400);await shot(test);assert.equal((await proof()).balance,n.balance+50)
     await press(']');await press('e');assert.equal((await proof()).balance,n.balance)
    }else if(test==='vendor'){
     const n=await proof()
     await press('e',350);await shot(test);assert((await proof()).food>=n.food+30);assert.equal((await proof()).money,n.money-8);await walk('s',800)
    }else if(test==='storage'){
     await press('2')
     assert.equal((await proof()).slot,1)
     await press('u');await click('Sundial Realty');await click('Lark House');await click('Stash equipment')
     await shot(test);assert((await state()).exp.homes.coralHome.put)
     await click('Resume');await press('2')
     assert.equal((await proof()).slot,0)
     await press('u');await click('Sundial Realty');await click('Lark House')
     await click('Retrieve equipment');await click('Save game');assert(!(await state()).exp.homes.coralHome.put)
     assert.equal((await proof()).slot,1)
     await click('Resume')
    }else if(test==='policeStation'||test==='hospital'){
     for(let i=0;i<8&&!/^Enter/.test((await proof()).prompt);i++)await press(']',98)
     await press('e',1100);await walk('w',1250);await shot(test)
     assert((await proof()).inside)
    }else if(test==='pursuit'){
     await page.evaluate(()=>testRec.alert());await wait(2190)
     await kb.down('w');await wait(2100);await shot('pursuit')
     const f=await state();assert(f.stars===5&&f.heli)
     const tactical=(await proof()).tactical
     console.log('Tactical response',tactical,'roadblock',f.blks)
     assert(tactical>0&&f.c)
     await wait(1220);await kb.up('w')
    }else if(test==='taxi'||test==='race'){
     await kb.down('w');await wait(2130);await shot(test);await kb.up('w')
     for(let i=0;i<6;i++){
      const s=await proof()
      if(s.menu==='receipt')break
      console.log('Leg',i,s.job);await page.evaluate(()=>testRec.nextLeg());await walk('w',1480)
     }
     await shot(test+'-complete');assert.equal((await proof()).menu,'receipt');await press('Enter')
    }else if(test==='stunt'){
     await kb.down('w');await wait(2550);await shot(test);await wait(1100);await kb.up('w');await wait(1150)
     console.log('Stunt',await proof());assert((await proof()).jumps.length)
    }else{
     await kb.down('w');await wait(1400);await shot(test);await wait(1180);await kb.up('w')
     if(test==='swim')assert((await state()).swim)
     if(test==='nightstorm')assert((await state()).weather>.9)
    }
   })
   if(test==='pursuit'){
    await wait(2500)
    const b=await state()
    console.log('Pursuit',b.stars,b.search,b.c)
    assert(b.c,'Driver ejected in traffic')
    for(let i=0;i<38&&(await state()).stars>1;i++)await wait(500)
    await film('escape',async()=>{
     await wait(3000)
     const q=await state()
     console.log('Escape',q.stars,q.search,q.c)
     assert(!q.stars&&!q.death&&q.c)
     await shot('escape')
    })
   }
  }
  if(test==='map'){
   await stage(-392,151,.168);await film('map',async()=>{
    await press('n');await shot('map')
    await click('Luma Keys');await press('=');await click('Set waypoint')
    await shot('zoom');assert((await state()).goal)
    await press('f',1930);assert.equal((await state()).zone,'keys')
   })
  }
  if(test==='atlas'||test.startsWith('visit-')){
   for(const d of places){
    if(test!=='atlas'&&test!=='visit-'+d.id)continue
    await press('n')
    const xy=await page.evaluate(name=>document.labels.filter(q=>q[0]===name).at(-1),d.name)
    await page.mouse.click(xy[1],xy[2]);await wait(220);await press('f',1620)
    console.log('VISIT',d.id,(await proof()).gps,(await state()).zone)
    await shot('arrival-'+d.id,false)
   }
  }
  if(['shops','switch','phone','food','garage','equipment'].includes(test)){
   await stage(-392,152,.165);await page.evaluate(()=>testRec.supply())
   if(test==='switch')await film('switch',async()=>{
    await press('v',1500)
    if((await state()).menu==='pause')await press('Enter',1350)
    assert.equal((await state()).shift,1)
    await shot('switch')
    await wait(1060);assert.equal((await state()).shift,1)
   })
   if(test==='phone')await film('phone',async()=>{
    await press('m',400);await shot('phone');await click('Contacts');await wait(620);await click('Back')
    await click('Messages');await wait(650);await click('Back');await click('Sandwire');await wait(600);await shot('feed');await click('Resume')
    await press('m');await click('Camera');await wait(700);await press('Escape')
   })
   if(test==='switch'||test==='phone')continue
   const purchase=async label=>{
    const start=(await state()).money
    await click(label)
    assert.equal((await state()).money,start,label+' debited before confirmation')
    await click('Confirm')
    assert.ok((await state()).money<start,label+' purchase not applied')
   }
   if(test==='shops')await film('property',async()=>{
    await press('u');await click('Sundial Realty');await click('Egret Landing');await purchase('Buy property')
    await shot('property');assert((await state()).exp.homes.cypressHome)
    await click('Resume')
   })
   if(test==='shops')await film('wardrobe',async()=>{
    await press('u');await click('Duskline Studio');await purchase('After dark')
    for(const t of ['Hat','Glasses','Haircut','Tattoo'])await purchase(t)
    await shot('wardrobe');await click('View outfit');await walk('s',970)
    const v=await state();assert.equal(v.exp.styles[v.shift],4);assert.equal(v.exp.looks[v.shift].hat,1)
   })
   if(test==='shops'||test==='food')await film('food',async()=>{
    await press('u');await click('Jetty Lunch');const before=await state()
    await purchase('Pier sandwich');await shot('food');assert((await state()).hp>before.hp)
    await click('Resume')
   })
   if(test==='shops'||test==='garage')await film('garage',async()=>{
    await press('u');await click('Slipstream Motors');await shot('dealership');await purchase('Caleta Pip');await wait(790)
    const a=await state();assert(a.exp.owned.includes('pip'),a.info)
    await press('u');await click('Copper Yard');await purchase('Wheels');await purchase('Engine upgrade')
    await purchase('Marigold');await shot('garage')
    const v=await state();assert.equal(v.garage.mods.engine,1);assert.equal(v.garage.mods.wheels,1)
    await click('Resume');await wait(560);await shot('delivery')
   })
   if(test==='shops'||test==='equipment')await film('equipment',async()=>{
    await press('u');await click('Equipment');await purchase('Resonance module');await purchase('Prism attachment')
    await shot('equipment');await click('Resume')
    await kb.down('Tab');await wait(360);await shot('wheel');await kb.up('Tab')
    await press('7');await page.mouse.click(600,500);await wait(900)
    await press('8');await page.mouse.click(600,500);await wait(900)
    const a=await state();assert(a.exp.enhanced);assert(a.armor>=63);assert.deepEqual(a.exp.tools,[4,4])
   })
  }
  if(test==='craft'||['airboat','heli','plane','boat'].includes(test)){
   for(const [id,x,z,yaw] of await page.evaluate(()=>testRec.berths)){
    if(test!=='craft'&&test!==id)continue
    await stage(x+(id==='plane'?5.8:3.1),z,yaw)
    console.log('board',id,(await labels()).slice(-6))
    await film(id,async()=>{
     await press('f',1610);const a=await state()
     assert.equal(a.c?.type,id,a.info)
     if(a.flight)await kb.down('Shift')
     await kb.down('w');await wait(id==='plane'?3390:1690)
     await shot(id);await wait(700);await kb.up('w');await kb.up('Shift')
     const b=await state();console.log('ride',a.c,b.c)
     assert(b.c&&(a.flight?b.c.y>1:Math.abs(b.c.z-z)>3))
    })
   }
  }
  if(test==='probe'){
   console.log('Setup',JSON.stringify(await page.evaluate(()=>[testRec.setup(),testRec.sites()])))
   await press('m');await shot('phone-probe',false);await click('Map');await shot('map-probe',false)
   for(const d of places){
    await click(d.name);await press('f',1250);const s=await state()
    console.log(d.id,s.zone,s.x,s.z,s.info,s.draw)
    await shot('probe-'+d.id,false)
    await press('n')
   }
   await press('Escape');await press('l');await shot('saga-probe',false)
  }
 }catch(e){
  missed.push(test)
  console.log('MISSED',test,e.message,(await labels()).slice(-15),await page.evaluate(()=>testRec.proof()))
  await shot('fail-'+test,false).catch(()=>{})
  await page.evaluate(()=>{testRec.restore()})
  await kb.up('w');await kb.up('Shift');await wait(250)
 }
 assert.deepEqual(missed,[])
}
