// Run from project root with Playwright on NODE_PATH and ESBUILD set.
// The test bundle lives outside site/. It stages populations and records the live canvases.
const run=require('./screen.cjs'),path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict')
const src=path.resolve(__dirname,'../source'),site=path.resolve(__dirname,'../site')
const dir=path.resolve('work/round2/reel');fs.mkdirSync(dir,{recursive:true})
require('./stage-shell.cjs')(site,dir)
if(!fs.existsSync(path.join(dir,'packs')))fs.symlinkSync(path.join(site,'packs'),path.join(dir,'packs'))
const input=fs.readFileSync(path.join(src,'main.js'),'utf8').replace('ui.draw()','ui.draw();capture(now)')+'\n'+fs.readFileSync(path.join(__dirname,'round2-stage.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'route.js'),'utf8')
execFileSync(process.env.ESBUILD||'esbuild',['--bundle','--format=iife','--target=chrome110,safari16.4','--outfile='+path.join(dir,'eciv.js')],{input,cwd:src})
const args=process.argv.slice(2)
run(async({page,go,wait,press,hold,labels,shot,check,click,scratch,ensure,output})=>{
 const kb=page.keyboard
 const stage=async(tag,i=0,ms=420)=>{await page.evaluate(a=>testRec.stage(...a),[tag,i]);await wait(ms)}
 const read=()=>page.evaluate(()=>testRec.read())
 const dump=async()=>console.log(JSON.stringify(await read()))
 const start=async()=>{await ensure(); console.log('Recording',await page.evaluate(()=>testRec.startClip()));await wait(525)}
 const stop=async name=>{
  await wait(640)
  const {frames,bytes}=await page.evaluate(()=>testRec.stopClip())
  fs.writeFileSync(path.join(process.env.ECIV_CAPTURE_DIR?output:scratch,name+'.webm'),Buffer.from(bytes,'base64'))
  console.log('Video',name,frames,'frames')
 }
 if(args.includes('story'))await page.addInitScript(()=>{if(!localStorage.getItem('eciv.city.save.1'))localStorage.setItem('eciv.city.save.1',JSON.stringify({played:true,progress:6,grade:1,blood:false,money:1873}))})
 await go(path.join(dir,'index.html'))
 await press('Enter',640)
 if((await labels()).includes('Paused'))await press('Escape',430)
 try{
 for(const name of args){
  console.log('Case',name)
  if(name==='variants'){
   await press('k');assert.equal((await read()).guide,undefined)
   await stage('talk',0);await press('e');await press('1');const first=(await read()).reply
   await press('e');await press('1');assert.notEqual((await read()).reply,first)
   console.log('PASS skip and greeting memory')
   for(const t of ['night','day']){
    await stage(t)
    await press('2');await press('e');await click('Rob')
    const q=await read()
    console.log(t,'night factor',q.night,'pending',q.pending,'unseen',q.unseen)
    if(t==='night')assert(q.unseen&&!q.stars)
    else{
     assert(q.pending!=null&&!q.stars)
     await stage('callerGone');const u=await read()
     assert(u.interrupted&&!u.pending&&!u.stars)
     await wait(3720);assert.equal((await read()).stars,0)
    }
   }
   console.log('PASS day / night visibility and loss of a caller')
   await stage('loot',0,2320);await check('Loot')
   const cash=(await read()).money
   await press('e',250);await press('d',450)
   const canceled=await read();assert.equal(canceled.loot,undefined);assert.equal(canceled.money,cash)
   await stage('elapsed');assert(!(await read()).alive)
   console.log('PASS movement cancellation and body expiry')
   await stage('reset');await stage('door',1);await press('e',840)
   await stage('offline')
   await hold('w',2560);await check('Rob Sunwash')
   await press('e',1800)
   const delay=await read();assert(delay.bag>0&&delay.stars===0)
   await hold('s',2510);await press('e',300)
   const out=await read();assert(out.bank==='escape'&&out.bag>0&&out.bag<1200&&out.money===delay.money)
   await wait(2110);assert((await read()).stars>=3)
   console.log('PASS offline camera fixture, delayed alert, partial bag, unchanged wallet')
  }
  if(name==='people'){
   await stage('talk')
   await start()
   const names=new Set()
   for(let i=0;i<3;i++){
    if(i)await stage('talk',i,620)
    if((await labels()).includes('Paused'))await press('Escape',430)
    await press('e',340);await check('Greet',1200)
    const n=(await read()).name
    names.add(n)
    await shot('talk-'+(i+1));await wait(300)
    await click(['Greet','Ask for directions','Insult'][i])
    const q=await read()
    console.log(n,q.mood,q.reply)
    assert.equal(q.mood,i===2?'angry':'friendly')
    if(i===1)assert(q.waypoint)
    if(i===2)assert(q.hostile)
    await wait(260);await shot('reply-'+(i+1));await wait(1220)
   }
   assert.equal(names.size,3)
   await stop('talk')
  }
  if(['unseen','witness','interrupt','officer'].includes(name)){
   await stage(name)
   const video=['unseen','witness'].includes(name),before=await read()
   if(video)await start()
   await press('2');await press('e',400);await check('Rob',1500)
   await wait(350);await click('Rob')
   const q=await read()
   assert(q.money>before.money);assert.equal(q.mood,'scared')
   if(name==='unseen'){
    assert(q.unseen&&!q.stars);await shot('unseen');await wait(2460);await stop('unseen')
    const late=await read();assert(!late.stars&&!late.patrol.length)
   }else if(name==='officer')assert(q.stars&&!q.pending)
   else if(name==='interrupt'){
    assert(q.pending!=null);await press('3');await page.mouse.down({button:'right'});await wait(440);await page.mouse.up({button:'right'})
    assert((await read()).interrupted);await shot('stopped');await wait(3500);assert.equal((await read()).stars,0)
   }else{
    await check('Witness reporting',1300);assert(!q.stars&&q.pending!=null)
    await wait(1160);await shot('reporting')
    await page.waitForFunction(()=>testRec.read().patrol.length,null,{timeout:6800})
    const first=await read()
    console.log('Arrival start',first.patrol)
    assert(first.stars&&first.patrol[0][3]>=39)
    await hold('ArrowRight',1610)
    await page.waitForFunction(()=>testRec.read().patrol.some(c=>c[3]<20),null,{timeout:13000})
    await wait(470);const last=await read()
    console.log('Arrival end',last.patrol)
    await shot('patrol');await wait(940)
    await stop('witness')
    assert(last.patrol[0][3]<first.patrol[0][3])
   }
  }
  if(name==='loot'){
   for(let i=0;i<2;i++){
    await stage('loot',i,2330);await check('Loot',2000)
    const before=await read()
    await start();await press('e',260);await check('SEARCHING',520)
    await shot(i?'search-patrol':'search')
    await check('Picked up',1900)
    await wait(430);await shot(i?'loot-patrol':'loot')
    const q=await read();assert(q.money>before.money)
    if(i)assert(q.pending!=null)
    await wait(445);await stop(i?'loot-patrol':'loot')
    assert(!(await labels()).some(a=>a.includes('Loot')))
   }
  }
  if(name==='intro'){
   await check('Walk to Tess');await start()
   await hold('w',2030);await check('Talk to Tess');await press('e',750);await click('Take the keys')
   if((await labels()).includes('Paused'))await press('Escape',430)
   await hold('s',985);await press('f');await check('KM/H')
   await kb.down('w');await check('Brake at Lio',8300);await kb.up('w')
   await hold('Space',2230);await check('Open your phone')
   await press('m',600);await click('Map');await wait(840);await click('Set route to Lio');await click('Open Jobs')
   await wait(1060);await click('Set waypoint');await check('Stop and press F')
   await press('f',1490);await dump()
   await stop('intro')
   if(!args.includes('meet'))continue
   await start()
   for(let k=0;k<28;k++){
    const {x,z,yaw}=await read()
    if((await labels()).some(t=>t.includes('Talk to Lio')))break
    const [tx,tz]=await page.evaluate(()=>route.nextPoint([-389.5,85,1.22,.38]))
    const angle=Math.atan2(x-tx,z-tz)-yaw,s=Math.sin(angle),c=Math.cos(angle)
    const v=Math.hypot(x-tx,z-tz),fast=v>4
    const keys=[...(fast?['Shift']:[]),...(Math.abs(s)>.38?[s>0?'a':'d']:[]),...(Math.abs(c)>.38?[c>0?'w':'s']:[])]
    for(const code of keys)await kb.down(code)
    await wait(Math.max(132,Math.min(840,785*v/(fast?6.42:2.51))))
    for(const code of keys)await kb.up(code)
    await wait(90)
   }
   await wait(250);await dump();await check('Talk to Lio',1220)
   await press('e',735);await check('Accept job');await shot('lio')
   await click('Accept job');await wait(820);await shot('job-start')
   assert.equal((await read()).job,0);await stop('meet')
  }
  if(name==='aim'){
   await stage('reset')
   await stage('door',2);await press('e',900)
   assert.equal((await read()).inside,215)
   await press('3');await page.mouse.down({button:'right'});await wait(690);await page.mouse.up({button:'right'})
   const q=await read();assert.equal(q.bank,'fill')
   await shot('alternate',false);await wait(1000);assert((await read()).stars>=3)
  }
  if(name==='jobs'){
   if((await read()).guide!=null)await press('k')
   assert.equal((await read()).guide,undefined)
   await stage('reset')
   await stage('nudge');await check('Open Jobs');assert((await read()).nudge);await shot('nudge')
   await stage('near',6);await press('e');await check('Accept job');await shot('offer');await click('Accept job')
   assert.equal((await read()).job,6)
   await stage('racestart');await press('f',2150);assert.equal((await read()).step,1)
   await stage('clock');await check('Retry checkpoint');await shot('failure')
   await click('Retry checkpoint')
   const q=await read();assert.equal(q.job,6);assert.equal(q.step,1);assert(q.car);await shot('retry')
  }
  if(['story','bank','third'].includes(name)){
   const i=name==='story'?0:name==='bank'?1:2
   if(!i){
    assert.equal((await read()).progress,6)
    await stage('near',9);await press('e');await check('Accept job');await shot('cleo');await click('Accept job')
    assert.equal((await read()).job,9)
   }else if((await read()).guide!=null)await press('k')
   if(i!==2)await stage('ride',i)
   await stage('door',i)
   if(name!=='third')await start()
   await press('e',990);await dump()
   const before=await read();assert.equal(before.inside,[155,36,215][i])
   await hold('w',2560);await wait(240);await check('Rob ',1560)
   await shot('lobby-'+i)
   await press('e',540);await check('Filling the bag',1700);await wait(1950)
   await shot('bank-'+i);await dump()
   const q=await read();assert(q.bag>0&&q.stars>=3&&q.money===before.money)
   await check('Leave or visit',9100);await shot('bag-'+i)
   if(name==='third'){
    await hold('d',2380);await hold('w',1780);await wait(140);await dump()
    await check('Open vault',1200);await press('e',670);await check('Opening the vault')
    await shot('vault');await check('Take the cash outside',8500)
    assert.equal((await read()).bag,2700)
    console.log('PASS vault');continue
   }
   await hold('s',2520);await wait(240);await dump()
   await press('e',180);await dump()
   assert.equal((await read()).bank,'escape')
   await press('f',250);await kb.down('w')
   await check('KM/H',5500)
   await wait(2200);await shot('escape-'+i)
   await stop(name)
   await dump()
   await check('Continue',19500)
   await kb.up('w')
   const paid=await read();await shot(i?'receipt':'story-receipt')
   assert.equal(paid.money-before.money,i?1200:3000);assert(paid.hold[i?'36':'155']>Date.now())
   if(!i)assert.equal(paid.save,7)
   await click('Continue')
   {
    await page.reload();await page.waitForSelector('#boot',{state:'detached',timeout:80000})
    const restore=await read();assert.equal(restore.money,paid.money);assert.deepEqual(restore.hold,paid.hold)
    await press('Enter',400)
   }
  }
  console.log('PASS',name)
 }
 }catch(e){await dump();throw e}
})
