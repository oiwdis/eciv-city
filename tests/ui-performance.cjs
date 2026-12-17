// Full-screen shipped file, no stage, no save from the player's profile.
// One-frame label probes are removed before each interval sample.
const run=require('./screen.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process')
const ms=Number(process.argv[2]||5000),round=x=>Math.round(x*100)/100
const report={ms,sha256:createHash('sha256').update(fs.readFileSync('outputs/site/eciv.js')).digest('hex'),samples:[]}
run(async({browser,screen,ensure,go,page,wait,press,shot,errors})=>{
 report.browser=browser.version()
 report.hardware=execFileSync('sysctl',['-n','machdep.cpu.brand_string'],{encoding:'utf8'}).trim()
 report.viewport=await screen()
 console.log(report)
 await page.addInitScript(()=>localStorage.setItem('eciv.city.save.1',JSON.stringify({introDone:true,played:true})))
 await go()
 const probe=()=>page.evaluate(()=>new Promise(resolve=>{
  const el=document.getElementById('hud'),c=el.getContext('2d'),original=c.fillText,labels=[]
  c.fillText=function(s,x,y,...args){
   const t=c.getTransform(),d=innerWidth/el.width
   labels.push([String(s),(x*t.a+t.e)*d,(y*t.d+t.f)*d])
   return original.call(c,s,x,y,...args)
  }
  requestAnimationFrame(()=>{delete c.fillText;resolve(labels)})
 }))
 const click=async label=>{
  const row=(await probe()).find(a=>a[0]===label)
  assert(row,label)
  await page.mouse.click(row[1]+2,row[2])
 }
 const sample=async (name,expected)=>{
  await wait(580);await ensure()
  const check=async()=>{
   const a=(await probe()).map(q=>q[0])
   assert(a.includes(expected),expected+' missing in '+a)
  }
  await check()
  const frames=await page.evaluate(ms=>new Promise((resolve,reject)=>{
   const frames=[]
   let start,last
   const step=now=>{
    if(!document.hasFocus()||document.hidden)return reject(Error('Lost focus'))
    if(start==null)start=now
    else frames.push(Math.round((now-last)*1000)/1000)
    last=now
    if(now-start>=ms)return resolve(frames)
    requestAnimationFrame(step)
   }
   requestAnimationFrame(step)
  }),ms)
  await check()
  const a=frames.slice().sort((a,b)=>a-b),total=frames.reduce((s,t)=>s+t,0)
  const row={name,fps:round(1000*a.length/total),p95:a[Math.ceil(.95*a.length)-1],peak:a.at(-1),late:a.filter(n=>n>25).length}
  console.log(row)
  report.samples.push({...row,frames})
  fs.writeFileSync('work/ui/performance.json',JSON.stringify(report,null,2))
  await shot('perf-'+name,false)
 }
 await sample('title','Continue')
 await press('Enter',55)
 await page.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()});await wait(6700)
 if((await probe()).some(a=>a[0]==='Paused'))await press('Escape',320)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('eciv.city.save.1')).grade),1)
 await sample('gameplay','FISTS')
 await press('m');await sample('phone','Contacts')
 await click('Jobs');await sample('jobs','Set waypoint')
 await press('Escape',310)
 await click('Map');await sample('map','State map')
 await press('Escape');await press('Escape');await press('Escape')
 await sample('pause','Paused')
 await press('s');await sample('settings','Medium')
 await press('Escape');await press('Escape')
 await press('u');await sample('shops','Duskline Studio')
 assert.deepEqual(errors,[])
},'ui',false)
