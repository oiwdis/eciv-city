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
 const p=g.player
 if(tag==='elapsed'){g.people[12].dead=34.8;return}
 if(tag==='callerGone'){g.reporting.actor.hp=0;return}
 if(tag==='offline'){for(const m of g.inside.room.monitors)m.disable();return}
 if(tag==='near'){
  const n=g.crew.people[i].n
  seat(n.x,n.z+1.9);return
 }
 if(tag==='ride'){
  const b=branches[i]
  for(const c of g.cars)if(c.traffic||(!c.cop&&Math.abs(c.x-(b.x+b.s*6.08))<2.5))c.active=false
  g.special('sport',b.x+b.s*6.08,b.z,0,0xffad18)
  return
 }
 if(tag==='door'){
  const b=branches[i];seat(b.x+b.s*1.93,b.z,b.s*Math.PI/2);return
 }
 if(tag==='racestart'){seat(-398.7,50);g.special('sport',-397,50,0,0xaacdef);return}
 if(tag==='clock'){g.job.elapsed=74.85;return}
 if(tag==='nudge'){g.crew.update(119.88);return}
 g.actions.cancel();g.space.cancel();g.crew.finishIntro(true);g.clearHeat();g.clearTeam();g.ragdolls.clear(p)
 g.banks.cancel();g.menu='';g.entry=g.car=g.job=g.death=g.waypoint=g.inbox=g.subtitle=g.loot=null;g.msgUntil=0;g.hp=g.armor=100;g.weapon=0;g.danger=-100;g.aim=g.fire=g.tap=false;g.keys.clear();g.hour=15.45;g.change=g.t+500
 g.shake=g.bust=g.fade=g.hitTime=0
 for(const c of g.cars)if(c.pool||c.traffic||c.cop||c.purpose==='job')c.active=false
 for(const n of g.people){g.ragdolls.clear(n);if(n.contactId==null)Object.assign(n,{active:false,pool:false,beat:false});else n.active=true}
 function guest(index,x,z,body=false){
  const n=g.people[index]
  Object.assign(n,{x,z,y:0,active:true,hp:body?0:100,dead:0,panic:0,down:0,guest:true,pool:false,behavior:'idle',course:null,yaw:Math.PI,looted:false,scaredUntil:0,angryUntil:0,robbed:false,cd:1.2,hit:0})
 }
 if(tag==='day'||tag==='night'){
  seat(2.25,57,0,.095);guest(12,3.15,55.43);guest(4,.75,32)
  g.hour=tag==='day'?14:0
 }else if(tag==='talk'){
  const [x,z,h]=[[-411,110,15],[-421,68,17.74],[-389,107,16.4]][i]
  g.hour=h;seat(x,z,0,.067);guest([4,13,18][i],x+.8,z-1.86)
 }else if(tag==='loot'){
  seat(-2.3,59,0,.395);guest(i?30:12,-1.9,57.81,true)
  if(i)guest(3,-4.4,54)
 }else if(['unseen','witness','interrupt','officer'].includes(tag)){
  seat(2.25,57,0,.095);guest(12,3.15,55.43)
  if(tag!=='unseen')guest(tag==='officer'?42:4,tag==='interrupt'?2.2:.75,52.5)
  if(tag==='officer')g.people[42].beat=true
 }else seat(2,57)
 cameraUpdate(.05,true)
}
function read(){
 const {x,z}=g.player,n=g.reporting?.actor,a=g.banks.active
 return {x,z,night:g.night,alive:g.people[12].active,yaw:g.yaw,guide:g.guide?.step,car:!!g.car,menu:g.menu,money:g.money,stars:g.stars,
   job:g.job?.id,step:g.job?.step,label:g.job?.goal?.label,receipt:g.receipt,progress:g.progress,done:g.completed,
   pending:n?.i,unseen:g.unseenUntil>g.t,interrupted:g.reportStoppedUntil>g.t,
   patrol:g.cars.filter(c=>c.active&&c.cop).map(c=>[c.x,c.z,c.speed,dist(c,g.player)]),
   mood:g.subtitle?.mood,reply:g.subtitle?.text,name:g.dialogue?.name||g.subtitle?.name,waypoint:g.waypoint,hostile:g.people[18].angryUntil>g.t,
   loot:g.loot?.time,inside:g.inside?.b.id,bank:a?.phase,bag:a?.amount,hold:g.banks.cooldowns,hp:g.hp,armor:g.armor,
   points:g.inside?.points.filter(o=>['exit','counter','vault'].includes(o.kind)).map(o=>[o.kind,o.x,o.z]),
   target:g.crew.people[0].n.x+','+g.crew.people[0].n.z,nudge:g.inbox?.from,save:JSON.parse(localStorage.getItem(key))?.progress}
}
window.testRec={stage,read,startClip,stopClip}
