// Run from project root with Playwright on NODE_PATH and ESBUILD set.
// The test bundle lives outside site/. It stages populations and records the live canvases.
const run=require('./screen.cjs'),path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict')
const src=path.resolve(__dirname,'../source'),site=path.resolve(__dirname,'../site')
const suite=['saga','drive'].includes(process.argv[2])?process.argv[2]:'expansion'
const dir=path.resolve('work/expansion/reel-'+suite);fs.mkdirSync(dir,{recursive:true})
require('./stage-shell.cjs')(site,dir)
if(!fs.existsSync(path.join(dir,'packs')))fs.symlinkSync(path.join(site,'packs'),path.join(dir,'packs'))
const input=fs.readFileSync(path.join(src,'main.js'),'utf8').replace('ui.draw()','ui.draw();capture(now)')+'\n'+fs.readFileSync(path.join(__dirname,'expansion-stage.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,suite+'-scenes.js'),'utf8')
execFileSync(process.env.ESBUILD||'esbuild',['--bundle','--format=iife','--target=chrome110,safari16.4','--outfile='+path.join(dir,'eciv.js')],{input,cwd:src})
const args=process.argv.slice(2)
run(async({page,go,wait,press,hold,labels,shot,check,click,scratch,ensure,output})=>{
 const kb=page.keyboard
 const start=async()=>{await ensure(); console.log('Recording',await page.evaluate(()=>testRec.startClip()));await wait(525)}
 const stop=async name=>{
  await wait(640)
  const {frames,bytes}=await page.evaluate(()=>testRec.stopClip())
  fs.writeFileSync(path.join(process.env.ECIV_CAPTURE_DIR?output:scratch,name+'.webm'),Buffer.from(bytes,'base64'))
  console.log('Video',name,frames,'frames')
 }
 await go(path.join(dir,'index.html'))
 // Long drives are keyboard only. Release mouse capture on startup to
 // keep the browser from dropping the lock partway through a timed run.
 if(suite==='drive'&&args[1]?.startsWith('live-')){
  await press('Enter',55)
  await page.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()})
  await wait(795)
 }else await press('Enter',850)
 await ensure()
 if((await labels()).includes('Resume'))await press('Escape',430)
 await press('k',460)
 if((await labels()).includes('Resume'))await press('Escape',430)
 await require('./'+suite+'-driver.cjs')({page,wait,press,hold,click,shot,start,stop,check,labels,ensure,output},suite==='expansion'?args:args.slice(1))
},'expansion')
