import * as T from './three.module.min.js'

const {sin,cos,PI,pow}=Math
const knotX=1.13,knotY=9.18
let seed=1344
const roll=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)

// Two living pinnae patterns and a split, desiccated one. Blank pixels between
// the leaflets are cut out of both the color pass and the directional shadows.
function canopyTexture(){
 const cv=document.createElement('canvas')
 cv.width=cv.height=1024
 const c=cv.getContext('2d')
 c.lineCap='round'
 for(let row=0;row<3;row++){
  const dry=row===2,cy=171+row*341
  c.save();c.translate(0,cy)
  // Keep a few groups of pinnae separated even in the smaller
  // mip levels. Uniformly overlapping curves read as solid fans.
  const n=dry?57:row===0?66:61
  for(const sign of [-1,1]){
   const bias=roll()*.65,split=5+Math.floor(roll()*6)
   for(let i=0;i<n;i++){
    const v=(i+roll()*.58)/n,x=68+v*911
    const rip=(i+split)%19
    if(roll()<(dry?.204:.044)||rip===0)continue
    const shape=(.15+.85*pow(sin(pow(v,.84)*PI),.56))*(1-.65*pow(v,5))
    const tip=sign*shape*(154+7*sin(i*.5+bias))*(.7+.30*roll())*(dry?.57+.43*roll():rip===1?.61:1)
    const reach=(1-v*.76)*(101+30*sin(v*26+bias)+29*roll())+(dry?24:0)
    const length=Math.min(reach,1018-x)
    const width=(6.1+roll()*4.4)*(dry?.87:1)
    const bend=.46+roll()*.1
    const t=roll()
    const grad=c.createLinearGradient(x,0,x+length,tip)
    grad.addColorStop(0,dry?'#574026':'#2e4a20')
    grad.addColorStop(.25,dry?'#89603a':t>.61?'#67823d':'#396128')
    grad.addColorStop(.68,dry?'#af844a':t>.64?'#7e9847':'#618834')
    grad.addColorStop(.94,dry?'#b67846':t>.93?'#bda254':'#8a9e48')
    grad.addColorStop(1,dry?'#795432':t>.82?'#c79745':'#9ca653')
    c.fillStyle=grad;c.beginPath();c.moveTo(x-width*.42,0)
    c.quadraticCurveTo(x+length*bend-width,tip*.82,x+length,tip)
    c.quadraticCurveTo(x+length*bend+width,tip*.74,x+width*.55,0)
    c.fill()
    c.strokeStyle=dry?'#e7b9769b':'#d6df898f';c.lineWidth=.88;c.beginPath()
    c.moveTo(x,0);c.quadraticCurveTo(x+length*bend,tip*.78,x+length,tip);c.stroke()
   }
  }
  for(let i=0;i<64;i++){
   c.strokeStyle=dry?'#896035':i<7?'#736030':'#859443'
   c.lineWidth=2+12*(1-i/64)
   c.beginPath();c.moveTo(i*16,0);c.lineTo(i*16+16.5,0);c.stroke()
  }
  c.strokeStyle=dry?'#d5a053':'#abbd65';c.lineWidth=1.65
  c.beginPath();c.moveTo(0,-2);c.lineTo(1009,0);c.stroke()
  c.restore()
 }
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}

// The same botanical layout is sampled twice so fronds keep their orientation
// when a city cell switches between the near and distant meshes.
function geometry(near){
 seed=92031
 const positions=[],colors=[],uv=[],index=[],botany=[]
 const geo=new T.BufferGeometry()
 function vertex(x,y,z,u,v,r,g,b,flex,leaf,phase){
  positions.push(x,y,z);uv.push(u,v);colors.push(r,g,b);botany.push(flex,leaf,phase)
 }
 function quad(a,b,c,d){index.push(a,b,d,b,c,d)}
 const levels=near?76:13,sides=near?10:6
 for(let i=0;i<=levels;i++){
  const t=near?(Math.floor(i/2)+(i%2)*.77)/38:i/levels
  const cx=knotX*t*t*(2.59-1.59*t)-.115*sin(t*PI)
  const cz=.186*sin(t*PI)*sin(3.73*t+.36)
  const ring=t*38
  for(let k=0;k<=sides;k++){
   const a=2*PI*k/sides,ca=cos(a),sa=sin(a)
   const scars=.018*sin(ring*2.4+a*2)+.008*sin(4*a+ring*1.65)
   const radius=.169+.031*(1-t)**3+.164*(1-t)**13+.105*t**10
   const r=radius*(1+.023*sin(5*a+t*5)+.026*sin(3*a+ring*.6))+
     (near&&i%2?.013:0)+.016*pow((1-t),7)*cos(6*a)
   const y=knotY*t+scars*Math.min(1,t*12,(1-t)*12)
   const tone=(1.5+.14*sin(2.6*ring))*(.57+.43*Math.min(1,8*t))*(1-.31*t**15)
   vertex(cx+ca*r,y,cz+sa*r,k/sides,6.49*(1-t),tone,tone*.978,tone*.93,t,-1,ring)
   if(i<levels&&k<sides){
    const a=i*(sides+1)+k
    quad(a,a+sides+1,a+sides+2,a+1)
   }
  }
 }
 // Remaining leaf bases overlap in a spiral just under the crown.
 if(near)for(let i=0;i<18;i++){
  const a=i*2.39996,dx=cos(a),dz=sin(a),h=8.53+i*.038
  const base=positions.length/3
  for(const [s,l,y,b] of [[0,.177,-.15,.71],[-.17,.285,.067,.95],[0,.405,.262,1.88],[.17,.285,.067,.98]]){
   vertex(knotX+dx*l-dz*s,h+y,dz*l+dx*s,.5+s,.47-y,b*1.59,b*1.17,b*.73,1,-1,0)
  }
  quad(base,base+1,base+2,base+3)
  index.push(base,base+3,base+1)
 }
 geo.addGroup(0,index.length,0)
 const trunk=index.length
 for(let k=-4;k<32;k++){
  const dry=k<0,v=Math.max(0,k/31),a=k*2.39996+roll()*.33
  const dx=sin(a),dz=cos(a),row=dry?2:k%2
  const span=dry?.47+roll()*.9:(4.27+roll()*.98)*(.8+.24*sin(v*PI)-.46*v**5)
  const endY=dry?-1.94-roll()*1.35:-2.04+6.16*v+.79*(roll()-.5)
  const arch=dry?.42:1.06+.58*roll()-.65*v**4
  const width=dry?.59+.21*roll():.608+roll()*.262
  const curve=roll()-.5,fold=.36+.24*roll(),brightness=.82+roll()*.4
  const tint=dry?[1.16,.91,.75]:[.83+.12*v,1+.11*v,.86-.09*v]
  const start=positions.length/3
  if(!near && (k===-3||k===-1||k%3===2))continue
  const steps=near?(dry?6:8):4
  for(let j=0;j<=steps;j++){
   const u=j/steps
   const arm=span*u+(dry?.66:.35)*sin(PI*u)
   const lift=u*endY+arch*4*u*(1-u)
   const twist=.31*sin(4.24*u+a)+curve*.32
   const tone=brightness*(.48+.52*Math.min(1,u*2.38))
   for(let side=-1;side<=1;side++){
    const lateral=width*side
    const d=lateral*(dry?.68:1)+u*u*curve
    const y=knotY-.21+.36*v+lift-fold*Math.abs(lateral)+lateral*twist
    vertex(knotX+dx*arm+dz*d,y,dz*arm-dx*d,u,1-(171+row*341-side*166)/1024,
     tone*tint[0],tone*tint[1],tone*tint[2],1,u,k+5)
    if(j<steps&&side<1){
     const i=start+j*3+side+1
     quad(i,i+3,i+4,i+1)
    }
   }
  }
 }
 geo.addGroup(trunk,index.length-trunk,1)
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('botany',new T.Float32BufferAttribute(botany,3))
 geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere()
 geo.boundingSphere.radius+=1.35
 return geo
}

const bend=`
 #include <begin_vertex>
 vec2 root=instanceMatrix[3].xz;
 vec3 pattern=fract(vec3(root.xyx)*vec3(.1031,.11369,.13787));
 pattern+=dot(pattern,pattern.yzx+19.19);
 vec3 tree=fract((pattern.xxy+pattern.yzz)*pattern.zyx)-.5;
 float phase=root.x*.27+root.y*.26;
 float h=botany.x;
 float f=h*h*(2.32-1.32*h);
 float sway=sin(now*.78+phase)*(.073+.236*wet);
 transformed.xz+=vec2(tree.x*2.14+sway,tree.z*1.12+sway*.56)*f;
 transformed.y+=tree.y*h*1.12;
 if(botany.y>=0.){
  float u=botany.y;
  float key=botany.z;
  float randomLeaf=fract((tree.x+.57)*key*12.87)-.5;
  transformed.xz+=(position.xz-vec2(1.13,0.))*(.133*tree.y+.28*randomLeaf);
  float breeze=sin(now*(1.64+wet)+phase+key*1.53+u*2.16);
  transformed.y+=((key<4.5?1.83:.94)*randomLeaf+breeze*(.148+.33*wet))*u*u;
 }
`

export function makePalms(scans,uniforms){
 const a=scans.assets
 const wood=new T.MeshStandardMaterial({map:a.bark,normalMap:a.barkN,normalScale:new T.Vector2(1.21,-1.21),vertexColors:true,roughness:.89,alphaTest:.31})
 const fronds=new T.MeshStandardMaterial({map:canopyTexture(),alphaTest:.43,roughness:.79,side:T.DoubleSide,vertexColors:true})
 // Shadow rendering uses the same instance lean and leaflet movement.
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,alphaTest:.43})
 for(const m of [wood,fronds,depth]){
  m.shadowSide=T.DoubleSide
  if(m!==depth)m.onBeforeRender=(renderer,scene,camera,geometry,mesh)=>{mesh.customDepthMaterial=depth}
  m.onBeforeCompile=s=>{
   s.uniforms.now=uniforms.now;s.uniforms.wet=uniforms.wet
   s.vertexShader='attribute vec3 botany;uniform float now,wet;\n'+s.vertexShader.replace('#include <begin_vertex>',bend)
   if(m===depth){
    // Both groups share this depth program. Only the frond group samples
    // alpha. The bark texture stays on the main material.
    s.uniforms.pinnae={value:fronds.map}
    s.vertexShader='varying float leafMask;\n'+s.vertexShader.replace('#include <uv_vertex>',`
     #include <uv_vertex>
     leafMask=step(0.,botany.y);
    `)
    s.fragmentShader='uniform sampler2D pinnae;varying float leafMask;\n'+s.fragmentShader.replace('#include <map_fragment>',
     'if(leafMask>.5) diffuseColor.a=texture2D(pinnae,vMapUv).a;')
    return
   }
   s.vertexShader='varying vec3 palmPart;\n'+s.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    palmPart=botany;
   `)
   s.fragmentShader='varying vec3 palmPart;\n'+s.fragmentShader
   if(m===wood){
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float age=palmPart.z;
     float profile=fract(age);
     float fade=(1.-smoothstep(.21,.9,fwidth(age)))*step(.05,age);
     float lip=smoothstep(.52,.8,profile)*(1.-smoothstep(.8,.92,profile));
     float seam=smoothstep(.84,.98,profile)+(1.-smoothstep(.0,.08,profile));
     diffuseColor.rgb*=1.+fade*(.22*lip-.35*seam);
    `)
   }else{
    s.uniforms.palmSun=uniforms.sunDir;s.uniforms.palmNight=uniforms.night
    s.fragmentShader='uniform vec3 palmSun;uniform float palmNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float glow=max(0.,dot(-normal,mat3(viewMatrix)*palmSun));
     float backLight=(.108+.47*glow)*(1.-palmNight)*(1.-.52*pow(1.-palmPart.y,2.));
     outgoingLight+=diffuseColor.rgb*vec3(.94,1.03,.62)*backLight;
     #include <opaque_fragment>
    `)
   }
  }
 }
 return {palms:[geometry(false),geometry(true)],leaves:[wood,fronds]}
}
