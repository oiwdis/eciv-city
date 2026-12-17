import * as T from './three.module.min.js'

// Render one phone-sized frame per published incident. Keep the player's
// camera, HUD and post-processing history out of the witness's view.
export function witnessCamera(renderer){
 const width=400,height=225,phone=new T.PerspectiveCamera(36,width/height,.09,1200)
 let target
 return async function capture(g){
  const {n,point,item}=g.streetPhoto
  g.streetPhoto=null
  if(!n.filming||!n.active||n.hp<=0||!g.los(n,point))return
  target??=new T.WebGLRenderTarget(width,height)
  const visible=n.model.visible,previous=renderer.getRenderTarget()
  const pixels=new Uint8Array(width*height*4)
  const exposure=1.12+.84*g.night
  const held=n.model.userData.holdState?.()
  if(held?.id===6)phone.position.copy(held.grip)
  else phone.position.set(n.x,(n.y||0)+1.52,n.z)
  phone.lookAt(point.x,(point.y||0)+1.04,point.z)
  let read
  try{
   n.model.visible=false
   renderer.setRenderTarget(target)
   renderer.render(g.scene,phone)
   read=renderer.readRenderTargetPixelsAsync(target,0,0,width,height,pixels)
  }finally{
   renderer.setRenderTarget(previous)
   n.model.visible=visible
  }
  await read
  if(!g.exp.feed.includes(item))return
  // WebGL returns linear RGBA from the bottom up. The alpha channel stores
  // material roughness, so make the JPEG opaque before encoding.
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height)
  const lut=Uint8ClampedArray.from({length:256},(_,i)=>255*Math.pow(i/255*exposure,1/2.2))
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const a=((height-1-y)*width+x)*4,b=(y*width+x)*4
   for(let k=0;k<3;k++)image.data[b+k]=lut[pixels[a+k]]
   image.data[b+3]=255
  }
  ctx.putImageData(image,0,0)
  item.photo=canvas.toDataURL('image/jpeg',.78).split(',')[1]
 }
}
