// Offline snapshot invariants, independent of GPU availability.
import assert from 'node:assert/strict'
import * as T from '../source/three.module.min.js'
import {snapshot} from '../source/still-geometry.js'
import {MeshBVH,PhysicalCamera} from '../source/tracer-vendor.js'
import {renderPhoto} from '../source/tracer.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,16/9,.09,1200)
camera.position.set(0,1,5);camera.lookAt(0,1,0);camera.updateMatrixWorld()
const g={scene,camera,t:2,wet:0,night:0}
const plain=new T.MeshStandardMaterial({color:0x80d0ec}),cube=new T.BoxGeometry()
const boxes=new T.InstancedMesh(cube,plain,4),matrix=new T.Matrix4()
scene.add(boxes)
for(const [i,x,z] of [[0,-1,0],[1,1,0],[2,0,10],[3,0,180]]){
 boxes.setMatrixAt(i,matrix.makeTranslation(x,1,z))
 boxes.setColorAt(i,new T.Color(i===0?0xff0000:0x00ff00))
}
const hidden=new T.Mesh(cube,plain)
hidden.visible=false;scene.add(hidden)
const a=new T.DirectionalLight(),b=a.clone()
scene.add(a,b)
const capture=()=>snapshot(g,new PhysicalCamera().copy(camera,false),{},[])
const still=capture()
assert.equal(still.triangles,36,'visible instances and a nearby shadow caster retained')
assert.equal(still.lights.length,1,'cascades describe a single source')
assert.equal(still.geometry.attributes.color.getX(0),1)
assert.equal(still.geometry.attributes.color.getY(24),1)
assert.equal(still.geometry.attributes.position.count,72)
assert.equal(cube.attributes.position.count,24,'game geometry is unchanged')
assert(!hidden.visible)
const tree=new MeshBVH(still.geometry)
const hit=tree.raycastFirst(new T.Ray(new T.Vector3(-1,1,5),new T.Vector3(0,0,-1)))
assert.equal(hit.distance,4.5,'the baked geometry can be intersected')
const glass=new T.BoxGeometry()
glass.setAttribute('cityTile',new T.InstancedBufferAttribute(new Float32Array([64,1,1,1]),4))
glass.setAttribute('panelStart',new T.InstancedBufferAttribute(new Float32Array([1]),1))
const pane=new T.InstancedMesh(glass,plain,1)
scene.add(pane)
const mask=new Uint8Array([0,0])
g.city={fabric:{uniforms:{paneMask:{value:{image:{data:mask}}}}}}
assert.equal(capture().triangles,48,'intact glass retained')
mask[1]=128
assert.equal(capture().triangles,36,'shattered glass skipped')
boxes.visible=false
const rig=new T.PlaneGeometry(),bone=new T.Bone()
rig.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(16),4))
rig.setAttribute('skinWeight',new T.Float32BufferAttribute([1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],4))
const actor=new T.SkinnedMesh(rig,plain)
actor.add(bone);actor.bind(new T.Skeleton([bone]))
scene.add(actor);bone.position.x=.625
const shot=capture()
assert.equal(shot.triangles,2)
assert.equal(shot.geometry.attributes.position.getX(0),.125,'posed vertices frozen')
assert.equal(rig.attributes.position.getX(0),-.5,'bind pose unchanged')
assert.equal(shot.geometry.attributes.normal.getZ(0),1)
await assert.rejects(renderPhoto(g),/WebGL2/)
console.log('Photo snapshot • instances, shadows, glass masks, BVH, skinning and fallback passed')
