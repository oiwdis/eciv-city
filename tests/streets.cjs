// Developer-only, offline, 1920 x 1080 camera comparisons. Use the provided
// camera registry so re-running the test cannot silently move a comparison.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const out=path.resolve(__dirname,'..')
const work=path.resolve(out,'../work/final')
const phase=process.argv[2]||'after'
assert(['before','after'].includes(phase))
const base=path.join(work,'base')
const site=phase==='before'?base:path.join(out,'site')
const src=path.join(phase==='before'?base:out,'source')
const root=path.join(work,'places','qa-'+phase)
const land=process.argv[3]==='waterfront'
const dest=path.join(out,'screenshots/final',land?'':'places')
const scenes=JSON.parse(fs.readFileSync(path.join(dest,'cameras.json'),'utf8'))
assert.equal(Object.keys(scenes).length,land?3:17)
fs.mkdirSync(root,{recursive:true})
require('./stage-shell.cjs')(site,root)
if(!fs.existsSync(path.join(root,'packs')))fs.symlinkSync(path.join(out,'site/packs'),path.join(root,'packs'))
const entry=fs.readFileSync(path.join(src,'main.js'),'utf8')+'\n'+`const steps=(seconds)=>{for(let i=0;i<Math.round(seconds*50);i++){logic(.02);cameraUpdate(.02)}}
function warp(x,z,yaw=0){
 g.space.cancel()
 Object.assign(g.player,{x,z,y:0,yaw})
 g.yaw=yaw;g.pitch=.12;cameraUpdate(.1,true)
}
window.QA={g,render,warp,steps,cameraUpdate}
QA.scout=()=>{g.frame++;g.city.update(g.player.x,g.player.z,g.t,g.night,g.wet,2,g.sun)}
QA.art=()=>{renderer.update(g);g.inside?.room.update(0)}
QA.quality=()=>{g.grade=3;g.resize()}
QA.reset=()=>{g.player.model.visible=false;g.weapon=0;g.hour=14.1;g.t=11.28;g.cut=0;g.car=null;g.menu='pause'}
QA.read=()=>{const g=QA.g; return g.city.fabric.buildings.map(b=>[b.id,b.kind,b.hero,b.type,b.x,b.z,b.w,b.h,b.d,b.visual||null])}`
const bundle=execFileSync(process.env.ESBUILD||'esbuild',
 ['--bundle','--format=iife','--target=safari16.4,chrome110'],{cwd:src,input:entry,encoding:'utf8',maxBuffer:16_000_000})
fs.writeFileSync(path.join(root,'eciv.js'),bundle.replaceAll('.debug.checkShaderErrors = false','.debug.checkShaderErrors = true'))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[]
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.type(),m.text().slice(0,3600))}})
 page.on('pageerror',e=>{errors.push(e.stack);console.log(e.stack)})
 page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
 await page.addInitScript(()=>{let seed=531;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296})
 await page.goto(pathToFileURL(path.join(root,'index.html')).href)
 await page.waitForSelector('#boot',{state:'detached',timeout:90000})
 const layout=await page.evaluate(()=>{QA.reset();QA.quality();return QA.read()})
 assert.equal(layout.length,316)
 for(const [name,view] of Object.entries(scenes)){
 if(!land&&process.argv.length>3&&!process.argv.slice(3).some(q=>name.startsWith(q)))continue
 await page.evaluate(async ([eye,target,fov,hour,room])=>{
   const {g}=QA
   QA.reset()
   if(room){
    const list=g.city.fabric.buildings
    const b=list.find(b=>b.hero===room)||list.find(b=>b.type===room&&!b.hero&&b.w>=22)
    if(g.inside?.b!==b){
     g.space.cancel()
     g.space.enter(b.doors[0]);g.space.update(.01)
    }
   }else{QA.warp(eye[0],eye[2]);QA.steps(.04)}
   g.t=11.28
   g.hour=hour;g.night=hour>19?1:0;g.weather=g.forecast=g.wet=0
   const c=g.camera
   const V=v=>{const p=c.position.clone().set(...v);return room?g.inside.room.root.localToWorld(p):p}
   c.position.copy(V(eye));c.lookAt(V(target));c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld(true)
   g.menu='pause';g.player.model.visible=false
   QA.scout();QA.art()
 },view)
 await page.waitForTimeout(540)
 const data=await page.evaluate(async ()=>{
  const {g,render}=QA
  g.menu=''
  for(let i=0;i<14;i++){g.frame++;render()}
  g.menu='pause'
  const canvas=document.getElementById('display')||document.getElementById('world')
  if(canvas.width!==1920||canvas.height!==1080)throw Error('Comparison requires a full HD render')
  return canvas.toDataURL('image/jpeg',.952)
 })
 const filename=name+'-'+phase+'.jpg'
 fs.writeFileSync(path.join(dest,filename),Buffer.from(data.split(',')[1],'base64'))
 console.log(filename)
 }
 assert.equal(await page.evaluate(()=>document.getElementById('world').getContext('webgl2').getError()),0)
 assert.deepEqual(errors,[])
 console.log('PASS no runtime errors, WebGL errors or outside requests')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
