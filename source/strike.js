import * as T from './three.module.min.js'
import {inVehicle} from './contacts.js'
import {paneFloor} from './openings.js'
import {onPier} from './wheel.js'
import {dry,dist,clamp} from './world.js'
const V=T.Vector3, {abs,min,max,sin,cos,PI,floor,hypot}=Math, mat=()=>new T.Matrix4()
const ray=new T.Ray(),local=new T.Ray(),box=new T.Box3(),tmp=new V(),other=new V()
function boxHit(o,d){
 box.min.set(o.x-o.w/2,(o.y??o.h/2)-o.h/2,o.z-o.d/2)
 box.max.set(o.x+o.w/2,(o.y??o.h/2)+o.h/2,o.z+o.d/2)
 let test=ray
 if(o.yawSin){
  const {yawSin:s,yawCos:c}=o,x=ray.origin.x-o.x,z=ray.origin.z-o.z,v=ray.direction
  local.origin.set(o.x+x*c-z*s,ray.origin.y,o.z+x*s+z*c)
  local.direction.set(v.x*c-v.z*s,v.y,v.x*s+v.z*c)
  test=local
 }
 if(!test.intersectBox(box,tmp))return Infinity
 const r=tmp.distanceTo(test.origin)
 if(r>d)return Infinity
 other.set(0,0,0)
 for(let axis of ['x','z','y'])if(abs(tmp[axis]-box.min[axis])<.00001||abs(tmp[axis]-box.max[axis])<.00001){other[axis]=-Math.sign(test.direction[axis]);break}
 if(o.yawSin){
  other.set(other.x*o.yawCos+other.z*o.yawSin,other.y,-other.x*o.yawSin+other.z*o.yawCos)
  ray.at(r,tmp)
 }
 return r
}
export function makeStrike(g){
 const fab=g.city.fabric, motion=new Set(),grid=new Map()
 const idx=(x,z)=>floor(x/24)*1000+floor(z/24)
 function register(item,kind,w,d){
  const o={item,kind,id:0}
  for(let i=floor((item.x-w/2)/24);i<=floor((item.x+w/2)/24);i++)
  for(let j=floor((item.z-d/2)/24);j<=floor((item.z+d/2)/24);j++){
   const key=i*1000+j
   if(!grid.has(key))grid.set(key,[])
   grid.get(key).push(o)
  }
 }
 // The freestanding beach lookouts have a collision footprint but no
 // streamed room. Match their glazing bands to that envelope as well.
 const detached=new Map()
 for(let a of fab.faces){
  register(a,'face',a.nx?.2:a.w,a.nx?a.w:.2)
  if(!a.block&&!a.flat){
   if(!detached.has(a.start))detached.set(a.start,[])
   detached.get(a.start).push(a)
  }
 }
 const booths=new Map()
 for(const panels of detached.values()){
  const ax=panels.find(q=>q.nx===1),az=panels.find(q=>q.nz===1)
  if(ax&&az)booths.set(ax.z*10000+az.x,panels)
 }
 for(let a of fab.surfaces){
  // Warehouse cladding also contributes a large bounds box. Its surfaces
  // are represented by the building envelope, including the door aperture.
  if(a.w>30&&a.d>15&&fab.buildings?.some(b=>b.kind==='warehouse'&&b.x===a.x&&b.z===a.z))continue
  register(a,'surface',a.w,a.d)
 }
 for(const q of g.pier?.booth||[])register(q,'surface',q.w+q.d,q.w+q.d)
 for(let a of g.city.boxes){
  if(a.footprint)continue
  const panels=!a.b&&booths.get(a.z*10000+a.x)
  if(panels&&panels[0].y<=a.h)a={...a,b:{...a,kind:'kiosk',panels}}
  register(a,'wall',a.w,a.d)
 }
 for(let row=-400;row<400;row+=100)for(let col=-400;col<=400;col+=100)for(let off of [14.5,69.34])
  fab.part('hydrant',col+9.84,row+off,.59,1.13,.54,.605)
 for(let o of fab.props){
  register(o,'prop',o.w,o.d)
  if(o.kind==='palm')register({...o.foot,w:.44,d:.44,h:o.scale*8.3,material:'wood'},'surface',.45,.45)
 }
 g.indexBoxes?.(fab.props.map(o=>o.kind==='palm'?{...o.foot,w:.43,d:.43,h:6}:o))
 function react(o,point,dir){
  if(o.kind==='hydrant'){if(!(o.until>g.t)){g.damage.spray(new V(o.x,.97,o.z));o.until=g.t+12}return}
  const palm=o.kind==='palm'
  if(o.dead&&!palm)return
  const scatter=['box','bin'].includes(o.kind)
  if(scatter)g.damage.scatter(new V(o.x,.92,o.z))
  o.dead=!palm;o.started=g.t;o.scatter=scatter
  o.axis=new V(dir.z,0,-dir.x).normalize()
  if(!o.axis.lengthSq())o.axis.set(1,0,0)
  o.vel=new V(dir.x,0,dir.z).normalize().multiplyScalar(scatter?1.76:.08)
  motion.add(o)
 }
 function update(){
  const move=mat(),base=mat(),result=mat()
  for(let o of motion){
   const age=g.t-o.started,palm=o.kind==='palm',t=clamp(age/(palm?1.13:.6)),a=palm?sin(t*18)*.086*(1-t):t*t*1.52
   const root=palm?o.foot:o
   const y=palm?0:o.scatter?sin(t*PI)*.74+t*o.w*.5:.064
   move.makeTranslation(root.x+o.vel.x*t,y,root.z+o.vel.z*t).multiply(base.makeRotationAxis(o.axis,a)).multiply(base.makeTranslation(-root.x,0,-root.z))
   for(let {matrix,slot,mesh} of o.parts){
    mesh.setMatrixAt(slot,result.multiplyMatrices(move,matrix));mesh.instanceMatrix.needsUpdate=true
   }
   if(t>=1)motion.delete(o)
  }
 }
 let batch=0
 // Faces on a streamed floor are authoritative. The texture cells on distant
 // plots have the same coordinates but do not require a room mesh or a BVH.
 const empty={}
 function trace(origin,dir,far=120,options=empty){
  ray.set(origin,dir)
  let best=far,hit=null,entry=null,entryDistance=far
  const active=g.space?.loaded||g.inside
  const {sight,ignoreGlass,seen}=options
  function submit(distance,material,point,normal,extra){
   if(distance<.015||distance>=best)return
   best=distance
   hit={point:point.clone(),normal:normal.clone(),distance,material,...extra}
  }
  function paneHit(pane,t,point,normal,ground){
   if(ignoreGlass||pane.broken||seen?.has(pane)||t<.015||t>best)return
   if(normal.dot(dir)>0)normal.negate()
   submit(t,'glass',point,normal,{pane,ground,parent:pane.parent})
  }
  function sheet(pane,ground){
   if(ignoreGlass||pane.broken||seen?.has(pane))return
   const n=pane.normal,dot=dir.dot(n)
   if(abs(dot)<.00001)return
   const t=tmp.subVectors(pane.center,origin).dot(n)/dot
   if(t<.015||t>best)return
   ray.at(t,tmp)
   const u=(tmp.x-pane.center.x)*n.z-(tmp.z-pane.center.z)*n.x
   if(abs(u)<pane.width*.5&&abs(tmp.y-pane.center.y)<pane.height*.5)
    paneHit(pane,t,tmp,other.copy(n),ground)
  }
  // Only solid parts of the facade block the view. A closed pane and a
  // broken pane both count as apertures, even on the far side of a building.
  function aperture(b,t,nx,nz){
   const dot=nx*dir.x+nz*dir.z
   const floor=active?.b===b&&!active.roof&&tmp.y>=active.a.y&&tmp.y<active.a.y+active.a.ceiling?active:null
   for(const a of b.panels){
    if(a.nx!==nx||a.nz!==nz||abs((tmp.x-a.x)*nx+(tmp.z-a.z)*nz)>.39)continue
    if(a.id===11&&a.w<4&&(b.kind==='block'||b.kind==='office'))continue
    // Use the shell plane for loaded windows so a mark stays on the glass
    // when viewed from the other side of the same wall.
    const k=floor?t-.053/dot:((a.x-origin.x)*nx+(a.z-origin.z)*nz)/dot
    const x=origin.x+dir.x*k,z=origin.z+dir.z*k,y=origin.y+dir.y*k
    const u=((x-a.x)*nz-(z-a.z)*nx+a.w*.5)/a.sx,v=(y-a.y+a.h*.5)/a.sy
    if(u<0||u>=a.n||v<0||v>=a.ny||abs(u%1-a.cx)>a.ax*.5||abs(v%1-a.cy)>a.ay*.5)continue
    const pane=fab.pane(a,Math.floor(u),Math.floor(v))
    const holes=floor?.room.windows
    if(holes){
     const hole=holes.find(w=>w.pane.id===pane.id)
     if(!hole||y-floor.a.y<hole.bottom||y-floor.a.y>hole.top)continue
     const lateral=(x-b.x)*nz-(z-b.z)*nx
     if(lateral<hole.l||lateral>hole.h)continue
    }
    if(dot<0&&!sight&&!options.focused&&!g.inside&&k<entryDistance&&paneFloor(pane)>=0){
     entryDistance=k;entry=pane
    }
    paneHit(pane,k,tmp.set(x,y,z),other.set(nx,0,nz),floor?.a.y)
    return true
   }
   return false
  }
  function envelope(o){
   const b=o.b
   function side(nx,nz,w,d,low,high){
    const dot=dir.x*nx+dir.z*nz
    if(abs(dot)<.00001)return
    const t=((b.x-origin.x)*nx+(b.z-origin.z)*nz+(nx?w:d)*.5)/dot
    if(t<-.35||t>best+.42)return
    ray.at(t,tmp)
    if(tmp.y<low||tmp.y>high||abs(nx?tmp.z-b.z:tmp.x-b.x)>(nx?d:w)*.5+.0001)return
    if(aperture(b,t,nx,nz))return
    if(t<.015)return
    other.set(nx,0,nz).multiplyScalar(dot>0?-1:1)
    submit(t,'concrete',tmp.addScaledVector(other,dot>0?.18:.012),other,{ground:dot>0?active?.a?.y:0})
   }
   function band(w,d,low,high){
    side(1,0,w,d,low,high);side(-1,0,w,d,low,high)
    side(0,1,w,d,low,high);side(0,-1,w,d,low,high)
   }
   if(b.kind==='office'&&b.td&&b.tw){
    band(o.w,o.d,0,14.67)
    band(b.td,b.tw,14.67,b.h)
   }else band(o.w,o.d,0,o.h)
   if(abs(dir.y)<.00001)return
   const t=(b.h-origin.y)/dir.y
   if(t<.015||t>=best)return
   ray.at(t,tmp)
   if(abs(tmp.x-b.x)<(b.td||o.w)*.5&&abs(tmp.z-b.z)<(b.tw||o.d)*.5)
     submit(t,'concrete',tmp,other.set(0,-Math.sign(dir.y),0),{ground:b.h})
  }
  function flatFace(a){
   if(ignoreGlass)return
   const dot=a.nx*dir.x+a.nz*dir.z
   if(abs(dot)<.00001||a.flat&&dot>0)return
   const t=((a.x-origin.x)*a.nx+(a.z-origin.z)*a.nz)/dot
   if(t<.015||t>best)return
   ray.at(t,tmp)
   const u=((tmp.x-a.x)*a.nz-(tmp.z-a.z)*a.nx+a.w*.5)/a.sx,v=(tmp.y-a.y+a.h*.5)/a.sy
   if(u<0||u>=a.n||v<0||v>=a.ny||abs(u%1-a.cx)>a.ax*.5||abs(v%1-a.cy)>a.ay*.5)return
   const pane=fab.pane(a,Math.floor(u),Math.floor(v))
   paneHit(pane,t,tmp,other.set(a.nx,0,a.nz))
  }
  function examine(cell){
   if(cell.id===batch)return
   cell.id=batch
   const o=cell.item,k=cell.kind
   if(k==='face'){
    // Balcony rails, street furniture and roof enclosures have no walls
    // directly behind them. Ground-level door inserts go through envelope.
    if(!o.block||o.y>o.block.h||o.flat&&abs((o.x-o.block.x)*o.nx+(o.z-o.block.z)*o.nz)>(o.nx?(o.block.s?o.block.d:o.block.w):(o.block.s?o.block.w:o.block.d))*.5+.39)flatFace(o)
    return
   }
   if(k==='wall'&&o.b){envelope(o);return}
   if(k==='prop'&&(o.dead||sight&&o.kind==='palm'))return
   const t=boxHit(o,best)
   if(t===Infinity)return
   const kind=o.material||(o.kind==='palm'?'leaf':k==='prop'||o.h<=3.5&&o.w===12?'metal':'concrete')
   submit(t,kind,tmp,other,k==='prop'?{prop:o}:undefined)
  }
  if(dir.y<-.00001){
   const t=-origin.y/dir.y
   if(t>.015&&t<best){
    ray.at(t,tmp)
    const x=tmp.x,z=tmp.z,pier=onPier(x,z),water=!dry(x,z)
    const m=water?'water':pier?'wood':x<-428?'sand':x<-413?'wood':'concrete'
    tmp.y=water?-.41:pier?.149:x<-428?.009:x<-413?.092:abs(x-roundRoad(x))<9||abs(z-roundRoad(z))<9?.022:.091
    submit(t,m,tmp,other.set(0,1,0),{ground:tmp.y})
   }
  }
  batch++
  let prev
  for(let t=0;t<=min(far,best+.8)+4;t+=5){
   const x=origin.x+dir.x*t,z=origin.z+dir.z*t,id=idx(x,z)
   if(id===prev)continue
   prev=id
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const cell=grid.get(id+1000*i+j)
    if(cell)for(let item of cell)examine(item)
   }
  }
  if(active){
   const {a,room}=active
   if(a&&abs(dir.y)>.00001){
    const surface=(level,material)=>{
     const t=(level-origin.y)/dir.y
     if(t<.015||t>=best)return
     ray.at(t,tmp)
     if(abs(tmp.x-a.x)<(a.s?a.d:a.w)/2&&abs(tmp.z-a.z)<(a.s?a.w:a.d)/2)
      submit(t,material,tmp,other.set(0,-Math.sign(dir.y),0),{ground:a.y,parent:room.root})
    }
    surface(a.y,active.roof||a.type==='garage'?'concrete':'wood')
    if(!active.roof)surface(a.y+a.ceiling,'concrete')
   }
   for(const v of active.colliders||[]){
    const t=boxHit(v,best)
    if(t!==Infinity)submit(t,v.material||'wood',tmp,other,{parent:room.root,ground:a.y})
   }
   for(const pane of room.panes||[])sheet(pane,a.y)
   if(!sight)for(const monitor of room.monitors||[])if(!monitor.broken){
    const t=boxHit(monitor,best)
    if(t!==Infinity)submit(t,'metal',tmp,other,{parent:room.root,monitor,ground:a.y})
   }
  }
  if(!sight){
   for(const pane of g.pier.panes)sheet(pane,.14)
   const auto=g.auto.trace(origin,dir,best,options)
   if(auto&&auto.distance<best){hit=auto;best=auto.distance}
   const gondola=g.observation.trace?.(origin,dir,best,options)
   if(gondola&&gondola.distance<best){hit=gondola;best=gondola.distance}
   if(entry&&entryDistance<=best+.005&&g.space.focus){
    const shown=g.space.focus(entry)
    if(shown&&shown!==active)return trace(origin,dir,far,{...options,focused:true})
   }
   if(hit&&!hit.apply)hit.apply=id=>{
    if(hit.prop)react(hit.prop,hit.point,dir)
    hit.monitor?.disable()
    return g.damage.hit(hit,false,id)
   }
  }
  return hit
 }
 const eye=new V(),look=new V()
 function visible(a,b){
  eye.set(a.x,(a.y||0)+(a.disable?0:a===g.player&&g.crouch?.78:1.28),a.z)
  look.set(b.x,(b.y||0)+(b===g.player&&g.crouch?.78:1.28),b.z).sub(eye)
  const d=look.length()
  if(d<.1)return true
  return !trace(eye,look.multiplyScalar(1/d),d-.04,{sight:true,ignoreGlass:true})
 }
 // Locate a nearby occluded spot the actor can actually reach without
 // stepping into the solid facade. Glass is excluded from this visibility test.
 function cover(n,target){
  const inside=n.indoorId!=null?g.space.loaded:null
  const solid=inside&&g.inside?g.space.solid:g.solid
  if(!solid)return null
  const angle=Math.atan2(n.x-target.x,n.z-target.z)
  for(const r of [1.3,2.4,3.8]){
   for(const side of [1,-1])for(const bend of [0,.63,-.63]){
    const a=angle+side*PI*.5+bend
    const x=sin(a),z=cos(a)
    const p={x:n.x+x*r,z:n.z+z*r,y:n.y||0}
    if(solid(p.x,p.z,.31,p.y+.2)||visible(p,target))continue
    let free=true
    for(let t=.22;t<r;t+=.28)if(solid(n.x+x*t,n.z+z*t,.3,p.y+.2)){free=false;break}
    if(free)return p
   }
  }
  return null
 }
 function bumper(c,x,z){
  if(abs(c.speed)<4||c.type==='boat'||g.inside)return
  const dir=new V(-sin(c.yaw),0,-cos(c.yaw)).multiplyScalar(Math.sign(c.speed))
  const q=new V(x,.98,z).addScaledVector(dir,1.71)
  const key=idx(q.x,q.z)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const cell=grid.get(key+1000*i+j)
   if(!cell)continue
   for(let e of cell){
    const a=e.item
    if(e.kind==='prop'&&!a.dead&&a.kind!=='palm'&&(dist(a,q)<1.18||inVehicle(c,a.x,a.z,.15)))react(a,q,dir)
    if(e.kind==='face'&&!a.block&&a.flat&&abs(q.x-a.x)*abs(a.nx)+abs(q.z-a.z)*abs(a.nz)<.85&&abs((q.x-a.x)*a.nz-(q.z-a.z)*a.nx)<a.w/2+.88){
     const pane=fab.pane(a,0,0)
     if(!pane.broken)g.damage.hit({point:pane.center,normal:pane.normal,material:'glass',pane},true)
    }
   }
  }
 }
 return {trace,update,bumper,react,visible,cover}
}
function roundRoad(x){return Math.round(x/100)*100}

