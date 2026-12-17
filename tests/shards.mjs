// Development-only effects and persistence regressions. The packaged game
// contains neither the test fixture nor a switch to launch it.
import assert from 'node:assert/strict'
import * as T from '../source/three.module.min.js'
import {makeFabric} from '../source/fabric.js'
import {makeDamage} from '../source/damage.js'
import {makeAuto} from '../source/auto.js'
import {vehicle} from '../source/models.js'
const stub=new Proxy(function(){return stub},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:stub,set:()=>true})
globalThis.document={createElement(){return {getContext(){return stub}}}}
const V=T.Vector3
const scene=new T.Scene(),fabric=makeFabric()
const b=fabric.begin(0,0,16,12,10,'block',0,2)
fabric.add({tile:[11,2,1,1]},0,2,0,16,4,12,11)
fabric.end()
fabric.add({tile:[64,1,1,1]},5,1.6,11,1.1,2.5,.05,64)
fabric.finish()
const glass=fabric.faces.find(f=>f.block===b&&f.nz===1),shelter=fabric.faces.find(f=>!f.block)
const g={grade:1,scene,camera:new T.PerspectiveCamera(),city:{fabric},player:{x:0,y:0,z:9},space:{loaded:null},cars:[],sounds:[],sound:{fx(name){g.sounds.push(name)}},fx:{count:0,burst(){this.count++}}}
const d=g.damage=makeDamage(g),auto=g.auto=makeAuto(g)
const tick=(n=1)=>{for(let i=0;i<n;i++)d.update(1/60)}
let count=0
const pass=(name,test)=>{test();count++;console.log('PASS',name)}
const fire=(p,id,force=false)=>d.hit({material:'glass',pane:p,point:p.center.clone(),normal:p.normal.clone()},force,id)
const at=i=>fabric.pane(glass,i,0)
const code=p=>fabric.uniforms.paneMask.value.image.data[p.id]
const thin=(id,x=0,z=6)=>({id,normal:new V(0,0,1),center:new V(x,1.5,z),width:2,height:2.5,shatter(){this.hidden=true}})
pass('separate cracked cells and an opening visible from both sides',()=>{
 const a=at(0),b=at(1)
 assert.equal(fire(a,2),'crack');assert.equal(fire(b,2),'crack')
 assert.equal(d.stats().marks,2)
 const seed=code(a)
 assert.equal(fire(a,2),'shatter')
 assert.equal(d.stats().marks,1)
 assert.equal(code(a),seed|128);assert(!b.broken);assert.equal(b.hits,1)
 assert.equal(fire(a,2),'open')
 tick()
 assert(d.stats().simulating>0&&d.stats().rims>0&&d.stats().shards>0)
 assert.deepEqual(g.sounds,['crack','crack','glass'])
})
pass('settle then fade while leaving a jagged frame',()=>{
 tick(195)
 const n=d.stats()
 assert.equal(n.shards,n.resting);assert(n.resting>0);assert.equal(n.simulating,0)
 tick(1400)
 assert.equal(d.stats().shards,0)
 assert.equal(d.stats().rims,n.rims)
})
pass('contact strength, forced impacts and prop faces',()=>{
 const p=at(2)
 assert.equal(fire(p,0),'crack');assert.equal(fire(p,0),'crack');assert.equal(fire(p,0),'shatter')
 assert.equal(fire(at(3),1),'shatter')
 assert.equal(fire(at(4),4),'shatter')
 assert.equal(fire(at(5),2,true),'shatter')
 const pane=fabric.pane(shelter,0,0)
 fire(pane,4)
 assert(fabric.faces.filter(f=>!f.block).every(f=>fabric.pane(f,0,0).broken))
})
pass('no physics for far-away glass, active floor eviction guard, restored light bit',()=>{
 const p=at(6),seed=code(p)
 g.player.x=205
 g.space.loaded={b,a:{y:.09,ceiling:4},room:{}}
 tick(65);assert.equal(d.stats().shards,0)
 const emissions=g.fx.count
 assert.equal(fire(p,4),'shatter')
 assert.equal(g.fx.count,emissions)
 tick(65)
 assert(d.stats().shards===0&&d.stats().simulating===0)
 assert.equal(code(p),seed|128)
 assert(at(0).broken)
 g.space.loaded=null
 tick(65)
 assert.equal(code(p),seed)
 assert(!at(6).broken&&!at(0).broken&&!at(1).hits)
 assert(fabric.pane(shelter,0,0).broken)
 assert.equal(d.stats().marks,0)
 g.player.x=0
})
pass('partition reload restores the crack, then the missing pane',()=>{
 const fresh=()=>{
  const p=thin('room/0/0/1')
  p.parent=new T.Group();scene.add(p.parent)
  d.restore(p)
  return p
 }
 const clear=p=>{d.clear(p.parent);scene.remove(p.parent)}
 const first=fresh()
 fire(first,2);tick()
 clear(first);assert.equal(d.stats().marks,0)
 const next=fresh()
 assert.equal(d.stats().marks,1);assert.equal(next.hits,1)
 fire(next,2);tick()
 assert(next.broken&&next.hidden);assert(!d.stats().marks)
 clear(next)
 const last=fresh()
 assert(last.broken&&last.hidden)
 clear(last)
})
pass('fractures follow a sliding door through motion and a room reload',()=>{
 const mesh=scene.children.find(o=>o.geometry?.attributes?.sliceUV)
 const markX=()=>{tick();assert.equal(mesh.count,1);return mesh.instanceMatrix.array[12]}
 const root=new T.Group()
 scene.add(root);root.position.set(3,0,-1)
 const fresh=x=>{
  const p={...thin('room/0/0/3',x),sliding:true,parent:root}
  d.restore(p)
  return p
 }
 const open=fresh(1.4)
 fire(open,2)
 assert(Math.abs(markX()-1.4)<1e-5)
 open.center.x=.4;assert(Math.abs(markX()-.4)<1e-5)
 d.clear(root)
 const closed=fresh(0)
 assert(Math.abs(markX())<1e-5)
 assert.equal(fire(closed,2),'shatter')
 d.clear(root);scene.remove(root)
})
pass('vehicle debris sticks to hinged frame and clears on pool reuse',()=>{
 const model=vehicle('sedan'),car={active:true,model,x:0,y:0,z:10,yaw:0,speed:0,damage:0}
 scene.add(model);model.position.set(0,0,10);g.cars.push(car)
 const p=model.userData.parts.panes[0],n=d.stats().rims
 auto.breakPane(car,p);tick()
 assert(p.state.broken&&d.stats().rims>n)
 auto.reset(car);tick()
 assert.equal(d.stats().rims,n);assert.equal(p.state,null)
})
pass('nearby explosion affects façade, divider, pier and local car only',()=>{
 const p=thin('pier',-.6,10),other=thin('far',52,31),wall=thin('room/0/0/2',.2,4)
 g.pier={panes:[p,other]}
 g.space.loaded={b,a:{y:.086,ceiling:4},room:{panes:[wall]}}
 const count=d.blast({x:0,y:0,z:9},5.6)
 assert(count>4)
 assert(wall.broken&&p.broken&&!other.broken)
 assert(at(3).broken&&!at(0).broken)
 assert(g.cars[0].model.userData.parts.panes.some(p=>p.state?.broken))
 tick()
})
pass('chained breaks use one bounded batch and reuse its buffers',()=>{
 const mesh=scene.children.find(o=>o.geometry?.attributes?.corner)
 assert(mesh)
 const vertexData=mesh.geometry.attributes.position.array,total=scene.children.length
 let peak=0
 for(let k=0;k<64;k++){
  fire(thin('blast-'+k),4)
  tick()
  const s=d.stats()
  peak=Math.max(s.shards,peak)
  assert(s.shards<=s.capacity&&s.rims<=s.rimCapacity)
  assert(s.simulating<=s.capacity)
  assert.equal(mesh.geometry.attributes.position.array,vertexData)
  assert.equal(scene.children.length,total)
  assert(mesh.geometry.drawRange.count<=(s.capacity+s.rimCapacity)*3)
 }
 assert.equal(peak,d.stats().capacity)
 assert(vertexData.every(Number.isFinite))
 tick(1700)
 assert(!d.stats().shards)
})
console.log('PASS',count,'glass physics and lifetime scenarios')
