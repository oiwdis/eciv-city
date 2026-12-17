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

globalThis.testRec={startClip,stopClip}
