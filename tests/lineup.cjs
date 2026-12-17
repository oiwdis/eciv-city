// Reproduce the four impact lineups with native browser keyboard input.
// Set ECIV_RECORD=1 to also write the MP4s. Requires ffmpeg in PATH.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const site=path.resolve(__dirname,'../site'),src=path.resolve(__dirname,'../source')
const out=path.resolve(__dirname,'../screenshots/final')
const scratch=path.resolve(process.env.ECIV_TEST_DIR||'work')
fs.mkdirSync(scratch,{recursive:true})
const dir=fs.mkdtempSync(path.join(scratch,'lineup-'))
console.log('Temporary test build',dir)
require('./stage-shell.cjs')(site,dir)
fs.symlinkSync(path.join(site,'packs'),path.join(dir,'packs'),'dir')
const read=f=>fs.readFileSync(f,'utf8')
assert(!read(path.join(site,'eciv.js')).includes('lineupLab'))
// Stop the live loop once title loading is complete. Input handlers, simulation
// and GPU render paths run unchanged from here on.
const source=read(path.join(src,'main.js'))
assert(source.includes('function frame(now){'))
const input=source.replace('function frame(now){','function frame(now){if(lineup)return;')+'\n'+read(path.join(__dirname,'lineup.js'))
execFileSync(process.env.ESBUILD||'esbuild',['--bundle','--format=iife','--target=chrome110,safari16.4','--outfile='+path.join(dir,'eciv.js')],{input,cwd:src})
const record=process.env.ECIV_RECORD==='1'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  p.on('pageerror',e=>errors.push(e.stack))
  p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
  await p.addInitScript(()=>{let seed=531;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296})
  const runs=[]
  for(const kmh of (process.argv.length>2?process.argv.slice(2).map(Number):[20,50,80,120])){
   if(!runs.length)await p.goto(pathToFileURL(path.join(dir,'index.html')).href)
   else await p.reload()
   await p.waitForSelector('#boot',{state:'detached',timeout:60000})
   const {ticks}=await p.evaluate(speed=>lineupLab.stage(speed),kmh)
   const drive=(ticks,capture=record)=>p.evaluate(([n,render])=>lineupLab.next(n,render),[ticks,capture])
   const lead=Math.max(0,102-ticks)
   let slow=false,hit=false,index=0
   if(record)fs.mkdirSync(path.join(dir,String(kmh)))
   const save=data=>{
    if(record)fs.writeFileSync(path.join(dir,String(kmh),String(index++).padStart(4,'0')+'.jpg'),Buffer.from(data.frame,'base64'))
   }
   if(lead)for(let i=0;i<lead;i+=4)save(await p.evaluate(()=>lineupLab.idle()))
   await p.keyboard.down('KeyW')
   let step=Math.max(0,ticks-102)
   if(step)await drive(step,false)
   while(step<ticks+432){
    const data=await drive(slow?1:4)
    save(data);step=data.time;slow=data.slow
    if(!hit&&data.hit){hit=true;await p.keyboard.up('KeyW');await p.keyboard.down('Space')}
   }
   await p.keyboard.up('Space')
   const report=await p.evaluate(()=>lineupLab.results())
   const {trajectory,...numbers}=report
   console.log(numbers)
   fs.writeFileSync(path.join(dir,kmh+'.json'),JSON.stringify(report))
   runs.push(numbers)
   assert(hit&&numbers.driverInput)
   assert(Math.abs(numbers.measured-kmh)<.4)
   assert.equal(numbers.parts,15)
   assert(numbers.minHip>.03&&numbers.minHip<.5)
   assert(numbers.maxForward>1)
   assert(numbers.damage>0)
   assert(numbers.closestOverCar===null||numbers.closestOverCar>.68)
   assert(kmh===20?numbers.peakHip<1.22:numbers.peakHip>1.24)
   if(record){
    fs.mkdirSync(out,{recursive:true})
    execFileSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-framerate','30','-i',path.join(dir,String(kmh),'%04d.jpg'),
     '-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'impact-'+kmh+'.mp4')])
   }
  }
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify(runs,null,2))
  console.log('PASS',runs.length,'kinematic lineups. No page errors or outside requests.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
