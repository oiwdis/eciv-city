import assert from 'node:assert/strict'
import {makeChart} from '../source/chart.js'
import {districts} from '../source/atlas.js'
import {factions} from '../source/afterlight.js'
import {branches} from '../source/banks.js'
import {makeCrew} from '../source/crew.js'

// Run the shipping chart's paint and input callbacks in virtual coordinates.
// Capture the real hit regions and verify them before any browser screenshots.
const none=()=>{}
let created=0
const c=new Proxy({},{get:()=>none})
globalThis.document={createElement:()=>{created++;return {getContext:()=>c}}}
const trials=[[1280,800],[1440,900],[1710,985],[1920,1080],[2560,1440],[3840,2160]]
let pages=0
for(const [width,height] of trials)for(const ratio of [.8,1,1.3]){
 const unit=Math.min(height/806,width/1300)*ratio,W=width/unit,H=height/unit
 const icons=[],labels=[],regions=[]
 const valid=(k,x,y,w,h)=>{
  assert([x,y,w,h].every(Number.isFinite),k+' invalid extent')
  assert(w>0&&h>0&&x>=-.01&&x+w<W+.01&&y>=-.01&&y+h<H+.01,k+' outside '+W+' x '+H+' at '+[x,y,w,h])
 }
 const zone=(x,y,w,h,fn)=>{
  valid('button',x,y,w,h)
  const obj={x,y,w,h,fn}
  if(w<W*.4)for(const q of regions){
   if(q.w>=W*.4)continue
   const overlap=(a,t,b,s)=>Math.min(a+t,b+s)-Math.max(a,b)
   assert(overlap(x,w,q.x,q.w)<.01||overlap(y,h,q.y,q.h)<.01,'overlapping controls at '+[x,y,w,h]+' and '+[q.x,q.y,q.w,q.h])
  }
  regions.push(obj)
  return false
 }
 const txt=(s,x,y)=>labels.push({s,x,y})
 let drag,end
 const tools={c,txt,hit:zone,zone,fit:txt,caps:none,dot:none,stroke:none,path:none,box:none,
  drag(fn,finish){drag=fn;end=finish},
  btn(x,y,w,h,label,fn){zone(x,y,w,h,fn);txt(label,x+w/2,y+h/2)},
  icon(name,x,y,size){valid(name,x-size/2,y-size/2,size,size);icons.push({name,x,y})}}
 const point=(name,x,z,symbol,id)=>({name,x,z,symbol,id})
 const den=point('Palisade',-1090,-1100,'◆'),job=point('First chapter',-411,179,'A')
 const places=[point('Pearl',-945,-298,'H','pearl'),point('Dealer',812,-115,'D','dealer')]
 const g={menu:'map',player:{x:-390,z:151},t:1,yaw:0,sound:{fx:none},city:{},actions:{ticket:{x:-430,z:95}},
  progress:6,completed:[0,1,2,3,4,5],cars:[{type:'plane',x:1000,z:-555,damage:0,active:true}],people:[],
  exp:{homes:{},afterlight:{owners:[0,1,2,3,4]}},life:{icons:places,travel:i=>arrived=i},
  makeContact:(id,x,z)=>({x,z,hp:100,active:true}),solid:()=>false,banks:{},saga:{route:()=>null,icons:()=>[den,job]}}
 g.crew=makeCrew(g,branches)
 const chart=makeChart(g,tools),key=chart.key
 let arrived=-1
 const refresh=()=>{
  icons.length=labels.length=regions.length=0
  chart.page(W,H,none);pages++
 }
 const click=(x,y)=>{
  const r=regions.findLast(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h)
  assert(r,'No action at '+[x,y]);r.fn(x,y)
 }
 const label=(s)=>{const q=labels.findLast(a=>a.s===s);assert(q,'Missing '+s);click(q.x,q.y)}
 chart.reset();refresh()
 for(const d of districts)assert.equal(labels.filter(q=>q.s===d.name).length,2,d.name+' must be on both the chart and the list')
 for(const name of ['bank','check','afterlight','job','race','wheel','plane','home','property','hideout']){
  assert(icons.some(q=>q.name===name&&q.y>Math.max(65,Math.min(H*.103,90))&&q.y<H-58),name+' missing on chart')
 }
 const bank=icons.find(q=>q.name==='bank'&&q.y<H-58)
 click(bank.x,bank.y);assert(branches.some(b=>b.name===g.waypoint.label))
 refresh();label('Clear route');assert.equal(g.waypoint,null)
 const surface=regions.find(r=>r.w>W*.4)
 const px=surface.x+surface.w/2,py=surface.y+surface.h/2-15
 surface.fn(px,py);drag(px+1,py+2);end()
 assert.deepEqual([g.waypoint.x,g.waypoint.z],[0,0])
 label('Clear route');surface.fn(px,py);drag(px+90,py-40);end()
 assert.equal(g.waypoint,null,'A drag must not also place a pin')
 key('KeyE');assert(g.waypoint.x<0&&g.waypoint.z>0)
 label('Clear route');chart.reset();refresh()
 for(const [i,d] of districts.entries()){
  label(d.name);refresh();label('Set waypoint')
  assert.deepEqual([g.waypoint.x,g.waypoint.z],[d.x,d.z])
  key('KeyF');assert.equal(arrived,i)
  chart.reset();refresh()
 }
 for(const [name,glyph] of [['Jobs','job'],['Shops','bank'],['Homes','home'],['Vehicles','plane'],['Crews','hideout']]){
  label(name);refresh()
  const marks=icons.filter(q=>q.y>Math.max(65,Math.min(H*.103,90))&&q.y<H-58)
  assert(marks.some(q=>q.name===glyph))
  if(name!=='Shops')assert(!marks.some(q=>q.name==='bank'))
  if(name!=='Crews')assert(!marks.some(q=>q.name==='hideout'))
 }
 label('All');label('Territory');refresh()
 for(const crew of factions)assert(labels.some(a=>a.s===crew.name&&a.x>W*.73))
 g.exp.afterlight.owners[3]=4;g.colorblind=true;refresh()
 assert(!labels.some(a=>a.s===factions[3].name&&a.x>W*.73),'Former crew remains in the directory')
 label('Jobs');refresh()
 key('BracketRight');refresh();key('KeyE');assert.equal(g.waypoint.contact,0)
 key('BracketRight');refresh();key('KeyE');assert.equal(g.waypoint.contact,1)
 key('KeyC');key('KeyE');assert.equal(g.waypoint.x,g.player.x)
 key('KeyD');key('KeyE');assert(g.waypoint.x>g.player.x)
 key('KeyT');key('KeyR');refresh()
 for(let i=0;i<7;i++){key('Equal');refresh()}
 for(let i=0;i<7;i++){key('Minus');refresh()}
 g.guide={step:6}
 refresh();label('Set route to Lio');assert.equal(g.guide.step,7)
 g.panel=t=>g.menu=t;refresh();label('Open Jobs');assert.equal(g.menu,'jobs')
 g.stars=3;g.last={x:-391,z:95};g.radius=55
 chart.draw(20,30,202,132)
 assert.equal(key('Escape'),false)
}
assert.equal(created,trials.length*3,'One base raster per chart, shared by GPS and minimap')
console.log('PASS',pages,'map layouts. Six viewport sizes at three UI scales, collision-free controls, nine destinations, tutorial, marker filters, keyboard positioning and changed crew ownership.')
