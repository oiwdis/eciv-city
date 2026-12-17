// Load the exact release payloads. Decode the JSON event argument without
// executing the classic-script wrapper or using any remote resources.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {human,vehicle} from '../source/models.js'
import {loadAvatars,avatarWeather} from '../source/avatars.js'
import {Vector3} from '../source/three.module.min.js'
const names=new Set()
const sheets=new Set()
const sample=name=>{
 const s=fs.readFileSync(new URL('../site/'+name,import.meta.url),'utf8')
 const prefix='document.currentScript.dispatchEvent(new CustomEvent("pack",{detail:'
 assert(s.startsWith(prefix)&&s.endsWith('}));\n'))
 assert(s.length<20000000)
 const a=JSON.parse(s.slice(prefix.length,-5))
 if(typeof a==='string'){
  assert.match(name,/portrait-[012]\.ktx2\.js$/)
  const b=Buffer.from(a,'base64')
  assert.equal(b.toString('hex',0,12),'ab4b5458203230bb0d0a1a0a')
  assert.equal(b.readUInt32LE(20),2048)
  assert.equal(b.readUInt32LE(24),2048)
  sheets.add(name)
 }else if(a.name)names.add(a.name)
 else {
  assert.equal(Object.keys(a).length,15)
  for(const item of Object.values(a)){
   const bytes=Buffer.from(item.data,'base64')
   assert(bytes.length>0&&bytes.length%64===0)
   assert(Math.abs(bytes.length/64-20*item.seconds)<.51)
  }
 }
 return a
}
const script=()=>Object.assign(new EventTarget(),{remove(){}})
globalThis.document={createElement:script,head:{appendChild(s){
 s.dispatchEvent(new CustomEvent('pack',{detail:sample(s.src)}))
 s.onload()
}}}
globalThis.requestAnimationFrame=f=>f()
let count=0
try{
 await loadAvatars({bc:true,upload(t){
  count++
  assert(t.isCompressedTexture&&t.image.width<=2048)
  assert(t.mipmaps.length>=10)
 }})
}finally{
 delete globalThis.document
 delete globalThis.requestAnimationFrame
}
assert.equal(names.size,27)
assert.equal(sheets.size,3)
assert.equal(count,54+sheets.size)
const pos=new Vector3(),seen=new Set()
let total=0,far=0,maxPalmGap=0
for(let i=0;i<27;i++){
 const role=i===0?'player':i<4?'cop':i<7?'rival':'civilian'
 const root=human(i,0,role),d=root.userData,{rig:r}=d
 d.changeSkin(i)
 const geo=r.mesh.geometry,a=geo.attributes
 assert.equal(r.joints.length,21)
 assert.equal(d.avatar,i)
 assert.equal(a.position.count,a.skinIndex.count)
 assert(Math.max(...geo.index.array)<a.position.count)
 seen.add(geo)
 total+=geo.index.count/3
 if(i){
  const lod=r.far.geometry
  assert(lod.index.count<geo.index.count*.27)
  assert.equal(lod.attributes.position,a.position)
  assert(Math.max(...lod.index.array)<a.position.count)
  far+=lod.index.count/3
 }
 for(let v=0;v<a.position.count;v++){
  let sum=0
  for(let k=0;k<4;k++){
   assert(a.skinIndex.array[v*4+k]<r.joints.length)
   sum+=a.skinWeight.array[v*4+k]
  }
  assert.equal(sum,255)
 }
 d.bag=i%3===1;d.smoke=i%3===2
 d.focus={x:.8,y:0,z:-1}
 for(const action of ['idle','walk','run','talk','phone','stretch','sit','crouch','drive','idle','pull','hit','fall']){
  for(let k=0;k<13;k++){
   const speed=action==='walk'?1.45:action==='run'?5.2:0
   root.position.z-=speed*.02
   d.pose(action,k*.02,0,1,.02,speed)
   root.updateMatrixWorld(true)
   for(const joint of r.joints)assert(Math.abs(joint.quaternion.length()-1)<1e-4)
  }
  for(let j=0;j<a.position.count;j+=43){
   r.mesh.getVertexPosition(j,pos)
   assert(Number.isFinite(pos.length())&&pos.length()<2.58)
  }
 }
}
assert.equal(seen.size,27)
// A repeated base model should maintain the same styling through LOD and
// pose transitions while retaining individual build and pigmentation.
const styles=new Set(),shape=new Set(),skins=new Set()
for(let index=0;index<10;index++){
 const npc=human(1+index*2,0,'civilian'),d=npc.userData
 d.changeSkin(10)
 const {mesh,far}=d.rig
 assert.equal(mesh.material,far.material)
 const shader={uniforms:{},vertexShader:'',fragmentShader:''}
 mesh.material.onBeforeCompile(shader)
 styles.add(d.variant)
 shape.add(mesh.scale.toArray().join(','))
 skins.add(shader.uniforms.appearance.value.x)
 const material=mesh.material
 d.changeSkin(12);d.changeSkin(10)
 assert.equal(mesh.material,material)
 assert.equal(shader.uniforms.faceSheet.value.image.width,2048)
}
assert(styles.size>=6&&shape.size>=6&&skins.size>=4)
for(const index of [0,1]){
 const npc=human(index,0,'civilian'),d=npc.userData
 const {eye,gaze,head}=d.rig
 let closed=0,open=0,held=0,rapid=0,prev=0
 for(let tick=0;tick<330;tick++){
  d.pose('idle',tick/60,0,1,1/60,0)
  if(eye.scale.y<0)closed++
  if(eye.scale.y>.9)open++
  const current=gaze[0].rotation.y
  if(Math.abs(current-prev)<.0001)held++
  if(Math.abs(current-prev)>.006)rapid++
  prev=current
  assert.equal(current,gaze[1].rotation.y)
 }
 console.log({index,closed,open,held,rapid})
 assert(closed>=2&&open>=256&&held>120&&rapid>=3)
 d.focus={x:-1,y:0,z:-1,height:1.65}
 for(let tick=0;tick<45;tick++)d.pose('idle',tick/60,0,1,1/60,0)
 assert(head.rotation.y>.4&&gaze[0].rotation.y>.1)
}
console.log('PASS portrait sheets, eye fixations, blinks, attention, stable wardrobe and variant counts',styles.size,shape.size,skins.size)
avatarWeather(1)
for(const type of ['sedan','van','compact','pickup','cruiser','sport']){
 const v=vehicle(type),p=v.userData.parts
 p.passenger=true
 for(const steer of [-.9,0,.9]){
  v.userData.drive(2+steer,3,steer,0,0,false,.13,1,2)
  v.updateMatrixWorld(true)
  const {driver,passenger,steering}=p.interior
  assert.equal(driver.figure.userData.avatar,0)
  assert(passenger.figure.userData.avatar>0)
  for(const limb of driver.figure.userData.rig.limbs){
   const goal=steering.localToWorld(new Vector3(limb.s*.143,.070,.025))
   const palm=limb.hand.localToWorld(new Vector3(0,-.045,0))
   maxPalmGap=Math.max(maxPalmGap,palm.distanceTo(goal))
  }
 }
 v.userData.drive(4,0,0,0,0,false,0,0,0)
 assert(!p.farDriver.visible&&!p.interior.driver.visible)
}
console.log({adults:names.size,mipChains:count,totalTriangles:total,distantTriangles:far,maxPalmGap})
assert(maxPalmGap<.1)
