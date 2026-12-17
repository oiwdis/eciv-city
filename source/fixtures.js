// Street fixtures use the same cell batches as surrounding architecture.
export function fixtures(fabric,box){
 const {points}=fabric
 const ivory=0xf8efd7,iron=0x304049,gold=0xffb343,red=0xc84435,aqua=0x188682
 for(let i=-400;i<=300;i+=100)for(let j=-400;j<=300;j+=100){
  const east=i+10.77,west=i-10.59,unit=(i+j)/100
  const draw=(x,z)=>(dx,y,dz,w,h,d,c,id=0)=>box(x+dx,y,z+dz,w,h,d,c,id,0,'fine')
  {
   let x=east,z=j+33
   const q=draw(x,z)
   fabric.group('sign',x,z,.18,3.1,.76,undefined,()=>{
    q(0,1.57,0,.085,3.1,.085,0x767f7f)
    q(0,.14,0,.23,.18,.23,iron)
    q(-.076,2.65,0,.074,.91,.72,ivory)
    q(-.121,2.87,0,.02,.388,.63,ivory,47)
    for(let h of [2.27,2.37,2.49])q(-.121,h,0,.018,.036,.44,iron)
   })
  }
  if(unit%2===0||i===-400){
   let z=j+48,x=east
   const q=draw(x,z)
   q(0,1.07,0,.72,1.99,1.13,iron)
   q(-.3,1.51,0,.22,.97,1.19,0xb0b9af)
   q(-.46,1.56,0,.09,.48,.79,0x113e4b)
   q(-.518,1.56,0,.036,.373,.62,0x71d8c8)
   q(-.491,1.17,0,.217,.064,.79,0xbfc5c6)
   q(-.377,.83,0,.067,.14,.83,0x1a2123)
   q(-.19,2.17,0,.51,.412,1.18,aqua)
   points.push({x:x-.54,z,kind:'atm',tag:'ATM',tx:x-.467,ty:2.17,tz:z,tw:1,th:.36,rot:-Math.PI/2})
  }
  if(unit%3===0||i===-400){
   const z=j+68,x=west,q=draw(x,z)
   q(0,1.072,0,.846,2.03,1.24,red)
   q(.432,1.307,-.121,.035,1.14,.861,iron)
   for(let row=0;row<4;row++)for(let j=0;j<6;j++){
    const y=.892+row*.263,p=(j-3)*.138-.05
    q(.474,y,p,.096,.21,.1,[0xf6be67,0x00b4a0,0xe54e28,0xa5cfdc][(j%2+row)%4])
    q(.48,y,p,.105,.052,.11,ivory)
   }
   q(.44,.42,0,.059,.237,.89,iron)
   q(.45,1.35,.46,.076,.39,.202,0x222c31)
   q(.491,1.46,.46,.017,.1,.159,0x7be5c9)
   points.push({x:x+.59,z,kind:'drink',tag:'COLD  •  $3',tx:x+.445,ty:1.99,tz:z,tw:1.08,th:.19,rot:Math.PI/2})
  }
  if(unit%4===0||i===-400){
   const z=j+91,x=west,q=draw(x,z)
   for(const t of [-1,1]){
    q(0,1.32,.61*t,1.04,2.33,.04,0x8aadc5,64)
    for(let a of [-1,1])q(a*.54,1.3,t*.61,.094,2.5,.092,iron)
   }
   q(-.536,1.31,0,.038,2.31,1.17,0x7cacc8,64)
   q(0,2.65,0,1.228,.38,1.37,aqua)
   q(-.28,1.41,0,.23,.94,.63,iron)
   q(-.156,1.65,0,.035,.21,.46,0x9fc8bf)
   q(-.023,1.08,0,.46,.061,.84,0x737777)
   points.push({x:x+.37,z,kind:'phone',tag:'CALL',tx:x+.634,ty:2.65,tz:z,tw:1.15,th:.35,rot:Math.PI/2})
  }
  if((unit%5===0&&i>=-200)||i===-400){
   const z=j+9,x=i===-400?-418:i+27,q=draw(x,z)
   q(0,.728,0,1.896,.89,.99,0x248781)
   q(0,1.215,0,2.14,.13,1.15,ivory)
   for(const k of [-1,1]){
    for(const l of [-1,1]){
     q(.69*k,.24,.47*l,.35,.34,.135,iron)
     q(.88*k,1.81,.432*l,.058,1.49,.053,iron)
    }
    q(.49*k,1.46,0,.71,.34,.75,0xc99660,5)
    for(let n=0;n<4;n++)q(.49*k+(n-1.5)*.17,1.68,0,.158,.144,.51,k<0?gold:red)
   }
   for(let k=-5;k<=5;k++)q(.22*k,2.564,0,.22,.241,1.563,k%2?red:ivory)
   points.push({x,z,kind:'food',tag:'FRUIT  •  $6',tx:x,ty:.785,tz:z+.515,tw:1.603,th:.46,rot:0})
  }
 }
}

