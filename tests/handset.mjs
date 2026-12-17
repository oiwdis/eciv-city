// Exercise every phone app at the extremes of the virtual canvas. The mock
// supplies only drawing primitives. Job eligibility, checkpoints and the
// appointment registry are the production code.
import {strict as assert} from 'node:assert'
import {handset,phoneJobs} from '../source/handset.js'
import {makeCrew,historyFrom} from '../source/crew.js'
import {episodes,delivery,factions} from '../source/afterlight.js'
import {fleet} from '../source/motors.js'
import {makeBanks,branches} from '../source/banks.js'
import {districts} from '../source/atlas.js'
const nop=()=>{}
const context=new Proxy({measureText:s=>({width:s.length*7.5})},{get:(o,k)=>o[k]||nop})
globalThis.document={createElement:()=>({getContext:()=>context})}
let count=0
function game(progress=0){
 const g={...historyFrom({progress,played:true}),t:0,hour:16.12,keys:new Set(),player:{x:-389,z:85},hero:0,bank:350,money:2323,
  sound:{voice:nop,fx:nop},solid:()=>false,cars:[{}],people:[],save:()=>true,notify:m=>g.message=m,
  makeContact:(contactId,x,z,yaw,name)=>({contactId,name,x,z,yaw,hp:100,active:true}),request:nop,
  exp:{homes:{a:{}},owned:fleet.map(m=>m.id),mail:[],feed:[]},clearTeam:nop}
 g.banks=makeBanks(g);g.crew=makeCrew(g,branches)
 const stories=[...episodes,delivery].map((o,id)=>({...o,id}))
 const warPoints=factions.map(f=>districts.find(d=>d.id===f.id))
 g.saga={done:0,stories,warPoints,data:{owners:[0,1,2,3,4],deliveries:0},track:id=>g.tracked=id,startWar:(region,ally)=>g.battle=[region,ally]}
 const known=stories[0]
 for(let i=0;i<18;i++){
  g.exp.feed.push({from:'Street reports',text:stories[i%16].brief,stamp:'19:13'})
  g.exp.mail.push({from:known.contact,text:stories[i%16].brief,stamp:'17:30'})
 }
 g.life={house:nop,contacts:()=>[{...known,name:known.contact,chapter:true},...g.crew.people],
  homes:['Maris Apartments','Lark House','Pearl Cottage','Egret Landing','Tallow Farm','Halo Six'].map((name,i)=>({...districts[i],name,id:String.fromCharCode(97+i),price:i*140})),
  atm:()=>({x:-8,z:18}),pin:q=>g.waypoint=q,route:q=>g.routed=q.name,showProperty:i=>g.property=i,requestVehicle:id=>(g.delivered=id,true)}
 return g
}
function driver(g,W,H){
 let actions=[],texts=[],focus=0
 function hit(x,y,w,h,fn,disabled=false){
  assert(x>=0&&y>=0&&x+w<=W&&y+h<=H,[x,y,w,h,W,H].join(' '))
  if(disabled)return false
  actions.push({x,y,w,h,fn})
  return focus===actions.length-1
 }
 function text(s,x,y,max,size,col,weight,align='left'){
  assert(x>0&&x<W&&y>0&&y<H,String(s)+' outside screen')
  assert(max>0&&size>=10)
  const w=Math.min(max,String(s).length*size*.49),left=x-(align==='left'?0:align==='right'?w:w/2)
  texts.push({s,x,y,w,left,right:left+w,size})
 }
 const t={c:context,box:nop,dot:nop,stroke:nop,icon:nop,portrait:nop,focus:n=>n==null?focus:focus=n,
  hit,fit:text,txt:(s,x,y,...args)=>text(s,x,y,500,...args),zone:()=>false}
 const p=handset(g,t)
 const open=g.panel=name=>{g.menu=name;p.reset(name);focus=0}
 const draw=()=>{
  actions=[];texts=[]
  p.draw(W,H,nop)
  for(let i=0;i<texts.length;i++)for(const q of texts.slice(i+1)){
   const r=texts[i]
   const w=Math.min(r.right,q.right)-Math.max(r.left,q.left)
   assert(w<2||Math.abs(r.y-q.y)>(r.size+q.size)*.4,g.menu+' '+r.s+' / '+q.s+' at '+W+'x'+H)
  }
  count++
  return texts.map(q=>q.s)
 }
 const click=name=>{
  const q=texts.find(v=>v.s===name)
  assert(q,'Missing '+name+': '+texts.map(t=>t.s))
  const b=actions.find(b=>q.x>=b.x&&q.x<=b.x+b.w&&q.y>=b.y&&q.y<=b.y+b.h)
  assert(b,'No control for '+name)
  b.fn()
 }
 return {open,draw,click,p}
}
let decoded=0
globalThis.createImageBitmap=async blob=>{
 assert.equal(blob.type,'image/jpeg')
 decoded++
 return {width:400,height:225}
}
for(const [W,H] of [[1000,620],[1280,670],[1280,700],[1320,720],[1360,740],[1360,760],[1450,806],[1512,850],[1680,920],[1900,1008]]){
 const g=game(),{open,draw,click,p}=driver(g,W,H)
 open('phone')
 assert(draw().includes('Save at home'));click('Jobs');draw()
 assert.equal(g.crew.selected,0);p.key('ArrowDown');assert.equal(g.crew.selected,6)
 p.key('ArrowUp');assert.equal(g.crew.selected,0)
 for(const name of ['All','Story','Side','Gang','Races']){
  click(name);draw()
  for(let i=0;i<4;i++){p.scroll(1);draw()}
 }
 click('Gang');draw();click('Change ally');draw();click('Accept job')
 assert.equal(g.battle[1],(g.battle[0]+2)%factions.length)
 open('contacts');draw();click('Mina Voss');draw();click('Call');draw();click('Hang up')
 draw();click('Messages');draw();p.scroll(1);draw();click('Set waypoint')
 assert.equal(g.routed,'Mina Voss')
 assert(p.key('Escape'));draw()
 open('mail');draw();click('Mina Voss');draw();click('Call');draw()
 g.exp.feed[1].photo='cGhvdG8='
 open('feed');draw();await Promise.resolve()
 assert(draw().includes('On scene'))
 p.scroll(1);draw();p.scroll(-1);draw()
 open('money');draw();click('Find ATM');assert.deepEqual(g.waypoint,g.life.atm())
 open('properties');draw();click('Lark House');assert.equal(g.property,1)
 open('delivery');draw();click('Caleta Nib');draw();click('Cancel');assert(!g.delivered)
 draw();click('Caleta Nib');draw();click('Confirm delivery');assert.equal(g.delivered,'compact')
 g.exp.owned=[];open('delivery');draw()
 g.crew.select(0);open('jobs');draw();click('Accept job');assert.equal(g.job.id,0);assert(g.job.assigned)
 open('jobs');draw();click('End current job');draw();click('End job');assert(!g.job)
}
{
 const g=game(3),{open,draw,click,p}=driver(g,1450,806)
 assert.equal(phoneJobs(g).length,31)
 open('jobs')
 const list=draw()
 assert(list.includes('Running Lights'));assert(list.includes('White Water'))
 assert(list.includes('Locked'));assert(list.includes('Completed'));assert(list.includes('Available'))
 click('Set waypoint');assert.equal(g.waypoint.contact,3)
 open('jobs');draw();click('A Name in Salt');draw();click('Accept job');assert.equal(g.tracked,0)
 g.guide={step:7};open('jobs');draw();click('Set waypoint')
 assert.equal(g.guide.step,8);assert.equal(g.waypoint.contact,0)
 open('phone');draw();assert.equal(p.key('Escape'),false)
}
assert.equal(decoded,10,'decode each loaded photo once across page turns')
console.log('PASS '+count+' handset frames at 10 virtual viewport sizes, witness photos, job filters, confirmation, acceptance, routing, calls, chat, finance, delivery and property actions')

