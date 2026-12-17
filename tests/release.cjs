// Keyboard and pointer replay of the packaged game, without a simulation hook.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
 try{
  const page=await browser.newPage({viewport:{width:1536,height:864}}),errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
  await page.addInitScript(()=>{
   const old=CanvasRenderingContext2D.prototype.fillText,clear=CanvasRenderingContext2D.prototype.clearRect
   const log=[]
   Object.defineProperty(document,'captureText',{value:log})
   CanvasRenderingContext2D.prototype.clearRect=function(...args){
    if(this.canvas.id==='hud')log.length=0
    return clear.apply(this,args)
   }
   CanvasRenderingContext2D.prototype.fillText=function(t,...args){
    if(this.canvas.id==='hud')log.push(String(t))
    return old.apply(this,[t,...args])
   }
  })
  const wait=ms=>page.waitForTimeout(ms),press=k=>page.keyboard.press(k)
  async function expect(text){
   try{await page.waitForFunction(txt=>document.captureText.some(s=>s.includes(txt)),text,{timeout:6000})}
   catch(e){console.log('Missing',text,await page.evaluate(()=>document.captureText.slice(-22)));throw e}
   console.log('pass',text)
  }
  // File-origin SVG images can leave the whole composited game unreadable.
  async function checkCapture(){
   await page.evaluate(()=>{
    const h=document.querySelector('#hud'),q=document.createElement('canvas')
    h.getContext('2d').getImageData(0,0,1,1)
    q.getContext('2d').drawImage(h,0,0)
    q.captureStream(0).getTracks().forEach(t=>t.stop())
   })
   console.log('pass readable HUD and composited capture stream')
  }
  const first=async()=>{
   await page.waitForSelector('#boot',{state:'detached',timeout:30000})
   await checkCapture()
   await press('Enter');await page.waitForSelector('#hud.play');await wait(620)
  }
  const hold=async(k,n)=>{await page.keyboard.down(k);await wait(n);await page.keyboard.up(k)}
  await page.goto(pathToFileURL(path.join(__dirname,'../site/index.html')).href)
  await first()
  // A fresh character faces Tess instead of the original northbound camera.
  // Cross diagonally toward Maris, then follow the near wall to the entrance.
  await expect('Walk to Tess');await press('KeyK');await expect('FREE ROAM')
  await page.keyboard.down('ShiftLeft');await page.keyboard.down('KeyS')
  await hold('KeyD',1810);await wait(730)
  await page.keyboard.up('KeyS');await page.keyboard.up('ShiftLeft')
  await hold('KeyD',755)
  const prompt=async text=>{
   for(let i=0;i<8;i++){
    await wait(144)
    if(await page.evaluate(t=>document.captureText.some(s=>s.includes(t)),text))break
    await press('BracketRight')
   }
   await expect(text)
  }
  await prompt('Enter Maris')
  await press('KeyE');await expect('FLOOR 1');await prompt('Leave Maris');await hold('KeyW',1130)
  await expect('FLOOR 1');await press('KeyP');await expect('Resume');await page.waitForSelector('#photo',{state:'visible'})
  await page.reload();await first()
  await page.mouse.move(740,415)
  await page.keyboard.down('Tab');await expect('EQUIP')
  await page.mouse.move(866,415,{steps:3});await page.keyboard.up('Tab')
  await expect('PISTOL');await page.mouse.down({button:'right'});await wait(350)
  await page.mouse.down({button:'left'});await wait(62);await page.mouse.up({button:'left'})
  await expect('11 / 90');await page.mouse.up({button:'right'})
  await press('KeyR');await expect('RELOADING');await expect('12 / 89')
  await press('Digit1');await expect('FISTS')
  await page.reload();await first()
  await press('KeyF');await expect('Breaking glass');await expect('KM/H')
  await press('KeyT');await hold('KeyW',1140);await expect('Honk')
  await hold('Space',1260);await press('KeyF');await expect('Exiting vehicle');await expect('FISTS')
  // The inventory returns as soon as the door opens. Wait for the driver to
  // clear the doorway before pressing M, and check an actual phone-only row.
  await page.waitForFunction(()=>!document.captureText.some(t=>t.includes('Exiting vehicle'))&&document.captureText.includes('FISTS'),null,{timeout:6000})
  await press('KeyM');await expect('Phone');await expect('Contacts');await expect('Sandwire')
  await checkCapture()
  await press('Escape');await wait(400);await press('Escape');await expect('Resume')
  await checkCapture()
  assert.deepEqual(errors,[])
  assert(!await page.evaluate(()=>!!(window.QA||window.__game||window.__THREE__||navigator.serviceWorker?.controller)))
  console.log('pass no errors, network requests, debug globals or service worker')
 }finally{await browser.close()}
})()
