// Verify the release files through the same async loader used by the street.
// The test never evaluates a downloaded string or needs a network listener.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {setImmediate as settle} from 'node:timers/promises'
import * as T from '../source/three.module.min.js'
import {createLibrary} from '../source/library.js'
import {makeCity} from '../source/city.js'
import {buildRoom} from '../source/rooms.js'
import {floorData} from '../source/fabric.js'
import {texture,geometry} from '../source/scans.js'

const path=new URL('../site/packs/',import.meta.url)
const prefix='document.currentScript.dispatchEvent(new CustomEvent("pack",{detail:'
const payload=name=>{
 const data=fs.readFileSync(new URL(name,path),'utf8')
 assert(data.startsWith(prefix)&&data.endsWith('}));\n'))
 assert(data.length<20000000)
 return JSON.parse(data.slice(prefix.length,-5))
}
const packs=fs.readdirSync(path).filter(n=>n.startsWith('cc_'))
const decoded=new Map()
for(const n of packs.filter(n=>n.endsWith('meshopt.js'))){
 const mesh=geometry(payload(n))
 assert(mesh.index.count>0&&mesh.index.count%3===0)
 assert(Number.isFinite(mesh.boundingSphere.radius)&&mesh.boundingSphere.radius>0)
 const vertices=mesh.getAttribute('position').count
 for(const i of mesh.index.array)assert(i>=0&&i<vertices)
 decoded.set(n,mesh.index.count/3)
}
for(const id of ['coconut','fan','date']){
 const stem='cc_'+id
 assert(decoded.get(stem+'_low.meshopt.js')<decoded.get(stem+'.meshopt.js')/3)
}
for(const name of ['pbr_diff','pbr_nr']){
 const asset=texture(payload(name+'.ktx2.js'),true,false)
 assert.equal(asset.image.width,2048)
 assert.equal(asset.image.height,2048)
 assert.equal(asset.colorSpace,name==='pbr_diff'?T.SRGBColorSpace:T.NoColorSpace)
 assert.equal(asset.format,T.RGBA_S3TC_DXT5_Format)
 assert.equal(asset.mipmaps.length,12)
}
for(const n of ['grass','fern','sprig','flower','hedge']){
 const decoded=texture(payload('cc_'+n+'_diff.ktx2.js'),false,false)
 let cut=0,opaque=0
 for(let i=3;i<decoded.image.data.length;i+=4){
  if(decoded.image.data[i]<32)cut++
  if(decoded.image.data[i]>208)opaque++
 }
 assert(cut&&opaque,n+' should have a useful cutout mask on the fallback path')
}
const context=new Proxy(function(){return context},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:context,set:()=>true})
const requested=new Set()
let uploads=0
const gpu={bc:true,upload(t){
 assert(t.isCompressedTexture&&t.mipmaps.length>7)
 uploads++
}}
globalThis.document={
 createElement(name){
  return name==='script'?Object.assign(new EventTarget(),{remove(){}}):{getContext:()=>context}
 },
 head:{appendChild(s){
  assert(/^packs\/cc_[a-z_]+\.(meshopt|ktx2)\.js$/.test(s.src))
  const name=s.src.slice(6)
  assert(!requested.has(name),'duplicate upload '+name)
  requested.add(name)
  s.dispatchEvent(new CustomEvent('pack',{detail:payload(name)}))
  s.onload()
 }}
}
globalThis.requestAnimationFrame=fn=>fn()
try{
 const library=await createLibrary(gpu)
 assert(!requested.has('cc_barrel.meshopt.js'))
 const scene=new T.Scene()
 const city=makeCity(scene,{assets:{bark:new T.Texture(),barkN:new T.Texture()}},library)
 const links=city.fabric.props.filter(o=>['palm','bin'].includes(o.kind))
 assert(links.length>400)
 for(const o of links)for(const l of o.parts){
  assert(l.mesh.isInstancedMesh)
  assert(l.slot>=0&&l.slot<l.mesh.count)
 }
 assert(links.every(o=>o.parts.length>0))
 city.update(-413,82,1,0,0,2)
 await settle()
 assert(!requested.has('cc_barrel.meshopt.js'))
 const game={library,player:{x:0,y:0,z:0},weapon:0,t:1,lastShot:-5}
 // An unloaded room must not receive late subscribers to shared material packs.
 const bar=city.fabric.buildings.find(b=>b.hero==='bar')
 const old=buildRoom(game,floorData(bar,0))
 old.dispose()
 await settle()
 assert.equal(old.root.children.length,0)
 let released=0
 for(const [type,id] of [['home','couch'],['bar','stool'],['office','armchair']]){
  const raw=city.fabric.buildings.find(b=>b.hero===type||b.type===type)
  const room=buildRoom(game,floorData(raw,0))
  await settle()
  assert(room.root.getObjectByName('ECIV · '+id))
  const owned=room.root.children.filter(o=>o.name.startsWith('ECIV · '))
  const before=released
  for(const mesh of owned)mesh.addEventListener('dispose',()=>released++)
  room.dispose()
  assert.equal(released-before,owned.length)
 }
 city.update(96,421,3,0,0,2)
 await settle()
 city.update(96,421,4,0,0,2)
 for(const id of ['crate','barrel'])assert(scene.getObjectByName('ECIV · '+id)?.visible)
 assert.deepEqual([...requested].sort(),packs.sort())
 assert.equal(uploads,packs.length-decoded.size)
 console.log({localPacks:requested.size,geometry:decoded.size,textureUploads:uploads,linkedStreetProps:links.length,roomBatchesReleased:released})
}finally{
 delete globalThis.document
 delete globalThis.requestAnimationFrame
}
