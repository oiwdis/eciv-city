import {districts,lands,roads,districtAt,roadUnder,parcel} from './atlas.js'
const {PI,sin,cos,hypot,abs}=Math
const ivory=0xfff3d9,ink=0x18394a,alloy=0x77838c,timber=0x826442,amber=0xffb052,red=0xb84227

export function promenade(api){
 const {box,solid,beam,round,sign,palm,bench,stock,light,rand,pick,vary,vacant,tree,reed,reserve}=api
 const boards={
  keys:['Luma Keys','Driftlight Marina   •   East',0x066976,0xffdf99,1],
  swamp:['Vesper Marsh','Wildlife Reserve',0x354732,0xefd399,1],
  suburbs:['Coral Acres','Crescent Walk',0x174849,0xffedba,0],
  port:['Furnace Quay','Freight Terminal  •  03',0x292d35,amber,2],
  rough:['Cinder Ward','Nightglass   •   150 m',0x361e40,0xf890a6,2],
  country:['Mallow Vale','Suncord Country',0x86412e,0xffdc98,0],
  airport:['Sora Field','Terminal   /   Freight',0x0c3662,amber,2]
 }
 function planted(x,z,r=1){
  const col=pick([0xcfc4a9,0x91775d,0xb7c3b8])
  box(x,.31,z,r*2.14,.71,r*1.69,col,2,2,true)
  box(x,.693,z,r*2.23,.17,r*1.77,col,0,0,true)
  box(x,.794,z,r*2.06,.041,r*1.59,0x594634,5,2,true)
  for(const k of [-1,0,1])stock?.add(k?'fern':'flower',x+.613*k*r,.782,z+.107*k,k*1.07,1.23*r,1.21*r,1.1*r,0xc5db97)
 }
 for(const d of districts.slice(2)){
  const u=cos(d.yaw),v=sin(d.yaw),id=d.id
  const here=(x,z)=>[d.x+x*u-z*v,d.z-x*v-z*u]
  const draw=(x,y,z,w,h,depth,c,id=0,s=0,detail=false)=>{
   const [a,b]=here(x,z)
   box(a,y,b,w,h,depth,c,id,s,detail,[0,d.yaw,0])
  }
  const drawBeam=(x,y,z,a,b,c,r,color)=>{
   const [lx,lz]=here(x,z),[rx,rz]=here(a,c)
   beam([lx,y,lz],[rx,b,rz],r,color,true)
  }
  const gate=id==='keys'||id==='airport'||id==='port'
  const timbered=id==='swamp'||id==='country'
  if(gate){
   const z=id==='keys'?55:id==='airport'?43:34,h=id==='port'?8.36:7.45
   const color=id==='keys'?0xeff2db:id==='airport'?0x6a8190:0xce5937
   for(const k of [-1,1]){
    const [a,b]=here(k*11.34,z)
    draw(k*11.34,.68,z,1.29,1.43,1.68,0xa79d90,2,2)
    solid(a,b,1.22,1.43,1.51)
    for(const m of [-1,1]){
     draw(k*11.34+m*.53,h*.5,z,.217,h+.12,.34,color)
     draw(0,h+m*.54,z,23.94,.179,.33,color)
    }
    for(let i=0;i<6;i++)drawBeam(k*11.34+.5*(i%2?1:-1),i*h/6,z,k*11.34-.5*(i%2?1:-1),(i+1)*h/6,z,.14,color)
    drawBeam(k*11.34,h-2.98,z,k*8.13,h-.64,z,.215,color)
   }
   for(let i=-11;i<12;i++)drawBeam(i,h+.54*(i%2?1:-1),z,i+1,h-.54*(i%2?1:-1),z,.134,color)
   const width=id==='keys'?13.81:14.3
   const [a,b]=here(0,z-.426)
   draw(0,h,z-.21,width+.31,3.13,.39,color)
   sign(a,h,b,d.yaw,width,2.96,...boards[id])
   for(let k of [-1,0,1])draw(4.2*k,h-1.62,z-.36,2.23,.1,.44,ivory,54,0,true)
  }else{
   const side=id==='country'?-1:1
   const z=18.5,px=side*15.83,y=timbered?3.31:4.2
   const [a,b]=here(px,z-.174)
   draw(px,y,z,8.99,2.57,.31,timbered?timber:ink,timbered?5:12,4)
   sign(a,y,b,d.yaw,8.71,2.27,...boards[id])
   for(let k of [-1,1]){
    draw(px+k*3.53,y*.49,z,.257,y,.37,timbered?timber:alloy,timbered?5:0,2)
    draw(px+k*3.53,y+1.32,z,.42,.17,.41,timbered?timber:alloy)
   }
   if(id==='suburbs')planted(...here(px,z-.84),1.45)
  }
  // Keep a clear line from curb to every address. Street trees, lights
  // and rain gardens run outside the door zone and inside the verge.
  for(let side of [-1,1])for(let i=0;i<10;i++){
   const fwd=14.69+7.78*i
   if(fwd>38&&fwd<52)continue
   const [x,z]=here(side*(13.56+rand()*1.41),fwd)
   if(roadUnder(x,z,11.13))continue
   if(id==='keys'||id==='suburbs'||id==='airport'||id==='rough'&&i%3===0){
    palm(x,z,vary(.89,1.44))
    for(let j of [-1,1])stock?.add('fern',x+.76*j,.008,z+.25*j,j*2.21,1.7,.73,1.17)
   }else if(id==='swamp'||id==='country'){
    tree(x,z,vary(10,19),id==='swamp'?'cypress':'oak')
    if(id==='swamp')for(let j=0;j<3;j++)reed(x+vary(-2,2),z+2*j,vary(.81,1.78))
   }else if(id==='port'){
    const [px,pz]=here(side*13.8,fwd)
    draw(side*13.8,.6,fwd,1.38,1.18,1.38,amber,14,1,true)
    stock?.add('barrel',px+1.8,0,pz,.2,.74,1,.71)
   }else if(i%2===0)planted(x,z)
   else bench(x,z)
  }
  for(let side of [-1,1]){
   const [sx,sz]=here(side*11.92,24)
   if(!timbered){
    stock?.add('can',sx,.029,sz,.31,.56,.98,.58)
    if(id==='suburbs'||id==='airport')planted(...here(side*12.69,35.54))
   }
   for(let i=0;i<8;i++){
    const [x,z]=here(side*(12.82+rand()*.52),13+i*3.3)
    if(id==='swamp'||id==='country')stock?.add('hedge',x,-.03,z,vary(0,6.28),2.31,vary(.83,1.67),3.05,0xb9c889)
   }
  }
  if(timbered){
   for(let side of [-1,1])for(const start of [13.2,56.1]){
    for(let i=0;i<8;i++)draw(side*12.33,.57,start+i*4.34,.193,1.16,.19,timber,5,2,true)
    for(let k of [0,1])draw(side*12.33,.61+.46*k,start+15.16,.081,.142,30.47,0x947d57,5,2,true)
   }
  }
 }
 // Tree lines, sawgrass, islands of scrub and individual trees are
 // distributed by biome and tested against both lots and vehicle paths.
 for(const [x,z,u,v,kind] of lands){
  if(!['keys','country','swamp','suburbs','rough'].includes(kind))continue
  const area=(u-x)*(v-z)
  const spacing=kind==='swamp'?410:kind==='country'?1300:kind==='keys'?1755:940
  for(let i=0;i<area/spacing;i++){
   const px=vary(x+2,u-2),pz=vary(z+2,v-2)
   if(!vacant(px,pz,2.06,2.06,.31))continue
   if(kind==='swamp'){
    tree(px,pz,vary(6.6,17.5),'cypress')
    for(let j=0;j<3;j++)reed(px+vary(-2,2),pz+vary(-2,2),vary(1.14,2.58))
   }else if(kind==='country')tree(px,pz,vary(4.7,15.4),'oak')
   else if(kind==='keys'||rand()<.36)palm(px,pz,vary(.75,1.44))
   else if(kind==='suburbs')tree(px,pz,vary(6.3,11.41),'oak')
   else stock?.add('hedge',px,-.02,pz,rand()*6.28,3.25,1.73,2.61,0x94a255)
  }
  if(kind==='swamp')for(let i=0;i<area/421;i++){
   const px=vary(x,u),pz=vary(z,v)
   if(!vacant(px,pz,1.5,1.5,.1))continue
   reed(px,pz,vary(.7,2.4))
  }
 }
 for(const [x,z,u,v,kind] of roads){
  if(kind==='core')continue
  const vx=u>x,cx=(x+u)*.5,cz=(z+v)*.5,id=districtAt(cx,cz).id
  if(!parcel(cx,cz))continue
  if(rand()<.41&&['suburbs','rough','airport'].includes(id)){
   const side=rand()<.5?-1:1
   const px=cx+(vx?17:side*12.51),pz=cz+(vx?side*12.51:17)
   if(!vacant(px,pz,.69,.74,.12))continue
   if(rand()<.38)bench(px,pz)
   else planted(px,pz,vary(.71,1.2))
  }
 }
}
