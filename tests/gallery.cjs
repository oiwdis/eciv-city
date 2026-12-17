// Run separately, after the gallery captures and videos have been generated.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs')
const folder=path.resolve(__dirname,'../screenshots/final'),tmp=path.resolve(__dirname,'../../work/final/faces')
const building=process.argv.includes('--partial')
;(async()=>{
 fs.mkdirSync(tmp,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'&&!(building&&m.text().includes('ERR_FILE_NOT_FOUND')))errors.push(m.text().slice(0,500))})
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
  await page.goto(pathToFileURL(path.join(folder,'index.html')).href)
  const ready=async()=>{
   await page.waitForFunction(()=>document.getElementById('status').hidden&&document.getElementById('frame').clientHeight>30)
  }
  const facts=async()=>{
   const v=await page.evaluate(()=>({width:document.body.scrollWidth,height:document.body.scrollHeight,viewport:innerWidth,actual:innerHeight,
    id:location.hash,selected:document.querySelector('#strip [aria-current]').getAttribute('href'),
    frame:document.getElementById('frame').getBoundingClientRect().toJSON(),links:Array.from(document.querySelectorAll('#links a:not([hidden])'),a=>a.getAttribute('href'))}))
   assert(v.width<=v.viewport+1,'overflow '+JSON.stringify(v))
   if(v.id)assert.equal(v.selected,v.id)
   for(const name of v.links)assert(fs.existsSync(path.join(folder,name)),name)
   return v
  }
  const snap=async tag=>{
   await page.waitForTimeout(200)
   const {width,height,selected}=await facts()
   console.log(tag,width,height,selected)
   await page.screenshot({path:path.join(tmp,tag+'.jpg'),quality:92,fullPage:true})
  }
  await ready()
  await snap('gallery-wide')
  await page.click('[data-mode="after"]')
  const r=(await facts()).frame
  await page.mouse.move(r.x+r.width*.3,r.y+r.height*.4)
  await page.mouse.down();await page.mouse.move(r.x+r.width*.7,r.y+r.height*.44,{steps:6});await page.mouse.up()
  assert(Math.abs(+await page.inputValue('#slider')-700)<3)
  for(const [key,mode] of [['b','before'],['a','after'],['c','split']]){
   await page.keyboard.press(key)
   assert.equal(await page.getAttribute('#viewMode [aria-pressed=true]','data-mode'),mode)
  }
  await page.click('#next');await page.waitForURL('**#places/downtown');await ready()
  await page.keyboard.press('ArrowLeft');await page.waitForURL('**#places/coast');await ready()
  await page.click('nav [data-section="rooms"]');await page.waitForSelector('body[data-section=rooms]')
  await page.click('[data-part=night]');await page.waitForURL('**#places/home-night');await ready()
  await page.click('#strip a:nth-child(2)');await page.waitForURL('**#places/store-night');await ready()
  await snap('gallery-rooms')
  await page.click('nav [data-section=people]');await page.waitForSelector('body[data-section=people]')
  await page.click('[data-part=shade]');await page.waitForURL('**#faces/9-shade');await ready()
  await page.setViewportSize({width:1280,height:720})
  await snap('gallery-people')
  await page.setViewportSize({width:390,height:844});await snap('gallery-phone')
  await page.setViewportSize({width:320,height:600});await snap('gallery-small')
  await page.setViewportSize({width:1440,height:900})
  await page.keyboard.press('Home');await page.waitForURL('**#places/coast');await ready()
  const visited=new Set()
  for(let i=0;i<(building?35:38);i++){
   if(i===17||i===35)await snap('gallery-photo-'+i)
   const state=await facts()
   visited.add(state.id)
   const {frame:r}=state
   const target=i>=17&&i<35?1.5:16/9
   assert(Math.abs(r.width/r.height-target)<.008,'distorted canvas '+state.id)
   if(i!==(building?34:37)){
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(old=>location.hash!==old&&document.querySelector('#strip [aria-current]')?.getAttribute('href')===location.hash,state.id)
    await ready()
   }
  }
  assert.equal(visited.size,building?35:38)
  let videos=0
  for(const name of ['gameplay','impact-20','impact-50','impact-80','impact-120']){
   if(building&&!fs.existsSync(path.join(folder,name+'.mp4')))continue
   await page.evaluate(name=>{location.hash=name},name)
   await page.waitForFunction(name=>document.getElementById('film').currentSrc.endsWith(name+'.mp4')&&document.getElementById('film').readyState>=1,name)
   const played=await page.evaluate(async()=>{
    const v=document.getElementById('film')
    await v.play()
    for(let k=0;k<40&&v.currentTime<.25;k++)await new Promise(resolve=>setTimeout(resolve,125))
    v.pause()
    return {duration:v.duration,time:v.currentTime,src:v.currentSrc.split('/').at(-1),frames:v.getVideoPlaybackQuality().totalVideoFrames}
   })
   console.log(name,played)
   assert(played.duration>0&&played.time>0&&played.frames>0)
   videos++
   if(name==='impact-50')await snap('gallery-videos')
  }
  await page.click('#next')
  await page.waitForURL('**#places/coast');await ready()
  assert.deepEqual(errors,[])
  console.log('PASS',visited.size,'photo pairs,',videos,'videos, pointer, keyboard, viewport, local policy')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
