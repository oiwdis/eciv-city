// Shared by the street population, floor occupants and regulars on the pier.
import {arms,caps} from './play.js'
import {sites} from './jobs.js'
import {blockedCar} from './contacts.js'
import {pose,dist,turn} from './world.js'

const {abs,min,max,floor,atan2}=Math
const names='Vale Rio Nell Keir Navi Flo Iri Kit Lark Jules Brie Lio Sol Teo Ren Mina Rue Niko Ash Una Wynn Ari Remy Sio Moss Jan Tali Joss Dev Pia Calla Ciro Anu River Cam Noa Lo Tavi Ell Thane'.split(' ')
const surnames='Rell Nori Maret Calle Lune Avan Varo Evet Roan Nilo Ives Senna Sano Darra Fenn Arco'.split(' ')
const options=['Greet','Ask for directions','Insult','Rob']
import {ink as navy,paper,mint as aqua,gold as yellow,coral as orange,mute as dim,card,family} from './style.js'
const colors={angry:orange,scared:yellow,friendly:aqua}
const shop=['cashier','server','shopkeeper','bartender','concierge','attendant','mechanic']
const official=n=>n.role==='cop'||n.job==='guard'
const teller=n=>n.job==='teller'
const choices={
 friendly:['The wheel’s best at sunset. Trust me.','Hey! You just move here?','Got the whole afternoon off. You?','The coffee at Saltrow keeps me going.','First day off in a week. Feels good.','Morning ferry’s worth the early start.','Hey there. Nice to see a new face.','Careful at the pier. The boards get slick.'],
 angry:['I remember you. Keep walking.','You again? Give me some space.','We’re done talking.'],
 scared:['Easy. I’m just trying to get home.','Please, leave me out of this.','I don’t want any trouble.'],
 shop:['We’re still open. Come have a look.','I’ve got a minute. What can I do for you?','Welcome in. Take your time.'],
 repeat:['Back already?','It’s you again. How’s it going?','Hey, we just met!'],
 protest:['Say that again. I dare you.','Who do you think you are?','You’ve got a lot of nerve.'],
 retreat:['I’m going. Just leave me alone!','Whatever. I’m out of here.','I don’t have time for this.'],
 robbed:['Fine, take it. Just leave me alone.','That’s everything I have.','Okay, okay! Here.']
}
const pick=a=>a[floor(Math.random()*a.length)]
function identity(g,n){
 const i=n.i??g.inside?.room.people.indexOf(n)??0
 const seed=(i*17+(n.model?.userData?.avatar||0)*43+(g.inside?g.inside.b.id*23+g.inside.f*61:0))>>>0
 const name=n.name||names[seed%names.length]+' '+surnames[(seed+i*6)%surnames.length]
 const role=n.job||((n.contactId!=null)?'Crew contact':n.role==='cop'?'City patrol':n.guest?'Pier visitor':n.behavior==='jog'?'Jogger':'Local')
 const mood=(n.angryUntil>g.t)?'angry':(n.scaredUntil>g.t||n.panic>0||g.weapon>0||g.stars>0||g.reporting?.actor===n)?'scared':'friendly'
 return {n,seed,name,role,mood}
}
function condition(g,n){
 if(official(n)||teller(n)||n.contactId!=null)return 'Unavailable'
 if(n.robbed)return 'Empty pockets'
 return g.weapon>0?'':'Unarmed'
}
export function makeSocial(g){
 const p=g.player
 // A streamed floor can be rebuilt while a previous conversation is fresh.
 // Keep only a handful of short-lived records, never references to unloaded rooms.
 const visits=new Map()
 const key=n=>g.inside.b.id+'/'+g.inside.f+'/'+g.inside.room.people.indexOf(n)
 function remember(n){
  if(!g.inside)return
  const id=key(n)
  visits.delete(id)
  if(visits.size>=64)visits.delete(visits.keys().next().value)
  visits.set(id,{until:g.t+45,angryUntil:n.angryUntil,scaredUntil:n.scaredUntil,greetedUntil:n.greetedUntil,robbed:n.robbed})
 }
 function recall(n){
  if(!g.inside||n.recalled)return
  n.recalled=true
  const row=visits.get(key(n))
  if(row&&row.until>g.t)for(const k of ['angryUntil','scaredUntil','greetedUntil','robbed'])n[k]=row[k]
 }
 function close(){
  g.dialogue=null
  if(g.menu==='social'){g.menu='';g.keys.clear();g.request?.()}
 }
 function cancel(){
  g.loot=g.subtitle=g.dialogue=null
  if(g.menu==='social')g.menu=''
 }
 function open(n){
  if(!n?.active||n.hp<=0||g.death||g.car||g.entry||g.loot||g.wheel||g.menu)return
  recall(n)
  g.subtitle=null
  g.dialogue={...identity(g,n),index:0}
  g.aim=g.fire=g.tap=false;g.keys.clear();g.menu='social'
  g.sound.fx('click')
  if(globalThis.document?.pointerLockElement)document.exitPointerLock()
 }
 function reply(d,text,mood=d.mood){
  g.subtitle={n:d.n,name:d.name,mood,text,until:g.t+3.65}
  g.sound.voice?.(d.seed,mood)
 }
 function choose(i){
  const d=g.dialogue
  if(!d||g.menu!=='social')return
  const {n,mood,seed}=d
  if(!n.active||n.hp<=0||dist(p,n)>3.25){close();return}
  const block=i===3&&condition(g,n)
  if(block){d.index=i;g.sound.fx('fail',.28);return}
  close()
  if(i===0){
   const lines=mood!=='friendly'?choices[mood]:n.greetedUntil>g.t?choices.repeat:
    official(n)?['Enjoy the city. Take it easy out there.']:teller(n)?['Welcome. I can help at the counter.']:shop.includes(n.job)?choices.shop:choices.friendly
   reply(d,n.greetedUntil>g.t?pick(lines):lines[seed%lines.length])
   n.greetedUntil=g.t+30
  }else if(i===1){
   const places=[...sites.slice(0,4),sites[5],{...g.actions.ticket,name:'Sunwash Wheel'}].filter(o=>dist(p,o)>22)
   const q=pick(places)
   g.waypoint={x:q.x,z:q.z,name:q.name,label:q.name}
   const text=mood==='angry'?q.name+'. Now get lost.':mood==='scared'?'Try '+q.name+'. Can I go now?':'I’d try '+q.name+'. I marked it for you.'
   reply(d,text);g.sound.fx('phone',.42)
  }else if(i===2){
   const fight=!g.inside&&n.contactId==null&&!official(n)&&mood!=='scared'&&(mood==='angry'||Math.random()<.44)
   n.angryUntil=g.t+22
   if(!fight){
    if(g.reporting?.actor===n)g.scare?.(n)
    n.scaredUntil=n.angryUntil
   }
   reply(d,pick(fight?choices.protest:choices.retreat),'angry')
  }else{
   const cash=8+floor(Math.random()*35)
   n.robbed=true;n.angryUntil=0
   g.scare?.(n)
   n.scaredUntil=g.t+17
   g.crime(.9,{point:n,victim:n,exclude:n})
   g.money+=cash;g.notify('Cash   +$'+cash,2.3);g.sound.fx('pickup')
   reply(d,pick(choices.robbed),'scared')
   g.save()
  }
  remember(n)
 }
 function input(code,reverse=false){
  const d=g.dialogue
  if(!d)return
  if(['Escape','KeyM','KeyP','Backspace'].includes(code)){close();return}
  if(['KeyE','Enter','Space'].includes(code))return choose(d.index)
  if(/^Digit[1-4]$/.test(code))return choose(+code.slice(5)-1)
  const step=code==='Tab'?(reverse?-1:1):['KeyS','ArrowDown'].includes(code)?1:['KeyW','ArrowUp'].includes(code)?-1:0
  if(step){
   const count=condition(g,d.n)?3:4
   d.index=(d.index+step+count)%count;g.sound.fx('hover',.45)
  }
 }
 function visible(n,dead,d){
  const y=(g.inside?.a.y||0)+(dead?.51:1.45)
  if(abs((n.y||0)-(p.y||0))>1.24)return false
  const solid=g.inside?g.space.solid:g.solid
  const count=Math.ceil(d/.21)
  for(let i=1;i<count;i++){
   const x=p.x+(n.x-p.x)*i/count,z=p.z+(n.z-p.z)*i/count
   if(solid?.(x,z,.044,y))return false
   if(!g.inside?.f&&blockedCar(g,x,z,g.inside?.b.id,.01))return false
  }
  return true
 }
 function resting(n){
  if(!n?.active||!(n.hp<=0)||n.looted)return false
  const r=g.ragdolls?.state?.(n)
  return !r||r.velocity<2.7&&r.hipY-(n.y||0)<1.06
 }
 function nearby(offer){
  if(g.car||g.wheel||g.climb||p.dy>0||g.loot)return
  for(const n of g.inside?.room.people||g.people){
   if(!n.active||n.model?.visible===false||abs(n.x-p.x)>3.1||abs(n.z-p.z)>3.1)continue
   const dead=n.hp<=0,d=dist(n,p)
   if(dead){
    if(d<=1.62&&resting(n)&&visible(n,true,d))offer({x:n.x,z:n.z,kind:'loot',n},-1.52)
    continue
   }
   const contact=n.contactId!=null
   const range=contact?3.04:shop.includes(n.job)||teller(n)?2.96:2.38
   if(d>range||n.down>0||g.ragdolls?.has(n)||n.team||n.role==='cop'&&g.stars||g.banks?.active&&(n.job==='guard'||teller(n))||!visible(n,false,d))continue
   recall(n)
   const point={x:n.x,z:n.z,kind:'talk',n}
   if(contact)offer({...point,kind:'contact'},-5.5)
   offer(point,contact?.18:g.reporting?.actor===n?-1.1:.21)
  }
 }
 function loot(n){
  if(g.loot||g.death||g.car||g.entry||g.menu||!resting(n)||dist(p,n)>1.62)return
  g.loot={n,time:0,duration:.93,inside:g.inside,start:g.t}
  g.subtitle=null;g.fire=g.tap=g.aim=g.crouch=g.cover=false
  p.vx=p.vz=p.speed=0;p.ducking=false
  g.reload=g.actionTime=0
 }
 function collect(dt){
  const a=g.loot,n=a.n,d=dist(p,n)
  if(!resting(n)||a.inside!==g.inside||d>1.76||g.injured>=a.start||g.death||!visible(n,true,d)){
   g.loot=null;return
  }
  a.time=min(a.time+dt,a.duration)
  if(d>.03)p.yaw=turn(p.yaw,atan2(p.x-n.x,p.z-n.z),dt*18)
  pose(p,'loot',dt,0,a.time/a.duration)
  if(a.time<a.duration)return
  g.loot=null;n.looted=true
  const cash=n.robbed?0:3+floor(Math.random()*20)
  const receipt=[]
  if(cash){g.money+=cash;receipt.push('+$'+cash)}
  // Every slot already exists in this game's wheel. Picking up a physical
  // weapon readies its matching slot and adds its rounds without refilling it.
  const drop=official(n)||Math.random()<.045
  if(drop||Math.random()<.28){
   const id=drop&&n.weapon>=2&&n.weapon<=5?n.weapon:drop?2:pick([2,2,3,4,5])
   const count=drop?caps[id]:max(2,floor(caps[id]*.38))
   const gain=min(count,max(0,1000-g.reserve[id]))
   g.reserve[id]+=gain
   if(drop){g.life?.replaceSlot?.(id);g.device=0;g.weapon=g.choice=id;receipt.push(arms[id])}
   if(gain)receipt.push('+'+gain+' '+(drop?'rounds':arms[id]+' ammo'))
  }
  g.crime(.65,{point:p,exclude:n})
  g.notify(receipt.length?'Picked up   '+receipt.join('   ·   '):'Pockets already empty',3)
  g.sound.fx('pickup');g.save()
 }
 return {open,nearby,loot,collect,cancel,name:n=>identity(g,n).name,key:input,draw:tools=>drawMenu(g,tools,choose,close),hud:tools=>drawSpeech(g,tools)}
}

function wave(c,x,y,col,t){
 c.save()
 c.lineCap='round';c.lineWidth=2.35;c.strokeStyle=col
 for(let i=0;i<7;i++){
  const h=2+Math.sin((i+.5)*Math.PI/7)*5*(.7+.3*Math.cos(t*14-i*1.32))
  c.beginPath();c.moveTo(x+i*4,y-h);c.lineTo(x+i*4,y+h);c.stroke()
 }
 c.restore()
}
function pin(g,n,{W,H,dot}){
 if(!g.project)return
 const q=g.project(n.x,(n.y||0)+(n.behavior==='sit'?1.62:2.07),n.z)
 if(q.z>1||q.z< -1||abs(q.x)>.96||abs(q.y)>.94)return
 const x=(q.x+1)*W*.5,y=(1-q.y)*H*.5
 dot(x,y,12,navy)
 for(const dx of [-5,0,5])dot(x+dx,y,1.67,aqua)
}
function drawMenu(g,tools,choose,close){
 const {W,H,box,c,caps,txt,zone,dot}=tools,d=g.dialogue
 if(!d)return
 const w=367,h=373,x=W-w-35,y=H-h-41
 const tone=colors[d.mood],blocked=condition(g,d.n)
 const veil=c.createLinearGradient(x-90,0,W,0)
 veil.addColorStop(0,'#03172100');veil.addColorStop(1,'#03172180')
 box(x-90,0,W-x+90,H,veil)
 pin(g,d.n,tools)
 c.save();c.shadowColor='#04151d6e';c.shadowBlur=22
 box(x,y,w,h,navy,20);c.restore()
 tools.portrait(d.name,x+44,y+43,25)
 caps(d.role,x+84,y+29,dim,10,'left',163)
 tools.fit(d.name,x+84,y+52,163,20,paper,740)
 const cx=x+w-69
 dot(cx-30,y+41,3.2,tone)
 caps(d.mood,cx-21,y+42,tone,9.5)
 for(let i=0;i<4;i++){
  const row=y+87+i*57,off=i===3&&!!blocked
  const over=zone(x+17,row,w-34,49,()=>choose(i),!off)
  if(over)d.index=i
  const active=!off&&d.index===i
  const bg=off?'#132934':over?aqua:active?paper:card
  const fg=off?dim:active?navy:paper
  box(x+17,row,w-34,49,bg,8)
  box(x+29,row+12,25,25,active?'#061c2924':'#102731',6)
  txt(''+(i+1),x+41.5,row+25,13,active||off?fg:aqua,800,'center')
  txt(options[i],x+68,row+25,16,fg,700)
  if(off)txt(blocked,x+w-31,row+25,13,dim,600,'right')
  else if(active)tools.icon('right',x+w-39,row+25,19,navy)
  else if(i===3)txt('!',x+w-39,row+25,17,orange,800,'right')
 }
 const leave=zone(x+w-128,y+320,110,38,close)
 txt('↑ ↓   Select       E   Choose',x+25,y+339,13,dim,600)
 txt('Esc   Leave',x+w-25,y+339,13,leave?aqua:paper,700,'right')
}
function drawSpeech(g,{W,H,box,c,caps,txt,hintHeight=0}){
 if(g.death||g.ride||g.wheel||g.arcade||g.lift||g.travel)return
 if(g.loot){
  const x=W/2-103,y=H-101
  box(x,y,206,54,'#071c29ed',10)
  caps('Searching',x+18,y+20,aqua,10)
  txt('Esc   Cancel',x+189,y+20,12,paper,600,'right')
  box(x+18,y+36,170,4,'#375664',2)
  box(x+18,y+36,170*g.loot.time/g.loot.duration,4,aqua,2)
  return
 }
 const s=g.subtitle
 if(!s||s.until<=g.t)return
 const w=min(W-538,545),x=(W-w)*.5,tone=colors[s.mood]
 const lines=[],size=17*(g.subtitleScale||1),step=size*1.32
 c.save();c.font='600 '+size+'px '+family
 for(const word of s.text.split(' ')){
  const i=lines.length-1
  if(i<0||c.measureText(lines[i]+' '+word).width>w-44)lines.push(word)
  else lines[i]+=' '+word
 }
 c.globalAlpha=min(1,(s.until-g.t)*3)
 const h=45+lines.length*step,y=H-h-hintHeight-52
 box(x,y,w,h,navy,12)
 wave(c,x+20,y+23,tone,g.t)
 caps(s.name,x+54,y+23,tone,11)
 for(const [i,line] of lines.entries())txt(line,x+20,y+37+(i+.5)*step,size,paper,600)
 c.restore()
}
