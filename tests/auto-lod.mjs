import * as T from '../source/three.module.min.js'
import {vehicle} from '../source/models.js'
import {makeAuto} from '../source/auto.js'
import assert from 'node:assert/strict'
const g={damage:{hit(h){if(h.pane){h.pane.broken=true;h.pane.shatter()}},clear(){}}}
const a=makeAuto(g)
let total=0
for(const type of ['sport','van','compact','sedan','cruiser','pickup']){
 const model=vehicle(type),parts=model.userData.parts,c={model,type}
 const before=parts.far.geometry.index.array.slice()
 a.crash(c,32)
 for(const spec of parts.panes){
  assert(spec.far)
  const f=spec.far
  assert.equal(new Set(f.mesh.geometry.index.array.slice(f.start,f.end)).size,1)
  total++
 }
 a.reset(c)
 assert.deepEqual(parts.far.geometry.index.array,before)
}
console.log(total,'LOD windows restored')

if(total!==32)throw Error('LOD regression')
