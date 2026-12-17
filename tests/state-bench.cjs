const run=require('./screen.cjs'),path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict')
const src=path.resolve(__dirname,'../source'),site=path.resolve(__dirname,'../site')
const dir=path.resolve('work/expansion/timing');fs.mkdirSync(dir,{recursive:true})
require('./stage-shell.cjs')(site,dir)
if(!fs.existsSync(path.join(dir,'packs')))fs.symlinkSync(path.join(site,'packs'),path.join(dir,'packs'))
const input=fs.readFileSync(path.join(src,'main.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'state-bench.js'),'utf8')
execFileSync(process.env.ESBUILD||'esbuild',['--bundle','--minify','--format=iife','--target=chrome110,safari16.4','--outfile='+path.join(dir,'eciv.js')],{input,cwd:src})
const args=process.argv.slice(2),ms=+(args[0]||4500),presets=['Low','Medium','High','Ultra']
const pick=(args[1]||'1,0,2,3').split(',').map(Number)
const save=path.resolve('work/expansion/fps-'+(args[3]||'all')+'.json')
run(async({page,go,wait,press,shot,screen,browser,ensure})=>{
 await go(path.join(dir,'index.html'))
 await press('Enter',930);await press('k',150)
 await wait(7250);await ensure()
 const data={hardware:execFileSync('sysctl',['-n','machdep.cpu.brand_string'],{encoding:'utf8'}).trim(),browser:browser.version(),screen:await screen(),ms,samples:[]}
 const places=await page.evaluate(()=>bench.names),read=()=>page.evaluate(()=>bench.diagnose())
 const round=x=>+x.toFixed(2)
 console.log(data)
 for(const grade of pick){
  const ids=args[2]&&args[2]!=='all'?args[2].split(',').map(Number):Array.from({length:grade===1?13:9},(_,i)=>i)
  for(const i of ids){
   await ensure()
   await page.evaluate(([i,grade])=>bench.choosePoint(i,grade),[i,grade])
   await wait(i===9?1850:i===10?675:i===0?2220:1450)
   const start=await read()
   if(start.menu)throw Error('Menu before sample '+start.menu)
   const keys=i===9?['w']:i===10?[]:['z','w']
   for(const key of keys)await page.keyboard.down(key)
   // Let off the throttle before the first crossing in the pursuit sample.
   const coast=i===9?wait(1660).then(()=>page.keyboard.up('w')):null
   const frames=await page.evaluate(ms=>new Promise((ok,bad)=>{
    const times=[]
    function step(t){
     if(!document.hasFocus()||document.hidden)return bad(Error('Lost focus'))
     times.push(t)
     if(t-times[0]<ms)return requestAnimationFrame(step)
     ok(times.slice(1).map((v,i)=>Math.round((v-times[i])*100)/100))
    }
    requestAnimationFrame(step)
   }),ms)
   if(coast)await coast
   else for(const key of keys)await page.keyboard.up(key)
   const end=await read()
   const sorted=[...frames].sort((a,b)=>a-b),pct=f=>sorted[Math.floor(f*sorted.length)]
   const item={preset:presets[grade],id:i,location:places[i],fps:round(frames.length*1000/frames.reduce((s,t)=>s+t,0)),p50:pct(.5),p95:pct(.95),max:sorted.at(-1),over25:sorted.filter(t=>t>25).length,moved:round(Math.hypot(end.x-start.x,end.z-start.z)),start,end,frames}
   data.samples.push(item)
   fs.writeFileSync(save,JSON.stringify(data,null,2))
   console.log(item.preset,i,item.location,item.fps,'fps',item.p95,'p95',item.max,'peak',item.over25,'late',item.moved,'m',end.near,'nearby',end.stars,'stars',end.heli,end.gang||'')
   assert(!end.menu&&end.life>0&&end.t>start.t+ms/1300)
   if(i===9)assert(end.stars===5&&end.heli&&end.car&&item.moved>15)
   if(i===10)assert(start.gang>0&&end.gang>0)
   if(i===11)assert(end.weather>.9&&end.hour>19)
   if(i===12)assert(end.near>=18)
   if(grade===1)await shot('timing-'+i,false)
  }
 }
},'expansion',false)
