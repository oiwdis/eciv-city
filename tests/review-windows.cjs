// Exercise each chapter and decode both its audio/video track and full-size still.
const run=require('./screen.cjs'),path=require('node:path'),assert=require('node:assert/strict')
const slugs=['outside','inside','crash','vault','dive','upper','car','ball','eject']
run(async({page,go,shot,wait,press,output})=>{
 await go(path.join(output,'index.html'))
 assert.equal(await page.locator('ol a').count(),slugs.length)
 await shot('gallery',false)
 for(const slug of slugs){
  await page.locator('ol a[href="#'+slug+'"]').click()
  await page.waitForFunction(s=>document.querySelector('video').src.endsWith('/'+s+'.mp4'),slug)
  await page.locator('#clip').click()
  const movie=await page.locator('video').evaluate(async v=>{
   await v.play();return [v.duration,v.videoWidth,v.videoHeight]
  })
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.2)
  assert(movie[0]>2);assert.deepEqual(movie.slice(1),[1280,738])
  await page.locator('#photo').click()
  const image=await page.locator('#image img').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]})
  assert.deepEqual(image,[3420,1970])
  assert(await page.locator('#image').isVisible())
  assert.equal(await page.locator('#windshield').isVisible(),slug==='car')
  assert(await page.locator('video').evaluate(v=>v.paused))
  console.log('PASS',slug,movie,image)
 }
 await press('ArrowRight')
 assert.equal(await page.locator('h1').innerText(),'Street to interior')
 await page.locator('#prev').click();await wait(100)
 assert.equal(await page.locator('h1').innerText(),'Windshield ejection')
 console.log('PASS wraparound and arrow navigation')
},'windows',false)
