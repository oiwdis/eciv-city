// Excluded from the door walk and from the game. Prepare an independent starting
// position for each activity. Goals, rewards and purchases still require play.
window.route.stage=([x,z,yaw=0,vehicle,offset=2.1])=>{
 if(g.job)throw Error('an unfinished mission cannot be skipped')
 if(g.inside||g.entry||g.ride||g.car)throw Error('leave the active area or car first')
 g.clearHeat()
 for(const c of g.cars)if(c.traffic)c.active=false
 if(vehicle){
  const c=g.special(vehicle,x,z,yaw,0x348b76)
  if(vehicle==='cruiser')c.cop=true
  x+=offset*Math.cos(yaw);z-=offset*Math.sin(yaw)
 }
 Object.assign(g.player,{x,z,yaw,y:0,dy:0,speed:0,vx:0,vz:0})
 g.yaw=yaw;g.pitch=.109
 cameraUpdate(.02,true)
 return waitInput(6,true)
}
window.route.glass=()=>{
 const b=g.city.fabric.buildings.find(b=>b.hero==='beach')
 const {x,z}=b.world(4.2,b.d*.5+1.31)
 route.stage([x,z,b.yaw])
 return b.id
}
window.route.shards=()=>g.damage.stats().shards
window.route.cabin=()=>g.ride?.cabin
window.route.height=()=>g.player.y
window.route.police=()=>[g.cars.filter(c=>c.cop&&c.active).length,g.people.filter(n=>n.active&&n.role==='cop').length,g.cars.some(c=>c.active&&c.block)]
// Each legacy route begins at the first playable scene. Bring the real contact
// to that fixture for the offer, then return them to their usual location.
// The test must still set the route, interact and accept through the game.
let hostFixture=null
window.route.meet=id=>{
 if(g.job||g.car||hostFixture)throw Error('Not ready for a new job')
 const {n,name}=g.crew.people[id],p=g.player
 if(!n.active||n.hp<=0)throw Error('Contact unavailable '+name)
 for(let i=0;i<16;i++){
  const a=Math.PI*.5+i*Math.PI/8
  const x=p.x-2.42*Math.sin(a),z=p.z-2.42*Math.cos(a)
  if(!onLand(x,z)||g.solid(x,z,.35)||!g.los(p,{x,z}))continue
  if(g.people.some(m=>m!==n&&m.active&&Math.hypot(m.x-x,m.z-z)<.75))continue
  if([.2,.4,.6,.8,1].some(t=>occupied(g,p.x+t*(x-p.x),p.z+t*(z-p.z))))continue
  hostFixture={n,home:n.home,x:n.x,z:n.z,yaw:n.yaw}
  n.home={x,z,yaw:a+Math.PI}
  Object.assign(n,n.home)
  return name
 }
 throw Error('No open meeting spot for '+name)
}
window.route.contact=()=>g.waypoint?.contact
window.route.endMeeting=id=>{
 if(!hostFixture||hostFixture.n.contactId!==id||g.job?.id!==id||!g.job.assigned)throw Error('Offer was not accepted')
 const {n,...pose}=hostFixture
 Object.assign(n,pose)
 hostFixture=null
}
window.route.receipt=()=>g.receipt&&[g.receipt.id,g.receipt.amount,g.receipt.rating]
window.route.monitoredShop=()=>{
 const candidates=route.doors().filter(d=>d.kind==='shop'&&!g.city.fabric.buildings[d.id]?.branch)
 return candidates.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0]
}
window.route.observed=()=>!!g.banks.witness(g.player)

