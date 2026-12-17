const pool=[]
window.burst={
 state(){return {menu:g.menu,t:g.t,item:g.weapon,aim:g.aim}},
 set(){
  const p=g.player,fab=g.city.fabric
  Object.assign(p,{x:-400.5,z:74.64,y:0,yaw:-Math.PI/2})
  g.yaw=p.yaw;g.pitch=-.12;g.snap=true
  cameraUpdate(.05,true)
  for(const face of fab.faces){
   if(!face.block||Math.hypot(p.x-face.x,p.z-face.z)>60||face.w<4)continue
   for(let i=0;i<face.n;i++)for(let j=0;j<face.ny;j++){
    const q=fab.pane(face,i,j,false),c=q.center,d=Math.hypot(p.x-c.x,c.y,p.z-c.z)
    if(!q.broken&&d<53)pool.push({face,i,j,d})
   }
  }
  pool.sort((a,b)=>a.d-b.d)
  return {grade:g.grade,scale:g.scale,panes:pool.length,ms:8000,extraBreaksPerSecond:20}
 },
 measure(duration){
  return new Promise(resolve=>{
   let index=0,broken=0,peak=0,simulating=0,rims=0,focus=true,triggerCount=0,prev=g.lastShot
   const times=[],begin=g.t
   let paused=0,movingFrames=0
   function measure(t){
    times.push(t)
    if(document.hidden||!document.hasFocus())focus=false
    if(prev!==g.lastShot){triggerCount++;prev=g.lastShot}
    const elapsed=t-times[0],target=Math.ceil(elapsed/50)
    while(broken<target&&index<pool.length){
     const {face,i,j}=pool[index++],pane=g.city.fabric.pane(face,i,j)
     if(pane.broken)continue
     const h={pane,material:'glass',point:pane.center,normal:pane.normal}
     g.damage.hit(h,false,2)
     if(!pane.broken)g.damage.hit(h,false,2)
     if(pane.broken)broken++
    }
    const n=g.damage.stats()
    if(g.menu)paused++
    if(n.simulating>0)movingFrames++
    peak=Math.max(peak,n.shards);simulating=Math.max(simulating,n.simulating);rims=Math.max(rims,n.rims)
    if(elapsed>=duration)resolve({paused,movingFrames,seconds:g.t-begin,focus,broken,peak,simulating,rims,triggerCount,times,stars:g.stars,actors:g.people.filter(a=>a.active).length})
    else requestAnimationFrame(measure)
   }
   requestAnimationFrame(measure)
  })
 }
}
