import {renderPhoto} from './tracer.js'
import * as T from './three.module.min.js'

const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
const pad=n=>('0'+Math.floor(n)).slice(-2)
const clock=h=>pad(h)+':'+pad((h*60+.0001)%60)

export function cameraTools(g,hud,renderer,redraw){
 const el=id=>document.getElementById(id)
 const panel=el('photo'),still=el('still'),save=el('savePhoto'),trace=el('trace')
 const sun=el('sunTime'),ev=el('iris'),iris=el('lens'),focus=el('focus'),filter=el('stock')
 const progress=el('developing'),status=el('status'),controls=el('lensControls')
 const camera=g.camera,keys=new Set(),vec=new T.Vector3(),origin=new T.Vector3()
 let saved,job=null,leaving=false,fromPhone=false
 const dirty=()=>{
  if(!g.photo||job)return
  still.hidden=true;save.disabled=true
  status.textContent='Path tracing takes several seconds.'
 }
 function change(){
  if(!g.photo||job)return
  dirty()
  g.hour=+sun.value
  Object.assign(g.photo,{aperture:+iris.value,focus:+focus.value,exposure:2**(+ev.value),filter:+filter.value})
  el('clockValue').value=clock(g.hour)
  el('evValue').value=(ev.value>0?'+':'')+(+ev.value).toFixed(2)+' EV'
  el('lensValue').value=Math.round(iris.value*100)+'%'
  el('focusValue').value=(+focus.value).toFixed(2)+' m'
 }
 controls.addEventListener('input',change)
 controls.addEventListener('change',change)
 function open(){
  fromPhone=g.menu==='phone'
  g.wheel=g.tap=g.fire=g.aim=false;g.menu='photo';g.keys.clear();keys.clear()
  if(document.pointerLockElement)document.exitPointerLock()
  saved={hour:g.hour,rotation:camera.quaternion.clone(),fov:camera.fov}
  origin.copy(camera.position)
  camera.rotation.reorder('YXZ')
  g.photo={};leaving=false;panel.hidden=false;controls.disabled=false;progress.hidden=true
  sun.value=g.hour;change()
 }
 function close(){
  if(job){leaving=true;job.abort();return}
  g.hour=saved.hour;g.photo=null;g.menu='';keys.clear()
  camera.position.copy(origin);camera.quaternion.copy(saved.rotation);camera.fov=saved.fov
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
  still.hidden=panel.hidden=true;still.width=still.height=1
  if(fromPhone){g.panel("phone");fromPhone=false}else g.request()
 }
 function tick(dt){
  if(job)return
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const x=axis('KeyD','KeyA'),y=axis('KeyE','KeyQ'),z=axis('KeyS','KeyW')
  if(x||y||z){
   dirty()
   vec.set(x,0,z).applyQuaternion(camera.quaternion);vec.y+=y
   vec.normalize().multiplyScalar(dt*(keys.has('ShiftLeft')?18:4.2))
   camera.position.add(vec).sub(origin).clampLength(0,95).add(origin)
   camera.position.y=Math.max(.09,camera.position.y)
  }
  if(still.hidden){camera.updateMatrixWorld(true);redraw()}
 }
 function move(e){
  if(job||!(e.buttons&1)||e.target!==hud)return
  dirty();camera.rotation.y-=e.movementX*.003
  camera.rotation.x=clamp(camera.rotation.x-e.movementY*.003,-1.55,1.55)
 }
 hud.addEventListener('wheel',e=>{
  if(!g.photo||job)return
  e.preventDefault();dirty()
  camera.fov=clamp(camera.fov+e.deltaY*.034,17,91);camera.updateProjectionMatrix()
 },{passive:false})
 function key(e){
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();close();return}
  if(e.code==='KeyH'&&!e.repeat&&!job){
   g.photo.clean=!g.photo.clean;panel.hidden=g.photo.clean
   if(panel.hidden&&panel.contains(document.activeElement))document.activeElement.blur()
   e.preventDefault();return
  }
  if(e.target!==hud&&e.target.closest?.('button,select,input')&&!/^Key[WASDEQ]$/.test(e.code))return
  keys.add(e.code)
 }
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',()=>keys.clear())
 el('donePhoto').onclick=close
 trace.onclick=async()=>{
  if(job){job.abort();return}
  dirty();keys.clear();controls.disabled=true
  progress.hidden=false;progress.value=0;trace.textContent='Cancel'
  job=new AbortController()
  try{
   camera.updateMatrixWorld(true);redraw()
   const result=await renderPhoto(g,{renderer,...g.photo,seconds:7,signal:job.signal,onProgress:({phase,progress:v,samples})=>{
    progress.value=v;status.textContent=phase+' · '+Math.round(v*100)+'%'+(samples?' · '+Math.floor(samples)+' samples':'')
   }})
   still.width=result.canvas.width;still.height=result.canvas.height
   still.getContext('2d').drawImage(result.canvas,0,0)
   still.hidden=false;save.disabled=false
   status.textContent=still.width+' × '+still.height+' · '+Math.floor(result.samples)+' samples · '+result.elapsed.toFixed(1)+' s'
  }catch(e){
   status.textContent=e.name==='AbortError'?'Render cancelled.':'Could not render. '+e.message
  }finally{
   job=null;trace.textContent='Render';controls.disabled=false;progress.hidden=true
   if(leaving)close()
  }
 }
 save.onclick=()=>{
  const name='ECIV-City-'+clock(g.hour).replace(':','')+'.png'
  still.toBlob(blob=>{
   if(!blob){status.textContent='Unable to save image.';return}
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  },'image/png')
 }
 return {open,tick,move,key,close}
}
