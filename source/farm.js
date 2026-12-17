const {PI,cos,sin,atan2,hypot,round:nearest}=Math
const ivory=0xefe9d2,amber=0xf39d42,red=0x9a4937,iron=0x4d575a,moss=0x5b6946,timber=0x866344

function circuit(api){
 const {box,beam,solid,round,reserve,sign}=api
 reserve(-800,-1000,182,182)
 // Long, low-slung stock-car oval with a grass infield, rumble strips
 // and runoff outside the turn-in lines.
 for(let i=0;i<104;i++){
  const phi=(i+.5)*2*PI/104,c=cos(phi),s=sin(phi),x=-800+83*s,z=-1000+64*c
  const yaw=atan2(64*s,83*c),len=hypot(83*c,64*s)*2*PI/104
  for(const [d,w,h,color,id] of [[0,11.3,-.041,0xc8c9ca,1],[-6.15,1.19,.013,i%2?red:ivory,19],[5.38,.23,.021,ivory,19]]){
   box(x+sin(yaw)*d,h,z+cos(yaw)*d,len+.56,w>10?.094:.022,w,color,id,6,false,[0,yaw,0])
  }
 }
 for(let k=0;k<12;k++)for(let j=0;j<2;j++){
  box(-800+j*.83,.019,-941+k*.92,.85,.015,.92,(k+j)%2?0x171a1c:ivory,19)
 }
 for(const z of [-945,-927]){
  box(-800,4.1,z,.37,8.2,.37,iron);solid(-800,z,.48,.48,8.2)
  for(const s of [-1,1])beam([-800,6.93,z],[-800+s*3,.14,z],.145,iron)
 }
 box(-800,7.16,-936,.69,2.74,18.64,iron)
 for(const s of [-1,1])sign(-800+s*.361,7.16,-936,s*PI/2,16.91,2.6,'Suncord Oval','Vale Motor Park',0x3e2325,amber,2)
 for(let i=-3;i<=3;i++)box(-800,5.63,-936+i*1.8,.32,.28,.37,ivory,54,0,true)
 for(const side of [-1,1]){
  const x=-800+side*23
  for(let i=0;i<8;i++){
   const z=-1073-i*1.43,h=.6+i*.399
   box(x,h*.5,z,40,h,1.45,0xc2b6a7,2,4)
   for(let k=-4;k<=4;k++)box(x+k*4.4,h+.23,z,3.8,.43,.51,(i+k)%3===0?ivory:red,0,0,true)
  }
  solid(x,-1078,40,11,3.5)
  box(x,9.6,-1079,42,.25,13,0xb3c1bb,12,3,false,[.087,0,0])
  for(let j=-2;j<=2;j++){
   box(x+j*9.1,4.62,-1083,.26,9.22,.26,iron)
   beam([x+j*9.1,6,-1083],[x+j*9.1,8.93,-1073],.175,iron)
  }
  // Floodlight arrays.
  for(const z of [-948,-1050]){
   round(-800+side*64,8.6,z,.18,17.2,iron)
   box(-800+side*64,17.33,z,5.61,1.54,.23,iron)
   for(let k=-3;k<=3;k++)box(-800+side*64+k*.79,17.33,z+(z===-948?-1:1)*.18,.67,1.21,.27,ivory,54,0,true)
  }
 }
}

export function farmland(api){
 const {box,beam,solid,round,sign,reserve,fabric,stock,plot,vacant,rand,pick,vary,field,tree}=api
 circuit(api)
 function granary(x,z,h=20){
  reserve(x,z,16,16)
  solid(x,z,9.64,9.64,h)
  round(x,h/2,z,5.2,h,0xa6aaa0)
  round(x,h+1.71,z,5.63,3.67,0xb1b4ac,1)
  for(let i=0;i<h/1.94;i++)round(x,.19+i*1.94,z,5.247,.102,0x677073)
  for(let k of [-1,1])box(x+k*.46,h*.5,z+5.41,.064,h,.064,iron,0,0,true)
  for(let i=0;i<h/.4;i++)box(x,i*.4+.22,z+5.41,1.019,.06,.068,iron,0,0,'fine')
  round(x,h+3.75,z,.59,1.32,iron)
 }
 for(let i=0;i<3;i++)granary(-173+15*i,-841,18+i*4)
 box(-158,27.2,-839,37,1.09,1.27,iron)
 for(const x of [-176,-140])for(const k of [-1,1])box(x+k*.61,13.64,-839,.24,27.3,.16,iron)
 for(let i=0;i<3;i++)beam([-173+15*i,27,-839],[-173+15*i,22+i*4,-841],.41,iron,false)
 box(-157,27.71,-838.25,15,3,.151,red)
 sign(-157,27.71,-838.15,0,15,3,'Suncord Farms','Grain • Seed',red,amber,0)
 // Timber-railed water tower with splayed bracing.
 const wx=-47,wz=-945
 reserve(wx,wz,18,18)
 for(let side of [-1,1])for(let dir of [-1,1]){
  const x=wx+side*4.6,z=wz+dir*4.6
  beam([x,0,z],[wx+side*3,22,wz+dir*3],.52,iron,false);solid(x,z,.74,.74,1)
  for(let k=0;k<3;k++){
   const a=4.6-.5*k,b=a-.5,h=7*k
   beam([wx+side*a,h,wz+dir*a],[wx+side*b,h+7,wz-dir*b],.122,iron)
   beam([wx+side*a,h,wz+dir*a],[wx-side*b,h+7,wz+dir*b],.122,iron)
  }
 }
 round(wx,21,wz,6.9,1.2,iron)
 round(wx,25.6,wz,5.56,8.7,0x8e5440)
 round(wx,31,wz,6.32,2.7,0x8f9c94,1)
 for(const h of [22.1,24,27,29.42])round(wx,h,wz,5.7,.12,iron)
 box(wx,25.6,wz+5.68,10.2,2.79,.27,0x17374a)
 sign(wx,25.6,wz+5.84,0,10,2.61,'Mallow Vale','Water District')
 for(const x of [-290,-114,14,287,415])for(const z of [-1008,-800,-585]){
  if(!vacant(x,z,4,4,1))continue
  box(x,4.52,z,.217,9.14,.235,timber,5,2)
  box(x,8.21,z,4.75,.21,.2,timber,5,2,true)
 }
 // Four timber barns. Ground doors use the warehouse plan, but the roof
 // profiles, cupola, hay and broad sliding shutters are specific to the valley.
 for(const [x,z] of [[-215,-851],[-585,-800],[-984,-754],[149,-1050]]){
  const b=fabric.begin(x,z,58,22,9,'warehouse',0,1)
  b.title='Vale Barn '+(b.id+1);b.region='country'
  box(x,4.5,z,58,9,22,red,15,5);solid(x,z,58,22,9,b)
  reserve(x,z,61,24)
  for(let s of [-1,1]){
   box(x+16*s,5.87,z+11.14,21,2,.24,ivory,11,6)
   box(x+s*4,3.35,z+11.25,7.95,6.7,.47,red,5,2)
   for(let k of [-1,1]){
    beam([x+s*.28,.22,z+11.51],[x+s*7.81,6.45,z+11.51],.21,ivory)
    beam([x+s*7.81,.22,z+11.51],[x+s*.28,6.45,z+11.51],.21,ivory)
    box(x+s*28.74,4.53,z+10.95*k,.67,9.13,.62,ivory)
   }
   box(x,11.17,z+s*5.91,60.42,.41,12.76,0x41494a,12,3,false,[s*.36,0,0])
  }
  for(let j=0;j<15;j++)box(x,9+j*.31,z,58,.315,22-1.46*j,red,15,4,true)
  box(x,14,z,3.58,2.3,3.5,ivory,12,2)
  round(x,16,z,3.02,1.89,0x566162,1)
  fabric.end()
 }
 // Orchard strips, fenced fallow land, pockets of rolled hay.
 for(const [x,z,w,d] of [[-1010,-1016,142,113],[-606,-1000,132,141],[-790,-800,135,112],[-376,-1000,36,123],[-208,-1037,124,61],[84,-844,90,43],[109,-618,114,134],[355,-833,53,72],[-132,-561,188,114],[-372,-643,39,126],[0,-1163,366,80],[-665,-1161,336,75],[-1033,-1159,162,77]]){
  if(!vacant(x,z,w,d,0))continue
  reserve(x,z,w,d);field(x,z,w,d)
  for(let side of [-1,1]){
   const edge=x+w*.5*side,n=nearest(d/4)
   for(let i=0;i<=n;i++)box(edge,.61,z-d*.5+i*d/n,.13,1.22,.142,timber,5,2,true)
   for(let k=0;k<2;k++)box(edge,.55+k*.5,z,.083,.11,d,timber,5,3,true)
  }
 }
 for(const [x,z] of [[-460,-877],[-155,-745],[-193,-788],[124,-537],[-616,-740],[-452,-734],[-284,-540],[165,-746],[355,-756]]){
  if(!vacant(x,z,15,10))continue
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const px=x+3.7*side,pz=z+2.36*(i-1)
   round(px,1.124,pz,1.125,2.4,0xd6b367,0,[0,0,PI/2]);solid(px,pz,2.35,2.08,2.03)
   for(const r of [-.5,.5])round(px+r,1.124,pz,1.136,.049,0x9f783c,0,[0,0,PI/2])
   if(i!==2)round(px,2.996,pz+1.18,1.12,2.4,0xcfae67,0,[0,0,PI/2])
  }
  reserve(x,z,12,9)
 }
 // Factory-built homes on raised skirting with awnings and screened windows.
 const paint=[0xbbcec5,0xc5b49b,0xe1dacf,0x839ba6,0xc6987c]
 for(const side of [-1,1])for(let k=0;k<7;k++){
  const x=-350+22*side,z=-866+23*k,w=20,d=14
  if(!vacant(x,z,24,17,0))continue
  const b=fabric.begin(x,z,w,d,3.58,'villa',-side,1)
  b.region='country';b.title='Crest Court '+(k*2+(side===1?2:1))
  const color=pick(paint)
  box(x,1.79,z,w,3.58,d,color,15,5)
  box(x,.31,z,w+.21,.62,d+.13,0x676563,12,4)
  for(let k of [-1,1]){
   box(x,1.97,z+k*7,13,1.34,.18,ivory,9,5)
   box(x-side*10,1.9,z+k*4,.2,1.55,2.59,ivory,11,3)
  }
  box(x-side*10,1.52,z,.36,3.04,2.3,ivory)
  box(x-side*10.21,2.125,z,.077,1.29,1.72,ivory,64)
  box(x-side*11,3.32,z,2.17,.13,5.31,color,53,4,true,[0,0,side*.163])
  box(x,3.68,z,w+.43,.31,d+.45,ivory)
  box(x,4.09,z+2.87,1.21,.64,1.24,0xbac2bf,48,0,true)
  solid(x,z,w,d,3.58,b);reserve(x,z,31,d);fabric.end()
 }
 box(-350,-.19,-800,10,.391,168,0xb48a69,3,6)
 box(-350,3.91,-875,12,2.34,.24,red)
 for(let s of [-1,1])box(-350+s*5.3,1.41,-875,.27,2.81,.27,iron)
 sign(-350,3.91,-875.14,PI,12,2.34,'Crest Court','Vale Trailer Park',red,amber)
 for(const [x,z] of [[-35,-1049],[65,-1035],[-67,-744],[134,-940],[153,-746],[-240,-725],[-240,-941],[65,-740],[334,-1050],[-430,-825],[-560,-838],[-270,-644],[-134,-647],[143,-657]]){
  if(!vacant(x,z,33,30))continue
  const store=rand()<.4
  plot(x,z,store?25:18,store?26:18,store?'shop':'villa',x<0?1:-1,18)
 }
}
