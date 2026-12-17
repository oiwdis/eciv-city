// The district atlas, glass masks and custom water require WebGL GLSL. Keep that
// rasterizer and hand off its output as a GPU external image without CPU readback.
import {TSL, WebGPURenderer, MeshBasicNodeMaterial, QuadMesh, CanvasTexture, LinearFilter, LinearSRGBColorSpace, Vector2} from './three.webgpu.min.js'
export async function display(source){
 if(!navigator.gpu||!await navigator.gpu.requestAdapter().catch(()=>null))return null
 const canvas=document.createElement('canvas')
 canvas.id='display';canvas.setAttribute('aria-hidden','true')
 let gpu
 try{
  gpu=new WebGPURenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
  gpu.outputColorSpace=LinearSRGBColorSpace
  gpu.debug.checkShaderErrors=false
  await gpu.init()
  if(!gpu.backend.isWebGPUBackend){gpu.dispose();return null}
  gpu.onDeviceLost=()=>canvas.remove()
  const mat=new MeshBasicNodeMaterial(),image=new CanvasTexture(source)
  image.flipY=false;image.minFilter=LinearFilter;image.generateMipmaps=false
  const {vec2,vec4,texture,uv,uniform}=TSL
  const sharp=uniform(0),texel=uniform(new Vector2(1,1))
  // Mild lens correction and contrast-limited sharpening for fractional scales.
  const r=uv().sub(.5),q=r.mul(r.dot(r).mul(.012).add(.993)).add(.5)
  const c=texture(image,q).rgb,x=vec2(texel.x,0),y=vec2(0,texel.y)
  const average=texture(image,q.add(x)).rgb.add(texture(image,q.sub(x)).rgb).add(texture(image,q.add(y)).rgb).add(texture(image,q.sub(y)).rgb).mul(.25)
  mat.fragmentNode=vec4(c.add(c.sub(average).clamp(-.085,.085).mul(sharp)),1)
  mat.depthWrite=mat.depthTest=false
  const quad=new QuadMesh(mat)
  source.after(canvas)
  let alive=true,sourceWidth=0,sourceHeight=0
  return {canvas,resize(w,h,up){
   if(!alive)return
   // A CanvasTexture keeps its original GPU allocation until disposed.
   // Preserve the node binding but reallocate when the raster changes size.
   if(sourceWidth&&(sourceWidth!==w||sourceHeight!==h))image.dispose()
   sourceWidth=w;sourceHeight=h
   gpu.setSize(up?Math.max(w,innerWidth):w,up?Math.max(h,innerHeight):h,false)
   sharp.value=up?.64:.12;texel.value.set(1/w,1/h)
  },draw(){
   if(!alive)return
   try{image.needsUpdate=true;quad.render(gpu)}
   catch{alive=false;canvas.remove();gpu.dispose()}
  }}
 }catch{canvas.remove();return null}
}
