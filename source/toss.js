import * as T from './three.module.min.js'
// Small reusable rubber balls. Sweep each short step rather than sampling
// positions, so the ball cannot cross thin room dividers between frames.
const V=T.Vector3
export function makeToss(g){
 let pool,head=0,next=0
 const dir=new V(),step=new V(),point=new V()
 function release(){
  if(g.t<next||g.car||g.entry||g.ride||g.travel||g.rest||g.death||g.menu||g.wheel||g.loot)return
  next=g.t+.86
  if(!pool){
   const geometry=new T.SphereGeometry(.073,12,8)
   const rubber=new T.MeshStandardMaterial({color:0xff842b,roughness:.71})
   pool=Array.from({length:5},()=>{
    const mesh=new T.Mesh(geometry,rubber)
    mesh.castShadow=true;mesh.visible=false
    g.scene.add(mesh)
    return {mesh,v:new V(),ttl:0}
   })
  }
  const b=pool[head++%pool.length],p=g.player
  b.mesh.visible=true;b.ttl=3.9;b.delay=.155;b.room=g.inside
  g.camera.getWorldDirection(dir)
  b.v.copy(dir).multiplyScalar(13.6);b.v.y+=1.58
  b.mesh.position.set(p.x,p.y+1.33,p.z)
  g.action='punch';g.actionTime=.39;g.sound.fx('punch',.42)
 }
 function update(dt){
  if(!pool)return
  for(const b of pool){
   if(b.ttl<=0)continue
   const p=b.mesh.position
   b.ttl-=dt
   if(b.ttl<=0||b.room!==g.inside){b.mesh.visible=false;b.ttl=0;continue}
   if(b.delay>0){
    b.delay-=dt
    const hand=g.player.model.userData.rig.limbs[1].hand
    hand.getWorldPosition(point);p.copy(point)
    if(b.delay<=0){
     p.y=g.player.y+1.36
     p.x=g.player.x+Math.cos(g.yaw)*.18
     p.z=g.player.z-Math.sin(g.yaw)*.18
    }
    continue
   }
   const y=(b.room?.a.y||0)+.081
   if(p.y<=y+.001&&b.v.lengthSq()<.26)continue
   b.v.y-=12*dt
   step.copy(b.v).multiplyScalar(dt)
   const length=step.length()
   if(length<.0001)continue
   dir.copy(step).normalize()
   const hit=g.strike.trace(p,dir,length+.069)
   if(hit&&hit.distance<length+.069){
    const contact=hit.contact||hit
    if(contact.pane){
     g.damage.hit(contact,true);g.crime(.38);b.v.multiplyScalar(.39)
    }else if(contact.normal)b.v.reflect(contact.normal).multiplyScalar(.48)
    else b.v.multiplyScalar(-.42)
   }
   p.addScaledVector(b.v,dt)
   if(p.y<y){p.y=y;b.v.y=Math.abs(b.v.y)*.39;b.v.x*=.72;b.v.z*=.72}
  }
 }
 return {release,update}
}
