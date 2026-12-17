// QA only. This controller reads telemetry and requests actual keyboard presses
// via Playwright. It has no reference to the engine, simulation clock or DOM.
const {PI,sin,cos,atan2,hypot,sqrt,max,min,abs}=Math
const angle=v=>atan2(sin(v),cos(v))
export const routes={
 beach:[[-37,100],[-400,100]],
 keys:[[-29,-300],[-900,-300]],
 suburbs:[[34,-300],[800,-300]],
 rough:[[39,300],[800,300]],
 country:[[0,-37],[0,-900]],
 airport:[[0,-37],[0,-900],[800,-900]],
 swamp:[[300,26],[300,900],[-300,900]],
 port:[[300,26],[300,900],[700,900]],
 loop:[[0,-900],[900,-900],[900,900],[-900,900],[-900,-900],[0,-900]]
}
export function course(id){
 const points=routes[id].slice()
 if(id!=='loop')points.push(...points.slice(0,-1).reverse())
 const legs=points.slice(1).map(([x,z],i)=>{
  const [u,v]=points[i]
  return {x,z,u,v,yaw:atan2(u-x,v-z),length:hypot(u-x,v-z)}
 })
 for(let i=0;i<legs.length;i++){
  const q=legs[i],h=legs[i+1]
  q.back=!!h&&abs(angle(q.yaw-h.yaw))>2.9
  q.sign=h?q.back?1:Math.sign(angle(h.yaw-q.yaw)):0
  q.radius=h?q.back?0:5.34:0
  q.target=h?q.back?5.95:8.55:0
 }
 return legs
}
export function runner(legs,maxSpeed=Infinity){
 let index=0,bend=0,best=Infinity,lastProgress=0,mode='straight'
 const passes=[]
 const get=(d)=>{
  const {x,z,v,yaw,steer,clock}=d
  const q=legs[index],s=sin(q.yaw),t=cos(q.yaw)
  const remaining=(x-q.x)*s+(z-q.z)*t
  const offset=(x-q.x)*t-(z-q.z)*s
  const distance=hypot(x-q.x,z-q.z)
  const radius=q.radius+q.target*.171
  const travel=legs.slice(0,index).reduce((s,q)=>s+q.length,0)+q.length-remaining
  if(best>remaining+1.4||!lastProgress){best=remaining;lastProgress=clock}
  const speed=max(0,v)
  const omega=1.91*min(1,speed/6)/(1+speed*.019)
  const predict=steer*omega*.106
  if(!bend&&q.sign&&remaining<radius){
   bend=q.sign
   mode=q.back?'uturn':'corner'
  }
  if(bend){
   const err=angle(legs[index+1].yaw-yaw)
   const delta=err*bend< -2.5?2*PI+err*bend:err*bend
   if(delta+predict*bend<.022){
    passes.push({index,x,z,gap:distance})
    index++
    bend=0;mode='straight';best=Infinity;lastProgress=clock
    return get(d)
   }
  }
  const done=!q.sign&&(remaining<2.6&&abs(v)<1.12||remaining<-.4&&v<3)
  const desired=q.back?3.58*min(1,max(0,(49-remaining)/27)):0
  const aim=q.yaw+atan2(offset-desired,max(6,speed*.45))
  let target=max(q.target,sqrt(q.target**2+max(0,remaining-radius-1.34-speed*.08)*42))
  if(bend)target=q.target
  else if(abs(angle(aim-yaw))>.73)target=min(target,9.1)
  else if(abs(offset)>5.7)target=min(target,18)
  target=min(target,maxSpeed)
  // The optional second tour keeps the live fleet and yields to crossing
  // traffic. Compare the time to clear the crossing to the approach time.
  let yielding=false
  if(d.cross?.length&&!bend&&remaining>11){
   for(const [dx,dz,vx,vz,turn] of d.cross){
    const ahead=-dx*s-dz*t, side=dx*t-dz*s+offset
    if(ahead<3.4||ahead>min(remaining+4,85))continue
    const across=vx*t-vz*s, same=-vx*s-vz*t
    const limit=turn?6.4:5.5
    if(abs(across)<1.5){
     if(abs(side)>2.28||same< -2.5)continue
     const follow=sqrt(max(0,same)**2+37*max(0,ahead-7.7))
     if(follow<target)target=follow,yielding=true
     continue
    }
    if(side*across>0&&abs(side)>limit)continue
    const clear=(limit-Math.sign(across)*side)/abs(across)
    const reach=(ahead-5.1)/max(3,min(target+1,speed+7))
    if(clear<reach-.13||clear>reach+2*limit/abs(across)+.46)continue
    const safe=sqrt(38*max(0,ahead-7.3))
    if(safe<target)target=safe,yielding=true
   }
  }
  const err=angle(aim-yaw)+predict
  const stop=!q.sign&&remaining<1.36
  const w=!done&&!stop&&v<(bend||target<=10?target-.17:target-.59)
  const brake=!w&&!done&&v>(stop?.37:target+(bend?.36:.52))
  const sign=bend||Math.sign(err)*(abs(err)>(speed>42?.009:.018))
  const keys=done?[]:[w?'w':brake?'s':null,sign>0?'a':sign<0?'d':null].filter(Boolean)
  return {keys,index,done,mode,passes,travel,remaining,offset,err,distance,target,yielding,stuck:clock-lastProgress>(d.cross?.length?13:7)}
 }
 return get
}
