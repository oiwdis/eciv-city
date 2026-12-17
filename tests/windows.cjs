// Run from project root with Playwright on NODE_PATH and ESBUILD set.
// The test bundle lives outside site/. It stages populations and records the live canvases.
const run=require('./screen.cjs'),path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict')
const src=path.resolve(__dirname,'../source'),site=path.resolve(__dirname,'../site')
const dir=path.resolve('work/windows/reel');fs.mkdirSync(dir,{recursive:true})
require('./stage-shell.cjs')(site,dir)
if(!fs.existsSync(path.join(dir,'packs')))fs.symlinkSync(path.join(site,'packs'),path.join(dir,'packs'))
const input=fs.readFileSync(path.join(src,'main.js'),'utf8').replace('ui.draw()','ui.draw();capture(now)')+'\n'+fs.readFileSync(path.join(__dirname,'window-stage.js'),'utf8')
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
 const aim=async()=>{await page.mouse.down({button:'right'});await wait(610)}
 const release=()=>page.mouse.up({button:'right'})
 const fire=async()=>{await page.mouse.down({button:'left'});await wait(44);await page.mouse.up({button:'left'})}
 await go(path.join(dir,'index.html'))
 await press('Enter',640);if((await labels()).includes('Paused'))await press('Escape',430);await press('k',180)
 for(const tag of args){
  if(tag==='cameras'){
   for(const type of ['compact','sedan','sport','pickup','van','cruiser']){
    await stage('car',type,450)
    await press('f',1650)
    assert.equal((await read()).car,type)
    await aim();await fire();await wait(185);await shot('view-'+type,false)
    await hold('ArrowLeft',788);await fire();await wait(186);await shot('side-'+type,false)
    const d=await read()
    await release()
    for(const part of ['front','left-front'])assert(d.panes.some(([n,k,b])=>n===part&&k===1&&!b))
    console.log('PASS two live views',type)
   }
   continue
  }
  console.log('Scene',tag)
  await stage(tag,0,775)
  await dump()
  await start()
  if((await labels()).includes('Paused'))await press('Escape',430)
  if(tag==='outside'||tag==='inside'||tag==='vault'){
   await press('3',295);await aim()
   await dump()
   await fire();await wait(120)
   if(tag!=='vault')await shot(tag)
   await wait(550);await dump()
   if(tag==='vault'){
    await fire();await wait(450);await release();await wait(670)
    await dump();await press('Space',185);await shot(tag)
   }else await release()
   await wait(980)
  }
  if(tag==='upper'||tag==='dive'){
   await kb.down('Shift');await kb.down('w');await wait(tag==='upper'?100:490)
   await kb.press('Space');await wait(90);await kb.up('w');await kb.up('Shift')
   await dump();await wait(tag==='upper'?630:120);await shot(tag);await wait(1640)
  }
  if(tag==='ball'){await press('g',410);await shot(tag);await wait(1040)}
  if(['car','eject','crash'].includes(tag)){
   await press('f',1440);await dump()
   if(tag==='car'){
    await aim();await fire();await wait(350);await shot('windshield')
    await wait(400);await fire();await wait(600);await hold('ArrowLeft',790);await wait(300)
    await fire();await wait(110);await shot(tag);await wait(390);await fire();await wait(610);await release()
   }else{
    await kb.down('w')
    await page.waitForFunction(t=>t==='eject'?testRec.read().fallen:!!testRec.read().inside,tag,{timeout:4400}).catch(()=>{})
    await kb.up('w');await shot(tag);await wait(1340)
    if(tag==='eject'){
     await dump()
     await page.waitForFunction(()=>!testRec.read().fallen,null,{timeout:6500})
     await wait(315);await shot('recovery',false)
    }
   }
  }
  await stop(tag);await dump()
  const d=await read(),glass=d.events.filter(e=>e[0]==='glass'),broken=glass.filter(e=>e[2]==='shatter')
  const actor=d.events.find(e=>e[0]==='actor')
  if(tag==='outside'||tag==='inside'){
   assert.equal(d.events[0][2],'crack')
   assert(actor);assert.equal(d.events[1],actor)
   assert.equal(actor[4],38.72);assert.equal(!!d.inside,tag==='inside')
   assert(tag==='inside'?actor[5]<glass[0][3]:actor[5]>glass[0][3])
  }
  if(tag==='vault'||tag==='dive')assert(d.inside?.includes('Palm Cut')&&d.xyz[0]>-386&&!d.travel)
  if(tag==='vault'){assert.equal(glass[0][2],'crack');assert.equal(d.hp+d.armor,200)}
  if(tag==='dive')assert.equal(d.hp+d.armor,196)
  if(tag==='upper')assert(!d.inside&&!d.travel&&d.xyz[1]<.11&&d.xyz[0]<-386&&d.hp+d.armor<196)
  if(tag==='crash')assert(d.car&&d.inside?.includes('Diner')&&broken.some(e=>e[1]===25))
  if(tag==='crash'){
   await check('Drive outside');await press('e',600)
   const moved=await read();assert(moved.car&&!moved.inside)
   console.log('PASS Drive outside via E')
  }
  if(tag==='car'){
   for(const part of ['front','left-front'])assert(d.panes.some(([n,k,b])=>n===part&&b&&k===2))
   assert(glass.some(e=>e[1]===26))
  }
  if(tag==='eject')assert(!d.car&&!d.fallen&&d.hp+d.armor<200&&broken.some(e=>e[1]==='front'))
  if(!actor)assert(broken.length>0)
  console.log('PASS',tag,(await labels()).slice(-7))
 }
},'windows')
