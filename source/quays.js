const {PI,cos,sin}=Math
const ink=0x193548,sea=0x1d6970,ivory=0xfff5d7,alloy=0x89959a,timber=0x795a39,amber=0xffb259,red=0xb63d29
export function quays(api){
 const {box,beam,solid,round,sign,bench,container,gantry,plot,pick,vary,rand,tree,reed,reserve,vacant,stock,palm,fabric}=api
 // The container stacks, rail siding and shore cranes follow the real
 // playable quay rather than acting as an out-of-bounds skyline.
 const colors=[0x327e7a,0xb45732,0x345883,0xc79147,0xb33931,0x57535a]
 for(const x of [620,694,757,841,931,977])gantry(x,1166)
 for(const [x,z] of [[658,956],[757,962],[631,860],[831,972],[558,773],[1049,548],[649,655],[962,789],[886,1137],[638,1149],[816,1140],[461,960],[415,1146],[1131,889],[566,551],[537,655],[567,718]]){
  // Spill cargo into a varied grid with room for side access.
  for(let j=-1;j<=1;j++)for(let i=-3;i<=3;i++){
   const px=x+14.51*j,pz=z+i*4.24
   if(rand()<.139||!vacant(px,pz,13,3,.4))continue
   const n=pick([1,2,2,3,4,4,5])
   for(let k=0;k<n;k++)container(px,pz,k*2.59,pick(colors))
   solid(px,pz,12,2.47,n*2.59);reserve(px,pz,12,2.5)
   if(rand()<.36){
    stock?.add('barrel',px-6.8,0,pz,.25,.68,.94,.68)
    stock?.add('crate',px+6.84,0,pz,-.21,1.12,1.18,.94)
   }
  }
 }
 for(let line=0;line<4;line++){
  const x=1151+line*13
  box(x,-.28,744,6.4,.563,576,0x71685c,3,4)
  for(let s of [-1,1]){
   box(x+s*.82,.127,744,.133,.216,573,alloy)
   for(let k=0;k<7;k++)box(x+s*.82,.199,487+k*80,.134,.176,79.9,alloy,12,4)
  }
  for(let i=0;i<354;i++)box(x,.037,458+i*1.6,3.16,.119,.18,timber,5,1,true)
  const loadAt=525+line*67
  for(let k=0;k<11;k++){
   const z=loadAt+k*17.9
   box(x,1.41,z,3.58,.53,17.26,ink,12,4)
   for(let s of [-1,1])for(let r of [-1,1])round(x+s*.96,.72,z+r*6.31,.57,.33,ink,0,[0,0,PI/2])
   if(k<10){
    box(x,3.11,z,3.33,3.05,15.86,pick(colors),15,3)
    box(x,2.34,z,3.36,.25,15.94,ivory,14,4,true)
   }else{
    box(x,3.19,z,3.51,3.11,16.66,amber,12,3)
    box(x,4.76,z+4.62,3.58,2.47,6.72,ivory,11,3)
    box(x,6.06,z+4.62,3.72,.18,6.95,ink)
    box(x,2.12,z+8.47,3.31,.93,.17,ivory,14,2,true)
   }
   solid(x,z,3.56,17.6,4.73)
  }
 }
 sign(1142,6.52,912,-PI*.5,16,3.8,'Quaylink','Container Rail',ink,amber,2)
 box(1142.31,6.52,912,.55,3.85,16.1,ink)
 for(let j of [-1,1])box(1142.31,2.5,912+j*7.5,.28,5,.31,ink)
 // Tank farm and the silhouette of the main freight-lift bay.
 for(const [x,z] of [[556,957],[843,737],[1048,852],[485,765],[355,864],[1161,294]]){
  if(!vacant(x,z,56,38,.2))continue
  for(let i=-1;i<=1;i++){
   const tx=x+i*17,h=vary(15,28)
   round(tx,h*.5,z,7.56,h,0xc2c0a9);solid(tx,z,12,12,h)
   round(tx,h+.48,z,7.65,.89,0x8f9794,3)
   for(const y of [1,h-.39,h*.64])round(tx,y,z,7.665,.67,red)
   for(let k of [-1,1])box(tx+k*.53,h*.5+.7,z-7.89,.089,h+1.69,.089,alloy,0,0,true)
   for(let k=0;k<=h+.55;k+=.54)box(tx,k,z-7.89,1.1,.064,.064,ink,0,0,true)
  }
  round(x,4.5,z+11,1.04,61,0x98572f,0,[0,0,PI/2])
  reserve(x,z,60,33)
 }
 for(const [x,z] of [[730,972],[790,1155],[370,984],[1080,1148]])gantry(x,z)
 // Marina office, luxury guest villas and two connected rows of slips.
 const b=plot(-847,-103,30,35,'resort',1,12,'marina','Driftlight Marina')
 for(const [x,z] of [[-771,-351],[-1047,-363],[-1058,53],[-744,48],[-854,355],[-963,347],[-922,791],[-1038,834]]){
  if(!vacant(x,z,36,34))continue
  plot(x,z,29,32,'resort',x<-900?-1:1,12)
 }
 function landing(x,z,w,d){
  box(x,-.09,z,w,.242,d,0xb79a77,5,3)
  for(let k of [-1,1])for(let j=0;j<6;j++){
   const u=x+w*(j/5-.5),v=z+k*d*.46
   round(u,-.33,v,.163,2.62,timber)
   round(u,.929,v,.174,.124,ivory)
  }
  for(let k=0;k<4;k++){
   const px=x+w*(k/4-.36)
   box(px,.24,z,.15,.43,.15,ink,0,0,true)
   box(px,.49,z,.81,.093,.16,ink,0,0,true)
  }
 }
 landing(-837,-149,96,9)
 landing(-769,-149,32,9)
 sign(-843,5.5,-134,PI,16,3.11,'Driftlight','Marina • Luma Keys',sea,amber,1)
 box(-843,5.5,-133.79,16.21,3.33,.38,sea)
 for(let j of [-1,1])box(-843+j*7.78,2.07,-133.79,.26,4.36,.26,ink)
 // Small mast boats are moored clear of the playable slip.
 for(const [x,z] of [[-839,-164],[-809,-165],[-782,-169],[-757,-165],[-1017,201],[-971,204],[-1077,213]]){
  round(x,.235,z,2.53,1.53,0xecdfce,3,[PI,0,0],7.51)
  box(x,1.096,z,3.3,1.34,6.81,0xd8e2e0,11,4)
  box(x,1.91,z,3.42,.34,6.98,sea)
  round(x,9,z,.108,16.66,ivory)
  beam([x,1,z-6.66],[x,17,z],.034,alloy,true)
  beam([x,1,z+6.66],[x,17,z],.034,alloy,true)
  box(x,13.1,z+1.42,.1,1.76,2.69,red,53)
 }
 for(const [x,z] of [[-839,-428],[-1074,-258],[-1039,-176],[-974,-334],[-1039,-86],[-936,42],[-957,151],[-849,48],[-841,-58],[-828,149],[-766,-38],[-686,-55],[-964,447],[-791,358],[-1049,342],[-850,458],[-1080,785],[-959,814],[-842,766],[-852,956],[-939,967],[-1041,949],[-977,1051],[-859,1045]]){
  if(!vacant(x,z,32,27))continue
  const s=x< -900?1:-1
  const b=plot(x,z,18,18,'villa',s)
  b.title='Whitecap Villa '+(b.id+1)
  for(let side of [-1,1])palm(x+12*s,z+11.2*side,vary(1.04,1.44))
  if(vacant(x-s*18,z,8,16,.24)){
   box(x-s*18,.012,z,9.29,.107,16.73,ivory,2,2)
   box(x-s*18,.073,z,8.26,.023,15.49,0x59abcd,2,4)
   for(let k=-1;k<=1;k++)stock?.add('hedge',x-s*23.09,0,z+6*k,.084,1.1,1.33,5.97)
  }
 }
 // Reclaimed planks on timber piles and an open net shed. Water is
 // continuous under raised fishing huts and between the separate banks.
 for(const [x,z] of [[-590,589],[-441,808],[-193,942]]){
  box(x,-.082,z,35.84,.261,24.04,0xb3936c,5,3)
  for(let i=-3;i<=3;i++)for(const j of [-1,1]){
   const px=x+i*5.6,pz=z+11.41*j
   round(px,-.86,pz,.19,2.36,timber)
   beam([px,-.018,pz],[px+4.26,-1.52,pz],.15,timber)
  }
  const b=plot(x,z,17.7,16.3,'villa',-1)
  b.title='Cattail Lodge '+(b.id+1)
  box(x,.38,z+8.43,17.91,.68,.38,0x694e35,5,2)
  for(let k of [-1,1])beam([x+k*8,0,z+9.62],[x+k*6.3,2.93,z+8.2],.233,timber,true)
 }
 for(const [x,z] of [[-535,837],[-44,873],[-248,1030],[-267,603],[-536,686],[-55,712],[-450,978],[-567,916]]){
  if(vacant(x,z,29,23,1))plot(x,z,17.6,15,'villa',-1)
 }
 const px=-246,pz=868
 for(const s of [-1,1]){
  const z=pz+4.51*s
  round(px,3.88,z,3.6,7.76,0x818784);solid(px,z,6.2,6.2,7.76)
  round(px,8.36,z,3.79,1.64,0x946138,1)
  for(let i=0;i<6;i++)round(px,1.43*i,z,3.69,.151,0x58584d)
  round(px-6.61,1.84,z,.64,8.23,0x814224,0,[0,0,PI/2])
 }
 box(px-3.67,5.51,pz,.16,2.22,11.72,ink)
 sign(px-3.77,5.51,pz,-PI/2,11.5,2.1,'Old Kettle','Pump House',0x554835,amber,1)
 reserve(px,pz,25,24)
 // Marsh gauging channel. The maintenance walk turns inland here. Dry
 // land is unchanged; emergent reeds and stumps grow from the water.
 for(let k=0;k<23;k++){
  const z=1063+k*6.31
  const x=-252+sin(k*.49)*7.31
  for(let j=0;j<5;j++)reed(x+vary(-7,2),z+vary(-3,3),vary(1.83,3.41))
  if(k%2===0){
   tree(x,z,vary(6.8,13.6),'cypress')
   box(x,-.451,z,.7,1.18,.68,0x675543,5,2)
  }
  const u=-309-8*sin(k*.36)
  for(let j=0;j<4;j++)reed(u+vary(-3,3),z+vary(-3,3),vary(1.38,2.93))
  if(k>8&&k%3===0){
   tree(u,z,vary(8.2,15.1),'cypress')
   box(u,-.54,z,.58,1.34,.58,0x635035,5,2)
  }
 }
 for(const [x,z] of [[-271,1088],[-295,1124],[-267,1155]]){
  round(x,.664,z,.149,3.91,0x855734)
  box(x,1.18,z-.17,.48,3.38,.082,ivory,0,0,true)
  for(let k=0;k<17;k++)box(x+(k%5?.086:0),-.27+k*.179,z-.22,k%5?.26:.47,.063,.031,k%5?ink:red,0,0,true)
  box(x,2.94,z,.91,.23,.84,ink)
  box(x,3.23,z,.31,.57,.31,amber,54)
 }
 for(let k=0;k<5;k++)box(-308.7+k*4.3,.44,1109.38,3.9,.76,.21,ivory,14,1)
 for(let i=0;i<18;i++)round(-308+i*1.44,-.613,1110.31,.24,2.09,timber)
 // Airboat shelter, launch porch and hanging lanterns at the channel.
 for(const x of [-269,-407]){
  const z=x===-269?1046:1071
  reserve(x,z,24,20)
  box(x,.013,z,16,.18,12,0x917956,5,3)
  // The roof posts are kept out of the boarding corridor on both sides.
  for(const side of [-1,1]){
   const f=z+side*5
   box(x,4.933,f,13.26,.32,.29,timber,5,2)
   for(const i of [-1,1]){
    beam([x+i*6,3.76,f],[x+i*4.57,4.96,f],.239,timber,true)
    beam([x+i*6,4.91,f],[x,6.54,f],.233,timber,true)
    solid(x+6*i,f,.35,.35,5.07)
    box(x+6*i,.495,f,.429,.85,.429,0x5a6260,12,1,true)
   }
   box(x,5.71,f,.21,1.71,.239,timber,5,2,true)
   box(x+side*6,.94,z,.178,.161,9.8,0xb68a65,5,2,true)
   for(let i=-4;i<=4;i++)box(x+side*6,.509,z+i,.11,.788,.11,timber,5,1,true)
   solid(x+side*6,z,.18,9.71,.99)
  }
  box(x,4.412,z-5.18,6.18,1.12,.116,timber,5,2)
  sign(x,4.412,z-5.26,PI,6.02,1.04,'Vesper Landing','Airboat • Dock '+(x===-269?'01':'02'),0x274632,0xffde88,1)
  for(const j of [-1,1]){
   for(let k=0;k<16;k++)box(x+3.9*j,6.037,z-6.64+.883*k,8.5,.084,.074,0x968371,12,4,true,[0,0,-j*.235])
   stock?.add('barrel',x+4*j,.107,z+3.91,.8,.79,1.08,.79)
   stock?.add('crate',x+3.04*j,.107,z+4.2,-.59,.91,.88,.85)
  }
  for(const i of [-1,1]){
   for(const j of [-1,1])box(x+6*i,2,z+5*j,.35,6.11,.35,timber,5,2)
   box(x+3.9*i,5.89,z,8.52,.33,14.1,0x82523b,12,3,false,[0,0,-i*.235])
   box(x+i*4.2,4.73,z,.34,.76,.34,amber,54,0,true)
  }
  box(x,5.08,z+5,14,.29,.41,timber,5,3)
 }
}
