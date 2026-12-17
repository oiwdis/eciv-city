import {RoundedBoxGeometry} from './RoundedBoxGeometry.js'
import {floorLighting} from './bounce.js'
import {surfaceGLSL} from './surface.js'
import * as T from './three.module.min.js'

// Materials and illustrated merchandise for every address share this small atlas.
// Each streamed floor gets its own canvas of shop signs and wayfinding labels.
const pi=Math.PI
export function rng(seed){
 let n=seed>>>0
 return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
function sheet(w,h){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function atlas(){
 const t=sheet(2048,1024),c=t.image.getContext('2d'),r=rng(1908)
 const fill=(x,y,w,h,v)=>{c.fillStyle=v;c.fillRect(x,y,w,h)}
 const circle=(x,y,R,v)=>{c.fillStyle=v;c.beginPath();c.arc(x,y,R,0,2*pi);c.fill()}
 const text=(v,y,size,col='#fff1d1',x=128,w=224)=>{
  c.font=`900 `+size+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(v,x,y,w)
 }
 const noise=(amount=.12)=>{
  for(let j=0;j<14500;j++)fill(r()*256,r()*256,1+r()*1.5,1,`rgba(30,20,10,`+(r()*amount)+')')
 }
 const colors=['#fb7147','#1b908c','#b5ceda','#e0ae3b','#ce3350','#264a5a','#cc5e42','#f3d36c']
 const pick=()=>colors[r()*8|0]
 function tile(i,bg,draw){
  c.save();c.translate(i%8*256,(i>>3)*256);c.beginPath();c.rect(0,0,256,256);c.clip()
  fill(0,0,256,256,bg);draw?.();c.restore()
 }
 tile(0,'white')
 tile(1,'#f9ebde',()=>{
  for(let i=0;i<460;i++){
   c.strokeStyle=`rgba(77,39,12,`+r()*.2+')';c.lineWidth=.2+r()*1.7;c.beginPath()
   const y=r()*256,phase=r()*6
   for(let x=0;x<=256;x+=4)c.lineTo(x,y+3*Math.sin(x*.03+phase)+Math.sin(x*.018+y*.05))
   c.stroke()
  }
 })
 tile(2,'#faf9f7',()=>{
  for(let i=0;i<256;i+=4){fill(i,0,1,256,'#0002');fill(0,i,256,1,'#0003')}
  noise(.27)
 })
 tile(3,'#fdf7ee',()=>{
  for(let i=0;i<2300;i++)circle(r()*256,r()*256,r()*1.7,['#1d23251f','#86744a44','#fff7edba'][i%3])
 })
 for(let k of [4,5,11])tile(k,'#8a8381',()=>{
  const n=k===11?8:4,s=256/n
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   fill(x*s,y*s,s-1,s-1,k===4&&(x+y)%2?'#313c40':'#fffdf9')
   fill(x*s,y*s,s-1,s-1,'rgba(43,27,10,'+r()*.064+')')
   fill(x*s,y*s,s-1,1,'#15191938')
  }
  noise()
 })
 tile(6,'#79543b',()=>{
  for(let y=0;y<256;y+=24){
   const d=1+r()*88
   for(let x=-d;x<256;x+=128)fill(x,y,127,23,`hsl(34,50%,`+(72+r()*20)+'%)')
   for(let i=0;i<39;i++)fill(r()*256,y+r()*24,r()*116,.4,'#74512c36')
  }
  noise()
 })
 tile(7,'#e7c292',()=>{
  for(let a of [4,11,19,31,112])fill(a,a,256-a*2,256-a*2,a===112?'#b3482b':a===4||a===19?'#292e36':a===11?'#b96b45':'#ddae79')
  c.translate(128,128)
  for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){
   c.save();c.translate(x*37,y*37);c.rotate(Math.PI/4)
   for(let a of [12,9,6,3]) fill(-a,-a,2*a,2*a,a===12?'#413937':a===6?'#b05736':'#f4d7b1')
   c.restore()
  }
  c.translate(-128,-128);noise(.4)
 })
 tile(8,'#a87442',()=>{
  fill(0,5,256,247,'#dfbd8b');fill(108,0,40,256,'#94563264')
  fill(12,150,92,81,'#f2e8c8');text('↑  ↑',191,39,'#383423',58,75)
  for(let i=135;i<232;i+=2+r()*4)fill(i,170,r()*4,41,'#463621')
  text('EC   /   042',226,15,'#463621',182,104);noise()
 })
 tile(9,'#b39a87',()=>{
  for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
   const x=i*64+32*(j%2)
   fill(x,j*32,61,29,'hsl(18,42%,'+(r()*16+56)+'%)');fill(x,j*32+26,61,4,'#522f1e52')
  }noise(.34)
 })
 tile(10,'#dfdfdb',()=>{
  for(let dx of [23,233])for(let dy of [23,233])circle(dx,dy,3,'#827975')
  fill(0,0,256,2,'#56534e');fill(0,0,2,256,'#56534e');noise(.4)
 })
 for(let i of [12,13,21])tile(i,i===21?'#f4d0a2':i===12?'#f5b075':'#76aebd',()=>{
  circle(i===13?81:155,93,46,i===21?'#fc6539':'#ffdea0')
  for(let j=0;j<5;j++){
   c.fillStyle=['#a95442','#e58744','#2e9394','#124965','#203442'][j]
   c.beginPath()
   for(let x=-5;x<265;x+=5)c.lineTo(x,140+j*23+Math.sin(x*.017+j+i)*((4-j)*16)+r()*4)
   c.lineTo(260,256);c.lineTo(-2,256);c.fill()
  }
  text(['SUNWASH','CALORA','','','','','','','','ECIV CITY'][i-12],31,27,'#183442')
  text('C O A S T    &    H A R B O R',235,11);noise()
 })
 tile(14,'#eead29',()=>{
  for(let i=-8;i<8;i++){
   c.beginPath();c.moveTo(64*i,0);c.lineTo(64*i+32,0);c.lineTo(64*i+288,256);c.lineTo(64*i+256,256);c.fillStyle='#1b2022';c.fill()
  }noise(.25)
 })
 tile(15,'#170f35',()=>{
  circle(128,137,72,'#fa5a56')
  for(let j=0;j<13;j++)fill(0,132+j*7,256,1+j*.41,'#271c45')
  fill(0,171,256,85,'#241647')
  for(let j=0;j<16;j++){fill(0,172+j*j,256,1,'#45e1df');c.beginPath();c.moveTo(128,166);c.lineTo(53*j-247,256);c.strokeStyle='#54c6dc';c.stroke()}
  text('RIFT',56,53,'#69f1ef');text('T  A  X  I',93,22);text('PUSH    START',224,15,'#ffee6a')
 })
 for(let i of [16,17,26,27])tile(i,i===26?'#674934':'#1e2830',()=>{
  for(let j=0;j<4;j++){
   const base=(j+1)*64-5
   for(let x=3;x<251;){
    const h=i===16?41:i===27?20+36*r():27+25*r(),w=i===16?16:i===27?6+11*r():15+20*r(),c=pick()
    fill(x,base-h,w,h,c)
    if(i===16||i===17)fill(x+w*.26,base-h-9,w*.48,10,c)
    fill(x+1,base-h*.76,w-1,h*.26,i===27?'#ecd9abaa':'#e6f0e6cf')
    fill(x+1,base-h,2,h,'#fff5');fill(x+w*.74,base-h,w*.26,h,'#0002')
    fill(x+2,base-h*.42,w-5,1,'#fff8')
    x+=w+2
   }
   fill(0,base,256,5,i===27?'#a77846':'#d5dadc')
   if(i!==27)for(let x of [8,72,136,200])fill(x,base,21,4,'#ffb843')
  }
 })
 tile(18,'#173338',()=>{
  text('THE  GRIDDLE',32,24)
  fill(15,51,226,1,'#d0a574')
  ;['Sunrise stack','Two eggs on rye','Daybreak roll','Citrus shake','Filter coffee'].forEach((s,i)=>{
   c.font='bold 16px Arial';c.fillStyle='#ffecd1';c.textAlign='left';c.fillText(s,20,83+i*34)
   c.fillStyle='#ffa85d';c.fillText(['8.5','6','9','4','3'][i],201,83+i*34)
  })
 })
 tile(19,'#377168',()=>{
  circle(128,103,56,'#e9a451')
  for(let i=0;i<7;i++)fill(0,100+12*i,256,3+i,'#377168')
  text('P A L M   C U T',197,25)
 })
 tile(20,'#1e494d',()=>{
  fill(24,19,208,219,'#c2b687')
  for(let i=0;i<8;i++){fill(29+i*26,11,2,219,'#1e494d');fill(21,30+i*27,211,2,'#1e494d')}
  for(let i=0;i<13;i++)fill(31+26*(r()*8|0),29+27*(r()*8|0),20,21,'#967859')
  for(let i=0;i<4;i++)circle(30+188*r(),40+160*r(),5,'#d84120')
  noise()
 })
 tile(22,'#fff8ed',()=>{
  for(let i of [2,8,17,21]){c.strokeStyle='#43251247';c.lineWidth=2;c.strokeRect(i,i,256-i*2,256-i*2)}
  fill(214,40,8,82,'#937c5a')
 })
 tile(23,'#294956',()=>{
  for(let x=6;x<256;x+=31)for(let y=7;y<256;y+=28)fill(x,y,27,25,'#d9ccd1')
  for(let x=7;x<256;x+=31)fill(x+15,71,9,4,'#343535')
 })
 tile(24,'#253340',()=>{
  fill(9,9,238,23,'#53b5b8');fill(9,38,63,201,'#364b5a')
  for(let i=41;i<232;i+=9){fill(12,i,r()*52,2,'#d7a877');fill(80,i,22+r()*138,2,'#d2d9d6')}
 })
 tile(25,'#f3eeec',()=>{
  for(let y=0;y<256;y+=4)fill(0,y,256,1,'#0002')
 })
 tile(28,'#ede1cc',()=>{for(let y=67;y<199;y+=36)fill(0,y,256,24,'#bd432d')})
 tile(29,'#474f54',()=>{for(let y=0;y<256;y+=12)fill(0,y,256,7,'#929b99')})
 tile(30,'#ece4d0',()=>{for(let y=0;y<256;y+=12)fill(0,y,256,1,'#6a584d')})
 tile(31,'#c8d4d8',()=>noise(.15))
 return t
}
const unit={bevel:new RoundedBoxGeometry(1,1,1,1,.034),box:new T.BoxGeometry(),round:new T.CylinderGeometry(.5,.5,1,12),oval:new T.SphereGeometry(.5,10,6),taper:new T.CylinderGeometry(.34,.5,1,16)}
let paint,smudge
const stamp=new T.Object3D(),rgb=new T.Color()
function shadowMap(){
 const t=sheet(128,128),c=t.image.getContext('2d'),a=c.createRadialGradient(64,64,3,64,64,64)
 a.addColorStop(0,'#140e0be0');a.addColorStop(.55,'#1c1211ac');a.addColorStop(1,'#0000')
 c.fillStyle=a;c.fillRect(0,0,128,128)
 return new T.MeshBasicMaterial({map:t,transparent:true,opacity:.77,depthWrite:false})
}

// Generate shared surface art once behind the launch screen. Doing the
// noise passes and first GPU upload at the first window can miss frames.
export function warmRoomArt(renderer){
 renderer.upload(paint??=atlas())
 renderer.upload((smudge??=shadowMap()).map)
}

// Matrix and color batches keep draw calls independent of furniture count.
export function roomPainter(root,cfg){
 const entries=new Map(),stains=[],labels=sheet(1024,1024),tiles=new Map()
 const c=labels.image.getContext('2d'),own=[]
 const material=new T.MeshStandardMaterial({map:paint??=atlas(),roughness:.72})
 const sun=new T.Vector4(),glow={value:1},irradiance={value:null}
 const lamps=new T.Vector4(cfg.w/2,cfg.d/2,cfg.spacing,cfg.h)
 const tones=new T.Color(cfg.tint),hues=cfg.hues.map(color=>new T.Color(color))
 const spots=[new T.Vector2(500,500),new T.Vector2(500,500)]
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{scan_pbr:{value:cfg.atlas?.pbr},scan_pbrN:{value:cfg.atlas?.pbrN},windowSun:{value:sun},extraRoom:{value:labels},roomLight:glow,roomField:irradiance,roomDim:{value:lamps},roomTint:{value:tones},
  roomNeonA:{value:spots[0]},roomNeonB:{value:spots[1]},roomGlowA:{value:hues[0]},roomGlowB:{value:hues[1]}})
  shader.vertexShader='attribute vec4 decor; varying vec4 painting; varying vec3 inRoom; varying vec4 faceShade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   inRoom=(instanceMatrix*vec4(position,1.)).xyz;
   mat3 axes=mat3(instanceMatrix);
   vec3 dims=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
   faceShade=vec4(normalize(axes*(normal/max(dims,vec3(.000001)))),position.y+.5);
   painting=vec4(uv*decor.yz,decor.x,decor.w);
  `)
  shader.fragmentShader='uniform sampler2D scan_pbr,scan_pbrN;\n'+surfaceGLSL+'varying vec3 inRoom; varying vec4 faceShade; varying vec4 painting; uniform sampler2D extraRoom,roomField; uniform vec4 windowSun,roomDim; uniform vec2 roomNeonA,roomNeonB; uniform vec3 roomTint,roomGlowA,roomGlowB; uniform float roomLight;\n'+shader.fragmentShader.replace('#include <color_fragment>','').replace('#include <map_fragment>',`
   #include <color_fragment>
   float tile=floor(painting.z+.5);
   vec2 coord=fract(painting.xy)*.978+.011;
   if(tile>=32.){
    vec2 off=vec2(mod(tile-32.,2.),15.-floor((tile-32.)*.5));
    diffuseColor*=texture2D(extraRoom,(coord+off)*vec2(.5,.0625));
   }else if(tile>.5){
    vec2 stepUV=vec2(.125,.25);
    vec2 off=vec2(mod(tile,8.),3.-floor(tile/8.));
    diffuseColor*=textureGrad(map,(coord+off)*stepUV,dFdx(painting.xy)*stepUV,dFdy(painting.xy)*stepUV);
   }
   bool ceramic=tile==4.||tile==5.||tile==11.;
   bool trim=tile==0.&&painting.w==0.;
   vec3 grainNormal=vec3(0.);
   float reliefR=-1.;
   if(ceramic||trim||tile==1.||tile==2.||tile==3.||tile==6.||tile==29.||tile==31.){
    float layer=ceramic?2.:tile==1.||tile==6.?3.:tile==2.?7.:tile==3.?10.:tile==29.?8.:tile==31.?4.:9.;
    vec2 surf=abs(faceShade.y)>.59?inRoom.xz:vec2(inRoom.x+inRoom.z,inRoom.y);
    vec3 eye=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
    EcivSurface detail=ecivPBR(layer,surf*(ceramic?.32:tile==1.?.59:1.26),eye.xzy,ceramic?.017:0.);
    float grain=dot(detail.color,vec3(.299,.587,.114));
    float base=layer==3.?.095:layer==7.?.19:layer==8.?.056:layer==2.?.227:layer==9.?.41:.21;
    diffuseColor.rgb*=mix(1.,clamp(grain/base,.44,1.36),trim?.29:.61);
    grainNormal=vec3(detail.slope.x,0.,detail.slope.y)*(ceramic?.32:.16);
    reliefR=detail.roughness;
   }
   vec2 floorP=inRoom.xz;
   vec2 edge=roomDim.xy-abs(floorP);
   float distWall=min(edge.x,edge.y);
   vec2 footprint=clamp(floorP/(roomDim.xy*2.)+.5,.004,.996);
   vec4 field=texture2D(roomField,footprint*vec2(1.,128./132.));
   float floorContact=mix(field.b,1.,smoothstep(.02,.52,inRoom.y));
   float edgeAO=(.53+.47*smoothstep(0.,.84,distWall))*floorContact;
   float pools=field.r;
   float lantern=field.g*(1.-smoothstep(2.4,4.3,inRoom.y));
   float ceiling=max(0.,roomDim.w-inRoom.y);
   float bounce=.054+.14*exp(-.4*distWall)+.12*field.a;
   float facing=.91+.22*faceShade.x+.16*faceShade.z+.38*faceShade.y;
   float contact=.77+.23*smoothstep(-.025,.24,faceShade.a);
   float roomIrradiance=(bounce+pools*.89)*edgeAO*contact;
   vec3 aura=roomGlowA*exp(-.23*dot(floorP-roomNeonA,floorP-roomNeonA))
            +roomGlowB*exp(-.23*dot(floorP-roomNeonB,floorP-roomNeonB));
   // Intersect the light ray with the closest aperture, including its mullions.
   vec2 reach=(roomDim.xy-sign(windowSun.xz)*floorP)/max(abs(windowSun.xz),vec2(.001));
   float travel=min(reach.x,reach.y);
   float wy=inRoom.y+windowSun.y*travel;
   vec2 hit=floorP+windowSun.xz*travel;
   // A 128 column profile is baked from actual breakable facade panes.
   // Project daylight through open areas only, including the real sill.
   float row=reach.x<reach.y?(windowSun.x>0.?0.:1.):(windowSun.z>0.?2.:3.);
   float lateral=reach.x<reach.y?-hit.y*sign(windowSun.x)/roomDim.y:hit.x*sign(windowSun.z)/roomDim.x;
   vec3 opening=texture2D(roomField,vec2(.5+.5*lateral,(128.5+row)/132.)).rgb;
   vec2 gap=opening.xy*roomDim.w;
   float sunPatch=opening.z*smoothstep(gap.x-.086,gap.x+.086,wy)*(1.-smoothstep(gap.y-.105,gap.y+.105,wy));
   float direct=sunPatch*max(0.,dot(faceShade.xyz,windowSun.xyz))*windowSun.w*smoothstep(.01,.16,windowSun.y);
   totalEmissiveRadiance+=diffuseColor.rgb*(vec3(2.58,2.09,1.51)*direct*floorContact+vec3(.21,.29,.41)*exp(-.33*distWall)*windowSun.w);
   float modest=mix(facing*contact,1.,min(1.,painting.w));
   float warmth=clamp((lantern*.91+pools*.35)*roomLight,0.,1.);
   diffuseColor.rgb*=mix(vec3(.86,.89,.98),vec3(1.14,1.01,.85),warmth);
   diffuseColor.rgb*=edgeAO*(.43+.357*smoothstep(-.05,.58,inRoom.y)+.286*pools+.19*lantern)*modest;
   if(tile==10.&&faceShade.y>.9){
    vec2 grease=vec2(.61,1.36)*floorP;
    float slick=smoothstep(.44,.73,ecivField(grease*.63)+.23*ecivField(grease*2.9));
    float tread=1.-smoothstep(.061,.149,abs(abs(floorP.x)-1.064));
    diffuseColor.rgb*=1.-.27*slick-.34*tread*(.4+.6*slick);
    reliefR=.78-.46*slick;
   }
   if(tile==4. || tile==5. || tile==6.){
    vec2 projected=-normalize(vViewPosition).xy;
    float trace=abs(projected.x)+.28*abs(projected.y);
    totalEmissiveRadiance+=roomLight*roomTint*(.011+.038*pools)*trace;
   }
   vec3 localGlow=vec3(1.07,.62,.29)*lantern*.89;
   totalEmissiveRadiance+=diffuseColor.rgb*(roomLight*(painting.w+roomTint*roomIrradiance*.62
                  +localGlow+aura*(1.24+.53*exp(-2.*ceiling))));
  `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    if(tile==31.)roughnessFactor=.23;
    if(tile==4.||tile==5.||tile==11.)roughnessFactor=faceShade.y<-.5?.86:.34;
    if(tile==6.||tile==3.)roughnessFactor=.42;
    if(reliefR>=0.)roughnessFactor=mix(roughnessFactor,reliefR,.28);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   normal=normalize(normal+mat3(viewMatrix)*grainNormal);
  `).replace('#include <metalnessmap_fragment>',`
    float metalnessFactor=tile==31.?.78:tile==29.?.6:.03;
  `)
 }
 const colorHex=color=>'#'+new T.Color(color).getHexString()
 function label(text,bg,fg,style='900'){
  const key=[text,bg,fg,style].join('*')
  if(tiles.has(key))return tiles.get(key)
  const i=tiles.size
  if(i>=32)return 0
  tiles.set(key,32+i);c.save();c.translate(i%2*512,(i>>1)*64)
  c.fillStyle=colorHex(bg);c.fillRect(0,0,512,64)
  c.fillStyle=colorHex(fg);c.font=style+' 48px Arial';c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,256,35,470);c.restore()
  return 32+i
 }
 let ox=0,oz=0,yaw=0,s=0,co=1
 const here=(x,z)=>({x:ox+x*co+z*s,z:oz-x*s+z*co})
 const at=(x,z,angle,fn)=>{
  const o=[ox,oz,yaw,s,co],p=here(x,z)
  ox=p.x;oz=p.z;yaw+=angle;s=Math.sin(yaw);co=Math.cos(yaw)
  fn();[ox,oz,yaw,s,co]=o
 }
 function place(shape){
  return (x,y,z,w,h,d,col=0xffffff,tile=0,angle=0,tilt=0,roll=0,power=0,rx=1,ry=1)=>{
   const p=here(x,z)
   stamp.position.set(p.x,y,p.z);stamp.scale.set(w,h,d)
   stamp.rotation.set(tilt,yaw+angle,roll,'YXZ');stamp.updateMatrix()
   const rounded=shape==='box'&&Math.min(w,h,d)>.042&&Math.max(w,h,d)<4.2&&tile<32
   const key=rounded?'bevel':shape
   if(!entries.has(key))entries.set(key,[])
   entries.get(key).push({m:stamp.matrix.clone(),col,uv:[tile,rx,ry,power]})
  }
 }
 const box=place('box'),cyl=place('round'),egg=place('oval'),cone=place('taper')
 const sql=(x,z,w,d)=>{
  const r=Math.abs(Math.cos(yaw)),q=Math.abs(Math.sin(yaw))
  return {...here(x,z),w:r*w+q*d,d:q*w+r*d}
 }
 function shadow(x,z,w,d,y=.023){
  const p=here(x,z)
  stamp.position.set(p.x,y,p.z);stamp.scale.set(w,d,1)
  stamp.rotation.set(-pi/2,yaw,0,'YXZ');stamp.updateMatrix()
  stains.push(stamp.matrix.clone())
 }
 function sign(text,x,y,z,w,h,bg,fg,power=.42,style='900'){
  box(x,y,z,w,h,.019,0xffffff,label(text,bg,fg,style),0,0,0,power)
 }
 function spot(i,x,z){const p=here(x,z);spots[i].set(p.x,p.z)}
 function finish(){
  irradiance.value=floorLighting(cfg)
  for(const [shape,list] of entries){
   const g=unit[shape].clone(),values=new Float32Array(list.length*4)
   const m=new T.InstancedMesh(g,material,list.length);m.receiveShadow=true
   for(let i=0;i<list.length;i++){
    m.setMatrixAt(i,list[i].m)
    m.setColorAt(i,rgb.set(list[i].col))
    values.set(list[i].uv,i*4)
   }
   g.setAttribute('decor',new T.InstancedBufferAttribute(values,4))
   m.name='Room · '+shape
   own.push(m);root.add(m)
  }
  labels.needsUpdate=true;entries.clear()
  if(stains.length){
   const shade=new T.InstancedMesh(new T.PlaneGeometry(),smudge??=shadowMap(),stains.length)
   shade.name='Room · contact shadows'
   stains.forEach((m,i)=>shade.setMatrixAt(i,m))
   shade.renderOrder=1;root.add(shade);own.push(shade);stains.length=0
  }
 }
 function dispose(){
  for(const m of own){root.remove(m);m.geometry.dispose();m.dispose()}
  labels.dispose();irradiance.value?.dispose();material.dispose()
 }
 return {sun,box,cyl,egg,cone,at,here,angle:()=>yaw,sql,sign,spot,shadow,finish,dispose,glow}
}

