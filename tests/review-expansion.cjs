// Inspect every full-size picture and start each distinct take in a full-screen browser.
const run=require('./screen.cjs'),path=require('node:path'),assert=require('node:assert/strict')
run(async({page,go,shot,wait,press,output})=>{
 await go(path.join(output,'index.html'))
 const articles=await page.locator('article').evaluateAll(cards=>cards.map(q=>[q.id, q.querySelector('h2').textContent,q.querySelector('a[href$=".mp4"]')?.getAttribute('href')]))
 assert(articles.length>=70)
 await shot('gallery',false)
 await page.locator('article button').first().click()
 let played=0
 for(const [id,title,file] of articles){
  assert.equal(await page.locator('#name').textContent(),title)
  const film=file===id+'.mp4'
  if(film){
   await page.waitForFunction(()=>document.querySelector('video').currentTime>.08,null,{timeout:8000})
   const [length,w,h]=await page.locator('video').evaluate(v=>[v.duration,v.videoWidth,v.videoHeight])
   assert(length>=1.6);assert.deepEqual([w,h],[1280,738])
   await page.locator('#mode').click()
   played++
  }
  const dimensions=await page.locator('#still').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]})
  assert.deepEqual(dimensions,[3420,1970],id)
  assert(await page.locator('#still').isVisible())
  assert(await page.locator('video').evaluate(v=>v.paused))
  console.log('PASS',id,film?'still + clip':'still')
  await page.locator('#next').click()
 }
 assert.equal(await page.locator('#name').textContent(),articles[0][1])
 await press('Escape')
 await page.getByRole('button',{name:'Afterlight',exact:true}).click()
 const n=await page.locator('article:visible').count()
 assert(n>=15)
 await page.locator('article:visible button').first().click()
 await press('ArrowLeft');assert((await page.locator('#about').textContent()).startsWith(n+' / '))
 await press('ArrowRight');assert((await page.locator('#about').textContent()).startsWith('1 / '))
 await page.locator('#dismiss').click()
 await wait(190)
 assert(await page.locator('video').evaluate(v=>v.paused&&!v.hasAttribute('src')))
 console.log('PASS filters, arrow navigation, modal dismissal,',articles.length,'stills,',played,'distinct clips')
},'expansion',false)
