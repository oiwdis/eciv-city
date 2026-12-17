import {newRamps,roadUnder,parcel,roadAt} from './atlas.js'
import {ramps} from './jobs.js'
import {onPier} from './wheel.js'
const {abs,round,min}=Math
const allRamps=[...ramps,...newRamps]
export function slope(x,z){
 for(const [rx,rz] of allRamps)if(abs(rx-x)<2.5&&abs(rz-z)<5)return .23*(rz+5-z)
 return 0
}
export function pavement(x,z){
 if(x< -428||x>435||z< -435||z>435)return roadUnder(x,z)&&!roadUnder(x,z,9)?.057:0
 const curb=min(abs(x-100*round(x/100)),abs(z-100*round(z/100)))
 return curb>9||abs(x)>409||abs(z)>409?.066:0
}
export function street(x,z){
 return slope(x,z)||pavement(x,z)||(onPier(x,z)?.134:0)
}
// First flight of the shared building core, aligned to the 27.3 cm modeled treads.
export function stairField(a,spot){
 const nose=spot.z-.68
 return (x,z)=>{
  const u=nose-a.local({x,z}).z
  return a.y+(u>0?.186+.143*min(10,Math.floor(u/.273)):0)
 }
}

export function footSurface(x,z,inside,wet){
 if(inside&&!inside.roof){
  const type=inside.a.type
  if(type==='villa'||type==='apartment'||type==='bar')return 'boards'
  return type==='garage'||type==='warehouse'?'stone':'tile'
 }
 if(onPier(x,z)||x< -414&&x>=-428&&abs(z)<400)return 'boards'
 if(x< -480||x>435||abs(z)>435){
  if(roadUnder(x,z))return roadAt(x,z).road[4]==='dirt'?'sand':wet>.32?'wet':'stone'
  const p=parcel(x,z)?.[4]
  return p==='dock'?'boards':['country','keys','swamp','suburbs'].includes(p)?'grass':wet>.32?'wet':'stone'
 }
 if(x< -428)return 'sand'
 if(x< -160&&x> -380&&abs(x-100*round(x/100))>13&&abs(z-100*round(z/100))>13)return 'grass'
 return wet>.32?'wet':'stone'
}
