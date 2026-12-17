import * as T from './three.module.min.js'

const {cos,sin,PI}=Math, tau=PI*2

// One atlas for the whole district. Sign designs are keyed by tag, while the
// brass house numbers are composed from ten reusable glyphs in the shader.
function lettering(tags){
 const canvas=document.createElement('canvas'),height=128*Math.ceil(tags.size/2)
 canvas.width=1024;canvas.height=height+256
 const c=canvas.getContext('2d')
 const cream='#fff2cc',ink='#16343d'
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function circle(x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()
 }
 function path(points,color,width=3){
  c.beginPath();c.lineJoin='round';c.lineCap='round'
  for(const p of points)c.lineTo(...p)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function grad(x,y,w,h,colors){
  const g=c.createLinearGradient(x,y,x+w,y+h)
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
  return g
 }
 function screw(x,y,r){
  circle(x,y+1,r+1,'#141d1f')
  circle(x,y,r,grad(x-r,y-r,r*2,r*2,['#fff2c1','#c39c63','#573e26']))
  path([[x+r*.56,y-r*.56],[x-r*.56,y+r*.56]],'#4b4030',r*.38)
 }
 function type(txt,x,y,size,maxWidth,col){
  c.font='900 '+size+'px Arial, sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=col
  c.fillText(txt,x,y,maxWidth)
 }
 for(const [tag,{index,kind}] of tags){
  c.save();c.translate(index%2*512,Math.floor(index/2)*128)
  const hot=kind==='drink',cart=kind==='food'
  const main=hot?'#c74429':cart?'#0a6358':'#137771'
  const deep=hot?'#68180f':cart?'#063932':'#083741'
  rect(0,0,512,128,deep)
  rect(4,4,504,120,grad(0,0,0,128,[main,deep]))
  c.lineWidth=3;c.strokeStyle=cart?'#ffc35b':'#fbebbf'
  c.strokeRect(8,8,496,112)
  for(const x of [20,492])for(const y of [20,108])screw(x,y,4)
  c.save();c.translate(80,64)
  if(kind==='atm'){
   c.rotate(-.19)
   rect(-42,-30,84,60,cream);rect(-42,-19,84,11,ink)
   rect(-32,6,24,14,'#da9234');rect(0,13,31,6,main)
  }else if(kind==='phone'){
   c.rotate(-.8)
   path([[-31,12],[-31,1],[-26,-9],[-16,-14],[16,-14],[26,-9],[31,1],[31,12]],cream,14)
   rect(-44,5,26,17,cream);rect(18,5,26,17,cream)
  }else if(hot){
   for(let j=0;j<6;j++){
    c.rotate(PI/3);path([[0,0],[0,-36]],cream,5)
    path([[-11,-28],[0,-17],[11,-28]],cream,4)
   }
  }else{
   circle(0,5,35,'#ffc462');circle(0,5,29,'#ff9238')
   c.save();c.rotate(.5);c.scale(2,1);circle(-2,-30,7,'#b6e983');c.restore()
   for(let i=0;i<8;i++)path([[0,5],[cos(i*PI/4)*30,5+sin(i*PI/4)*30]],cream,2)
  }
  c.restore()
  rect(139,27,2,74,'#ffffff80')
  const text=tag.length<=4?tag.split('').join(' '):tag
  const size=tag.length<=4?83:71
  type(text,318,74,size,306,'#12202c')
  type(text,318,70,size,306,cream)
  c.restore()
 }

 c.translate(0,height)
 const brass=grad(0,0,480,225,['#80522a','#ffde9a','#ab7c40','#f7ce80','#946030'])
 rect(0,0,512,256,'#49331b')
 rect(5,5,502,246,brass)
 rect(16,16,480,224,'#332d1c')
 rect(22,22,468,212,grad(0,0,512,256,['#293e38','#0c1e22','#233430']))
 for(const x of [42,470])for(const y of [43,213])screw(x,y,10)
 for(const x of [38,430])for(const y of [116,128,140])rect(x,y,44,5,brass)
 rect(104,42,304,4,brass);rect(104,210,304,4,brass)
 // Concentric metal retaining rings around a frosted green call button.
 rect(512,0,256,256,'#172629')
 for(const [r,a,b] of [[119,'#765531','#fbd996'],[114,'#ffe3a3','#69381e'],[96,'#14282b','#111a1b'],
  [81,'#bcffcc','#35e5aa'],[69,'#072525','#0a4e50'],[60,'#466668','#12363c']]){
  circle(640,128,r,grad(596,24,85,181,[a,b]))
 }
 path([[611,143],[619,130],[619,117],[625,107],[633,101],[647,101],[655,107],[661,117],[661,130],[669,143],[611,143]],cream,6)
 circle(640,96,5,cream);circle(640,152,6,cream)
 rect(768,0,256,256,'#000')
 for(let i=0;i<10;i++)type(''+i,793.6+i%5*51.2,74+Math.floor(i/5)*128,110,45,'#fff')
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 return {texture,height}
}

export function makeLabels(g){
 const {buildings,points}=g.city.fabric
 const tags=new Map(),locations=[]
 const maxInstances=144
 const info=new T.InstancedBufferAttribute(new Float32Array(maxInstances*2),2)
 info.setUsage(T.DynamicDrawUsage)
 const geo=new T.BoxGeometry()
 geo.setAttribute('plateData',info)
 const obj=new T.Object3D()
 function place(x,y,z,width,height,depth,yaw,tile,num=0,range=49){
  obj.position.set(x,y,z);obj.rotation.y=yaw;obj.scale.set(width,height,depth);obj.updateMatrix()
  locations.push({x,z,rangeSq:range*range,m:obj.matrix.clone(),tile,num})
 }
 for(const p of points)if(p.tag){
  if(!tags.has(p.tag))tags.set(p.tag,{index:tags.size,kind:p.kind})
  place(p.tx,p.ty,p.tz,p.tw,p.th,.052,p.rot,tags.get(p.tag).index)
 }
 for(const b of buildings){
  // Mount the casting on the right side of the structural jamb, clear of
  // the center handles. A projecting workshop shutter needs a deeper clamp.
  const house=b.kind==='villa',shutter=b.sign===3&&b.s===-1
  const u=house?1.12:1.24,depth=shutter?.549:house?.354:b.kind==='warehouse'?.219:.185
  const panel=(y,w,h,d,offset,code)=>{
   const {x,z}=b.world(u,b.d*.5+offset)
   place(x,y,z,w,h,d,b.yaw,code,b.id+1,26)
  }
  panel(1.451,.178,.632,depth+.034,(depth-.034)*.5,-3)
  panel(1.618,.379,.189,.038,depth+.014,-1)
  panel(1.307,.147,.147,.064,depth+.029,-2)
 }
 const {texture,height}=lettering(tags)
 const uniforms={plates:{value:texture},plateHeight:{value:height},dusk:{value:0},clock:{value:0}}
 const material=new T.MeshStandardMaterial({roughness:.44,metalness:.22})
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  const legend='varying vec3 plaque; varying vec2 pUV;\n'
  s.vertexShader=legend+'attribute vec2 plateData;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    pUV=uv;
    plaque=vec3(plateData,normal.z);
  `)
  s.fragmentShader=legend+'uniform sampler2D plates; uniform float plateHeight,dusk,clock;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    float panel=plaque.x;
    float fullHeight=plateHeight+256.;
    vec3 base=vec3(.064,.066,.059);
    if(plaque.z>.5&&panel> -2.5){
     vec2 xy=vec2(pUV.x,1.-pUV.y);
     vec2 pixel;
     if(panel>=0.) pixel=vec2(mod(panel,2.)*512.,floor(panel*.5)*128.)+vec2(2.)+xy*vec2(508.,124.);
     else if(panel< -1.5)pixel=vec2(514.,plateHeight+2.)+xy*252.;
     else pixel=vec2(2.,plateHeight+2.)+xy*vec2(508.,252.);
     vec2 atlas=vec2(pixel.x/1024.,1.-pixel.y/fullHeight);
     base=texture2D(plates,atlas).rgb;
     float glow=0.;
     if(panel> -1.5&&panel< -.5){
      vec2 d=(xy-vec2(.22,.225))/vec2(.56,.55);
      if(min(d.x,d.y)>=0.&&max(d.x,d.y)<1.){
       float column=floor(d.x*3.);
       float number=mod(floor(plaque.y/pow(10.,2.-column)),10.);
       vec2 cell=vec2(mod(number,5.),floor(number*.2));
       vec2 texel=vec2(768.,plateHeight)+(cell+vec2(fract(d.x*3.),d.y))*vec2(51.2,128.);
       float mask=texture2D(plates,vec2(texel.x/1024.,1.-texel.y/fullHeight)).r;
       base=mix(base,vec3(1.,.743,.368),mask);
       glow=.45*mask;
      }
     }else if(panel< -1.5){
      float ring=abs(length(xy-.5)-.296);
      glow=.2+1.97*(1.-smoothstep(.012,.032,ring))*(.98+.075*cos(clock*3.));
     }else glow=smoothstep(.17,.66,base.g)*1.23;
     totalEmissiveRadiance+=base*glow*(.256+dusk);
    }
    diffuseColor.rgb=base;
  `).replace('#include <metalnessmap_fragment>','float metalnessFactor=panel<0.?.53:.11;')
 }
 const mesh=new T.InstancedMesh(geo,material,maxInstances)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;mesh.receiveShadow=true
 g.scene.add(mesh)
 let lastX=Infinity,lastZ=Infinity
 return function(x,z,t,night){
  uniforms.dusk.value=night;uniforms.clock.value=t
  if((x-lastX)**2+(z-lastZ)**2<2.25)return
  lastX=x;lastZ=z
  let k=0
  for(const p of locations){
   if((p.x-x)**2+(p.z-z)**2>p.rangeSq)continue
   info.setXY(k,p.tile,p.num)
   mesh.setMatrixAt(k++,p.m)
   if(k===maxInstances)break
  }
  mesh.count=k;mesh.visible=k>0
  if(k)info.needsUpdate=mesh.instanceMatrix.needsUpdate=true
 }
}
