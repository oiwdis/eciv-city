import assert from 'node:assert/strict'
import {crossingSpeed} from '../source/world.js'
for(const z of [-1,1])for(const sign of [-1,1]){
 const a={active:true,type:'sedan',speed:21,yaw:sign*Math.PI*.5,x:sign*30,z:z*396}
 const side={lane:0,flow:'z',x:0,speed:11}
 const g={cars:[a]}
 assert.equal(crossingSpeed(g,side,z*400,10,12),0)
 assert.equal(crossingSpeed(g,side,z*400,13,12),3*1.41)
 a.x*=-1
 assert.equal(crossingSpeed(g,side,z*400,10,12),12)
 Object.assign(side,{flow:'x',z:0})
 Object.assign(a,{x:z*396,z:sign*27,yaw:sign===1?0:Math.PI})
 assert.equal(crossingSpeed(g,side,z*400,10,12),0)
 a.active=false
 assert.equal(crossingSpeed(g,side,z*400,10,12),12)
}
console.log('PASS all four highway approaches, entering and departing traffic')
