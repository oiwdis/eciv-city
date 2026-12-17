// Each accessory is baked into one reusable draw. Fit both protagonist rigs to
// their actual eye sockets. Ink follows the forearm in the mesh's bind pose.
import * as T from './three.module.min.js'
const cache=new Map(),clothes=new WeakMap()
const {sin,cos,PI}=Math
const value=n=>Math.min(3,Math.max(0,n|0))
const fabric=new T.MeshStandardMaterial({roughness:.76,vertexColors:true,side:T.DoubleSide})
const polished=new T.MeshPhysicalMaterial({roughness:.23,metalness:.65,clearcoat:.67,vertexColors:true,side:T.DoubleSide})
function build(kind,index){
 const key=kind+index
 if(cache.has(key))return cache.get(key)
 const p=[],n=[],rgb=[],ix=[]
 function add(g,color,x,y,z,w,h,d,a=0,b=0,c=0){
  const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(a,b,c)),new T.Vector3(w,h,d))
  g.applyMatrix4(matrix)
  const col=new T.Color(color),off=p.length/3
  const {position,normal}=g.attributes
  for(let i=0;i<position.count;i++){
   p.push(position.getX(i),position.getY(i),position.getZ(i))
   n.push(normal.getX(i),normal.getY(i),normal.getZ(i))
   rgb.push(col.r,col.g,col.b)
  }
  for(const i of g.index.array)ix.push(i+off)
 }
 const box=(...a)=>add(new T.BoxGeometry(1,1,1),...a)
 const orb=(...a)=>add(new T.SphereGeometry(.5,14,9),...a)
 const ring=(...a)=>add(new T.TorusGeometry(.5,.038,5,26),...a)
 const dome=(...a)=>add(new T.SphereGeometry(.5,24,10,0,2*PI,0,PI*.535),...a)
 if(kind==='hat'){
  if(index===1){
   dome(0x1a3033,0,.189,-.017,.202,.208,.232,-.074)
   ring(0x567474,0,.183,-.018,.193,.224,.104,1.49)
   orb(0x16272e,0,.182,-.143,.173,.013,.132,-.134)
   orb(0x284146,0,.294,-.011,.022,.009,.022)
   for(const s of [-1,1])box(0xeecc9c,.008*s,.224,-.126,.005,.025,.004,-.259,0,s*.587)
  }else if(index===2){
   add(new T.CylinderGeometry(.42,.5,1,32),0xb8a582,0,.237,-.007,.201,.106,.247)
   add(new T.CylinderGeometry(.341,.5,1,32,1,true),0xc2ac83,0,.169,-.007,.281,.034,.353)
   ring(0x765336,0,.201,-.007,.201,.244,.206,PI/2)
   ring(0x8e744a,0,.152,-.007,.28,.346,.077,PI/2)
  }else{
   dome(0x802f28,0,.176,-.008,.214,.269,.246)
   add(new T.CylinderGeometry(.49,.5,1,36,1,true),0x91362b,0,.2,-.008,.225,.052,.262)
   for(let i=0;i<32;i++)box(0x6b2825,.112*sin(i*.19635),.202,.131*cos(i*.19635)-.008,.005,.041,.003,0,i*.19635)
   box(0xd8c4a8,-.037,.201,-.129,.025,.032,.006,.08,.39)
  }
 }else if(kind==='shades'){
  const frame=[0,0x161719,0xb4935d,0x98a3a7][index]
  for(const s of [-1,1]){
   const angle=-s*.218,w=index===2?.058:.066,h=index===1?.039:index===2?.057:.054
   const local=s*.036
   const lens=[0,0x142330,0x783815,0x293031][index]
   const drop=index===3?.006:0
   ring(frame,local,-drop,-.114,w,h,.067,.023,angle,index===3?s*.214:0)
   orb(lens,local,-drop,-.114,w,h,.008,.023,angle,index===3?s*.214:0)
   box(frame,.076*s,.012,-.041,.004,.006,.138,-.033,s*.109)
   box(frame,s*.073,.012,-.106,.011,.007,.007,0,angle)
   if(index===1)box(frame,local,.017,-.117,.065,.008,.008,0,angle)
  }
  box(frame,0,.006,-.124,.016,.005,.006)
  if(index===3)box(frame,0,.018,-.123,.042,.003,.004)
 }else{
  const base=index===2?0x685f55:0x2c211d
  dome(base,0,.181,-.009,.19,.196,.225,-.118)
  orb(base,0,.133,.055,.151,.182,.103,-.143)
  if(index===1){
   for(let j=0;j<3;j++)for(let i=0;i<13;i++){
    const a=i*PI*2/13+j*.23,r=1-.278*j
    add(new T.SphereGeometry(.5,6,5),[0x231b18,0x302521,0x40312b][(i+j)%3],r*.082*cos(a),.209+j*.035+.005*sin(4*a),r*.102*sin(a)-.008,.042,.045,.042)
   }
  }else if(index===2){
   for(let j=0;j<13;j++){
    const x=(j-6)*.011
    orb(j%3===0?0x948779:0x695f58,x,.258+.016*cos(x*22),-.049,.035,.061,.149,.56+.05*cos(j),.176,-.4)
   }
  }else{
   orb(0x231c1b,0,.216,.111,.136,.129,.132)
   for(let j=0;j<5;j++)ring(j===1?0xba8663:0x3b2b24,0,.2+j*.006,.078+j*.011,.114,.109,.243,1.11)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [name,data] of [['position',p],['normal',n],['color',rgb]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
 geo.setIndex(ix)
 cache.set(key,geo)
 return geo
}
function personalize(source,hero,hair,hat,ink){
 if(!source.map||!(hero||hair||ink||hat))return source
 if(!clothes.has(source))clothes.set(source,new Map())
 const variants=clothes.get(source),key=hero*32+hair*8+(hat?4:0)+ink
 if(!variants.has(key)){
  const m=source.clone()
  m.onBeforeCompile=shader=>{
   source.onBeforeCompile(shader)
   shader.uniforms.personalStyle={value:new T.Vector4(hero,hair,hat,ink)}
   shader.fragmentShader='uniform vec4 personalStyle;\n'+shader.fragmentShader
   .replace('if(tintWardrobe.w<1.5){','if(tintWardrobe.w<1.5 && personalStyle.x<.5){')
   .replace('vec3 bindPoint=vSurface.xyz;',`
      vec3 bindPoint=vSurface.xyz;
      if(personalStyle.y>.5 && (fringe || (face && bindPoint.z>.078)))discard;
   `)
   .replace('diffuseColor.rgb*=1.-wetWardrobe',`
     if(personalStyle.w>.5 && region<.5 && abs(bindPoint.x)>.148 && bindPoint.y>.815 && bindPoint.y<1.094){
       float u=bindPoint.z+.43*(abs(bindPoint.x)-.209);
       float band=abs(mod(bindPoint.y-.86-.012*sin(72.*u),.047)-.0235);
       float tile=abs(mod(u+.013,.044)-.022);
       float inkLine=0.;
       if(personalStyle.w<1.5){
         inkLine=(1.-smoothstep(.005,.007,band))*step(.877,bindPoint.y)*(1.-step(1.012,bindPoint.y))*step(0.,bindPoint.x);
       }else if(personalStyle.w<2.5){
         inkLine=1.-smoothstep(.002,.004,abs(tile+band-.017));
       }else{
         inkLine=smoothstep(.005,.008,min(band,tile))+.44*(1.-smoothstep(.001,.003,band));
       }
       float fade=smoothstep(.832,.843,bindPoint.y)*(1.-smoothstep(1.032,1.044,bindPoint.y));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.018,.022),inkLine*fade*.89);
     }
     diffuseColor.rgb*=1.-wetWardrobe`)
  }
  m.customProgramCacheKey=()=>source.customProgramCacheKey()+'-studio-1'
  variants.set(key,m)
 }
 return variants.get(key)
}
export function dress(root,hero=0,look,on=true){
 const d=root.userData,{head,mesh,far}=d.rig
 const hat=value(look?.hat),hair=value(look?.hair),ink=value(look?.ink),shades=value(look?.shades)
 const key=hero*256+hat*64+shades*16+hair*4+ink
 const old=d.clothing
 if(on&&old?.key===key&&old.material===mesh.material)return
 if(old){
  old.group.removeFromParent()
  if(mesh.material===old.material){
   mesh.material=old.source
   if(far)far.material=old.source
  }
  d.clothing=null
 }
 if(!on)return
 const group=new T.Group(),source=mesh.material
 const material=personalize(source,hero,hair,hat,ink)
 d.clothing={group,key,material,source}
 mesh.material=material
 if(far)far.material=material
 for(const [kind,index] of [['hat',hat],['hair',hat?0:hair],['shades',shades]]){
  if(!index)continue
  const lens=kind==='shades'
  const m=new T.Mesh(build(kind,index),lens?polished:fabric)
  m.name=kind
  m.castShadow=!lens
  m.receiveShadow=true
  if(lens)m.position.y=hero?.142:.150
  if(hero)m.scale.x=.961
  group.add(m)
 }
 head.add(group)
}
