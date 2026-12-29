import {postcard} from './postcards.js'
import {ink,panel,card,mint,gold,coral,paper,mute,edge,cash,clock,display} from './style.js'
import {credits} from './credits.js'
import {districtAt} from './atlas.js'
import {protagonists} from './afterlight.js'
import {stations} from './audio.js'
const controls=[
 ['W A S D','Jog by default or steer'],['Z  /  X','Hold to walk  /  run'],['SHIFT','Sprint'],['MOUSE','Look around'],['C  /  Q','Crouch  /  take cover'],['SPACE','Jump, vault, dive or brake'],['F','Enter or exit vehicle'],['E   [ ]','Use or cycle prompts'],['LMB  /  RMB','Attack  /  aim'],['TAB  /  1–8','Hold for wheel  /  equip'],['R  /  G','Reload  /  toss a ball'],['T  /  H','Radio  /  horn'],['M / N / U','Phone, map, shops & homes'],['J / L','Jobs  /  Afterlight'],['V','Tap to switch, hold for wheel'],['P / H','Camera  /  hide photo panel'],['ESC','Back or pause'],['ARROWS','Move menu focus']
]
const names=['Graphics','Display','Audio','Controls','Gameplay','Accessibility']
const marks=['layers','display','audio','controls','play','access']
const lists=[
 [['Preset','grade','Adjust scene detail, shadows and reflections.'],['Resolution scale','scale','Adjust the internal scene resolution.'],['Sharpened upscaling','upscale','Sharpen the picture when rendering below display size.']],
 [['UI scale','uiScale','Resize menus, prompts and the HUD.'],['Idle HUD fade','idleFade','Dim the interface on quiet streets.']],
 [['Sound','volume','Set the master level for ambience, music and effects.'],['Vehicle radio','station','Choose the station that plays when you drive.']],
 [['Look sensitivity','sensitivity','Change how quickly the camera follows your mouse.'],['Invert vertical look','invertY','Reverse the vertical mouse direction.']],
 [['Blood','blood','Show moderate impact effects. Turning off clears existing marks.']],
 [['Colorblind blips','colorblind','Use brighter markers, route colors and patterned territories.'],['Subtitle size','subtitleScale','Enlarge speech and chapter dialogue.'],['Reduced motion','reduceMotion','Reduce menu movement and stop the title camera.']]
]
const values={grade:['Low','Medium','High','Ultra'],station:stations,subtitleScale:['Standard','Large','Extra large']}
export function panels(g,t,open,back){
 const {c,box,stroke,txt,fit,caps,btn,hit,icon,logo,dot,portrait,lineText}=t
 let category=0,credit=0,status='',sliders=[]
 const menu=id=>()=>open(id)
 function reset(id){status='';if(id==='settings')category=0;if(id==='credits')credit=0;sliders=[]}
 function title(W,H){
  const v=c.createLinearGradient(0,0,W*.78,0)
  v.addColorStop(0,'#06121df9');v.addColorStop(.32,'#071420dc');v.addColorStop(.65,'#0d1d2c64');v.addColorStop(1,'#07131f00')
  box(0,0,W,H,v)
  const shade=c.createLinearGradient(0,H*.79,0,H)
  shade.addColorStop(0,'#05101a00');shade.addColorStop(1,'#06121eb8');box(0,H*.79,W,H*.21,shade)
  const x=W*.068,y=H*.5-230,w=420
  logo(x,y,w+39)
  box(x+3,y+126,32,3,mint,1)
  txt('AFTERLIGHT',x+46,y+128,15,mint,840,'left',undefined,4.4)
  const rows=g.hasSave?[['Continue','play',()=>g.start()],['New game','plus',menu('reset')]]:[['New game','play',()=>g.start()]]
  rows.push(['Settings','settings',menu('settings')],['Controls','controls',menu('controls')],['Credits','info',menu('credits')])
  rows.forEach(([s,k,fn],i)=>{
   const a=y+182+i*55,hot=hit(x,a,w,49,fn),active=hot||!i,col=hot?ink:!i?ink:paper
   if(active)box(x,a,w,49,hot?mint:gold,11)
   else box(x,a,w,49,'#091929b8',11)
   icon(k,x+29,a+24,21,col,2.1)
   txt(s,x+55,a+24,18,col,735)
   if(!i&&g.hasSave)txt(protagonists[g.hero],x+w-56,a+24,13,col,650,'right')
   icon(active?'arrow':'right',x+w-27,a+24,20,col)
  })
  const u=W-256,z=H-86
  box(u,z,218,54,'#07131fee',15);icon('pin',u+26,z+26,23,mint)
  txt('Sunwash Beach',u+48,z+18,15,paper,720)
  txt(clock(g)+'    /    Clear skies',u+48,z+37,12,mute,600)
  if(H>698){caps('Enter   Select',x,H-46,mute,11);box(x+127,H-54,1,16,edge);caps('Arrows   Navigate',x+146,H-46,mute,11)}
 }
 const art=(x,y,w,h,sky)=>{if(typeof Path2D!=='undefined')postcard(t,x,y,w,h,{sky},14);else box(x,y,w,h,card,14)}
 function paused(W,H){
  const w=918,h=542,x=(W-w)/2,y=(H-h)/2,hero=protagonists[g.hero],d=districtAt(g.player.x,g.player.z)
  box(x,y,w,h,'#081727fb',24);stroke(x,y,w,h,edge,24)
  logo(x+34,y+27,196);box(x+256,y+37,1,28,edge)
  txt('Paused',x+284,y+50,21,paper,730)
  caps('Local time',x+w-115,y+51,mute,11,'right');txt(clock(g),x+w-33,y+51,19,mint,770,'right')
  const q=x+347,iw=541
  art(q,y+99,iw,224,d.id)
  box(q+15,y+114,199,33,ink,9);icon('pin',q+34,y+130,16,mint);fit(d.name,q+51,y+130,152,14,paper,680)
  box(q,y+336,iw,79,panel,14);portrait(hero,q+40,y+375,25)
  caps('Courier',q+81,y+362,mint,10);txt(hero,q+81,y+386,19,paper,720)
  caps('Cash',q+iw-22,y+362,mute,10,'right');txt(cash(g.money),q+iw-22,y+386,19,paper,750,'right')
  const entries=[['Resume','play',back,'Esc'],['Map','map',menu('map'),'N'],['Settings','settings',menu('settings'),'S'],['Missions & stats','stats',menu('stats'),'J'],['Controls','controls',menu('controls'),''],['Save / Load','save',menu('files'),''],['Quit','exit',menu('quit'),'']]
  entries.forEach(([label,k,fn,r],i)=>btn(x+30,y+99+i*56,295,48,label,fn,r,!i,false,k))
  box(q,y+428,iw,60,card,12)
  caps('Afterlight',q+16,y+448,gold);txt((g.saga?.done||0)+' of 15 chapters',q+16,y+469,14,paper,600)
  for(let i=0;i<15;i++)box(q+204+i*21,y+454,17,7,i<(g.saga?.done||0)?gold:'#506679',2)
  box(x+30,y+504,w-60,1,edge)
  txt('Arrow keys to navigate     /     Enter to select     /     Esc to return',x+32,y+521,12,mute,540)
  txt('Saved on this device',x+w-31,y+521,12,mute,540,'right')
 }
 function frame(x,y,w,h,title,tag){
  box(x,y,w,h,ink,22);stroke(x,y,w,h,edge,22)
  caps(tag,x+32,y+33,mint,11)
  txt(title,x+31,y+70,34,paper,800,'left',undefined,-1)
  box(x+32,y+103,w-64,1,edge)
 }
 function settings(W,H){
  const x=W/2-460,y=H/2-277,a=W/2-190
  frame(x,y,920,554,'Settings','Preferences')
  const choose=k=>{category=k;t.resetFocus()}
  sliders=[]
  for(const [i,[label,k,description]] of lists[category].entries()){
   const v=g[k],top=y+123+i*97,index=sliders.length,focused=t.focus()===index
   const ratio=k==='uiScale'?[(v-.8)/.5,.8,.05,10]:k==='scale'?[(v-.55)/.7,.55,.05,14]:null
   const n=k==='subtitleScale'?[1,1.2,1.4].indexOf(v):v
   const val=typeof v==='boolean'?v?'On':'Off':values[k]?values[k][n]:ratio?Math.round(v*100)+'%':k==='volume'?v+'%':v+' / 5'
   const change=(d=1)=>{
    if(ratio)g[k]=Math.min(ratio[1]+ratio[3]*ratio[2],Math.max(ratio[1],Math.round((v+d*.05)*100)/100))
    else if(k==='subtitleScale')g[k]=[1,1.2,1.4][(n+3+d)%3]
    else if(k==='volume'){g.volume=(v+125+25*d)%125;g.sound.volume(g.volume/100)}
    else if(k==='sensitivity')g[k]=1+(v-1+d+5)%5
    else if(typeof v==='boolean'){g[k]=!v;if(k==='blood'&&!g.blood)g.fx.clearBlood()}
    else g[k]=(v+d+4)%4
    if(['grade','upscale','scale','uiScale'].includes(k))g.resize()
    if(!g.save())status='Could not save on this device.'
   }
   sliders.push(change)
   const active=hit(a,top,630,88,()=>change())
   box(a,top,630,88,active?card:panel,13)
   if(active)stroke(a,top,630,88,mint,13,1.6)
   txt(label,a+24,top+24,17,paper,720)
   fit(description,a+24,top+47,586,13.5,mute,515)
   const bx=a+440
   txt(val,bx+76,top+24,16,mint,740,'center')
   for(const d of [-1,1]){
    const cx=bx+76+d*82
    const hover=t.zone(cx-18,top+5,36,36,()=>{t.focus(index);change(d)})
    icon(d<0?'left':'right',cx,top+24,17,hover?gold:paper)
   }
   if(ratio){
    const u=a+24,w=582,z=top+73
    box(u,z-2,w,4,'#4c6378',3);box(u,z-2,w*ratio[0],4,mint,3);dot(u+w*ratio[0],z,7,paper)
    t.zone(u-10,z-13,w+20,28,px=>{
     t.focus(index)
     const update=at=>{g[k]=Math.round(100*(ratio[1]+ratio[2]*Math.round(ratio[3]*Math.min(1,Math.max(0,(at-u)/w)))))/100}
     t.drag(update);update(px)
    })
   }else{
    const count=typeof v==='boolean'?2:k==='volume'||k==='sensitivity'?5:values[k].length
    const filled=k==='sensitivity'?v:k==='volume'?v/25+(v>0?1:0):Number(n)+1
    for(let j=0;j<count;j++)box(a+24+19*j,top+69,14,4,j<filled?(focused?gold:mint):'#4c6378',2)
   }
  }
  names.forEach((name,i)=>{
   const b=y+123+i*55,q=x+29,over=hit(q,b,218,48,()=>choose(i)),selected=i===category
   if(over||selected)box(q,b,218,48,over?mint:card,11)
   const fg=over?ink:selected?mint:mute
   icon(marks[i],q+23,b+24,19,fg)
   txt(name,q+46,b+24,16,fg,710)
  })
  if(category===5){const preview='Mina   /   Meet me at the landing.';fit(preview,a+6,y+444,580,15*g.subtitleScale,paper,630)}
  if(category===1){
   box(a,y+322,630,105,panel,13);caps('Preview',a+24,y+346,mint)
   icon('map',a+39,y+387,27,paper);txt('Sunwash Beach',a+71,y+386,20,paper,710)
   txt(Math.round(g.uiScale*100)+'%',a+604,y+386,23,mint,750,'right')
  }
  box(x+30,y+474,860,1,edge)
  txt(status||'Changes are saved on this device.',x+34,y+511,14,mute,550)
  txt('Left / Right   Adjust',x+885,y+511,14,mint,610,'right')
  btn(x+770,y+31,118,42,'Back',back,'Esc')
 }
 function more(id,W,H){
  const w=916,h=552,x=(W-w)/2,y=(H-h)/2,L=x+31,R=x+w-31
  const name={stats:'Missions & stats',controls:'Controls',files:'Save / Load',credits:'Credits'}[id]
  frame(x,y,w,h,name,id==='credits'?'Eciv City    /    Afterlight':id==='controls'?'Keyboard & mouse':'Your progress')
  if(id==='controls'){
   controls.forEach(([k,v],i)=>{
    const u=L+(i>=9?439:0),z=y+136+i%9*41
    box(u,z-15,112,31,card,7);fit(k,u+56,z,98,13,mint,745,'center');fit(v,u+127,z,278,15,paper,560)
   })
   txt('Menus     /     D-pad or left stick to move, A to select, B to go back. Tab steps through controls.',L,y+520,14,mute,540)
  }else if(id==='credits'){
   const total=Math.ceil(credits.length/8)
   const swap=d=>{credit=(credit+total+d)%total}
   for(const [i,[author,work,tag]] of credits.slice(credit*8,credit*8+8).entries()){
    const z=y+136+i*43
    fit(author,L,z,218,15,paper,720);fit(work,L+230,z,490,14,mute,540);fit(tag,R,z,103,14,mint,720,'right')
    box(L,z+22,w-62,1,edge)
   }
   btn(L,y+486,137,42,'Previous',()=>swap(-1),'',false,false,'left')
   btn(L+148,y+486,115,42,'Next',()=>swap(1),'',false,false,'right')
   txt((credit+1)+' / '+total,L+288,y+507,14,mute,650)
   txt('Full attribution in ASSETS.md',R,y+507,14,mute,560,'right')
  }else{
   const d=districtAt(g.player.x,g.player.z)
   art(L,y+127,380,206,d.id)
   caps(d.name,L,y+365,mint)
   const hero=protagonists[g.hero]
   txt(hero,L,y+402,30,paper,760)
   txt(cash(g.money)+' cash    /    '+cash(g.bank)+' in the bank',L,y+435,15,mute,620)
   const u=L+408
   if(id==='stats'){
    const {humans,animals}=g.kills,tickets=g.tickets||{count:0,fines:0}
    box(L,y+463,380,52,card,12)
    for(const [i,[label,value]] of [['Kills',humans+animals],['Humans',humans],['Animals',animals],['Tickets',tickets.count],['Fines',cash(tickets.fines)]].entries()){
     const center=L+38+i*76
     caps(label,center,y+478,mint,10,'center')
     fit(String(value),center,y+499,68,19,paper,750,'center')
    }
    for(const [i,[a,total,target]] of [['Afterlight',g.saga.done,15],['Harbor story',g.progress,7],['Hideouts',g.saga.data.raided.length,10],['Postcards',g.saga.data.notes.length,9],['Tide rings',g.found.length,12],['Stunt jumps',g.jumps.length,7]].entries()){
     const z=y+141+i*51
     txt(a,u,z,16,paper,680);txt(total+' / '+target,R,z,15,mint,720,'right')
     box(u,z+19,R-u,5,edge,3);box(u,z+19,(R-u)*total/target,5,mint,3)
    }
    btn(u,y+463,210,52,'Jobs',menu('jobs'),'J',true);btn(u+224,y+463,220,52,'Afterlight',()=>g.saga.open(),'L')
   }else{
    caps('Local save',u,y+148,mint);txt('One save on this device',u,y+184,24,paper,750)
    lineText('Completed missions, possessions and settings carry over. Loading returns you to Sunwash Beach and ends any unfinished job.',u,y+227,427,16,mute)
    btn(u,y+309,443,56,'Save game',()=>{status=g.save()?'Game saved':'Saving unavailable'},'',true,false,'save')
    btn(u,y+375,443,56,'Load last save',menu('load'),'',false,false,'clock')
    txt(status,u,y+462,15,mint)
   }
  }
  btn(R-121,y+33,121,43,'Back',back,'Esc')
 }
 function confirm(id,W,H){
  const x=W/2-275,y=H/2-158,quit=id==='quit',load=id==='load'
  const action=quit?'Save & return to title':load?'Load game':'Start new game'
  box(x,y,550,316,ink,21);stroke(x,y,550,316,edge,21)
  icon(quit?'exit':load?'clock':'warn',x+45,y+41,26,gold)
  caps('Eciv City',x+69,y+41,gold)
  txt(quit?'Leave the city?':load?'Load your save?':'Start over?',x+30,y+97,31,paper,790)
  lineText(quit?'Save completed progress and return to the title screen. In-progress checkpoints will be lost.':load?'Reload your saved progress and leave your current session. Unfinished assignments will end.':'This replaces your local save, including progress and purchases. Your settings will stay the same.',x+30,y+149,475,17,mute)
  btn(x+30,y+228,168,54,'Cancel',back,'Esc')
  btn(x+211,y+228,309,54,action,()=>{
   if(quit&&!g.save()){g.menu='';g.request();return}
   if(!g.reloadWorld(quit?'quit':load?'load':'new'))status='Your save is unavailable.'
  },'',true)
  if(status)txt(status,x+30,y+202,13,coral)
 }
 function key(code){
  if(g.menu==='stats'&&(code==='KeyJ'||code==='KeyL')){if(code==='KeyJ')open('jobs');else g.saga.open();return true}
  if(g.menu==='pause'){
   const id={KeyS:'settings',KeyN:'map',KeyJ:'stats'}[code]
   if(id){open(id);return true}
  }
  if(g.menu==='settings'&&['ArrowLeft','ArrowRight'].includes(code)&&sliders[t.focus()]){
   sliders[t.focus()](code==='ArrowRight'?1:-1);g.sound.fx('click');return true
  }
  if(g.menu==='credits'&&['ArrowLeft','ArrowRight'].includes(code)){
   const n=Math.ceil(credits.length/8);credit=(credit+n+(code==='ArrowRight'?1:-1))%n;return true
  }
  return false
 }
 function draw(id,W,H){
  if(id==='title')title(W,H)
  else if(id==='pause')paused(W,H)
  else if(id==='settings')settings(W,H)
  else if(['reset','quit','load'].includes(id))confirm(id,W,H)
  else more(id,W,H)
 }
 return {draw,key,reset}
}
