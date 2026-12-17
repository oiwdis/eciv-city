// Exercise the same production Canvas text geometry at all target sizes.
// The browser's own glyph metrics account for size, alignment and maxWidth.
const fs=require('node:fs'),assert=require('node:assert/strict')
module.exports=async({page,press,stage,errors,wait,ensure,labels,click,read,screen})=>{
 await ensure();const native=await screen()
 await press('Enter',52);await page.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()});await wait(620)
 await stage('phone')
 const dev=await page.context().newCDPSession(page)
 const sizes=[[native[0],native[1],2],[1280,800,1],[1440,900,1],[1920,1080,1],[2560,1440,1],[3420,1970,1],[3840,2160,1]]
 const names='title hud ammo enter phone jobs contacts mail feed map pause settings controls directory closet fleet garage homes property kit food saga-home saga-chapters saga-turf saga-crew saga-side saga-cards saga-offer saga-complete saga-fail offer receipt failure dialogue subtitle notice wanted witness talk loot vault wheel car objective intro start death busted arcade lift credits stats files quit reset money delivery properties switch load war den territory'.split(' ')
 const result=[]
 for(const [width,height,deviceScaleFactor] of sizes){
  if(deviceScaleFactor===1)await dev.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor,mobile:false})
  await wait(260)
  for(const n of [1,.8,1.3]){
   const info=await page.evaluate(({n,names})=>{
    galleryTest.settings(n)
    const canvas=document.querySelector('#hud'),c=canvas.getContext('2d'),original=c.fillText
    let id='';const bounds=[],overlap=[],failures=[]
    let count=0
    const items=[]
    c.fillText=function(str,x,y,width){
     const m=c.getTransform(),r=c.measureText(str)
     if(!m.b&&!m.c&&str.trim()){
      const w=Math.min(width||Infinity,r.width)
      const px=(x-(c.textAlign==='right'?w:c.textAlign==='center'?w/2:0))*m.a+m.e
      const py=(y-r.actualBoundingBoxAscent)*m.d+m.f
      const b={text:str,x:px,y:py,r:px+w*m.a,b:(y+r.actualBoundingBoxDescent)*m.d+m.f}
      if(![b.x,b.y,b.r,b.b].every(Number.isFinite)||b.x< -1||b.y< -1||b.r>canvas.width+1||b.b>canvas.height+1)bounds.push([id,b])
      for(const q of items){
       const dx=Math.min(q.r,b.r)-Math.max(q.x,b.x),dy=Math.min(q.b,b.b)-Math.max(q.y,b.y)
       if(dx>2*m.a&&dy>2*m.d&&dy>.19*Math.min(q.b-q.y,b.b-b.y))overlap.push([id,q.text,str])
      }
      items.push(b);count++
     }
     return original.apply(c,arguments)
    }
    for(id of names){
     items.length=0
     try{
      galleryTest.ready(id);galleryTest.draw()
      if(!items.length)failures.push([id,'empty'])
     }catch(e){failures.push([id,String(e)])}
    }
    delete c.fillText
    return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,n,count,bounds,overlap,failures}
   },{n,names})
   assert.equal(info.width,width);assert.equal(info.height,height)
   assert.equal(info.dpr,deviceScaleFactor)
   console.log(width,height,deviceScaleFactor,n,info.count,'labels',info.bounds.length,'outside',info.overlap.length,'intersection candidates',info.failures.length,'exceptions')
   if(info.failures.length)console.log(info.failures)
   await stage('phone');await wait(80)
   await click('Jobs');assert.equal((await read()).menu,'jobs')
   await click('Races');assert((await labels()).includes('Set waypoint'))
   await press('Escape',105);assert.equal((await read()).menu,'phone')
   await click('Settings');assert.equal((await read()).menu,'settings')
   await click('Accessibility');assert((await labels()).includes('Colorblind blips'))
   await press('Escape',80);await click('Camera')
   const panel=await page.locator('#photo').evaluate(e=>{
    const b=e.getBoundingClientRect()
    return {inside:b.x>=0&&b.right<=innerWidth+1&&b.y>=0&&b.bottom<=innerHeight+1,scroll:e.scrollHeight-e.clientHeight,overflow:e.scrollWidth-e.clientWidth}
   })
   assert(panel.inside&&panel.overflow<=1);info.photo=panel
   await press('Escape',100)
   result.push(info)
   fs.writeFileSync('work/ui/layout.json',JSON.stringify({names,result},null,2))
  }
 }
 await dev.send('Emulation.clearDeviceMetricsOverride')
 await ensure()
 assert.equal(result.flatMap(q=>q.failures).length,0)
 assert.equal(result.flatMap(q=>q.bounds).length,0)
 assert.equal(result.flatMap(q=>q.overlap).length,0)
 assert.deepEqual(errors,[])
 console.log('PASS',result.length*names.length,'screen layouts and',result.length,'interactive phone, filter, settings and camera routes')
}
