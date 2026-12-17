// Deterministic addresses, adjacent treatments and the actual streamed light
// field, without page globals, a GPU, or a dependency on captured image colors.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from '../source/three.module.min.js'
import {makeCity} from '../source/city.js'
import {floorData} from '../source/fabric.js'
import {buildRoom} from '../source/rooms.js'
import {shell} from '../source/shell.js'

const stub=new Proxy(function(){return stub},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:stub,set:()=>true})
globalThis.document={createElement(){return {getContext(){return stub}}}}
const scene=new T.Scene()
const fallback=new T.Texture()
const map=makeCity(scene,{assets:{bark:fallback,barkN:fallback,stucco:fallback}})
const addresses=map.fabric.buildings
const plots=addresses.map(b=>[b.id,b.kind,b.hero,b.type,b.x,b.z,b.w,b.h,b.d])
// Hash of the layout alone from the previous photorealism build.
assert.equal(createHash('sha256').update(JSON.stringify(plots)).digest('hex'),
 '935979845bb15a007d5126ff69f3962622c8a9f2f72a935e255ee86559a14850')
let adjacent=0
for(const a of addresses){
 assert(a.visual.age>0&&a.visual.age<1)
 for(const b of addresses.slice(a.id+1)){
  if(a.visual.district!==b.visual.district)continue
  if(Math.hypot(a.x-b.x,a.z-b.z)>=(a.kind==='villa'?43:a.kind==='warehouse'?106:52))continue
  assert.notEqual(a.visual.style,b.visual.style)
  assert.notDeepEqual([a.visual.trim,a.visual.plaster],[b.visual.trim,b.visual.plaster])
  adjacent++
 }
}
assert.equal(adjacent,414)
for(const m of scene.children.filter(m=>m.geometry?.attributes.panelStart)){
 const {wallAge}=m.geometry.attributes
 assert.equal(wallAge.count,m.count)
 assert(wallAge.normalized)
}
const game={city:map,player:{x:0,y:0,z:0},weapon:0,t:2,night:0,weather:0,sun:new T.Vector3(.7,.7,.05),grade:3,assets:{}}
const kinds=['home','store','diner','bar','office','garage','villa','warehouse','hotel']
let total=0,apertures=0
for(const kind of kinds){
 const source=addresses.find(b=>b.hero===kind)||addresses.find(b=>b.type===kind&&!b.hero)
 for(const level of new Set([0,source.levels-1])){
  const info=floorData(source,level)
  const current=buildRoom(game,info,level)
  game.inside=null
  const removeShell=shell(game,info,level,current)
  current.update(0)
  const lights=current.root.children.filter(o=>o.isRectAreaLight)
  assert.equal(lights.length,2)
  const panes=current.root.children.find(m=>m.isInstancedMesh&&m.material.isMeshPhysicalMaterial)
  assert(!lights.some(l=>l.visible))
  if(panes)assert.equal(panes.material.transmission,0)
  game.inside={room:current}
  current.refreshLighting()
  for(const light of lights){
   assert(light.visible&&light.intensity>0)
   assert(light.position.y>0&&light.position.y<info.ceiling)
   assert(Math.abs(light.position.x)<info.w/2&&Math.abs(light.position.z)<info.d/2)
  }
  game.grade=1
  current.update(0)
  assert(!lights.some(l=>l.visible))
  game.grade=3
  const shader={uniforms:{},vertexShader:'',fragmentShader:''}
  current.root.getObjectByName('Room · box').material.onBeforeCompile(shader)
  const texture=shader.uniforms.roomField.value
  const transparent=current.root.children.find(m=>m.isInstancedMesh&&m.material.isMeshPhysicalMaterial)
  if(transparent){
   assert(transparent.material.transmission>0)
   game.grade=1
   current.refreshLighting()
   assert.equal(transparent.material.transmission,0)
   game.grade=3
   current.refreshLighting()
   assert(transparent.material.transmission>0)
   game.inside=null
   current.refreshLighting()
   assert.equal(transparent.material.transmission,0)
   assert(!lights.some(l=>l.visible))
   game.inside={room:current}
   current.refreshLighting()
  }
  game.sun.set(-.18,.38,.9)
  game.night=.92
  current.refreshLighting()
  assert(Math.abs(shader.uniforms.windowSun.value.w-.08)<1e-5)
  assert.equal(shader.uniforms.windowSun.value.y,.38)
  game.night=0
  const {width,height,data}=texture.image
  assert.equal(height,width+4)
  let maxLamp=0,maxAmbient=0,minVisibility=255,maxVisibility=0
  const profile=4*width*width
  for(let i=0;i<profile;i+=4){
   maxLamp=Math.max(maxLamp,data[i])
   maxAmbient=Math.max(maxAmbient,data[i+1])
   minVisibility=Math.min(minVisibility,data[i+2])
   maxVisibility=Math.max(maxVisibility,data[i+2])
  }
  assert(maxLamp>35&&minVisibility<179&&maxVisibility===255)
  if(['bar','home','diner'].includes(kind)&&level===0)assert(maxAmbient>65)
  let open=0
  for(let i=profile;i<data.length;i+=4)if(data[i+2]){
   assert(data[i]<data[i+1])
   open++
  }
  assert(open>0,'no captured window or door in '+kind+', floor '+level)
  apertures+=open
  let released=false
  texture.addEventListener('dispose',()=>{released=true})
  removeShell()
  current.dispose()
  assert(released)
  total++
 }
}
console.log('PASS fronts and streamed rooms',{plots:addresses.length,adjacent,floorsChecked:total,litProfileColumns:apertures})
