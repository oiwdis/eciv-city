// Tide OS. All app controls use the same virtual coordinates, keyboard
// focus order and game actions as the rest of the HUD.
import {jobs,cancel,sites} from './jobs.js'
import {order,unlocked} from './crew.js'
import {protagonists,episodes,factions} from './afterlight.js'
import {spec,validModel} from './motors.js'
import {districtAt} from './atlas.js'
import {postcard} from './postcards.js'
import {coast,waves} from './handset-art.js'

import {ink,panel as base,card,paper,mute as muted,mint,gold as mango,coral,clock,cash as money} from './style.js'
const hover='#1d394f',rule='#33495d',blue='#99ceff'
const {min,max,round,floor,hypot,ceil}=Math
const dist=(a,b)=>round(hypot(a.x-b.x,a.z-b.z))
const district=q=>districtAt(q.x,q.z).name
const away=(p,q)=>{const d=dist(p,q);return d>=1000?(d/1000).toFixed(1)+' km':d+' m'}
const tabs=['All','Story','Side','Gang','Races']
const ranks=['Easy','Moderate','Hard']
const accent=[mint,mango,coral]
const difficulty=[0,1,2,1,1,2,0,1,0,2]
const captions={phone:'Phone',jobs:'Jobs',contacts:'Contacts',mail:'Messages',feed:'Sandwire',money:'Bank',properties:'Properties',delivery:'Delivery'}
const appList=[
 ['Map','map','#60e6ce'],['Jobs','jobs','#ffb665'],['Contacts','contacts','#a9c4ff'],['Messages','mail','#80e2ff'],
 ['Sandwire','feed','#ff937c'],['Bank','bank','#86edc1'],['Properties','home','#e3adff'],['Delivery','car','#fbd68c'],
 ['Afterlight','afterlight','#ffbb87'],['Shops','shop','#f59fbe'],['Camera','camera','#c6dbea'],['Switch','swap','#9fc2ff'],
 ['Controls','controls',paper],['Settings','settings',paper],['Save at home','save',paper],['Resume','right',mint]
]
const apps=['map','jobs','contacts','mail','feed','money','properties','delivery','saga','directory','camera','switch','controls','settings','save','resume']
const calendar=(q,now)=>q.stamp||now
const gradient=(c,x,y,u,v,stops)=>{
 const p=c.createLinearGradient(x,y,u,v)
 if(!p?.addColorStop)return stops[0]
 stops.forEach((col,i)=>p.addColorStop(i/(stops.length-1),col))
 return p
}
const rotate=(i,d,n)=>((i+d)%n+n)%n
const medal=a=>a.active?'Active':a.locked?'Locked':a.cool?'Cooldown':a.done?'Completed':'Available'
const tone=a=>a.active?mango:a.locked?muted:a.cool?coral:a.done?blue:mint
const section=a=>a.group==='Gang'?a.sponsor.name:a.arc&&a.group==='Story'?'Afterlight':a.group==='Story'?'Harbor':'Street work'

// Unified, read-only projection of mission data. The authoritative lock,
// cooldown, ownership and progress checks stay with crew and saga.
export function phoneJobs(g,ally=0){
 const c=g.crew,s=g.saga,live=s?.sceneState
 const roster=order.map(id=>{
  const [title,brief,reward]=jobs[id],who=c.people[id],active=g.job?.id===id
  const q=active&&g.job.goal?g.job.goal:who.n
  return {key:'j'+id,id,group:id===8?'Side':id===6||id===7?'Races':'Story',title,brief:active?g.job.goal?.label||brief:brief,
   contact:who.name,reward,q,active,level:difficulty[id],locked:!unlocked(g,id),done:g.completed.includes(id),
   cool:id===9&&g.banks.remaining(c.branch)}
 })
 for(const o of s?.stories||[]){
  const active=live?.story?.id===o.id,delivery=o.hero<0
  roster.push({key:'a'+o.id,id:o.id,arc:true,group:delivery?'Side':'Story',title:o.title,brief:active?live.label:o.brief,
   contact:o.contact,reward:active?live.reward:o.reward,q:active&&live.q?live.q:o,active,level:delivery?0:min(2,floor(o.id/5)),
   locked:!delivery&&o.id>s.done,done:delivery?s.data.deliveries>0:o.id<s.done})
 }
 for(const [id,q] of (s?.warPoints||[]).entries()){
  const owner=s.data.owners[id],active=live?.kind==='war'&&live.region===id
  const allyId=active?live.ally:rotate(owner,1+ally,factions.length),sponsor=factions[allyId]
  roster.push({key:'g'+id,id,group:'Gang',title:q.name+' takeover',q,active,sponsor,allyId,
   brief:active?live.label:'Join '+sponsor.name+' against '+factions[owner].name+' for control of '+q.name+'.',
   contact:sponsor.boss,reward:1640,level:2})
 }
 return roster
}

export function handset(g,t){
 const {c,box,dot,txt,fit,stroke,hit,icon,portrait}=t
 let app='',filter=0,selected='',ally=0,sheet=0,pageCount=0
 let current=null,call=null,confirm=null,notice='',until=0,read=null
 let L,R,T,B,X,Y,S,D,M,w,H,compact
 let cache=[],clockIn=''
 const likes=new WeakSet()
 const photos=new WeakMap()
 function snapshot(item){
  if(!item.photo||typeof item.photo!=='string'||item.photo.length>160000)return
  if(!photos.has(item)){
   photos.set(item,null)
   // Decode the local save directly. No external image URLs or requests.
   try{
    const bytes=Uint8Array.from(atob(item.photo),s=>s.charCodeAt(0))
    createImageBitmap(new Blob([bytes],{type:'image/jpeg'})).then(img=>photos.set(item,img)).catch(()=>{})
   }catch{}
  }
  return photos.get(item)
 }
 const first=()=>t.focus(0)
 const reset=(name)=>{
  app=name;sheet=filter=ally=0;current=call=confirm=null;notice='';pageCount=0
  if(name==='jobs'){
   selected='j'+g.crew.selected
   cache=phoneJobs(g)
   const active=cache.find(a=>a.active)
   if(active)selected=active.key
   else if(g.guide?.step>=5)selected='j0'
  }
  if(g.inbox&&g.inbox.from&&g.inbox.text&&!g.inbox.stamp)g.inbox.stamp=clock(g)
  if(name==='mail')read=g.exp.mail[0]
 }
 function tell(text){
  notice=text;until=performance.now()+3100
 }
 function close(){
  g.menu='';g.keys.clear();g.request()
 }
 function up(){
  if(call){call=null;first();return true}
  if(confirm){confirm=null;first();return true}
  if(current){current=null;first();return true}
  return false
 }
 function key(code){
  if(code==='Escape')return up()
  if(call||current||confirm)return false
  const dir=code==='ArrowLeft'||code==='KeyA'?-1:code==='ArrowRight'||code==='KeyD'?1:0
  const next=code==='PageDown'||code==='BracketRight'?1:code==='PageUp'||code==='BracketLeft'?-1:0
  if(app==='phone'){
   const vertical=code==='ArrowUp'||code==='KeyW'?-1:code==='ArrowDown'||code==='KeyS'?1:0
   if(vertical||dir){
    const extra=!!g.inbox,n=extra?17:16,pos=t.focus()
    if(!vertical)t.focus(rotate(pos,dir,n))
    else if(pos>=16)t.focus(vertical>0?0:12)
    else if(extra&&((vertical>0&&pos>=12)||(vertical<0&&pos<4)))t.focus(16)
    else t.focus(rotate(pos,4*vertical,16))
    return true
   }
   return false
  }
  if(app==='jobs'){
   if(code==='KeyA'||code==='KeyD'){chooseTab(rotate(filter,dir,tabs.length));return true}
   if(t.focus()===0&&(code==='ArrowUp'||code==='ArrowDown')){
    cycleJob(code==='ArrowUp'?-1:1);return true
   }
  }
  if(next&&pageCount>1){turnPage(next);return true}
  return false
 }
 function scroll(dir){
  if(!dir||call||confirm)return false
  if(app==='jobs'){cycleJob(Math.sign(dir));return true}
  if(pageCount>1){turnPage(Math.sign(dir));return true}
  return false
 }
 function turnPage(dir){sheet=rotate(sheet,dir,pageCount);first()}
 function action(x,y,width,h,label,fn,glyph='',style='plain',disabled=false){
  const over=hit(x,y,width,h,fn,disabled,style==='main')
  const fill=disabled?'#1a2a3b':style==='main'?over?paper:mint:over?hover:card
  const fg=disabled?muted:style==='main'?ink:style==='warn'?coral:paper
  box(x,y,width,h,fill,12)
  if(over&&!disabled)stroke(x+1,y+1,width-2,h-2,style==='main'?paper:mint,11,1.4)
  if(glyph)icon(glyph,x+21,y+h*.5,18,fg)
  fit(label,x+width*.5+(glyph?11:0),y+h*.5+1,width-(glyph?41:16),14,fg,730,'center')
  return over
 }
 function sky(x,y,w,h,style=0,r=0){
  coast(c,x,y,w,h,style,r)
 }
 function paragraph(text,x,y,width,size,color,limit=3,line=ceil(size*1.37)){
  c.save();c.font='500 '+size+'px system-ui, sans-serif'
  const words=String(text||'').split(/\s+/),lines=[]
  let row=''
  for(const word of words){
   if(lines.length<limit-1&&row&&c.measureText(row+' '+word).width>width-5){lines.push(row);row=''}
   row+=(row?' ':'')+word
  }
  lines.push(row);c.restore()
  lines.forEach((s,i)=>fit(s,x,y+i*line,width,size,color,500))
  return lines.length
 }
 function frame(W,h){
  // Width responds more slowly than height, leaving room for long route
  // names even with the largest interface scale at a short viewport.
  S=round(min(444,max(380,h*.538)));D=round(min(864,h-60))
  X=round(W-min(145,W*.095)-S);Y=round((h-D)/2);M=X+S/2
  L=X+18;R=X+S-18;w=R-L
  T=Y+90;B=Y+D-30;H=B-T;compact=H<520
  clockIn=clock(g)
  c.save()
  c.shadowColor='#000a';c.shadowBlur=24;c.shadowOffsetY=13
  box(X-9,Y-9,S+18,D+18,'#060b13',45)
  c.restore()
  const bevel=gradient(c,X,Y,X+S,Y+D,['#b7e1ea','#42516b','#889ab1','#272e48','#93abbe'])
  for(const [x,y,height] of [[X-11,Y+93,26],[X-11,Y+137,56],[X-11,Y+203,56],[X+S+6,Y+162,89]])box(x,y,5,height,'#7e9eaf',2)
  stroke(X-9,Y-9,S+18,D+18,bevel,45,2.4)
  stroke(X-7,Y-7,S+14,D+14,'#233349',43,.8)
  box(X,Y,S,D,ink,37)
  c.save();c.beginPath();c.roundRect(X,Y,S,D,37);c.clip()
 }
 function chrome(back){
  // Status icons are deliberately symbolic rather than estimates of
  // the real machine's reception, battery or connectivity.
  txt(clockIn,X+30,Y+21,13,paper,730)
  box(M-41,Y+10,82,20,'#02050c',12)
  dot(M+27,Y+20,5,'#0b1724');dot(M+27,Y+20,2.3,'#243b52')
  for(let i=0;i<4;i++)box(R-67+i*5,Y+24-i*2.2,3,4+i*2.2,paper,1)
  stroke(R-39,Y+16,21,11,paper,2.4,1.3)
  box(R-36.9,Y+18.3,14.2,6.4,mint,1);box(R-16.2,Y+19,2,5,paper,1)
  if(app!=='phone'){
   const a=hit(L,Y+40,85,40,()=>{if(!up())back()})
   if(a)box(L,Y+40,85,40,card,12)
   icon('left',L+11,Y+60,17,a?paper:mint)
   txt('Back',L+26,Y+61,14,a?paper:mint,650)
   txt(captions[app],M,Y+61,21,paper,780,'center')
   const b=hit(R-84,Y+40,84,40,close)
   if(b)box(R-84,Y+40,84,40,card,12)
   txt('Resume',R-8,Y+61,13,b?paper:muted,620,'right')
  }
  const hot=t.zone(M-68,B+6,136,25,app==='phone'?close:()=>{if(!up())back()})
  box(M-52,B+16,104,4,hot?mint:'#bbccd7',2)
  c.restore();stroke(X,Y,S,D,'#ffffff20',37,1.05)
 }
 function activate(i){
  const name=apps[i]
  if(name==='resume')return close()
  if(name==='directory')return g.life.open('directory')
  if(name==='camera')return g.openPhoto()
  if(name==='saga')return g.saga.open()
  if(name==='switch'){
   if(!g.switchHero(1-g.hero))tell('Switch on foot between jobs.')
   return
  }
  if(name==='save'){
   if(g.life.house()||hypot(g.player.x-sites[0].x,g.player.z-sites[0].z)<6){
    if(g.save()){g.notify('Game saved');close()}
    else tell('Save failed. Check local storage.')
   }else{
    const target=g.hero&&g.life.homes?.[1]||sites[0]
    g.waypoint={x:target.x,z:target.z,label:target.name};g.notify('Route to your apartment set');close()
   }
   return
  }
  g.panel(name)
 }
 function home(){
  const rowH=round(min(105,(D-160)/5.15)),dock=B-90
  const origin=dock-14-3*rowH
  const banner=origin-4
  sky(X,Y,S,banner-Y,0)
  box(X,Y,S,113,gradient(c,X,Y,X,Y+113,['#07131f6b','#07131f88','#07131f00']))
  const y=Y+62
  txt(protagonists[g.hero].split(' ')[0]+'’s Phone',M,y-3,26,paper,740,'center')
  const label=district(g.player)
  box(M-86,y+18,172,26,'#07131fdd',13)
  fit(label,M,y+31,152,13,paper,640,'center')
  if(g.inbox){
   const q=g.inbox
   box(L,banner-60,w,55,'#081823f7',15)
   portrait(q.from,L+28,banner-32,18)
   fit(q.from,L+56,banner-41,w-174,14,paper,720)
   fit(jobs[q.id][0],L+56,banner-23,w-176,12,muted,540)
  }
  const step=w/4
  box(L-4,dock-2,w+8,92,base,23)
  for(let i=0;i<16;i++){
   const [name,svg,col]=appList[i],last=i>=12
   const x=L+step*(i%4+.5),top=last?dock:origin+floor(i/4)*rowH
   const size=last?40:round(min(56,rowH*.58)),u=top+(last?34:rowH*.38)
   const over=hit(x-step*.5+1,top,step-2,last?83:rowH-3,()=>activate(i))
   const now=i===0&&g.guide?.step===5||i===1&&g.guide?.step===7
   if(over||now)stroke(x-size/2-4,u-size/2-4,size+8,size+8,now?mango:paper,17,1.7)
   if(!last){
    box(x-size*.5,u-size*.5,size,size,col,14)
    box(x-size*.5,u-size*.5,size,size,gradient(c,x,u-size*.5,x,u+size*.5,['#ffffff51','#ffffff00']),14)
   }else box(x-size*.5,u-size*.5,size,size,over?hover:card,14)
   icon(svg,x,u,size*.55,last?col:ink)
   fit(name,x,u+size*.5+(last?15:16),step-3,13,over||!last?paper:muted,610,'center')
   if(i===3&&read!==g.exp.mail[0]&&g.exp.mail.length||i===1&&g.inbox){
    dot(x+size*.44,u-size*.46,11,ink);dot(x+size*.44,u-size*.46,9,coral)
    txt(i===1?'1':String(g.exp.mail.length),x+size*.44,u-size*.46+.2,10,ink,800,'center')
   }
  }
  if(g.inbox)action(R-105,banner-51,97,37,'View job',()=>{const id=g.inbox.id;g.crew.select(id);g.panel('jobs')},'','main')
 }


 function list(){
  return cache.filter(a=>!filter||a.group===tabs[filter])
 }
 function choose(a){
  if(!a)return
  if(a.locked){tell('Complete earlier chapters to unlock this job.');return}
  if(!a.arc&&a.group!=='Gang')g.crew.select(a.id)
  selected=a.key;sheet=0;notice='';first()
 }
 function chooseTab(k){
  filter=k
  const entries=list()
  choose(entries.find(q=>q.active)||entries.find(q=>!q.done&&!q.locked&&!q.cool)||entries.find(q=>!q.locked))
 }
 function cycleJob(dir){
  const entries=list().filter(a=>!a.locked),id=entries.findIndex(a=>a.key===selected)
  if(entries.length)choose(entries[rotate(id,dir,entries.length)])
 }
 function setGPS(a){
  if(a.active&&(a.arc||a.group==='Gang'))return close()
  if(a.arc){
   if(g.saga.active||g.saga.blocked)return tell('Finish your current assignment first.')
   g.saga.track(a.id)
  }else if(a.group==='Gang'){
   if(g.saga.active||g.saga.blocked)return tell('Finish your current assignment first.')
   g.saga.waypoint(a.q,a.title)
  }else g.crew.waypoint(a.id)
 }
 function acceptJob(a){
  if(a.locked||a.active)return
  if(g.job||g.saga?.active||g.banks?.active||g.guide||g.ride||g.death)return tell('Finish your current assignment first.')
  if(a.arc){
   // Chapters open with an in-person cutscene and can change the playable
   // protagonist. Confirm the meeting, activate the giver and route to them.
   g.post?.(a.contact,'You’re on for '+a.title+'. Meet me in '+district(a.q)+' to start.',true)
   g.saga.track(a.id);g.notify('Meet '+a.contact+'   ·   E to start')
  }else if(a.group==='Gang')g.saga.startWar(a.id,a.allyId)
  else{
   if(g.inside||g.swim||g.travel||g.rest||g.entry)return tell('Start this job from the street.')
   const who=g.crew.people[a.id],blocked=g.crew.block(a.id)
   if(blocked)return tell(blocked)
   if(who.n.hp<=0||!who.n.active)return tell('Contact unavailable. Try again later.')
   // Use the same assignment, checkpoint and reward path as an E offer.
   g.offer=who;g.crew.accept()
  }
 }
 function jobCard(a,y,h){
  const banner=compact?65:84,u=L+15,v=R-15
  box(L,y,w,h,base,19)
  const titleBg=section(a)
  const art=a.group==='Gang'?2:a.arc?0:a.group==='Story'?1:3
  c.save();c.beginPath();c.roundRect(L,y,w,h,19);c.clip()
  sky(L,y-20,w,banner+51,art)
  box(L,y,w,banner+31,gradient(c,L,y,L,y+banner+31,['#07131f32','#07131f50',base]))
  box(L,y,w,banner+31,gradient(c,L,y,L+w*.78,y,['#07131fcc','#07131fae','#07131f00']))
  c.restore()
  const mid=y+banner*.5+5,r=compact?21:26,x=u+2*r+13
  dot(u+r,mid,r+2,paper)
  portrait(a.contact,u+r,mid,r)
  fit(a.contact,x,mid-10,w-2*r-147,17,paper,710)
  fit(titleBg,x,mid+10,w-2*r-147,13,paper,560)
  const color=tone(a)
  box(v-90,mid-14,90,27,ink,13)
  dot(v-77,mid-.6,3,color)
  fit(medal(a),v-41,mid,63,12,color,680,'center')
  const sy=y+banner+18
  fit(a.title,u,sy,w-123,22,paper,780)
  fit(money(a.reward),v,sy,83,20,mint,760,'right')
  icon('pin',u+7,sy+26,15,mango)
  fit(district(a.q)+'  ·  '+away(g.player,a.q),u+21,sy+27,w-170,13,muted,600)
  const level=a.level
  for(let i=0;i<3;i++)box(v-100+6*i,sy+30-i*3,4,5+i*3,i<=level?accent[level]:rule,1)
  fit(ranks[level],v-73,sy+27,73,13,accent[level],660)
  const q=a.cool?'Branch closed. Reopens in '+a.cool+' seconds.':a.brief
  paragraph(q,u,sy+(compact?51:57),w-30,compact?13:14,muted,3,compact?17:19)
  const bH=compact?36:43,by=y+h-bH-14,bw=(w-38)*.5
  if(a.group==='Gang'&&!a.active){
   action(u,by,bw,bH,'Change ally',()=>{
    ally=(ally+1)%(factions.length-1);cache=phoneJobs(g,ally);first()
   },'swap')
  }else action(u,by,bw,bH,a.active&&a.arc?'Resume':'Set waypoint',()=>setGPS(a),'gps')
  if(a.active){
   action(v-bw,by,bw,bH,'End current job',()=>{confirm={job:a};first()},'','warn')
  }else{
   const locked=!!(a.cool||g.guide||g.job||g.saga?.active||g.banks?.active)
   action(v-bw,by,bw,bH,a.done?'Replay job':'Accept job',()=>acceptJob(a),'','main',locked)
  }
  stroke(L+.6,y+.6,w-1.2,h-1.2,'#ffffff20',18,1)
 }
 function jobList(){
  const entries=list(),sel=entries.find(a=>a.key===selected)||entries.find(a=>!a.locked)
  const n=entries.length,unit=w/tabs.length
  const H1=compact?43:50,cardH=compact?243:286,top=T+H1
  const ry=top+cardH+14,subH=B-ry-39
  const count=max(2,floor(subH/57))
  // Keep progress visible near the selected contract, followed by side
  // work and the other story arc. Nothing is lost on shorter displays.
  const others=[]
  function add(a){if(a&&a!==sel&&!others.includes(a))others.push(a)}
  add(entries.find(a=>!a.done&&a.arc&&!a.locked&&a.id<episodes.length))
  add(entries.find(a=>a.locked))
  add(entries.find(a=>a.done&&a.id===sel?.id-1&&!!sel.arc===!!a.arc))
  add(entries.find(a=>a.key==='j8'))
  for(const a of entries)add(a)
  pageCount=max(1,ceil(others.length/count));sheet=min(sheet,pageCount-1)
  if(!sel){txt('No jobs available',M,top+36,16,muted,650,'center')}
  else jobCard(sel,top,cardH)
  tabs.forEach((name,i)=>{
   const x=L+i*unit,over=hit(x,T-2,unit,35,()=>chooseTab(i)),active=i===filter
   box(x+1,T-2,unit-2,34,active?mint:over?hover:base,11)
   fit(name,x+unit*.5,T+16,unit-9,14,active?ink:over?paper:muted,700,'center')
  })
  const rowH=min(74,subH/count)
  others.slice(sheet*count,(sheet+1)*count).forEach((a,i)=>{
   const y=ry+i*rowH,u=L+13,v=R-13,mid=y+(rowH-7)*.5
   const over=hit(L,y,w,rowH-7,()=>choose(a),a.locked)
   box(L,y,w,rowH-7,over?hover:base,14)
   if(over)stroke(L,y,w,rowH-7,mint,14,1.4)
   portrait(a.contact,u+18,mid,18)
   fit(a.title,u+47,mid-10,w-162,15,paper,710)
   fit(a.contact+'  ·  '+away(g.player,a.q),u+47,mid+11,w-162,12,muted,540)
   fit(money(a.reward),v,mid-10,76,14,paper,690,'right')
   fit(medal(a),v,mid+11,78,12,tone(a),610,'right')
  })
  if(pageCount>1)paging()
  else if(n)fit(n===1?'1 contract':n+' contracts',M,B-16,w,13,muted,610,'center')
 }
 function paging(){
  const stamp=(sheet+1)+'  /  '+pageCount
  const y=B-34
  action(L,y,104,34,'Previous',()=>turnPage(-1),'left')
  txt(stamp,M,y+18,13,muted,680,'center')
  action(R-104,y,104,34,'Next',()=>turnPage(1),'right')
 }
 function directory(){
  const rows=g.life.contacts?.()||[]
  return rows.filter(q=>q&&q.name)
 }
 function callback(person){
  current=person;call=person;first()
  g.sound.fx('phone');g.sound.voice?.((person.id??5)+1,'friendly')
 }
 function contactCard(){
  const q=current,chat=app==='mail',connected=!!call
  const rows=thread(q.name)
  const y=T+(compact?54:74),post=g.crew?.people?.[q.id],story=g.saga?.stories?.[q.id]
  const who=q.chapter?story?.title:post&&jobs[q.id]?.[0],place=q.x!=null?district(q):'Eciv City'
  const hasRoute=q.x!=null
  const recent=rows.at(-1)
  const mid=y+(compact?65:77)
  const h=compact?147:175
  sky(L,T,w,h,connected?2:1,17)
  box(L,T,w,h,gradient(c,L,T,L,T+h,['#07131f2d','#07131f51',ink]),17)
  const r=compact?34:42
  dot(M,y,r+3,ink)
  portrait(q.name,M,y,r)
  fit(q.name,M,mid,w-12,23,paper,770,'center')
  fit(connected?'Voice call    ·    '+clockIn:place,M,mid+24,w-12,14,muted,600,'center')
  const start=mid+58,by=B-43
  if(connected){
   let reply='Your message made it through. Thanks for calling.'
   if(q.chapter&&story)reply=story.brief
   else if(post)reply=post.quote
   else if(recent)reply=recent.text
   bubble(q.name,reply,clockIn,start,false)
   action(L,by,w,42,'Hang up',()=>{call=null;first()},'call','warn')
   return
  }
  const cta=by-51
  if(chat&&rows.length){
   const n=H<550?1:2
   pageCount=ceil(rows.length/n)
   const portion=rows.slice(max(0,rows.length-sheet*n-n),rows.length-sheet*n)
   const placeY=pageCount>1?start+39:start
   portion.forEach((item,i)=>bubble(q.name,item.text,calendar(item,clockIn),placeY+i*104))
   if(pageCount>1){
    action(L,start-10,100,33,'Older',()=>turnPage(1),'left')
    action(R-100,start-10,100,33,'Newer',()=>turnPage(-1),'right')
    txt((sheet+1)+' / '+pageCount,M,start+7,13,muted,600,'center')
   }
  }else{
   const details=q.chapter?story?.brief:post?.quote
   bubble(q.name,recent?.text||details||'I’ll be near '+place+'.',calendar(recent||{},clockIn),start)
   if(!compact&&who){
    const mid=start+143
    icon('jobs',L+14,mid,21,mango)
    fit(who,L+36,mid,w-132,16,paper,690)
    txt(away(g.player,q),R-8,mid,13,muted,590,'right')
   }
  }
  const split=(w-8)*.5
  action(L,cta,split,42,'Call',()=>callback(q),'call','main')
  if(chat)action(R-split,cta,split,42,'All texts',()=>{current=null;sheet=0;first()},'mail')
  else action(R-split,cta,split,42,'Messages',()=>{
   g.panel('mail');current=q;sheet=0;first()
  },'mail')
  if(hasRoute)action(L,by,w,42,'Set waypoint',()=>{
   if(q.chapter&&(g.saga.blocked||g.saga.active))return tell('Finish your current assignment first.')
   g.life.route(q)
  },'gps')
  else action(L,by,w,42,'Back to contacts',()=>g.panel('contacts'),'contacts')
 }
 function thread(name){
  const list=g.exp.mail.filter(r=>r.from===name).slice()
  if(g.inbox?.from===name)list.unshift(g.inbox)
  return list.reverse()
 }
 function bubble(name,message,time,y){
  portrait(name,L+20,y+23,18)
  box(L+46,y,w-46,93,card,16)
  fit(name,L+60,y+18,w-147,13,mint,670)
  fit(time,R-13,y+18,54,12,muted,550,'right')
  paragraph(message,L+60,y+39,w-72,14,paper,3,18)
 }


 function postal(x,y,w,h,art,r){
  if(typeof Path2D==='undefined')box(x,y,w,h,base,r)
  else postcard(t,x,y,w,h,art,r)
 }

 function pinnedThread(q,m){
  // A new game starts with one text. Feature that conversation rather than
  // spending the whole first visit on an otherwise empty inbox.
  const h=compact?125:165
  sky(L,T,w,h,2,17)
  box(L,T,w,h,gradient(c,L,T,L,T+h,['#07131f26','#07131f30',ink]),17)
  const r=compact?31:41
  dot(M,T+h/2-14,r+3,ink)
  portrait(q.name,M,T+h/2-14,r)
  const over=hit(L,T,w,h,()=>{current=q;sheet=0;first()})
  if(over)stroke(L,T,w,h,mint,17,1.5)
  fit(q.name,M,T+h-20,w-40,21,paper,730,'center')
  const k=T+h+19
  bubble(q.name,m.text,calendar(m,clockIn),k)
  const width=(w-8)*.5
  action(L,k+104,width,41,'Read texts',()=>{current=q;sheet=0;first()},'mail','main')
  action(R-width,k+104,width,41,'Call',()=>callback(q),'call')
  const list=directory().filter(n=>n.name!==q.name).slice(0,4)
  const top=k+172
  if(list.length&&B-top>97){
   txt('Contacts',L+3,top+6,17,paper,710)
   list.forEach((v,i)=>{
    const x=L+(i+.5)*w/4,u=top+48
    const hot=hit(x-w/8,top+18,w/4,80,()=>{g.panel('contacts');current=v;first()})
    if(hot)dot(x,u,26,mint)
    portrait(v.name,x,u,23)
    fit(v.name.split(' ')[0],x,u+37,w/4-7,14,hot?mint:muted,630,'center')
   })
  }
 }
 function contacts(){
  if(current)return contactCard()
  const chat=app==='mail'
  const all=directory()
  const messages=g.inbox?[g.inbox,...g.exp.mail]:g.exp.mail
  const rows=chat?[...new Set(messages.map(q=>q.from))].map(from=>all.find(o=>o.name===from)||{name:from}):all
  if(chat&&rows.length===1)return pinnedThread(rows[0],messages[0])
  const body=H-44
  const per=max(1,floor(body/(chat?94:72)))
  const h=min(chat?104:81,body/per)
  pageCount=ceil(rows.length/per);sheet=max(0,min(pageCount-1,sheet))
  if(!rows.length){
   icon(chat?'mail':'contacts',M,T+120,55,muted)
   txt(chat?'Your inbox is empty':'No contacts yet',M,T+184,18,paper,700,'center')
   return
  }
  rows.slice(sheet*per,sheet*per+per).forEach((q,i)=>{
   const y=T+i*h,mid=y+(h-8)*.5
   const fn=()=>{current=q;sheet=0;first()}
   const over=hit(L,y,w-(chat?0:62),h-8,fn)
   box(L,y,w,h-8,over?hover:base,16)
   if(over)stroke(L+.7,y+.7,w-1.4,h-9.4,mint,15.5,1.4)
   portrait(q.name,L+35,mid,22)
   const x=L+72
   if(chat){
    const q0=messages.find(m=>m.from===q.name)
    fit(q.name,x,mid-20,w-160,16,paper,700)
    txt(calendar(q0,clockIn),R-15,mid-19,13,muted,580,'right')
    const brief=q0.text.length>65?q0.text.slice(0,62).replace(/\s+\S*$/,'')+'…':q0.text
    paragraph(brief,x,mid+3,w-88,14,muted,2,18)
   }else{
    fit(q.name,x,mid-10,w-147,16,paper,700)
    fit(district(q)+'   ·   '+away(g.player,q),x,mid+12,w-147,13,muted,550)
    const a=hit(R-56,mid-22,44,44,()=>callback(q))
    dot(R-34,mid,21,a?mint:card);icon('call',R-34,mid,20,a?ink:mint)
   }
  })
  if(pageCount>1)paging()
  else txt(rows.length+(chat?rows.length===1?' conversation':' conversations':rows.length===1?' contact':' contacts'),M,B-17,13,muted,600,'center')
 }
 function feed(){
  const rows=g.exp.feed
  if(!rows.length){txt('No posts yet',M,T+100,17,muted,620,'center');return}
  const per=compact?2:3
  pageCount=ceil(rows.length/per)
  const gap=10,band=pageCount>1?44:0
  const items=rows.slice(sheet*per,(sheet+1)*per)
  const featured=max(0,items.findIndex(item=>item.photo))
  const height=121,hero=min(254,H-band-height*items.length-(items.length-1)*gap)
  let y=T
  items.forEach((item,i)=>{
   const h=height+(i===featured?hero:0)
   box(L,y,w,h,base,16)
   const over=hit(R-54,y+7,44,42,()=>{if(likes.has(item))likes.delete(item);else likes.add(item)})
   const liked=likes.has(item)
   portrait(item.from,L+34,y+33,20)
   fit(item.from,L+65,y+24,w-(item.photo&&i!==featured?206:140),16,paper,710)
   txt(calendar(item,clockIn),L+65,y+44,13,muted,550)
   dot(R-33,y+31,18,over?hover:card)
   icon('heart',R-33,y+31,19,liked?coral:over?mint:muted,liked?3:1.8)
   if(liked)dot(R-19,y+18,4,coral)
   const lineY=y+69
   paragraph(item.text,L+15,lineY,w-30,14,paper,3,17)
   const photo=snapshot(item)
   if(photo){
    const large=i===featured,pw=large?w-20:69,ph=large?hero-10:40
    const x=large?L+10:R-131,top=large?y+height:y+11
    const scale=max(pw/photo.width,ph/photo.height)
    c.save();c.beginPath();c.roundRect(x,top,pw,ph,large?12:7);c.clip()
    c.drawImage(photo,x+(pw-photo.width*scale)/2,top+(ph-photo.height*scale)/2,photo.width*scale,photo.height*scale)
    c.restore()
    if(large){
     box(x+9,top+9,92,24,'#07131fda',7)
     icon('camera',x+23,top+21,14,mint)
     txt('On scene',x+36,top+21,11,paper,710)
    }
   }else if(i===featured){
    const skyName=item.from==='Ferry desk'?'keys':item.from==='Windowseat'?'night':item.from==='Harbor Ledger'?'port':'beach'
    postal(L+10,y+height,w-20,hero-10,{sky:skyName,kind:'story'},12)
   }
   y+=h+gap
  })
  if(items.length===1&&y+89<=B-band){
   box(L,y,w,81,base,16)
   icon('wind',L+31,y+40,28,mint)
   const sky=g.cyclone?'Hurricane warning':g.weather>.68?'Storm':g.weather>.15?'Cloudy':'Clear'
   fit('Coastal weather',L+62,y+27,w-145,16,paper,700)
   fit(sky+'   ·   '+district(g.player),L+62,y+52,w-76,14,muted,570)
   txt(clockIn,R-17,y+27,13,muted,570,'right')
  }
  if(pageCount>1)paging()
 }
 function moneyApp(){
  const atm=g.life.atm(),bank=g.bank||0,cash=g.money||0
  const h=min(212,H*.36),by=B-45
  box(L,T,w,h,gradient(c,L,T,R,T+h,['#163e53','#193555','#24365c']),18)
  waves(c,L,T,w,h,'#68efde44')
  icon('bank',L+31,T+30,23,mint)
  txt('Sunwash Mutual',L+55,T+31,17,paper,720)
  txt('Bank balance',L+20,T+h*.43,14,muted,530)
  fit(money(bank),L+18,T+h*.43+33,w-42,34,paper,780)
  txt(protagonists[g.hero],L+20,T+h-24,14,paper,670)
  txt('••••  0429',R-19,T+h-24,14,paper,670,'right')
  const y=T+h+14,bh=min(69,(H-h-205)*.5)
  for(const [i,label,n,col] of [[0,'Cash on hand',cash,mango],[1,'Total funds',cash+bank,mint]]){
   const top=y+i*(bh+8),cy=top+bh*.5
   box(L,top,w,bh,base,13)
   icon(i?'bank':'wallet',L+26,cy,20,col)
   txt(label,L+47,cy,15,paper,610)
   fit(money(n),R-16,cy,w*.4,18,col,710,'right')
  }
  const py=by-71
  icon('pin',L+12,py,19,mint)
  fit('Nearest ATM   ·   '+district(atm),L+32,py,w-126,15,paper,690)
  txt(away(g.player,atm),R-5,py,14,mint,610,'right')
  paragraph('Deposit or withdraw $50 at a cash point. Use E when you arrive.',L+5,py+26,w-10,14,muted,2,18)
  action(L,by,w,45,'Find ATM',()=>g.life.pin(atm),'gps','main')
 }
 function properties(){
  const rows=g.life.homes,owned=rows.filter(h=>g.exp.homes[h.id])
  const top=T+43,footer=B-43,h=footer-top-12
  const per=min(rows.length,max(1,floor(h/70)))
  const step=min(93,h/per)
  pageCount=ceil(rows.length/per)
  txt('Sundial Realty',L+3,T+14,18,paper,730)
  txt(owned.length+' owned',R-3,T+14,14,mint,630,'right')
  for(const [j,o] of rows.slice(sheet*per,(sheet+1)*per).entries()){
   const y=top+j*step,h=step-8,mid=y+h*.5
   const own=g.exp.homes[o.id],over=hit(L,y,w,h,()=>g.life.showProperty(sheet*per+j))
   box(L,y,w,h,over?hover:base,14)
   if(over)stroke(L,y,w,h,mint,14,1.3)
   postal(L+7,y+7,86,h-14,{kind:'house',sky:districtAt(o.x,o.z).id,id:o.id},10)
   fit(o.name,L+105,mid-10,w-196,15,paper,720)
   fit(district(o)+'   ·   '+away(g.player,o),L+105,mid+11,w-129,13,muted,570)
   fit(own?'Owned':money(o.price),R-13,mid-10,63,13,own?mint:mango,710,'right')
  }
  if(pageCount>1)paging()
  else action(L,footer,w,43,'All properties',()=>g.life.open('homes'),'home')
 }
 function vehicleArt(m,x,y,w,h){
  postal(x,y,w,h,{kind:'motor',sky:m.air?'airport':m.water?'keys':'downtown',model:m,paint:m.color},14)
 }
 function delivery(){
  const rows=[...new Set(g.exp.owned)].filter(validModel).map(id=>spec(id))
  const top=T+42,footer=B-44
  txt('Slipstream Motors',L+4,T+14,18,paper,740)
  txt(rows.length+' owned',R-5,T+14,14,mint,630,'right')
  if(!rows.length){
   const m=spec('compact'),h=min(226,H*.44)
   vehicleArt(m,L,top,w,h)
   txt('Your fleet starts here',L+5,top+h+31,22,paper,750)
   paragraph('Buy a vehicle from Slipstream Motors to unlock free delivery. We’ll mark the pickup on your map.',L+5,top+h+64,w-10,15,muted,3,21)
  }else{
   const per=max(1,floor((H-132)/92)),h=min(110,(H-132)/per)
   pageCount=ceil(rows.length/per)
   rows.slice(sheet*per,(sheet+1)*per).forEach((m,i)=>{
    const y=top+h*i,mid=y+(h-8)*.5
    const over=hit(L,y,w,h-8,()=>{confirm={vehicle:m};first()})
    box(L,y,w,h-8,over?hover:base,16)
    if(over)stroke(L,y,w,h-8,mint,16,1.4)
    vehicleArt(m,L+7,y+7,114,h-22)
    fit(m.name,L+134,mid-11,w-170,16,paper,690)
    fit(m.className+'   ·   Free',L+134,mid+12,w-167,13,mint,610)
    icon('right',R-19,mid,19,muted)
   })
   if(pageCount>1){
    B-=55;paging();B+=55
   }else fit('Select a model to arrange delivery.',M,footer-36,w-8,13,muted,600,'center')
  }
  action(L,footer,w,44,'Browse vehicles',()=>g.life.open('fleet'),'car','main')
 }
 function decision(){
  const {job,vehicle}=confirm
  const h=vehicle?min(H*.41,222):128,top=T+12
  if(vehicle)vehicleArt(vehicle,L,top,w,h)
  else{
   sky(L,top,w,h,2,16)
   dot(M,top+h/2,40,ink)
   portrait(job.contact,M,top+h/2,37)
  }
  const title=job?'End this job?':vehicle.name
  const body=job?'Leave '+job.title+' and return to free roam without the payout.':vehicle.air?'Your aircraft will be waiting at Sora Field.':vehicle.water?'Your boat will be ready at its usual berth.':'Stand near a clear street. Your car will arrive at the curb.'
  fit(title,L+4,top+h+37,w-8,24,paper,740)
  paragraph(body,L+4,top+h+71,w-8,15,muted,3,20)
  const no=()=>{confirm=null;first()}
  action(L,B-43,w,43,'Cancel',no)
  action(L,B-96,w,43,job?'End job':'Confirm delivery',()=>{
   no()
   if(job){
    if(job.arc||job.group==='Gang')g.saga.cancel()
    else cancel(g)
    close()
   }else if(!g.life.requestVehicle(vehicle.id))tell(g.life.feedback||'Delivery unavailable')
  },'','main')
 }
 function draw(W,h,back){
  if(app!==g.menu)reset(g.menu)
  frame(W,h)
  pageCount=0
  if(confirm)decision()
  else if(app==='phone')home()
  else if(app==='jobs')jobList()
  else if(app==='contacts'||app==='mail')contacts()
  else if(app==='feed')feed()
  else if(app==='money')moneyApp()
  else if(app==='properties')properties()
  else if(app==='delivery')delivery()
  chrome(back)
  if(notice&&performance.now()<until){
   // The toast lives beside the phone, never over a button or app label.
   const span=min(349,X-63),u=X-span-35
   box(u,B-55,span,58,base,15)
   icon('info',u+25,B-26,21,mango)
   paragraph(notice,u+47,B-34,span-62,14,paper,2,18)
  }
 }
 return {draw,key,reset,scroll}
}

