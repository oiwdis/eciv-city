// Real keyboard and mouse controls with a fixed 50 Hz test clock. The disposable
// fixtures put the player at each start. No objective, reward or damage shortcuts.
const assert=require('node:assert/strict')
module.exports=async({stage,take,leave,job,passed,tick,key,use,pulse,hold,current:s,walk,page,d,print})=>{
 const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
 async function drive(x,z,r=8,fast=25,stop=false,done=()=>false){
  let idle=0
  for(let i=0;i<1400&&!done();i++){
   const o=s(),dist=d(o,x,z)
   if(dist<r)break
   if(!o.car)throw Error('lost vehicle')
   const sea=o.car==='boat',v=o.v
   const err=angle(Math.atan2(o.x-x,o.z-z)-o.a)+(sea?.221:.153)*o.steer
   const limit=Math.min(fast,Math.abs(err)>.43?9:fast,stop?Math.sqrt(Math.max(2,37*(dist-r*.6))):100)
   const keys=[]
   if(v<limit-.5)keys.push('KeyW')
   else if(v>limit+2)keys.push('KeyS')
   if(Math.abs(err)>.038)keys.push(err>0?'KeyA':'KeyD')
   if(v<.6&&i>12)idle++
   else idle=0
   if(idle>16)throw Error('collision during drive to '+[x,z])
   await pulse(keys,Math.abs(err)>.12||dist<25?3:7,i%25===0)
  }
  if(!done())assert(d(s(),x,z)<r+1,'missed target')
  await hold([])
  if(stop)for(let j=0;j<70&&s().v>1;j++)await pulse(['KeyS'],2)
  await hold([])
 }
 async function encounter(){
  await key('Digit6')
  let cx=460,cy=310
  await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});await tick(6)
  for(let n=0;n<56&&s().foes.length;n++){
   const h=s(),[x,z,life,y]=h.foes.sort(([x,z],[u,v])=>d(h,x,z)-d(h,u,v))[0]
   const range=d(h,x,z)
   const turn=Math.atan2(h.x-x,h.z-z)+Math.asin(Math.min(.98,.7/Math.max(range,.25)))
   const pitch=Math.atan2(1.49-1.07-y,Math.max(1,range))
   const dx=Math.round(-angle(turn-h.yaw)/.001494),dy=Math.round((pitch-h.pitch)/.001494)
   await page.mouse.move(cx+=dx,cy+=dy)
   await tick(2)
   if(n%2===0)console.log('encounter',n,print([range,turn,pitch,s().yaw,s().pitch,life,s().foes.length]))
   await page.mouse.down({button:'left'});await tick(10,n%5===0);await page.mouse.up({button:'left'})
   await tick(3)
   if(!s().clips[5]){await key('KeyR');await tick(66)}
  }
  await page.mouse.up({button:'right'})
  assert(!s().foes.length)
  await tick(10)
 }
 await stage(-399,109,0,'sport',-2.3)
 await job(0);await take('sport')
 await drive(-399,-98,8,34,true);assert.equal(s().step,1)
 await drive(-300,-100,8,17,true)
 await drive(-300,-48,8,15,true,()=>s().progress===1)
 await tick(40);await passed(0);await leave()
 await stage(-196,-165,0)
 await job(1);await take('sport')
 await drive(-198,-199,7,12,true);await drive(101,-199,7,21,true)
 await drive(103,242,9,25,true,()=>s().progress===2)
 await passed(1);await leave()
 await stage(49,388,Math.PI)
 await job(2);await encounter();await passed(2)
 await stage(-351,-396,-Math.PI/2,'sedan',-2.2)
 await job(3);await take('sedan')
 await drive(370,-396,7,21,false,()=>s().progress===4);await passed(3);await leave()
 await stage(240,450,Math.PI)
 await job(4);await take('boat')
 for(const [x,z] of [[212,520],[-243,515],[-516,468],[-506,116]]){
  await drive(x,z,23,27,false,()=>s().progress===5)
  console.log('channel',print([s().x,s().z,s().step]))
 }
 await passed(4)
 // Return the same speedboat to the west pier before accepting the heist.
 await drive(-511,109,4,9,true)
 await drive(-526,449,17,27)
 await drive(-477,470,12,22)
 await drive(-176,451,7,25,true)
 await drive(-165.7,482,1.25,10,true)
 const berth=s()
 console.log('west berth',print([berth.x,berth.z,berth.v,berth.a]))
 await leave()
 await stage(-150,396,Math.PI)
 await job(5);await encounter()
 assert.equal(s().step,2)
 await walk(-150,482,4)
 assert.equal(s().step,3)
 await walk(-160,berth.z,1.1)
 await take('boat')
 await drive(-198,518,11,16)
 await drive(-504,501,16,28)
 await drive(-509,449,17,23)
 // Lose the response offshore before pulling up to the staffed station block.
 await drive(-559,318,10,22,true)
 await hold([]);await tick(950,true)
 await drive(-493,213,13,25)
 await drive(-486,167,3,8,true)
 await leave()
 // If the chase is still active at the pier, finish via the local car
 // service. Complete its real checkout and verify the debit before the
 // ordinary return trigger, including when the shop closes over that trigger.
 if(s().stars){
  const carHere=()=>['sport','pickup','van','compact','sedan'].includes(s().near)
  await walk(-394,148,3.7,false,()=>carHere()||s().progress===6)
  if(carHere()&&s().stars&&s().progress<6){
   const amount=s().money
   const tap=async k=>{await key(k);await tick(1,true)}
   await tap('KeyU');await tap('ArrowDown');await tap('Enter')
   assert.equal(s().menu,'life')
   await tap('Enter');assert.equal(s().money,amount)
   await tap('Enter');assert.equal(s().money,amount-38);assert.equal(s().stars,0)
   console.log('PASS Copper Yard receipt',amount,s().money)
   await tap('Escape');await tap('Escape')
  }
 }
 // The last trigger opens a modal as soon as we cross its 17 m radius.
 await walk(-394,167,8,false,()=>s().menu==='receipt'&&s().progress===6&&d(s(),-394,167)<17.2)
 if(s().progress<6){
  await walk(-387.8,167,.97,false,()=>s().progress===6)
  if(s().progress<6){
   await use(/^Enter Maris/)
   // Walk away from the glazing into the apartment before waiting.
   await tick(52);await pulse(['KeyW'],77);await hold([])
   await tick(1560,true)
  }
 }
 await passed(5)
}
