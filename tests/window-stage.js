const reel=document.createElement('canvas')
const rw=1280,rh=738
reel.width=rw;reel.height=rh
const rt=reel.getContext('2d',{alpha:false})
let recording,stream,mic,track,lastAt=0,data=[],frames=0,attached=false
const connect=AudioNode.prototype.connect
AudioNode.prototype.connect=function(...args){
 const output=connect.apply(this,args)
 if(args[0]===this.context.destination&&!attached){
  mic=this.context.createMediaStreamDestination()
  connect.call(this,mic)
  attached=true
 }
 return output
}
function capture(now){
 if(!recording||recording.state!=='recording')return
 if(now-lastAt<1000/30-1.2)return
 lastAt=now
 rt.drawImage(document.getElementById('display')||canvas,0,0,rw,rh)
 rt.drawImage(hud,0,0,rw,rh)
 track.requestFrame()
 frames++
}
function startClip(){
 if(!sound.c)sound.start()
 if(!mic)throw Error('Missing audio send')
 data=[];frames=0
 const chunk=reel.captureStream(0)
 track=chunk.getVideoTracks()[0]
 stream=new MediaStream([track,...mic.stream.getAudioTracks()])
 const mimeType=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus'].find(s=>MediaRecorder.isTypeSupported(s))
 recording=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:16000000,audioBitsPerSecond:144000})
 recording.ondataavailable=e=>{if(e.data.size)data.push(e.data)}
 recording.start(500)
 return {audio:sound.c.state,mimeType}
}
async function stopClip(){
 const done=new Promise(r=>recording.onstop=r)
 recording.stop();await done
 track.stop()
 const reader=new FileReader()
 const wait=new Promise(r=>reader.onloadend=r)
 reader.readAsDataURL(new Blob(data,{type:'video/webm'}))
 await wait
 return {frames,bytes:reader.result.split(',')[1]}
}

// Test-only initial conditions. No controls, outcomes or simulation steps are replaced.
function seat(x,z,yaw=0,pitch=.13){
 Object.assign(g.player,{x,z,yaw,y:0,dy:0,speed:0,vx:0,vz:0})
 g.yaw=yaw;g.pitch=pitch;g.snap=true
}
function stage(tag,i=0){
 const p=g.player,east=-Math.PI/2,west=-east
 g.actions.cancel();g.space.cancel();g.crew.finishIntro(true);g.clearHeat();g.clearTeam();g.ragdolls.clear(p)
 g.banks.cancel();g.menu='';g.entry=g.car=g.job=g.death=g.waypoint=g.inbox=g.subtitle=g.loot=null;g.msgUntil=0;g.hp=g.armor=100;g.weapon=0;g.clips[2]=12;g.lastShot=-100;g.danger=-100;g.aim=g.fire=g.tap=false;g.keys.clear();g.hour=15.45;g.change=g.t+500
 g.shake=g.bust=g.fade=g.hitTime=g.actionTime=g.delay=g.reload=g.cut=0;g.blood=false
 for(const c of g.cars)if(c.pool||c.traffic||c.cop||c.purpose==='job'||c.type!=='boat'&&(c.x< -380||Math.abs(c.x)<8))c.active=false
 for(const n of g.people){g.ragdolls.clear(n);Object.assign(n,{active:false,pool:false,beat:false,retry:1e8})}
 Object.assign(p,{base:0,roomBound:false})
 const b=g.city.fabric.buildings.find(b=>b.id===26)
 if(tag==='outside')seat(-388.91,244.635,east,.016)
 if(tag==='inside'||tag==='upper'){
  g.space.enter(b.doors[0])
  if(tag==='upper'){
   g.inside=g.space.load(b,1)
   seat(-384.2,76.48,west,.12);p.y=p.base=g.inside.a.y
  }else{
   seat(-382.6,70.72,west,.028)
   Object.assign(g.people[4],{x:-391,z:70.02,y:0,active:true,hp:100,dead:0,panic:0,down:0,guest:true,pool:false,behavior:'idle',course:null,yaw:east,looted:false,scaredUntil:0,angryUntil:0,robbed:false,cd:1.2,hit:0})
  }
 }
 if(tag==='vault')seat(-388.1,77.12,east,.051)
 if(tag==='dive')seat(-390.1,81.16,east,.098)
 if(tag==='ball')seat(-389.6,67.91,east,.08)
 if(tag==='crash'){g.special('sport',-396,50,east,0xffad18);seat(-396,48.38,east)}
 if(tag==='car'){g.special(i||'sedan',-395,83.08,east,0x2c91b2);seat(-395,81.39,east)}
 if(tag==='eject'){g.special('sport',3,94,0,0xffa328);seat(1.4,94);g.special('van',3,49,0,0x90c2c2)}
 if(tag==='stress')seat(-402,76,east,-.074)
 cameraUpdate(.05,true)
 if(!logged){
  const hit=g.hit,damage=g.damage.hit
  g.hit=(n,loss,...a)=>{const before=n.hp,r=hit(n,loss,...a);events.push(['actor',n.role||n.behavior,before,n.hp,loss,n.x,n.z]);return r}
  g.damage.hit=(h,...a)=>{const r=damage(h,...a);if(events.length<40)events.push([h.material,h.pane?.tag||h.pane?.face?.block?.id,r,h.point.x,h.point.y,h.point.z]);return r}
  logged=true
 }
 events.length=0
}
let events=[],logged=false
function read(){
 const p=g.player,l=g.space.loaded
 const d={xyz:[p.x,p.y,p.z],yaw:g.yaw,pitch:g.pitch,hp:g.hp,armor:g.armor,car:g.car?.type,vel:g.car?.speed,inside:g.inside?.title,loaded:l?.b.id,f:l?.f,travel:g.travel?.mode,fallen:g.ragdolls.has(p),stars:g.stars,
 prompt:g.space.windowPrompt,people:[...l?.room.people||[],g.people[4]].filter(n=>n.active).map(n=>[n.role,n.x,n.z,n.hp]),events,stats:g.damage.stats(),
 panes:g.car?.model.userData.parts.panes.map(q=>[q.tag,q.state?.hits,q.state?.broken])}
 return JSON.parse(JSON.stringify(d,(k,v)=>typeof v==='number'?Number(v.toFixed(3)):v))
}
window.testRec={stage,read,startClip,stopClip}
