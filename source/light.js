import {districtAt} from './atlas.js'
import {indirect} from './bounce.js'
import {filmUniforms,filmCode,resolve} from './film.js'
import * as T from './three.module.min.js'
const V=T.Vector3, C=T.Color, clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v))
const skyCode=`
varying vec3 ray;
uniform vec3 sun,horizon,zenith,sunColor;
uniform sampler2D dayMap,sunsetMap,nightMap,stormMap;
vec3 decodeSky(vec3 sampleColor){return .2*(exp2(sampleColor*8.)-1.);}
uniform float t,night,storm,dusk;
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float cloud(vec2 q){
 float a=.52,f=0.;
 for(int i=0;i<6;i++){f+=a*noise(q);q=mat2(1.63,-1.23,1.23,1.63)*q+17.3;a*=.5;}
 return f;
}
void main(){
 vec3 v=normalize(ray);
 float h=max(.001,v.y), mu=dot(v,sun);
 float air=1./(h+.08*pow(1.05-h,4.));
 vec3 extinction=exp(-vec3(.058,.112,.215)*air);
 float phase=.75*(1.+mu*mu);
 float mie=.18/pow(1.72-1.65*mu,1.35);
 vec3 c=mix(horizon,zenith,1.-exp(-3.6*h));
 c+=phase*(1.-extinction)*vec3(.045,.11,.23)*(1.-night)*(1.-storm)*smoothstep(.0,.22,h);
 float shine=(1.-smoothstep(.1,.9,storm))*(1.-night);
 c+=sunColor*shine*(.32*mie+.65*pow(max(mu,0.),30.)+12.*smoothstep(.99986,.99994,mu));
 c+=vec3(.95,.25,.052)*dusk*(1.-storm)*pow(max(0.,mu*.5+.5),5.)*exp(-h*4.);
 vec2 q=v.xz*(2.15/(h+.18))+vec2(t*.004,t*.002);
 float clouds=.75*cloud(q)+.25*cloud(2.34*q+vec2(-t*.012,t*.004)),  cover=smoothstep(.58-.44*storm,.744-.32*storm,clouds);
 float shade=clamp(.62+4.5*(clouds-cloud(q+sun.xz*.077)),0.,1.);
 vec3 vap=mix(vec3(.34,.41,.5),vec3(1.9,1.9,1.82),shade);
 vap=mix(vap,vap*vec3(1.35,.54,.34),dusk);
 float silver=smoothstep(.19,.7,cover)*(1.-cover);
 vap+=silver*sunColor*pow(max(0.,mu),4.)*shine*1.7;
 vap=mix(vap,vec3(.026,.048,.09),night);
 vap+=vec3(.042,.055,.088)*night*max(0.,shade-.3)*(1.-storm);
 vap*=1.-storm*.82;
 c=mix(c,vap,cover*smoothstep(.008,.25,h)*.94);
 vec2 star=v.xz/(h+.22)*430.;
 float s=hash(floor(star));
 c+=night*(1.-storm)*(smoothstep(.998,1.,s)*(1.-smoothstep(.02,.27,length(fract(star)-.5)))*.8+vec3(.85,.92,1.)*(.06*pow(max(0.,-mu),40.)+1.4*smoothstep(.9997,.9999,-mu)));
 // Four measured skies. Retain the analytic sun, the moving thin cloud layer and horizon haze.
 float az=atan(v.z,v.x)-atan(sun.z,sun.x);
 vec2 skyUv=vec2(.59473-az*.159155+t*.00019,.5-asin(clamp(v.y,-1.,1.))*.31831);
 vec3 daylight=decodeSky(texture2D(dayMap,skyUv).rgb)*vec3(.225,.402,.725);
 vec3 twilight=decodeSky(texture2D(sunsetMap,skyUv+vec2(.00488,0.)).rgb)*vec3(.82,.42,.195);
 vec3 cloudy=decodeSky(texture2D(stormMap,skyUv).rgb)*vec3(.21,.263,.295);
 vec3 moonlight=decodeSky(texture2D(nightMap,vec2(az*.159155,.5-asin(clamp(v.y,-1.,1.))*.31831)).rgb)*vec3(.006,.018,.051);
 vec3 captured=mix(mix(daylight,twilight,dusk),cloudy,storm);
 captured=mix(captured,mix(moonlight,cloudy*.17,storm),night);
 float sunmask=pow(max(mu,0.),60.);
 c=mix(c,captured,.75*smoothstep(-.03,.112,h)*(1.-sunmask*.43));
 // Low-angle light catches the cloud bases. Keep the sun's core separate
 // from the band of peach haze so the silhouette stays readable.
 float sunset=dusk*(1.-storm), facing=pow(.5+.5*clamp(mu,-1.,1.),3.);
 float band=exp(-abs(h-.105)*7.);
 vec3 afterglow=mix(vec3(.17,.086,.33),vec3(1.32,.26,.13),band*(.48+.52*facing));
 float edge=smoothstep(.41,.62,clouds)*(1.-smoothstep(.62,.79,clouds));
 c=mix(c,c*.48+afterglow*(.49+.38*shade),sunset*(.87-.45*sunmask));
 c+=sunset*vec3(1.,.32,.095)*facing*(.78*edge*band+1.48*exp(-h*19.));
 c+=sunset*vec3(6.,3.4,1.3)*smoothstep(.99968,.99976,mu)*(1.-.84*cover);
 // Scattered light from the waterfront under the marine cloud layer.
 float haze=exp(-h*5.)*(.64+.36*clouds);
 c+=night*haze*mix(vec3(.116,.038,.091),vec3(.027,.081,.17),.5+.5*sin(az*3.))*(1.+.63*storm);
 c=mix(horizon,c,smoothstep(0.,.045,h));
 // Forward aerosol scattering below the marine inversion.
 c+=sunColor*shine*(.058*pow(max(0.,mu),6.)+dusk*pow(max(0.,mu),26.)*.48)*exp(-h*2.4);
 if(v.y<0.)c=mix(horizon,zenith*.13,smoothstep(0.,.36,-v.y));
 gl_FragColor=vec4(c,1.);
}`
const vert=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const bloom=`
varying vec2 v;
uniform sampler2D img;
uniform vec2 pixel;
uniform float stage;
void main(){
 vec3 b=vec3(0.);
 for(int i=-4;i<=4;i++){
  vec3 c=texture2D(img,v+pixel*float(i)).rgb;
  if(stage<.5)c=max(vec3(0.),c-vec3(.98));
  b+=min(c,vec3(6.))*exp(-.16*float(i*i));
 }
 gl_FragColor=vec4(b*.229,1.);
}`
const finish=`
varying vec2 v;
uniform sampler2D img,surface,zbuf,glow;
uniform vec2 px,fr;
uniform float t,grade,hot,speed,dof,wet,night,exposure;
${filmCode}
float depthAt(vec2 p){return .09/(1.000075-.999999*texture2D(zbuf,p).x);}
vec3 pos(vec2 p){return vec3((p*2.-1.)*fr,-1.)*depthAt(p);}
float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 aces(vec3 x){
 x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x*exposure;
 x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
 return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);
}
void main(){
 vec2 p=v,e=p-.5;
 float d=depthAt(v), n=rand(gl_FragCoord.xy);
 p.x+=.00062*hot*sin(v.y*287.+t*2.7+sin(207.*v.x))*smoothstep(21.,70.,d)*(1.-smoothstep(.43,.61,p.y));
 vec4 raw=texture2D(img,p);
 raw.a=texture2D(surface,p).a;
 vec3 c=raw.rgb;
 vec3 X=pos(p);
 vec3 N=normalize(cross(dFdx(X),dFdy(X)));
 if(grade>.5&&d<95.){
  if(grade<1.5){float occ=0.;
  vec2 r=vec2(cos(6.28*n),sin(6.28*n));
  for(int i=0;i<8;i++){
   vec2 q=p+r*(.07+.065*float(i))/(fr*max(2.,d));
   vec3 delta=pos(q)-X;
   float l=length(delta);
   occ+=max(0.,dot(N,delta)/max(.001,l)-.15)*(1.-smoothstep(.1,1.45,l));
   r=mat2(-.737,.676,-.676,-.737)*r;
  }
  c*=max(.54,1.-occ*.134);}
  if((grade>1.5||wet>.46&&raw.a<.34)&&raw.a<.51&&d<60.){
   vec3 D=reflect(normalize(X),N);
   float stepLen=.13+.008*d;
   vec3 Y=X+D*stepLen*(.5+n);
   for(int i=0;i<20;i++){
    Y+=D*stepLen;stepLen*=1.19;
    if(Y.z>-.1)break;
    vec2 q=.5-.5*Y.xy/(Y.z*fr);
    if(any(greaterThan(abs(q-.5),vec2(.5))))break;
    float diff=-Y.z-depthAt(q);
    if(diff>0.&&diff<stepLen*1.5){
     float margin=1.-smoothstep(.35,.5,max(abs(q.x-.5),abs(q.y-.5)));
     float spec=pow(1.-max(0.,dot(-normalize(X),N)),3.);
     vec3 reflected=texture2D(img,q).rgb;
     float gloss=1.-smoothstep(.17,.51,raw.a);
     c=mix(c,reflected,margin*(.11+.4*spec+.23*wet)*gloss*smoothstep(.46,.78,grade>1.5?1.:wet));
     break;
    }
   }
  }
 }
 if(dof>0.||speed>.01){
  float blur=min(1.,dof*abs(1.-focus/max(.2,d))*1.35);
  vec3 s=c;
  for(int i=0;i<7;i++){
   float a=float(i)*.8976;
   vec2 uv=p+vec2(cos(a),sin(a))*px*blur*5.5+e*speed*.034*(float(i)+n)/7.;
   s+=texture2D(img,uv).rgb;
  }
  c=mix(c,s*.125,max(blur,speed));
 }
 if(grade>.5){
  vec2 shift=e*dot(e,e)*.0038;
  c.r+=.52*(texture2D(img,p+shift).r-raw.r);
  c.b+=.52*(texture2D(img,p-shift).b-raw.b);
  c+=texture2D(glow,p).rgb*(.135+.39*night+.08*dusk);
 }
 // Screen-space shaft integration. Occluded samples include window mullions and leaves.
 if((grade>1.5||grade>.5&&dusk>.32)&&solar.z>0.){
  vec2 delta=solar.xy-p;
  float dist=length(delta),scatter=0.;
  float facing=1.-smoothstep(.12,1.16,dist);
  if(facing>.001){
   for(int i=0;i<14;i++){
    vec2 uv=p+delta*((float(i)+n)*.048);
    float sky=smoothstep(.9995,.99996,texture2D(zbuf,uv).r);
    scatter+=sky*(1.-.047*float(i));
   }
   vec3 hue=mix(vec3(1.,.94,.82),vec3(1.,.61,.26),dusk);
   float uncovered=texture2D(zbuf,solar.xy).r>.99997?1.:0.;
   float onscreen=1.-smoothstep(.46,.54,max(abs(.5-solar.x),abs(.5-solar.y)));
   vec2 streak=p-.5+(solar.xy-.5)*.74;
   float ghosts=pow(max(0.,1.-length(streak)*21.),1.25)+.35*exp(-100.*abs(length(p-.5+(solar.xy-.5)*.51)-.068));
   c+=solar.z*facing*(hue*(scatter*.009+uncovered*onscreen*.012/(.028+dist*dist*4.))+vec3(.025,.062,.053)*ghosts*onscreen*uncovered);
  }
 }
 if(sharp>0.){
  vec3 avg=(texture2D(img,p+vec2(px.x,0)).rgb+texture2D(img,p-vec2(px.x,0)).rgb+texture2D(img,p+vec2(0,px.y)).rgb+texture2D(img,p-vec2(0,px.y)).rgb)*.25;
  c+=clamp(raw.rgb-avg,vec3(-.08),vec3(.08))*sharp;
 }
 c*=1.-.36*dot(e,e);
 c=aces(max(c,vec3(.0001)));
 c=stock(c);
 c=1.055*pow(max(c,vec3(.00031)),vec3(.416667))-.055;
 c+=(rand(gl_FragCoord.xy+fract(t)*161.34)-.5)*.014;
 gl_FragColor=vec4(c,1.);
}`

function post(renderer,camera,scene) {
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const target=()=>new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false})
 const rt=target(),a=target(),b=target()
 rt.depthBuffer=true;rt.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const vec=()=>new T.Vector2()
 const uniforms={}
 for(const [k,v] of Object.entries({...filmUniforms(),img:rt.texture,surface:rt.texture,zbuf:rt.depthTexture,glow:b.texture,px:vec(),pixel:vec(),fr:vec(),stage:0,t:0,grade:2,hot:0,speed:0,dof:0,wet:0,night:0,exposure:1.33}))uniforms[k]={value:v}
 const material=fragmentShader=>new T.ShaderMaterial({vertexShader:vert,fragmentShader,uniforms,depthTest:false,depthWrite:false})
 const full=material(finish),light=material(bloom),sheet=new T.Mesh(new T.PlaneGeometry(2,2),full)
 sheet.frustumCulled=false
 const aa=resolve(renderer,camera,scene,rt,target,vert,sheet,ortho,hdr)
 return {resize(w,h,g){
   rt.setSize(w,h);aa.size(w,h,g)
   a.setSize(Math.ceil(w/4),Math.ceil(h/4));b.setSize(a.width,a.height)
   uniforms.px.value.set(1/w,1/h)
  },draw(scene,info){
   aa.begin(info.grade)
   renderer.setRenderTarget(rt);renderer.render(scene,camera)
   const color=aa.finish(info.grade)
   for(const k of Object.keys(info))uniforms[k].value=info[k]
   if(info.grade>0){
    sheet.material=light
    uniforms.pixel.value.set(.86/a.width,0);uniforms.stage.value=0;uniforms.img.value=color
    renderer.setRenderTarget(a);renderer.render(sheet,ortho)
    uniforms.pixel.value.set(0,.86/a.height);uniforms.stage.value=1;uniforms.img.value=a.texture
    renderer.setRenderTarget(b);renderer.render(sheet,ortho)
   }
   uniforms.fr.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
   uniforms.img.value=color;sheet.material=full
   renderer.setRenderTarget(null);renderer.render(sheet,ortho)
  }}
}

// Cap supersampling on HiDPI. Both top presets already accumulate subpixel
// samples over time. The resolution slider scales these base dimensions.
export function rasterSize(g,width,height,dpr,scale=1){
 const ratio=Math.min(dpr,[.85,1,1,1.05][g],[1080,1280,1344,2048][g]/width,Math.sqrt([730000,1024000,1700000,2304000][g]/(width*height)))*scale
 return [Math.floor(width*ratio),Math.floor(height*ratio)]
}

// Avoid updating all four cascades in a single frame as the far lights
// come due. A camera cut, teleport or quality change always overrides this.
const shadowPeriods=[[3,26],[2,9],[2,6,12,24],[1,4,12,28]]
const shadowOffsets=[[0,0],[0,0],[0,1,3,5],[0,1,2,3]]
export function shadowTick(frame,grade,cascade){
 return frame%shadowPeriods[grade][cascade]===shadowOffsets[grade][cascade]
}

export function lighting(canvas,scene,camera){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
 // Downsample only the multisampled refraction buffer behind indoor panes.
 renderer.transmissionResolutionScale=.375
 renderer.debug.checkShaderErrors=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const fx=post(renderer,camera,scene)
 let output,sharp=0,ev=NaN,exposureTime=0
 // Reconstruct receiver coordinates once for a broad advecting cloud-shadow layer.
 T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace('vec3 geometryPosition = - vViewPosition;',`
 vec3 geometryPosition = - vViewPosition;
 vec3 coastPos=cameraPosition+(vec4(geometryPosition,0.)*viewMatrix).xyz;
 #if NUM_DIR_LIGHTS > 0
 vec2 wind=(vec4(directionalLights[0].direction,0.)*viewMatrix).xz;
 vec2 qCloud=coastPos.xz*.023+wind*12.;
 float cloudShadow=1.-.23*smoothstep(.45,1.87,sin(qCloud.x+sin(qCloud.y))+cos(qCloud.y*1.17+.72*cos(qCloud.x*1.76)));
 #endif
 `)
 // Blocker depth controls penumbra radius on the high tiers.
 T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',`
 #elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  #if NUM_DIR_LIGHT_SHADOWS > 2
   vec2 disk=vec2(1.,0.)/shadowMapSize;
   float closer=0.,blockers=0.;
   for(int i=0;i<5;i++){
    float sampleDepth=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+disk*1.75));
    float offset=shadowCoord.z-sampleDepth;
    if(offset>.00005){closer+=offset;blockers++;}
    disk=mat2(.309,.951,-.951,.309)*disk;
   }
   float width=clamp(closer*shadowRadius/max(1.,blockers),.72,3.1);
   float visibility=0.;
   for(int i=0;i<10;i++){
    visibility+=texture2DCompare(shadowMap,shadowCoord.xy+disk*sqrt(float(i)*.1)*width,shadowCoord.z);
    disk=mat2(-.737,.676,-.676,-.737)*disk;
   }
   return mix(1.,visibility*.1,shadowIntensity);
  #endif
 `)
 // Four logarithmically spaced, texel-aligned maps at the two highest tiers.
 T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',`
 getDirectionalLightInfo( directionalLight, directLight );
 directLight.color*=cloudShadow;
 #if NUM_DIR_LIGHTS > 2
 #if UNROLLED_LOOP_INDEX == 0
 directLight.color*=1.-smoothstep(10.,14.,length(geometryPosition));
 #elif UNROLLED_LOOP_INDEX == 1
 directLight.color*=smoothstep(10.,14.,length(geometryPosition))*(1.-smoothstep(33.,43.,length(geometryPosition)));
 #elif UNROLLED_LOOP_INDEX == 2
 directLight.color*=smoothstep(33.,43.,length(geometryPosition))*(1.-smoothstep(85.,105.,length(geometryPosition)));
 #else
 directLight.color*=smoothstep(85.,105.,length(geometryPosition));
 #endif
 #elif UNROLLED_LOOP_INDEX == 0
 directLight.color *= 1.-smoothstep(27.,36.,length(geometryPosition));
 #else
 directLight.color *= smoothstep(27.,36.,length(geometryPosition));
 #endif
 directLight.visible=dot(directLight.color,vec3(1.))>.00001;
 `)
 T.ShaderChunk.opaque_fragment+=`
 #if defined(STANDARD) && defined(OPAQUE)
 gl_FragColor.a=material.roughness;
 #ifdef USE_CLEARCOAT
 gl_FragColor.a=mix(gl_FragColor.a,material.clearcoatRoughness,material.clearcoat);
 #endif
 #endif
 `
 const lights=[46,163,132,335].map((radius,i)=>{
  const light=new T.DirectionalLight(0xffefd8,2.6),s=light.shadow
  Object.assign(s.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:2,far:710})
  s.camera.updateProjectionMatrix()
  s.bias=i?-.00028:-.00011;s.normalBias=i?.14:.035
  s.autoUpdate=false;light.castShadow=true
  scene.add(light,light.target)
  return light
 })
 const probe=new T.LightProbe(),hemi=new T.HemisphereLight(0xb8dbff,0xf6c5a0,1.35)
 probe.sh.coefficients[0].set(.51,.49,.47);probe.sh.coefficients[1].set(-.16,-.11,-.045)
 scene.add(hemi,probe)
 const bounce=indirect(probe)
 const beam=new T.SpotLight(0xfff0d2,0,56,.48,.6,1.55),blink=new T.PointLight(0xffad61,0,10)
 const lampPool=new T.PointLight(0xffcb87,0,22,1.8)
 const walkGlow=new T.PointLight(0x64caff,0,15,1.7)
 beam.shadow.mapSize.set(512,512);beam.shadow.normalBias=.035;beam.shadow.bias=-.0005;beam.shadow.autoUpdate=false
 scene.add(beam,beam.target,blink,lampPool,walkGlow)
 const skyU={sun:{value:new V()},horizon:{value:new C()},zenith:{value:new C()},sunColor:{value:new C()},t:{value:0},storm:{value:0},night:{value:0},dusk:{value:0}}
 const sky=new T.Mesh(new T.SphereGeometry(1020,40,22),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:skyU,vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:skyCode}))
 sky.frustumCulled=false;sky.renderOrder=500;scene.add(sky)
 const envScene=new T.Scene(),envMap=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const envCamera=new T.CubeCamera(.5,1400,envMap)
 envScene.add(sky.clone(),envCamera)
 scene.fog=new T.FogExp2(0xabcbe0,.0035)
 let grade=2,lastEnv='',count=0
 const rainGeo=new T.BufferGeometry(),rainArray=new Float32Array(6*1650)
 for(let i=0;i<rainArray.length;i+=6){
  const x=Math.random()*56-28,y=Math.random()*32,z=Math.random()*56-28
  rainArray.set([x,y,z,x+.1,y-.68,z+.095],i)
 }
 rainGeo.setAttribute('position',new T.BufferAttribute(rainArray,3))
 const rain=new T.LineSegments(rainGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:skyU.t,night:skyU.night,storm:skyU.storm,gale:{value:0}},vertexShader:`
 uniform float t,gale;
 varying float opacity;
 void main(){
  float bottom=mod(float(gl_VertexID),2.);
  vec3 seed=position-bottom*vec3(.1,-.68,.095);
  float wind=2.7+gale*14.+sin(t*.8);
  vec3 p=seed+vec3(t*(2.7+gale*14.)+sin(seed.z+t),-t*(20.+sin(seed.x)*3.),t*.8);
  // Wrap in world space, including when a car drives through the shower.
  p=mod(p-cameraPosition+vec3(28.,8.,28.),vec3(56.,32.,56.))-vec3(28.,8.,28.);
  p+=vec3(wind,-21.,.8)*bottom*(.018+.007*sin(seed.y));
  float d=length(p);
  opacity=smoothstep(1.2,5.,d)*(1.-smoothstep(19.,28.,d))*(.25+.75*bottom);
  gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
 }`,
 fragmentShader:`uniform float storm,night;varying float opacity;
 void main(){gl_FragColor=vec4(vec3(.69,.85,1.)*(1.-.52*night),opacity*.47*smoothstep(.58,.94,storm));}`}))
 scene.add(rain)
 function resize(g,state){
  grade=g
  const [w,h]=rasterSize(g,innerWidth,innerHeight,devicePixelRatio,state.scale)
  renderer.setSize(w,h,false);fx.resize(w,h,g)
  output?.resize(w,h,state.upscale);sharp=state.upscale&&!output ? .56 : 0
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  for(let i=0;i<4;i++){
   const s=lights[i].shadow,r=g<2?[46,163,132,335][i]:[18,54,132,335][i]
   lights[i].visible=i<2||g>=2
   const size=([1024,1280,1344,2048][g])/(i>=2||i&&g===0?2:1)
   s.radius=710*.012*size/(2*r)
   s.normalBias=Math.min(.24,r*1.5/size)
   s.bias=-.000035-r*.0000012
   Object.assign(s.camera,{left:-r,right:r,top:r,bottom:-r});s.camera.updateProjectionMatrix()
   if(s.mapSize.x!==size){if(s.map){s.map.dispose();s.map=null} s.mapSize.set(size,size)}
   s.needsUpdate=true
  }
 }
 const atmosphere={
  keys:[0x8ed6de,0xfef5ee,0x77e6d7,0xffd596,-.000274],
  swamp:[0xa0af90,0xd8e6be,0xffbd5b,0xffc274,.00336],
  suburbs:[0xc8ddea,0xfff4db,0xffbc97,0xffdda3,-.00016],
  port:[0xc6b7a6,0xe9d4bd,0x70bfff,0xffa14f,.000679],
  rough:[0xb9979a,0xf3dbcb,0xf25584,0xffaa61,.000384],
  country:[0xdfcca4,0xffe9be,0x80a7a5,0xffad5f,.00036],
  airport:[0xbacbd7,0xdbe8fa,0x71a7ff,0xf3ece1,-.00025]
 }
 const solar=new V(),tmp=new C(),sun=skyU.sun.value
 function update(g){
  const {hour,weather,wet,t,car,player:p}=g
  const a=(hour-6)*Math.PI/12
  sun.set(Math.cos(a),Math.sin(a)*.87,.31+.93*Math.cos(a)).normalize()
  const night=1-T.MathUtils.smoothstep(sun.y,-.22,.086),dusk=(1-T.MathUtils.smoothstep(Math.abs(sun.y),.025,.39))*(1-night)
  g.night=night;g.sun=sun
  skyU.t.value=t;skyU.storm.value=weather;skyU.night.value=night;skyU.dusk.value=dusk
  const lightning=g.flash||0
  const fog=scene.fog
  fog.density=.00333+weather*.0049+night*.00042+dusk*.00042
  fog.color.set(0xb0cee9).lerp(tmp.set(0xff926c),dusk*.93).lerp(tmp.set(0x7e94a3),weather).lerp(tmp.set(0x384574),night).multiplyScalar(1+lightning)
  // Ease local haze across district boundaries. Nearby surfaces share
  // the same diffuse tint as the sky without tinting the player's HUD.
  const sunPoint=g.photo?camera.position:p,px=sunPoint.x,pz=sunPoint.z
  const zone=districtAt(px,pz).id,bias=atmosphere[zone]
  const edge=Math.min(Math.abs(pz-435),Math.abs(pz+435),Math.abs(px-435),Math.abs(px+540))
  const strength=bias?clamp(edge/84)*clamp(1-(sunPoint.y||0)/254):0
  if(bias){
   fog.density+=strength*bias[4]*(1+weather*.33)
   fog.color.lerp(tmp.set(bias[0]),strength*(1-night)*(zone==='swamp'?.53:.27)*(1-.49*weather))
  }
  skyU.horizon.value.copy(fog.color)
  skyU.zenith.value.set(0x1769bc).lerp(tmp.set(0x584484),dusk).lerp(tmp.set(0x53616c),weather).lerp(tmp.set(0x0a1329),night)
  skyU.sunColor.value.set(0xfff2db).lerp(tmp.set(0xff9958),dusk).lerp(tmp.set(0xb5ceff),night)
  hemi.intensity=.84*(1-night*.56)*(1-.4*weather)+lightning
  hemi.color.set(0xc4e0ff).lerp(tmp.set(0xffb985),dusk*.36).lerp(tmp.set(0x88a5ed),night)
  if(bias)hemi.color.lerp(tmp.set(bias[1]),strength*.38*(1-night))
  bounce(g);probe.intensity=(1-night*.65)*.82
  const key=[Math.round(hour*(dusk>.1?6:2)),Math.round(weather*4)].join('/')
  if(key!==lastEnv){
   envCamera.update(renderer,envScene);scene.environment=envMap.texture;lastEnv=key
  }
  scene.environmentIntensity=(.65-.17*weather)*(1-.23*night)
  count++
  for(let i=0;i<(grade>1?4:2);i++){
   const l=lights[i],s=l.shadow,step=2*s.camera.right/s.mapSize.x
   l.color.copy(skyU.sunColor.value)
   l.intensity=(3.96+1.12*dusk)*(1-night*.845)*(1-.912*weather)
   if(shadowTick(count,grade,i)||!s.map||l.target.position.distanceTo(camera.position)>18){
    l.target.position.copy(camera.position).divideScalar(step).round().multiplyScalar(step)
    l.position.copy(sun).multiplyScalar(night>.63?-345:345)
    l.position.y=Math.max(42,l.position.y)
    l.position.add(l.target.position);s.needsUpdate=true
   }
  }
  sky.position.copy(camera.position)
  rain.visible=weather>.58&&(!g.inside||g.inside.roof);rain.position.set(camera.position.x,camera.position.y-8,camera.position.z)
  rain.material.uniforms.gale.value=g.cyclone?weather:0
  if(g.cyclone)fog.density+=.006*weather
  rainGeo.setDrawRange(0,[1050,2200,3300,3300][grade])
  // Keep a light budget for the nearest intersection and illuminated shopfront.
  const gx=T.MathUtils.clamp(Math.round(p.x/100)*100,-400,400)
  const gz=T.MathUtils.clamp(Math.round(p.z/100)*100,-400,400)
  const sx=p.x>gx||gx===-400?1:-1,sz=p.z>gz?1:-1
  const lightZ=gz+(p.z>gz+17?26:p.z<gz-17?-26:0)
  lampPool.position.set(gx+6.75*sx,6.35,lightZ)
  lampPool.intensity=night*68
  const aisleZ=gz+(Math.abs(p.z-gz)<14?-16:sz*24)
  walkGlow.position.set(gx+11.4*sx,3.25,aisleZ)
  walkGlow.intensity=night*32
  lampPool.color.set(bias?.[3]??0xffcb87)
  walkGlow.color.set(bias?.[2]??0x64caff)
  if(bias&&g.city?.illuminate){
   g.city.illuminate(0,px,pz,lampPool,night)
   g.city.illuminate(1,px,pz,walkGlow,night)
  }
  const lamp=car||g.headCar
  beam.intensity=lamp?245*(night+.42*weather)*(lamp.lamps??2)/2:0
  beam.castShadow=grade>=2
  beam.shadow.needsUpdate=beam.castShadow&&beam.intensity>0&&count%2===0
  if(lamp){
   const {x,z,yaw}=lamp
   beam.position.set(x-2*Math.sin(yaw),.81,z-2*Math.cos(yaw))
   beam.target.position.set(x-16*Math.sin(yaw),-.54,z-16*Math.cos(yaw))
  }
  if(g.combat?.flash)blink.position.copy(g.combat.flash);blink.intensity=g.muzzle*145
 }
 function draw(g){
  const now=performance.now(),dt=Math.min(1,(now-exposureTime)*.001),photo=g.photo
  const targetEV=15-Math.log2(1.17+g.night*.64+g.weather*.18)-(g.inside&&!g.inside.roof?.43:0)
  ev=Number.isFinite(ev)&&!photo?ev+(targetEV-ev)*(1-Math.exp(-dt*(ev>targetEV?2.6:5.1))):targetEV
  exposureTime=now
  solar.copy(sun).transformDirection(camera.matrixWorldInverse)
  const front=-solar.z
  solar.applyMatrix4(camera.projectionMatrix).multiplyScalar(.5).addScalar(.5)
  solar.z=front>.28?(1-g.night)*(1-g.weather)*front:0
  fx.draw(scene,{grade,solar,sharp,dusk:skyU.dusk.value,twilight:4*g.night*(1-g.night),filterMode:photo?.filter||0,focus:photo?.focus||10,t:g.t,night:g.night,wet:g.wet,hot:clamp(sun.y)*(1-g.night)*(1-g.weather),speed:clamp((Math.abs(g.car?.speed||0)-19)/25),dof:photo?photo.aperture:g.cut>0?.63:0,exposure:(photo?.exposure||1)*2**(15-ev)})
  output?.draw()
 }
 return {resize,update,draw,renderer,present(o){output=o},
  bc:renderer.extensions.has('WEBGL_compressed_texture_s3tc')&&renderer.extensions.has('WEBGL_compressed_texture_s3tc_srgb'),
  upload:tex=>renderer.initTexture(tex),
  setSky:assets=>{for(const k of ['day','sunset','night','storm'])skyU[k+'Map']={value:assets[k]}}
 }
}
