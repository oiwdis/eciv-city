import * as T from './three.module.min.js'
import {PathTracingRenderer,PhysicalCamera,MeshBVH,CENTER,getTextures,FullScreenQuad,CubeToEquirectGenerator} from './tracer-vendor.js'
import {snapshot} from './still-geometry.js'

const frame=()=>new Promise(requestAnimationFrame)
const now=()=>performance.now()
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))

// The street renderer packs different materials and lighting masks into the
// same draw. Preserve their room apertures and wetness on secondary rays too.
function streetSurfaces(g,m){
 const fabric=g.city.fabric,fog=g.scene.fog
 const values={
  streetGuide:0,streetCut:fabric.cut,streetBand:fabric.band,streetMask:fabric.uniforms.paneMask.value,
  streetClock:g.t,streetNight:g.night,streetWet:g.wet,streetFog:fog.color,streetDensity:fog.density
 }
 for(const [key,value] of Object.entries(values))m.uniforms[key]={value}
 m.fragmentShader=`
  uniform float streetGuide;
  uniform vec4 streetCut;
  uniform vec2 streetBand;
  uniform sampler2D streetMask;
  uniform float streetClock,streetNight,streetWet,streetDensity;
  uniform vec3 streetFog;
  vec3 streetPoint;
  float streetDistance;
  float tileNoise(vec2 p){
   vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));v+=dot(v,v.yzx+19.19);
   return fract((v.x+v.y)*v.z);
  }
  float tileGrain(vec2 p){
   vec2 q=floor(p),t=smoothstep(vec2(0.),vec2(1.),fract(p));
   return mix(mix(tileNoise(q),tileNoise(q+vec2(1.,0.)),t.x),
     mix(tileNoise(q+vec2(0.,1.)),tileNoise(q+1.),t.x),t.y);
  }
 `+m.fragmentShader
 // Metal defines pow(x, y) only for a nonnegative x, even when y is 2.
 .replace('return pow( ( 1.0 - eta ) / ( 1.0 + eta ), 2.0 );','float ratio=(1.-eta)/(1.+eta);return ratio*ratio;')
 .replace('float F = schlickFresnel( dot( wi, wh ), f0 );','float F=schlickFresnel(clamp(abs(dot(wi,wh)),0.,1.),f0);')
 .replace('#define RAY_OFFSET 1e-4','#define RAY_OFFSET 2e-6')
 .replace('vec3 baseNormal = normal;', 'if(dot(normal,surfaceHit.faceNormal)*surfaceHit.side<0.)normal=-normal; vec3 baseNormal=normal;')
 .replace('SurfaceRecord surf;\n\t\t\t\t\t\tif (','SurfaceRecord surf;\n streetPoint=ray.origin+ray.direction*surfaceHit.dist; if (')
 .replace('vec4 albedo = vec4( material.color, material.opacity );','vec4 albedo=vec4(material.color,min(material.opacity,1.));')
 .replace('vec4 albedo = vec4( material.color, material.opacity );',`
   float tile=material.opacity-100.;
   if(tile>=0.&&streetPoint.y>streetBand.x&&streetPoint.y<streetBand.y&&
     all(lessThan(abs(streetPoint.xz-streetCut.xy),streetCut.zw)))return SKIP_SURFACE;
   vec4 albedo = vec4(material.color,min(material.opacity,1.));
  `)
 .replace('surf.metalness = metalness;',`
   if(material.opacity>=30.&&material.opacity<45.){
    float region=mod(material.opacity-30.,5.);
    float actor=floor((material.opacity-30.)/5.);
    if(region==2.&&material.normalMap>=0&&texture2D(textures,vec3(uv,material.normalMap)).a<.305)return SKIP_SURFACE;
    if(actor>0.){
     albedo.rgb/=max(vec3(.00001),vertexColor.rgb);
     vec2 garment=(uv-.00390625)/vec2(.5546875,.9921875);
     float cu=abs(garment.x-.5);
     if(region==0.&&((cu<.185&&garment.y<.858)||(cu>.19&&garment.y>.458&&garment.y<.606)))
      albedo.rgb=vertexColor.rgb*clamp(dot(albedo.rgb,vec3(.3,.56,.14))*24.,.12,2.4)+albedo.rgb*.11;
    }
    albedo.rgb*=1.-streetWet*(region==0.?.31:.048);
    roughness=max(.08,roughness-streetWet*.13);
   }
   if(tile>=6.&&tile<12.){
    vec2 count=tile==11.?vec2(4.,1.):tile<9.?vec2(4.):vec2(2.);
    vec2 cell=floor(uv*count);
    float span=textureSampleBarycoord(attributesArray,ATTR_TANGENT,surfaceHit.barycoord,surfaceHit.faceIndices.xyz).w;
    int at=int(round(vertexColor.a)+cell.y*round(span)+cell.x);
    float state=texelFetch(streetMask,ivec2(at%1024,at/1024),0).r;
    vec2 frame=abs(fract(uv*count)-.5);
    if(max(frame.x,frame.y)<(tile<9.?.418:.36)){
     float sunlit=step(.21,mod(state,.502));
     float lamp=tileNoise(vec2(float(at),1.));
     emission+=streetNight*sunlit*(.08+albedo.rgb)*mix(vec3(.94,.49,.17),vec3(.37,.53,.78),step(.81,lamp));
     if(state>.5){roughness=.88;clearcoat=0.;metalness=0.;albedo.rgb*=.157;emission*=.19;}
    }else{roughness=.53;clearcoat=.02;metalness=.18;}
   }
   if(tile==1.||tile==2.||tile==19.){
    vec2 xy=streetPoint.xz;
    float stain=tileGrain(xy*.41)+tileGrain(xy*4.7)*.18;
    float water=streetWet*smoothstep(.41,.73,stain);
    albedo.rgb*=.93+.14*stain-.21*water;
    roughness=max(.074,roughness-.15*water);
    clearcoat=.92*water;clearcoatRoughness=.043;
    if(tile==19.)albedo.rgb*=.26+.61*smoothstep(.18,.6,tileGrain(xy*27.)*.74+stain*.3);
   }
   if(tile==-20.){
    vec2 q=uv;
    float t=streetClock;
    vec2 slope=vec2(.07*cos(dot(q,vec2(.84,.32))-1.7*t),.055*cos(dot(q,vec2(1.8,-.73))-1.4*t));
    slope+=(vec2(tileGrain(q*2.31+vec2(t,0.)),tileGrain(q*1.66+vec2(0.,t)))-.5)*.224;
    surf.normal=normalize(surf.normal+vec3(slope.x,0.,slope.y));
    clearcoatNormal=surf.normal;
    float shore=abs(q.x+480.);
    albedo.rgb=mix(vec3(.022,.38,.32),vec3(.006,.117,.172),smoothstep(0.,60.,shore));
    albedo.rgb+=vec3(.71,.78,.75)*(1.-smoothstep(.7,4.9,shore))*smoothstep(.38,.74,tileGrain(q*.86+t));
   }
   surf.metalness = metalness;
  `)
 .replace('gl_FragColor = vec4( 0, 0, 0, 1 );','streetDistance=0.;gl_FragColor = vec4( 0, 0, 0, 1 );')
 .replace('vec2 jitteredUv = vUv +','vec2 jitteredUv = vUv + (1.-streetGuide)*')
 .replace('apertureSample *= physicalCamera.bokehSize','apertureSample *= (1.-streetGuide)*physicalCamera.bokehSize')
 .replace('scatterRec = bsdfSample( - ray.direction, surf );',
    `if (streetDistance==0.)streetDistance=distance(cameraWorldMatrix[3].xyz,streetPoint);
     if(streetGuide>.5){
       gl_FragColor=vec4(sqrt(max(surf.color+.27*surf.emission,vec3(0.))),log2(1.+streetDistance));
       return;
     }
     scatterRec=bsdfSample(-ray.direction,surf);`)
 .replace('gl_FragColor.a *= opacity;',`
    vec3 rgb=max(gl_FragColor.rgb,vec3(0.));
    float haze=streetDensity*streetDistance;
    gl_FragColor.rgb=mix(min(rgb,vec3(10.)),streetFog,1.-exp(-haze*haze));
    gl_FragColor.a*=opacity;
  `)
}

// Finish in display space so the edge-aware filter preserves small bright
// signage and skin detail. The exported canvas is independent of the game.
const displayShader=`
 varying vec2 st;
 uniform sampler2D image,guide;
 uniform vec2 pixel;
 uniform float gain,spp;
 uniform int grade;
 vec3 tone(vec3 x){
  x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x*gain;
  x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
  x=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);
  return pow(x,vec3(.454545));
 }
 void main(){
  vec3 center=texture2D(image,st).rgb;
  vec4 key=texture2D(guide,st);
  vec3 filtered=vec3(0.);
  float total=0.;
  float sharp=clamp(.038*spp,.43,4.);
  float falloff=clamp(.003*spp+.085,.112,.29);
  vec3 middle=tone(center);
  for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){
   vec2 offset=vec2(float(x),float(y));
   vec2 q=st+offset*pixel;
   vec3 p=texture2D(image,q).rgb;
   vec4 trait=texture2D(guide,q);
   vec4 delta=key-trait;
   vec3 lum=middle-tone(p);
   float edge=dot(delta.rgb,delta.rgb)*18.+104.*delta.a*delta.a;
   float w=exp(-falloff*dot(offset,offset)-edge-sharp*min(.49,dot(lum,lum)));
   filtered+=w*p;
   total+=w;
  }
  vec3 c=tone(mix(filtered/max(total,.0001),center,clamp(.0015*spp,.022,.18)));
  float l=dot(c,vec3(.2126,.7152,.0722));
  if(grade==1)c=(c*vec3(1.08,1.018,.901)+vec3(.02,.013,.007));
  if(grade==2)c=c*vec3(.912,1.,1.088)+vec3(0.,.004,.018);
  if(grade==3)c=vec3(l);
  vec2 r=st-.5;
  gl_FragColor=vec4(c*(1.-.24*dot(r,r)),1.);
 }
`
function develop(renderer,pt,width,height,spp,gain,grade,owned){
 const guide=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,depthBuffer:false})
 owned.push(guide)
 pt.material.uniforms.streetGuide.value=1
 pt.material.blending=T.NoBlending
 renderer.setRenderTarget(guide)
 pt._fsQuad.render(renderer)
 const target=pt.alpha?pt._blendTargets[spp%2]:pt.target
 const material=new T.ShaderMaterial({
  uniforms:{image:{value:target.texture},guide:{value:guide.texture},pixel:{value:new T.Vector2(1/width,1/height)},gain:{value:gain},spp:{value:spp},grade:{value:grade}},
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:displayShader,blending:T.NoBlending,depthWrite:false,depthTest:false
 })
 const screen=new FullScreenQuad(material),buffer=new T.WebGLRenderTarget(width,height,{depthBuffer:false})
 owned.push(material,screen,buffer)
 renderer.setRenderTarget(buffer);screen.render(renderer)
 const raw=new Uint8Array(width*height*4),canvas=document.createElement('canvas')
 renderer.readRenderTargetPixels(buffer,0,0,width,height,raw)
 canvas.width=width;canvas.height=height
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(width,height),stride=width*4
 for(let i=0;i<height;i++)pixels.data.set(raw.subarray(i*stride,(i+1)*stride),(height-i-1)*stride)
 ctx.putImageData(pixels,0,0)
 return canvas
}
function prepare(g,renderer,pt,scene,owned){
 const {geometry,materials,lights}=scene,m=pt.material,a=geometry.attributes
 const bvh=new MeshBVH(geometry,{strategy:CENTER,maxLeafTris:4,maxDepth:42,verbose:false})
 m.bvh.updateFrom(bvh)
 m.attributesArray.updateFrom(a.normal,a.tangent,a.uv,a.color)
 m.materialIndexAttribute.updateFrom(a.materialIndex)
 m.lights.updateFrom(lights)
 m.iesProfiles.setTextures(renderer,[])
 const textures=getTextures(materials)
 // Cap array memory and preserve enough detail for road and clothing maps.
 if(textures.length>renderer.getContext().getParameter(renderer.getContext().MAX_ARRAY_TEXTURE_LAYERS))
  throw Error('Too many surface layers for this WebGL2 device.')
 const size=textures.length>60?384:512
 const transforms=textures.map(tex=>[tex.matrixAutoUpdate,tex.matrix.clone()])
 try{m.textures.setTextures(renderer,textures,size,size)}
 finally{textures.forEach((tex,i)=>{tex.matrixAutoUpdate=transforms[i][0];tex.matrix.copy(transforms[i][1])})}
 m.materials.updateFrom(materials,textures)
 const source=g.scene.environment
 if(source.isCubeTexture){
  const cube=new CubeToEquirectGenerator(renderer)
  owned.push(cube._quad.material,cube)
  const sky=cube.generate(source,1024,512)
  owned.push(sky);m.envMapInfo.updateFrom(sky)
 }else m.envMapInfo.updateFrom(source)
 m.environmentIntensity=g.scene.environmentIntensity*1.53
 streetSurfaces(g,m)
 m.bounces=3;m.transmissiveBounces=5;m.filterGlossyFactor=.51
 m.defines.FEATURE_DOF=Number(m.physicalCamera.bokehSize>0);m.defines.FEATURE_FOG=0
}
function disposePathTracer(pt){
 const m=pt.material
 for(const target of [m.textures.renderTarget,m.iesProfiles.renderTarget]){
  target.fsQuad.material.dispose();target.dispose()
 }
 for(const item of [m.bvh,m.attributesArray,m.materialIndexAttribute,m.materials,m.lights.tex,m.envMapInfo,
   m.stratifiedTexture,m.stratifiedOffsetTexture,m,pt._blendQuad.material,pt])item.dispose()
}
export async function renderPhoto(g,options={}){
 const {renderer,assets=g.assets||{},seconds=7,exposure=1,focus=10,aperture=0,filter=0,signal,onProgress}=options
 if(!renderer?.isWebGLRenderer||!renderer.extensions.has('EXT_color_buffer_float'))throw Error('A floating-point WebGL2 renderer is required for stills.')
 const start=now(),camera=new PhysicalCamera().copy(g.camera,false)
 const width=roundClamp(options.width??1280,64,2560)
 const height=roundClamp(options.height??width/camera.aspect,64,1920)
 camera.aspect=width/height
 camera.bokehSize=clamp(aperture,0,1)*95;camera.focusDistance=Math.max(.17,focus)
 camera.apertureBlades=7;camera.apertureRotation=.115;camera.anamorphicRatio=1
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const owned=[],target=renderer.getRenderTarget(),gl=renderer.getContext()
 const report=(phase,progress,samples=0)=>onProgress?.({phase,progress,samples})
 const check=()=>{
  if(signal?.aborted)throw new DOMException('Photo cancelled','AbortError')
  if(gl.isContextLost())throw Error('Graphics context lost while rendering')
 }
 let pt
 try{
  check();report('Freezing the scene',.01);await frame();check()
  const scene=snapshot(g,camera,assets,owned)
  if(!scene.triangles)throw Error('No geometry in the active camera.')
  report('Building the light paths',.08);await frame();check()
  pt=new PathTracingRenderer(renderer)
  pt.alpha=!renderer.extensions.has('EXT_float_blend')
  pt.tiles.set(1,1);pt.setSize(width,height);pt.setCamera(camera)
  prepare(g,renderer,pt,scene,owned)
  report('Tracing',.16);await frame();check()
  const duration=clamp(seconds,.12,60)*1000
  const begin=now()
  let last=begin
  do{
   pt.update()
   // Wait for actual GPU completion. Counting requestAnimationFrame callbacks
   // alone can queue work long after the photograph's advertised deadline.
   const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   gl.flush()
   try{
    do{await frame();check()}while(sync&&gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED)
   }finally{if(sync)gl.deleteSync(sync)}
   const current=now()
   if(current-last>=280){
    report('Tracing',.16+.79*Math.min(1,(current-begin)/duration),pt.samples);last=current
   }
   if(current-begin>30000&&pt.samples===0)throw Error('The path tracing shader did not finish compiling.')
  }while(pt.samples<2||now()-begin<duration)
  report('Developing',.97,pt.samples);await frame();check()
  const gain=exposure*(1.51+1.42*g.night+.39*g.weather)*(g.inside&&!g.inside.roof?1.26:1)
  const canvas=develop(renderer,pt,width,height,pt.samples,gain,filter,owned)
  check();report('Ready',1,pt.samples)
  return {canvas,samples:pt.samples,triangles:scene.triangles,elapsed:(now()-start)/1000}
 }finally{
  renderer.setRenderTarget(target)
  if(pt)disposePathTracer(pt)
  for(const obj of owned.reverse())obj.dispose()
 }
}
function roundClamp(x,a,b){return clamp(Math.round(x),a,b)}
