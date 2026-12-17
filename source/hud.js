import {area,jobs} from './jobs.js'
import {districtAt} from './atlas.js'
import {spec} from './motors.js'
import {arms} from './play.js'
import {stations} from './audio.js'
import {protagonists} from './afterlight.js'
import {ink,panel,card,edge,paper,mute,mint,gold,coral,cash,clock,ease} from './style.js'
const {round,min,max,ceil,floor,abs,sin,cos,PI,hypot}=Math
const names=[...arms,'Tide pulse','Aegis'],bg='#07131ff2'
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function instruments(g,t,chart,story){
 const {c,box,stroke,dot,icon,txt,fit,caps,path,portrait,btn}=t
 let current=g.money,changed=-5,lastAction=g.t||0,delta=0,radial='',opened=0
 function radar(W,H){
  const p=g.player,x=26,y=H-231
  const title=g.inside?(g.inside.roof?'Rooftop':'Floor '+(g.inside.f+1)):abs(p.x)<460&&abs(p.z)<450?area(p.x,p.z):districtAt(p.x,p.z).name
  box(x,y,216,205,bg,17);stroke(x,y,216,205,'#e1fcff45',17)
  c.save();c.beginPath();c.roundRect(x+7,y+7,202,132,11);c.clip();chart.draw(x+7,y+7,202,132);c.restore()
  if(g.t-g.lastKill<3.5){
   caps('Kills',x+14,y+157,mint,11)
   fit('Humans '+g.kills.humans+'   Animals '+g.kills.animals,x+201,y+157,143,13,paper,680,'right')
  }else{
   caps(title,x+14,y+157,paper,10.5,'left',141);txt(clock(g),x+201,y+157,13,mint,735,'right')
  }
  for(const [i,v] of [g.hp,g.armor].entries()){
   const tone=i?'#8cbcff':v<25?coral:mint,u=x+14+99*i
   icon(i?'shield':'heart',u+7,y+183,16,tone,2.1)
   box(u+22,y+180,68,6,edge,3);box(u+22,y+180,68*min(1,max(0,v/100)),6,tone,3)
  }
 }
 function state(W){
  const x=W-246,y=26
  if(current!==g.money){delta=g.money-current;current=g.money;changed=g.t}
  box(x,y,220,72,bg,15)
  icon('wallet',x+24,y+24,19,mint)
  fit(cash(g.money),x+202,y+23,162,23,paper,790,'right')
  const tone=g.search&&g.t%.72<.36?paper:gold
  for(let i=0;i<5;i++)icon('star',x+23+23*i,y+52,17,g.stars>i?tone:'#75889a',1.72,g.stars>i)
  if(g.t-changed<2.6){
   const f=g.t-changed
   c.save();c.globalAlpha*=Math.min(1,(2.6-f)*4)
   fit((delta>0?'+':'−')+cash(abs(delta)),x+202,y+52+5*(1-ease(f*4)),79,14,delta>0?mint:coral,730,'right');c.restore()
  }
  if(!g.stars)return
  const remaining=((g.searchLimit||5.5+g.stars*2.2)-g.search)/(g.last&&dist(g.last,g.player)>g.radius?1.5:1)
  box(x,105,220,33,ink,10)
  icon(g.search?'locate':'police',x+22,121,17,g.search?gold:coral)
  caps(g.bust?'Arrest   '+round(g.bust/2.6*100)+'%':g.search?'Search   '+max(0,ceil(remaining))+' s':g.inside?'Patrol outside':'In pursuit',x+42,121,g.search?gold:coral,11)
 }
 function waypoint(W,H){
  const p=g.player,goal=g.saga?.route()||g.crew?.route()||g.waypoint||g.job?.goal
  if(!goal||!g.project)return
  const v=g.project(goal.x,(p.y||0)+2.6,goal.z),d=round(dist(p,goal)),x=max(58,min(W*(v.x+1)/2,W-58)),y=max(225,min(H*(1-v.y)/2,H-165))
  if(v.z<1&&d>3&&!(goal.contact!=null&&d<27)){
   if((x<281||x>W-290)&&y>H-260)return
   if(story.titleActive&&y<245&&abs(x-W/2)<200)return
   if(!t.reserveTag(x-35,y-37,70,56))return
   icon('down',x,y,26,gold,3.6)
   box(x-35,y-37,70,25,ink,8);txt(d+' m',x,y-24,13,gold,775,'center')
  }else if(v.z>=1&&d>3){
   box(26,H-270,148,30,bg,9);icon('gps',47,H-255,15,gold);txt('GPS   '+d+' m',64,H-255,13,gold,710)
  }
 }
 function prompts(W,H){
  const a=[],n=g.near
  if(!(g.guide?.step<2)&&n&&!g.ride&&!g.rest&&!g.entry&&!g.loot)a.push('F   '+(n.driver||n.cop?'Carjack':n.locked?'Break into':'Enter')+' '+(n.id&&n.type!==n.id?spec(n.id).name:n.type==='sport'?'coupe':n.type))
  if(g.prompt&&!g.loot&&!g.entry){const q=g.prompt;a.push('E   '+q.name+(q.n>1?'     [ ]  Cycle   '+(q.index+1)+'/'+q.n:''))}
  if(g.entry)a.push(g.entry.mode==='exit'?'Exiting vehicle…':g.entry.mode==='pull'?'Taking vehicle…':g.entry.mode==='smash'?'Breaking glass…':'Boarding…')
  if(g.space?.windowPrompt&&!g.entry&&!g.travel&&!g.car&&!g.loot)a.push(g.space.windowPrompt)
  t.hintHeight=a.length*49
  for(const [i,s] of a.entries()){
   c.font='680 15px system-ui'
   const k=s.split('   ')[0],hot=k!==s,kw=c.measureText(k).width+14
   if(hot)c.wordSpacing='2px'
   const w=min(W-535,c.measureText(s).width+34),x=(W-w)/2,y=H-82-49*i
   box(x,y,w,42,bg,12);stroke(x,y,w,42,'#d2efff35',12)
   if(hot){box(x+10,y+8,kw,26,card,7);stroke(x+10,y+8,kw,26,mint,7,1.2)}
   fit(s,x+17,y+21,w-34,15,paper,680)
   if(hot)c.wordSpacing='0px'
  }
 }
 function instrument(W,H){
  const car=g.car,slot=g.device?g.device+5:g.weapon
  if(car){
   const x=W-255,y=H-143
   box(x,y,229,117,bg,16)
   const v=abs(car.speed||0)
   txt(('00'+round(v*3.6)).slice(-3),x+18,y+35,44,paper,800)
   caps('km/h',x+127,y+44,mint)
   icon(car.type==='plane'?'plane':car.type==='heli'?'heli':g.flight?'heli':g.swim?'boat':'car',x+197,y+31,26,paper)
   for(let i=0;i<26;i++)box(x+19+i*7.45,y+69,5.2,6,i<min(26,v*.46)?i>21?gold:mint:edge,1)
   fit('T   '+stations[g.station],x+19,y+95,131,13,gold,710)
   box(x+154,y+91,55,6,edge,3);box(x+154,y+91,55*(1-car.damage),6,mint,3)
  }
  if(g.ride||g.rest||car&&(!car.model?.userData.parts?.interior||!(g.aim||g.actionTime>0||g.reload)))return
  const x=W-241,y=H-(car?211:84),active=g.reload&&slot>=2
  box(x,y,215,58,bg,15);icon('w'+slot,x+30,y+28,31,active?gold:mint)
  caps(active?'Reloading':names[slot],x+57,y+29,paper,11,'left',83)
  fit(g.device?g.exp.tools[g.device-1]+'':slot<2?'TAB':g.clips[slot]+' / '+g.reserve[slot],x+200,y+29,61,slot<2?12:15,mint,740,'right')
  if(g.aim||g.weapon>=2||g.fire){
   const x=W/2,y=H/2
   dot(x,y,3.3,ink);dot(x,y,2.2,g.confirm?coral:paper)
   for(const i of [-1,1])for(const j of [-1,1])if(g.confirm)path([[x+i*5,y+j*5],[x+i*10,y+j*10]],coral,2)
  }
 }
 function wheel(W,H,mode){
  const x=W/2,y=H/2,hero=mode==='courier',pick=hero?g.pickHero??1-g.hero:g.choice
  const fade=g.reduceMotion?1:ease((performance.now()-opened)/150)
  box(0,0,W,H,'#04101d87')
  c.save();c.translate(x,y);c.scale(.93+.07*fade,.93+.07*fade)
  const n=hero?2:8
  for(let i=0;i<n;i++){
   const a=hero?PI*(1-i):i*PI/4-PI/2,active=pick===i,arc=PI/n-.019
   c.beginPath();c.arc(0,0,active?232:221,a-arc,a+arc);c.arc(0,0,100,a+arc,a-arc,true);c.closePath()
   c.fillStyle=active?mint:bg;c.fill();c.strokeStyle=active?paper:edge;c.lineWidth=1;c.stroke()
   const u=(hero?160:158)*cos(a),v=158*sin(a),fg=active?ink:paper
   if(hero){
    portrait(protagonists[i],u,-24,40);txt(protagonists[i],u,39,17,fg,750,'center')
    caps(g.hero===i?'Current':'Switch',u,65,active?ink:mute,10,'center')
   }else{
    icon('w'+i,u,v-14,33,fg)
    fit(g.life?.locker(i)?'Stored':i>=6?g.exp.tools[i-6]+' left':i<2?'Melee':g.clips[i]+' / '+g.reserve[i],u,v+19,85,14,active?ink:mute,660,'center')
    if(!active)txt(i+1,203*cos(a),203*sin(a),12,mute,720,'center')
   }
  }
  dot(0,0,94,ink);icon(hero?'swap':'w'+pick,0,-32,37,mint)
  caps(hero?'Courier':g.life?.locker(pick)?'Stored':'Equip',0,7,gold,11,'center')
  fit(hero?protagonists[pick]:names[pick],0,36,159,22,paper,760,'center')
  box(-189,248,378,33,ink,10);txt((hero?'Release V to switch':'Release Tab to equip')+'     /     Esc to cancel',0,264,14,paper,660,'center')
  c.restore()
 }
 function modal(W,H){
  const x=W/2,y=H/2
  if(g.death){
   const busted=g.death.label==='Busted'
   box(0,0,W,H,'#04101bb0')
   box(x-264,y-138,528,276,bg,20)
   const tone=busted?'#93bfff':coral
   icon(busted?'police':'cross',x,y-92,34,tone)
   txt(busted?'Taken in':'Lights out',x,y-34,47,paper,820,'center')
   caps(busted?'Eciv precinct':'South Clinic',x,y+15,tone,13,'center')
   txt('Recovery fee   −'+cash(g.death.fee),x,y+52,16,mute,650,'center')
   txt('Enter   /   Skip',x,y+98,14,paper,700,'center')
   box(x-222,y+126,444*max(0,min(1,g.death.left/3.5)),3,tone,2);return
  }
  if(g.lift){
   const n=g.inside.b.levels
   box(x-224,y-139,448,278,ink,20);caps('Select a floor',x,y-103,mint,12,'center')
   const act=k=>()=>g.actions.handle(k)
   btn(x-191,y-59,58,56,'−',act('ArrowLeft'))
   fit(g.lift.to===n?'Roof':g.lift.to?'Floor '+(g.lift.to+1):'Ground',x,y-31,245,30,paper,785,'center')
   btn(x+133,y-59,58,56,'+',act('ArrowRight'))
   btn(x-191,y+26,185,47,'Go',act('KeyE'),'E',true)
   btn(x+6,y+26,185,47,'Cancel',act('Escape'),'Esc')
   txt('Use the arrow keys to select',x,y+104,14,mute,620,'center');return
  }
  if(g.arcade){
   c.save();c.translate(x,y);const f=min(1,(H-30)/644);c.scale(f,f)
   const a=g.arcade
   box(-196,-319,392,638,ink,22);box(-158,-234,316,448,card,12)
   caps('Rift Taxi',-156,-276,mint,19);txt(String(a.score),154,-276,25,gold,850,'right')
   c.save();c.beginPath();c.rect(-158,-234,316,448);c.clip()
   for(const s of [-51,51])for(let j=-1;j<8;j++)box(s-2,-235+j*58+a.time*222%58,4,18,'#506272',2)
   const car=(l,z,col)=>{const u=-25+(l-1)*102;box(u,z,50,68,col,11);box(u+6,z+15,38,14,ink,5);box(u+6,z+47,38,8,ink,4);for(let b of [5,33])box(u+b,z+3,12,4,paper,2)}
   for(const q of a.rows)car(q.lane,-234+q.y*390,coral)
   car(a.lane,112,gold)
   if(a.over){box(-158,-52,316,88,ink);caps('Fare ended   ·   '+a.score,0,-10,gold,19,'center')}
   c.restore();txt('Left / Right   Steer       E   Return',0,251,15,paper,690,'center')
   c.restore()
   for(const [i,k] of ['ArrowLeft','KeyE','ArrowRight'].entries()){
    const u=x+(i-1)*115*f
    t.zone(u-53*f,y+268*f,106*f,39*f,()=>g.actions.handle(k));box(u-53*f,y+268*f,106*f,39*f,card,8)
    if(i===1)txt('Return',u,y+287*f,15,mint,650,'center')
    else icon(i?'right':'left',u,y+287*f,20,mint)
   }
  }
 }
 function draw(){
  const {W,H}=t,p=g.player
  if(g.lift||g.arcade||g.death){modal(W,H);return}
  const mode=g.switchWheel?'courier':g.wheel?'gear':''
  if(radial!==mode){radial=mode;opened=performance.now()}
  if(mode){wheel(W,H,mode);return}
  if(g.cut>0){
   box(0,0,W,H,'#04101955');box(0,0,W,65,ink);box(0,H-65,W,65,ink)
   const m=g.job?jobs[g.job.id]:['Harbor secured','The Coil crew is gone. Eciv City’s docks are yours.']
   box(W/2-387,H*.58-37,774,157,bg,18)
   caps(g.job?'Crew dispatch':'Story complete',W/2,H*.58,mint,13,'center')
   txt(m[0],W/2,H*.58+41,33,paper,800,'center')
   fit(m[1],W/2,H*.58+85,728,16*(g.subtitleScale||1),mute,600,'center');return
  }
  const tracked=story.tracker()
  if(!tracked&&(g.inside||g.ride||g.t-g.startedAt<17)){
   box(26,26,354,73,bg,14);caps(g.inside?'Inside':g.ride?'Sunwash wheel':'Free roam',45,49,mint)
   const r=g.ride
   fit(g.inside?.title||(r?(g.t<r.start?'Boarding':g.t>=r.end?'Disembarking':'Free look   ·   '+ceil(r.end-g.t)+' seconds'):'M   Phone     J   Jobs     L   Afterlight'),45,76,315,15,paper,650)
  }
  if(tracked||g.stars||g.fire||g.car||g.hitTime>0||g.aim||p.speed>.1||g.entry||g.weapon||g.reload||g.t<g.msgUntil||g.reporting||g.ticket||g.money!==current)lastAction=g.t
  c.save()
  if(g.idleFade&&!g.reduceMotion)c.globalAlpha*=1-.21*ease((g.t-lastAction-6)/1.1)
  radar(W,H);state(W);instrument(W,H);c.restore()
  waypoint(W,H)
  if(g.message&&g.msgUntil>g.t&&!story.titleActive&&g.message!==g.inside?.title){
   const s=g.message,v=g.msgUntil-g.t,w=min(472,W-(g.inbox?.until>g.t?665:535),max(204,s.length*8.5+64))
   const lower=tracked||g.inside||g.ride||g.t-g.startedAt<17
   const lo=lower&&g.inbox?.until>g.t?390:25,hi=W-((g.reporting||g.ticket||g.stars||g.cyclone)?255:25)
   const x=max(lo,min((W-w)/2,hi-w)),y=lower?124:38
   c.save();c.globalAlpha*=g.reduceMotion?1:min(1,v*5)
   box(x,y,w,46,bg,13);icon('info',x+24,y+23,20,mint);fit(s,x+44,y+23,w-59,15,paper,670);c.restore()
  }
  prompts(W,H)
  g.life?.overlay(t);g.social?.hud(t)
  if(g.hitTime>0){
   const v=c.createRadialGradient(W/2,H/2,H*.36,W/2,H/2,W*.57)
   v.addColorStop(0,'#ff000000');v.addColorStop(1,'#e2282685');box(0,0,W,H,v)
  }
  if(g.fade)box(0,0,W,H,'rgba(5,13,24,'+g.fade+')')
 }
 return {draw}
}
