import {toolkit,ink,mint,paper,ease,metrics} from './style.js'
import {handset} from './handset.js'
import {dispatch} from './dispatch.js'
import {panels} from './panels.js'
import {instruments} from './hud.js'
import {makeChart} from './chart.js'

const apps=new Set(['phone','jobs','contacts','mail','feed','money','properties','delivery'])
const dispatches=new Set(['offer','failure','receipt'])
const clear=new Set(['','title','social','photo'])
export function interfaceLayer(g,canvas){
 const t=toolkit(g,canvas),{c}=t,story=dispatch(g,t),chart=makeChart(g,t),phone=handset(g,t)
 const screens=panels(g,t,open,back),hud=instruments(g,t,chart,story)
 const history=[]
 let showing='',previous='',depart=null,closed=0,modal=false
 function setup(name){
  showing=name
  t.resetFocus()
  if(name==='map')chart.reset()
  if(name==='jobs')g.crew?.select(g.job?.id??g.inbox?.id??g.crew.next)
  if(apps.has(name))phone.reset(name)
  screens.reset(name)
 }
 function open(name,returning=false){
  if(!g.menu)history.length=0
  else if(!returning&&name!==g.menu)history.push(g.menu)
  g.tap=g.fire=g.aim=false
  g.keys.clear();g.menu=name
  setup(name)
  if(g.guide)g.crew.guide()
  if(document.pointerLockElement)document.exitPointerLock()
  if(!returning)g.sound.fx('click')
 }
 function back(){
  if(g.menu==='title')return
  g.sound.fx('back')
  if(dispatches.has(g.menu)){story.dismiss();return}
  if(history.length)open(history.pop(),true)
  else{g.menu='';g.request()}
 }
 function key(code,shift){
  const m=g.menu
  if(!m)return
  t.useKeyboard()
  if(m==='social')return g.social.key(code,shift)
  if(m==='map'&&chart.key(code))return
  if(m==='offer'&&code==='KeyE')return g.crew.accept()
  if((apps.has(m)&&phone.key(code))||(m==='life'&&g.life.key?.(code))||(m==='saga'&&g.saga.key?.(code))||screens.key(code)){
   g.sound.fx(code==='Escape'?'back':'hover');return
  }
  if(code==='Escape'||code==='KeyP'||code==='Backspace'||code==='KeyM'&&m==='phone')return back()
  t.navigate(code,shift)
 }
 function scroll(d){
  if(g.menu==='map')chart.zoom(-d)
  else if(apps.has(g.menu))phone.scroll(d)
  else if(g.menu==='credits')key(d>0?'ArrowRight':'ArrowLeft')
 }
 function resize(){
  const scale=Math.min(innerHeight/806,innerWidth/1300)*(g.uiScale||1)
  t.W=innerWidth/scale;t.H=innerHeight/scale;t.scale=scale
  const ratio=Math.min(devicePixelRatio,2)
  canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio)
  c.setTransform(scale*ratio,0,0,scale*ratio,0,0)
  document.documentElement?.style.setProperty('--size',Math.min(scale,innerHeight/720))
  depart=null
 }
 function draw(){
  const m=g.menu,{W,H}=t,now=performance.now(),dialog=!!(g.lift||g.arcade)
  if(dialog!==modal){
   modal=dialog
   if(modal&&document.pointerLockElement)document.exitPointerLock()
   if(!modal&&!m&&!g.death)g.request()
  }
  if(showing!==m)setup(m)
  if(m!==previous){
   if(!m&&!g.reduceMotion&&apps.has(previous)&&canvas.ownerDocument){
    depart=document.createElement('canvas')
    depart.width=canvas.width;depart.height=canvas.height
    depart.getContext('2d').drawImage(canvas,0,0)
    closed=now
   }else depart=null
   if(!m)history.length=0
   previous=m
   document.body?.classList.toggle('soft',!clear.has(m))
  }
  t.begin()
  if(m){
   const amt=g.reduceMotion?1:ease(t.since()/metrics.enter)
   c.save()
   c.globalAlpha=.25+.75*amt
   if(!clear.has(m))t.box(0,0,W,H,apps.has(m)?'#03112052':'#0412218f')
   if(m==='photo'){
    if(!g.photo.clean&&document.getElementById('still').hidden){
     const over=t.zone(24,23,138,39,g.closePhoto)
     t.box(24,23,138,39,over?mint:ink,10)
     t.txt('Resume  ·  Esc',93,43,14,over?ink:paper,700,'center')
    }
   }else if(m==='social')g.social.draw(t)
   else if(dispatches.has(m))story.modal()
   else if(m==='map')chart.page(W,H,back)
   else if(m==='life')g.life.panel(t,back)
   else if(m==='saga')g.saga.panel(t,back)
   else if(apps.has(m)){
    if(m==='phone'){t.offsetY=(1-amt)*62;c.translate(0,t.offsetY)}
    phone.draw(W,H,back)
   }else screens.draw(m,W,H)
   c.restore()
  }else if(g.saga?.cinematic)g.saga.scene(t)
  else hud.draw()
  if(depart){
   const f=(now-closed)/metrics.leave
   if(f>=1)depart=null
   else{c.save();c.globalAlpha=1-ease(f);c.drawImage(depart,0,f*115,W,H);c.restore()}
  }
  const hover=t.end(),cls=m||modal?(hover?'over':''):'play'
  if(cls!==canvas.className)canvas.className=cls
 }
 let pressed='',repeat=0
 const nav=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
 function pad(){
  if(!navigator.getGamepads)return
  let controller
  try{controller=Array.from(navigator.getGamepads()).find(a=>a?.connected)}catch{return}
  if(!controller){pressed='';return}
  const {axes,buttons}=controller,on=i=>buttons[i]?.pressed
  const h=axes[0]||0,v=axes[1]||0
  let code=on(1)?'Escape':on(0)?'Enter':on(9)?'Start':on(4)?'Previous':on(5)?'Tab':nav.find((_,i)=>on(i+12))
  if(!code&&Math.max(Math.abs(h),Math.abs(v))>.56)code=Math.abs(h)>Math.abs(v)?nav[h<0?2:3]:nav[v<0?0:1]
  if(!code){pressed='';return}
  const now=performance.now(),held=code===pressed
  if(held&&(now<repeat||!nav.includes(code)))return
  repeat=now+(held?155:390);pressed=code
  if(!held&&!g.sound.c)g.sound.start?.()
  if(g.photo){
   if(code==='Escape'||code==='Start')return g.closePhoto()
   const all=[...document.querySelectorAll('#photo:not([hidden]) :is(button,select,input):enabled')]
   if(!all.length)return
   const i=all.indexOf(document.activeElement),el=all[i]
   if(el&&code==='Enter'&&el.tagName==='BUTTON')el.click()
   else if(el&&['ArrowLeft','ArrowRight'].includes(code)&&el.tagName!=='BUTTON'){
    const d=code==='ArrowLeft'?-1:1
    if(el.tagName==='SELECT')el.selectedIndex=(el.options.length+el.selectedIndex+d)%el.options.length
    else el.stepUp(d*5)
    el.dispatchEvent(new Event('input',{bubbles:true}))
   }else all[(all.length+i+(['ArrowUp','Previous'].includes(code)?-1:1))%all.length].focus()
   return
  }
  if(g.menu){
   key(code==='Start'?'Escape':code==='Previous'?'Tab':code,code==='Previous')
   g.invalidate?.()
  }
  else if(g.death){if(code==='Enter')g.death.left=0}
  else if(modal)g.actions.handle(code==='Enter'?'KeyE':code)
  else if(g.switchWheel||g.wheel){
   if(code==='Escape')g.wheel=g.switchWheel=false
   else if(code==='Enter'){
    if(g.switchWheel){g.switchWheel=false;g.switchHero(g.pickHero)}
    else{g.wheel=false;g.equip(g.choice)}
   }else if(nav.includes(code)){
    const dir=code==='ArrowLeft'||code==='ArrowUp'?-1:1
    if(g.switchWheel)g.pickHero=dir>0?1:0
    else g.choice=(g.choice+8+dir)%8
   }
  }else if(code==='Start')open('pause')
 }
 return {changeScale:resize,resize,draw,key,open,move:t.move,click:t.click,release:t.release,scroll,zoom:chart.zoom,pad}
}
