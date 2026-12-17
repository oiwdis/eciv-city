// Rocketbox FBXs are rebound offline to the same joints used by CMU locomotion,
// hit tests, ragdolls and prop IK. Every instance shares its two geometry levels.
import * as T from './three.module.min.js'
import {MeshoptDecoder} from './mesh.js'
import {file,bytes,texture,detail as upgrade} from './scans.js'
const set=[],wet={value:0},clips={}
const V=T.Vector3,Q=T.Quaternion
const sat=x=>Math.max(0,Math.min(1,x))
export function avatarWeather(value){wet.value=sat(value)}
export function avatarReady(){return set.length>0}
function geometry(a){
 const data=new Uint8Array(a.n*24),v=new DataView(data.buffer)
 MeshoptDecoder.decodeVertexBuffer(data,a.n,24,bytes(a.v))
 const g=new T.BufferGeometry()
 const attrs={}
 for(const [name,size,Ctor,norm] of [['position',3,Float32Array],['normal',3,Int8Array,true],['uv',2,Uint16Array,true],['skinIndex',4,Uint8Array],['skinWeight',4,Uint8Array,true],['piece',1,Uint8Array]]){
  const values=attrs[name]=new Ctor(a.n*size)
  g.setAttribute(name,new T.BufferAttribute(values,size,!!norm))
 }
 for(let i=0,o=0;i<a.n;i++,o+=24){
  for(let k=0;k<3;k++){
   attrs.position[i*3+k]=v.getInt16(o+k*2,true)/15000
   attrs.normal[i*3+k]=v.getInt8(o+6+k)
  }
  attrs.piece[i]=data[o+9]
  for(let k=0;k<2;k++)attrs.uv[i*2+k]=v.getUint16(o+10+k*2,true)
  for(let k=0;k<4;k++){
   attrs.skinIndex[i*4+k]=data[o+14+k]
   attrs.skinWeight[i*4+k]=data[o+18+k]
  }
 }
 const level=(geo,count,encoded)=>{
  const indices=new Uint16Array(count)
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer),count,2,bytes(encoded))
  geo.setIndex(new T.BufferAttribute(indices,1))
  geo.boundingSphere=new T.Sphere(new V(0,.89,0),1.99)
  return geo
 }
 const far=new T.BufferGeometry()
 for(const [name,attr] of Object.entries(g.attributes))far.setAttribute(name,attr)
 return [level(g,a.l,a.i), level(far,a.m,a.j)]
}
export function unpack(a,gpu){
 const map=texture(a.map,gpu,false),surface=texture(a.surface,gpu,false)
 const [geometryNear,geometryFar]=geometry(a)
 const depth=new T.MeshDepthMaterial({map:surface,alphaTest:.39,depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 return {name:a.name,female:a.female,map,surface,depth,geometryNear,geometryFar,materials:new Map()}
}
export async function loadAvatars(renderer,progress=()=>{}){
 const total=27
 const actions=await file('body-language')
 const portraits=[]
 for(const [name,c] of Object.entries(actions)){
  const packed=bytes(c.data)
  clips[name]={seconds:c.seconds,keys:new Int16Array(packed.buffer,packed.byteOffset,packed.byteLength/2)}
 }
 for(let i=0;i<total;i+=3){
  if(i%9===0){
   const sheet=texture(await file('portrait-'+(i/9)+'.ktx2'),renderer.bc,false)
   upgrade('portrait-'+(i/9)+'.ktx2',sheet)
   renderer.upload(sheet);portraits.push(sheet)
  }
  await Promise.all([i,i+1,i+2].map(async id=>{
   const a=unpack(await file('avatar-'+id),renderer.bc)
   const x=id<6||id>=16&&id%2===0?580:644
   const h=x===644||id===1||id===2?616:1016
   // Inverse of the existing padded head rectangle in the body atlas.
   a.faceRect=new T.Vector4(x,4,1020-x,h).multiplyScalar(1/1024)
   a.portrait=portraits[id/9|0]
   a.faceTile=new T.Vector2(4+(id%3)*680,4+((id%9)/3|0)*680)
   upgrade('avatar-'+id,a.map,a.surface)
   renderer.upload(a.map);renderer.upload(a.surface)
   set[id]=a
  }))
  progress(i+3,total)
  await new Promise(resolve=>requestAnimationFrame(resolve))
 }
}
const colors=[0xd34b25,0x139685,0x2758a2,0xf1e2c6,0x242537,0xedaa31]
const fabric=[0x489b93,0x995245,0x537498,0xbba671,0x794c73,0x54695a,0xad695a,0x3b435e]
function surface(a,role,outfit,detail,badge,variant){
 const index=role==='player'?outfit:0
 const key=role+'-'+index+'-'+variant
 if(a.materials.has(key))return a.materials.get(key)
 const mat=new T.MeshStandardMaterial({map:a.map,normalMap:a.surface,normalScale:new T.Vector2(.82,-.82),roughness:.71,side:T.DoubleSide})
 mat.name='Cloth and skin • '+a.name
 mat.onBeforeCompile=shader=>{
  shader.uniforms.wetWardrobe=wet
  shader.uniforms.fiberMap={value:detail}
  shader.uniforms.teamPatch={value:badge}
  shader.uniforms.faceSheet={value:a.portrait}
  shader.uniforms.faceRect={value:a.faceRect}
  shader.uniforms.faceTile={value:a.faceTile}
  shader.uniforms.socket={value:a.female?new T.Vector3(.0303,1.6254,-.1045):new T.Vector3(.0324,1.6339,-.105)}
  shader.uniforms.accent={value:new T.Color(fabric[variant%8])}
  shader.uniforms.appearance={value:new T.Vector4(variant===0?1:.81+(variant*7%13)*.027,
    variant===0?1:.72+(variant*3%11)*.075,role==='civilian'?.23+(variant%4)*.104:0,role==='civilian'?variant%5:0)}
  shader.uniforms.tintWardrobe={value:new T.Vector4(...new T.Color(role==='player'?colors[index%6]:0x932d24).toArray(),role==='player'?1:role==='rival'?2:0)}
  shader.vertexShader='attribute float piece; varying vec4 vSurface;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvSurface=vec4(position,piece);')
  shader.fragmentShader='varying vec4 vSurface; uniform sampler2D fiberMap,teamPatch,faceSheet; uniform vec4 tintWardrobe,faceRect,appearance; uniform vec3 accent,socket; uniform vec2 faceTile; uniform float wetWardrobe;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
    float region=vSurface.w;
    bool face=abs(region-1.)<.20, eye=abs(region-3.)<.20, fringe=abs(region-2.)<.20;
    vec2 lookUV=vMapUv;
    vec3 eyeLine=normalize(vViewPosition);
    if(eye){
      // Corneal refraction. The glint remains on the surface while the iris
      // UV shifts along the refracted ray beneath it.
      vec3 inward=refract(-eyeLine,normalize(vNormal),.7485);
      lookUV+=inward.xy*vec2(.0031,-.0045);
    }
    vec4 texelWardrobe=texture2D(map,lookUV);
    vec3 bindPoint=vSurface.xyz;
    vec3 orbit=vec3(abs(bindPoint.x),bindPoint.yz)-socket;
    float nearFace=1.-smoothstep(2.3,6.,length(vViewPosition));
    if(face&&nearFace>0.){
      // These are the central 680 texels of the MIT source heads. Fade
      // into the base atlas on the jaw and temples before crossing tiles.
      vec2 q=(vMapUv-faceRect.xy)/faceRect.zw*2048.-vec2(684.,212.);
      float inside=340.-max(abs(q.x-340.),abs(q.y-340.));
      vec3 portrait=texture2D(faceSheet,(faceTile+clamp(q,12.,668.))/2048.).rgb;
      texelWardrobe.rgb=mix(texelWardrobe.rgb,portrait,nearFace*smoothstep(12.,70.,inside));
    }
    diffuseColor*=texelWardrobe;
    float lumin=dot(texelWardrobe.rgb,vec3(.299,.587,.114));
    float socketFront=1.-smoothstep(-.008,.008,orbit.z);
    float browLine=.022-.004*orbit.x/.017-.007*pow(abs(orbit.x)/.023,2.);
    float browMask=(1.-smoothstep(.002,.008,abs(orbit.y-browLine)))*(1.-smoothstep(.013,.024,abs(orbit.x)))*socketFront;
    float lashLine=.005-.005*pow(abs(orbit.x)/.014,2.);
    float lash=(1.-smoothstep(.0003,.0018,abs(orbit.y-lashLine)))*(1.-smoothstep(.009,.015,abs(orbit.x)))*socketFront;
    float lockVariation=0.,catchlight=0.;
    if(fringe){
      float coverage=texture2D(normalMap,vNormalMapUv).a;
      // Break the square alpha edges along the hair direction, using the
      // same stationary field across frames so the coverage won't crawl.
      lockVariation=(texture2D(fiberMap,vMapUv*vec2(12.,.59)).r-.5)*nearFace;
      if(coverage<.465+lockVariation*.38)discard;
      diffuseColor.rgb*=1.+lockVariation*.46;
    }
    float crown=face?smoothstep(.041,.08,orbit.y)*(1.-smoothstep(.026,.124,lumin)):0.;
    float hair=fringe?1.:crown;
    float skin=face?1.-hair:0.;
    if(face)diffuseColor.rgb*=1.-nearFace*(.32*browMask+.68*lash);
    if(eye){
      float lidShade=smoothstep(-.004,.006,orbit.y);
      vec2 pupil=(orbit.xy-vec2(.0008,-.0005))/.00605;
      pupil.x*=sign(bindPoint.x);
      // Parallax relative to the corneal dome, using an anterior chamber
      // approximately 2 mm deep. Preserve the source iris pigmentation.
      vec3 intoEye=refract(-eyeLine,normalize(vNormal),.7485);
      vec2 reflection=pupil-vec2(.36,.256)-intoEye.xy*vec2(.4,-.4);
      catchlight=exp(-dot(reflection,reflection)*52.);
      pupil+=intoEye.xy*vec2(-.315,.315);
      float radius=length(pupil),angleIris=atan(pupil.y,pupil.x);
      float limbus=1.-smoothstep(.81,.97,radius);
      float rays=.85+.17*sin(73.*angleIris+.9*sin(radius*5.))+.08*cos(37.*angleIris);
      vec3 irisColor=min(texelWardrobe.rgb,vec3(.155,.136,.111))*(.38+.94*limbus)*rays;
      irisColor=mix(vec3(.0028,.0021,.0018),irisColor,smoothstep(.35,.48,radius));
      diffuseColor.rgb=mix(diffuseColor.rgb,irisColor,nearFace*(1.-smoothstep(.98,1.06,radius)));
      diffuseColor.rgb*=mix(vec3(.66,.62,.56),vec3(.17,.128,.11),lidShade);
    }
    float cloth=region<.5?1.:0.;
    if(cloth>.5){
      float warm=smoothstep(.018,.10,texelWardrobe.r-texelWardrobe.g);
      float sleeve=smoothstep(.13,.19,abs(bindPoint.x));
      warm*=max(sleeve,smoothstep(1.205,1.304,bindPoint.y));
      float hand=(1.-smoothstep(.10,.19,abs(bindPoint.x))) * step(1.42,bindPoint.y);
      skin=clamp(warm*.86+hand,0.,1.);
      cloth-=skin;
      if(appearance.z>0.){
        float hem=smoothstep(.87,.98,bindPoint.y)*(1.-smoothstep(1.4,1.46,bindPoint.y));
        vec3 dyed=accent*max(.03,lumin)*3.2;
        diffuseColor.rgb=mix(diffuseColor.rgb,dyed,appearance.z*hem*cloth);
        if(appearance.w>2.5&&bindPoint.x>.145&&bindPoint.x<.28&&abs(bindPoint.y-.805)<.012){
          diffuseColor.rgb=mix(accent*.38,vec3(.31,.21,.084),step(.009,abs(bindPoint.y-.805)));
          skin=0.;
        }
      }
      if(tintWardrobe.w>.5){
        float dye=smoothstep(.861,.954,bindPoint.y)*(1.-smoothstep(1.41,1.466,bindPoint.y))*cloth;
        if(tintWardrobe.w<1.5){
          // Keep the button placket, sleeves, collar and hem on their
          // actual UV islands, so the dye ends exactly at the seams.
          vec2 garmentUV=(vMapUv-.00390625)/vec2(.5546875,.9921875);
          float u=abs(garmentUV.x-.5);
          dye=(u<.185&&garmentUV.y<.858)||(u>.19&&garmentUV.y>.458&&garmentUV.y<.606)?1.:0.;
          skin*=1.-dye;
          cloth=1.-skin;
          float val=dot(texelWardrobe.rgb,vec3(.3,.56,.14));
          vec3 dyeTone=tintWardrobe.rgb*clamp(val*24.,.12,2.4)+texelWardrobe.rgb*.11;
          diffuseColor.rgb=mix(diffuseColor.rgb,dyeTone,dye);
          if(bindPoint.z>.037&&abs(bindPoint.x)<.167&&abs(bindPoint.y-1.209)<.167){
            vec4 stitch=texture2D(teamPatch,(bindPoint.xy-vec2(0.,1.209))/.335+.5);
            diffuseColor.rgb=mix(diffuseColor.rgb,stitch.rgb,stitch.a*.80);
          }
        }else diffuseColor.rgb=mix(diffuseColor.rgb,tintWardrobe.rgb*(.25+texelWardrobe.g*1.6),dye*.64);
      }
    }
    diffuseColor.rgb*=1.+(appearance.x-1.)*skin+(appearance.y-1.)*hair;
    diffuseColor.rgb*=1.-wetWardrobe*(.31*cloth+.048*skin);
   `)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 pore=texture2D(fiberMap,(bindPoint.xy+bindPoint.zz*vec2(.46,.82))*2.19).rgb;
    float sebum=skin*smoothstep(.045,.077,-bindPoint.z)*(1.-smoothstep(.008,.047,abs(bindPoint.x)))*smoothstep(1.55,1.64,bindPoint.y);
    float ridges=0.;
    if(face&&nearFace>0.){
      vec3 fine=texture2D(fiberMap,(bindPoint.xy+bindPoint.zz*vec2(.43,.25))*8.22).rgb;
      pore=mix(pore,fine,.74*nearFace);
      ridges=(pore.r-.5)*nearFace;
      diffuseColor.rgb*=1.+ridges*skin*.076;
    }
    normal=normalize(normal+tbn*vec3((pore.gb-.5)*(.138*skin+.105*cloth),0.));
    float lipOil=skin*socketFront*(1.-smoothstep(.005,.014,abs(orbit.y+.058)))*(1.-smoothstep(.016,.028,abs(bindPoint.x)));
    roughnessFactor=mix(.79,.608+ridges*.125,skin)-sebum*.134-lipOil*.11-wetWardrobe*(.12*skin+.18*cloth);
    if(eye)roughnessFactor=.128;
    if(hair>.5)roughnessFactor=.632-wetWardrobe*.18;
   `)
   .replace('#include <opaque_fragment>',`
    // Wrapped warm scatter under the terminator. The low-amplitude term
    // derives from actual irradiance, so faces stay dark on unlit streets.
    float grazing=1.-max(0.,dot(normal,eyeLine));
    vec3 scatter=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*.26;
    outgoingLight+=skin*scatter*vec3(.304,.112,.078)*(.46+grazing);
    #if NUM_DIR_LIGHTS > 0
      vec3 keyDirection=directionalLights[0].direction;
      float cosine=dot(normal,keyDirection);
      float wrap=max(0.,(cosine+.4)/1.4)-max(cosine,0.);
      outgoingLight+=skin*reflectedLight.indirectDiffuse*vec3(.78,.4,.25)*wrap;
      if(hair>.0){
        // Longitudinal glints follow the card UVs, including head turns.
        vec3 strand=normalize(tbn[1]+normal*.18);
        vec3 halfRay=normalize(keyDirection+eyeLine);
        float angle=dot(strand,halfRay);
        float glint=pow(max(0.,1.-angle*angle),26.);
        vec3 fibres=(.96+.37*lockVariation)*(scatter*(1.+.62*glint)+reflectedLight.indirectSpecular*(.28+.39*glint));
        outgoingLight=mix(outgoingLight,fibres,hair*.80);
      }
    #endif
    if(eye){
      vec3 halfRay=normalize(eyeLine+vec3(.32,.57,.84));
      float glint=pow(max(0.,dot(normal,halfRay)),390.);
      vec3 sheen=reflectedLight.indirectSpecular;
      outgoingLight+=nearFace*(glint*(sheen*12.+.15)-sheen*.14+catchlight*(.25+sheen*22.));
    }
    #include <opaque_fragment>
   `)
 }
 a.materials.set(key,mat)
 return mat
}
export function avatarIndex(seed,role){
 if(role==='player')return 0
 if(role==='cop')return 1+seed%3
 if(role==='rival')return 4+seed%3
 return 7+seed%20
}
export function skinActor(root,index,detail,badge){
 const data=root.userData,{rig,role,outfit}=data,{mesh,far}=rig,a=set[index]
 data.avatar=index
 if(!a)return
 data.female=a.female
 // The rig's original build and height encode two independent spawn
 // variations. Use them as stable wardrobe seeds across LOD changes.
 if(data.buildSeed===undefined){
  data.buildSeed=Math.round(mesh.scale.y*1099+mesh.scale.x*2083)
  if(role==='civilian'){
   // Distribute depth independently of stature and shoulder breadth.
   // Set once before binding the gait controller, including the far skin.
   mesh.scale.z*=.934+(data.buildSeed%11)*.013
   if(far)far.scale.z=mesh.scale.z
  }
 }
 const variant=role==='player'?0:1+(data.buildSeed+index*53)%23
 data.variant=variant
 const m=surface(a,role,outfit,detail,badge,variant)
 mesh.geometry=a.geometryNear;mesh.material=m;mesh.customDepthMaterial=a.depth
 if(far){far.geometry=a.geometryFar;far.material=m;far.customDepthMaterial=a.depth}
}

// The clip sampler operates entirely in local space. Gameplay remains in
// charge of root motion and foot placement, even for a long seated clip.
const qA=new Q(),qB=new Q(),qC=new Q()
function unpackRotation(q,array,k){
 return q.set(array[k]/32767,array[k+1]/32767,array[k+2]/32767,array[k+3]/32767).normalize()
}
function applyMotion(clip,t,weight,joints,carrying){
 const {keys,seconds}=clip
 const count=keys.length/32,frame=((t%seconds)/seconds)*count
 const a=frame|0,b=(a+1)%count,alpha=frame-a
 const fade=sat((frame-count+5)*.2)
 for(let i=0;i<8;i++){
  if(carrying&&i<5)continue
  const k=i*4
  unpackRotation(qA,keys,a*32+k).slerp(unpackRotation(qB,keys,b*32+k),alpha)
  if(fade)qA.slerp(unpackRotation(qC,keys,k),fade)
  joints[i].quaternion.slerp(qA,i===1?weight*.76:weight)
 }
}
const male=['m_idle_breathe_01','m_idle_neutral_01','m_idle_look_around_01','m_idle_scratch_head_01']
const female=['f_idle_neutral_03','f_idle_neutral_06','f_idle_look_around_01','f_idle_touch_hair_01']
export function bodyLanguage(root,seed){
 const d=root.userData,{spine,head,eye,limbs,gaze}=d.rig
 const joints=[spine,head,...limbs.flatMap(l=>[l.arm,l.elbow,l.hand])]
 let look=0,nod=0,attention=0,fixationX=0,fixationY=0
 return (action,t,elapsed,dt,weapon,walk)=>{
  const idle=action==='idle'&&!walk,neutral=idle||action==='walk'||action==='talk'||action==='sit'
  const actor=d.female?female:male
  const clock=elapsed*(.908+(seed%9)*.017)
  const carrying=d.bag&&!weapon&&(idle||action==='walk')
  const sitting=action==='sit'
  const clip=carrying?(d.female?'f_hold_bag_idle_01':'m_hold_bag_idle'):
   sitting?(d.female?'f_sit_chair_idle_relaxed_01':'m_sit_chair_idle_neutral_01'):
   action==='talk'?(d.female?'f_gestic_talk_right_01':'m_gestic_talk_neutral_01'):
   action==='stretch'?'m_idle_stretch_arms_01':idle?actor[d.role==='player'?1:seed%2]:null
  if(clip&&clips[clip]){
   const clockTime=action==='stretch'?t:clock
   const weight=idle||sitting?.95:1
   applyMotion(clips[clip],clockTime,weight,joints,carrying&&walk)
   if(idle&&!carrying&&!weapon&&d.role==='civilian'){
    const variation=clips[actor[2+(seed%2)]],u=clock%24
    if(u<variation.seconds)applyMotion(variation,u,sat(u*2.3)*sat((variation.seconds-u)*2.3),joints,false)
   }
  }
  const target=d.focus
  let yaw=0,pitch=0,amount=0
  if(neutral&&target&&!weapon){
   const dx=target.x-root.position.x,dz=target.z-root.position.z,dist=Math.hypot(dx,dz)
   const r=Math.atan2(-dx,-dz)-root.rotation.y,angle=Math.atan2(Math.sin(r),Math.cos(r))
   amount=sat((1.76-Math.abs(angle))*2.1)*sat((9-dist)*.4)
   yaw=Math.max(-.84,Math.min(.84,angle))*amount
   pitch=Math.max(-.36,Math.min(.27,Math.atan2((target.y||0)-root.position.y+(target.height||1.56)-(sitting?1.19:1.58),dist)))*amount
  }
  const blend=1-Math.exp(-dt*7.1)
  look+=(yaw-look)*blend;nod+=(pitch-nod)*blend
  attention+=(amount-attention)*blend
  if(neutral){
   const focused=Math.min(1,Math.abs(look)*3+.065+attention*.57)
   head.rotation.y=head.rotation.y*(1-focused)+look*.77
   head.rotation.x=head.rotation.x*(1-focused)+nod*.73
   if(idle)spine.rotation.x+=.006*Math.sin(elapsed*1.78+seed)
  }
  // Fixate, shift rapidly, then hold. Avoid a pendulum-like eye movement.
  const sample=Math.floor(clock*1.74+Math.sin(clock*2.24)*.33)
  const micro=neutral?.055-.034*attention:.007,snap=1-Math.exp(-dt*41)
  fixationX+=(micro*Math.sin(sample*2.4+seed)-fixationX)*snap
  fixationY+=(micro*.55*Math.cos(sample*4.03+seed)-fixationY)*snap
  for(const iris of gaze)iris.rotation.set(nod*.22+fixationY,look*.25+fixationX,0)
  // Correct the common blink pivot for each bind pose. Most lid rim
  // vertices have partial weights, so scaling to zero alone leaves a gap.
  const phase=elapsed%(3.9+.716*Math.cos(seed))-1.85
  const blink=Math.pow(sat((1-eye.scale.y)/.964),phase<0?2.4:1.18)
  eye.scale.y=.928-1.19*blink
  eye.position.y=.15-(d.female?.0101:.0022)*(1-eye.scale.y)
  eye.position.z=-.091-.0021*blink
 }
}
