const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=process.env.ECIV_CAPTURE_DIR?path.resolve(process.env.ECIV_CAPTURE_DIR,'expansion'):path.resolve('work/expansion')
module.exports=async({page,press,wait,shot,start,stop,ensure},args)=>{
 const {course,routes,runner}=await import('./drive-course.mjs')
 const kb=page.keyboard,read=()=>page.evaluate(()=>testRec.roadState())
 const next=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done(testRec.roadState()))))
 const tags=!args.length||args[0]==='all'?['traffic',...Object.keys(routes)]:args
 const colors=[0xed5e38,0xf7ce56,0x00848e,0xe9d2b0,0x1c7984,0xd85d2e]
 const checks=[]
 for(const tag of tags){
  const commute=tag.startsWith('live-'),traffic=commute||tag==='traffic',id=commute?tag.slice(5):traffic?'beach':tag
  assert.ok(routes[id],'Unknown drive '+tag)
  const legs=course(id),{u:x,v:z,yaw}=legs[0]
  const num=Object.keys(routes).indexOf(id),length=legs.reduce((s,a)=>s+a.length,0)
  const tint=colors[num%colors.length],hour=traffic?15.2:[15.4,16.6,14.7,17,10.8,16.8,15.7,17.4,15.2][num]
  const route='drive-'+tag
  console.log('START',route,Math.round(length),'m at',new Date().toISOString(),traffic?'live traffic':'uninterrupted road test')
  await ensure()
  const setup=await page.evaluate(a=>testRec.beginRoadTest(a),{x,z,yaw,tint,hour,traffic,commute})
  assert.equal(setup.blocked,false,'Blocked start')
  assert.equal(setup.grade,1,'Expected Medium')
  if(id!=='loop')assert.equal(setup.scene,'downtown')
  await wait(710)
  await press('f',165)
  await page.waitForFunction(()=>testRec.roadState().car,null,{timeout:4800})
  await wait(240);await ensure()
  if(traffic&&!commute)await start()
  const pilot=runner(legs,commute?41:traffic?24:Infinity)
  const held=new Set(),inputLog=[]
  const switchKeys=async(keys,t)=>{
   const events=[]
   for(const k of held)if(!keys.includes(k)){held.delete(k);events.push(kb.up(k))}
   for(const k of keys)if(!held.has(k)){held.add(k);events.push(kb.down(k))}
   if(events.length){inputLog.push([+t.toFixed(3),keys.join('')]);await Promise.all(events)}
  }
  const startState=await read()
  let status,d,metrics,photo,clip,shotAt,previous=-1,tick=0,err,nearby=0,yieldFrames=0
  await page.evaluate(()=>testRec.watchRoad())
  try{
   const timeout=Date.now()+1000*(length/(traffic?17:38)+45)
   while(Date.now()<timeout){
    d=await next()
    if(!d.car||d.menu||d.dead)throw Error('Driving interrupted '+JSON.stringify(d))
    status=pilot(d)
    if(status.yielding)yieldFrames++
    if(status.index!==previous||d.clock>tick){
     console.log('leg',status.index+1,'/',legs.length,d.zone,'x,z',Math.round(d.x),Math.round(d.z),'v',d.v.toFixed(1),'m/s, wear',d.damage.toFixed(2))
     previous=status.index;tick=d.clock+15
    }
    if(status.done)break
    if(status.stuck)throw Error('Vehicle stuck '+JSON.stringify({d,status}))
    await switchKeys(status.keys,d.clock)
    const t=d.clock-startState.clock
    if(traffic&&d.near)nearby++
    const capture=traffic?t>1.5&&(d.near>0||t>12):id==='loop'?status.index===1&&d.v>56:d.zone===id&&status.remaining<230&&d.v>14
    if(!commute&&!photo&&capture){
     shotAt={t,d}
     photo=shot(route).catch(e=>{err=e})
    }
    if(!commute&&traffic&&!clip&&t>10)clip=stop(route).catch(e=>{err=e})
    if(err)throw err
   }
   assert.ok(status?.done,'Drive timed out')
   await switchKeys([],d.clock)
   if(!commute&&traffic&&!clip)clip=stop(route)
   if(!commute&&!photo)throw Error('No district photo trigger')
   if(!traffic&&id!=='loop')assert.ok(status.passes.some(a=>a.index===legs.length/2-1))
   assert.ok(status.distance<7,'Missed finish')
   assert.ok(status.passes.length===legs.length-1&&status.passes.every(a=>a.gap<12),'Missed checkpoint')
  }finally{
   await switchKeys([],d?.clock||0)
   metrics=await page.evaluate(()=>testRec.finishRoadTest())
   if(metrics){
    const {points,contacts,...short}=metrics
    console.log('Departure to return',JSON.stringify(short))
    fs.writeFileSync(path.join(dir,route+'.json'),JSON.stringify({route,traffic,legs,setup,inputLog,nearby,yieldFrames,shotAt,metrics,status,d},null,1))
   }
   await Promise.all([photo,clip])
  }
  if(err)throw err
  await ensure()
  assert.ok(metrics.visible&&!metrics.interrupted&&!metrics.gradeChanged)
  assert.ok(metrics.meters>length-85&&metrics.maxStep<8,'Unexpected discontinuity')
  assert.equal(metrics.wetFrames,0,'Road entered water')
  assert.equal(metrics.offRoadFrames,0,'Left the carriageway')
  assert.ok(metrics.lowest>-.08,'Fell below road')
  if(!traffic)assert.equal(metrics.hits,0,'Unexpected static impact')
  if(id!=='loop')assert.ok(metrics.zones.includes(id)&&metrics.zones.at(-1)==='downtown')
  assert.ok(traffic?metrics.maxTraffic>0:metrics.maxTraffic===0,'Traffic fixture mismatch')
  console.log('PASS',route,'keyboard transitions',inputLog.length,'live traffic frames ahead',nearby)
  checks.push([route,metrics.meters,metrics.fps,metrics.over50ms])
  await press('f',1280)
 }
 console.table(checks)
}
