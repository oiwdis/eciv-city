// Build an isolated renderer harness. No changes to the packaged game.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const join=path.join
const outputs=path.resolve(__dirname,'..')
const work=path.resolve(outputs,'../work/final')
const version=process.argv[2]||'after'
const reference=version==='before'
const src=join(reference?join(work,'base'):outputs,'source')
const site=reference?join(work,'base'):join(outputs,'site')
const out=join(outputs,'screenshots/final/faces')
const tmp=join(work,'faces/test-'+version)
fs.mkdirSync(tmp,{recursive:true})
fs.mkdirSync(out,{recursive:true})
require('./stage-shell.cjs')(site,tmp)
if(!fs.existsSync(join(tmp,'packs')))fs.symlinkSync(join(outputs,'site/packs'),join(tmp,'packs'))
const entry=fs.readFileSync(join(src,'main.js'),'utf8')+
  "\nimport {human as subject} from './models.js';window.capturePortrait={subject,scene,g,camera,render};"
execFileSync(process.env.ESBUILD||'esbuild',['--bundle','--format=iife','--target=safari16.4,chrome110','--outfile='+join(tmp,'eciv.js')],{cwd:src,input:entry})
const plans={
  daylight:[-419.7,124.6,15.3,1.12],
  shade:[-11.56,46.18,15.3,-1.21],
  night:[-389.65,126.5,21.83,-.32],
}
const ids=[9,10,12,15,16,21]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,2400)); console.warn(m.text().slice(0,2400))}})
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
  await page.addInitScript(()=>{let seed=44150;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296})
  await page.goto(pathToFileURL(join(tmp,'index.html')).href)
  await page.waitForSelector('#boot',{state:'detached',timeout:75000})
  await page.evaluate(()=>{
    const {g}=window.capturePortrait
    g.menu='pause';g.grade=3;g.resize();g.cut=0
    g.player.model.visible=false
    g.weather=g.forecast=g.wet=0;g.t=21.14
    for(const n of g.people)n.model.visible=false
  })
  const results={}
  for(const [light,plan] of Object.entries(plans))for(const id of ids){
   if(process.argv.length>3&&!process.argv.slice(3).includes(String(id)))continue
   const stem=id+'-'+light+'-'+version
   const {data,...shot}=await page.evaluate(([id,plan])=>{
    const {subject,scene,camera,g,render}=window.capturePortrait
    const [x,z,hour,yaw]=plan
    Object.assign(g.player,{x,z});g.hour=hour
    const seed=id+13,model=subject(seed,seed%6,'civilian')
    const r=model.userData
    model.position.set(x,0,z);model.rotation.y=yaw
    r.focus={x:x-Math.sin(yaw),y:0,z:z-Math.cos(yaw),height:1.61}
    for(let k=0;k<29;k++)r.pose('idle',k*.02,0,1,.02,0)
    scene.add(model);model.updateMatrixWorld(true)
    const eye=r.rig.eye.getWorldPosition(camera.position.clone())
    camera.position.copy(eye)
    const angle=yaw+(id%2===0?.21:-.21)
    camera.position.x-=Math.sin(angle)
    camera.position.z-=Math.cos(angle)
    const target=eye.clone();target.y-=.028
    camera.lookAt(target);camera.fov=24;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
    g.photo={focus:1,aperture:.14,filter:0,exposure:1}
    for(let i=0;i<12;i++){g.frame++;render()}
    g.photo=null
    const canvas=document.getElementById('display')||document.getElementById('world')
    // A clear GL status alone doesn't rule out a camera behind a column.
    const sample=document.createElement('canvas')
    sample.width=sample.height=16
    const ctx=sample.getContext('2d')
    ctx.drawImage(canvas,.425*canvas.width,.39*canvas.height,.15*canvas.width,.25*canvas.height,0,0,16,16)
    const patch=ctx.getImageData(0,0,16,16).data
    let red=0,blue=0
    for(let j=0;j<patch.length;j+=4){red+=patch[j];blue+=patch[j+2]}
    if(red<blue*.68)throw Error('Camera blocked at '+x+', '+z)
    const result={eye:eye.toArray(),camera:camera.position.toArray(),target:target.toArray(),distance:eye.distanceTo(camera.position),id:r.avatar,hour,yaw,fov:camera.fov,width:canvas.width,height:canvas.height,data:canvas.toDataURL('image/jpeg',.974)}
    scene.remove(model)
    return result
   },[id,plan])
   assert.equal(shot.id,id)
   assert(Math.abs(shot.distance-1)<.00001)
   assert(data.startsWith('data:image/jpeg;'))
   const folder=version==='before'||version==='after'?out:tmp
   fs.writeFileSync(join(folder,stem+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
   results[stem]=shot
   console.log(stem,shot.width,shot.height)
  }
  assert.equal(await page.evaluate(()=>document.getElementById('world').getContext('webgl2').getError()),0)
  assert.deepEqual(errors,[])
  if(process.argv.length<=3)fs.writeFileSync(join(version==='before'||version==='after'?out:tmp,version+'.json'),JSON.stringify(results,null,2))
  console.log('PASS',Object.keys(results).length,'portraits at 1 m, no GL errors or external requests')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
