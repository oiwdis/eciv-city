const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
 try{
  for(const noGPU of [false,true]){
   const errors=[],page=await browser.newPage({viewport:{width:1280,height:800}})
   page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(fallback=>{
    if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
    // Observe the last public HUD frame. Wait for the active page and its
    // transition to complete before dragging in the local display space.
    const paint=CanvasRenderingContext2D.prototype.fillText,clear=CanvasRenderingContext2D.prototype.clearRect
    const rows=document.displayRows=[]
    CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...rest){
     if(this.canvas.id==='hud'){
      const t=this.getTransform(),ratio=innerWidth/this.canvas.width
      rows.push({title:String(s),x:(x*t.a+t.e)*ratio,y:(y*t.d+t.f)*ratio,scale:t.a*ratio})
     }
     return paint.call(this,s,x,y,...rest)
    }
    CanvasRenderingContext2D.prototype.clearRect=function(...args){
     if(this.canvas.id==='hud')rows.length=0
     return clear.apply(this,args)
    }
    // Observe the public WebGPU upload call without adding a game hook.
    if(!fallback&&globalThis.GPUQueue){
     const copy=GPUQueue.prototype.copyExternalImageToTexture
     document.displayCopies=[]
     GPUQueue.prototype.copyExternalImageToTexture=function(src,dst,extent){
      if(src.source?.id==='world'){
       const t=dst.texture,s=src.source
       document.displayCopies.push([t.width,t.height,s.width,s.height])
      }
      return copy.call(this,src,dst,extent)
     }
    }
    const key='eciv.city.save.1'
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({grade:1,money:1735,progress:3,scale:.75,upscale:true}))
   },noGPU)
   await page.goto(pathToFileURL(path.join(__dirname,'../site/index.html')).href)
   const boot=()=>page.waitForSelector('#boot',{state:'detached',timeout:60000})
   const press=k=>page.keyboard.press(k)
   const screen=async label=>{
    await page.waitForFunction(s=>document.displayRows.some(q=>q.title===s),label,{timeout:4500})
    await page.waitForTimeout(310)
   }
   const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('eciv.city.save.1')))
   await boot();await press('Enter');await page.waitForSelector('#hud.play')
   const before=await state()
   const hasGPU=await page.locator('#display').count()
   if(noGPU)assert(!hasGPU)
   console.log('Backend',hasGPU?'WebGPU display / WebGL2':'WebGL2')
   await press('p')
   await page.locator('#photo').waitFor({state:'visible'})
   const slide=async(id,key)=>{await page.locator('#'+id).focus();await press(key)}
   await slide('sunTime','Home');await slide('iris','ArrowRight');await slide('lens','End')
   await page.locator('#stock').selectOption('2')
   await page.mouse.move(410,260);await page.mouse.down();await page.mouse.move(440,280,{steps:4});await page.mouse.up()
   await page.keyboard.down('w');await page.waitForTimeout(280);await page.keyboard.up('w')
   if(!noGPU){
    await page.locator('#trace').click()
    await page.waitForSelector('#savePhoto:enabled',{timeout:120000})
    const download=page.waitForEvent('download')
    await page.locator('#savePhoto').click()
    const p=await (await download).path()
    const bin=require('node:fs').readFileSync(p)
    assert.equal(bin.toString('ascii',1,4),'PNG');assert(bin.length>10000);console.log('traced PNG',bin.length)
   }
   await press('Escape');await page.waitForSelector('#hud.play')
   const after=await state()
   for(const k of ['money','progress','clips','garage','scale','upscale','grade'])assert.deepEqual(after[k],before[k])
   await press('Escape');await screen('Paused')
   await press('KeyS');await screen('Preset')
   for(const val of [2,3,0,1]){
    await press('Enter');await page.waitForTimeout(190)
    assert.equal((await state()).grade,val)
   }
   // Drag the resolution slider, nudge it from the keyboard, check persistence.
   await screen('Resolution scale')
   const slider=await page.evaluate(()=>{
    const {scale}=document.displayRows.find(q=>q.title==='Resolution scale')
    const pos=pct=>innerWidth/2+(-166+582*(pct-55)/70)*scale
    return {start:pos(75),end:pos(110),y:innerHeight/2+16*scale}
   })
   await page.mouse.move(slider.start,slider.y);await page.mouse.down()
   await page.mouse.move(slider.end,slider.y,{steps:4});await page.mouse.up()
   await page.waitForTimeout(250)
   assert.equal((await state()).scale,1.10)
   await press('ArrowLeft');await page.waitForTimeout(170)
   assert.equal((await state()).scale,1.05)
   await press('Escape');await screen('Paused');await press('Escape')
   await page.waitForTimeout(350)
   if(hasGPU){
    const copies=await page.evaluate(()=>document.displayCopies)
    assert(copies.length>3)
    assert(new Set(copies.map(a=>a[0])).size>=3)
    assert(copies.every(([w,h,x,y])=>w===x&&h===y),'WebGPU cropping after a resolution change')
    console.log('PASS WebGPU texture reallocations across',new Set(copies.map(a=>a[0])).size,'widths')
   }
   await page.reload();await boot()
   assert.equal((await state()).scale,1.05)
   assert.deepEqual((await state()).progress,3)
   assert.equal(await page.evaluate(()=>Boolean(window.QA||window.__game||window.__THREE__)),false)
   assert.deepEqual(errors,[]);console.log('PASS settings, photo controls, progression, offline, release globals')
   await page.close()
  }
 }finally{await browser.close()}
})()
