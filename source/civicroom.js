const {PI}=Math
const white=0xf1f5ed,ink=0x152b35,navy=0x20435e,brass=0xe5b76c,gray=0x939ea3,
 teal=0x307c78,ice=0xa0ece6,red=0xb52f2b

// Two street-level tenants in the original civic buildings. Their upper
// floors, rear entrances and lift cores stay on the shared space protocol.
export function civicRoom(clinic,p){
 const {H,at,box,egg,cyl,sign,block,solid,couch,point,neon,actor,planted,shadow,workstation,vending,camera,shelf}=p
 const c=clinic?teal:navy,accent=clinic?ice:brass
 const employee=clinic?'receptionist':'officer'
 // Quiet central aisle and full-width reception desk with a two-sided
 // monitor bank, published waiting information, forms and inlaid counter.
 at(-8.3,3.54,0,()=>{
  block(0,0,10.8,1,1.078,c,0,'metal')
  box(0,1.113,0,10.98,.113,1.124,white,5)
  box(0,.24,.55,10.85,.325,.062,gray,31)
  neon(0,1.027,.51,10.71,.033,.038,accent,1.5)
  sign(clinic?'W A L K   /   I N':'F R O N T   /   D E S K',0,.722,.513,3.46,.466,c,white,.34)
  block(0,-2.87,11.26,.23,H-.06,clinic?0xe4e8dc:0x955f43,clinic?5:1,'concrete')
  box(0,2.24,-2.734,10.73,1.79,.104,c)
  sign(clinic?'SOUTH    CLINIC':'E C I V    C I T Y    P A T R O L',.8,2.44,-2.661,8.17,.71,c,white,1.1)
  sign(clinic?'URGENT   CARE     •     24   HOURS':'CENTRAL    DIVISION',.81,1.817,-2.661,6.84,.297,c,accent,.8)
  if(clinic){
   box(-4.04,2.23,-2.645,1.18,.379,.117,red)
   box(-4.04,2.23,-2.646,.379,1.19,.118,red)
  }else{
   cyl(-4.13,2.22,-2.641,1.251,.078,1.251,brass,31,0,PI/2)
   cyl(-4.13,2.22,-2.571,1.09,.086,1.09,c,31,0,PI/2)
   for(let i=-1;i<=1;i++)box(-4.13+i*.164,2.21,-2.507,.095,.642-.18*Math.abs(i),.052,brass,31)
  }
  for(let k of [-1,1]){
   const x=k*2.93
   box(x,1.198,0,.56,.05,.325,ink)
   box(x,1.35,0,.068,.35,.077,gray)
   box(x,1.64,.05,.916,.521,.076,ink)
   box(x,1.64,.09,.822,.43,.021,white,24,0,0,0,.89)
   box(x+.62,1.194,.24,.39,.043,.41,white,5,.06)
   for(let j=-2;j<3;j++)box(x+.62,1.219,.24+j*.029,.29,.005,.012,ink)
   neon(x+.387,1.42,.099,.023,.021,.009,ice,2)
  }
  actor(employee,-1.81,-1.53,PI,'talk')
  actor(clinic?'nurse':'officer',3.63,-1.61,PI,'idle')
  actor('visitor',-2.14,1.59,0,'phone')
 })
 for(let k of [-1,1]){
  couch(-12.28,9.3+k*1.75,4.4,c,k>0?PI:0)
  couch(-5.78,9.3+k*1.75,4.4,c,k>0?PI:0)
 }
 planted(-15.78,7.23,1.44);planted(-2.54,10.76)
 vending(-12.96,-13.95,4.26,'W A T E R    /    C O F F E E')
 workstation(-8.32,-6.14,9.48,0xbfb9ab)
 shelf(-6.76,-13.83,6.9,2.571)
 actor(clinic?'physician':'clerk',-4.89,-8.75,PI,'idle')
 actor('visitor',4.11,8.18,PI,'phone')
 camera(-3.32,5.04,H-.78)
 if(clinic){
  for(let i=0;i<3;i++){
   const z=-6.56+6.69*i
   // Patient bays, wheeled stretchers, bedside monitors and curtain rails.
   at(10.84,z,PI/2,()=>{
    block(0,-2.52,5.33,.15,2.71,0xc1d4cd,5,'metal')
    box(0,1.38,-2.43,5.22,.33,.046,teal)
    sign('B A Y    /    0'+(i+1),0,2.19,-2.394,2.95,.38,teal,white)
    for(let s of [-1,1]){
     solid(1.04*s,-.53,1.25,2.68,.98,'metal')
     shadow(1.04*s,-.53,1.72,3.14)
     box(1.04*s,.569,-.53,1.26,.172,2.61,gray,31)
     box(1.04*s,.768,-.53,1.21,.26,2.47,0xeae9d6,2)
     box(1.04*s,.899,-.139,1.254,.143,1.47,0x95c6c8,2)
     egg(1.04*s,.923,-1.274,1.07,.28,.654,white,2)
     for(let n of [-1,1])for(let m of [-1,1]){
      cyl(1.04*s+n*.527,.327,-.53+m*1.111,.067,.509,.067,gray,31)
      cyl(1.04*s+n*.527,.101,-.53+m*1.111,.204,.116,.204,ink,31,0,0,PI*.5)
     }
     box(1.28*s,1.76,-2.241,.679,.472,.16,ink)
     box(1.28*s,1.76,-2.153,.586,.373,.021,white,24,0,0,0,.735)
    }
    cyl(0,H-.52,-.86,.087,5.77,.087,gray,31,0,0,PI/2)
    for(let j=0;j<11;j++)box(-2.33+j*.098,2.16,-.83,.123,H-1.11,.116,0xb6cfcc,2,j%2?.17:-.17)
   })
  }
  planted(15,12.57,1.5)
 }else{
  // Filing lockers and a briefing table, backed by the dispatch board.
  for(let i=-1;i<=1;i++){
   const x=8.87+i*3.63
   block(x,-6.82,3.38,.77,2.54,navy,31,'metal')
   for(let k=-1;k<=1;k++){
    const a=x+k*1.054
    box(a,1.24,-6.388,1.03,2.376,.098,0x77919e,31)
    for(let j=0;j<5;j++)box(a,2.19-.063*j,-6.325,.64,.025,.017,ink)
    box(a+.337,1.36,-6.286,.116,.385,.116,ink)
    box(a,1.66,-6.31,.4,.1,.041,white)
   }
   sign(['FILES','DESPATCH','ARCHIVE'][i+1],x,2.784,-6.413,3.38,.39,c,white)
  }
  block(9.8,-1.55,9.9,.45,H-.05,0xc6b699,5,'concrete')
  box(9.8,1.748,-1.262,9.79,2.32,.16,ink)
  for(let i=-1;i<=1;i++){
   box(9.8+i*3.14,1.8,-1.152,3.02,1.844,.081,white,i?24:22,0,0,0,.83)
   neon(9.8+i*3.14,.72,-1.148,.101,.038,.031,ice)
  }
  sign('D I S T R I C T      /      B R I E F I N G',9.8,3.27,-1.237,7.78,.46,navy,brass)
  workstation(9.84,4.97,8.58,0x816049)
  actor('officer',8.91,1.271,PI,'talk')
 }
}
