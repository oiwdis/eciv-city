// Dedicated fresh Chrome profile, no emulated viewport, real window and GPU.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
module.exports=async (task,folder='round2',observe=true)=>{
 const output=process.env.ECIV_CAPTURE_DIR?path.resolve(process.env.ECIV_CAPTURE_DIR,folder):path.resolve(__dirname,'../screenshots',folder),scratch=path.resolve('work',folder)
 fs.mkdirSync(output,{recursive:true});fs.mkdirSync(scratch,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:false,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--start-fullscreen','--no-first-run','--disable-background-networking']})
 const page=await browser.newPage({viewport:null}),errors=[]
 page.on('pageerror',e=>{console.log('error',e.stack?.slice(0,650));errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log('error',m.text().slice(0,312));errors.push(m.text())}})
 page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
 // Log browser focus changes alongside time-sensitive input checks.
 page.on('console',m=>{if(m.text().startsWith('Window event '))console.log(m.text())})
 await page.addInitScript(()=>{
  for(const event of ['blur','focus','pointerlockchange','visibilitychange','pointerlockerror'])(event.startsWith('pointer')?document:window).addEventListener(event,()=>{
   console.log('Window event '+[event,Math.round(performance.now()),document.visibilityState,document.hasFocus(),!!document.pointerLockElement].join(' '))
  })
 })
 const wait=ms=>page.waitForTimeout(ms),press=async(k,n=162)=>{await page.keyboard.press(k);await wait(n)}
 const hold=async(k,n)=>{await page.keyboard.down(k);await wait(n);await page.keyboard.up(k)}
 const screen=async()=>page.evaluate(()=>[innerWidth,innerHeight,screen.width,screen.height,devicePixelRatio,document.visibilityState,document.hasFocus()])
 try{
  const cdp=await page.context().newCDPSession(page)
  const {windowId,bounds}=await cdp.send('Browser.getWindowForTarget')
  if(bounds.windowState!=='fullscreen')await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'fullscreen'}})
  await page.bringToFront()
  for(let attempt=0;attempt<4;attempt++){
   await wait(1150)
   if((await cdp.send('Browser.getWindowBounds',{windowId})).bounds.windowState==='fullscreen')break
   await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'fullscreen'}})
  };await wait(1570)
  // A macOS Space transition can finish after Chrome has reported its
  // initial window bounds. Give it time to settle before a last retry.
  if((await cdp.send('Browser.getWindowBounds',{windowId})).bounds.windowState!=='fullscreen'){
   console.log('Waiting for native full screen',await screen())
   await wait(3200);await page.bringToFront()
   const current=await cdp.send('Browser.getWindowForTarget')
   if(current.bounds.windowState!=='fullscreen'){
    await cdp.send('Browser.setWindowBounds',{windowId:current.windowId,bounds:{windowState:'fullscreen'}})
    await wait(3200)
   }
  }
  const dims=await screen(),s=await cdp.send('Browser.getWindowBounds',{windowId})
  console.log('Chrome',browser.version(),'screen',dims,'window',s.bounds)
  const html=s.bounds.windowState!=='fullscreen'
  const tryPageScreen=async()=>{
   if(!html||await page.evaluate(()=>!!document.fullscreenElement))return
   await page.evaluate(()=>document.addEventListener('keydown',e=>{
     if(e.code==='F8')document.documentElement.requestFullscreen().catch(e=>console.log(e.message))
   },{once:true}))
   await press('F8',1350)
   console.log('HTML fullscreen',await screen(),await page.evaluate(()=>!!document.fullscreenElement))
  }
  if(observe)await page.addInitScript(()=>{
   const original=CanvasRenderingContext2D.prototype.fillText,clear=CanvasRenderingContext2D.prototype.clearRect
   document.labels=[]
   CanvasRenderingContext2D.prototype.clearRect=function(...a){if(this.canvas.id==='hud')document.labels.length=0;return clear.apply(this,a)}
   CanvasRenderingContext2D.prototype.fillText=function(t,x,y,...a){
    if(this.canvas.id==='hud'){const m=this.getTransform();document.labels.push([String(t),(x*m.a+m.e)*innerWidth/this.canvas.width,(y*m.d+m.f)*innerHeight/this.canvas.height])}
    return original.call(this,t,x,y,...a)
   }
  })
  const ensure=async()=>{
   if(html){
    await tryPageScreen()
    const current=await screen()
    assert(await page.evaluate(()=>!!document.fullscreenElement))
    assert.equal(current[0],current[2]);assert(current[1]>=current[3]*.87)
    assert.equal(current[5],'visible');assert.equal(current[6],true)
    return
   }
   if((await cdp.send('Browser.getWindowBounds',{windowId})).bounds.windowState!=='fullscreen'){
    console.log('Reentering full screen')
    await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'fullscreen'}})
    await wait(1240)
   }
   assert.equal((await cdp.send('Browser.getWindowBounds',{windowId})).bounds.windowState,'fullscreen')
   const current=await screen()
   assert.equal(current[5],'visible');assert.equal(current[6],true)
  }
  const shot=async(name,saved=true)=>{
   await ensure()
   await wait(95)
   const f=path.join(saved?output:scratch,name+'.jpg')
   await page.screenshot({path:f,type:'jpeg',quality:92})
   console.log(name,await screen())
  }
  const labels=()=>page.evaluate(()=>document.labels.map(a=>a[0]))
  const click=async text=>{
   const q=await page.evaluate(t=>document.labels.find(a=>a[0]===t),text)
   if(!q)throw Error('No button '+text)
   await page.mouse.click(q[1]+3,q[2]);await wait(275)
  }
  const check=async(t,ms=5500)=>page.waitForFunction(t=>document.labels.some(a=>a[0].includes(t)),t,{timeout:ms})
  const go=async(file=path.resolve(__dirname,'../site/index.html'))=>{
   await page.goto(pathToFileURL(file).href)
   await page.waitForSelector('#boot',{state:'detached',timeout:80000})
   await wait(320);await tryPageScreen()
  }
  await task({page,go,wait,press,hold,labels,shot,check,click,screen,scratch,output,browser,errors,ensure})
  assert.deepEqual(errors,[])
  console.log('PASS no runtime errors or outside page requests')
 }catch(e){
  console.error(e.message)
  console.log('Last HUD',await page.evaluate(()=>document.labels?.map(t=>t[0]).slice(-26)).catch(()=>null))
  await page.screenshot({path:path.join(scratch,'last-failure.jpg'),quality:88,timeout:4500}).catch(()=>{})
  process.exitCode=1
 }finally{await browser.close()}
}
