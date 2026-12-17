// Run with NODE_PATH=... ESBUILD=... node outputs/tests/ui-review.cjs tour
// Add "film", "settings", "apps" or "reload" to repeat an individual path.
// No staged screens or simulated state changes. The browser's own events drive
// the tour. Only the fresh QA profile's initial save and the recorder are set up.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')

async function recorder(page,scratch){
 // Record the Chrome compositor so DOM photo controls and CSS filters match
 // what was on screen. Take the test-only PCM feed from the final in-game mixer.
 const dir=path.join(scratch,'tour-frames'),events=[]
 fs.mkdirSync(dir,{recursive:true})
 const dev=await page.context().newCDPSession(page)
 const pending=[]
 let last=-Infinity
 dev.on('Page.screencastFrame',({data,metadata,sessionId})=>{
  dev.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  const time=metadata.timestamp
  if(!Number.isFinite(time)||time-last<1/30-.003)return
  last=time
  const name='frame-'+String(events.length).padStart(5,'0')+'.jpg'
  events.push({name,time})
  pending.push(fs.promises.writeFile(path.join(dir,name),Buffer.from(data,'base64')))
 })
 await dev.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1920,maxHeight:1440,everyNthFrame:1})
 // Avoid lossy recompression and capture the original stereo samples.
 // A processor with silent output keeps the monitor path independent.
 const tap=await page.evaluateHandle(()=>{
  const samples=[]
  let listening=false,context,rec,frames=0
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(...args){
   const r=connect.apply(this,args)
   if(!context&&args[0]===this.context.destination){
    context=this.context
    rec=context.createScriptProcessor(2048,2,2)
    rec.onaudioprocess=e=>{
     if(!listening)return
     const a=e.inputBuffer.getChannelData(0),b=e.inputBuffer.getChannelData(1)
     const packet=new Int16Array(a.length*2)
     for(let i=0;i<a.length;i++){
      packet[i*2]=Math.round(Math.min(1,Math.max(-1,a[i]))*32767)
      packet[i*2+1]=Math.round(Math.min(1,Math.max(-1,b[i]))*32767)
     }
     samples.push(packet);frames+=a.length
    }
    connect.call(this,rec);connect.call(rec,context.destination)
    AudioNode.prototype.connect=connect
   }
   return r
  }
  return {
   start(){listening=true;return {time:Date.now()/1000,audio:context?.state,rate:context?.sampleRate}},
   stop(){listening=false;rec?.disconnect();return {frames,packets:samples.length}},
   extract(i){return btoa(String.fromCharCode(...new Uint8Array(samples[i].buffer)))}
  }
 })
 await page.keyboard.press('ArrowDown');await page.waitForTimeout(225)
 await page.keyboard.press('ArrowUp');await page.waitForTimeout(160)
 const started=await tap.evaluate(x=>x.start())
 assert.equal(started.audio,'running')
 console.log('Recorder',started)
 return async()=>{
  const end=await page.evaluate(()=>Date.now()/1000)
  await dev.send('Page.stopScreencast')
  const {frames,packets}=await tap.evaluate(x=>x.stop())
  await Promise.all(pending);await dev.detach()
  const fd=fs.openSync(path.join(scratch,'tour-audio.s16le'),'w')
  for(let n=0;n<packets;n+=96){
   const rows=await tap.evaluate((x,n)=>Array.from({length:n[1]},(_,i)=>x.extract(i+n[0])),[n,Math.min(96,packets-n)])
   for(const row of rows)fs.writeSync(fd,Buffer.from(row,'base64'))
  }
  fs.closeSync(fd);await tap.dispose()
  assert(frames>started.rate*20,'Missing game audio')
  // Preserve actual frame intervals, including static menu shots.
  const timeline=events.filter(e=>e.time>=started.time&&e.time<end)
  const manifest=['ffconcat version 1.0']
  for(const [i,event] of timeline.entries()){
   manifest.push('file '+event.name,'option framerate 1000','duration '+((timeline[i+1]?.time??end)-(i?event.time:started.time)).toFixed(6))
  }
  if(timeline.length)manifest.push('file '+timeline.at(-1).name,'option framerate 1000')
  fs.writeFileSync(path.join(dir,'sequence.ffconcat'),manifest.join('\n')+'\n')
  fs.writeFileSync(path.join(scratch,'tour-video.json'),JSON.stringify({started,end,frames,events}))
  console.log('Recording',end-started.time,'seconds,',timeline.length,'compositor frames,',frames,'stereo sample frames')
  assert(timeline.length>130,'Insufficient compositor frames')
 }
}

module.exports=async ({page,args,read,wait,press,ensure,labels,errors,scratch,screen})=>{
 const run=k=>!args.length||args.includes(k)
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('eciv.city.save.1')))
 const tick=async(ms=260)=>{await wait(ms);assert.deepEqual(errors,[])}
 const menu=async(name,label)=>{
  const state=await read()
  assert.equal(state.menu,name,'Expected menu '+name+', found '+JSON.stringify(state))
  if(label)await has(label)
  console.log('PASS',name||'free roam',label||'')
 }
 const has=async text=>{
  const a=await labels()
  assert(a.includes(text),'Missing “'+text+'” on '+(await read()).menu+': '+a.join(' / '))
 }
 const anchor=async(text,i=0)=>{
  const row=await page.evaluate(([s,k])=>document.labels.filter(a=>a[0]===s).at(k),[text,i])
  if(!row)throw Error('Missing button '+text+' in '+(await labels()).join(' / '))
  return row
 }
 const click=async(text,ms=265,i=0)=>{
  const [,x,y]=await anchor(text,i)
  await page.mouse.move(x+2,y);if(filming)await wait(121)
  await page.mouse.click(x+2,y);await tick(ms)
 }
 const back=async(name,ms=280)=>{await press('Escape',ms);await menu(name)}
 const pause=async(ms=280)=>{await press('Escape',ms);await menu('pause','Paused')}
 const start=async()=>{
  await press('Enter',55)
  await page.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()})
  await tick(830)
  if((await read()).menu==='pause')await press('Escape',300)
  await menu('')
 }
 const phone=async(ms=305)=>{await press('m',ms);await menu('phone','Jobs')}
 let filming=false
 await ensure()
 console.log('Full-screen tour',await screen())
 await menu('title','Continue')
 if(run('film')){
  // One uncut take of the title, street, pause menu, map and apps.
  filming=true
  const finish=await recorder(page,scratch)
  await wait(1610);await start();await tick(970)
  await pause(1220)
  await click('Missions & stats',1060);await menu('stats','Harbor story')
  await click('Back',380)
  await click('Settings',930);await menu('settings','Preset')
  await click('Accessibility',850);await menu('settings','Subtitle size')
  await back('pause',480)
  await click('Map',1060);await menu('map','State map')
  await click('Territory',990);await has('Crew')
  await click('Jobs',420);await press(']',825)
  await click('Set waypoint',650)
  await back('pause',480);await back('',740)
  await phone(1510)
  await press('ArrowRight',185);await press('Enter',1590);await menu('jobs','Night Freight')
  await click('Races',1020);await has('Breakwater Sprint')
  await click('Gang',1070);await has('Change ally')
  await click('Side',915);await has('Night Fare')
  await click('Story',845);await has('Night Freight')
  await back('phone',510)
  await click('Contacts',920);await menu('contacts','Mina Voss')
  await click('Mina Voss',830);await has('Call')
  await click('Call',1120);await has('Hang up')
  await click('Hang up',380);await click('Messages',1240);await menu('mail','All texts')
  await click('Resume',590)
  await menu('');await phone(670)
  await click('Sandwire',1260);await menu('feed','Loopwatch')
  await press('Enter',380);await back('phone',450)
  await click('Bank',1320);await menu('money','Sunwash Mutual');await has('$10,350')
  await back('phone',425)
  await click('Properties',940);await menu('properties','Pearl Cottage')
  await click('Pearl Cottage',1330);await menu('life','Buy property')
  await back('properties',390);await back('phone',400)
  await click('Delivery',1040);await menu('delivery','Caldero Vane')
  await click('Caldero Vane',1100);await has('Confirm delivery')
  await click('Cancel',380);await back('phone',545)
  await click('Camera',1240);await menu('photo')
  assert(await page.locator('#photo').isVisible())
  await back('phone',510)
  await click('Afterlight',1260);await menu('saga','The night shift')
  await back('phone',625);await click('Resume',1475);await menu('')
  await finish();filming=false
  await ensure()
  console.log('PASS recorded full-screen native menu and phone route')
 }else await start()
 if(run('settings')){
  await ensure()
  await pause();await press('s',300);await menu('settings','Preset')
  const orig=await saved()
  const changed=new Set()
  const savedValue=async(k,n)=>{
   const v=(await saved())[k]
   assert.equal(v,n,k+' saved with wrong value')
   if(n!==orig[k])changed.add(k)
   console.log('PASS setting',k,v)
  }
  for(const i of [2,3,0,1]){
   await press('ArrowRight',215)
   await savedValue('grade',i)
  }
  const drag=async(label,key,n,ratio)=>{
   const [,x,y]=await anchor(label)
   const s=await page.evaluate(()=>Math.min(innerHeight/806,innerWidth/1300)*galleryTest.inspect().scale)
   await page.mouse.move(x+200*s,y+49*s)
   await page.mouse.down()
   await page.mouse.move(x+582*ratio*s,y+49*s,{steps:4})
   await page.mouse.up();await tick(230);await savedValue(key,n)
  }
  const set=async(label,key,n)=>{
   await click(label,175);await savedValue(key,n)
   await press('ArrowLeft',175);await savedValue(key,orig[key])
  }
  await drag('Resolution scale','scale',1.1,55/70)
  await drag('Resolution scale','scale',1,45/70)
  await set('Sharpened upscaling','upscale',true)
  await click('Display')
  for(const n of [.8,1.3,1])await drag('UI scale','uiScale',n,(n-.8)/.5)
  await set('Idle HUD fade','idleFade',false)
  await click('Audio')
  await set('Sound','volume',100)
  await set('Vehicle radio','station',2)
  await click('Controls')
  await set('Look sensitivity','sensitivity',4)
  await set('Invert vertical look','invertY',true)
  await click('Gameplay')
  await set('Blood','blood',false)
  await click('Accessibility')
  await set('Colorblind blips','colorblind',true)
  for(const n of [1.2,1.4,1]){await click('Subtitle size',175);await savedValue('subtitleScale',n)}
  await set('Reduced motion','reduceMotion',true)
  assert.equal(changed.size,13)
  await back('pause')
  await press('j',280);await menu('stats','Postcards')
  await click('Jobs');await menu('jobs');await back('stats')
  await click('Afterlight',270,-1);await menu('saga');await back('stats')
  await back('pause');await click('Controls');await menu('controls','ARROWS')
  await back('pause')
  await click('Save / Load');await menu('files')
  await click('Save game');await has('Game saved')
  await click('Load last save');await menu('load','Load your save?')
  await click('Cancel');await menu('files')
  await back('pause');await click('Quit');await menu('quit','Leave the city?')
  await back('pause');await click('Resume');await menu('')
  await ensure()
  console.log('PASS 13 changed and restored preferences, pause shortcuts, both stats submenus and confirmation cancellation')
 }
 if(run('apps')){
  await ensure()
  await phone()
  await click('Messages');await menu('mail','Read texts')
  await click('Read texts');await has('All texts')
  await click('Call');await has('Hang up')
  await back('mail');await has('All texts');await click('All texts')
  await back('phone');await click('Contacts');await menu('contacts','Mina Voss')
  if((await labels()).includes('Next')){
   await press('PageDown',155);await click('Previous',155);await has('Mina Voss')
  }
  await back('phone');await click('Jobs');await menu('jobs','Night Freight')
  await click('Next',190);await click('Previous',190);await press('d',190)
  await has('Night Freight')
  await click('Gang',175);const sponsor=(await labels())[0]
  await click('Change ally',175);assert.notEqual((await labels())[0],sponsor)
  await click('Races',175);await page.mouse.wheel(0,260);await tick()
  await has('Crown Circuit')
  await click('Side',175);await click('Accept job',410);await menu('')
  await press('j',300);await menu('jobs','End current job')
  await click('End current job');await has('End this job?');await back('jobs')
  await click('End current job');await click('End job');await menu('')
  await phone();await click('Map');await menu('map')
  for(const k of ['Jobs','Shops','Homes','Vehicles','Crews','All'])await click(k,150)
  await page.mouse.wheel(0,-130);await tick(145);await press('d',120)
  await click('Center',135);await click('Fit',135);await click('Territory')
  await click('Luma Keys',200,-1)
  await click('Set waypoint');await click('Clear route');await has('Choose a destination')
  await back('phone');await click('Camera');await menu('photo')
  for(const id of ['sunTime','iris','lens','focus']){
   const el=page.locator('#'+id),old=await el.inputValue()
   await el.press('ArrowRight');await tick(75)
   assert.notEqual(await el.inputValue(),old)
  }
  await page.locator('#stock').selectOption('1')
  await press('h');assert(!await page.locator('#photo').isVisible())
  await press('h');assert(await page.locator('#photo').isVisible())
  await page.locator('#donePhoto').click();await tick();await menu('phone')
  await click('Shops');await menu('life','Shops & homes');await back('phone')
  await click('Afterlight');await menu('saga','The night shift')
  await click('Chapters',215,-1);await has('Change act')
  await click('Change act',180);await has('Proof of title')
  await back('saga');await click('Crews & territory')
  await click('Luma Keys');await has('Change ally')
  await click('Change ally');await back('saga');await back('saga')
  await click('Postcards');await has('Undiscovered');await back('saga')
  await click('Street work');await has('Parcel run  ·  Una Briar')
  await back('saga');await back('phone')
  await click('Settings');await menu('settings','Preset');await back('phone')
  await click('Controls');await menu('controls','ARROWS');await back('phone')
  await click('Save at home');await menu('')
  await phone();await click('Delivery');await menu('delivery','Mirell Vale')
  await click('Browse vehicles');await menu('life','Slipstream Motors');await back('delivery')
  await click('Mirell Vale');await click('Confirm delivery',590);await menu('')
  assert.equal((await saved()).garage.type,'sedan')
  await phone();await click('Bank');await menu('money','Find ATM')
  await click('Find ATM');await menu('')
  await phone();await click('Properties');await click('Maris Apartments')
  await menu('life','Set waypoint');await back('properties');await back('phone')
  await click('Switch',1440);await menu('');assert.equal((await read()).hero,1)
  await page.keyboard.down('v');await tick(315)
  await press('ArrowLeft');await page.keyboard.up('v');await tick(1370)
  assert.equal((await read()).hero,0)
  await page.keyboard.down('Tab');await tick(280);await press('ArrowRight')
  await press('ArrowLeft');await page.keyboard.up('Tab');await tick()
  await phone();await click('Sandwire');await menu('feed','Loopwatch')
  await press('Enter');await click('Back')
  await menu('phone');await click('Resume');await menu('')
  await ensure()
  console.log('PASS apps, filters, call, cancellation, map layers, sliders, camera, shops, Afterlight, delivery, bank, property and both radial menus')
 }
 if(run('reload')){
  const reload=async(label,expected)=>{
   const nav=page.waitForEvent('domcontentloaded',{timeout:20000})
   await click(label);await nav
   await page.waitForSelector('#boot',{state:'detached',timeout:70000})
   await tick(840);await menu(expected);await ensure()
  }
  await pause();await click('Save / Load');await click('Save game');await has('Game saved')
  const before=await saved()
  await click('Load last save');await reload('Load game','')
  const restored=await saved()
  for(const name of ['progress','grade','money','bank','garage','uiScale','colorblind','volume'])assert.deepEqual(restored[name],before[name],name)
  await pause();await click('Quit');await reload('Save & return to title','title')
  await click('Credits');await menu('credits','CMU terms')
  const count=+(await labels()).find(k=>/^1 \/ \d+$/.test(k)).split(' / ')[1]
  for(let i=2;i<=count;i++){await press('ArrowRight',108);await has(i+' / '+count)}
  await click('Next');await has('1 / '+count);await click('Previous');await has(count+' / '+count)
  await back('title');await click('Controls');await menu('controls','ARROWS');await back('title')
  await click('Settings');await menu('settings','Preset');await click('Accessibility')
  await click('Colorblind blips');await back('title')
  await click('New game');await menu('reset','Start over?');await click('Cancel')
  assert.equal((await saved()).money,before.money)
  await click('New game');await reload('Start new game','')
  const fresh=await saved()
  assert.equal(fresh.money,350);assert.equal(fresh.progress,0);assert.equal(fresh.colorblind,true)
  assert.equal((await read()).guide,0)
  console.log('PASS save, load, return to title, browse all '+count+' credits pages, cancel, reset progress with settings preserved')
 }
 await ensure()
 console.log('PASS menu input route in full-screen Chrome')
}

// Export the same visual track and Web Audio mix. Preserve the full native
// viewport ratio rather than cropping a strip from the HUD for 16:9 video.
if(require.main===module){
 const {execFileSync}=require('node:child_process')
 const dir=path.resolve('work/ui'),seq=path.join(dir,'tour-frames/sequence.ffconcat')
 const video=JSON.parse(fs.readFileSync(path.join(dir,'tour-video.json')))
 const fade='st='+(video.end-video.started.time-.36).toFixed(3)+':d=0.32'
 const file=path.resolve('outputs/screenshots/ui/walkthrough.mp4')
 execFileSync('ffmpeg',['-y','-hide_banner','-loglevel','warning',
  '-f','concat','-safe','0','-i',seq,'-f','s16le','-ar',String(video.started.rate),'-ac','2','-i',path.join(dir,'tour-audio.s16le'),
  '-map','0:v:0','-map','1:a:0','-vf','fps=30,setsar=1,scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,fade=in:st=0:d=0.17,fade=out:'+fade,
  '-colorspace','bt709','-color_range','tv','-color_trc','bt709','-color_primaries','bt709',
  '-af','volume=10dB,afade=in:st=0:d=0.15,afade=out:'+fade,
  '-c:v','libx264','-preset','veryfast','-crf','17','-threads','4','-c:a','aac','-b:a','160k','-movflags','+faststart',file],
  {stdio:['ignore','inherit','inherit']})
 console.log('Wrote',file,fs.statSync(file).size,'bytes')
}
