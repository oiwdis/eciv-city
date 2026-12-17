const {PI,hypot,cos,sin,sqrt}=Math
const teal=0x186061,amber=0xfbaa4c,lime=0xdef1a6,punch=0xfb5372,white=0xf4ecd8,ink=0x193649,alloy=0x7b8589

export function eastbank(api){
 const {plot,box,beam,round,sign,pick,solid,light,rand,vary,bench,tree,stock,fabric,palm,reserve,vacant}=api
 // Custom fascia lines cover the reusable shop sign while retaining the
 // architectural kit's shutters, depth, indoor spaces and working doors.
 const labels={
  dealer:['Slipstream Motors','Showroom',ink,amber,2],mod:['Copper Yard','Paint • Wheels • Tuning',0x532c28,amber,2],
  threads:['Duskline Studio','Colour House',0x472349,0xffafc1],
  food:['Jetty Lunch','Morning to Midnight',0xa74028,0xffdf84,1],
  coralHome:['Lark House','Coral Acres',0x22544a,lime],skyHome:['Halo Six','Residences',0x192944,0xd7af75],
  hospital:['South Clinic','Emergency Care',0x13685e,0xa4eee2,3],
  policeStation:['City Patrol','Eciv • Central Division',ink,amber,4],
  club:['Nightglass','Music Hall',0x231433,punch,1],school:['Sunseed Academy','Coral Campus',0x17465b,0xd6bb70,4],
  mall:['Crescent Walk','Shops • Dining',teal,amber],fuel:['Orio Fuel','Vale Service',0x612c2e,amber,2]
 }
 function fascia(b){
  const data=labels[b.site]
  if(!data)return
  const e=b.d*.5,h=b.kind==='office'?4.26:3.93
  b.title=data[0]
  for(const s of [-1,1]){
   box(b.x+s*(e+.53),h,b.z,.15,1.34,9.32,data[2],0,0,true)
   sign(b.x+s*(e+.619),h,b.z,s*PI/2,9.21,1.32,...data)
  }
 }
 function parking(x,z,n){
  const len=n*3.4
  box(x,-.16,z,19,.327,len+2,0xbabbb7,1,5)
  for(let j=-n/2;j<=n/2;j++)for(let k of [-1,1]){
   box(x+k*6,.012,z+j*3.4,6.5,.011,.13,white,19,3,true)
   if(j<n/2)box(x+k*8.7,.079,z+j*3.4+1.7,.26,.16,2.55,0xd4c7b2,2,2,true)
  }
 }
 function service(x,z){
  plot(x+17,z,25,37,'shop',-1,6,'fuel','Orio Fuel')
  reserve(x,z,71,68)
  const cx=x-16
  box(cx,-.12,z,35,.251,52,0x98988f,1,5)
  box(cx,5.55,z,27,.82,38,0x8a2b21,12,4)
  box(cx,5.33,z,27.23,.21,38.15,amber,54,2)
  box(cx,6.06,z,27.18,.17,38.24,white)
  for(let j=-1;j<=1;j++)for(let k of [-1,1]){
   const px=cx+k*8.12,pz=z+j*13.4
   box(px,.14,pz,1.31,.28,5.42,0xe0d7b8,2,2)
   box(px,2.62,pz,.65,5.34,.78,0xe2d9c6,12,4)
   box(px,4.88,pz,3.53,.09,.96,white,54,0,true)
   solid(px,pz,1.18,4.8,1.75)
   for(let d of [-1,1]){
    const u=pz+d*1.45
    box(px,1.18,u,.75,1.89,1.14,white,12,4)
    box(px,.58,u,.81,.91,1.19,0x9f3025)
    box(px,1.61,u,.78,.493,.86,0x183241,0,0,true)
    box(px,2.21,u,.92,.21,1.23,0xf5b441,54,0,true)
    beam([px,1.91,u+d*.39],[px,1.46,u+d*.77],.064,ink,true)
    box(px,.99,u+d*.77,.087,.99,.087,ink,0,0,true)
   }
  }
  box(cx-11,3.4,z+27,.43,6.8,.44,ink)
  box(cx-11,6.12,z+27,8.47,2.27,.41,ink)
  sign(cx-11,6.12,z+27.222,0,8.41,2.21,...labels.fuel)
 }
 service(1050,-250);service(550,250)
 // An open court at Sunseed Academy. Posts and backboards keep the
 // painted key clear for pedestrians; the rim is ringed in orange steel.
 plot(630,-350,25,54,'office',-1,17,'school')
 reserve(650,-350,72,71)
 const sx=665,sz=-350
 box(sx,-.18,sz,24,.393,44,0x578c78,2,4)
 box(sx,.021,sz,17,.012,31,0xb87359,2,3)
 for(let i=-1;i<=1;i++)box(sx,.036,sz+15.5*i,17.23,.015,.16,white,19)
 for(const k of [-1,1]){
  box(sx+k*8.5,.036,sz,.16,.015,31,white,19)
  const z=sz+15.5*k
  round(sx,1.61,z+k,.092,3.22,ink)
  box(sx,3.2,z,2.34,1.37,.13,white,2,1)
  box(sx,3.12,z,.13,.11,2.17,ink)
  for(let i=0;i<12;i++){
   const a=PI*i/6
   box(sx+.287*sin(a),2.98,z-k*.35+.287*cos(a),.162,.063,.055,0xd74120,0,0,true,[0,a,0])
  }
  for(const m of [-1,1])box(sx+m*2.51,.036,z-k*3.2,.13,.018,6.4,white,19)
  box(sx,.036,z-k*6.4,5.032,.014,.12,white,19)
 }
 for(let k=-2;k<=2;k++)bench(680,sz+k*8.3)
 plot(931,-149,31,59,'shop',-1,9,'mall')
 reserve(950,-150,72,72)
 parking(967,-150,16)
 box(916,6.73,-149,6.8,.3,57,0x607e7b,12,4)
 for(let k=-4;k<=4;k++)if(k){
  round(913,3.32,-149+k*6.4,.244,6.63,white)
  box(914,6.51,-149+k*6.4,2,.111,1.14,white,54,0,true)
 }
 // Music venue: a working club and upper rooms wrapped in a steel
 // rib cage with a suspended oval lighting truss.
 const club=plot(655,145,36,44,'bar',1,8,'club')
 reserve(650,150,74,73)
 const h=club.h+3.94
 for(let i=0;i<36;i++){
  const a=i*PI/18,x=655+sin(a)*28.6,z=145+cos(a)*29.4
  if(i!==9&&i!==27){
   const bx=655+sin(a)*29.56,bz=145+cos(a)*30.8
   beam([bx,0,bz],[x,h,z],.19,alloy,false)
   beam([bx,3,bz],[655+sin(a+.17)*28.6,h,145+cos(a+.17)*29.4],.099,ink)
   solid(bx,bz,.33,.33,3)
  }
  box(x,h,z,5.31,.84,.64,0x373144,12,2,false,[0,a,0])
  box(x,h-.22,z,4.84,.17,.72,i%3?punch:0x9ab1ff,54,0,false,[0,a,0])
 }
 box(655,6.16,176,20.3,3.85,.64,ink)
 sign(655,6.16,176.35,0,20,3.63,...labels.club)
 for(let k of [-1,1])box(655+k*9,3.14,176,.34,6.21,.31,ink)
 for(const b of fabric.buildings)fascia(b)

 function circle(x,z,r,c){
  for(let i=-17;i<=17;i++){
   const dz=i*r/17.42
   box(x,-.083,z+dz,2*sqrt(r*r-dz*dz),.184,r/17.42,c,1,5)
  }
 }
 function court(x,z){
  reserve(x,z,72,72)
  circle(x,z,14.31,0xb2b9b8)
  box(x,-.129,z+24.7,8.51,.267,32,0xbbbcba,1,6)
  for(let i=-1;i<=1;i++){
   const px=x+i*24,pz=z-(i===0?25:0),s=i? -i:1
   plot(px,pz,15,15,'villa',s)
   box(px-i*9,.013,pz+(!i?8:0),i?6.3:4.2,.023,i?3.38:9.61,0xd2cbb6,2,2,true)
  }
  for(let i=0;i<44;i++){
   if(i<3||i>41)continue
   const a=i*PI/22
   box(x+14.31*sin(a),.047,z+14.31*cos(a),2.09,.108,.17,white,2,2,true,[0,a,0])
  }
  for(const k of [-1,1])tree(x+24*k,z-25,vary(6.8,9.2),'oak')
 }
 for(const [x,z] of [[550,-350],[750,-350],[1050,-150],[650,-50],[950,-350]])court(x,z)
 // Varied frontages: interspersed urban terraces, bungalow courts and
 // small businesses. Keep several deep yards for low garden walls.
 for(let i=5;i<11;i++)for(let j=-4;j<4;j++){
  const x=100*i+50,z=j*100+50,rough=z>0
  const condo=!rough&&i>=7&&i<9
  const high=rough&&rand()<.57||condo&&rand()<.72
  const count=high?2:rand()<.75?2:3
  for(const side of [-1,1])for(let a=0;a<count;a++){
   const center=x+side*20.4,pz=z+(a-.5*(count-1))*(count===3?22.7:34.21)
   const w=high?25:17.6,d=high?28:count===3?15:18
   if(!vacant(center,pz,w+8,d+.82,.8))continue
   const kind=high?pick(rough?['bar','garage','apartment','shop','restaurant']:['hotel','apartment','restaurant','shop']):'villa'
   const b=plot(center,pz,w,d,kind,side,kind==='garage'?3:undefined)
   if(rough&&high){
    const color=pick([0x50473c,0x253b3f,0x613536,0x474944])
    for(const j of [-1,1]){
     const x=center+j*w*.42
     box(x,1.27,pz-d*.5-.16,3.51,2.34,.19,white,pick([50,51,52]),0,true)
     if(j===1)stock?.add('can',x,0,pz-d*.5-1.1,.15,.63,.89,.63)
    }
    for(let k=-2;k<=2;k++)box(center+w*side*.5+side*.17,1.48,pz+d*.34+k*.33,.12,2.48,.081,color,0,0,true)
   }
   if(!high){
    const brim=center+side*(w*.5+6.4)
    if(rough){
     const length=3.17
     box(brim,1.24,pz+d*.37,.25,2.51,length,0x8c7c6e,12,2,true)
     box(brim+side*.145,1.36,pz+d*.37,.056,1.51,length-.2,white,50,0,true)
    }else{
     stock?.add('hedge',brim,-.02,pz+d*.34,.05,.94,1.16,3.4,0xaecb71)
     stock?.add('flower',brim,-.01,pz-d*.31,.38,1.5,.87,1.49)
    }
   }
  }
  for(let k of [-1,1]){
   const px=x+36*k,pz=z+24*k
   if(!vacant(px,pz,1.25,1.25,.33))continue
   if(!rough&&rand()<.7)tree(px,pz,vary(6.2,10),'oak')
   else palm(px,pz,vary(.71,1.11))
  }
 }
 // Power service in the older eastern neighborhoods, bundled with a
 // slack lower line between each pair of ceramic insulators.
 for(const x of [514,686,914,1086])for(let k=0;k<4;k++){
  const z=50+k*100
  if(!vacant(x,z-30,.4,.4,.3)||!vacant(x,z+30,.4,.4,.3))continue
  for(let j of [-1,1]){
   box(x,5.64,z+j*30,.32,11.31,.33,0x6e5139,5,3)
   box(x,10.32,z+j*30,3.9,.22,.25,0x624f3a,5,2)
  }
  for(let side of [-1,0,1])for(let j=-4;j<4;j++){
   const pos=n=>[x+side*1.57,9.42+1.21*(n/4)**2,z+n*7.5]
   beam(pos(j),pos(j+1),.041,0x182123,true)
  }
 }
 for(const x of [1150,456])for(let j=-4;j<4;j++){
  const z=j*100+50
  if(!vacant(x,z,34,36,.62))continue
  plot(x,z,j<0?17.6:27,j<0?16:28,j<0?'villa':pick(['shop','bar','apartment']),-1)
  if(x>1100)parking(x+24,z,8)
 }
}
