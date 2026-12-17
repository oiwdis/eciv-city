// Appended to the entry point ONLY by lineup.cjs, in a temporary directory.
// A fixed game clock makes the motion comparable on slow capture machines.
// The car accelerates from rest via ordinary keyboard events. We predict the
// braking-free distance to determine where to stand, never set impact speed.
let lineup
const targetHz=120
const frameStep=1/targetHz
const film=document.createElement('canvas'),plate=film.getContext('2d')
film.width=1280;film.height=720
const rounded=x=>Math.round(1000*x)/1000
function stage(kmh){
 const c=g.cars[0],n=g.people[1],x=-399.75,z=78
 for(const car of g.cars){car.active=false;car.model.visible=false}
 for(const actor of g.people){actor.active=false;actor.retry=Infinity;actor.model.visible=false;g.ragdolls.clear(actor)}
 g.auto.reset(c);g.clearHeat()
 let distance=0,v=0,ticks=0
 while(v*3.6<kmh){
  const dv=frameStep*(53*.31-.0032*v*v)
  if((v+dv*.5)*3.6>kmh)break
  v+=dv;distance+=v*frameStep;ticks++
 }
 const start=z+distance+c.model.userData.parts.L+.245-.5*v*frameStep
 Object.assign(g,{menu:'',t:6,grade:2,car:c,weather:0,forecast:0,hour:15.51,wet:0,change:12000,cut:0,yaw:0,blood:false,disturbance:null})
 Object.assign(c,{x,z:start,y:0,active:true,yaw:0,side:0,speed:0,damage:0,hit:0,traffic:false,alarm:0,air:0,driver:false,locked:false,steer:0,lean:0})
 Object.assign(g.player,{x,z:start,y:0,yaw:0,vx:0,vz:0,dy:0,speed:0})
 // Anchor the bystander for repeatable geometry even when the new ambient schedule would flee.
 Object.assign(n,{home:{x:x+.22,z,yaw:-1.26},x:x+.22,z,y:0,active:true,yaw:-1.26,hp:75,down:0,hit:0,panic:0,dead:0,guest:true,behavior:'idle',speed:0,recoverAt:0,driver:false,course:null,threat:null})
 g.resize()
 for(let i=0;i<24;i++)logic(frameStep)
 lineup={c,n,x,z,kmh,ticks,count:0,peak:0,minY:100,flight:0,step:0,focus:z+1.38,height:.92,distance:7.4,closest:Infinity,lead:max(0,102-ticks),measure:[]}
 for(let i=0;i<10;i++)view(false)
 return {ticks,start}
}
function roll(){
 const a=lineup,{n,c}=a
 const from=c.z
 logic(frameStep)
 const s=g.ragdolls.state(n),hip=n.model.userData.rig.hips.getWorldPosition(new V())
 a.step++
 if(s){
  if(!a.count){
   a.kph=(from-c.z)*3.6/frameStep
   a.onset=a.step
   a.skeleton=s.parts
   a.contactX=n.x-c.x
   a.damage=c.damage
   a.input=keys.has('KeyW')
  }
  a.count++
  a.peak=max(a.peak,hip.y)
  if(hip.y>1.1)a.flight++
  a.minY=min(a.minY,hip.y)
  a.forward=max(a.forward||0,a.z-hip.z)
  a.lateral=max(a.lateral||0,abs(a.x-hip.x))
  if(abs(hip.z-c.z)<c.model.userData.parts.L-.22&&abs(hip.x-c.x)<.75)
   a.closest=min(a.closest,hip.y)
  a.down=s.dead
  a.measure.push([rounded(a.count*frameStep),rounded(c.z),rounded(hip.x),rounded(hip.y),rounded(hip.z)])
 }
 if(a.count&&!s)a.recovered=true
 const d=clamp((c.z-n.z)*.29,-1,1.48)
 const y=clamp(hip.y*.69+.35,.64,2.32)
 const delta=clamp(hypot(c.z-n.z,c.x-n.x)/14)
 a.focus=mix(a.focus,n.z+d,frameStep*14)
 a.height=mix(a.height,y,frameStep*5)
 a.distance=mix(a.distance,6.65+delta*1.72+max(y-.9,0)*.83,frameStep*3)
}
function view(record=true){
 const a=lineup,{n,c,focus,height,distance}=a
 const x=a.x+.45*(n.x-a.x)
 camera.position.set(x+distance,height+1.02,focus-2.8)
 camera.lookAt(x,height,focus)
 camera.fov=38
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld(true)
 render()
 if(!record)return
 const display=document.getElementById('display')||canvas
 plate.drawImage(display,0,0,1280,720)
 const text=(s,x,y,size,color,weight=600)=>{
  plate.font=weight+' '+size+'px Arial, sans-serif';plate.fillStyle=color;plate.fillText(s,x,y)
 }
 plate.fillStyle='rgba(6,20,28,.88)'
 plate.beginPath();plate.roundRect(32,32,256,82,11);plate.fill()
 text('ECIV CITY    /    CONTACT TEST',50,57,13,'#6FE5D4',800)
 text((a.kph||a.kmh).toFixed(0)+' km/h',50,94,31,'#fff9e6',800)
 text(a.slow?'0.25× SPEED':'REAL TIME',179,91,14,'#FFE4AB',700)
 return film.toDataURL('image/jpeg',.935).split(',')[1]
}
function next(frames,capture){
 const a=lineup
 // Start with the last approach, then slow down for the impact. No simulation
 // state or animation is interpolated for the quarter-speed review.
 a.slow=a.step>=a.ticks-10&&a.step<a.ticks+143
 for(let i=0;i<frames;i++)roll()
 return {frame:capture?view():null,hit:a.count>0,time:a.step,slow:a.step>=a.ticks-10&&a.step<a.ticks+143}
}
function results(){
 const a=lineup
 return {kmh:a.kmh,measured:rounded(a.kph),step:a.onset,ticks:a.ticks,parts:a.skeleton,driverInput:a.input,
  minHip:rounded(a.minY),peakHip:rounded(a.peak),maxForward:rounded(a.forward),maxLateral:rounded(a.lateral),
  damage:rounded(a.damage),closestOverCar:Number.isFinite(a.closest)?rounded(a.closest):null,
  recovered:!!a.recovered,dead:!!a.down,trajectory:a.measure}
}
function idle(){for(let i=0;i<4;i++)logic(frameStep);return {frame:view()}}
window.lineupLab={stage,next,results,idle}
