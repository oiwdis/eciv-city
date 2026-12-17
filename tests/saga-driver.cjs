const assert=require('node:assert/strict')
const tags=(n,label)=>Array.from({length:n},(_,i)=>label+'-'+String(i+1).padStart(2,'0'))
module.exports=async({page,wait,press,hold,click,shot,start,stop,check,labels,ensure},args)=>{
 const kb=page.keyboard,mouse=page.mouse
 const read=()=>page.evaluate(()=>testRec.saga.read())
 const align=async(key='')=>{await page.evaluate(t=>testRec.saga.align(t),key);await wait(220)}
 const until=async(fn,ms=3800)=>{
  const start=Date.now()
  let d
  while(Date.now()-start<ms){
   d=await read()
   if(d.menu==='pause'){await press('Escape',360);continue}
   if(fn(d))return d
   if(d.status==='loss'||d.mood)break
   await wait(58)
  }
  throw Error('Timed out waiting for '+fn+' · '+JSON.stringify(d))
 }
 const byKey=async(key,state,waitFor=220)=>{
  const keys=await page.evaluate(()=>document.labels.map(a=>a[0]))
  assert.ok(keys.some(k=>k.includes(state)),keys.slice(-14).join(' | ')+' does not include '+state)
  await press(key,waitFor)
 }
 const scenario=async tag=>{
  await page.evaluate(t=>testRec.saga.stage(t),tag)
  await wait(630)
  await ensure()
 }
 let current='',snapped=false
 const photo=async(force=false)=>{
  if(!snapped||force){await shot(current);snapped=true}
 }
 async function combat(){
  const at=(await read()).step
  await press('6',112)
  await mouse.down({button:'right'})
  await page.evaluate(()=>testRec.saga.look());await wait(185)
  if(current!=='story-11')await photo()
  let down=false,shots=0,still=0,prev
  try{
   for(let i=0;i<160;i++){
    let d=await read()
    if(d.menu||d.mood||!d.alive||d.pickup||d.kind==='get'||d.kind==='room')break
    if(!d.mag){
     if(down){await mouse.up({button:'left'});down=false}
     await press('r',110);await until(o=>o.mag>0||!o.alive,4500);continue
    }
    const now=JSON.stringify(d.guards?.map(u=>u[0]))
    still=prev===now?still+1:0;prev=now
    if(still===12){
     if(down){await mouse.up({button:'left'});down=false}
     await hold('a',280)
    }
    if(still===19){await hold('d',420);still=0}
    await page.evaluate(()=>testRec.saga.look())
    if(!down){await mouse.down({button:'left'});down=true}
    shots++
    await wait(63)
   }
  }finally{
   if(down)await mouse.up({button:'left'})
   await mouse.up({button:'right'})
  }
  await wait(260)
  const d=await read()
  assert.ok(!d.alive,'Unresolved encounter '+JSON.stringify(d))
  console.log('Encounter complete',d.title,'input samples',shots)
 }
 async function drive(){
  let d=await read(),startAt=Date.now(),keys=new Set(),snappedAt=false
  async function want(k,b){
   if(b&&!keys.has(k)){keys.add(k);await kb.down(k)}
   if(!b&&keys.has(k)){keys.delete(k);await kb.up(k)}
  }
  try{
   while(Date.now()-startAt<24500){
    d=await read()
    if(d.menu==='pause'){
     for(const k of keys)await kb.up(k)
     keys.clear();await press('Escape',365);continue
    }
    if(!d.car||d.menu||!['gate','chase'].includes(d.kind))break
    const chase=d.kind==='chase',marine=d.car==='boat'||d.car==='airboat'
    let turn=Math.atan2(d.x-d.gx,d.z-d.gz)-d.yaw
    turn=Math.atan2(Math.sin(turn),Math.cos(turn))
    const cap=chase?(d.gap>17?16:d.gap>8?12:9):marine?(d.car==='boat'&&d.step<=2?12:22):29
    // Chase lanes are parallel and separated by three metres.
    await want('w',d.speed<cap)
    await want('s',chase&&d.speed>cap+3)
    await want('a',!chase&&turn>.18)
    await want('d',!chase&&turn<-.18)
    if(!snappedAt&&d.speed>(current==='story-06'?17:8)){
     snappedAt=true
     if(!snapped)await photo()
    }
    await wait(65)
   }
  }finally{for(const k of keys)await kb.up(k)}
  assert.ok(d.menu||!['gate','chase'].includes(d.kind),'Drive timed out '+JSON.stringify(d))
  if(d.kind==='get'&&d.car){
   if(d.speed>12){await kb.down('Space');await until(t=>t.speed<6);await kb.up('Space')}
   await press('f',260);await until(t=>!t.entry&&!t.car)
  }
 }
 async function story(tag){
  const initial=await read()
  await press('e',207)
  await until(d=>d.menu==='saga'&&d.page==='offer')
  if(tag==='deposit-loud')await press('ArrowDown',100)
  await press('Enter',260)
  let d=await until(t=>t.cut)
  console.log(tag,d.title)
  await wait(860)
  if(tag==='story-01')await photo()
  for(let j=0;j<3;j++){
   const check=await read()
   if(!check.cut)break
   if(check.menu==='pause')await press('Escape',350)
   await press('Enter',285)
  }
  await until(t=>!t.cut,8900)
  for(let i=0;i<20;i++){
   d=await read()
   if(d.menu==='pause'){await press('Escape',360);continue}
   if(d.menu||d.mood)break
   if(d.kind==='ride'){
    await align();const ride=await read()
    assert.equal(ride.near,ride.ride,'Vehicle prompt '+JSON.stringify(ride))
    await press('f',142);await until(t=>t.car&&!t.entry,6100)
   }else if(d.kind==='gate'||d.kind==='chase')await drive()
   else if(d.kind==='fight'||d.kind==='roomFight')await combat()
   else if(d.kind==='visit'||d.kind==='escape'){
    if(d.kind==='escape'&&d.stars&&tag==='deposit-loud'){
     await press('f',200)
     await until(t=>t.car&&!t.entry,4500)
     await kb.down('w')
     try{
      await until(t=>!t.stars||t.z< -980,21000)
     }finally{await kb.up('w')}
     await kb.down('Space')
     try{await until(t=>Math.abs(t.speed)<1,5900)}finally{await kb.up('Space')}
     const escaped=await until(t=>!t.stars,16500)
     console.log('Drive',escaped.car,escaped.x,escaped.z,escaped.hp,escaped.stars)
     await press('f',300);await until(t=>!t.entry&&!t.car)
    }
    if(d.kind==='escape'&&d.stars)await until(t=>!t.stars,54000)
    await align()
   }else if(d.kind==='roof'){
    await align();await press('e');await until(t=>t.lift)
    await press('ArrowLeft',85);await press('ArrowLeft',85);await press('e',280)
    await until(t=>t.kind==='room'&&!t.travel)
    await photo()
   }else if(['get','room','bank','bankFile','building','exit'].includes(d.kind)){
    await align();let ahead=await read()
    const need=d.kind==='bank'||d.kind==='building'?'Enter':d.kind==='exit'?'Leave':d.label
    for(let k=0;k<4&&!ahead.prompt?.includes(need);k++){await press(']',140);ahead=await read()}
    assert.ok(ahead.prompt?.includes(need),'Prompt for '+d.kind+' '+JSON.stringify(ahead))
    if(d.kind==='room'||d.kind==='bankFile')await photo()
    await press('e',185)
    if(d.kind==='bankFile')await until(o=>o.kind!=='bankFile',5700)
   }else throw Error('Unexpected state '+JSON.stringify(d))
   await until(u=>u.menu||u.step!==d.step,4200)
  }
  d=await read()
  assert.equal(d.status,'win',JSON.stringify(d));assert.ok(d.cash>initial.cash)
  if(tag==='side-delivery')assert.ok(d.deliveries>initial.deliveries)
  else if(tag!=='deposit-loud')assert.equal(d.chapter,initial.chapter+1)
  console.log('PASS',tag,d.report,'cash +'+(d.cash-initial.cash),'positions',d.seats)
 }
 async function raid(tag){
  const idx=Number(tag.slice(-2))-1
  await press('e',315)
  await until(d=>d.kind==='raid'&&d.alive>=2)
  await combat()
  await until(d=>d.pickup)
  await align();await press('e',275)
  const d=await until(t=>t.status==='win')
  assert.ok(d.raids.includes(idx))
  console.log('PASS',tag,d.report,'stash secured')
 }
 async function war(){
  await press('l',275)
  await click('Crews & territory')
  await click('Cinder Ward')
  await click('Start territory war')
  await until(d=>d.kind==='war'&&d.alive===4)
  await combat()
  await until(d=>d.pickup)
  await align();await press('e',280)
  const d=await until(t=>t.status==='win')
  assert.equal(d.owners[3],4)
  console.log('PASS',current,d.owners)
 }
 async function side(tag){
  const initial=await read()
  if(tag==='side-store'){
   await press('e',310);await until(t=>!!t.door)
   await align('store');await press('3',220)
   await until(t=>t.prompt?.includes('Rob the till'))
   await press('e',380);await photo()
   await until(t=>t.cash>initial.cash,6400)
  }else{
   await wait(315);await photo();await press('e',355)
   if(tag==='postcard')await until(t=>t.notes.length>initial.notes.length)
   else await until(t=>t.events>initial.events)
   await wait(830)
  }
  console.log('PASS',tag,(await read()).cash-initial.cash)
 }
 const all=[...tags(15,'story'),...tags(10,'hideout'),'territory-war','side-delivery','side-store','street-theft','street-crash','street-directions','postcard']
 const list=args.length?args.flatMap(t=>all.includes(t)||t==='deposit-loud'?[t]:all.filter(x=>x.startsWith(t))):all
 assert.ok(list.length)
 const failures=[]
 for(const tag of list){try{
  current=tag;snapped=false
  await scenario(tag);await start()
  if(tag.startsWith('story-')||tag==='side-delivery'||tag==='deposit-loud')await story(tag)
  else if(tag.startsWith('hideout-'))await raid(tag)
  else if(tag==='territory-war')await war()
  else await side(tag)
  await photo();await stop(tag)
  if((await read()).status==='win')await press('Enter',245)
 }catch(err){
  failures.push(tag)
  console.log('FAIL',tag,err.message)
  await shot('failed-'+tag,false).catch(()=>{})
  await page.evaluate(()=>testRec.stopClip().then(()=>true)).catch(()=>{})
  if((await read()).menu)await press('Escape',315)
 }}
 assert.deepEqual(failures,[])
}

