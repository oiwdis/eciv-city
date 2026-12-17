import * as T from './three.module.min.js'
import {clubFor,clubFittings} from './clubrooms.js'
import {civicRoom} from './civicroom.js'
import {roomProbes,fixtures} from './bounce.js'
import {human} from './models.js'
import {roomPainter,rng} from './roomArt.js'
import {usableOpening,clearance} from './openings.js'

const {sin,cos,PI,min,max,abs,floor:trunc,hypot}=Math
const white=0xfff4dc,black=0x171c22,ink=0x142832,oak=0xc68855,walnut=0x8b5031,rail=0x989fa1,
 brass=0xe3ac62,ruby=0xcc392f,aqua=0x268779,navy=0x143f50,clay=0xc97656,ice=0xc2eeef,lemon=0xf5bc37
const drinks=[ruby,0x42787c,0xef9b30,0x912947,0x437143,0x244c76,0x5db0a6,0xf37059,0xa25432]
const shirts=[0xf4cb9c,0x75acac,0x647f7c,0x422f3d,0xd96745,0xe1d6a8]
const poses=['idle','phone','talk','stretch']
const styleOf=(b,floor)=>!floor&&b.branch?'bank':b.hero||((b.type==='shop'&&floor>0)?'apartment':b.type)
const simple=(x,z)=>({x,z})

// Actors are borrowed on demand. The pool is bounded by a single floor's capacity.
// An inexpensive flood from the door lets frightened guests use aisles and gates.
const reserves=[]
function residents(g,root,markers,boxes,w,d,exit,people,b,floor,panes,windows){
 let grid=null,revision=-1
 function escapeIntoStreet(n,flight){
  // Exchange the room actor for an offscreen civilian slot. This keeps
  // the shared crowd bounded and lets the evacuee continue down the street.
  const slot=g.people?.find(q=>q.pool&&!q.driver&&q.hp>0&&!q.model.visible&&
    !q.indoorId&&!g.ragdolls?.has(q)&&q!==g.reporting?.actor)
  if(slot){
   const yaw=flight.yaw+b.yaw
   Object.assign(slot,{x:n.x,y:0,z:n.z,yaw,course:yaw,active:true,hp:n.hp,dead:0,
    down:0,hit:0,speed:3.61,panic:9,behavior:'walk',anim:'run',fight:false,coolPortal:g.t+2,
    angryUntil:0,scaredUntil:g.t+9,greetedUntil:0,robbed:!!n.robbed,looted:false,
    threat:{x:flight.pane.center.x,z:flight.pane.center.z,time:g.t},lastImpact:null})
   const avatar=n.model.userData.avatar
   if(avatar!=null)slot.model.userData.changeSkin?.(avatar)
   slot.model.visible=true;slot.model.position.set(n.x,0,n.z);slot.model.rotation.y=yaw
  }
  n.active=n.model.visible=false;n.flight=null
 }
 function route(){
  const step=.45,n=trunc(w/step),m=trunc(d/step),a=new Int32Array(n*m),queue=[]
  const point=i=>({x:(i%n-(n-1)*.5)*step,z:(trunc(i/n)-(m-1)*.5)*step})
  const cell=(x,z)=>max(0,min(n-1,Math.round(x/step+(n-1)*.5)))+n*max(0,min(m-1,Math.round(z/step+(m-1)*.5)))
  for(let i=0;i<n*m;i++){
   const {x,z}=point(i)
   if(abs(x)>w/2-.25||abs(z)>d/2-.25||boxes.some(b=>abs(x-b.x)<b.w*.5+.21&&abs(z-b.z)<b.d*.5+.21)||
     panes.some(v=>!v.sliding&&!v.broken&&abs(x-v.localX)<v.width*.5+.22&&abs(z-v.localZ)<.24))a[i]=-1
  }
  const target=cell(exit.x,exit.z-.25);a[target]=target+1;queue.push(target)
  const portals=new Map()
  if(floor===0)for(const window of windows){
   const {pane}=window
   if(!pane.broken||!usableOpening(window))continue
   const c=pane.center,o=pane.normal
   const x=c.x+o.x*1.6,z=c.z+o.z*1.6
   if(g.solid?.(x,z,.3))continue
   const start=b.local({x:c.x-o.x*.91,z:c.z-o.z*.91}),end=b.local({x,z})
   const at=cell(start.x,start.z)
   if(a[at]!==0)continue
   a[at]=at+1;queue.push(at)
   portals.set(at,{...point(at),to:end,pane,...clearance(window)})
  }
  for(let j=0;j<queue.length;j++){
   const p=queue[j]
   for(const q of [p-n,p+n,p-1,p+1]){
    if(!a[q]&&q>=0&&q<a.length&&abs((q%n)-(p%n))<=1){a[q]=p+1;queue.push(q)}
   }
  }
  return {next(x,z){
   const i=cell(x,z)
   if(a[i]>0)return portals.get(i)||point(a[i]-1)
   for(const q of [i+1,i-1,i+n,i-n,i+n+1,i-n-1,i-n+1,i+n-1])if(a[q]>0)return point(q)
   return null
  }}
 }
 for(const mark of markers){
  const id=mark.job==='guard'||mark.job==='officer'?10:mark.look%10
  let model=reserves[id]
  if(!model||model.parent){
   model=human(11+id*7,id%6,id===10?'cop':'civilian')
   if(!reserves[id])reserves[id]=model
  }
  root.add(model);model.visible=true;model.rotation.set(0,0,0);model.userData.floorBound=true
  people.push({x:0,z:0,y:0,role:'civilian',active:true,hp:84,hit:0,panic:0,model,
   job:mark.job,localX:mark.x,localZ:mark.z,yaw:mark.yaw,anim:mark.anim,time:mark.look*.117,speed:0,fall:0})
 }
 const p=new T.Vector3(),viewer=new T.Vector3()
 function update(dt){
  if(!people.length)return
  root.updateWorldMatrix(true,false)
  viewer.set(g.player.x,g.player.y,g.player.z);root.worldToLocal(viewer)
  const visible=hypot(viewer.x,viewer.z)<hypot(w*.5,d*.5)+12&&abs(viewer.y)<4
  for(const n of people){
   if(!n.active)continue
   if(n.hp<=0&&g.checkDeath?.(n,dt))continue
   if(g.ragdolls?.has(n))continue
   if(n.hp<=0&&g.ragdolls?.start(n,{dead:true,floor:n.y,...n.lastImpact}))continue
   const staff=g.banks&&(n.job==='teller'||n.job==='guard')
   if(staff&&n.localYaw!=null)n.yaw=n.localYaw
   let anim=n.anim
   const dx=viewer.x-n.localX,dz=viewer.z-n.localZ,dist=hypot(dx,dz)
   if(n.flight&&n.hp>0){
    const t=n.flight
    t.age=min(1,t.age+dt/.62)
    const arc=sin(t.age*PI)
    n.localX=t.from.x+(t.to.x-t.from.x)*t.age;n.localZ=t.from.z+(t.to.z-t.from.z)*t.age
    n.yaw=t.yaw;n.speed=0
    const angle=-t.angle*arc,shift=-sin(angle)*.83
    p.set(n.localX,t.peak*arc,n.localZ).applyMatrix4(root.matrixWorld)
    n.model.position.set(n.localX+sin(n.yaw)*shift,t.peak*arc+(1-cos(angle))*.83,n.localZ+cos(n.yaw)*shift)
    n.model.rotation.set(angle,n.yaw,0,'YXZ')
    n.model.userData.pose('jump',t.age*.62,0,0,dt,0)
    n.x=p.x;n.z=p.z;n.y=p.y
    if(t.age===1)escapeIntoStreet(n,t)
    continue
   }
   if(n.hp<=0){anim='fall';n.fall=min(1,n.fall+dt*1.8)}
   else{
    if(visible&&((g.weapon>=2&&!g.car&&dist<10)||(g.weapon>=2&&g.aim)||g.t-g.lastShot<1.7))n.panic=10
    if(n.scaredUntil>g.t||n.angryUntil>g.t)n.panic=10
    if(g.reporting?.actor===n){
     anim='phone';n.speed=0
    }else if(staff){
     n.panic=0;n.speed=0
     const branch=g.inside?.room.root===root&&g.inside.b.branch
     const raid=branch&&g.banks.active?.branch===branch&&g.banks.active
     if(visible&&dist>0&&(dist<5||raid)){
      const a=Math.atan2(-dx,-dz)-n.yaw
      n.yaw+=Math.atan2(sin(a),cos(a))*min(1,dt*9)
     }
     if(n.job==='guard'&&raid&&raid.fill>=4&&!g.death&&!n.hit){
      // Approach through the unobstructed lobby. Never slide through the desks.
      if(dist>1.45){
       const step=min(dt*2.54,dist-1.33)/dist
       const tx=n.localX+dx*step,tz=n.localZ+dz*step
       if(abs(tx)<w*.5-.4&&abs(tz)<d*.5-.4&&
          !boxes.some(b=>abs(tx-b.x)<b.w*.5+.28&&abs(tz-b.z)<b.d*.5+.28)&&
          !people.some(o=>o!==n&&o.active&&o.hp>0&&hypot(o.localX-tx,o.localZ-tz)<.6)){
        n.localX=tx;n.localZ=tz;n.speed=dt?dist*step/dt:0;anim='run'
       }
      }else if(!(n.nextHit>g.t)){
       n.nextHit=g.t+1.86;n.swing=g.t;g.combat?.melee(n,5)
      }
      if(g.t-n.swing<.42)anim='punch'
     }else if(n.job==='teller')anim=raid?'talk':n.anim
    }else if(n.panic>0){
     let changes=0
     for(const w of windows)if(w.pane.broken)changes++
     for(const v of panes)if(v.broken)changes++
     if(!grid||revision!==changes){grid=route();revision=changes}
     const q=grid.next(n.localX,n.localZ)
     if(q){
      const vx=q.x-n.localX,vz=q.z-n.localZ,len=hypot(vx,vz)
      const step=min(len,dt*3.61)/max(.001,len)
      const tx=n.localX+vx*step,tz=n.localZ+vz*step
      // Reserve the junction before entering. Two evacuees arriving from opposite
      // directions would otherwise both stop half a cell short and wait forever.
      const blocked=people.some(o=>o!==n&&o.active&&o.hp>0&&(
       o.target?.x===q.x&&o.target.z===q.z||
       hypot(o.localX-q.x,o.localZ-q.z)<.419&&hypot(o.localX-tx,o.localZ-tz)<hypot(o.localX-n.localX,o.localZ-n.localZ)))
      if(!blocked)n.target=q
      const a=Math.atan2(-vx,-vz)-n.yaw
      n.yaw+=Math.atan2(sin(a),cos(a))*min(1,dt*13)
      if(blocked){n.speed=0;anim='idle'}
      else{n.localX=tx;n.localZ=tz;n.speed=dt?len*step/dt:0;anim='run'}
      if(q.pane&&len<.46){
       n.flight={age:0,from:{x:n.localX,z:n.localZ},yaw:Math.atan2(n.localX-q.to.x,n.localZ-q.to.z),...q}
      }else if(hypot(n.localX-exit.x,n.localZ-exit.z)<1.02){n.active=n.model.visible=false;continue}
     }else{n.speed=0;anim='crouch'}
    }else if(dist<3.4&&anim!=='sit'&&visible){
     const a=Math.atan2(-dx,-dz)-n.yaw
     n.yaw+=Math.atan2(sin(a),cos(a))*min(1,dt*5)
     anim=dist<2.3?'talk':'idle'
    }
    if(n.hit>0){n.hit=max(0,n.hit-dt);anim='hit'}
   }
   p.set(n.localX,0,n.localZ).applyMatrix4(root.matrixWorld)
   n.x=p.x;n.z=p.z;n.y=p.y
   n.time+=dt
   n.model.position.set(n.localX,0,n.localZ);n.model.rotation.y=n.yaw
   if(staff){n.localYaw=n.yaw;n.yaw+=root.rotation.y}
   n.model.userData.pose(anim,anim==='punch'?g.t-n.swing:n.time,0,n.fall,dt,n.speed)
  }
 }
 function dispose(){for(const n of people){g.ragdolls?.clear(n);root.remove(n.model)};grid=null}
 return {update,dispose}
}

export function buildRoom(g,b,floor=0){
 const root=new T.Group(),boxes=[],points=[],people=[],markers=[]
 const kind=styleOf(b,floor)
 root.name='Interior · '+b.id+' · '+kind+' · '+floor
 const rand=rng((b.id+1)*2340267+567*floor),pick=a=>a[trunc(rand()*a.length)]
 const H=b.ceiling||3.05,W=b.w*.5,D=b.d*.5,A=PI*.5
 const club=clubFor(b,floor),wallColor=pick([0x327467,0x28576d,0x904b43,0x9b6a40,0x326b87,0x795c75])
 const C=club?.crew.paint||wallColor
 const isBar=kind==='bar',isEat=['restaurant','diner'].includes(kind),industrial=['garage','warehouse'].includes(kind)
 const cozy=['apartment','home','hotel','villa'].includes(kind)
 const step=industrial?6:4
 const cfg={atlas:g.assets,lights:[],room:b,boxes,kind,wall:C,w:b.w,d:b.d,h:H,spacing:step,
  tint:isBar?0xef6746:cozy||isEat?0xffd1a0:pick([0xffedd3,0xeeeeff,0xffefd7]),
  hues:isBar?[0xee1567,0x297bff]:isEat?[0xff8827,0xff6838]:kind==='beach'?[0x64e4df,0xfac057]:[0xffb970,0xffcc8a]}
 if(club){
  cfg.hues[0]=club.crew.paint
  cfg.tint=new T.Color(cfg.tint).lerp(new T.Color(club.crew.paint),.24).getHex()
 }
 const p=roomPainter(root,cfg)
 if(club)clubFittings(club,p,cfg,root)
 const {box,cyl,egg,cone,here,at,sql,sign,spot,shadow}=p
 const parts=g.library?.room(root,p),fit=parts?.place
 function solid(x,z,w,d,h,material='wood'){
  const v={...sql(x,z,w,d),h,material};boxes.push(v)
  return v
 }
 function point(kind,x,z,yaw=0,extra={}){
  const v={kind,...here(x,z),yaw:p.angle()+yaw,...extra}
  points.push(v);return v
 }
 function actor(job,x,z,yaw=PI,anim=pick(poses)){
  if(markers.length>=6)return
  let look=trunc(rand()*10)
  while(markers.some(m=>m.look===look))look=(look+1)%10
  markers.push({job,...here(x,z),yaw:p.angle()+yaw,anim,look})
 }
 function block(x,z,w,d,h,col,tex=0,material='wood'){
  solid(x,z,w,d,h,material);box(x,h*.5,z,w,h,d,col,tex)
  shadow(x,z,w*1.31+.47,d*1.31+.47)
 }
 function tableLight(x,z,y=.72){
  cyl(x,y+.023,z,.218,.046,.218,rail,31)
  fit?.('worklamp',x,y+.041,z,.184,.633,.438)
  cfg.lights.push({...here(x,z),y:y+.39,local:true,power:.84})
 }
 function neon(x,y,z,w,h,d,col,power=3){
  box(x,y,z,w,h,d,col,0,0,0,0,power)
 }
 function pendant(x,z,y,c){
  fit?.('pendant',x,y,z,.561,max(.55,H-y),.561,0,c)
  cfg.lights.push({...here(x,z),y:y-.04,local:true,power:.97})
  cyl(x,y-.005,z,.387,.023,.387,0xffdd99,0,0,0,0,3.9)
 }
 function planted(x,z,size=1){
  const s=size
  solid(x,z,.5*s,.5*s,.75*s)
  shadow(x,z,1.07*s,1.07*s)
  // Keep the layout seed independent of changes to the visible plant model.
  const angle=rand()*2*PI
  for(let i=0;i<48;i++)rand()
  fit?.('pot',x,.006,z,.719*s,1.42*s,.712*s,angle)
 }
 function poster(x,y,z,w,h,t=12,col=walnut){
  box(x,y,z,w+.12,h+.12,.095,col,1)
  box(x,y,z+.056,w+.037,h+.037,.04,white)
  box(x,y,z+.083,w,h,.033,0xffffff,t)
 }
 function plankWall(x,z,w,h=H,c=oak,tile=1){
  solid(x,z,w,.22,h)
  box(x,h*.5,z,w,h,.22,c,tile,0,0,0,0,max(1,w/2),max(1,h/2))
  box(x,.085,z,w,.17,.26,walnut)
  box(x,h-.093,z,w,.186,.268,c,1)
  shadow(x,z,w*1.3,.83)
 }
 function rug(x,z,w,d){
  box(x,.013,z,w,.014,d,white,7)
  for(const k of [-1,1])for(let i=0;i<28;i++)box(x+((i+.5)/28-.5)*w,.009,z+d*k*.5,.04,.013,.125,white,2)
 }
 function drink(x,y,z,c,scale=1,glass=false){
  const s=scale
  if(glass){
   cyl(x,y+.073*s,z,.094*s,.146*s,.094*s,c)
   cyl(x,y+.14*s,z,.102*s,.013*s,.102*s,white)
   cyl(x+.02*s,y+.183*s,z,.009*s,.118*s,.009*s,ruby,0,0,0,-.39)
  }else{
   cyl(x,y+.116*s,z,.093*s,.226*s,.093*s,c)
   cone(x,y+.25*s,z,.092*s,.069*s,.092*s,c)
   cyl(x,y+.304*s,z,.043*s,.081*s,.043*s,c)
   cyl(x,y+.337*s,z,.051*s,.027*s,.051*s,brass,31)
   cyl(x,y+.14*s,z,.096*s,.091*s,.096*s,0xf4dcbb,2)
   cyl(x,y+.146*s,z,.098*s,.021*s,.098*s,c)
  }
 }
 function plates(x,y,z,s=1){
  for(let j=0;j<2;j++)cyl(x,y+.013+j*.016,z,(.318+j*.03)*s,.018,(.318+j*.03)*s,white,3)
  for(let k of [-1,1])box(x+k*.235*s,y+.013,z,.026,.016,.19,rail,31)
 }
 function register(x,y,z){
  box(x,y+.068,z,.638,.132,.437,ink)
  box(x,y+.2,z,.097,.215,.093,rail,31)
  box(x,y+.345,z,.61,.319,.048,black)
  box(x,y+.345,z+.03,.54,.26,.014,white,24,0,0,0,.42)
  box(x-.218,y+.164,z+.13,.131,.066,.128,black)
  box(x-.218,y+.195,z+.161,.086,.006,.106,white,0,0,-.14)
  for(let k=0;k<4;k++)box(x-.218,y+.204,z+.169+.011*k,.061,.002,.003,ink)
  box(x+.41,y+.035,z+.108,.127,.07,.177,ink)
  neon(x+.41,y+.073,z+.108,.106,.009,.081,ice,.91)
 }
 // All vertical circulation uses the same clearance and landing dimensions.
 const spawn=simple(0,D-2.21),exit=simple(0,D-.35)
 const size=min(4.91,W-1.96),coreX=W-size-.21,coreZ=-D+4.8
 const stairs=simple(coreX+size*.156,coreZ+.68)
 const down=simple(coreX+size*.451,coreZ+.68)
 const lift=simple(coreX+size*.81,coreZ+.68)
 function core(){
  const w=size,h=min(H-.11,3.14),a=w*.301,c=w*.81
  at(coreX,coreZ,0,()=>{
   solid(w*.5,-2.15,w,4.29,h,'concrete')
   box(w*.5,.065,-2.15,w,.13,4.29,0x998c82)
   shadow(w*.5,-2.15,w*1.23,5.76)
   box(.037,h*.5,-2.04,.076,h,4.09,0xd6c3af,5)
   box(1.99*a,h*.5,-1.88,.12,h,4.14,0xd6c3af)
   box(a,h*.5,-4.04,a*2,h,.096,0x928474,10)
   for(let i=0;i<11;i++){
    const y=.115+i*.143
    box(a*.5,y,-.15-i*.273,a-.08,.142,.292,0x84746b,3)
    box(a*.5,y+.07,-.04-i*.273,a-.08,.024,.049,0xedc787)
    box(a*1.5,min(h-.31,1.64+i*.143),-2.91+i*.273,a-.08,.135,.307,0x524b49,3)
   }
   box(a,1.51,-3.56,a*1.9,.15,.98,0x65554d,3)
   for(let i=0;i<6;i++)cyl(a,.51+i*.284,-.15-i*.55,.04,.89,.04,rail,31)
   box(a,1.675,-1.55,.068,.067,3.22,rail,31,0,.48)
   // Service raceway and a tenant bulletin board beside each landing.
   box(.069,1.22,-1.22,.045,2.44,.039,rail,31)
   box(.092,1.25,-1.22,.08,.133,.127,ink)
   for(let i=0;i<3;i++)box(.083,.42+i*.881,-1.22,.04,.027,.089,brass,31)
   const ew=w*.38
   box(c,h*.5,-1.29,ew,h,2.61,0x3c464b,31)
   for(const k of [-1,1]){
    box(c+k*ew*.211,1.146,.039,ew*.413,2.289,.067,0xc8c7c5,31)
    box(c+k*ew*.433,1.196,.08,ew*.041,2.42,.115,rail,31)
   }
   box(c-ew*.43,1.115,.149,.086,.453,.09,black)
   neon(c-ew*.43,1.137,.204,.058,.077,.019,lemon,2)
   sign('LIFT   /   '+String(floor+1).padStart(2,'0'),c,2.56,.112,ew*.88,.316,ink,ice)
   for(let k of [0,1])sign(k?'↓ DOWN':'↑ UP',a*(.5+k),2.56,.081,a-.048,.31,navy,white)
   neon(a,2.776,.11,2*a,.037,.042,white)
   neon(c,2.776,.11,ew,.037,.042,white)
   box(2*a+.034,1.75,.189,.235,.409,.039,walnut,1)
   for(let j=0;j<3;j++)box(2*a+.039+j*.018,1.636+j*.073,.217+j*.002,.153,.128,.007,[white,lemon,ruby][j],0,0,0,j*.14)
   for(let j=0;j<5;j++)box(c,.035,.105+j*.021,ew*.929,.022,.015,rail,31)
   for(let j=0;j<3;j++)box(.262+j*.117,.018,.049+.188*j,.16,.004,.24,[white,0xd4cab0,0xd1e1cd][j],0,.62*j)
  })
 }
 function envelope(){
  const ft=isEat?4:isBar||kind==='beach'||cozy?6:industrial?10:5
  const fc=ft===4?0xf6e9d7:ft===6?isBar?0x855c48:0xdeb988:industrial?0xa9a597:0xedeae3
  const cell=ft===4?2:ft===6?2.75:industrial?4:2.32
  box(0,-.062,0,b.w-.022,.128,b.d-.022,fc,ft,0,0,0,0,b.w/cell,b.d/cell)
  box(0,H+.061,0,b.w,.12,b.d,isBar?0x352426:industrial?0x847d72:0xe5e0d5,industrial?10:cozy?3:5,0,0,0,0,b.w/3,b.d/3)
  for(const k of [-1,1]){
   box(k*(W-.162),H-.126,0,.24,.25,b.d-.19,isBar?walnut:white,1)
   box(0,H-.126,k*(D-.162),b.w-.16,.25,.24,isBar?walnut:white,1)
   if(isBar){
    neon(k*(W-.28),H-.25,0,.128,.047,b.d-.32,0xff2c64,2.4)
    neon(0,H-.25,k*(D-.28),b.w-.32,.047,.126,0x7141ff,2.4)
   }
  }
  for(let i=-trunc((D-.83)/step);i<=trunc((D-.83)/step);i++){
   const z=i*step
   if(isBar||industrial||kind==='beach'){
    box(0,H-.17,z,b.w-.11,.35,.186,industrial?rail:walnut,industrial?31:1)
    if(industrial)box(0,H-.36,z,b.w-.11,.069,.39,ruby,31)
   }
   for(let j=-trunc((W-1.1)/step);j<=trunc((W-1.1)/step);j++){
    const x=j*step
    if(x>coreX-1&&z<coreZ+.5)continue
    const y=H-(industrial||kind==='beach'||isBar?.422:.075)
    const width=cozy||isBar?.24:1.49
    const power=(isBar?.4:cozy?.61:industrial?.78:.93)*(.89+.11*cos(2*i+7*j+b.id))
    cfg.lights.push({x,z,y:y-.086,local:false,power})
    box(x,y,z,width+.07,.12,.414,industrial?ink:rail,31)
    neon(x,y-.071,z,width,.041,.301,isBar?0xf69449:cozy||isEat?0xffde9d:ice,1.27+1.66*power)
    if(!cozy&&!isBar&&j%2===0&&i%2===0){
      const vent=z+step*.325
      box(x,H-.024,vent,1.287,.048,.553,rail,31)
      for(let l=-3;l<4;l++)box(x,H-.055,vent+l*.063,1.19,.017,.027,ink)
    }
   }
  }
  core()
 }


 function couch(x,z,w,col,yaw=0){
  at(x,z,yaw,()=>{
   solid(0,0,w,.93,.97);shadow(0,0,w*1.6,1.8)
   if(w<2.12)fit?.('armchair',0,.025,0,min(w,1.33),1.041,.915)
   else fit?.('couch',0,.025,0,w,1.041,.947)
   point('sit',0,.166,PI)
  })
 }
 function lowtable(x,z,w){
  solid(x,z,w,.86,.599);shadow(x,z,w*1.7,1.5)
  fit?.('table',x,.023,z,.847,.489,w,PI*.5)
  fit?.('aloe',x-w*.279,.514,z-.066,.235,.358,.251,.21)
  drink(x+.31,.514,z+.137,0x874331,1,true)
 }
 function shelf(x,z,w,h,t=27){
  solid(x,z,w,.48,h);shadow(x,z,w*1.31+.47,1.1)
  const count=max(1,Math.round(w/1.52)),part=w/count
  for(let i=0;i<count;i++){
   const cx=x+(i+.5)*part-w*.5
   fit?.('shelf',cx,0,z,part-.014,h,.53)
   for(let j=0;j<6;j++){
    const bottom=h*[.046,.191,.327,.462,.612,.804][j]
    const set=(i+j+b.id)%4
    const tint=[0xc99786,0xaecccb,0xf5e8dd,0xe1ae74][set]
    fit?.('volumes',cx+part*(set%2?.194:-.179),bottom,z+.06,part*.39,h*(j>3?.148:.114),.266,0,tint)
    if(set===2)fit?.('aloe',cx+part*.226,bottom,z+.04,.21,h*(j>3?.148:.113),.203)
   }
  }
 }
 function barstool(x,z,col,yaw=0){
  fit?.('stool',x,.008,z,.489,.891,.493,yaw+PI)
  shadow(x,z,.984,.984)
  point('sit',x,z,yaw,{y:.298})
 }
 function booths(x,z,col,table=white){
  at(x,z,0,()=>{
   solid(0,0,1.28,.76,.812);shadow(0,0,1.82,1.22)
   cyl(0,.366,0,.133,.732,.133,rail,31)
   cyl(0,.051,0,.426,.101,.426,ink)
   box(0,.745,0,1.29,.107,.81,rail,31)
   box(0,.8,0,1.26,.031,.787,table,3)
   for(const s of [-1,1]){
    solid(0,s*.988,1.52,.643,1.198)
    shadow(0,s*.988,1.921,1.282)
    box(0,.228,s*1.019,1.491,.458,.604,ink)
    box(0,.479,s*.983,1.52,.132,.638,col,2)
    box(0,.827,s*1.284,1.517,.741,.177,col,2)
    for(let j=-4;j<=4;j++)box(j*.164,.847,s*1.18,.15,.642,.076,col,2)
    box(0,1.185,s*1.246,1.51,.028,.198,white)
    point('sit',0,s*.912,s===1?0:PI)
    plates(-.067,.82,s*.184,.761)
    drink(.291,.82,s*.177,pick(drinks),1,true)
    drink(.548,.82,s*.08,s===1?ruby:lemon,.746)
   }
   if(H>3.3)pendant(0,0,2.28,col)
  })
 }
 function counter(x,z,w,col,cap=white,t=1){
  solid(x,z,w,.914,1.11)
  shadow(x,z,w*1.36,1.527)
  box(x,.507,z,w,.985,.811,col,t,0,0,0,0,w/1.7,1)
  box(x,.113,z,w,.144,.848,ink)
  box(x,.961,z,w,.058,.833,brass,31)
  box(x,1.035,z,w+.139,.134,.912,cap,3)
  for(let i=0,n=Math.round(w/.53);i<n;i++)box(x+w*((i+.5)/n-.5),.526,z+.409,.033,.748,.04,col,1)
 }
 function chalkFood(x,z,y=2.11){
  poster(x,y,z,1.35,1.393,18,ink)
  neon(x,y+.767,z+.103,1.491,.062,.035,white,1.8)
 }
 function stockTable(x,z,w,food=false){
  at(x,z,0,()=>{
   counter(0,0,w,walnut,oak)
   for(const s of [-1,1]){
    box(s*(w/2-.04),1.193,0,.08,.173,.863,oak,1)
    box(0,1.193,s*.416,w,.177,.057,oak,1)
   }
   if(food){
    for(let j=0;j<4;j++)for(let i=0;i<trunc(w/.15)-1;i++){
     const x=(.5+i)*.15-w/2+.072
     egg(x,1.237+rand()*.104,j*.164-.25,.141,.166,.152,x<-w*.156?0xde482d:x>w*.173?0x6e9738:0xefa437)
    }
    sign('FRESH   •   LOCAL',0,1.18,.461,1.543,.219,aqua,white,.22)
    for(let i=0;i<3;i++){
     const x=(i-1)*w*.326
     box(x,1.456,-.204,.031,.377,.036,walnut)
     box(x,1.617,-.204,.59,.297,.052,ink)
     sign(['CITRUS   2.50','TANGELOS   3.10','LIMES   1.00'][i],x,1.623,-.176,.55,.168,ink,white,.014)
    }
   }else{
    for(let j=0;j<3;j++)for(let i=0;i<6;i++)
     box((j-1)*(w-.4)/3,1.168+i*.128,0,(w-.462)/3,.115,.621,pick(shirts),2,(rand()-.5)*.075)
   }
  })
 }
 function vending(x,z,w,name='C O L D    D R I N K S'){
  block(x,z,w,.88,2.493,0x15242c,31,'metal')
  const n=max(1,Math.round(w/1.189))
  for(let i=0;i<n;i++){
   const rw=w/n,t=x+(i-(n-1)*.5)*rw
   box(t,1.161,z+.449,rw-.067,1.917,.038,white,16,0,0,0,.45)
   for(let j=0;j<5;j++)box(t,.216+j*.471,z+.478,rw-.055,.039,.081,rail,31)
   box(t-rw*.413,1.123,z+.538,.049,.665,.051,rail,31)
   neon(t+rw*.438,1.174,z+.483,.032,1.924,.029,ice,2)
   point('drink',t,z+.821)
  }
  sign(name,x,2.305,z+.45,w-.036,.327,aqua,white,1.51)
 }
 function retailRack(x,z,w,category,c){
  solid(x,z,w,.872,1.764,'metal');shadow(x,z,w*1.51,1.562)
  box(x,.873,z,w,1.688,.256,0x434343,31)
  const count=trunc(w/.211)
  for(let j=0;j<5;j++)box(x,.159+j*.35,z,w+.05,.054,.823,white,31)
  for(let s of [-1,1]){
   for(let j=0;j<4;j++){
    for(let i=0;i<count;i++){
     const p=x-w*.5+(i+.5)*w/count,bh=.223+.092*rand(),color=drinks[(trunc(i/3)+j*2)%drinks.length]
     box(p,.189+j*.35+bh*.5,z+.254*s,w/count-.019,bh,.227,color,0)
     box(p,.189+j*.35+bh*.57,z+.371*s,w/count-.048,bh*.33,.012,white)
     if(i%3===0)box(p,.16+j*.35,z+.421*s,.133,.057,.005,lemon)
    }
   }
   box(x,1.66,z+.144*s,w,.187,.028,c)
  }
  sign(category,x,1.669,z+.175,w*.879,.181,c,white,.18)
  for(let s of [-1,1])box(x+s*w*.5,.923,z,.054,1.673,.766,rail,31)
 }
 function pod(x,z,w,title,c){
  at(x,z,0,()=>{
   counter(0,0,w,c)
   register(-.517,1.115,0)
   for(let i=0;i<5;i++)drink(.271+i*.158,1.108,-.04,pick(drinks),.994,true)
   sign('PAY    HERE',0,.624,.465,w*.727,.279,c,white)
   actor('cashier',.06,-1.078,PI,'talk')
   point('drink',-.17,.887)
   const h=min(2.935,H-.536)
   for(let s of [-1,1])cyl(s*w*.341,(H+h)*.5,0,.023,H-h,.023,ink)
   box(0,h,0,w+.287,.668,.125,c)
   sign(title,0,h,.077,w+.23,.596,c,white,1.368)
   neon(0,h-.327,.05,w+.28,.047,.138,lemon)
   spot(0,0,.6)
  })
 }
 function market(hero){
  const l=hero?1:rand()>.5?-1:1,d=hero?2.79:D*.14
  const color=hero?0xc94127:C,x=-(1.54+(W-2.42)*.46)*l
  const w=min(5.98,W-2.54)
  pod(x,d,w,hero?'P I C O N A     M A R K E T':'C H E C K O U T',color)
  at(x,d-2.46,0,()=>{
   shelf(0,0,w,2.341,26)
   sign('PANTRY   /   BAKERY',0,2.566,.1,w,.329,navy,white,.49)
   for(let s of [-1,1])cyl(s*w*.47,2.382,0,.055,.675,.055,ink)
  })
  const right=l*min(W-1.98,4.996)
  at(right,-.61,0,()=>{
   vending(0,0,min(5.7,W-2.74))
   spot(1,0,.89)
  })
  if(W>7.41){
   at(l*(W-.798),D*.351,-A*l,()=>vending(0,0,min(8.72,D*.58),'S P A R K L I N G   •   I C E D'))
   stockTable(-l*min(5.193,W*.498),D*.62,min(4.28,W-4.41),true)
  }else stockTable(-l*W*.58,D*.576,W-3.65,true)
  const n=max(1,trunc((W-3)/3.04))
  for(let k=0;k<n;k++){
   const px=l*(2.667+k*3.04)
   at(px,D*.396,k%2?A:-A,()=>retailRack(0,0,min(D*.52,6.25),['GROCERIES','BAKED   /   HANDMADE','SUNWASH'][k%3],k===0?color:C))
   const v=D*.396+.5*min(D*.52,6.25)
   sign('0'+(k+1)+'   /   '+['SNACKS','BAKERY','HOME'][k%3],px,1.274,v+.047,.742,.344,navy,white,.4)
  }
  for(let k of [-1,1])at(k*W*.533,-D*.31,0,()=>retailRack(0,0,min(W-3.22,6.87),k<0?'PRODUCE':'STAPLES',color))
  actor('shopper',-l*2.32,D*.343,0,'phone')
  actor('shopper',l*(W-1.4),-D*.215,A*l,'idle')
  planted(-l*(W-.71),D-.87,.96)
  const y=H*.802
  for(let s of [-1,1]){
   box(s*(W-.363),y,0,.34,.75,b.d-.54,color)
   neon(s*(W-.477),y-.387,0,.121,.082,b.d-.54,white)
  }
 }


 function arcade(x,z,col){
  solid(x,z,1.139,1.058,2.22)
  shadow(x,z,1.73,1.78)
  box(x,.537,z,1.075,1.074,.901,black)
  box(x,1.546,z-.291,1.075,1.065,.323,black)
  for(let k of [-1,1]){
   box(x+k*.564,1.112,z,.081,2.217,.958,col)
   neon(x+k*.564,1.116,z+.479,.036,2.21,.014,col,3)
   box(x+k*.611,.872,z,.031,1.52,.749,0xffffff,15,A)
  }
  box(x,1.507,z+.035,1.03,.883,.27,ink,0,0,-.133)
  box(x,1.499,z+.176,.958,.791,.023,white,15,0,-.133,0,1.47)
  box(x,2.057,z,1.135,.303,.93,black)
  sign('R I F T   /   T A X I',x,2.057,z+.477,1.061,.227,0x160c2b,0x66f4ef,2.03,'italic 900')
  box(x,.998,z+.148,1.129,.148,1.051,ink,31)
  neon(x,.989,z+.685,1.117,.029,.021,col)
  for(let s of [-1,1]){
   cyl(x+s*.284,1.128,z+.464,.023,.162,.023,rail,31)
   egg(x+s*.284,1.209,z+.464,.096,.096,.096,ruby)
   for(let k=0;k<3;k++)cyl(x+s*.284+.097+k*.068,1.089,z+.465,.059,.029,.059,k===0?lemon:col,0,0,0,0,1.2)
  }
  box(x,.727,z+.457,.27,.228,.021,ink,31)
  neon(x,.736,z+.473,.175,.059,.02,ruby,1.6)
  box(x,.27,z+.455,.701,.257,.023,rail,29)
  point('arcade',x,z+.896)
 }
 function billiards(x,z){
  solid(x,z,1.72,2.97,.89)
  shadow(x,z,2.54,4.26)
  for(let i of [-1,1])for(let j of [-1,1])cone(x+i*.613,.346,z+j*1.221,.296,.685,.296,walnut,1,0,PI)
  box(x,.731,z,1.722,.32,2.996,walnut,1)
  box(x,.899,z,1.517,.025,2.788,0x115247,2)
  for(let k of [-1,1]){
   box(x+k*.821,.904,z,.136,.12,2.943,brass,31)
   box(x,.904,z+k*1.429,1.721,.12,.139,brass,31)
   for(let j of [-1,0,1])cyl(x+k*.737,.931,z+j*1.358,.161,.07,.161,black)
   for(let j=0;j<7;j++)cyl(x+k*.825,.968,z+(j-3)*.33,.032,.014,.032,white)
  }
  for(let j=0;j<15;j++){
   const c=j===0?white:j===8?black:pick(drinks)
   egg(x+.564*sin(7.1*j),.953,z+.07+(j-7)*.157,.085,.085,.085,c,3)
  }
  box(x+.55,.981,z,.031,.034,1.79,oak,1,.065)
  for(const k of [-1,0,1])pendant(x,z+k*.839,2.076,0x305946)
 }
 function bar(){
  const x=-min(6.334,W*.534),w=min(8.31,W-2.53),dz=D*.179+(b.hero?0:rand()*2-1)
  const col=b.hero?0xc23b58:C
  const name=b.hero?'T I D E W A R D':b.site==='club'?'N I G H T G L A S S':'S A L T    /    '+String(b.id+1)
  at(x,dz,0,()=>{
   plankWall(0,-2.679,w+.31,H,0x5c3830,9)
   const n=trunc(w/.197)
   for(let j=0;j<4;j++){
    const y=.748+j*.438
    box(0,y,-2.286,w,.085,.537,walnut,1)
    neon(0,y+.044,-2.124,w,.032,.126,j%2?0xff7244:0xff3875)
    for(let i=0;i<n;i++){
     if(rand()<.08)continue
     drink(w*((i+.5)/n-.5),y+.048,-2.238,pick(drinks),.815+rand()*.305)
    }
   }
   const top=min(H-.471,2.983)
   box(0,top,-2.455,w,.83,.174,0x1b1320)
   sign(name,0,top,-2.36,w*.92,.779,0x170d1a,0xff498c,3.64,'italic 900')
   neon(0,top-.428,-2.349,w*.978,.037,.034,0xff589c)
   for(let k of [-1,1]){
    box(k*w*.483,1.436,-2.288,.093,2.539,.5,brass,31)
    neon(k*w*.491,1.437,-2.034,.04,2.5,.033,0xf18a3e)
   }
   counter(0,0,w,0x603626,0xbc8659)
   neon(0,.958,.45,w,.043,.043,0xff8243)
   neon(0,.134,.451,w,.029,.043,0xfa4153)
   const nstools=max(3,trunc(w/1.2))
   for(let j=0;j<nstools;j++){
    const tx=w*((j+.5)/nstools-.5)
    barstool(tx,1.013,col)
    drink(tx,1.104,.127,pick(drinks),1,j%2===0)
    if(j%2===0)pendant(tx,0,2.384,0x792334)
   }
   for(let k=0;k<3;k++){
    const x=.3+.173*k
    cyl(x,1.31,-.173,.078,.42,.078,brass,31)
    cyl(x,1.466,-.274,.061,.202,.061,rail,31,0,A)
    cyl(x,1.582,-.171,.059,.207,.059,[ink,ruby,white][k])
    cyl(x,1.397,-.37,.029,.133,.029,brass,31)
   }
   register(-w*.371,1.106,.156)
   point('drink',0,.689);actor('bartender',-w*.174,-1.087,PI,'talk')
   spot(0,0,.112)
  })
  const a=min(5.32,W*.576),tw=min(W-2.33,5.792)
  at(a,dz-.637,-.199,()=>{
   plankWall(0,-.984,tw,3.002,0x432a3b)
   const machines=W<7?1:3
   for(let j=0;j<machines;j++)arcade((j-(machines-1)/2)*1.44,-.062,j===1?0xfb4365:0x3b91d6)
   sign('N I G H T     P L A Y',0,2.614,-.84,tw-.096,.675,0x100f2a,0x47c8fa,2.32)
   neon(0,2.95,-.822,tw,.06,.035,0x4188e4)
   spot(1,0,.605)
  })
  billiards(a,dz+5.324)
  for(let j=0;j<2+(W>10?1:0);j++)booths(-W+1.325,dz+3.044+j*3.047,col,oak)
  if(W>8)actor('guest',a-1.54,dz+4.83,-A,'talk')
  actor('guest',x+1.126,dz+2.651,.172,'idle')
  at(-W*.522,-D*.426,0,()=>{
   couch(0,0,min(W-2.859,4.495),0x6f2b48)
   lowtable(0,1.465,2.46)
   planted(-W*.311,0)
  })
  if(W>8)at(W-1.18,-D*.237,-A,()=>couch(0,0,4.413,0x3c587f))
 }
 function diner(hero){
  const x=-min(W*.56,6.526),w=min(8.46,W-2.976),z=hero?1.84:rand()*2.32
  const red=hero?0xd62d34:pick([0x437467,0xb14a3c,0x924c3c])
  const col=hero?0x188880:C
  at(x,z,0,()=>{
   plankWall(0,-2.753,w+.407,H,0xf9f5e7,11)
   block(0,-2.259,w,.828,.9,0xd4d9d5,22,'metal')
   box(0,.977,-2.222,w+.046,.124,.928,rail,31)
   const upper=min(H-.463,3.037)
   box(0,upper,-2.185,w+.378,1.041,.946,col)
   sign(hero?'S A L T R O W     D I N E R':'K I T C H E N   /   '+(b.id+1),0,upper,-1.695,w*.967,.794,col,white,1.86,'italic 900')
   neon(0,upper-.506,-1.679,w+.297,.066,.04,0xff480e)
   neon(0,upper+.506,-1.679,w+.297,.044,.043,white)
   if(w>5.095)for(let s of [-1,1])chalkFood(s*(w*.5-.758),-2.527,1.807)
   const k=min(1.047,w*.259)
   box(0,1.391,-2.244,k*1.8,.663,.661,0x455159,31)
   box(0,1.732,-2.244,k*1.946,.059,.747,rail,31)
   for(let i=0;i<3;i++){
    const v=(i-1)*k*.497
    cyl(v,1.322,-1.899,.171,.123,.167,ink,31,0,A)
    cyl(v,1.322,-1.821,.066,.018,.067,lemon,0,0,A)
    cyl(v,1.826,-2.127,.157,.175,.157,white,3)
   }
   counter(0,0,w,col,white,25)
   neon(0,.945,.464,w,.054,.033,0xff4b32,1.6)
   const n=max(2,trunc(w/1.2))
   for(let j=0;j<n;j++){
    const tx=w*((j+.5)/n-.5)
    barstool(tx,1.107,red)
    if(j%2===1){
     drink(tx+.336,1.101,.103,ruby,.893,true);plates(tx,1.103,.093)
     pendant(tx,.08,2.162,red)
    }else{
     drink(tx+.063,1.101,-.023,ruby,.8);drink(tx-.113,1.101,-.023,lemon,.761)
     box(tx+.289,1.246,-.097,.218,.281,.144,rail,31)
     box(tx+.289,1.246,-.019,.151,.201,.022,white)
    }
   }
   for(let k of [-1,1]){
    const a=.226*k*w
    for(let j=0;j<5;j++)cyl(a,1.05+.025*j,-2.012,.308,.024,.308,white,3)
    cyl(a,1.218,-2.012,.115,.126,.115,white,3)
    cyl(a,1.282,-2.012,.093,.004,.093,walnut)
   }
   point('drink',0,.57);actor('server',.226,-1.188,PI,'talk')
   spot(0,0,.3)
  })
  const n=trunc((D+5.461)/3.16)
  for(let i=0;i<n;i++)booths(min(W-1.464,5.372),D-3.117-3.16*i,red)
  if(W>8.67){
   for(let i=0;i<n;i++)booths(W-1.522,D-3.117-3.16*i,red)
   for(let s of [-1,1])planted(s*(W-.971),D-.957,.956)
  }
  spot(1,4,D*.53)
  const q=(W-1.83)*.5
  if(hero){
   at(-W+.517,D*.574,A,()=>{
    plankWall(0,0,5.21,H,0x73b5ae,11)
    poster(-1.194,1.81,.106,1.87,2.059,12,white)
    poster(1.194,1.81,.106,1.87,2.059,13,white)
   })
   at(x,D*.587,0,()=>{
    const s=1.373
    for(let k of [-1,1])booths(s*k,0,red)
   })
   for(let k of [-1,1])box(k*(W-.363),H-.34,0,.348,.523,b.d-.717,white,28)
  }else booths(-W*.557,D*.58,red)
  vending(-1.88-q,-D*.481,min(W-2.87,3.861),'T A K E    O U T')
  actor('customer',2.544,D*.44,A,'talk')
  actor('server',-W*.521,z+2.598,0,'idle')
 }


 function surfboard(x,z,h,c,lean){
  const width=.641
  egg(x,h*.5,z,width,h,.147,c,3,0,-.13,lean)
  egg(x,h*.5,z+.046,width*.732,h*.941,.09,0xfff1d7,3,0,-.13,lean)
  egg(x,h*.5,z+.081,.076,h*.918,.033,c,0,0,-.13,lean)
  for(let k of [0,1])box(x-h*.247*lean,h*.735+k*.089,z+.036,.373,.051,.039,c,0,0,-.13,lean)
  box(x+h*.205*lean,h*.307,z+.16,.168,.181,.017,c,19,0,-.13,lean)
 }
 function apparel(x,z,w){
  solid(x,z,w,.95,1.827,'metal');shadow(x,z,w*1.27,1.57)
  for(let s of [-1,1]){
   box(x+s*w*.464,.129,z,.187,.258,1.094,walnut)
   cyl(x+s*w*.464,.946,z,.054,1.633,.054,rail,31)
  }
  box(x,1.737,z,w,.068,.068,rail,31)
  for(let j=-3;j<=3;j++){
   const px=x+j*w*.117,col=pick(shirts),angle=.758
   at(px,z,angle,()=>{
    cyl(0,1.643,0,.032,.213,.032,ink,31)
    box(0,1.188,0,.464,.698,.068,col,2)
    box(0,1.277,.039,.275,.302,.019,0xffffff,19)
    for(let k of [-1,1])box(.251*k,1.366,0,.163,.27,.082,col,2,0,0,.565*k)
   })
  }
 }
 function surf(){
  const color=0x176262
  const z=1.561,x=-min(W*.559,6.43),w=min(W-2.651,8.86)
  at(x,z,0,()=>{
   plankWall(0,-2.823,w,H,0xdcc09a,6)
   for(let i=-4;i<=4;i++)box(w*i/9,H*.5,-2.678,.051,H,.051,walnut)
   const top=min(3.142,H-.62)
   box(0,top,-2.574,w+.113,1.056,.204,color)
   sign('P A L M   C U T     •     S U R F',0,top,-2.447,w-.212,.79,color,0xffecb8,1.726)
   neon(0,top-.507,-2.431,w,.057,.041,lemon)
   const n=max(3,trunc(w/.882))
   for(let j=0;j<n;j++)surfboard(w*((j+.5)/n-.5),-2.173,2.245+rand()*.326,drinks[j%drinks.length],-.144)
   counter(0,0,w,color,0xd99b58)
   sign('B O A R D S    /    W A X    /    R E N T A L S',0,.603,.468,w*.811,.432,color,white,.284)
   register(-w*.276,1.105,.01)
   for(let i=0;i<7;i++)cyl(w*.23,1.147+i*.072,.083,.25,.071,.25,pick(shirts),3)
   point('drink',0,.713)
   actor('shopkeeper',-.17,-1.068,PI,'talk')
   for(let j=-1;j<=1;j++)pendant(j*w*.316,0,2.467,0xda9764)
   spot(0,0,.922)
  })
  const rack=min(W*.554,6.06)
  at(rack,D*.293,-.22,()=>{
   block(0,0,5.776,.809,.238,oak,1)
   for(let j=-3;j<=3;j++)surfboard(j*.773,0,2.658+rand()*.528,drinks[j+3],.097)
   box(0,.639,-.175,5.692,.132,.132,walnut)
   box(0,.438,.279,5.711,.106,.121,oak)
   for(const k of [-1,1])box(k*2.772,.662,0,.141,1.264,.192,oak)
   spot(1,.029,.749)
  })
  apparel(rack,D*.667,3.957)
  stockTable(x,D*.636,min(W-3.11,4.91))
  apparel(x+1.506,D*.366,3.64)
  at(W-.829,D*.427,-A,()=>{
   plankWall(0,0,7.891,H,0xbdd8cf,1)
   for(let i=0;i<3;i++)poster((i-1)*2.45,1.972,.167,2.045,2.268,[12,19,13][i],white)
  })
  at(rack,-D*.218,0,()=>vending(0,0,3.112,'C O C O N U T    /   L I M E'))
  for(let k of [-1,1]){
   planted(k*(W-.794),D-1.291,1.431)
   planted(k*(W-.794),-.518,1.089)
  }
  actor('customer',rack-1.061,D*.487,0,'phone')
 }
 function bed(x,z,w,col){
  at(x,z,0,()=>{
   solid(0,0,w,2.281,1.14)
   shadow(0,0,w*1.58,3.45)
   box(0,.245,0,w,.269,2.264,walnut,1)
   box(0,.466,0,w-.028,.194,2.216,white,2)
   box(0,.641,-1.146,w+.143,1.021,.174,oak,1)
   box(0,.55,.366,w+.031,.189,1.535,col,2)
   box(0,.647,-.24,w+.066,.069,.338,white,2)
   box(0,.667,.765,w+.043,.037,.396,0xe8ad78,7)
   for(let s of [-1,1]){
    egg(s*w*.249,.67,-.747,w*.467,.265,.552,white,2,0,-.166)
    const a=s*(w*.5+.467)
    block(a,-.799,.677,.713,.607,oak,22)
    tableLight(a,-.799,.61)
   }
  })
 }
 function kitchen(x,z,w,col){
  at(x,z,0,()=>{
   plankWall(0,0,w,H,0xefe8d5,11)
   block(0,.542,w,.841,.973,walnut,1)
   box(0,1.002,.562,w+.123,.111,.886,white,3)
   const num=trunc(w/.841)
   for(let j=0;j<num;j++){
    const u=w*((j+.5)/num-.5)
    box(u,.581,.968,w/num-.027,.766,.046,col,22)
    box(u,2.197,.412,w/num-.037,.865,.531,col,22)
   }
   neon(0,1.743,.556,w,.049,.19,white,1.113)
   box(-w*.211,1.069,.536,.791,.033,.589,black)
   for(let k of [-1,1])for(let j of [-1,1])cyl(-w*.211+.18*k,1.094,.526+.128*j,.174,.041,.174,rail,31)
   for(let j=0;j<4;j++)drink(.311+j*.168,1.065,.491,pick(drinks))
   box(w*.329,1.087,.631,.914,.062,.567,rail,31)
   cyl(w*.329,1.226,.347,.051,.32,.051,rail,31)
   box(w*.329,1.381,.493,.058,.06,.317,rail,31)
   point('drink',.37,1.453)
  })
 }
 function suite(x,z,w,hotel=false){
  const c=pick([0x3f786c,0x765654,0x497493,0x577274])
  const hw=min(w-1.836,1.806+rand()*.557)
  at(x,z,0,()=>{
   plankWall(0,0,w,H,hotel?c:0xe1c89c,hotel?2:1)
   bed(0,1.321,hw,c)
   poster(0,2.067,.139,1.607,1.03,pick([21,13,12]))
   rug(0,3.215,min(w-.386,3.46),1.272)
   if(w>6){
    block(-w*.438,.57,.677,.731,2.43,0xe3c5a6,22)
    planted(w*.421,1.11)
   }
  })
 }
 function living(x,z,w,home=false){
  const col=home?0x2d7276:pick([0xb7835f,0x59696a,0x677178,0x466f57])
  at(x,z,0,()=>{
   plankWall(0,0,w,H,home?0x315852:0xd8ba91,home?2:1)
   const width=min(w-.74,4.12)
   couch(0,.787,width,col)
   const a=width*.481
   if(w>5.68)for(let s of [-1,1]){
    const t=(a+.529)*s
    block(t,.748,.804,.692,.615,oak,1)
    tableLight(t,.748,.62)
   }
   for(let j of [-1,0,1])poster(j*w*.234,1.985,.141,min(1.388,w*.202),1.417,[12,21,13][j+1],brass)
   rug(0,2.771,min(w-.294,5.511),3.351)
   lowtable(0,2.543,min(w-.706,2.361))
   if(w>6.55){
    couch(w*.333,2.905,1.782,0xc47f51,-A)
    planted(-w*.426,.857,1.27)
    if(home)planted(w*.429,.891,1.603)
   }
   spot(0,0,1.655)
  })
 }
 function hideout(){
  const w=min(11.732,W-2.58),x=-(1.729+w*.5),z=1.875
  living(x,z,w,true)
  at(x,z,0,()=>{
   const y=min(H-.65,3.391)
   sign('M A R I S     /     0 1',0,y,.13,4.075,.603,0x21433e,0xf5bf77,1.224)
   pendant(0,2.497,2.563,0xb4834d)
   if(w>7){
    // Shielded reading lamps wash both ends of the sofa wall.
    for(let side of [-1,1]){
     const px=side*w*.423
     box(px,2.193,.167,.144,.486,.162,brass,31)
     cyl(px,2.267,.262,.197,.323,.197,0xffcd8a,0,0,0,0,2.57)
     cyl(px,2.432,.262,.211,.042,.211,brass,31)
     cfg.lights.push({...here(px,.356),y:2.46,local:true,power:.72})
    }
    at(-w*.47,3.385,A,()=>{
     shelf(0,0,3.463,2.221,27)
     for(let j of [-1,0,1])box(j*.968,2.363,0,.747,.291,.429,pick(shirts),8)
    })
   }
  })
  // The crew's chart table and hand-drawn tide map.
  const d=min(6.51,W-2.926),px=min(5.759,W*.583)
  at(px,D*.264,-.11,()=>{
   plankWall(0,-1.172,d,H,0xb88754,6)
   poster(-.684,1.823,-.988,2.653,1.945,20,walnut)
   poster(1.588,1.894,-.984,1.233,1.843,13,white)
   sign('G A N T R Y     H A R B O R',0,3.191,-1.047,d-.573,.424,ink,lemon,.627)
   counter(0,.491,d,0x604133,0xeda75d)
   box(-.528,1.117,.504,1.418,.022,.758,0xffffff,20,.12)
   box(-1.702,1.134,.45,.712,.058,.576,navy,2)
   tableLight(-d*.396,.49,1.105)
   register(1.205,1.102,.44)
   box(.621,1.126,.538,.377,.043,.224,black,24)
   sign('S A V E    /    M A R I S',0,.652,.938,d*.554,.322,0x213d3b,0x92f7ed,1.19)
   point('save',0,1.264)
   spot(1,0,.557)
  })
  kitchen(px,-7.438,d,0x426462)
  suite(x,-D+1.467,w)
  at(W-1.078,D*.172,-A,()=>shelf(0,0,4.075,2.826))
  for(let k of [-1,1])planted(k*(W-1.186),D-1.079,1.486)
  actor('resident',px-1.463,-2.826,PI,'phone')
  actor('resident',x+2.321,z+4.538,0,'talk')
 }
 function flat(){
  const w=W-2.414,x=(W+1.416)*.5,sgn=rand()<.5?1:-1
  suite(-x,-D+.914,w)
  const z=D>10?D*.216:-.061
  living(sgn*x,z,w)
  kitchen(-sgn*x,z,w,pick([0xd8c7a6,0x458072,0x8b5d44]))
  if(D>10){
   if(sgn<0)at(x,-D*.447,0,()=>shelf(0,0,w,2.274,27))
   else at(x,-D*.447,0,()=>couch(0,0,min(w,3.744),C))
   if(W>10)suite(-x,-D*.39,w)
  }
  actor('resident',-x,-D+5.713,0)
  actor('resident',-sgn*x,z+2.413,0)
  planted(sgn*(W-.83),D-1,.924)
 }


 function lobby(hotel){
  const x=(W+1.12)*.5,w=W-2.796,d=rand()*2.042-.806
  const c=hotel?pick([0x603842,0x1c4640,0x34435b]):C
  living(-x,-D*.483,min(w,7.29))
  at(-x,d,0,()=>{
   plankWall(0,-2.745,w+.27,H,c,1)
   sign(hotel?'H O T E L    /   '+(b.id+1):'R E S I D E N C E S',0,min(2.227,H-.71),-2.595,w-.272,.764,c,0xffd9a5,1.064)
   for(let k of [-1,1])neon(k*w*.476,H*.5,-2.593,.047,H-.12,.066,0xffc064,1.271)
   counter(0,0,w,walnut)
   // Reception orchids, brass call bell and a stack of city guides.
   for(const k of [-1,1]){
    const edge=k*w*.398
    cone(edge,1.259,.062,.34,.311,.34,0xddd6bd,3)
    for(let j=0;j<7;j++){
     const u=.102*Math.sin(j*3.65),v=.07*Math.cos(j*3.65),h=.285+j*.038
     cyl(edge+u,1.364+h*.5,.062+v,.009,h,.009,0x365330)
     egg(edge+u,1.52,.062+v,.108,.358,.039,0x488442,0,j*.86,0,u*8)
     for(let n=0;n<4;n++)egg(edge+u+.032*Math.cos(n*1.57),1.36+h+.028*Math.sin(n*1.57),.071+v,.062,.064,.034,j%2?white:0xefcbdf)
    }
   }
   for(let i=0;i<5;i++)box(-w*.226,1.113+i*.018,.15,.228,.018,.332,i===4?aqua:white,0,.078*i)
   cyl(w*.194,1.128,.25,.186,.045,.186,ink)
   egg(w*.194,1.168,.25,.156,.114,.156,brass,31)
   cyl(w*.194,1.226,.25,.047,.036,.047,brass,31)
   register(0,1.112,-.063)
   actor('concierge',.52,-1.212,PI,'talk')
   sign(hotel?'R E C E P T I O N':'C O N C I E R G E',0,.598,.456,w*.819,.336,c,white)
   point('talk',0,.781)
   spot(0,0,.673)
   for(let s of [-1,1])pendant(s*w*.353,0,2.355,brass)
  })
  at(W-.795,-.904,-A,()=>{
   block(0,0,4.717,.813,2.333,0x44545e,31,'metal')
   box(0,1.264,.429,4.525,1.872,.056,white,23)
   sign('R E S I D E N T    /    P O S T',0,2.539,.179,4.533,.415,c,white)
  })
  living(x,D*.167,w)
  if(hotel){
   rug(-x,D*.568,w,4.508)
   if(w>4.7&&D>9.6){
    couch(-W+1.13,D*.492,1.63,0xb39269,A)
    couch(-W+1.13,D*.638,1.63,0x8daaa0,A)
    lowtable(-W+2.76,D*.565,1.27)
    for(const z of [D*.242,D*.771]){
     fit?.('pot',-W+.82,.023,z,.97,2.24,.97,z)
     solid(-W+.82,z,.76,.76,.67)
     shadow(-W+.82,z,1.35,1.39)
    }
    for(let i=0;i<13;i++)box(-x+(i-6)*.233,H-.099,D*.57,.077,.176,4.61,0x945637,1)
   }
  }
  else couch(-x,D*.649,min(w,3.73),c,PI)
  planted(-W+.741,D-.794,1.286)
  planted(W-.778,D-.912,1.316)
  actor(hotel?'guest':'resident',-x,D*.364,0)
  actor('visitor',x,D*.553,PI)
  vending(x,-D*.449,min(w,3.88),'C H I L L E D    /    D R I N K S')
  spot(1,x,1.63)
 }
 function hotelUnits(){
  const w=W-2.531,x=(W+1.225)*.5
  for(let k of [-1,1]){
   const first=k===1?-D+7.287:-D+.96,n=max(1,trunc((D-first)/6.951)),inc=(D-first)/n
   for(let i=0;i<n;i++){
    const z=first+i*inc
    suite(k*x,z,w,true)
    at(k*(x-w*.5),z+2.037,-k*A,()=>{
     plankWall(0,0,4.084,H,C,1)
     sign(''+(floor+1)+'0'+(i+1+(k===1?5:0)),1.421,1.626,.167,.871,.282,ink,brass)
    })
    if(w>6.223)couch(k*x,z+inc-1.192,min(w*.62,3.24),C,PI)
   }
  }
  actor('guest',-x,-D+5.36,PI)
  actor('guest',x,-D+11.74,0)
 }
 function workstation(x,z,w,col){
  const n=max(1,trunc(w/1.947))
  at(x,z,0,()=>{
   solid(0,0,w,1.665,1.363,'metal')
   box(0,.783,0,w,.101,1.632,col,1)
   box(0,1.056,0,w,.091+.654,.047,C,2)
   shadow(0,0,w*1.249,2.59)
   for(let i=0;i<=n;i++){
    const v=w*(i/n-.5)
    box(v,.379,0,.092,.764,1.524,rail,31)
    if(i===n)continue
    for(let k of [-1,1]){
     const a=v+w*.5/n
     at(a,0,k===1?0:PI,()=>{
      box(0,.858,.276,.417,.052,.315,ink,31)
      box(0,1.057,.276,.063,.419,.047,black)
      box(0,1.241,.305,.836,.511,.055,black)
      const sleep=(i+3*k+b.id+Math.round(x))%5===0
      box(0,1.241,.344,.78,.455,.016,sleep?ink:white,sleep?0:24,0,0,0,sleep?0:.58)
      neon(.36,1.005,.345,.018,.009,.005,sleep?lemon:0x64d79e,1.37)
      if((i+2*k+b.id)%3===0){
       box(-.27,1.118,.362,.114,.109,.009,0xf3da89,0,0,0,-.11)
       for(let row=0;row<3;row++)box(-.27,1.108+.015*row,.368,.074,.004,.003,ink,0,0,0,-.11)
      }
      box(0,.855,.608,.512,.036,.192,ink,29)
      egg(.43,.864,.606,.096,.086,.117,black)
      for(let j=0;j<4;j++)box(0,.876,.541+j*.044,.472,.009,.027,0x666f76,29)
      box(.292,.84,.418,.342,.009,.012,black,0,.11)
      box(.429,.84,.503,.013,.009,.165,black)
      if((i+k+b.id)%3){
       box(-.479,.846,.656,.244,.019,.26,0xe7dcc2,0,.08)
       for(let j=0;j<3;j++)box(-.479,.859+j*.005,.656,.204,.005,.244,j===2?white:0xd5dfea,0,.052*j)
       cyl(-.347,.851,.576,.014,.161,.014,navy,0,0,.08,1.56)
      }
      if(rand()>.5)drink(-.571,.837,.462,white,.86,true)
      fit?.('armchair',0,0,1.278,.64,1.032,.711,PI)
      if(i%2===0)fit?.('aloe',.635,.836,.416,.16,.241,.163)
      point('sit',0,1.26,0)
     })
    }
   }
  })
 }
 function offices(){
  const w=W-3.726,x=(W+.774)*.5,hue=pick([0xd5a468,0xa16e46,0xa8a7a0])
  const n=max(2,trunc((D*2-9.87)/5.232)),loungeSide=rand()<.5?-1:1
  for(let k of [-1,1]){
   for(let i=0;i<n;i++){
    const z=-D+8.655+i*5.232
    if(i===1&&k===loungeSide){
     living(k*x,z-1.624,w)
    }else workstation(k*x,z,w,hue)
   }
   at(k*(W-.641),.383,-k*A,()=>{
    for(let i=k>0?0:-1;i<=1;i++)shelf(i*4.638,0,3.953,2.067,26)
   })
   planted(k*(W-.782),D-1.057,1.076)
   actor('office worker',k*x,-D+6.641,PI,'phone')
  }
  vending(-x,-D+1.025,3.717,'B R E A K     R O O M')
  actor('office worker',1.819,2.475,-A,'talk')
  actor('office worker',-1.791,6.514,A,'idle')
  for(let j=-1;j<=1;j++)for(let k of [-1,1]){
   if(k>0&&j<0)continue
   const x=k*(W-1.393),z=j*6.778
   block(x,z,.574,.578,H,0xcdb9a2,10,'concrete')
   box(x,1.23,z,.58,.375,.585,C)
  }
 }
 function garage(){
  const col=pick([lemon,0xdd511d,aqua])
  const n=max(2,trunc((D*2-8.041)/3.745)),service=trunc(rand()*(n-1))+1
  for(let side of [-1,1]){
   const x=side*(W-.897)
   cyl(x,H-.591,0,.129,b.d-.68,.129,ruby,31,0,A)
   for(let i=-2;i<=2;i++)cyl(x,H-.591,D*.426*i,.157,.124,.157,rail,31,0,A)
  }
  // A suspended aisle marker leaves pedestrian and vehicle clearance.
  box(0,H-.824,-.685,3.957,.566,.114,ink)
  sign('←    SERVICE        /       EXIT    ↑',0,H-.829,-.614,3.886,.431,ink,lemon,.76)
  for(let k of [-1,1])box(k*1.667,H-.336,-.685,.04,.694,.04,rail,31)
  
  for(let k of [-1,1]){
   const x=k*(W+1.77)*.5,w=W-2.451
   at(k*(W-.451),0,-k*A,()=>{
    plankWall(0,0,b.d-1.481,H,0xaaa49e,10)
    box(0,1.441,.113,b.d-1.49,.428,.039,col)
   })
   for(let j=0;j<=n;j++){
    const z=-D+7.435+(D*2-8.507)*j/n
    box(x,.014,z,w,.014,.079,white)
    if(j%2===0){
     for(const xx of [k*2.566,k*(W-1.282)]){
      block(xx,z,.553,.553,H,0xbabcb8,10,'concrete')
      box(xx,.691,z,.596,1.051,.59,col,14)
      box(xx,1.835,z,.591,.738,.591,col)
      sign('P  '+(floor+1),xx,1.841,z+.297,.555,.41,col,black)
     }
    }
    if(j===n)continue
    const p=z+(D*2-8.507)*.5/n
    box(k*(W-1.651),.115,p,.194,.208,2.234,lemon,14)
    if(j===service&&w>5.82){
     at(x,p,-k*A,()=>{
      box(0,.065,0,2.106,.119,4.473,ink)
      for(let l=-3;l<=3;l++)box(0,.128,l*.47,1.82,.015,.064,rail,31)
      for(let height of [.575,1.164,1.768]){
       box(1.38,height,0,.043,.191,.252,0xd1d4cf)
       cyl(1.416,height,0,.077,.043,.077,height<1?ruby:lemon,0,0,0,A)
      }
      for(let s of [-1,1]){
       block(s*1.229,0,.252,.404,2.677,0x256181,31,'metal')
       box(s*.791,.301,0,.493,.316,4.501,rail,31)
       box(s*1.229,1.462,0,.287,.346,.431,white,14)
      }
     })
    }
   }
  }
  actor('attendant',2.112,-D+6.929,PI)
  actor('mechanic',-3.546,-D+6.677,-A)
  vending(-W*.56,-D+.96,min(3.18,W-2.997))
 }
 function warehouse(){
  const n=trunc((W-2.909)/4.991)
  const w=(W-3.14)/n
  for(let s of [-1,1]){
   for(let i=0;i<n;i++)for(let k of [-1,1]){
    const x=s*(2.79+w*i),z=k<0?-D+8.487:D-5.46
    if(k<0&&s>0&&i===n-1)continue
    at(x,z,0,()=>{
     const next=3+trunc(rand()*2)
     solid(0,0,1.425,6.236,next*1.551,'metal')
     shadow(0,0,2.72,8.754)
     for(let u of [-1,1])for(let v of [-3,0,3]){
      box(u*.705,next*.775,v,.102,next*1.551,.144,navy,31)
      box(u*.705,.388,v,.139,.768,.176,lemon,14)
     }
     for(let l=0;l<next;l++){
      const y=.185+l*1.551
      box(0,y,0,1.52,.132,6.153,0xf4681e)
      for(let t=-2;t<=2;t++){
       if(rand()<.264)continue
       const h=.728+rand()*.62
       box(0,y+.122,t*1.143,1.36,.135,1.037,oak,1)
       box(0,y+.201+h*.5,t*1.143,1.195,h,.946,white,8)
      }
     }
     sign('0'+(i+1)+'   /   '+(s>0?'E':'W'),0,next*1.548,3.12,1.353,.363,navy,white)
    })
   }
  }
  for(let k of [-1,1])box(k*1.745,.015,0,.094,.019,b.d-.21,0xffbe37)
  actor('dock worker',2.445,D-.964,0)
  actor('dock worker',-4.931,-D+7.392,A)
  actor('dock worker',-8.414,D-.984,-A)
 }
 // Only the current floor owns dynamic fittings, cash and status indicators.
 const monitors=[],fittings=[]
 function fitting(geometry,material,x,y,z){
  const item=new T.Mesh(geometry,new T.MeshStandardMaterial(material))
  item.position.set(x,y,z);root.add(item);fittings.push(item);return item
 }
 function camera(x,z,y){
  const metal=0xe1e4e1
  cyl(x,(H+y+.15)*.5,z,.07,H-y-.15,.07,rail,31)
  cyl(x,y+.17,z,.46,.109,.46,metal,31)
  cyl(x,y+.108,z,.441,.046,.441,ink)
  egg(x,y+.075,z,.392,.38,.392,0x202a37,31)
  const eye=fitting(new T.SphereGeometry(.044,10,6),{color:ruby,emissive:0xff2a1e,emissiveIntensity:3},x,y-.109,z+.072)
  const screen={...b.world(x,z),y:b.y+y,w:.5,d:.5,h:.45,broken:false,
   disable(){
    if(this.broken)return
    this.broken=true;eye.visible=false
    g.sound.fx('hit',.27)
    g.notify('Camera offline',1.4)
   }}
  monitors.push(screen)
 }
 let satchel=null,notes=null,drum=null
 function branchLobby(){
  const {color:jade,metal:gold,name}=b.branch
  // A stone teller island under a suspended nameplate, with inset brass trim.
  const desk=4.06
  counter(0,desk,6.69,jade,0xeddfcb,0)
  neon(0,.927,desk+.442,6.69,.022,.025,gold,1.18)
  for(let i=-1;i<=1;i++){
   const x=i*2.08
   box(x,.52,desk+.433,1.944,.619,.042,jade)
   box(x,.53,desk+.463,1.881,.548,.02,0x243445)
   sign(i===0?'C A S H    /    0 1':i<0?'A C C O U N T S':'E X C H A N G E',x,.521,desk+.478,1.807,.288,jade,white,.49)
  }
  for(const s of [-1,1]){
   cyl(s*2.67,(H+3.24)*.5,desk-.22,.052,H-3.24,.052,brass,31)
   register(s*1.96,1.109,desk-.017)
   const x=2.98*s
   for(let j=0;j<5;j++)box(x,1.11+.012*j,desk+.11,.219,.012,.291,j===4?jade:white,0,.043*j)
   neon(s*3.266,.516,desk+.438,.04,.786,.025,gold,1.17)
   planted(s*3.85,desk-.035,1.02)
   pendant(s*2.09,desk+1.51,2.873,brass)
  }
  box(0,2.947,desk-.22,6.906,.827,.162,gold,31)
  sign(name.toUpperCase(),0,2.951,desk-.126,6.806,.742,jade,white,1.05,'700')
  neon(0,2.51,desk-.225,6.89,.039,.145,gold,2.1)
  plankWall(0,1.33,6.76,H,jade,0)
  for(let k=-14;k<=14;k++)box(.23*k,H*.5,1.472,.064,H-.12,.096,k%4===0?gold:walnut,1)
  sign('T E L L E R S',0,2.131,1.559,2.792,.465,jade,gold,.73)
  at(0,1.207,PI,()=>{
   sign(name.toUpperCase(),0,2.485,0,5.822,.673,jade,white,.91)
   sign('←   COUNTER   →',0,1.694,0,3.42,.434,ink,gold,.88)
  })
  actor('teller',.7,3.051,PI,'talk')
  actor('teller',-1.345,3.132,PI,'idle')
  actor('guard',-4.665,6.14,2.32,'idle')
  if(b.kind==='office')actor('customer',-6.22,8.97,A,'phone')
  point('counter',0,5.05)
  // The open carry bag is one instanced batch, plus a second for its contents.
  function kit(parts,parent){
   const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.68}),parts.length)
   const matrix=new T.Matrix4()
   for(const [i,[x,y,z,w,h,d,tint]] of parts.entries()){
    m.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z))
    m.setColorAt(i,new T.Color(tint))
   }
   fittings.push(m);parent.add(m)
   return m
  }
  satchel=new T.Group()
  satchel.position.set(.92,1.108,desk+.083);satchel.visible=false;root.add(satchel)
  const leather=0x372c2b,strap=0x8c5947
  const shell=[[0,.014,0,.64,.028,.438,leather]]
  for(const s of [-1,1]){
   shell.push([s*.305,.089,0,.03,.158,.43,leather],[0,.082,s*.202,.635,.124,.031,leather],
    [0,.144,s*.202,.635,.009,.035,brass],[s*.304,.191,0,.027,.047,.111,strap],
    [s*.309,.066,.224,.036,.118,.018,strap],[s*.309,.099,.235,.031,.03,.014,brass])
   for(const h of [-1,1])shell.push([s*.179,.071,h*.225,.047,.132,.014,strap])
  }
  kit(shell,satchel)
  const bills=[]
  for(let k=0;k<4;k++){
   const x=(k%2-.5)*.267,z=(Math.floor(k/2)-.5)*.178
   bills.push([x,.5,z,.247,1,.16,0xa6bd90],[x,.5,z,.044,1.034,.163,0xffd175])
  }
  notes=kit(bills,satchel);notes.position.y=.028
  // The round door sits flush with a stone enclosure and two rows of brass boxes.
  const tx=6,tz=-.41
  block(tx,tz-2.159,4.414,4.32,H,0xb7a996,3,'concrete')
  box(tx,1.49,tz+.034,3.149,2.976,.121,ink,31)
  for(const [radius,depth,z,color] of [[2.818,.22,.09,rail],[2.573,.247,.133,ink],[2.461,.222,.189,0x99a5a3],[2.263,.245,.218,0x53676d],[1.45,.234,.24,rail],[1.31,.253,.253,ink]]){
   cyl(tx,1.502,tz+z,radius,depth,radius,color,31,0,A)
  }
  for(let i=0;i<12;i++){
   const a=i*PI/6
   cyl(tx+sin(a)*1.185,1.502+cos(a)*1.185,tz+.345,.076,.054,.076,brass,31,0,A)
   box(tx+sin(a)*.788,1.502+cos(a)*.788,tz+.358,.096,.505,.074,gold,31,0,0,-a)
  }
  for(const s of [-1,1]){
   for(let j=0;j<11;j++){
    const x=tx+s*1.89,y=.23+.237*j
    box(x,y,tz+.012,.468,.204,.065,ink,31)
    box(x,y,tz+.05,.382,.16,.054,brass,31)
    box(x,y,tz+.095,.081,.046,.05,ink,31)
   }
  }
  sign('V A U L T',tx,3.19,tz+.08,3.6,.378,jade,white,.91)
  neon(tx,2.989,tz+.069,3.6,.046,.06,gold,2)
  drum=fitting(new T.RingGeometry(.491,.565,64,1,PI*.5),{color:gold,roughness:.35,metalness:.6,emissive:gold,emissiveIntensity:.27},tx,1.502,tz+.395)
  point('vault',tx,1)
  for(const side of [-1,1]){
   const x=side*(W*.5+.72)
   // Inlaid directional bands keep a broad empty aisle from the front doors.
   box(2.714*side,.007,9.277,.041,.006,10.62,gold,31)
   box(2.83*side,.007,9.277,.022,.006,10.62,jade)
   rug(x,9.297,5.595,5.24)
   couch(x,11.215,3.479,jade,PI)
   lowtable(x,9.763,2.324)
   couch(x+side*2.294,9.45,1.341,jade,-side*A)
   planted(x-side*2.295,11.23,1.26)
   planted(side*(W-.9),D-1.12,1.25)
   box(x,H-.169,9.219,5.296,.212,5.226,walnut,1)
   for(let i=-5;i<=5;i++)box(x+i*.429,H-.278,9.219,.304,.127,5.16,oak,1)
   pendant(x,9.726,2.512,gold)
  }
  at(-6.183,.217,0,()=>{
   counter(0,0,3.532,walnut)
   register(.86,1.108,0);tableLight(-1.22,0,1.107)
   plankWall(0,-2.34,3.927,H,jade,0)
   sign('P E R S O N A L    /    0 2',0,2.33,-2.187,3.634,.558,jade,white,.79)
   poster(0,1.381,-2.17,1.928,.821,12)
  })
  at(-W+1.155,-D+7.002,A,()=>vending(0,0,3.24,'W A T E R'))
  for(let side of [-1,1]){
   const x=side*(W*.377)
   at(x,-8.27,PI,()=>{
    couch(0,0,3.95,jade,PI)
    planted(2.62,0,.937)
    lowtable(0,1.78,2.34)
   })
  }
  if(W>13)for(let side of [-1,1]){
   const x=(W-3.12)*side
   at(x,.047,-side*A,()=>{
    plankWall(0,-1.92,7.27,H,jade,0)
    counter(0,.17,5.66,walnut)
    for(const k of [-1,1]){
     register(k*1.5,1.108,.17)
     poster(k*1.51,1.894,-1.792,1.97,1.263,12)
    }
   })
  }
  camera(-2.94,4.211,2.509);camera(3.029,4.211,2.509)
  spot(0,0,4.79);spot(1,6,.6)
 }
 envelope()
 if(kind==='bank')branchLobby()
 else if(kind==='store'||kind==='shop')market(kind==='store')
 else if(kind==='diner'||kind==='restaurant')diner(kind==='diner')
 else if(kind==='bar')bar()
 else if(kind==='beach')surf()
 else if(kind==='home')hideout()
 else if(!floor&&['hospital','policeStation'].includes(b.site))civicRoom(b.site==='hospital',{H,at,box,egg,cyl,sign,block,solid,couch,point,neon,actor,planted,shadow,workstation,vending,camera,shelf})
 else if(kind==='office')offices()
 else if(kind==='warehouse')warehouse()
 else if(kind==='garage')garage()
 else if(kind==='hotel'&&floor>0)hotelUnits()
 else if(kind==='hotel'||kind==='apartment'&&!floor)lobby(kind==='hotel')
 else flat()
 if(!floor&&b.type==='shop'&&!b.branch)camera(-2.42,D-2,3.28)
 p.finish();parts?.finish()
 const panels=fixtures(root,cfg,g),grid=roomProbes(cfg)
 const panes=[],windows=[]
 const crowd=residents(g,root,markers,boxes,b.w,b.d,exit,people,b,floor,panes,windows)
 const lightsOn=b.lit!==false
 function refreshLighting(){
  p.glow.value=lightsOn?1:1-(g.night||0)*.903
  panels.update(p.glow.value)
  if(g.sun)p.sun.set(g.sun.x*b.c-g.sun.z*b.s,g.sun.y,g.sun.z*b.c+g.sun.x*b.s,(1-(g.weather||0))*(1-(g.night||0)))
 }
 function update(dt){
  refreshLighting()
  crowd.update(dt)
  if(notes){
   const run=g.banks?.active
   satchel.visible=g.inside?.room.root===root&&run?.branch===b.branch&&run.phase!=='escape'
   if(satchel.visible)notes.scale.y=.093+min(1,run.fill/8)*.152
   const amount=satchel.visible?min(1,run.vault/6):0
   drum.material.emissive.setHex(amount===1?0x6ef8c4:b.branch.metal)
   drum.material.emissiveIntensity=amount===1?2:amount?1.2+sin(g.t*6):.27
   // Reveal the ring one segment at a time.
   drum.geometry.setDrawRange(0,(amount?Math.ceil(64*amount):64)*6)
  }
 }
 function dispose(){
  panels.dispose();crowd.dispose();parts?.dispose();p.dispose()
  for(const m of fittings){if(m.isInstancedMesh)m.dispose();m.geometry.dispose();m.material.dispose()}
  root.clear()
 }
 return {root,grid,boxes,points,people,monitors,panes,windows,update,refreshLighting,dispose,spawn,exit,stairs,lift,down,lightsOn}
}

