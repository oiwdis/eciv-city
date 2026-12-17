import * as T from './three.module.min.js'
import {N8AOPostPass} from './post/N8AOPostPass.js'
import {SMAAPass} from './post/SMAAPass.js'

// Build 17³ film stocks on a linear RGB lattice, lifted blacks and split-toned shadows.
function stock(gain,lift,saturation){
 const n=17,data=new Uint8Array(n*n*n*4)
 let i=0
 for(let b=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){
  const y=(.2126*r+.7152*g+.0722*b)/16
  for(const [j,v] of [r,g,b].entries()){
   const c=(y+(v/16-y)*saturation)*gain[j]+lift[j]*(1-y)**3
   data[i++]=Math.round(255*Math.max(0,Math.min(1,c+(c-.43)*.24*c*(1-c))))
  }
  data[i++]=255
 }
 const lut=new T.Data3DTexture(data,n,n,n)
 lut.minFilter=lut.magFilter=T.LinearFilter;lut.needsUpdate=true
 return lut
}
export const filmUniforms=()=>({
 noon:stock([1.02,1.01,.996],[.001,.002,.003],1.035),
 gold:stock([1.064,.996,.89],[.003,.003,.006],1.085),
 blue:stock([.91,.99,1.13],[.002,.004,.009],.94),
 sodium:stock([1.09,.99,.93],[.002,.004,.007],1.04),
 dusk:0,twilight:0,filterMode:0,focus:10,sharp:0,solar:new T.Vector3()
})
export const filmCode=`
uniform highp sampler3D noon,gold,blue,sodium;
uniform float dusk,twilight,filterMode,focus,sharp;
uniform vec3 solar;
vec3 stock(vec3 c){
 vec3 q=(clamp(c,0.,1.)*16.+.5)/17.;
 vec3 a=texture(noon,q).rgb,b=texture(gold,q).rgb,h=texture(blue,q).rgb;
 vec3 color=mix(mix(a,b,dusk),mix(texture(sodium,q).rgb,h,twilight),night);
 if(filterMode==1.)color=mix(color,b,.76);
 if(filterMode==2.)color=mix(color,h,.85);
 if(filterMode==3.)color=vec3(dot(color,vec3(.25,.665,.085)));
 return color;
}`
// Depth reprojection and 3x3 cross clipping reject stale geometry on disocclusion.
const temporal=`
 varying vec2 v;
 uniform sampler2D current,zbuf,last;
 uniform mat4 reprojection;
 uniform float blend;
 uniform vec2 pixel;
 void main(){
  float z=texture2D(zbuf,v).x;
  vec4 h=reprojection*vec4(v*2.-1.,z*2.-1.,1.);
  vec3 q=h.xyz/h.w*.5+.5;
  vec3 c=texture2D(current,v).rgb,lo=c,hi=c;
  vec4 prev=texture2D(last,q.xy);
  for(int i=0;i<4;i++){
   vec2 offset=(i<2?vec2(pixel.x,0.):vec2(0.,pixel.y))*(i%2==0?1.:-1.);
   vec3 n=texture2D(current,v+offset).rgb;
   lo=min(lo,n);hi=max(hi,n);
  }
  vec3 history=clamp(prev.rgb,lo-.006,hi+.006);
  float weight=blend*(1.-.44*smoothstep(.001,.035,length(q.xy-v)));
  if(h.w<0.||any(greaterThan(abs(q.xy-.5),vec2(.5)))||abs(prev.a-(1.-q.z))>max(.00004,.022*(1.-q.z)))weight=0.;
  gl_FragColor=vec4(mix(c,history,weight),1.-z);
 }`
export function resolve(renderer,camera,scene,rt,target,vert,sheet,ortho,hdr){
 let frame=0,valid=false,ao,smaa,w=1,h=1
 const result=target(),h1=target(),h2=target(),lastVP=new T.Matrix4(),vp=lastVP.clone()
 const u={current:{},last:{},blend:{},pixel:{value:new T.Vector2()},zbuf:{value:rt.depthTexture},reprojection:{value:new T.Matrix4()}}
 const taa=new T.ShaderMaterial({vertexShader:vert,fragmentShader:temporal,uniforms:u,depthTest:false,depthWrite:false})
 const halton=[[0,-.167],[-.25,.167],[.25,-.389],[-.375,-.055],[.125,.278],[-.125,-.278],[.375,.055],[-.438,.389]]
 let jx=0,jy=0
 return {
  size(width,height,level){
   w=width;h=height;valid=false;u.pixel.value.set(1/w,1/h)
   if(level<2)return
   if(!ao){
    ao=new N8AOPostPass(scene,camera,w,h)
    Object.assign(ao.configuration,{gammaCorrection:false,aoRadius:1.05,intensity:2.9,distanceFalloff:1.5,aoSamples:8,denoiseSamples:6,denoiseRadius:5,denoiseIterations:1,halfRes:true})
   }
   ao.configuration.aoSamples=level===3?16:8
   ao.setSize(w,h);ao.setDepthTexture(rt.depthTexture)
   for(const t of [result,h1,h2])t.setSize(w,h)
  },
  begin(level){
   const m=camera.projectionMatrix.elements
   jx=m[8];jy=m[9]
   if(level>=2&&hdr){
    const [x,y]=halton[frame%8]
    m[8]+=x*2/w;m[9]+=y*2/h;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   }
  },
  finish(level){
   if(level<2)return rt.texture
   ao.render(renderer,rt,result)
   vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   camera.projectionMatrix.elements[8]=jx;camera.projectionMatrix.elements[9]=jy
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   if(!hdr){
    if(!smaa)smaa=new SMAAPass()
    smaa.setSize(w,h);smaa.render(renderer,h1,result);return h1.texture
   }
   const out=frame%2?h1:h2
   u.current.value=result.texture;u.last.value=(frame%2?h2:h1).texture
   u.reprojection.value.copy(vp).invert().premultiply(lastVP)
   u.blend.value=valid?.82:0;lastVP.copy(vp);valid=true;frame++
   sheet.material=taa;renderer.setRenderTarget(out);renderer.render(sheet,ortho)
   return out.texture
  }
 }
}
