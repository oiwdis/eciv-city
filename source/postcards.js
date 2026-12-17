// Original vector illustrations. Each scene is drawn in a 400 × 220 artboard.
// Product silhouettes use the selected model's color, profile and wheels.
const routes=new Map()
function path(data){
 if(!routes.has(data))routes.set(data,new Path2D(data))
 return routes.get(data)
}
const hex=n=>'#'+(n>>>0).toString(16).padStart(6,'0')
const {PI,sin,cos,min,max,abs}=Math
const dark='#081725',ink='#132636',shell='#fff4da'
const skies={
 downtown:['#202954','#cc7084','#ffc577'],beach:['#215d81','#ff907d','#ffda80'],
 keys:['#12627b','#4ccabd','#ffe091'],swamp:['#19394f','#5aa9a1','#fadc91'],
 suburbs:['#263e72','#88badd','#ffd392'],port:['#33466a','#d78466','#ffcf75'],
 rough:['#211f44','#9b4b85','#ff8561'],country:['#347186','#f4ad6a','#ffe695'],
 airport:['#1d3760','#af94a1','#f4be86'],night:['#091524','#15425b','#36acb8']
}
export function postcard(t,x,y,w,h,o={},radius=13){
 const {c,box,dot,icon}=t
 c.save();c.beginPath();c.roundRect(x,y,w,h,radius);c.clip()
 c.translate(x,y);c.scale(w/400,h/220)
 const fill=(s,q)=>{c.fillStyle=q;c.fill(path(s))}
 const line=(s,q,width=1)=>{c.strokeStyle=q;c.lineWidth=width;c.stroke(path(s))}
 const place=(x,y,s,fn,sy=s)=>{c.save();c.translate(x,y);c.scale(s,sy);fn();c.restore()}
 const grad=(a,b,...colors)=>{
  const q=c.createLinearGradient(0,a,0,b)
  colors.forEach((v,i)=>q.addColorStop(i/(colors.length-1),v))
  return q
 }
 const sky=o.sky||'beach',tint=o.accent||'#66eddb',theme=skies[sky]||skies.beach
 const item=o.kind,card=item==='house',ground=item==='motor'||card
 const scene=!item||item==='story'||card||item==='motor'
 const palm=(a,b,s)=>place(a,b,s,()=>{
  fill('M-4 0Q9 -47 -5 -95 Q14 -52 4 0Z',dark)
  for(let i=0;i<9;i++){
   c.save();c.translate(-4,-93);c.rotate(-1.96+i*.47)
   const scale=.79+.2*cos(i*4.75)
   c.scale(scale,scale)
   fill('M0 0 Q18 -27 51 6 Q39 0 35 0 L31 -4 L32 -1 L28 -2 L25 -6 L26 -2 L20 -3 L17 -6 L18 -3 L9 -1 Z',dark)
   c.restore()
  }
 })
 function skyline(){
  for(let n=0;n<3;n++){
   const col=['#332e4c42','#122b4082','#0e2739'][n]
   for(let i=0;i<22;i++){
    const a=-22+i*21+sin(17*i+n*2)*6
    const urban=sky==='downtown'||sky==='rough'||sky==='suburbs'
    const f=sin(i*184.87+n*1.54)
    const ht=(.64+f*.35)*(urban?107:38)*(1-n*.21)*(a<110||a>238?1:.63)
    box(a,139-ht,16+f*4,ht+1,col)
    if(i%4===0)box(a+3,124-ht,2,17,col)
    if(n===2&&urban)for(let j=0;j<ht*.17;j++)if(sin(j*4.6+i*11)>.05)box(a+3,143-ht+j*5.5,5,1.6,'#ffcb78')
   }
  }
 }
 function motor(m){
  const paint=hex(o.paint??m.color??0xe77e56)
  const body=grad(63,167,'#ffffff',paint,paint,'#000611')
  const glass=grad(68,121,'#ddf8ff','#3f6475','#112337')
  const tire=(x,r=23)=>place(x,153,r/23,()=>{
   dot(0,0,25,dark);dot(0,0,18,'#25333c');dot(0,0,16,'#080f1a')
   const rim=o.rim||0
   for(let i=0;i<[5,9,14,6][rim];i++){
    c.rotate(2*PI/[5,9,14,6][rim])
    fill(rim===3?'M0 0L-7 -12L7 -14Z':'M0 0L-2 -16L3 -15Z',['#94a6ae','#415664','#df9c71','#e0e5df'][rim])
   }
   dot(0,0,5,'#334552');dot(0,0,2,'#ccd5d9')
  })
  box(37,160,326,11,'#00091388',5)
  if(m.air){
   if(m.type==='plane'){
    fill('M48 106L34 61L52 62L83 96L226 90Q233 63 275 76L302 100Q366 101 360 123Q292 143 181 128L72 120Z',shell)
    fill('M232 96Q256 58 294 99L270 99L266 83L264 99Z',ink)
    fill('M48 107L350 108L306 117L57 112Z',paint)
    fill('M124 161L211 112L261 112L166 161Z',paint)
    line('M243 123L238 154M312 123L321 154',shell,4)
    dot(238,154,9,ink);dot(321,154,7,ink)
    line('M361 79L361 153',dark,4)
   }else{
    line('M130 154L315 154L333 148M242 128L256 154M189 124L178 154M221 41L221 89M83 44L366 44',ink,5)
    fill('M32 47L45 41L80 86L168 95Q266 39 319 123Q324 146 219 138L140 111L61 99Z',paint)
    fill('M224 82Q278 67 312 119L274 117L250 86L255 113L222 113Z',ink)
    line('M31 61L83 130M25 112L90 77',ink,4)
   }
  }else if(m.water){
   fill('M45 125L255 125L356 112L312 152L79 152Z',shell)
   fill('M62 141L324 136L293 166L82 161Z',paint)
   fill('M101 123L114 100L175 100L162 77L194 77L227 101L277 123Z',glass)
   line('M166 74L196 74L228 102M107 122L217 122',shell,4)
   if(m.type==='airboat'){
    dot(90,92,39,dark);dot(90,92,34,'#687377')
    line('M90 64L90 121M62 92L118 92M71 70L110 113M70 112L109 71',dark,5)
   }
  }else if(m.type==='bike'){
   tire(118,28);tire(284,28)
   line('M118 152L194 144L224 108L158 107L118 152L175 116M285 152L234 63L210 63',shell,6)
   fill('M103 89L174 99Q209 64 231 90L251 112L207 149L164 143L141 107Z',body)
   fill('M171 113L210 117L190 146L160 141Z',ink)
   fill('M248 96L240 59L274 91Z',paint)
  }else{
   const [length,,height,,wheelbase,r]=m.body
   const wide=min(1.08,max(.82,length/4.7))
   c.translate(200*(1-wide),0);c.scale(wide,1)
   const lift=(1.52-height)*42
   const cabin=m.type==='van'?0:m.type==='pickup'?1:m.type==='sport'?2:m.className==='Compact'||m.className==='SUV'?3:4
   const roofs=[
    'M55 116L61 76Q64 60 81 60L248 60Q272 61 303 114Z',
    'M172 120L174 65L247 66L292 113Z',
    'M68 115L139 73Q167 62 223 69L294 113Z',
    'M67 121L88 72L216 72Q242 73 292 117Z',
    'M68 119L121 75Q137 68 215 72Q244 75 292 118Z']
   c.save();c.translate(0,lift*.48)
   fill(roofs[cabin],body)
   fill(['M198 72L248 72Q264 72 288 106L198 106Z','M181 72L245 72L277 105L181 105Z','M111 103L145 78Q176 70 217 75L268 103Z','M78 108L98 78L217 78Q239 79 275 108Z','M104 108L132 80L212 77Q235 77 275 108Z'][cabin],glass)
   line('M186 75L193 111',dark,6)
   c.restore()
   const edge=cabin===2?8:lift*.38
   c.save();c.translate(0,edge*162/59);c.scale(1,1-edge/59)
   fill('M45 112L117 103L278 104L332 110Q354 112 359 130L357 151Q330 163 302 162L58 162L39 151L39 126Z',body)
   fill('M41 125L160 124L337 114L354 121L182 133L42 130Z','#ffffff45')
   fill('M43 146L279 136L354 150L354 157L51 162Z','#020b1757')
   fill('M319 115L348 116L355 126L330 124Z','#fff7d0')
   fill('M44 117L70 117L62 130L40 129Z','#ff5544')
   line('M193 106L192 147L265 147L275 106M126 110L134 147L190 147','#10213080',1.5)
   box(204,115,14,3,dark,1);box(143,115,14,3,dark,1)
   c.restore()
   if(m.className==='Police')box(151,69+lift/2,44,5,'#bbf5ff',2)
   if(m.className==='Ambulance'){box(100,73,10,30,'#d74e46');box(90,83,30,10,'#d74e46')}
   const axles=wheelbase/length*165
   tire(200-axles,r*67);tire(200+axles,r*67)
  }
 }
 function house(){
  const tower=['maris','skyHome'].includes(o.id)
  const color=o.id==='cypressHome'?'#dd985e':o.id==='fieldHome'?'#f4875b':shell
  if(tower){
   const roof=o.id==='skyHome'?39:72
   box(133,roof,146,182,ink);box(103,roof+30,32,171,dark)
   box(256,roof-12,22,28,dark);box(136,roof-7,142,7,color)
   for(let k=roof+8;k<195;k+=23){
    for(let i=0;i<8;i++)box(144+i*17,k,13,15,sin(i*k)>.12?'#ffb15b':'#4b6975')
    box(128,k+17,160,3,color)
   }
  }else{
   box(98,105,201,67,ink)
   fill('M108 103L188 58L267 103Z',color)
   fill('M77 106L188 46L306 106L288 106L188 59L96 109Z',dark)
   box(221,71,68,99,'#182639')
   for(let i=0;i<5;i++)box(112+i*34,115,28,38,i%2?'#ffa952':'#ffcb79')
   for(let i=0;i<5;i++)box(104+i*45,106,4,67,shell)
   box(92,104,201,5,color);box(93,168,217,8,color)
   for(let i=0;i<4;i++)box(103+i*58,174,6,17,dark)
   box(276,108,48,61,'#243348')
   box(262,98,71,10,'#ffeecc')
   line('M79 194L114 171L269 172',shell,3)
  }
  box(0,190,400,37,dark)
  palm(319,194,1.32);palm(69,193,.94)
 }
 function apparel(){
  if(o.accessory&&o.variant===0){
   t.portrait(o.person,200,109,74)
  }else if(o.accessory==='hat'){
   if(o.variant===2){
    fill('M133 127L149 63Q187 52 251 63L267 127Z','#dbba82')
    box(135,100,130,18,'#8d6337')
    fill('M132 117L268 117L297 152Q200 177 103 152Z','#e2cd9c')
    line('M108 145Q200 167 292 145','#987f56',2)
   }else if(o.variant===3){
    fill('M136 148Q130 48 200 48Q270 48 264 148Z','#c25446')
    for(let i=0;i<6;i++)box(150+18*i,78-8*sin(i*.6),5,61,'#7b313f55',3)
    box(129,119,142,39,'#ee7854',9);box(212,125,28,20,shell,3)
   }else{
    fill('M123 136Q116 53 186 53Q251 49 261 130Z','#bca885')
    box(121,124,142,20,ink,6)
    fill('M147 142Q225 116 281 145Q302 154 245 162Z','#428078')
   }
  }else if(o.accessory==='shades'){
   const frame=['',dark,'#ffc578','#a4b4c6'][o.variant]
   for(const a of [145,254]){
    if(o.variant===1){box(a-46,83,92,70,dark,22);box(a-40,89,80,58,'#2d3b4e',18)}
    else{dot(a,117,47,frame);dot(a,117,42,dark);dot(a,117,36,o.variant===2?'#aa5f38':'#214052')}
    place(a,118,1,()=>fill('M-34 -6Q-24 -41 11 -31L-22 21Z','#ffffff4f'))
   }
   line('M189 111Q201 103 211 111M99 92L71 84M297 92L324 84',frame,7)
   if(o.variant===3)line('M142 70L256 70',frame,6)
  }else if(o.accessory==='ink'){
   if(o.variant===2)line('M118 139L160 78L200 139L198 47M202 139L242 78L283 139M174 153L200 170L227 153',tint,9)
   else{
    if(o.variant===3){dot(236,77,28,tint);dot(247,67,26,'#1e4455')}
    for(let k=o.variant===3?1:0;k<3;k++)place(113,63+29*k,1,()=>line('M0 13Q40 -14 80 14Q122 43 171 14',tint,9))
   }
  }else if(o.accessory==='hair'){
   t.portrait(o.person,200,109,74)
   if(o.variant===1)for(let i=0;i<8;i++)dot(156+12*i,70-sin(i*.45)*21,13,'#25303b')
   if(o.variant===2)fill('M154 87Q142 49 195 42L238 31Q254 76 216 74L177 66Z','#d1dbe5')
   if(o.variant===3)dot(158,63,24,'#25303b')
  }else{
   const thread=hex([0xd34b25,0x139685,0x2758a2,0xf1e2c6,0x242537,0xedaa31][o.index])
   const shape='M116 73L165 44L179 41Q200 66 221 41L235 44L284 73L265 119L235 106L244 182L156 182L164 106L135 119Z'
   fill(shape,thread);line(shape,'#ffffff66',1.5)
   fill('M116 73L165 44L150 109L135 119Z','#ffffff30')
   fill('M235 47L237 105L264 119L283 73Z','#04131b33')
   fill('M167 93L171 159L194 181L157 181Z','#020e212e')
   line('M178 43 Q201 76 222 43M158 174L242 174M120 83L146 104M253 104L280 81','#08172166',3)
   dot(220,89,10,dark);dot(220,89,7,'#ffc05b')
   box(213,89,14,2,dark)
  }
 }
 function lunch(){
  if(o.index===0){
   fill('M151 58L242 58L230 183L170 183Z','#f2be85')
   fill('M157 84L237 84L226 174L174 174Z','#ef7356')
   line('M218 103L232 36L256 27',shell,6)
   dot(157,65,30,'#568f4a');dot(157,65,26,'#e9e5a3');dot(157,65,22,'#ff7663')
   line('M154 60L236 60',shell,4)
  }else{
   box(81,164,240,10,shell,5)
   fill('M107 104 Q120 44 197 44Q278 44 294 104Z','#ffc564')
   for(let k=0;k<8;k++)box(138+k*17,78+sin(k*7)*6,7,3,shell,2)
   box(102,104,201,15,'#8ac65f',7);box(106,119,186,13,'#f45142',5)
   box(110,127,181,19,'#974833',9);box(108,146,185,18,'#fba64d',6)
   fill('M127 121L274 121L263 151L246 128L163 144Z','#ffdb66')
   if(o.index===2){
    for(let i=0;i<6;i++)place(98+i*6,128,1,()=>{c.rotate(i*.12-.32);box(-9,-83+i*2,12,91,'#ffc857',3)})
    fill('M67 86L151 86L141 163L81 163Z','#eb6148')
    dot(109,121,17,'#eed789')
   }
  }
 }
 box(0,0,400,220,scene?grad(0,171,...theme):grad(0,220,'#1c4256','#153142','#0b1c2a'))
 if(scene){
  const r=ground?48:59
  dot(247,86,r,'#ffe4a2')
  for(let i=0;i<6;i++)box(145,92+i*7,182,1+i*.65,'#d75b5152')
  if(sky==='port'){
   for(const s of [130,290])place(s,144,1,()=>{
    line('M-45 0L-18 -60L12 -60L35 0M-18 -60L-6 -96L12 -60L73 -56L-55 -56M-37 -58L-6 -96L57 -59',ink,4)
    line('M53 -58L53 -22',ink,1.5);box(41,-22,23,13,ink)
   })
  }
  if(sky==='beach'){
   dot(101,87,48,ink);dot(101,87,45,'#d99176')
   place(101,87,1,()=>{
    for(let k=0;k<18;k++){
     c.rotate(PI/9);line('M0 0L0 46',ink,1.6);box(-5,46,10,7,ink,2)
    }
    line('M-28 67L0 0L28 67',ink,6);dot(0,0,7,ink)
   })
  }
  if(sky==='airport')fill('M106 72L157 66L110 36L132 35L196 61L273 59Q296 68 253 71L193 72L141 96L126 97L154 73L105 79L87 60L98 60Z',ink)
  if(sky==='swamp'||sky==='country'){
   fill('M0 101Q90 87 169 127Q308 86 400 103V160H0Z','#254c56')
   for(let j=0;j<36;j++){
    const a=j*11.9,d=sin(j*5)*12
    box(a,131+d,2,28,ink);dot(a,125+d,6+d*.24,ink)
   }
  }else skyline()
  box(0,139,400,82,grad(139,219,'#247887','#0a2436'))
  for(let j=0;j<41;j++){
   box(154+106*cos(j*2.8)+69*sin(j*.73),139+j*2,9+22*abs(cos(j*32)),1.4,j%4?'#b4f7ef5a':'#ffd27aaf')
  }
  if(item==='motor'&&!o.model.water&&!o.model.air){
   box(0,130,400,90,grad(130,220,'#435865','#192532'))
   box(0,168,400,2,'#d5a577')
  }
  if(!ground){palm(21,178,1.38);palm(360,206,1.88)}
  if(card)house()
  if(item==='motor')place(0,0,1,()=>motor(o.model))
 }else{
  for(let i=-5;i<19;i++)place(i*22,0,1,()=>line('M0 221L124 0','#ffffff08',3))
  dot(200,117,87,tint+'24');dot(200,117,71,tint+'17')
  box(129,179,142,9,'#05111b8c',5)
  if(item==='lunch')lunch()
  else if(item==='apparel')apparel()
  else{
   icon(o.symbol||'gear',200,109,96,tint,1.28)
   for(let i=0;i<6;i++)box(164+i*12,178,8,4,i<(o.charges??6)?tint:'#35545c',2)
  }
 }
 box(0,177,400,43,grad(177,220,'#07131f00','#07131f66'))
 c.restore()
}
