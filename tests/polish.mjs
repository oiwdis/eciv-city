import assert from 'node:assert/strict'
import {Vector3} from '../source/three.module.min.js'
import {trimBoom} from '../source/boom.js'
import {footSurface} from '../source/ground.js'
import {Sound} from '../source/audio.js'
import {cycles} from '../source/cycles.js'
import {human} from '../source/models.js'

const from=new Vector3(0,1.6,0)
for(const distance of [.21,.5,1.3,3.11,5.35]){
 const to=new Vector3(.7,1.5,6)
 trimBoom(from,to,(x,z,r)=>Math.abs(z-distance)<.006+r,.22,2.8)
 assert(to.z<distance&&to.z>distance-.28,'camera crossed a thin wall or stopped too early')
}
const up=trimBoom(from,new Vector3(0,8,3),()=>false,.25,2.73)
assert(up.y<=2.73&&up.y>2.57)
const aim=trimBoom(from,new Vector3(.7,1.61,0),(x,z,r)=>x+r>=.344,.25,2.7)
assert(aim.x>0&&aim.x<.215)
const rig=human(20,1,'player')
for(let j=0;j<180;j++){
 rig.position.z-=6.42/120
 rig.userData.pose('run',j/120,0,1,1/120,6.42)
}
const clock=rig.userData.gait,phase=clock.phase
for(let j=0;j<74;j++){
 rig.position.z-=6.42/120
 rig.userData.pose('run',j/120,0,1,1/120,6.42)
}
const rate=(clock.phase-phase+1)%1
assert(Math.min(rate,1-rate)<.005,'a full stride should take 74 capture frames')
assert.notDeepEqual(cycles[2],cycles[3])
const engine=new Sound()
const rows=[[-460,280,null,0,'sand'],[-420,155,null,0,'boards'],[-200,150,null,.67,'wet'],[-250,150,null,0,'grass'],[-61,252,{a:{type:'garage'}},0,'stone'],[-61,252,{a:{type:'shop'}},0,'tile']]
assert.equal(footSurface(-447,27,null,0),'boards')
const signatures=new Set()
let events=[]
const param=()=>({setValueAtTime:v=>events.push(Math.round(v)),exponentialRampToValueAtTime(){}})
engine.c={state:'running',currentTime:0,createBufferSource:()=>({}),createOscillator:()=>({frequency:param()}),createBiquadFilter:()=>({frequency:param(),Q:{},connect(){}})}
engine._play=()=>{}
engine.bank={air:{clip:{}}}
for(const [x,z,room,wet,kind] of rows){
 assert.equal(footSurface(x,z,room,wet),kind)
 engine.c.currentTime++
 events=[]
 engine.fx('step',1,kind)
 assert(events.length>=2)
 signatures.add(events.join(','))
}
assert.equal(signatures.size,6)
console.log('PASS thin camera obstructions, shoulder, ceiling, sprint cadence and six surface step envelopes')

import {rasterSize,shadowTick} from '../source/light.js'
for(const [i,w] of [1080,1280,1344,1512].entries()){
 assert.deepEqual(rasterSize(i,1440,900,2),[w,Math.floor(w*5/8)])
 assert.equal(rasterSize(i,1440,900,2,1.25)[0],Math.floor(w*1.25))
}
assert.deepEqual(rasterSize(3,1920,1080,1),[1920,1080])
console.log('PASS desktop preset sizes, full HD review and manual scale')

for(const grade of [2,3]){
 const counts=[0,0,0,0]
 for(let tick=0;tick<168;tick++){
  const active=counts.map((_,i)=>shadowTick(tick,grade,i))
  assert(active.filter(Boolean).length<=(grade===2?1:2))
  active.forEach((yes,i)=>{if(yes)counts[i]++})
 }
 assert.deepEqual(counts,grade===2?[84,28,14,7]:[168,42,14,6])
}
console.log('PASS all four cascades refreshed on staggered frames')
