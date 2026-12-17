import {jobs} from './jobs.js'
import {unlocked} from './crew.js'
import {ink,panel,card,edge,paper,mute,mint,gold,coral,cash} from './style.js'
const distance=(a,b)=>Math.round(Math.hypot(a.x-b.x,a.z-b.z))
export function dispatch(g,t){
 const occupied=[]
 // Resolve projected tags in screen space. A name and its pin take precedence
 // over a second distance badge for the same point.
 t.reserveTag=(x,y,w,h)=>{
  if(occupied.some(a=>x<a.x+a.w+5&&x+w+5>a.x&&y<a.y+a.h+5&&y+h+5>a.y))return false
  occupied.push({x,y,w,h})
  return true
 }
 const {box,txt,caps,icon,stroke,fit,btn,lineText,portrait}=t
 let lastJob=null,lastStep=-1,until=0,stage=''
 function tag(x,y,name,col,small=false){
  const r=small?14:17
  box(x-r,y-r,r*2,r*2,ink,10);stroke(x-r,y-r,r*2,r*2,col,10,1.4)
  icon(name,x,y,r+3,col)
 }
 function contacts(W,H){
  const a=g.crew
  if(g.inside||!a?.people||g.ride||g.death)return
  const contact=a.route()?.contact
  for(const o of a.people){
   if(o.id===10?(!g.guide||g.guide.step>1):!unlocked(g,o.id))continue
   if(o.n.hp<=0||!o.n.active||!o.n.model.visible)continue
   const d=distance(g.player,o.n)
   if(d>26&&contact!==o.id)continue
   const v=g.project(o.n.x,2.36,o.n.z)
   if(v.z>=1||Math.abs(v.x)>.92)continue
   const x=W*(v.x+1)*.5,y=H*(1-v.y)*.5
   if(y<155||y>H-145)continue
   if(!t.reserveTag(x-62,y-51,124,72))continue
   const hi=contact===o.id?gold:mint
   if(d<25&&x>72&&x<W-72){
    box(x-62,y-51,124,26,ink,8);fit(o.name,x,y-38,112,14,paper,690,'center')
   }
   tag(x,y,o.id===10?'chat':'job',hi)
  }
 }
 // A traffic stop: the reason, the fine and how long the player has held still.
 function ticket(W,H,x,y){
  const k=g.ticket
  if(k?.phase!=='pull')return 0
  box(x,y,220,66,ink,12)
  icon('police',x+23,y+21,17,coral)
  txt('Pull over',x+42,y+21,15,paper,695)
  fit(cash(k.fine),x+205,y+21,70,14,gold,730,'right')
  fit(k.reason,x+15,y+41,190,12,mute,620)
  box(x+15,y+54,190,4,edge,2);box(x+15,y+54,190*Math.min(1,Math.max(k.still/2.6,k.wait/10)),4,gold,2)
  const c=k.car
  if(c?.model.visible&&g.project){
   const v=g.project(c.x,(c.y||0)+2.4,c.z)
   if(v.z<1&&Math.abs(v.y)<.64&&Math.abs(v.x)<.92)tag((v.x+1)*W*.5,(1-v.y)*H*.5,'police',coral,true)
  }
  return 74
 }
 function report(W,H){
  const r=g.reporting,x=W-246,y=(g.stars?145:108)+ticket(W,H,W-246,g.stars?145:108)
  if(r){
   box(x,y,220,51,ink,12)
   icon('call',x+23,y+21,17,coral)
   txt('Witness reporting',x+42,y+21,15,paper,695)
   box(x+15,y+37,190,4,edge,2);box(x+15,y+37,190*Math.min(1,r.elapsed/r.duration),4,coral,2)
   const n=r.actor
   if(n?.model.visible){
    const v=g.project(n.x,(n.y||0)+2.17,n.z)
    if(v.z<1&&Math.abs(v.y)<.64)tag((v.x+1)*W*.5,(1-v.y)*H*.5,'call',coral,true)
   }
  }else if(g.unseenUntil>g.t||g.reportStoppedUntil>g.t){
   box(x,y,220,39,ink,10);icon('eye',x+24,y+19,18,mint)
   caps(g.unseenUntil>g.t?'Unseen':'Report stopped',x+46,y+20,mint)
  }
 }
 function tracker(){
  if(g.death)return false
  const {W,H}=t,a=g.crew,b=g.banks?.hud,j=g.job,d=g.guide
  occupied.length=0
  occupied.push({x:0,y:0,w:389,h:g.inbox?.until>g.t?234:115},{x:W-260,y:0,w:260,h:239},
   {x:0,y:H-278,w:252,h:278},{x:W-266,y:H-284,w:266,h:284},
   {x:248,y:H-(g.subtitle?.until>g.t?310:185),w:W-496,h:310})
  if(g.msgUntil>g.t||j)occupied.push({x:W/2-238,y:0,w:476,h:196})
  g.saga?.marks?.(t);report(W,H);contacts(W,H)
  if(g.saga?.active)return g.saga.tracker(t)
  if(g.inbox?.until>g.t&&!j&&!b){
   const q=g.inbox
   box(26,124,354,105,ink,14);icon('mail',53,148,19,mint);caps(q.from,73,148,mint)
   lineText(q.text,44,173,318,14,paper);txt('J   Open Jobs',44,209,13,gold,690)
  }
  if(j!==lastJob){
   lastJob=j;lastStep=j?.step
   if(j){stage='New assignment';until=g.t+2.2}
  }else if(j&&lastStep!==j.step){lastStep=j.step;until=g.t+1.9;stage='Checkpoint reached'}
  if(j&&until>g.t&&!g.cut){
   const x=W/2
   box(x-160,128,320,65,ink,13)
   caps(stage,x,147,mint,11,'center')
   fit(jobs[j.id]?.[0],x,172,288,21,paper,760,'center')
  }
  if(!b&&!j&&!d&&!g.waypoint)return false
  const heading=b?b.title:d?'First steps':j?jobs[j.id][0]:'GPS route',target=a?.route?.()||g.waypoint
  const label=b?.label||j?.goal?.label||d?.goal?.label||g.waypoint?.label||g.waypoint?.name||'Follow the marker'
  const extra=d?'K   Skip intro':b?'Bag   '+cash(b.cash):j?'J   Jobs':target?distance(g.player,target)+' m':''
  const col=b?coral:d?mint:gold
  box(26,26,354,84,'#07131ff2',14)
  icon(d?'flag':j?'job':b?'bank':'gps',53,50,19,col)
  caps(heading,73,50,col,11,'left',187);fit(extra,362,50,99,13,mute,640,'right')
  fit(label,44,79,318,16.5,paper,670)
  const fraction=b?.progress??(d?(d.step+1)/9:j?.id===3?j.sync/14:null)
  if(fraction!=null){
   box(44,97,318,3,edge,2);box(44,97,318*Math.max(0,Math.min(1,fraction)),3,col,2)
  }
  return true
 }
 function dismiss(){g.menu='';g.offer=g.failure=g.receipt=null;g.request()}
 function modal(){
  const {W,H}=t,a=g.crew,r=g.receipt,f=g.failure,o=g.offer
  const offer=g.menu==='offer',won=g.menu==='receipt',id=offer?o.id:won?r.id:f.id,job=jobs[id]
  const title=offer?(id===10?'Welcome to Sunwash':job[0]):won?(r.name||job[0]):job[0]
  const tone=offer?gold:won?mint:coral
  const x=W/2-288,y=H/2-194
  box(x,y,576,388,ink,22);stroke(x,y,576,388,edge,22)
  if(offer)portrait(o.name,x+58,y+56,28)
  else{box(x+30,y+28,56,56,card,16);icon(won?'check':'warn',x+58,y+56,30,tone)}
  caps(offer?'Meet your contact':won?'Job complete':'Job failed',x+105,y+42,tone,12)
  txt(offer?o.name:won?r.rating:'Assignment interrupted',x+105,y+69,19,paper,710)
  box(x+30,y+104,516,1,edge)
  fit(title,x+30,y+145,513,34,paper,810)
  const block=offer?a.block(id):''
  if(!won)lineText(offer?o.quote:f.reason,x+30,y+190,510,17,mute,540)
  else{
   txt('+'+cash(r.amount+r.bag),x+30,y+209,42,mint,800)
   if(r.elapsed){caps('Elapsed',x+545,y+193,mute,11,'right');txt(Math.floor(r.elapsed/60)+'m '+r.elapsed%60+'s',x+545,y+218,22,paper,680,'right')}
  }
  const detail=offer?(block||(!job?'First steps   /   Free loaner':'Payout    '+cash(job[2])+(id===9?'   +   bag':''))):won?r.bag?'Includes '+cash(r.bag)+' from the bank':'Reward added to your wallet':'Checkpoint    /    '+(f.step?'Stage '+(f.step+1):'Job start')
  fit(detail,x+30,y+274,516,16,block?coral:tone,710)
  if(offer){btn(x+30,y+306,311,52,id===10?'Take the keys':'Accept job',a.accept,'E',true,!!block)
   btn(x+353,y+306,193,52,'Later',dismiss,'Esc')}
  else if(won)btn(x+30,y+306,516,52,'Continue',dismiss,'Enter',true)
  else{btn(x+30,y+306,311,52,'Retry checkpoint',a.retry,'Enter',true);btn(x+353,y+306,193,52,'Free roam',dismiss,'Esc')}
 }
 return {tracker,modal,dismiss,get titleActive(){return !!lastJob&&until>g.t}}
}
