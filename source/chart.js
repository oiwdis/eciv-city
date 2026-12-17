import {unlocked} from './crew.js'
import {spec} from './motors.js'
import {districts,districtAt,lands,roads,route,newRamps} from './atlas.js'
import {factions} from './afterlight.js'
import {ramps,sites} from './jobs.js'
import {ink,panel,card,paper,mute as muted,mint,gold as sun,coral} from './style.js'

const {min,max,abs,round,hypot,sin,cos,PI}=Math
const sea='#0d2c43'
const colors={core:'#304457',keys:'#30554f',swamp:'#325648',country:'#304e4b',rough:'#443e50',port:'#324154',airport:'#394c57',suburbs:'#304951',dock:'#806f5b',stilt:'#7f735b'}
const clamp=(x,a,b)=>max(a,min(b,x))
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const units=d=>d>=1000?(d/1000).toFixed(1)+' km':round(d)+' m'
const pad=n=>('0'+n).slice(-2)
const kinds=[['All','filter'],['Jobs','job'],['Shops','shop'],['Homes','home'],['Vehicles','car'],['Crews','gang']]
const keyColor=[mint,sun,mint,'#e3b8ff','#9ed3ff',coral]
const accessColors=['#fff8ea','#ffdb68','#7de6e8','#ffbade','#abd0ff','#ffb781']
const crewColors=['#76ede9','#f5d759','#96bfff','#ff98ce','#ffb77a']
const indexByDistrict=districts.map(d=>factions.findIndex(q=>q.id===d.id))
const jumps=[...ramps,...newRamps].map(([x,z])=>({x,z,name:'Stunt jump'}))
const siteIcons={Home:'home',Station:'police',Hospital:'cross',Ammo:'gear',Clothes:'clothes',Repaint:'garage'}
const serviceIcons={dealer:'car',threads:'clothes',mod:'garage',food:'food'}
const scales=[1,1.74,2.95,4.95,8,12.5]
const history=(g,i)=>g.exp?.afterlight?.owners?.[i]??i

// Painted once in world coordinates. The same chart backs the HUD, GPS and
// uncropped print. No tile requests, hidden map layers or per-frame uploads.
export function basemap(city){
 const map=document.createElement('canvas')
 map.width=map.height=3072
 const c=map.getContext('2d')
 c.translate(1536,1536)
 const fill=(x,z,w,h,col)=>{c.fillStyle=col;c.fillRect(x,z,w,h)}
 fill(-1536,-1536,3072,3072,sea)
 for(let i=-1500;i<=1500;i+=100){
  const color=i%500?'#17384e':'#204458'
  fill(i,-1536,1,3072,color);fill(-1536,i,3072,1,color)
 }
 for(const [d,col] of [[90,'#123448'],[87,sea],[54,'#1a4557'],[51,'#10374c'],[29,'#20596b'],[26,'#134157'],[14,'#246678'],[9,'#155065'],[4,'#558990'],[0,null]]){
  for(const [x,z,X,Z,type] of lands)fill(x-d,z-d,X-x+2*d,Z-z+2*d,col||colors[type])
 }
 // Field divisions, beach, piers and runways are useful navigation cues.
 for(const [x,z,X,Z,t] of lands)if(t==='country'||t==='swamp'){
  c.save();c.beginPath();c.rect(x,z,X-x,Z-z);c.clip()
  const pitch=t==='country'?72:38
  for(let i=x-(Z-z);i<X;i+=pitch){
   c.beginPath();c.moveTo(i,z);c.lineTo(i+Z-z,Z)
   c.strokeStyle=t==='country'?'#3c5850':'#3d5f51';c.lineWidth=t==='country'?25:5;c.stroke()
  }
  c.restore()
 }
 fill(-480,-435,54,870,'#917e63');fill(-476,-435,5,870,'#ad9e7c')
 fill(-434,-435,6,870,'#ccaa80');fill(-425,-435,14,870,'#476957')
 fill(-497,115,73,24,'#887966')
 fill(979,-1150,42,665,'#6b8494');fill(982,-1147,36,659,'#263846')
 fill(1043,-1090,14,571,'#8298a4')
 for(let i=0;i<40;i++)fill(999,-1120+15*i,2,8,'#ccd7db')
 for(let i=0;i<7;i++)for(const y of [-1140,-511])fill(985+4.5*i,y,2.5,17,'#d4dcde')
 for(const b of city?.fabric?.buildings||[]){
  const w=b.s?b.d:b.w,d=b.s?b.w:b.d,x=b.x-w/2,z=b.z-d/2
  fill(x+2,z+3,w,d,'#08182766')
  fill(x,z,w,d,b.levels>=5?'#607589':'#4b6274')
  fill(x,z,w,min(d,1.6),'#8ba6b666')
 }
 c.lineCap='round';c.lineJoin='round'
 const roadsByClass=[[],[],[]]
 for(const r of roads){
  const [x,z,u,v,k]=r
  const fast=k==='highway'||k==='bridge'||k==='causeway'||k==='core'&&(z===v&&abs(z)===400||u===x&&abs(x)===400)
  roadsByClass[fast?2:k==='dirt'?0:1].push(r)
 }
 for(const under of [true,false])for(const [i,group] of roadsByClass.entries()){
  c.lineWidth=[4.5,6.5,10][i]+(under?4:0)
  c.strokeStyle=under?'#162e3e':['#b29a7c','#91a6b4','#f3c685'][i]
  c.beginPath()
  for(const [x,z,u,v] of group){c.moveTo(x,z);c.lineTo(u,v)}
  c.stroke()
 }
 return map
}

// Split parcels on the ownership boundaries. A takeover only changes the
// owner index, never the footprint. Do not tint open water between islands.
const territoryParcels=factions.map(()=>[])
for(const [x,z,X,Z] of lands){
 const xs=[x,...[-645,-540,-500,-340,295,435].filter(a=>a>x&&a<X),X]
 const zs=[z,...[-586,-435,0,435,600].filter(a=>a>z&&a<Z),Z]
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const a=xs[i-1],b=zs[j-1],w=xs[i]-a,h=zs[j]-b
  const id=indexByDistrict[districts.indexOf(districtAt(a+w/2,b+h/2))]
  if(id>=0)territoryParcels[id].push([a,b,w,h])
 }
}

export function makeChart(g,tools){
 const {c,box,txt,zone,dot,path,btn,caps,icon,hit,fit,stroke}=tools
 let atlas,level=0,cx=0,cz=0,selected=0,layer=false,filter=0,index=-1,display=null,feedback='',timer=0
 let pins=[],cache=null
 const now=()=>performance.now()
 const owner=i=>factions[history(g,i)]||factions[i]
 const tint=i=>g.colorblind?crewColors[history(g,i)]:owner(i).color
 const tone=i=>(g.colorblind?accessColors:keyColor)[i]
 const target=()=>g.saga?.route()||g.crew?.route()||g.waypoint||g.job?.goal
 const pick=q=>districts.indexOf(districtAt(q.x,q.z))
 const notify=s=>{feedback=s;timer=now()+2100}
 function reset(){
  level=0;cx=cz=0;selected=pick(g.player);index=-1;display=null;feedback='';cache=null
 }
 function focus(i){
  selected=i;cx=districts[i].x;cz=districts[i].z
  level=max(1,level);index=-1;display=null;feedback=''
 }
 function zoom(k){
  if(!level&&cx===0&&cz===0&&k>0){
   const q=display||g.player
   cx=q.x;cz=q.z
  }
  level=clamp(level+k,0,scales.length-1)
  if(!level)cx=cz=0
 }
 function set(q){
  if(!q)return
  g.waypoint={x:q.x,z:q.z,label:q.name||q.label||'Waypoint',...(q.contact!=null?{contact:q.contact}:{})}
  g.crew?.mapSet();g.sound.fx('pickup')
  selected=pick(q);display=q;feedback=''
 }
 function travel(){
  g.life.travel(selected)
  if(g.menu==='map')notify(g.life.feedback||'Travel unavailable')
 }
 function filterBy(i){
  filter=i;index=-1;display=null;feedback=''
 }
 function browse(delta){
  const list=markers(true)
  if(!list.length){notify('No markers in this category');return}
  index=(index<0?delta<0?list.length-1:0:(index+delta+list.length)%list.length)
  display=list[index].q;cx=display.x;cz=display.z;level=max(level,2)
  selected=pick(display);feedback=''
 }
 function key(code){
  if(['Equal','NumpadAdd'].includes(code))zoom(1)
  else if(['Minus','NumpadSubtract'].includes(code))zoom(-1)
  else if(code==='KeyR')reset()
  else if(code==='KeyF')travel()
  else if(code==='KeyT')layer=!layer
  else if(code==='KeyQ')filterBy((filter+1)%kinds.length)
  else if(code==='KeyE')set(display||{x:cx,z:cz,name:districtAt(cx,cz).name+' pin'})
  else if(code==='BracketRight'||code==='BracketLeft')browse(code==='BracketRight'?1:-1)
  else if(code==='KeyC'){level=3;cx=g.player.x;cz=g.player.z;selected=pick(g.player);index=-1;display=null}
  else if(['KeyW','KeyS','KeyA','KeyD'].includes(code)){
   if(!level)level=1
   const step=386/scales[level]
   cx=clamp(cx+step*(code==='KeyA'?-1:code==='KeyD'?1:0),-1380,1380)
   cz=clamp(cz+step*(code==='KeyW'?-1:code==='KeyS'?1:0),-1380,1380)
   selected=pick({x:cx,z:cz});index=-1;display=null
  }else return false
  g.sound?.fx?.('click')
  return true
 }

 function markers(big){
  const rows=[]
  const add=(q,symbol,kind,live=true)=>{
   if(!q||big&&filter&&kind!==filter)return
   rows.push({q,symbol,kind,live})
  }
  const a=g.crew
  if(a)for(const o of a.people){
   if(o.id===10?!g.guide||g.guide.step>1:!unlocked(g,o.id))continue
   const done=g.completed?.includes(o.id)
   add({x:o.n.x,z:o.n.z,name:o.name,contact:o.id},done?'check':o.id===6||o.id===7?'race':o.id===8?'car':'job',1,!done&&o.n.active&&o.n.hp>0)
  }
  for(const q of g.saga?.icons()||[]){
   const den=q.symbol==='◆'||q.symbol==='✓'
   add(q,den?q.symbol==='✓'?'check':'hideout':q.symbol==='A'?'afterlight':q.symbol==='D'?'delivery':'info',den?5:1,q.symbol!=='✓')
  }
  for(const q of a?.branches||[])add(q,'bank',2)
  for(const q of sites)add(q,siteIcons[q.type]||'shop',q.type==='Home'?3:2)
  if(g.actions?.ticket)add({...g.actions.ticket,name:'Sunwash Wheel'},'wheel',2)
  for(const q of g.life?.icons||[])if(q.id!=='maris'){
   const home=q.symbol==='H'
   add(q,home?g.exp?.homes?.[q.id]?'home':'property':serviceIcons[q.id]||'shop',home?3:q.id==='dealer'?4:2)
  }
  for(const v of g.cars)if(v.active&&v.damage<1&&v!==g.car&&['boat','airboat','heli','plane'].includes(v.type))
   add({x:v.x,z:v.z,name:spec(v.id||v.type).name},v.type==='airboat'?'boat':v.type,4)
  for(const q of jumps)add(q,'race',1)
  return rows
 }
 function territory(X,Y,S,x,y,w,h){
  for(const [i,list] of territoryParcels.entries()){
   c.save();c.beginPath()
   for(const [a,b,m,n] of list)c.rect(X(a),Y(b),m*S,n*S)
   c.clip()
   const col=tint(i)
   box(x,y,w,h,col+'46')
   c.beginPath()
   const pitch=g.colorblind?[9,16,13,20,12][history(g,i)]:13
   const diag=g.colorblind&&history(g,i)%2?-1:1
   for(let a=x-h;a<=x+w+h;a+=pitch){
    c.moveTo(a,y);c.lineTo(a+h*diag,y+h)
   }
   c.lineWidth=1.5;c.strokeStyle=col+'77';c.stroke()
   c.restore()
  }
 }
 function halo(x,y,r,col,width=1){
  c.lineWidth=width;c.strokeStyle=col;c.beginPath();c.arc(x,y,r,0,PI*2);c.stroke()
 }
 function player(x,y,big){
  c.save();c.translate(x,y);c.rotate(-g.yaw)
  const s=big?1.06:.93;c.scale(s,s)
  dot(0,0,15,'#75efe93d')
  path([[-12,12],[0,-16],[12,12],[0,8]],ink)
  path([[-8,8],[0,-12],[8,8],[0,4]],paper)
  c.restore()
 }
 function pin(u,v,row,r,hot,wired){
  const col=row.live?tone(row.kind):'#d2dbe4'
  const light=hot||row.live&&(row.kind===1||row.kind===5)
  if(wired)halo(u,v,r+3,paper,1.6)
  dot(u,v,r+1,ink);dot(u,v,r,light?col:panel)
  if(!light)halo(u,v,r-.5,col,1)
  icon(row.symbol,u,v,r*(r<10?1.4:1.25),light?ink:col,2)
 }
 function dotRoute(a,b){
  const dx=a.x-b.x,dz=a.z-b.z
  return dx*dx+dz*dz<.02
 }

 // Resolve collisions only when the viewport changes. Names have priority;
 // pins can shift away from a crowded address but always lead back to it.
 function arrange(x,y,w,h,X,Y,S,dest){
  const id=[x,y,w,h,level,cx,cz,filter,layer,dest?.x,dest?.z,g.guide?.step].join('/')
  if(cache?.id===id)return cache
  const labels=[],leaders=[],obstacles=[[X(g.player.x),Y(g.player.z),14,17],[x+w/2,y+h-25,w/2,25],[x+w-32,y+37,24,32]]
  if(dest)obstacles.push([X(dest.x),Y(dest.z),11,11])
  const fits=(u,v,r,b)=>u>x+r+6&&u<x+w-r-6&&v>y+b+6&&v<y+h-b-6&&obstacles.every(([a,d,e,f])=>abs(a-u)>r+e+2||abs(d-v)>b+f+2)
  const anchors=[[25,-367],[-430,523],[-935,-316],[-272,1091],[893,-330],[831,1050],[920,223],[-405,-1090],[817,-1115]]
  for(const [i,d] of districts.entries()){
   const region=indexByDistrict[i],crew=layer&&region>=0
   const r=round(max(d.name.length*6.8+23,crew?owner(region).name.length*7.25+31:0)/2)
   const b=crew?21:11.5
   const a=X(d.x),z=Y(d.z)
   let u=X(anchors[i][0]),v=Y(anchors[i][1])
   if(level||cx||cz){
    if(a<x||a>x+w||z<y||z>y+h)continue
    u=a;v=z-42
   }
   if(!fits(u,v,r,b)){
    const old=u,before=v
    for(let j=0;j<200&&!fits(u,v,r,b);j++){
     const rad=Math.sqrt(j+1)*10,angle=j*2.4
     u=old+cos(angle)*rad;v=before+sin(angle)*rad
    }
   }
   if(!fits(u,v,r,b))continue
   obstacles.push([u,v,r,b]);labels.push({d,i,u,v,r,b,region,crew})
  }
  pins=[]
  const rows=markers(true)
  for(const row of rows){
   const {q}=row,a=X(q.x),z=Y(q.z),r=level?12:10.8
   if(a<x||a>x+w||z<y||z>y+h)continue
   let u=a,v=z
   for(let j=0;j<184&&!fits(u,v,r+1,r+1);j++){
    const rad=Math.sqrt(j+1)*7.5,angle=j*2.4
    u=a+cos(angle)*rad;v=z+sin(angle)*rad
   }
   if(!fits(u,v,r+1,r+1))continue
   obstacles.push([u,v,r+1,r+1]);pins.push({u,v,r,row})
   if(abs(a-u)+abs(z-v)>1)leaders.push([a,z,u,v])
  }
  return cache={id,labels,leaders,rows}
 }

 function draw(x,y,w,h,big=false){
  const p=g.player,cenX=big?cx:p.x,cenZ=big?cz:p.z
  const S=big?min(w-70,h-66)*scales[level]/2480:w/(g.flight?820:g.car?362:248)
  const mx=x+w/2,my=y+h/2-(big&&!level?15:0)
  const X=k=>mx+(k-cenX)*S,Y=k=>my+(k-cenZ)*S
  const inside=(u,v,a=4)=>u>x+a&&u<x+w-a&&v>y+a&&v<y+h-a
  const dest=target()
  let hint=null
  c.save();box(x,y,w,h,sea,big?16:15);c.clip()
  atlas??=basemap(g.city)
  // Crop at the source; drawing a 3072-wide image upscaled behind the HUD is
  // much more expensive on Retina than sampling the visible map rectangle.
  c.drawImage(atlas,1536+cenX+(x-mx)/S,1536+cenZ+(y-my)/S,w/S,h/S,x,y,w,h)
  if(big){
   zone(x,y,w,h,(u,v)=>{
    let moved=false
    tools.drag((a,b)=>{
     if(g.menu!=='map'||!moved&&hypot(a-u,b-v)<4)return
     moved=true
     cx=clamp(cenX+(u-a)/S,-1380,1380)
     cz=clamp(cenZ+(v-b)/S,-1380,1380)
     selected=pick({x:cx,z:cz});display=null;index=-1
    },()=>{
     if(g.menu!=='map'||moved)return
     const a=clamp((u-mx)/S+cenX,-1380,1380),b=clamp((v-my)/S+cenZ,-1380,1380)
     set({x:a,z:b,name:districtAt(a,b).name+' pin'})
    })
   })
   if(layer)territory(X,Y,S,x,y,w,h)
   for(let i=0;i<2;i++){
    const wide=(w-2440*S)/2
    if(!level&&!cx&&!cz&&wide>104){
     const m=i?x+w-wide/2:x+wide/2
     c.save();c.translate(m,y+h*.5);c.rotate(-PI/2)
     caps(i?'East channel':'Luma Sound',0,0,'#89b6cb',11,'center')
     c.restore()
    }
   }
  }
  if(g.stars&&g.last){
   const a=X(g.last.x),b=Y(g.last.z)
   dot(a,b,g.radius*S,'#fc704040')
   c.setLineDash([5,4]);halo(a,b,g.radius*S,g.colorblind?'#ffaf42':coral,1.8);c.setLineDash([])
  }
  const routeColor=g.colorblind?'#ffed64':mint
  if(dest){
   const points=(g.flight||g.swim||g.car?.type==='boat'||g.car?.type==='airboat'||g.inside&&distance(p,dest)<30?[p,dest]:route(p,dest)).map(q=>[X(q.x),Y(q.z)])
   c.lineJoin='round';c.lineCap='round'
   path(points,ink,big?6.8:6);path(points,routeColor,big?3.6:3.4)
  }
  if(big){
   const {labels,leaders}=arrange(x,y,w,h,X,Y,S,dest)
   if(!level&&!cx&&!cz){
    // Sunwash is a narrow sliver between the Keys and the downtown grid.
    // Point to the boardwalk instead of obscuring its dense frontages.
    const beach=labels.find(o=>o.i===1)
    if(beach){
     const a=X(-448),b=Y(411)
     path([[a,b],[beach.u,beach.v]],selected===1?mint:paper,1.4)
     dot(a,b,2.7,selected===1?mint:paper)
    }
   }
   for(const [a,b,u,v] of leaders){
    path([[a,b],[u,v]],'#deeff2a8',1.05);dot(a,b,1.7,paper)
   }
   for(const {i,d,u,v,r,b,region,crew} of labels){
    const hot=zone(u-r,v-b,r*2,b*2,()=>focus(i)),active=hot||selected===i
    const fg=active?ink:paper
    box(u-r,v-b,r*2,b*2,active?mint:ink,6)
    stroke(u-r,v-b,r*2,b*2,active?mint:'#496374',6)
    fit(d.name,u,v-(crew?8:0),r*2-10,12,fg,750,'center')
    if(crew)fit(owner(region).name,u,v+8,r*2-8,11,active?ink:tint(region),700,'center')
   }
   for(const {u,v,row,r} of pins){
    const q=row.q,hot=zone(u-r,v-r,r*2,r*2,()=>set(q))
    if(hot)hint=q
    const current=display&&dotRoute(display,q)
    pin(u,v,row,r,hot,hot||current)
   }
   if((level||cx||cz)&&!display){
    for(const s of [-1,1])for(const f of [0,1]){
     const pts=[[s*6,0],[s*12,0]].map(([a,b])=>f?[mx+b,my+a]:[mx+a,my+b])
     path(pts,ink,3.2);path(pts,paper,1.5)
    }
   }
  }else{
   const nearby=[]
   for(const row of markers(false)){
    const q=row.q,u=X(q.x),v=Y(q.z)
    if(!inside(u,v,9)||hypot(u-mx,v-my)<18||u>x+w-39&&v<y+38)continue
    if(nearby.some(([a,b])=>hypot(a-u,b-v)<18))continue
    nearby.push([u,v]);pin(u,v,row,8.6,false,false)
   }
  }
  if(g.job?.racer)dot(X(g.job.racer.x),Y(g.job.racer.z),4.2,'#e1a0ff')
  if(g.stars)for(const o of [...g.cars,...g.people])if(o.active&&(o.cop||o.role==='cop')){
   const u=X(o.x),v=Y(o.z)
   if(inside(u,v))box(u-3,v-3,6,6,g.t%.6<.3?'#ffe684':'#97c2ff',1)
  }
  for(const o of g.people)if(o.team&&o.hp>0&&o.active){
   const u=X(o.x),v=Y(o.z)
   if(inside(u,v))path([[u,v-4.5],[u-4,v+3],[u+4,v+3]],g.colorblind?'#ffaad9':coral)
  }
  if(dest){
   const u=X(dest.x),v=Y(dest.z)
   dot(u,v,7,ink);dot(u,v,4.6,routeColor);dot(u,v,2,ink)
  }
  if(inside(X(p.x),Y(p.z),-9))player(X(p.x),Y(p.z),big)
  if(!big){
   dot(x+w-17,y+17,10,ink);txt('N',x+w-17,y+17,10,paper,800,'center')
  }else{
   const ox=x+w-33,oy=y+34
   dot(ox,oy,22,ink);halo(ox,oy,21.5,'#455c72')
   txt('N',ox,oy-10,10,paper,800,'center')
   path([[ox,oy-3],[ox-6,oy+11],[ox,oy+8],[ox+6,oy+11]],mint)
   const unit=[500,250,100,50,25,10].find(t=>t*S<=60)||10,a=x+w-118,b=y+h-29
   box(a-5,b-14,109,28,ink,8)
   path([[a+5,b-3],[a+5,b+3],[a+5+unit*S,b+3],[a+5+unit*S,b-3]],paper,1.6)
   txt(unit+' m',a+96,b+1,11,paper,700,'right')
  }
  c.restore()
  if(big)stroke(x,y,w,h,'#2d455a',16)
  return hint
 }
 function chip(x,y,w,h,name,glyph,on,fn){
  const over=hit(x,y,w,h,fn),bg=over?paper:on?mint:card,col=over||on?ink:paper
  box(x,y,w,h,bg,10)
  if(glyph)icon(glyph,x+17,y+h/2,16,col)
  fit(name,x+w*.5+(glyph?10:0),y+h*.5,w-(glyph?33:11),14,col,700,'center')
 }
 function legend(W,H,margin){
  const entries=layer?factions.map((a,i)=>[a.name,'gang',g.colorblind?crewColors[i]:a.color]):
   [[],[['Jobs','job'],['Afterlight','afterlight'],['Races','race'],['Delivery','delivery'],['Events','info'],['Completed','check']],
   [['Bank','bank'],['Supply','gear'],['Style','clothes'],['Meals','food'],['Garage','garage'],['Police','police'],['Clinic','cross'],['Pier','wheel']],
   [['Home','home'],['For sale','property']], [['Dealer','car'],['Boat','boat'],['Plane','plane'],['Helicopter','heli']],
   [['Hideout','hideout'],['Cleared','check']]][filter]
  const tags=entries.length?entries:[['Job','job',tone(1)],['Bank','bank',tone(2)],['Shop','shop',tone(2)],['Home','home',tone(3)],['Vehicle','car',tone(4)],['Hideout','hideout',tone(5)]]
  const y=H-29
  const space=W-2*margin-320,ideal=tags.map(([s])=>s.length*7.4+38),ratio=min(1,space/ideal.reduce((a,b)=>a+b,0))
  let x=margin
  tags.forEach(([s,k,col],i)=>{
   const step=ideal[i]*ratio
   icon(k,x+8,y,15,col||tone(filter))
   fit(s,x+22,y,step-26,13,muted,620)
   x+=step
  })
  txt('WASD   Pan       [ ]   Browse       E   Place pin',W-margin,y,13,muted,650,'right')
 }
 function page(W,H,back){
  const margin=round(clamp(H*.034,20,36)),gap=18,sw=round(clamp(W*.24,284,376)),sx=W-margin-sw
  const top=round(clamp(H*.103,65,90)),w=sx-gap-margin,h=H-top-57
  const mid=round(top*.491),compact=W<1140
  box(0,0,W,H,ink)
  icon('map',margin+16,mid,31,mint)
  txt('State map',margin+43,mid,compact?23:28,paper,850)
  const begin=margin+(compact?176:218),right=W-margin,tw=compact?113:134,bw=compact?84:101
  const end=right-tw-bw-24
  const available=min(705,end-begin)
  const weights=[.123,.142,.165,.181,.21,.179]
  let x=begin
  for(const [i,[label,symbol]] of kinds.entries()){
   const size=(available-30)*weights[i]
   chip(x,mid-18,size,36,label,symbol,i===filter,()=>filterBy(i));x+=size+6
  }
  chip(right-tw-bw-12,mid-18,tw,36,'Territory','layers',layer,()=>layer=!layer)
  chip(right-bw,mid-18,bw,36,'Back','left',false,back)
  const hint=draw(margin,top,w,h,true)
  const y=top+h-47
  for(const [offset,size,label,glyph,fn] of [[0,34,null,'minus',()=>zoom(-1)],[38,34,null,'plus',()=>zoom(1)],[76,74,'Center',null,()=>key('KeyC')],[154,45,'Fit',null,reset]]){
   const u=margin+14+offset,over=hit(u,y,size,34,fn)
   box(u,y,size,34,over?mint:ink,8)
   if(label)txt(label,u+size/2,y+17,13,over?ink:paper,700,'center')
   else icon(glyph,u+size/2,y+17,17,over?ink:paper)
  }
  // Explicit previous/next controls put precise address selection within
  // reach of a controller, independent of the layout of the map symbols.
  const note=hint||display,stripWidth=min(w-361,392),l=margin+max(224,(w-stripWidth)/2),b=top+h-30
  box(l,b-17,stripWidth,34,ink,9)
  for(const dir of [-1,1]){
   const at=dir<0?l:l+stripWidth-34,hot=hit(at,b-17,34,34,()=>browse(dir))
   if(hot)box(at,b-17,34,34,mint,8)
   icon(dir<0?'left':'right',at+17,b,17,hot?ink:mint)
  }
  const hot=hit(l+35,b-17,stripWidth-70,34,()=>display?set(display):browse(1))
  if(hot)box(l+35,b-17,stripWidth-70,34,mint,8)
  if(note){
   icon('pin',l+49,b,15,hot?ink:mint)
   fit(note.name||note.label||districtAt(note.x,note.z).name,l+62,b,stripWidth-165,13,hot?ink:paper,700)
   txt(units(distance(g.player,note)),l+stripWidth-45,b,12,hot?ink:mint,700,'right')
  }else txt(cache.rows.length?'Browse markers':'No markers',l+stripWidth/2,b,13,hot?ink:muted,650,'center')
  box(sx,top,sw,h,panel,16);stroke(sx,top,sw,h,'#263b51',16)
  const left=sx+14,width=sw-28,head=clamp(h*.09,42,53),foot=clamp(h*.263,135,168)
  const step=(h-head-foot)/districts.length
  caps('Districts',left+6,top+head*.5,mint,11)
  const here=pick(g.player)
  txt(layer?'Crew':'Distance',left+width-7,top+head*.5,12,muted,600,'right')
  for(const [i,d] of districts.entries()){
   const v=top+head+i*step,cy=v+step/2,n=i===selected,region=indexByDistrict[i]
   const over=hit(left,v+1,width,step-2,()=>focus(i))
   if(n||over)box(left,v+1,width,step-2,over?'#2b475f':'#1c414b',8)
   if(n)box(left,v+8,3,step-16,mint,2)
   if(i===here)icon('locate',left+21,cy,16,mint)
   else txt(pad(i+1),left+21,cy,12,n?mint:muted,700,'center')
   fit(d.name,left+42,cy,width-(layer?131:113),step<40?14:15,n?mint:paper,700)
   if(layer){
    const text=region>=0?owner(region).name:'Free'
    fit(text,left+width-8,cy,78,12,region>=0?tint(region):muted,650,'right')
   }else txt(units(distance(g.player,d)),left+width-8,cy,12,n?mint:muted,650,'right')
  }
  const start=top+h-foot
  box(left,start+6,width,1,'#304458')
  const small=foot<150,buttonH=small?36:43
  const tty=top+h-buttonH-14,ty=tty-buttonH-8,guide=g.guide?.step
  const v=round((start+6+ty)/2),dest=target()
  const err=feedback&&timer>now(),label=err?feedback:filter===5&&!cache.rows.length?'Explore crew territory to find hideouts':dest?.label||g.waypoint?.label||'Choose a destination'
  icon('pin',left+10,v,17,err?sun:mint)
  fit(label,left+25,v,width-32,13,err?sun:muted,650)
  if(guide===6)btn(left,ty,width,buttonH,'Set route to Lio',()=>{
   const o=g.crew.people[0];set({x:o.n.x,z:o.n.z,name:o.name,contact:0})
  },'',true,false,'pin')
  else if(guide===7)btn(left,ty,width,buttonH,'Open Jobs',()=>g.panel('jobs'),'',true,false,'job')
  else btn(left,ty,width,buttonH,'Fast travel',travel,'F',true,false,'compass')
  const leftW=round(width*.55)
  chip(left,tty,leftW,buttonH,'Set waypoint',null,false,()=>set(display||districts[selected]))
  chip(left+leftW+7,tty,width-leftW-7,buttonH,'Clear route',null,false,()=>{g.waypoint=null;display=null;feedback='';index=-1})
  legend(W,H,margin)
 }
 return {draw,page,key,zoom,reset}
}
