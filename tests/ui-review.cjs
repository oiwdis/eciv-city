const run=require('./screen.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process')
const mode=process.argv[2]||'after',old=mode==='before',args=process.argv.slice(3)
const root=path.resolve(old?'work/ui/original':'outputs'),site=path.join(root,'site'),source=path.join(root,'source'),src=path.resolve('work/ui',mode+'-src'),dir=path.resolve('work/ui',mode)
fs.mkdirSync(dir,{recursive:true});fs.cpSync(source,src,{recursive:true})
for(const f of fs.readdirSync(site)){
 const dest=path.join(dir,f)
 if(fs.statSync(path.join(site,f)).isDirectory()){if(!fs.existsSync(dest))fs.symlinkSync(path.join(site,f),dest)}
 else if(f!=='eciv.js')fs.copyFileSync(path.join(site,f),dest)
}
const file=path.join(dir,'index.html')
const saga=path.join(src,'saga.js')
fs.writeFileSync(saga,fs.readFileSync(saga,'utf8').replace('return Object.assign(api,sagaView(g,api))',`return Object.assign(api,sagaView(g,api),{fixture(o,r,scenario){offer=o;report=r;scene=scenario?{kind:scenario==='war'?'war':'raid',title:scenario==='war'?'Cinder Ward':'Blue Hour Rooms',label:'Hold the courtyard',wave:1,reward:850,faction:0,ally:1,guard:[],den:dens[0],start:g.t,started:g.t,ends:g.t+83}:null}})`))
const hold=(mode==='before'||mode==='after')&&(!args.length||args.includes('loading'))
const input=fs.readFileSync(path.join(src,'main.js'),'utf8').replace('bar.value=.88',hold?'bar.value=.88;await new Promise(r=>globalThis.releaseBoot=r)':'bar.value=.88').replace('if(playing){','if(g.uiFreeze&&!g.photo){}else if(playing){').replace('ui.draw()','ui.draw();capture(now)')+'\n'+fs.readFileSync(path.join(__dirname,'expansion-stage.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'ui-scenes.js'),'utf8')
execFileSync(process.env.ESBUILD||'esbuild',['--bundle','--format=iife','--target=chrome110,safari16.4','--outfile='+path.join(dir,'eciv.js')],{input,cwd:src})
if(process.env.ECIV_STAGE_ONLY==='1')process.exit(0)
run(async api=>{
 const {page,go,wait,press,ensure,shot,output,labels,click,errors}=api
 if(mode==='contrast')await page.addInitScript(()=>{
  // The sampling probe reads pixels between text draws in a disposable profile.
  const base=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(k,q){
   return base.call(this,k,this.id==='hud'?{...q,willReadFrequently:true}:q)
  }
 })
 await page.addInitScript(()=>{
  if(!localStorage.getItem('eciv.city.save.1'))localStorage.setItem('eciv.city.save.1',JSON.stringify({played:true,grade:1,progress:2,money:8670,bank:1680,exp:{chapter:3,owned:['sport','sedan']}}))
 })
 if(hold){
  await page.goto(require('node:url').pathToFileURL(file).href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof releaseBoot==='function');await wait(450);await shot(mode+'-loading');await page.evaluate(()=>releaseBoot())
  await page.waitForSelector('#boot',{state:'detached',timeout:65000});await wait(400)
 }else await go(file)
 const stage=(id)=>page.evaluate(id=>galleryTest.ready(id),id)
 const read=()=>page.evaluate(()=>galleryTest.inspect())
 if(mode!=='before'&&mode!=='after')return require('./ui-'+mode+'.cjs')({...api,stage,read,args})
 if(!args.length||args.includes('title'))await shot(mode+'-title')
 await press('Enter',60)
 await page.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()})
 await wait(850)
 if((await labels()).includes('Paused'))await press('Escape',300)
 await wait(1220)
 const ids='hud phone jobs contacts mail feed map territory pause settings controls directory closet fleet garage homes property kit food saga-home saga-chapters saga-turf saga-crew saga-side saga-cards saga-offer saga-complete saga-fail offer receipt failure dialogue subtitle notice wanted witness talk loot vault wheel objective intro start death busted arcade lift photo ammo enter car'.split(' ')
 if(!old)ids.push('credits','stats','files','quit','reset','money','delivery','properties','switch')
 for(const id of args.length?args.filter(k=>!['title','loading'].includes(k)):ids){
  console.log('Rendering',id)
  const extra={load:['load'],display:['settings','Display'],audio:['settings','Audio'],input:['settings','Controls'],gameplay:['settings','Gameplay'],access:['settings','Accessibility'],chat:['mail','Read texts'],call:['mail','Call'],confirm:['food','Cold guava'],filtered:['jobs','Gang']}
  const [state,action]=extra[id]||[id]
  await stage(state);await wait(405)
  if(['enter','car','ammo'].includes(id)){
   await page.evaluate(id=>galleryTest.pose(id),id);await wait(425)
  }
  if(action){await click(action);await wait(185)}
  await shot(mode+'-'+id)
  console.log('PASS',id,(await labels()).slice(0,4).join(' / '))
  assert.equal(errors.length,0)
 }
},'ui')
