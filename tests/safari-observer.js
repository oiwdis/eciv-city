// Test-only observer running before the normal minified bundle in Safari.
;(()=>{
const target=location.pathname.slice(0,-5),send=data=>fetch(target,{method:'POST',body:JSON.stringify(data)}).catch(()=>{})
const labels=[],errors=[]
const snap=label=>send({stage:label,ms:Math.round(performance.now()),visible:document.visibilityState,focused:document.hasFocus(),frame:labels.slice(-6).map(q=>q[0])})
addEventListener('visibilitychange',()=>snap('visibility'))
addEventListener('focus',()=>snap('focused'))
addEventListener('blur',()=>snap('blurred'))
const note=e=>{errors.push(e);send({error:e})}
addEventListener('error',e=>note(e.message||String(e.target?.src)),true)
addEventListener('unhandledrejection',e=>note(String(e.reason)))
addEventListener('securitypolicyviolation',e=>note('CSP '+e.blockedURI))
const draw=CanvasRenderingContext2D.prototype.fillText,clear=CanvasRenderingContext2D.prototype.clearRect
CanvasRenderingContext2D.prototype.clearRect=function(...a){if(this.canvas.id==='hud')labels.length=0;return clear.apply(this,a)}
CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...args){
 if(this.canvas.id==='hud'){
  const t=this.getTransform()
  labels.push([s,(x*t.a+t.e)*innerWidth/this.canvas.width,(y*t.d+t.f)*innerHeight/this.canvas.height])
 }
 return draw.call(this,s,x,y,...args)
}
const wait=t=>new Promise(resolve=>setTimeout(resolve,t))
const key=(code,on=true)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:code,code,bubbles:true,cancelable:true}))
const tap=async(code,t=340)=>{key(code);key(code,false);await wait(t)}
const has=s=>labels.some(q=>String(q[0]).includes(s))
async function click(s){
 const q=labels.filter(q=>q[0]===s).at(-1)
 if(!q)throw Error('Missing '+s)
 for(const t of ['mousedown','mouseup'])document.querySelector('#hud').dispatchEvent(new MouseEvent(t,{bubbles:true,clientX:q[1]+2,clientY:q[2]}))
 await wait(330)
}
async function check(s){
 for(let i=0;i<45&&!has(s);i++)await wait(100)
 if(!has(s))throw Error('Missing '+s+'  '+labels.slice(-8).map(q=>q[0]))
}
const metrics=async(label,duration=1400)=>{
 await snap('Begin '+label)
 const a=[]
 await new Promise(resolve=>{function f(t){a.push(t);if(t-a[0]>duration)resolve();else requestAnimationFrame(f)}requestAnimationFrame(f)})
 const d=a.slice(1).map((t,i)=>t-a[i]).sort((a,b)=>a-b),ctx=document.querySelector('#world').getContext('webgl2')
 await send({label,width:innerWidth,height:innerHeight,visible:document.visibilityState,fps:+(d.length*1000/(a.at(-1)-a[0])).toFixed(2),maxMs:Math.round(d.at(-1)),p95:+d[Math.floor(.95*d.length)].toFixed(1),gl:ctx.getError(),text:labels.slice(-6).map(q=>q[0])})
}
async function run(){
 await send({agent:navigator.userAgent})
 for(let i=0;i<400&&document.querySelector('#boot');i++)await wait(120)
 if(document.querySelector('#boot'))throw Error('Boot still open')
 await wait(1100)
 await send({title:document.title,timeMs:Math.round(performance.now()),display:document.getElementById('display')?'WebGPU':'WebGL'})
 while(document.hidden)await wait(400)
 await snap('Before Enter')
 await tap('Enter',650);await snap('Before K');await tap('KeyK')
 await snap('After K')
 await wait(4200)
 await snap('After warmup')
 while(document.hidden)await wait(400)
 if(has('Paused'))await tap('Escape')
 if(has('Walk to Tess'))await tap('KeyK')
 key('KeyW');await metrics('Sunwash');key('KeyW',false)
 if(has('Paused'))await tap('Escape')
 await tap('KeyV',1780);await snap('After switch')
 if(has('Paused'))await tap('Escape')
 await tap('KeyM')
 if(!has('Contacts')&&has('FREE ROAM'))await tap('KeyM',700)
 await check('Contacts')
 for(const [app,signal] of [['Jobs','Set waypoint'],['Contacts','Lio Venn'],['Messages','Back'],['Sandwire','Back'],['Bank','Find ATM'],['Properties','Sundial Realty'],['Delivery','Browse vehicles']]){
  await click(app);await check(signal);await snap(app)
  if(app==='Jobs'){
   for(const tab of ['Story','Side','Gang','Races']){await click(tab);await check(tab==='Gang'?'Change ally':'Set waypoint')}
   await snap('Jobs filters')
  }
  await tap('Escape');await check('Contacts')
 }
 await click('Camera')
 if(document.querySelector('#photo').hidden)throw Error('Missing camera')
 await tap('Escape');await check('Contacts')
 await click('Map')
 await check('State map');await click('Luma Keys');await click('Fast travel')
 await wait(1800);await metrics('Luma Keys')
 await tap('KeyL');await check('Crews & territory');await tap('Escape')
 await tap('Escape');await check('Paused');await click('Settings')
 await check('Preset')
 for(let i=0;i<4;i++){
  await click('Preset');await wait(500)
  const grade=JSON.parse(localStorage.getItem('eciv.city.save.1')).grade
  if(grade!==(i+2)%4)throw Error('Unexpected preset '+grade)
  await snap('Grade '+grade)
 }
 for(const [section,row] of [['Display','UI scale'],['Audio','Vehicle radio'],['Controls','Look sensitivity'],['Gameplay','Blood'],['Accessibility','Subtitle size']]){
  await click(section);await check(row);await snap(section)
 }
 for(const label of ['Colorblind blips','Subtitle size','Reduced motion'])await click(label)
 const prefs=JSON.parse(localStorage.getItem('eciv.city.save.1'))
 if(!prefs.colorblind||prefs.subtitleScale!==1.2||!prefs.reduceMotion)throw Error('Accessibility settings did not persist')
 await tap('Escape');await tap('Escape')
 await tap('KeyN');await check('State map');await click('Cinder Ward');await click('Fast travel')
 await wait(900);await metrics('Cinder Ward')
 const state=JSON.parse(localStorage.getItem('eciv.city.save.1'))
 await tap('Escape')
 await send({done:true,ok:!errors.length&&state.version===3&&state.exp.hero===1&&state.grade===1,version:state.version,hero:state.exp.hero,errors})
 document.title='Eciv City • Safari check complete'
}
addEventListener('load',()=>run().catch(e=>send({done:true,ok:false,message:e.message,errors})))
})()
