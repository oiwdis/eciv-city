import {protagonists,factions} from './afterlight.js'
import {districts} from './atlas.js'
import {postcard} from './postcards.js'
import {dist,clamp} from './world.js'
const {min,max,ceil,floor,round,cos,sin,PI}=Math
import {paper,gold as amber,mint,coral as rust,mute as muted,ink as navy,panel as panelInk,card,cash as dollars} from './style.js'
const number=x=>String(x).padStart(2,'0')
const hero=o=>o.hero<0?'Parcel service':protagonists[o.hero]
export function sagaView(g,a){
 let act=-1,region=0,sponsor=0,page=-1
 const home=()=>{act=-1;a.show('home')}
 const nav=name=>()=>a.show(name)
 function camera(camera){
  const u=a.cinematic
  if(!u)return false
  const p=g.player,k=(g.t-u.start)/u.duration,line=k>.56
  const from=line?p:u.n,to=line?u.n:p
  const yaw=Math.atan2(to.x-from.x,to.z-from.z)
  const sway=(line?-.88:.87)+sin(k*PI)*.16
  const width=clamp(dist(p,u.n),1.4,3.1)
  const r=max(1.8,width+.58-.4*k),angle=yaw+sway
  let x=from.x+sin(angle)*r,z=from.z+cos(angle)*r
  if(g.solid(x,z,.26,1.5)){x=from.x+sin(yaw-sway)*r;z=from.z+cos(yaw-sway)*r}
  camera.position.set(x,1.57+.12*cos(k*PI),z)
  const w=clamp(.72/width,.18,.42)
  camera.lookAt(from.x+(to.x-from.x)*w,1.32,from.z+(to.z-from.z)*w)
  camera.fov=43+1.8*k;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  return true
 }
 const stamp=n=>floor(max(0,n)/60)+':'+number(floor(max(0,n)%60))
 const destination=name=>districts.find(q=>q.name===name)?.id||'beach'
 function scene({W,H,box,caps,txt,icon,fit,c}){
  const u=a.cinematic,o=u.story,t=clamp((g.t-u.start)/u.duration),reply=t>.56
  const line=reply?o.reply:o.brief,name=reply?protagonists[g.hero]:o.contact
  const scale=clamp(g.subtitleScale||1,.8,1.6)
  const w=min(W*.89,1050),h=max(113,107*scale),x=W/2
  box(0,0,W,84,navy);box(0,H-h,W,h,navy)
  icon('afterlight',48,42,34,amber)
  caps(o.hero<0?'Street work':'Afterlight   /   Chapter '+number(o.id+1),81,27,amber,11)
  fit(o.title,81,54,W-420,22,paper,780)
  caps(o.place,W-180,42,muted,11,'right')
  box(W-146,24,71,36,card,9)
  txt('Space',W-110,42,14,paper,700,'center')
  txt('Skip',W-63,42,14,muted,700)
  caps(name,x,H-h+24*scale,reply?mint:amber,12*scale,'center')
  // Balance the two lines instead of shrinking the selected subtitle size.
  const words=line.split(' '),sz=19*scale
  c.font='600 '+sz+'px system-ui'
  const two=c.measureText(line).width>w*.92
  if(two){
   let i=1
   while(i<words.length-1&&words.slice(0,i).join(' ').length<line.length*.48)i++
   fit(words.slice(0,i).join(' '),x,H-h+53*scale,w,sz,paper,600,'center')
   fit(words.slice(i).join(' '),x,H-h+79*scale,w,sz,paper,600,'center')
  }else fit(line,x,H-h+62*scale,w,sz,paper,600,'center')
  box(0,H-h,W*t,3,reply?mint:amber)
 }
 function tracker({box,fit,icon}){
  const s=a.sceneState
  if(!s||g.death)return false
  const d=s.q?round(dist(g.player,s.q)):0,limit=s.limit?ceil(s.limit-g.t+s.started):null
  const side=s.kind==='raid'?'Hideout':s.kind==='war'?'Territory':null
  const extra=limit!==null?stamp(limit):s.story?number(s.step+1)+' / '+number(s.story.steps.length):d+' m'
  const color=s.kind==='raid'?rust:s.kind==='war'?factions[s.ally].color:s.kind==='delivery'?mint:amber
  const marker=s.kind==='raid'?'hideout':s.kind==='war'?'gang':s.kind==='delivery'?'delivery':'afterlight'
  const checkpoint=s.story&&s.step>0&&g.t-s.startedStep<1.2
  box(26,26,354,84,'#07131ff2',14)
  icon(checkpoint?'check':marker,54,50,21,checkpoint?mint:color)
  fit(checkpoint?'Checkpoint reached':(side?side+'   /   ':'')+s.title,74,51,212,14,checkpoint?mint:color,780)
  fit(extra,362,51,66,14,limit!==null&&limit<15?rust:muted,700,'right')
  fit(s.label||'Follow the marker',44,79,318,17,paper,660)
  const fraction=s.progress??(s.story?s.step/s.story.steps.length:null)
  if(fraction!=null){
   box(44,97,318,3,'#324657',2)
   if(fraction>0)box(44,97,318*clamp(fraction),3,color,2)
  }
  return true
 }
 function marks({W,H,box,fit,dot,path,icon,reserveTag}){
  if(g.death||g.ride||g.job||g.guide)return
  const used=[]
  function mark(p,name,symbol,col,r=40,yaw=2.22){
   if(!p||p.hp<=0||p.active===false||dist(g.player,p)>r)return
   const v=g.project(p.x,(p.y||0)+yaw,p.z)
   if(v.z>=1||Math.abs(v.x)>1||Math.abs(v.y)>1)return
   const x=(v.x+1)*W*.5,y=(1-v.y)*H*.5
   if(y<164||y>H-157||x<26||x>W-26||x>W-318&&y<293||y>H-276&&(x<320||x>W-331))return
   const w=name&&dist(g.player,p)<23?min(206,max(96,name.length*8+28)):0
   if(used.some(q=>Math.abs(x-q.x)<(w+q.w)/2+32&&Math.abs(y-q.y)<74))return
   if(reserveTag&&!reserveTag(x-max(20,w/2),y-48,max(40,w),70))return
   used.push({x,y,w})
   if(w){
    const side=clamp(x,18+w/2,W-w/2-18)
    box(side-w/2,y-48,w,25,navy,8)
    fit(name,side,y-35,w-16,13,paper,720,'center')
   }
   dot(x,y,17,navy);dot(x,y,14,col)
   icon(symbol,x,y,17,navy,2.2)
   path([[x-6,y+11],[x,y+20],[x+6,y+11]],col)
  }
  const s=a.sceneState
  if(s){
   if(s.pickup)mark(s.q,null,'delivery',amber,3,.91)
   if(s.kind==='war')for(const n of s.backup||[])mark(n,null,'plus',mint,27)
   if(s.kind==='raid')for(const n of s.guard)if(n.boss)mark(n,n.name,'gang',rust,25)
   return
  }
  if(!g.inside){
   for(const [id,n] of a.cast)mark(n,n.name,id===15?'delivery':'afterlight',id===15?mint:amber)
   const e=a.eventState
   if(e&&!e.done)mark(e.n,e.title,'info',mint,57)
   if(a.note)mark(a.note,'Postcard','mail',mint,9,.82)
  }
 }
 function key(code){
  if(code!=='Escape')return false
  if(a.panelName==='crew'){a.show('turf');return true}
  if(['chapters','cards','side','turf'].includes(a.panelName)){home();return true}
  return false
 }
 function result(t,mode){
  const {W,H,box,btn,txt,caps,fit,lineText,stroke,portrait,icon}=t
  const w=854,h=441,x=(W-w)/2,y=(H-h)/2,z=x+365,width=w-395
  const done=mode==='complete',o=mode==='offer'?a.crewOffer:null,r=a.report
  const color=done?mint:o?amber:rust
  const title=o?o.title:r.title,place=o?o.place:r.place
  const tag=o?o.hero<0?'Delivery request':'Chapter '+number(o.id+1):done?r.kind==='war'?'Territory changed':r.kind==='raid'?'Hideout cleared':'Assignment complete':'Assignment interrupted'
  const sky=destination(place)
  box(x,y,w,h,panelInk,20);stroke(x,y,w,h,'#374f63',20)
  box(x+14,y+14,322,h-28,navy,14)
  postcard(t,x+14,y+14,322,197,{sky},14)
  icon(o?'afterlight':done?'check':'warn',z+11,y+43,21,color)
  caps(tag,z+35,y+44,color,11)
  fit(title,z,y+87,width,32,paper,830)
  box(z,y+122,width,1,'#35495c')
  if(o){
   portrait(o.contact,x+65,y+253,24)
   fit(o.contact,x+102,y+244,204,18,paper,760)
   txt(o.place,x+102,y+266,14,muted)
   box(x+37,y+296,276,1,'#33495b')
   for(const [i,[k,v]] of [['Lead',hero(o)],['Objectives',number(o.steps.length)],['Time limit',o.limit?stamp(o.limit):'Open']].entries()){
    txt(k,x+38,y+323+i*36,14,muted)
    fit(v,x+310,y+323+i*36,162,15,paper,720,'right')
   }
   lineText(o.brief,z,y+161,width-8,17,paper)
   if(o.id===8){
    btn(z,y+238,width,51,'Stealth  ·  Claim the envelope',()=>a.accept(false),dollars(o.reward),true)
    btn(z,y+298,width,51,'Loud  ·  Take the bag',()=>a.accept(true),dollars(o.reward+660))
   }else{
    caps('Payment on completion',z,y+266,muted,11)
    btn(z,y+296,width,54,'Start with '+protagonists[o.hero<0?g.hero:o.hero],()=>a.accept(false),dollars(o.reward),true,false,'play')
   }
   btn(z,y+362,width,46,'Come back later',a.resume,'Esc',false,false,'left')
  }else{
   caps(done?r.grade:'Last checkpoint',x+38,y+245,color,11)
   fit(done?'+'+dollars(r.reward):r.objectives?'Stage '+number(r.step+1):'On hold',x+38,y+285,274,35,paper,850)
   box(x+37,y+321,276,1,'#33495b')
   for(const [i,[k,v]] of [['Time',stamp(r.seconds??r.elapsed??0)],['Retries',number(r.retries||0)]].entries()){
    txt(k,x+38,y+349+i*38,15,muted)
    fit(v,x+310,y+349+i*38,160,17,paper,740,'right')
   }
   if(done){
    lineText(r.closing,z,y+166,width-4,18,paper)
    box(z,y+243,width,76,navy,13)
    icon(r.kind==='war'?'gang':r.kind==='raid'?'hideout':'mail',z+28,y+281,24,mint)
    lineText(r.extra,z+55,y+272,width-75,15,muted)
    btn(z,y+353,width,54,'Continue',a.resume,'Enter',true,false,'arrow')
   }else{
    fit(r.reason,z,y+163,width,20,paper,720)
    lineText('Retry now or return from Afterlight. Starting another job or reloading clears this checkpoint.',z,y+209,width-12,16,muted)
    btn(z,y+295,width,54,'Retry checkpoint',a.retry,'Enter',true,false,'play')
    btn(z,y+360,width,47,'Return to the city',a.resume,'Esc',false,false,'left')
   }
  }
 }
 function panel(t){
  const {W,H,box,btn,txt,caps,fit,lineText,stroke,portrait,icon,dot}=t
  const mode=a.panelName,s=a.sceneState,old=a.data,now=min(a.done,14)
  if(page!==mode){if(mode==='home')act=floor(now/5);page=mode}
  if(act<0)act=floor(now/5)
  box(0,0,W,H,'#0309158c')
  if(['offer','complete','fail'].includes(mode))return result(t,mode)
  const w=924,h=558,x=(W-w)/2,y=(H-h)/2,u=x+26,z=x+398,width=w-428
  const busy=a.blocked||a.active
  const territory=mode==='turf'||mode==='crew'
  const next=a.stories[now]
  const location=mode==='crew'?a.warPoints[region].name:mode==='side'?'Coral Acres':s?.story?.place||next.place
  const color=mode==='crew'?factions[old.owners[region]].color:territory?mint:amber
  const numbers=[['Chapters',number(a.done)+' / 15','story'],['Hideouts cleared',old.raided.length+' / 10','hideout'],['Postcards found',old.notes.length+' / 9','mail'],['People helped',old.events,'contact'],['Deliveries',old.deliveries,'delivery']]
  box(x,y,w,h,panelInk,20);stroke(x,y,w,h,'#3a5367',20)
  box(x+12,y+12,350,h-24,navy,15)
  icon('afterlight',u+17,y+57,33,amber)
  txt('Afterlight',u+50,y+58,34,paper,850)
  postcard(t,u,y+93,322,173,{sky:destination(location)})
  icon('pin',u+16,y+290,18,muted)
  caps(location,u+35,y+291,muted,11)
  for(let i=0;i<15;i++)box(u+9+i*20.4,y+316,17,5,i<a.done?amber:'#334656',2.5)
  for(const [i,[title,value,symbol]] of numbers.entries()){
   const v=y+353+i*39
   icon(symbol,u+18,v,17,muted)
   txt(title,u+40,v,15,muted,610)
   txt(String(value),u+309,v,16,paper,730,'right')
  }
  const heading=(top,label)=>{
   caps(top,z,y+43,color,11)
   fit(label,z,y+80,width,31,paper,830)
   box(z,y+113,width,1,'#36495a')
  }
  const back=(name,fn=home)=>btn(z,y+482,width,46,name,fn,'Esc',false,false,'left')
  if(mode==='home'){
   if(s){
    heading('In progress',s.title)
    lineText(s.label,z,y+156,width-15,19,paper)
    lineText(s.story?.brief||'Finish the current objective to secure the reward.',z,y+219,width-15,16,muted)
    btn(z,y+307,width,49,'Resume',a.resume,dollars(s.reward),true,false,'play')
    if(s.checkpoint)btn(z,y+366,width,48,'Restart checkpoint',a.restart,'',false,false,'pin')
    btn(z,y+425,width,48,'Abandon assignment',a.cancel,'',false,false,'close')
    return
   }
   heading('Story & activities','The night shift')
   if(a.pending)btn(z,y+136,width,53,'Retry checkpoint',a.retry,'',true,a.blocked,'play')
   else btn(z,y+136,width,53,(a.done===15?'Replay  ·  ':'Next  ·  ')+next.title,()=>a.track(now),dollars(next.reward),true,a.blocked,'pin')
   const clue=g.guide?'Finish First Steps or press K in the street to skip it.':a.blocked?'Finish your current job first.':a.pending?a.pending.reason:next.contact+'   ·   '+next.place+'   ·   Set waypoint'
   fit(clue,z+3,y+212,width-6,15,muted,600)
   const items=[['Chapters','chapters',a.done+' / 15','story'],['Crews & territory','turf','5 crews','gang'],['Street work','side','Events & parcels','delivery'],['Postcards','cards',old.notes.length+' / 9','mail']]
   for(const [j,[title,dest,info,symbol]] of items.entries())btn(z,y+244+j*56,width,48,title,nav(dest),info,false,false,symbol)
   back('Close',a.resume)
  }
  if(mode==='chapters'){
   heading('Act '+(act+1)+'   /   Set waypoint',['Waterline','Proof of title','The auction'][act])
   for(let i=0;i<5;i++){
    const j=act*5+i,o=a.stories[j]
    btn(z,y+133+i*53,width,46,number(j+1)+'    '+o.title,()=>a.track(j),j<old.chapter?'Replay':j===old.chapter?'Available':'Locked',j===old.chapter,j>old.chapter||busy,j<old.chapter?'check':j===old.chapter?'play':'lock')
   }
   btn(z,y+412,width,48,'Change act',()=>{act=(act+1)%3;t.resetFocus?.()},(act+1)+' / 3',false,false,'swap')
   back('Afterlight')
  }
  if(mode==='turf'){
   heading('Choose a district','Crews & territory')
   for(let i=0;i<5;i++){
    const f=factions[old.owners[i]],v=y+133+i*57
    btn(z,v,width,50,a.warPoints[i].name,()=>{region=i;sponsor=(old.owners[i]+1)%5;a.show('crew')},f.name,false,false,'gang')
    box(z+2,v+10,4,30,f.color,2)
   }
   txt('Choose a district for local rumors, rivals and reputation.',z,y+447,15,muted)
   back('Afterlight')
  }
  if(mode==='crew'){
   const owner=old.owners[region],f=factions[owner],birth=factions[region]
   if(sponsor===owner)sponsor=(owner+1)%factions.length
   heading('Territory   /   '+a.warPoints[region].name,f.name)
   portrait(f.boss,z+23,y+157,22)
   txt(f.boss,z+58,y+148,17,paper,750)
   fit(a.turf.mood(owner)+'   ·   '+old.rep[owner]+' rep',z+58,y+170,270,14,color,680)
   lineText(f.style,z,y+203,width,15,muted)
   box(z,y+224,width,78,navy,13)
   icon('hideout',z+28,y+251,22,amber)
   caps('Local rumor   /   '+birth.name,z+50,y+245,amber,10)
   lineText(birth.hint,z+50,y+268,width-65,14,paper)
   const found=a.dens.filter(o=>o.faction===region&&old.discovered.includes(o.id)&&!old.raided.includes(o.id))
   if(found.length)btn(z,y+310,width,40,'Locate  ·  '+found[0].name,()=>a.waypoint(found[0].door,found[0].name),'Route',false,busy,'pin')
   else txt('Discover hideouts on foot to reveal them on your map.',z,y+330,14,muted,600)
   btn(z,y+363,width,45,'Back '+factions[sponsor].name,()=>{do{sponsor=(sponsor+1)%5}while(sponsor===owner)},'Change ally',false,false,'swap')
   btn(z,y+416,width,48,'Start territory war',()=>a.startWar(region,sponsor),'$1,640',true,busy,'gang')
   back('Crews & territory',nav('turf'))
  }
  if(mode==='side'){
   const e=a.eventState
   heading('Side trips','Street work')
   btn(z,y+132,width,52,'Parcel run  ·  Una Briar',()=>a.track(15),'$440',true,busy,'delivery')
   txt('Coral Acres    /    Set waypoint',z,y+207,15,muted)
   btn(z,y+243,width,50,e&&!e.done?e.title:'Street request',()=>{
    if(!e||e.done)a.event()
    const q=a.eventState
    if(q)a.waypoint(q.q,q.title)
    else{a.resume();g.notify('Try again near a street')}
   },'Local',false,busy||!!g.inside,'pin')
   lineText('Watch for people in the street who need help after a crash, a theft or a wrong turn.',z,y+322,width-10,16,muted)
   box(z,y+387,width,68,navy,12)
   icon('shop',z+28,y+421,24,amber)
   lineText('Some shop counters also have a till interaction. Watch for the E prompt when you visit.',z+55,y+410,width-76,15,paper)
   back('Afterlight')
  }
  if(mode==='cards'){
   heading('Nine voices','Postcards')
   for(const q of a.cards){
    const done=old.notes.includes(q.id)
    const v=y+144+q.id*38
    if(q.id%2===0)box(z,v-16,width,32,navy,9)
    icon(done?'mail':'lock',z+18,v,16,done?mint:muted)
    fit(q.place,z+38,v,204,15,done?mint:muted,650)
    fit(done?q.title:'Undiscovered',z+width-13,v,209,15,done?paper:muted,640,'right')
   }
   back('Afterlight')
  }
 }
 return {camera,scene,tracker,marks,panel,key}
}
