const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process')
const {chromium}=require('playwright')
const src=path.resolve(__dirname,'../source'),site=path.resolve(__dirname,'../site')
const scratch=path.resolve('work/final')
fs.mkdirSync(scratch,{recursive:true})
const dir=fs.mkdtempSync(path.join(scratch,'input-'))
require('./stage-shell.cjs')(site,dir)
fs.symlinkSync(path.join(site,'packs'),path.join(dir,'packs'),'dir')
const read=f=>fs.readFileSync(f,'utf8')
const args=process.argv.slice(2)
const mode=args[0]||'doors'
const visible=args.includes('--visible')
const input=read(path.join(src,'main.js')).replace('requestAnimationFrame(frame)\n}', '/* Native input, externally paced clock. */\n}')+'\n'+read(path.join(__dirname,'route.js'))+(mode!=='doors'&&fs.existsSync(path.join(__dirname,'fixtures.js'))?'\n'+read(path.join(__dirname,'fixtures.js')):'')+(mode==='prompts'?'\n'+read(path.join(__dirname,'prompt-points.js')):'')
assert.equal(input.split('requestAnimationFrame(frame)').length,2)
execFileSync(process.env.ESBUILD||'esbuild',['--bundle','--format=iife','--target=chrome110,safari16.4','--outfile='+path.join(dir,'eciv.js')],{input,cwd:src})
const d=(s,x,z)=>Math.hypot(s.x-x,s.z-z),print=s=>JSON.stringify(s,(k,v)=>typeof v==='number'?+v.toFixed(2):v)
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:!visible,args:[...(visible?['--start-fullscreen','--no-first-run','--disable-background-networking']:[]),'--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
let page,state,held=new Set()
const errors=[]
try{
 page=await browser.newPage({viewport:visible?null:{width:960,height:600}})
 if(visible){
  const cdp=await page.context().newCDPSession(page)
  const {windowId}=await cdp.send('Browser.getWindowForTarget')
  await page.bringToFront()
  for(let i=0;i<4;i++){
   await page.waitForTimeout(1200)
   if((await cdp.send('Browser.getWindowBounds',{windowId})).bounds.windowState==='fullscreen')break
   await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'fullscreen'}})
  }
  assert.equal((await cdp.send('Browser.getWindowBounds',{windowId})).bounds.windowState,'fullscreen')
  console.log('Fullscreen',await page.evaluate(()=>[innerWidth,innerHeight,document.visibilityState,document.hasFocus()]))
 }
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,250));errors.push(m.text())}})
 page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
 await page.addInitScript(()=>{let seed=20261213;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296})
 const tick=async(n=1,draw=false)=>state=await page.evaluate(([n,r])=>route.waitInput(n,r),[n,draw])
 const key=async k=>{await page.keyboard.press(k);await tick(1)}
 const hold=async list=>{
  for(const k of held)if(!list.includes(k)){await page.keyboard.up(k);held.delete(k)}
  for(const k of list)if(!held.has(k)){await page.keyboard.down(k);held.add(k)}
 }
 const pulse=async(list,n,draw=false)=>{await hold(list);return tick(n,draw)}
 const stop=()=>pulse([],13)
 async function start(){
  await page.goto(pathToFileURL(path.join(dir,'index.html')).href)
  await page.waitForSelector('#boot',{state:'detached',timeout:80000})
  await key('Enter')
  await tick(6,true)
 }
 async function use(rx){
  for(let i=0;i<9&&state.options>1&&!rx.test(state.prompt);i++)await key('BracketRight')
  assert(rx.test(state.prompt),'missing '+rx+' at '+print(state))
  await key('KeyE')
 }
 async function walk(x,z,r=1,slow=false,done=()=>false){
  let stale=0,last=state,path=null
  for(let i=0;i<740;i++){
   if(done()){await stop();return}
   if(d(state,x,z)<r){await stop();if(d(state,x,z)<r+.15)return}
   if(state.menu||state.losses)throw Error('walk interrupted')
   if(!path||d(state,...path)<.66||stale||i%9===0)path=await page.evaluate(a=>route.nextPoint(a),[x,z,r*.83,stale%2?.31:.45])
   const [nx,nz]=path,dx=nx-state.x,dz=nz-state.z,c=Math.cos(state.yaw),s=Math.sin(state.yaw)
   let a=dx*c-dz*s,b=-dx*s-dz*c
   const list=[]
   if(Math.abs(a)>.414*Math.abs(b))list.push(a>0?'KeyD':'KeyA')
   if(Math.abs(b)>.414*Math.abs(a))list.push(b>0?'KeyW':'KeyS')
   let distance=d(state,nx,nz)
   const sprint=!slow&&distance>2.25
   if(sprint)list.push('ShiftLeft')
   last=state
   await pulse(list,Math.max(4,Math.min(60,Math.floor(distance*50/(sprint?6.42:2.51)*.82))))
   stale=d(state,last.x,last.z)<.085?stale+1:0
   if(stale>=3){
    await pulse([stale%3?'KeyA':'KeyD',stale%2?'KeyS':'KeyW'],16)
    path=null
   }
   if(i>0&&i%100===0)console.log('route',i,x,z,path,print(state))
  }
  throw Error('no path to '+[x,z])
 }
 await start()
 const doors=await page.evaluate(()=>route.doors())
 const doorway=async q=>{
   await walk(q.landing.x,q.landing.z,.69)
   await tick(3,true)
   const outside=state
   await use(/^Enter /)
   await tick(3,true)
   assert.equal(state.inside,q.id)
   assert(state.prompt?.startsWith('Leave')||state.options>=2)
   const start=state
   await pulse(['KeyW'],39);await pulse(['KeyD'],21);await stop()
   const walked=d(state,start.x,start.z)
   assert(walked>.75,'interior path too short')
   await tick(1,true)
   const exit=(await page.evaluate(()=>route.point('exit'))).sort((a,b)=>d(a,q.x,q.z)-d(b,q.x,q.z))[0]
   await walk(exit.x,exit.z,1.48,true)
   await use(/^Leave /)
   await tick(5,true)
   assert.equal(state.inside,null)
   assert(d(state,q.x,q.z)<3)
   console.log('door',q.i,q.title,print([q.x,q.z,d(outside,q.x,q.z),walked,state.obstructions,state.pathLength]))
 }
 if(mode==='doors'){
  let seed=Number(args[1])||45271
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  let targets=doors.map(q=>({...q,rank:rand()})).sort((a,b)=>a.rank-b.rank).slice(0,30)
  console.log('random sample',targets.map(q=>q.i).join(','))
  while(targets.length){
   targets.sort((a,b)=>d(state,a.x,a.z)-d(state,b.x,b.z))
   await doorway(targets.shift())
  }
  assert.equal(state.entries,60)
  assert.equal(state.losses,0);assert.equal(state.obstructions,0)
 }else await require('./activities.cjs')({page,mode,args,tick,key,hold,pulse,stop,walk,use,doors,print,d,get state(){return state}})
 assert.deepEqual(errors,[])
 console.log('PASS',mode,print(state))
}catch(err){console.error('Last state',print(state));await page.evaluate(()=>route.drawOnce()).catch(()=>{});await page.screenshot({path:path.join(scratch,mode+'-fail.jpg')}).catch(()=>{});throw err}
finally{await browser.close()}
})()
