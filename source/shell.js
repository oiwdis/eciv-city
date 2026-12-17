import * as T from './three.module.min.js'
import {shadeDrop} from './fabric.js'
const {abs,min,max,PI}=Math
const cube=new T.BoxGeometry()
const mat=new T.MeshStandardMaterial({roughness:.61,metalness:.074})
const glaze=new T.MeshPhysicalMaterial({color:0x8bafc0,metalness:.26,roughness:.1,clearcoat:.5,transparent:true,opacity:.235,envMapIntensity:1.8,depthWrite:false})
const crystal=glaze.clone()
Object.assign(crystal,{transmission:.82,ior:1.49,thickness:.024,metalness:.025,opacity:.87,roughness:.078})
crystal.color.set(0xe0f1f3)
crystal.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  vec3 surface=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  vec2 paneXY=vec2(surface.x+surface.z,surface.y);
  vec2 finger=fract(paneXY*vec2(4.2,3.7))-.5;
  float printRing=length(finger*vec2(1.,.71));
  float printMark=(1.-smoothstep(.025,.082,printRing))*(.5+.5*sin(printRing*930.));
  roughnessFactor+=.035*sin(paneXY.x*48.+sin(22.*paneXY.y))+.16*printMark;
 `)
}
const dummy=new T.Object3D()
// The facade remains batched outside the active storey. Its actual apertures
// are reconstructed from exactly the same UV cells when the floor is loaded.
export function shell(g,b,floor,r){
 const fabric=g.city.fabric, W=b.w/2,D=b.d/2,H=b.ceiling
 const frames=[],windows=[],links=[]
 r.windows??=[]
 r.panes??=[]
 const add=(x,y,z,w,h,d,tint,pane)=>{
  if(min(w,d,h)<.001)return
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix()
  ;(pane?windows:frames).push({m:dummy.matrix.clone(),tint,pane})
 }
 const cream=0xe7ddc9,iron=0x20404a,wood=0x996043
 if(!H){
  add(0,-.13,0,b.w,.25,b.d,0xbfb6a7)
  for(let k of [-1,1]){
   add(W*k,.5,0,.24,1.12,b.d+.16,cream);add(0,.5,D*k,b.w,1.12,.24,cream)
   add(W*k,1.1,0,.3,.095,b.d+.2,iron);add(0,1.1,D*k,b.w,.095,.31,iron)
  }
  add(0,1.53,-D+2.3,5.5,3.1,4.37,cream)
  add(0,3.12,-D+2.3,5.86,.24,4.67,iron)
  for(let k of [-1,1]){
   add(k*.58,1.19,-D+4.54,1.13,2.38,.13,0x4c686e)
   add(k*.19,1.1,-D+4.64,.059,.45,.08,0xe2b377)
   for(let j=0;j<3;j++){
    const x=k*(W-2.5),z=-D+2+j*2.34
    add(x,.67,z,2.27,1.34,1.85,0x737e7e)
    r.boxes.push({x,z,w:2.27,d:1.85,h:1.34})
   }
  }
  r.boxes.push({x:0,z:-D+2.3,w:5.5,d:4.44,h:3.2})
 }else for(let [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
  const length=dx?b.d:b.w,depth=dx?W:D
  const panel=(u,y,w,h,t,c,z=0,p)=>add(dx*(depth+z)+u*dz,y,dz*(depth+z)-u*dx,dx?t:w,h,dx?w:t,c,p)
  const rows=[]
  const tx=b.c*dx+b.s*dz,tz=b.c*dz-b.s*dx
  const side=b.panels.filter(a=>a.nx===tx&&a.nz===tz&&abs((a.x-b.x)*tx+(a.z-b.z)*tz-depth)<.37&&a.h>.4&&a.y+a.h/2>b.y+.2&&a.y-a.h/2<b.y+H-.1)
  const main=side.find(a=>a.w>=length-.55)
  const holes=[]
  for(const a of main?[main]:side){
   for(let j=0;j<a.ny;j++){
    const y=a.y-a.h/2+(j+a.cy)*a.sy-b.y
    if(y<.3||y>=H)continue
    for(let i=0;i<a.n;i++){
     const pane=fabric.pane(a,i,j,false)
     const t=b.local(pane.center),u=t.x*dz-t.z*dx
     const l=max(-length/2+.12,u-pane.width/2),h=min(length/2-.12,u+pane.width/2)
     const bottom=max(y-pane.height/2,.08),top=min(H-.1,y+pane.height/2)
     if(h<=l||top<=bottom)continue
     holes.push({l,h,bottom,top,pane})
    }
   }
  }
  const entrance=!floor&&!dx&&(dz===1||b.doors.length>1)
  const street=entrance&&b.kind!=='villa'
  if(entrance){
   for(let d of b.doors.filter(d=>d.side===dz)){
    const center=b.local(d).x*dz
    const half=b.kind==='warehouse'&&center?3.58:1.24
    const hi=half>2?min(H-.1,5.61):2.79
    if(!street||!main){
     for(let i=holes.length-1;i>=0;i--)if(holes[i].h>center-half&&holes[i].l<center+half)holes.splice(i,1)
     const front=(!street||b.kind==='warehouse')&&side.find(q=>q.id===64&&abs(b.local(q).x*dz-center)<half)
     if(front){
      const a=fabric.pane(front,0,0,false)
      const bottom=a.center.y-b.y-a.height*.5,top=bottom+a.height
      holes.push({l:-a.width*.5,h:a.width*.5,bottom,top,pane:a})
      panel(center,bottom*.5,half*2,bottom,.12,wood,.02)
      panel(center,(top+hi)*.5,half*2,hi-top,.12,wood,.02)
      for(const k of [-1,1])panel(k*(half+a.width*.5)*.5,(bottom+top)*.5,half-a.width*.5,a.height,.12,wood,.02)
     }else panel(center,hi/2,half*2,hi,.12,street?0x607884:wood,.02)
    }
    for(let k of [-1,1]){
     panel(center+k*half,hi*.5,.105,hi,.188,iron,.013)
     panel(center+k*.104,1.18,.046,.64,.24,0xdea751,.114)
    }
    panel(center,hi,half*2+.12,.135,.24,iron)
    if(street&&main)panel(center,1.32,.072,2.62,.113,iron)
   }
  }
  // Sweep horizontal bands, filling only the spaces around each opening.
  const edges=[...new Set([0,H,...holes.flatMap(o=>[o.bottom,o.top])])].sort((a,b)=>a-b)
  for(let i=1;i<edges.length;i++){
   const y=(edges[i-1]+edges[i])/2,h=edges[i]-edges[i-1]
   const row=holes.filter(o=>o.bottom<y&&o.top>y).sort((a,b)=>a.l-b.l)
   let l=-length/2
   for(const a of [...row,{l:length/2,h:length/2}]){
    if(a.l>l)panel((l+a.l)/2,y,a.l-l,h,.158,cream,-.095)
    l=max(l,a.h)
   }
  }
  for(const o of holes){
   const {l,h,bottom,top,pane:p}=o
   r.windows.push(o)
   if(!p.broken)panel((l+h)/2,(bottom+top)/2,h-l,top-bottom,.024,0xeafaff,-.053,p)
   const drop=shadeDrop(b,p.face,p.i)
   if(drop&&(!entrance||l>1.27||h< -1.27)){
    // Mount the blind inside the reveal. Preserve the doorway and pane slot.
    const mid=(l+h)*.5
    panel(mid,top-drop*.5,h-l,drop,.022,b.type==='office'?0x96a6a4:0xe2d4bb,-.156)
    panel(mid,top,h-l,.084,.095,iron,-.181)
    panel(mid,top-drop,h-l,.038,.055,wood,-.164)
   }
   for(let u of [l,h])panel(u,(bottom+top)/2,.06,top-bottom,.232,iron,-.06)
   for(let v of [top,bottom])panel((l+h)/2,v,h-l,.067,.228,iron,-.078)
  }
  panel(0,.114,length,.2,.201,wood,-.13)
  panel(0,H-.11,length,.186,.24,cream,-.138)
 }
 if(H)dividers(g,b,floor,r,add)
 // A street-side preload must not launch a second render of the entire
 // city. Keep the coated pane until the player crosses the threshold.
 const glass=()=>g.grade===3&&g.inside?.room===r?crystal:glaze
 const meshes=[]
 for(let [arr,m] of [[frames,mat],[windows,glass()]]){
  if(!arr.length)continue
  const mesh=new T.InstancedMesh(cube,m,arr.length)
  arr.forEach(({m,tint,pane},i)=>{
   mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(tint))
   if(pane){
    if(!pane.interior)fabric.panes.set(pane.id,pane)
    pane.hide=()=>{mesh.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true}
    if(pane.sliding)pane.move=x=>{
     m.elements[12]=x
     mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true
    }
    links.push(pane)
   }
  })
  mesh.receiveShadow=true;mesh.computeBoundingSphere()
  if(arr===windows){
   const refresh=r.refreshLighting
   r.refreshLighting=()=>{
    refresh?.()
    mesh.material=glass()
   }
  }
  r.root.add(mesh);meshes.push(mesh)
 }
 return ()=>{
  for(let p of links){p.hide=p.move=null;if(!p.interior&&!p.broken&&!p.hits)fabric.panes.delete(p.id)}
  for(let m of meshes){r.root.remove(m);m.dispose()}
 }
}

// A sliding leaf runs on a second track just ahead of the fixed sidelights.
// Its collision, visible mesh and world-space pane all move together.
function dividers(g,b,floor,r,add){
 if(!['office','hotel','apartment'].includes(b.type)&&!(b.branch&&!floor))return
 const W=b.w*.5,D=b.d*.5,bank=b.branch&&!floor
 const options=bank?[[W-4.54,D-4.4],[-W+4.54,D-4.4],[W-5.71,D-2.75]]:
  [[0,D-4.75],[0,D-3.63],[0,D-7.6],[W-4,D-3.81],[-W+4,D-3.81]]
 const place=options.find(([x,z])=>abs(x)+2.42<W&&abs(z)<D-1.8&&
  !r.boxes.some(q=>abs(x-q.x)<2.41+q.w/2&&abs(q.z-z)<.43+q.d/2)&&
  !r.people.some(n=>abs(x-n.localX)<2.48&&abs(z-n.localZ)<.54)&&
  !r.points.some(q=>abs(x-q.x)<2.55&&abs(q.z-z)<.76))
 if(!place)return
 const [x,z]=place,h=min(2.55,b.ceiling-.24),trim=0x344956
 add(x,h+.036,z,4.39,.122,.244,trim)
 add(x,h+.128,z,4.396,.044,.25,0xd4b368)
 for(const k of [-1,1]){
  add(x+2.146*k,h*.5,z,.083,h,.138,trim)
  add(x+1.408*k,.046,z,1.39,.094,.11,trim)
  for(const y of [.11,h-.119])add(x+1.99*k,y,z,.216,.091,.13,0xc7a864)
  for(const y of [1.102,1.187])add(x+1.405*k,y,z,1.412,.023,.061,0xcbe8ee)
 }
 add(x,.021,z+.04,1.39,.036,.189,0x85999e)
 for(const k of [-1,0,1]){
  const sliding=!k,w=sliding?1.416:1.39,u=x+k*1.405,v=z+(sliding?.083:0)
  const pane={id:'room/'+b.id+'/'+floor+'/'+r.panes.length,parent:r.root,interior:true,sliding,localX:u,localZ:v,
   center:new T.Vector3(),normal:new T.Vector3(b.s,0,b.c),height:h-.063,width:w,initialX:u,broken:false,
   shatter(){this.broken=true;this.hide?.()}}
  const sync=ax=>{
   const q=b.world(ax,v)
   pane.center.set(q.x,b.y+h*.5+.018,q.z);pane.localX=ax;pane.x=q.x;pane.z=q.z
  }
  sync(u);r.panes.push(pane)
  g.damage?.restore?.(pane)
  if(pane.broken)continue
  add(u,h*.5+.018,v,w,h-.063,.027,sliding?0x82c4cf:0xb0e1ee,pane)
  if(!sliding)continue
  let open=0
  const center=pane.center.clone()
  r.slideGlass=dt=>{
   if(pane.broken)return
   const close=q=>Math.abs(q.x-center.x)<2.11&&Math.abs(q.z-center.z)<2.11&&Math.abs(q.y-center.y)<2
   const touch=close(g.player)||r.people.some(n=>n.active&&close(n))||
    g.people?.some(n=>n.active&&n.indoorId===b.id&&close(n))
   const old=open
   open=max(0,min(1,open+dt*(touch?5.1:-2.35)))
   if(old===open)return
   const ax=u+1.397*open*open*(3-2*open)
   sync(ax);pane.move?.(ax)
  }
 }
}

