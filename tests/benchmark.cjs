const {chromium}=require('playwright'),path=require('path'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try{
 fs.mkdirSync('work',{recursive:true})
 let page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
 let errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(e.stack))
 let outside=[]
 page.on('request',r=>{if(!r.url().startsWith('file://'))outside.push(r.url())})
 console.log('Chrome',browser.version())
 const measurements={}
 const duration=+process.argv[2]||8000
 for(const [i,name] of ['Low','Medium','High','Ultra'].entries()){
  if(i===0)await page.addInitScript(()=>{localStorage.setItem('eciv.city.save.1',JSON.stringify({grade:Number(location.hash.slice(1))}))})
  await page.goto('file://'+path.resolve(__dirname,'../site/index.html')+'#'+i)
  if(i)await page.reload()
  await page.waitForSelector('#boot',{state:'detached',timeout:60000})
  const press=async k=>{await page.keyboard.press(k);await page.waitForTimeout(120)}
  await press('Enter')
  await page.waitForSelector('#hud.play',{timeout:5000})
  const grade=await page.evaluate(()=>JSON.parse(localStorage.getItem('eciv.city.save.1')).grade)
  if(i!==grade)throw Error('wrong grade '+grade)
  await page.waitForTimeout(1350)
  const stat=async ms=>await page.evaluate(ms=>new Promise(ok=>{
   let start=0,n=0,last=0,delays=[]
   const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl2')
   const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
   const f=t=>{
    if(!n){start=t}else delays.push(t-last)
    last=t
    if(t-start>=ms){
     delays.sort((a,b)=>a-b)
     ok({fps:Math.round(n*1e5/(t-start))/100,n,ms:Math.round(t-start),webgpu:!!document.getElementById('display'),p95ms:Math.round(delays[Math.floor(delays.length*.95)]*10)/10,w:canvas.width,h:canvas.height,gpu})
    }else{n++;requestAnimationFrame(f)}
   };requestAnimationFrame(f)
  }),ms)
  await page.keyboard.down('KeyW')
  const result=await stat(duration)
  await page.keyboard.up('KeyW')
  console.log(name,grade,result)
  await page.screenshot({path:'work/proof-'+name+'.jpg',quality:83})
  await page.reload()
  await page.waitForSelector('#boot',{state:'detached',timeout:60000})
  await press('Enter')
  await page.waitForSelector('#hud.play')
  await page.waitForTimeout(480)
  await press('KeyF')
  await page.waitForTimeout(2950)
  await page.keyboard.down('KeyW')
  const drive=await stat(duration)
  await page.keyboard.up('KeyW')
  console.log(name,'drive',drive.fps,drive.p95ms)
  await page.screenshot({path:'work/drive-'+name+'.jpg',quality:83})
  measurements[name]={walk:result,drive}
 }
 console.log('errors',errors,'outside',outside)
 fs.writeFileSync('work/bench.json',JSON.stringify({version:browser.version(),measurements,errors,outside},null,2))
}finally{await browser.close()}
})()
