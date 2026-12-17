// Local review media and policy verification, independent of gameplay.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const out=path.join(__dirname,'../screenshots/round2')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1480,height:990}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(pathToFileURL(path.join(out,'index.html')).href)
  await page.waitForFunction(()=>document.querySelector('video').duration>60)
  const files=fs.readdirSync(out).filter(f=>f.endsWith('.jpg')).sort()
  const photos=await page.evaluate(async()=>{
   const pics=[...document.querySelectorAll('.grid img')]
   const result=[]
   for(const im of pics){
    im.loading='eager'
    im.scrollIntoView()
    if(!im.complete)await new Promise(resolve=>{im.onload=im.onerror=resolve})
    if(!im.naturalWidth)throw Error('Failed image '+im.src)
    result.push([im.getAttribute('src'),im.naturalWidth,im.naturalHeight])
   }
   scrollTo(0,0)
   return result
  })
  assert.deepEqual(photos.map(p=>p[0]).sort(),files)
  assert(photos.every(([name,w,h])=>w===3420&&h===1970),JSON.stringify(photos.filter(([n,w,h])=>w!==3420||h!==1970)))
  await page.screenshot({path:'work/round2/gallery.jpg',quality:86})
  const buttons=page.locator('nav button')
  assert.equal(await buttons.count(),11)
  for(let i=0;i<11;i++){
   await buttons.nth(i).click()
   await page.waitForFunction(i=>{
    const el=document.querySelector('video')
    return document.querySelectorAll('nav button')[i].hasAttribute('aria-current')&&el.readyState>=2&&!el.paused
   },i,{timeout:2400})
  }
  await page.evaluate(()=>document.querySelector('video').pause())
  await page.locator('.grid button').first().click()
  await page.locator('dialog').waitFor({state:'visible'})
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('dialog img').getAttribute('src'),'tess.jpg')
  await page.keyboard.press('Escape')
  for(const w of [1440,820,375]){
   await page.setViewportSize({width:w,height:875})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  assert.deepEqual(errors,[])
  console.log('PASS gallery',files.length,'native screenshots, all 11 chapter controls, viewer keys and 3 viewport widths. No browser errors or outside requests.')
 }finally{await browser.close()}
})()
