// Run from the project root with Playwright on NODE_PATH and desktop Chrome installed.
// node outputs/tests/windows-fps.cjs [sample-ms]
// The only setup in the document is an ordinary save in an isolated Chrome profile.
// No game internals, injected frame clock, HUD instrumentation or server.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const os=require('node:os'),{createHash}=require('node:crypto')
const duration=Number(process.argv[2]||7000)
assert(Number.isSafeInteger(duration)&&duration>=1000&&duration<=120000,'Expected sample duration in milliseconds')
const output=path.join(process.env.ECIV_CAPTURE_DIR||__dirname,'windows-fps.json')
const proof=path.resolve(__dirname,'../../work/windows/fps')
const site=path.resolve(__dirname,'../site'),url=pathToFileURL(path.join(site,'index.html'))
const grades=['Low','Medium','High','Ultra']
const saveKey='eciv.city.save.1'
const round=n=>Math.round(n*100)/100
const samples={started:new Date().toISOString(),status:'running',duration,
 host:{platform:os.platform(),os:os.release(),arch:os.arch(),model:os.cpus()[0]?.model,ramGiB:round(os.totalmem()/2**30)},
 buildSha256:createHash('sha256').update(fs.readFileSync(path.join(site,'eciv.js'))).digest('hex'),
 mode:'Visible fullscreen Chrome, native viewport, local release, 100% scale, normal saved sports car, keyboard input, display rAF intervals',
 measurements:{},errors:[],outside:[]}
if(os.platform()==='darwin'){
 try{samples.host.model=execFileSync('sysctl',['-n','machdep.cpu.brand_string'],{encoding:'utf8'}).trim()}catch{}
}
function save(){
 fs.writeFileSync(output+'.tmp',JSON.stringify(samples,null,2)+'\n')
 fs.renameSync(output+'.tmp',output)
}
function summarize(delays){
 const sorted=[...delays].sort((a,b)=>a-b)
 const n=delays.length,elapsed=delays.reduce((a,b)=>a+b,0)
 const pct=p=>round(sorted[Math.ceil(n*p)-1])
 return {fps:round(1000*n/elapsed),n,ms:round(elapsed),p50ms:pct(.50),p95ms:pct(.95),p99ms:pct(.99),maxMs:pct(1)}
}
// Everything in this function runs on the browser's own rAF clock. The first
// callback starts the clock. Each later timestamp contributes one interval.
function measure(ms){
 return new Promise((resolve,reject)=>{
  const delays=[],w=innerWidth,h=innerHeight
  let start,last
  const expired=setTimeout(()=>finish('Timed out waiting for visible frames'),ms+12500)
  const blur=()=>finish('Window lost focus during measurement')
  function finish(reason){
   clearTimeout(expired)
   removeEventListener('blur',blur)
   document.removeEventListener('visibilitychange',blur)
   if(reason)reject(Error(reason))
   else resolve(delays)
  }
  function step(t){
   if(document.visibilityState!=='visible'||!document.hasFocus())return blur()
   if(innerWidth!==w||innerHeight!==h)return finish('Viewport resized during measurement')
   if(start===undefined)start=t
   else delays.push(Math.round((t-last)*1000)/1000)
   last=t
   if(t-start>=ms)finish()
   else requestAnimationFrame(step)
  }
  addEventListener('blur',blur)
  document.addEventListener('visibilitychange',blur)
  requestAnimationFrame(step)
 })
}
async function main(){
 fs.mkdirSync(proof,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:false,args:[
  '--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--start-fullscreen','--no-first-run','--disable-background-networking'
 ]})
 try{
  const page=await browser.newPage({viewport:null})
  const wait=n=>page.waitForTimeout(n)
  const press=k=>page.keyboard.press(k)
  samples.version=browser.version()
  page.on('pageerror',e=>samples.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')samples.errors.push(m.text().slice(0,500))})
  page.on('request',r=>{if(!r.url().startsWith('file:///'))samples.outside.push(r.url())})
  const cdp=await page.context().newCDPSession(page)
  const {windowId,bounds}=await cdp.send('Browser.getWindowForTarget')
  if(bounds.windowState!=='fullscreen')await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'fullscreen'}})
  await page.bringToFront()
  for(let attempt=0;attempt<4;attempt++){
   await wait(1150)
   if((await cdp.send('Browser.getWindowBounds',{windowId})).bounds.windowState==='fullscreen')break
   await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'fullscreen'}})
  }
  await wait(1600)
  async function screen(){
   const {bounds}=await cdp.send('Browser.getWindowBounds',{windowId})
   const state=await page.evaluate(()=>({
    visible:document.visibilityState,focus:document.hasFocus(),w:innerWidth,h:innerHeight,
    screenW:screen.width,screenH:screen.height,dpr:devicePixelRatio
   }))
   assert.equal(bounds.windowState,'fullscreen','Chrome left fullscreen')
   assert.equal(state.visible,'visible')
   assert(state.focus,'Chrome must stay focused')
   return {...state,bounds}
  }
  samples.screen=await screen()
  console.log('Chrome',samples.version,samples.host,samples.screen)
  // A distinct URL starts a new document for each pass. No change to eciv.js,
  // random state, rendering, timing, or player coordinates.
  await page.addInitScript(key=>{
   const grade=Number(new URLSearchParams(location.search).get('grade'))
   if(location.protocol==='file:')localStorage.setItem(key,JSON.stringify({
    grade,introDone:true,station:1,scale:1,upscale:false,garage:{type:'sport',color:0xffb02f}
   }))
  },saveKey)
  const state=async()=>page.evaluate(key=>{
   const {played,grade,scale,upscale,station,garage}=JSON.parse(localStorage.getItem(key))
   return {played,grade,scale,upscale,station,garage}
  },saveKey)
  // Before and after photographs are outside the timer. Compare only scenery
  // along the flanks of the frame, away from the player and HUD panels.
  async function picture(label){
   const file=path.join(proof,label+'.jpg')
   const bytes=await page.screenshot({path:file,quality:84,type:'jpeg',scale:'css'})
   const rgb=await page.evaluate(async b64=>{
    const jpg=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/jpeg'})
    const img=await createImageBitmap(jpg)
    const canvas=new OffscreenCanvas(96,36),ctx=canvas.getContext('2d')
    for(const [i,x] of [.095,.665].entries()){
     ctx.drawImage(img,x*img.width,.32*img.height,.24*img.width,.36*img.height,i*48,0,48,36)
    }
    img.close()
    return Array.from(ctx.getImageData(0,0,96,36).data)
   },bytes.toString('base64'))
   return {name:path.basename(file),rgb}
  }
  async function trial(grade,name,phase){
   const drive=phase==='drive',label=name+'-'+phase
   url.search=new URLSearchParams({grade,phase}).toString()
   await page.goto(url.href,{waitUntil:'load',timeout:65000})
   await page.waitForSelector('#boot',{state:'detached',timeout:80000})
   await press('Enter')
   await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.played===true,saveKey,{timeout:5500})
   await wait(480)
   // The native window can briefly drop pointer capture just after startup.
   // Resume using the normal pause control, before collecting any samples.
   const resume=async()=>{
    if(!await page.locator('#hud.play').count()){
     console.log('Resuming before',label)
     await press('Escape');await wait(430)
    }
    await page.waitForSelector('#hud.play',{timeout:3000})
   }
   await resume()
   if(drive){
    await press('f')
    await wait(2150)
    // Only a seated driver can change the saved radio station. Allow the
    // door animation longer if this preset needed more time to warm up.
    for(let i=0;i<10;i++){
     await press('t')
     if((await state()).station===2)break
     await wait(270)
    }
   }
   const initial=await state()
   assert.equal(initial.grade,grade,label+' preset mismatch')
   assert.equal(initial.scale,1)
   assert.equal(initial.upscale,false)
   assert.equal(initial.station,drive?2:1,label+' seat check failed')
   const render=await page.evaluate(()=>{
    const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl2')
    const ext=gl?.getExtension('WEBGL_debug_renderer_info')
    return {w:canvas.width,h:canvas.height,display:!!document.getElementById('display'),
     gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER)}
   })
   assert(render.w>0&&render.h>0)
   await wait(drive?220:720)
   await resume()
   const before=await picture(label+'-start')
   await wait(260)
   const begin=await screen()
   let delays
   await page.keyboard.down('w')
   try{
    const sampling=page.evaluate(measure,duration)
    // Full throttle down the beach can end the driving phase in a
    // high-speed ejection. Drive for the whole trial using two short inputs.
    const input=async()=>{
     if(!drive||duration<4000)return
     await wait(1080);await page.keyboard.up('w')
     await wait(2420);await page.keyboard.down('w')
     await wait(Math.min(575,duration-3500));await page.keyboard.up('w')
    }
    ;[delays]=await Promise.all([sampling,input()])
   }finally{await page.keyboard.up('w')}
   const end=await screen()
   const after=await picture(label+'-end')
   await press('t')
   const final=await state()
   assert.equal(final.grade,grade)
   assert.equal(final.station,drive?3:1,label+' no longer in expected input mode')
   assert.deepEqual([begin.w,begin.h,begin.dpr],[end.w,end.h,end.dpr])
   let changed=0
   for(let i=0;i<before.rgb.length;i+=4){
    const delta=j=>Math.abs(before.rgb[i+j]-after.rgb[i+j])
    if(delta(0)+delta(1)+delta(2)>=60)changed++
   }
   const sceneryChangePct=round(400*changed/before.rgb.length)
   assert(sceneryChangePct>4,label+' appears stationary. Inspect proof images.')
   const result={...summarize(delays),...render,begin,end,initial,final,keys:drive?'Enter F T W x 1080 ms, coast 2420 ms, W x 575 ms, coast, T':'Enter W T',
    sceneryChangePct,proof:[before.name,after.name],frameMs:delays}
   console.log(label,result.fps,'FPS, p95',result.p95ms,'ms,',render.w+'x'+render.h,'scene change',sceneryChangePct+'%')
   return result
  }
  for(const [grade,name] of grades.entries()){
   const entry=samples.measurements[name]={}
   for(const phase of ['walk','drive']){
    entry[phase]=await trial(grade,name,phase)
    save()
   }
   entry.combined=summarize([...entry.walk.frameMs,...entry.drive.frameMs])
   console.log(name,'combined',entry.combined)
   save()
  }
  assert.deepEqual(samples.outside,[],'Non-file page requests')
  assert.deepEqual(samples.errors,[],'Browser errors')
  samples.status='passed'
 }finally{await browser.close()}
}
main().catch(e=>{
 samples.status='failed'
 samples.failure=e.message
 console.error(e)
 process.exitCode=1
}).finally(()=>{
 samples.ended=new Date().toISOString()
 save()
 console.log(samples.status,output)
})
