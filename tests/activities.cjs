const assert=require('node:assert/strict')
module.exports=async q=>{
 const {page,mode,tick,key,hold,pulse,stop,walk,use,doors,print,d}=q
 const stage=async(...a)=>{await hold([]);await page.evaluate(a=>route.stage(a),a);await tick(2)}
 const take=async type=>{await key('KeyF');for(let j=0;j<24&&q.state.entry;j++)await tick(10);await tick(2,true);assert.equal(q.state.car,type,'expected '+type)}
 const leave=async()=>{
  if(mode==='motors'){
   for(let i=0;i<32&&Math.abs(q.state.v)>.18;i++)await pulse(['Space'],5)
   assert(Math.abs(q.state.v)<.2,'stop before dismount')
  }else await pulse(['Space'],180)
  await hold([]);await key('KeyF');await tick(95,true)
  assert(!q.state.car,'still in '+q.state.car)
 }
 const job=async id=>{
  const name=await page.evaluate(id=>route.meet(id),id)
  await tick(2,true)
  await page.waitForTimeout(185)
  await key('KeyJ');await tick(1,true)
  // The fixed-step harness may render the whole menu in less than one display frame.
  // Give the native browser a chance to finish releasing mouse capture.
  await page.waitForFunction(()=>!document.pointerLockElement)
  await page.waitForTimeout(190)
  assert.equal(q.state.menu,'jobs')
  await key('Enter');await page.waitForTimeout(180);await tick(3,true)
  assert.equal(q.state.job,undefined)
  assert.equal(await page.evaluate(()=>route.contact()),id)
  await use(/^Talk to /)
  assert.equal(q.state.menu,'offer','Expected offer from '+name)
  await page.waitForTimeout(180)
  await key('KeyE');await page.waitForTimeout(180);await tick(2,true)
  assert.equal(q.state.job,id)
  await page.evaluate(id=>route.endMeeting(id),id)
  await tick(2,true)
 }
 const passed=async id=>{
  await tick(2,true)
  assert.equal(q.state.progress,id+1)
  assert.equal(q.state.job,undefined)
  assert.equal(q.state.menu,'receipt')
  const [job,amount,rating]=await page.evaluate(()=>route.receipt())
  assert.equal(job,id)
  assert(amount>0&&rating)
  await page.waitForTimeout(180)
  await key('Enter');await page.waitForTimeout(180);await tick(2,true)
  assert.equal(q.state.menu,'')
  console.log('mission',id+1,amount,rating,print(q.state))
 }
 if(mode==='prompts')return require('./prompts.cjs')(q)
 if(mode==='shops'){
  await stage(-190,45);const cash=q.state.money
  await use(/^Ammo/);assert.equal(q.state.money,cash-65);assert.equal(q.state.armor,100)
  await stage(-290,-154);await use(/Change outfit/);assert.equal(q.state.outfit,1)
  await stage(106,242,0,'sedan');await take('sedan')
  const paint=q.state.garage.color;await use(/^Repaint/);assert.notEqual(q.state.garage.color,paint);assert.equal(q.state.money,cash-155)
  await leave();console.log('PASS 3 retailers')
  const bar=doors.find(d=>d.hero==='bar')
  await stage(bar.landing.x,bar.landing.z,-Math.PI/2)
  await use(/^Enter Tideward/)
  const cabinet=await page.evaluate(()=>route.point('arcade')[0])
  await walk(cabinet.x,cabinet.z,1.67)
  await use(/^Play Rift/);await key('ArrowRight');assert.equal(q.state.arcade,2)
  await key('ArrowLeft');await tick(20,true);assert.equal(q.state.arcade,1)
  await key('Escape')
  const exit=await page.evaluate(()=>route.point('exit')[0])
  await walk(exit.x,exit.z,1.7);await use(/^Leave /)
  console.log('PASS Arcade entry, steer, leave')
  const id=await page.evaluate(()=>route.glass())
  await hold(['ShiftLeft']);await key('Space');await tick(40,true);await hold([])
  assert.equal(q.state.inside,id);assert(await page.evaluate(()=>route.shards())>0)
  console.log('PASS shop glass')
 }else if(mode==='wheel'){
  const seat=await page.evaluate(()=>route.ticket())
  await stage(seat.x,seat.z+.33)
  const cash=q.state.money;await use(/^Ride the wheel/)
  assert.equal(q.state.money,cash-10)
  let top=0
  for(let i=0;i<27;i++){
   await tick(500,true)
   if(i===2){assert(q.state.ride);await key('KeyC');assert(await page.evaluate(()=>route.cabin()))}
   top=Math.max(top,await page.evaluate(()=>route.height()))
  }
  assert(top>39);assert(!q.state.ride);assert(d(q.state,seat.x,seat.z)<6)
  console.log('PASS rotating full ride and cabin',top)
 }else if(mode==='motors'){
  // Avoid parking each previous trial's car in the next one's braking lane.
  let nextBlock=-325
  for(const type of ['sedan','van','compact','sport','pickup','bike','cruiser','boat']){
   const water=type==='boat',x=water?234:-399,z=water?455:nextBlock
   nextBlock+=100
   await stage(x,z,water?Math.PI:0,type,water?-6:-2)
   await take(type);await pulse(['KeyW'],92,true)
   assert(d(q.state,x,z)>5)
   await key('KeyH');await key('KeyT')
   console.log('moved',type,print([q.state.x,q.state.z,q.state.v]))
   if(!water)await leave()
  }
 }else if(mode==='pursuit'){
  // The old empty apartment may have no witness. Use a monitored shop so
  // real input drives the entire escalation, with no preset wanted state.
  await key('KeyK')
  const store=await page.evaluate(()=>route.monitoredShop())
  assert(store,'No monitored shop found')
  await stage(store.landing.x,store.landing.z,-Math.PI/2)
  await use(/^Enter /)
  assert.equal(q.state.inside,store.id)
  assert(await page.evaluate(()=>route.observed()))
  assert.equal(q.state.stars,0)
  await key('Digit6')
  const seen=new Set()
  let blockAtThree=false
  for(let n=0;n<14&&q.state.stars<5;n++){
   await page.mouse.down();await tick(1);await page.mouse.up();await tick(113,true)
   seen.add(q.state.stars)
   const response=await page.evaluate(()=>route.police())
   if(q.state.stars===3&&response[2])blockAtThree=true
   assert.equal(q.state.heli,q.state.stars>=4)
   console.log('police',q.state.stars,response,'helicopter',q.state.heli)
  }
  assert(blockAtThree);assert.deepEqual([...seen],[1,2,3,4,5]);assert(q.state.heli);assert((await page.evaluate(()=>route.police()))[2])
 }else{
  await key('KeyK')
  await require('./story.cjs')({...q,stage,take,leave,job,passed,current:()=>q.state})
 }
}
