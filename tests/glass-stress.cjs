// Run from project root with Playwright on NODE_PATH and ESBUILD set.
// The test bundle lives outside site/. Video and HUD monitoring are disabled.
const run=require('./screen.cjs'),path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict')
const src=path.resolve(__dirname,'../source'),site=path.resolve(__dirname,'../site')
const dir=path.resolve('work/windows/stress');fs.mkdirSync(dir,{recursive:true})
require('./stage-shell.cjs')(site,dir)
if(!fs.existsSync(path.join(dir,'packs')))fs.symlinkSync(path.join(site,'packs'),path.join(dir,'packs'))
// Single unrecorded run with normal crowds, traffic and game logic.
// A QA-only burst of additional impacts saturates the shard pool.
const input=fs.readFileSync(path.join(src,'main.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'glass-stress.js'),'utf8')
execFileSync(process.env.ESBUILD||'esbuild',['--bundle','--format=iife','--minify','--target=chrome110,safari16.4','--outfile='+path.join(dir,'eciv.js')],{input,cwd:src})
run(async({page,go,wait,press,ensure,browser,screen,shot})=>{
 await go(path.join(dir,'index.html'));await press('Enter',600)
 const input=()=>page.evaluate(()=>burst.state())
 const before=async()=>{if((await input()).menu==='pause'){console.log('Resume before measurement');await press('Escape',460)}}
 await before()
 await press('k',250)
 // Finish texture uploads and let the full-screen window settle. A loss of
 // native pointer capture can pause the game even if document.hasFocus().
 await wait(7400);await before()
 assert.equal((await input()).menu,'')
 const setup=await page.evaluate(()=>burst.set())
 console.log(setup)
 assert.equal(setup.grade,1)
 await wait(1800);await before();await press('4',300);await page.mouse.down({button:'right'});await wait(1050)
 await ensure()
 const live=await input()
 console.log('Before burst',live)
 assert(!live.menu&&live.aim&&live.item===3)
 await page.mouse.down()
 const data=await page.evaluate(()=>burst.measure(8000))
 await page.mouse.up();await page.mouse.up({button:'right'})
 await ensure()
 await shot('stress-proof',false)
 const {times,...counts}=data,n=times.length-1
 const dt=times.slice(1).map((a,i)=>a-times[i]),sd=dt.slice().sort((a,b)=>a-b)
 const round=x=>Math.round(x*100)/100
 const p=x=>round(sd[Math.ceil(n*x)-1])
 const report={version:browser.version(),screen:await screen(),setup,...counts,n,fps:round(n*1000/(times[n]-times[0])),p50:p(.5),p95:p(.95),p99:p(.99),max:p(1),over25:dt.filter(v=>v>25).length,slowest60:round(Math.min(...times.slice(60).map((t,i)=>60000/(t-times[i]))))}
 console.log(JSON.stringify(report))
 fs.writeFileSync(path.join(process.env.ECIV_CAPTURE_DIR||__dirname,'glass-stress.json'),JSON.stringify({...report,intervals:dt.map(round)},null,2)+'\n')
 assert(!report.paused&&report.seconds>7.2&&report.movingFrames>n*.9)
 assert(report.peak===576&&report.broken>=120&&report.triggerCount>28&&report.focus)
},'windows',false)
