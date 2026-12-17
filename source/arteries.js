import {roads,parcel,junctions,newRamps,neighbors,signalAt,districtAt} from './atlas.js'
const {PI,abs,max,min,sin,cos,hypot}=Math
const iron=0x424b50,alloy=0xababaa,ivory=0xf1eed5,amber=0xffb342,white=0xffffff
const outside=(x,z)=>abs(x)>400||abs(z)>400
export function arteries(api){
 const {box,solid,beam,light}=api
 // Each span owns one 82 m carriageway. The junction cap belongs to
 // its graph node, keeping every crossing coplanar without overlaps.
 for(const {x,z} of junctions)if(outside(x,z)){
  box(x,-.32,z,18,.64,18,white,1,8)
  const adjacent=neighbors(x,z)
  for(const s of [-1,1]){
   if(!adjacent.some(q=>q.x===x+100*s))box(x+s*9.9,-.262,z,1.8,.64,18,0xb9b5ae,2,2)
   if(!adjacent.some(q=>q.z===z+100*s))box(x,-.262,z+s*9.9,18,.64,1.8,0xb9b5ae,2,2)
  }
  // Continue the rail over two-way graph joints in open water. Leave
  // junction mouths open only when a road actually connects on that side.
  for(const vertical of [true,false])for(const s of [-1,1]){
   if(adjacent.filter(q=>vertical?q.x===x:q.z===z).length<2)continue
   if(adjacent.some(q=>vertical?q.x===x+100*s:q.z===z+100*s))continue
   const a=vertical?x+s*9.91:x,b=vertical?z:z+s*9.91
   if(parcel(a,b))continue
   box(a,.36,b,vertical?.41:18,.72,vertical?18:.41,0x8a9296,2,2)
   for(const y of [.764,1.09])box(a,y,b,vertical?.143:18,.098,vertical?18:.143,alloy)
   for(let i=-8.5;i<=8.5;i+=3)box(vertical?a:a+i,.935,vertical?b+i:b,.092,.38,.092,iron,0,0,true)
   solid(a,b,vertical?.45:18,vertical?18:.45,1.13)
  }
  for(const side of [-1,1])for(const dir of [-1,1]){
   box(x+side*9.9,-.262,z+dir*9.9,1.8,.64,1.8,0xc9c5be,2,2)
  }
 }
 for(const [x,z,u,v,kind] of roads){
  if(kind==='core')continue
  const cx=(x+u)*.5,cz=(z+v)*.5,vertical=x===u
  const express=kind==='highway',dirt=kind==='dirt'
  const crossing=!parcel(cx,cz)||kind==='bridge'||kind==='causeway'
  const urban=['suburbs','rough','airport','port'].includes(districtAt(cx,cz).id)
  function point(a,h,b){return vertical?[cx+a,h,cz+b]:[cx+b,h,cz+a]}
  function piece(a,h,b,w,height,d,c,id=0,tile=0,detail=false){
   box(...point(a,h,b),vertical?w:d,height,vertical?d:w,c,id,tile,detail)
  }
  piece(0,-.258,0,18,.516,82,dirt?0xc59a6b:express?0xe3e6ec:white,dirt?3:1,8)
  for(const side of [-1,1]){
   const signal=signalAt(side===1?u:x,side===1?v:z)
   if(dirt){
    for(let j=-3;j<=3;j++){
     const shift=sin(j*.97+x*.2+z*1.72)*.14
     for(const w of [2.17,3.87])piece(w*side+shift,.003,j*11.58,.38,.006,11.6,0x95704d,3,3,true)
    }
   }else{
    piece(.156*side,.005,0,.116,.01,signal||urban?72:82,0xf8b645,19,3)
    piece(7.53*side,.005,0,.131,.01,81.8,ivory,19,4)
    if(!crossing||express)for(let i=-4;i<=4;i++)piece(side*3.79,.007,i*7.6,.139,.013,3.61,ivory,19,4,true)
   }
   if(signal){
    piece(side*4.47*(vertical?1:-1),.009,side*35.47,7.08,.014,.41,ivory,19,4,true)
    for(let i=-8;i<=8;i++)piece(i*.955,.009,side*38.4,.51,.014,3.25,ivory,19,4,true)
   }
   piece(side*9.9,-.273,0,1.8,.66,82,crossing?0x7c827c:0xb6b7b9,2,3)
   // Test the actual bank on each side in metre intervals. Stop the
   // parapet at the abutment so it cannot wall off a dry-side driveway.
   function rail(first,last){
    const len=last-first,center=(last+first)*.5
    piece(side*9.91,.36,center,.41,.72,len,0x8a9296,2,2)
    piece(side*9.91,.764,center,.55,.088,len,alloy)
    piece(side*9.91,1.09,center,.111,.11,len,alloy)
    for(let k=first+.43;k<last;k+=3){
     piece(side*9.91,.935,k,.092,.38,.092,iron,0,0,true)
     piece(side*9.675,.479,k,.065,.122,.396,(k-first)%9<1?amber:ivory,54,0,true)
    }
    const [a,,b]=point(9.91*side,0,center)
    solid(a,b,vertical?.45:len,vertical?len:.45,1.13)
    if(len>9)for(let m=first+5;m<last;m+=31)piece(8.49*side,-1.68,m,1.82,2.43,3.66,0x66727a,2,3)
   }
   let start=null,overWater=false
   for(let m=-41;m<=41;m++){
    const [a,,b]=point(11.11*side,0,m+.5)
    if(m<41&&!parcel(a,b)){
     if(start===null)start=m
     overWater=true
    }else if(start!==null){rail(start,m);start=null}
   }
   if(!overWater&&(express||dirt)){
    // Reflector markers leave room for merge arcs, driveways and turns.
    for(let k=-28;k<=28;k+=14){
     if(express&&(abs(abs(cx)-900)<59||abs(abs(cz)-900)<59)&&(abs(abs(cx)-300)<59||abs(abs(cz)-300)<59))continue
     piece(9.57*side,.389,k,.122,.758,.166,alloy,0,0,true)
     piece(9.49*side,.637,k,.082,.141,.15,amber,54,0,true)
    }
   }else if(!overWater){
    piece(9.14*side,.074,0,.316,.14,81.94,0xc3bfb6,2,2.1,true)
    piece(8.79*side,.005,0,.24,.01,81.94,0x706f6c,0,0,true)
    for(const j of [-29,7,36]){
     piece(8.63*side,.015,j,.533,.013,.964,0x20272a,0,0,true)
     for(let k=-4;k<=4;k++)piece(8.63*side,.027,j+.096*k,.37,.012,.037,0x565c5f,0,0,'fine')
    }
   }
   if(!dirt&&(urban||express||crossing)){
    const [lx,,lz]=point(side*10.18,0,-side*24.7)
    light(lx,lz,vertical?(side>0?PI:0):side>0?-PI/2:PI/2)
   }
  }
 }
 // Shore-to-shore cable bridges. The sloping stays are parameterized in
 // deck coordinates so supports never intrude into a lane.
 function cableBridge(cx,cz,vertical,span,height,color){
  function pos(x,y,z){return vertical?[cx+x,y,cz+z]:[cx+z,y,cz+x]}
  function part(x,y,z,w,h,d,c,id=0,tier=false){
   box(...pos(x,y,z),vertical?w:d,h,vertical?d:w,c,id,0,tier)
  }
  for(const end of [-1,1]){
   const t=end*span*.5
   for(const side of [-1,1]){
    const x=side*10.73
    part(x,height*.49,t,1.81,height*1.07,3.63,color)
    part(x,height*.47,t,1.9,height*.89,1.66,0xebe9df)
    part(x,2.34,t,2.25,5.21,4.66,0x8f9391,2)
    part(x,height*1.035,t,1.275,.74,1.16,0xff6439,54)
    for(let k=0;k<6;k++){
     const y=height*(.54+k*.083)
     for(const dir of [-1,1]){
      const landing=t+dir*span*(.12+k*.069)
      beam(pos(x,y,t),pos(side*9.92,1.06,landing),.117,ivory,false)
      part(side*9.92,.91,landing,.24,.32,1.54,color,0,true)
     }
    }
   }
   for(let y of [11,height*.815])part(0,y,t,21,1.68,2.48,color)
   part(0,height*.784,t,21,.094,2.57,white,54,true)
  }
 }
 cableBridge(-590,-300,false,106,38,0xc8cacf)
 cableBridge(300,560,true,105,43,0xca6a49)
 cableBridge(-900,573,true,62,26,0xbecbc3)
 // Two cut-and-cover portals, catwalks, emergency recesses and ceiling lamps.
 function tunnel(x,z,len,vertical){
  const part=(u,h,v,w,d,l,c,id=0,near=false)=>box(x+(vertical?u:v),h,z+(vertical?v:u),vertical?w:l,d,vertical?l:w,c,id,4,near)
  for(let s of [-1,1]){
   part(s*10.86,3.21,0,1.37,7.3,len,0x9ca099,2)
   solid(x+(vertical?10.86*s:0),z+(vertical?0:10.86*s),vertical?1.3:len,vertical?len:1.3,7.1)
   part(s*10.15,1.71,0,.097,.38,len,0xd69f46)
   part(s*10.15,.682,0,.088,.67,len,0x353f45)
   for(const d of [-1,1])part(d*11.58,3.17,s*len*.5,2.5,7.46,.65,0x787e7a,2)
   // Leave the roadway clear inside each end arch.
   for(let a=-len*.5+2;a<len*.5-1;a+=4){
    part(s*10.12,3.5,a,.101,6,.081,0x5b6465,0,true)
    part(s*6.6,6.27,a,.38,.09,1.8,0xf6ebd3,54,true)
    part(s*10.035,1.54,a,.13,.1,.44,amber,54,true)
   }
  }
  part(0,6.86,0,22.91,1.08,len,0xbcb9a9,2)
  for(const side of [-1,1]){
   part(0,7.57,side*len*.5,24.2,.97,.87,0xaaa89d,2)
   part(0,6.88,side*len*.5,9.7,.47,1.23,0xffb734,14)
  }
 }
 tunnel(900,-650,70,true);tunnel(-550,-900,72,false)
 // Swept entry curves at the motorway's two main transfer corners.
 for(const [cx,cz,dir] of [[900,-300,-1],[900,300,1],[-900,-300,-1],[-300,-900,1]]){
  const sign=cx===900?-1:1
  for(let j=0;j<19;j++){
   const a=(j+.5)*PI/38,r=44.8
   for(const [offset,w,y,tint,id] of [[0,8.86,-.038,0xd4d4ca,1],[-3.86,.17,.018,ivory,19],[3.86,.17,.018,ivory,19]]){
    const x=cx+sign*(r-cos(a)*(r+offset)),z=cz+dir*(r-sin(a)*(r+offset))
    box(x,y,z,w,offset?.019:.086,4.97,tint,id,5,false,[0,-sign*dir*a,0])
   }
  }
 }
 for(const [x,z] of newRamps){
  box(x,1.066,z,5,.16,10.26,0x707477,12,5,false,[.226,0,0])
  for(let s of [-1,1])box(x+2.36*s,1.171,z,.28,.066,10.28,white,14,.9,false,[.226,0,0])
  box(x,1.15,z-4.92,4.98,2.3,.17,white,14,3)
  for(let k=-2;k<=2;k++)box(x+k*1.12,.71,z-2.1,.15,1.41,.16,iron)
 }
}
