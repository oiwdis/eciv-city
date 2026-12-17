const {PI,abs,sin,cos}=Math
const alloy=0x849698,iron=0x354047,amber=0xe6ae47,white=0xfff7dc,navy=0x14304b,scarlet=0xc8392d
export function airfield(api){
 const {box,beam,round,solid,fabric,plot,reserve,sign,port,stock,light,rand}=api
 // An uninterrupted 680 m strip. Apron paint and runway numbers are
 // geometry rather than unfiltered text so they hold up on final approach.
 const paint=(x,z,w,d,c=white,y=.022)=>box(x,y,z,w,.007,d,c,19,3)
 box(1000,-.24,-864,66,.492,680,0x9ca5a8,1,9)
 box(1082,-.246,-864,88,.494,680,0xe8dfd4,2,6)
 box(940,-.24,-864,28,.489,627,0xb8bdc0,1,9)
 paint(940,-864,.26,612,amber)
 for(const z of [-1137,-940,-748,-586]){
  box(960,-.23,z,19,.469,26,0xadb1b0,1,6)
  paint(957,z,34,.22,amber)
 }
 for(let k=0;k<16;k++){
  const z=-605-34*k
  paint(1000,z,.55,16)
  if(k<4||k>11){
   for(const s of [-1,1])for(let i=0;i<3;i++)paint(1000+s*(8.6+2.1*i),z,1.2,12)
  }
 }
 for(const s of [-1,1]){
  const edge=1000+s*29
  paint(edge,-864,.32,648)
  for(let i=0;i<35;i++){
   const z=-541-i*19
   box(edge+s*2,.081,z,.34,.16,.34,iron,0,0,true)
   box(edge+s*2,.236,z,.21,.15,.21,white,54,0)
   if(i%2===0)box(925,.123,z,.15,.24,.15,0x68abe9,54,0,true)
  }
  const z=-864+s*315
  paint(1000,z+s*10.6,57,.76)
  for(let k=0;k<6;k++)for(const dir of [-1,1])paint(1000+dir*(4+k*4),z,2.44,16.35)
  // Reciprocal runway numbers 36 and 18.
  const seg=(n,dx)=>{
   const x=1000+dx*s,v=z-s*23
   for(const a of n){
    if(a<3)paint(x,v+(a-1)*6*s,7.5,1.25)
    else paint(x+(a%2?3.13:-3.13)*s,v+(a<5?-3:3)*s,1.25,6.2)
   }
  }
  seg(s>0?[0,1,2,3,5]:[3,5],-5.2)
  seg(s>0?[0,1,2,4,5,6]:[0,1,2,3,4,5,6],5.2)
 }
 round(1050,.014,-580,15.4,.034,0x354a57)
 for(let i=0;i<48;i++){
  const a=i*PI/24
  box(1050+sin(a)*11,.044,-580+cos(a)*11,1.58,.012,.77,white,19,0,false,[0,a,0])
  if(i%4===0)box(1050+sin(a)*13.6,.082,-580+cos(a)*13.6,.33,.15,.34,amber,54,0,true)
 }
 for(const x of [1047,1053])paint(x,-580,1.46,12,amber,.05)
 paint(1050,-580,7,1.56,amber,.05)
 reserve(1050,-580,38,38)
 for(let k=0;k<5;k++){
  const z=-1171+123*k,x=1160
  const h=13+1.8*(k%2)
  const b=fabric.begin(x,z,58,22,h,'warehouse',0,1)
  b.title='Sora Hangar '+(k+1);b.region='airport'
  solid(x,z,58,22,h,b)
  box(x,h*.5,z,58,h,22,0xedebdf,15,4)
  for(const side of [-1,1]){
   box(x+side*14.56,h+1.69,z,29.6,.51,23.7,alloy,12,4,false,[0,0,-side*.116])
   for(let i=0;i<12;i++){
    box(x+side*(14.5+i*.55),h+i*.282,z,29-i*1.1,.317,22,0xb9c4c3,15,4,true)
   }
   box(x+side*22.6,h*.46,z+11.09,12.27,h*.68,.24,navy,12,2)
   for(let j=-1;j<=1;j++)box(x+side*22.6,h*.46+j*2.4,z+11.28,11.96,.17,.14,alloy,0,0,true)
   box(x+side*22.6,.976,z+11.23,12.2,.55,.11,amber,14,3,true)
  }
  box(x,h*.365,z+11.08,32,h*.73,.23,0x63818f,12,3)
  box(x,1.65,z+11.27,2.6,3.3,.19,0x183448)
  box(x,2.1,z+11.39,1.94,1.28,.096,white,64,0,true)
  box(x,h*.61,z+11.24,31.79,2.15,.27,white,11,5)
  box(x,h-1,z+11.31,58.22,1.14,.72,k%2?navy:scarlet)
  box(x,h+1,z+11.46,15.8,3.76,.6,navy)
  sign(x,h+1,z+11.78,0,15.72,3.66,'Sora Field','Hangar 0'+(k+1),navy,amber,2)
  fabric.end()
  for(let a=-4;a<=4;a++)paint(x+a*5,z+46,.18,18)
  box(x-24,.066,z+29,2,.15,1.4,0xa8926f,5,2,true)
  stock?.add('crate',x-24,.14,z+29,.01,1.5,.99,1.2)
 }
 for(const z of [-1150,-916,-700]){
  const x=1072
  round(x,4.6,z,.082,9.2,alloy)
  round(x,9.19,z,.13,.45,amber)
  for(let k=0;k<6;k++){
   round(x+.365*k+.2,9.41-.084*k,z,.52-.048*k,.38,k%2?white:scarlet,3,[0,0,1.345])
  }
 }
 // Control cabin with upper glazing, balcony, antenna and obstruction lights.
 const tx=857,tz=-952
 reserve(tx,tz,24,24);solid(tx,tz,8.4,8.4,41)
 round(tx,14.8,tz,4.6,29.6,0xd4cfbf,3)
 for(const y of [1.1,26.4,28.8])round(tx,y,tz,4.72,1.17,navy)
 round(tx,31,tz,7.84,5.4,0xe1ddcf,3,[PI,0,0])
 round(tx,33.6,tz,9.27,.58,iron)
 box(tx,35.31,tz,11.65,3.2,11.65,white,11,5)
 for(let i=0;i<24;i++){
  const a=i*PI/12,x=tx+8.96*sin(a),z=tz+8.96*cos(a)
  box(x,34.41,z,.06,1.15,.06,alloy,0,0,true)
  box(x,34.93,z,2.39,.074,.074,alloy,0,0,true,[0,a,0])
 }
 round(tx,37.32,tz,8.8,1.14,white)
 round(tx,38.25,tz,5.25,1.11,iron)
 round(tx,44,tz,.19,13,alloy)
 for(const j of [-1,1])round(tx+j*4.7,41.21,tz,.081,6,scarlet)
 for(const x of [-4.7,0,4.7])box(tx+x,x?44.32:50.68,tz,.33,.41,.33,scarlet,54)
 round(tx,42,tz,2.3,2.24,0xcccaca,2)
 const hall=plot(834,-850,36,58,'office',-1,16,'terminal','Sora Terminal')
 sign(815.34,3.9,-850,-PI/2,9.14,1.47,'Sora Field','Departures',navy,amber,2)
 box(813.5,6.81,-850,5.66,.39,57.81,white)
 for(let k=-3;k<=3;k++){
  const z=-850+k*8
  if(k)box(811.47,3.38,z,.23,6.75,.23,alloy)
  box(813.46,6.57,z,3.78,.08,.21,white,54,0,true)
 }
 for(const [x,z] of [[650,-850],[750,-650],[750,-550],[750,-1050],[550,-1050],[550,-750],[650,-550]]){
  port(x,z)
  const b=fabric.buildings.at(-1)
  b.region='airport';b.title='Sora freight bay '+(b.id+1)
  reserve(x,z,76,76)
 }
 for(const [x,z] of [[734,-949],[665,-946],[550,-550],[550,-948],[769,-748]]){
  const b=plot(x,z,31,39,z===-949?'resort':'office',-1,10)
  b.region='airport'
  if(z===-949){b.title='Blue Span Hotel';b.type='hotel'}
 }
 for(let j=0;j<8;j++){
  const x=j%2?550:650,z=-1150+Math.floor(j/2)*400
  if(z> -710)continue
  light(x+28,z,PI)
  for(const a of [-1,1])for(let k=-6;k<=6;k++)paint(x+21*a,z+k*3.2,10,.139)
 }
}
