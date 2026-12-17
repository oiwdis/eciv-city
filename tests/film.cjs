// Editorial cuts between real-time browser takes. All sound comes from the game mix.
const {execFileSync:exec}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path')
const dir=path.resolve('work/round2'),output=path.resolve(__dirname,'../screenshots/round2')
const use=['intro','meet','talk','unseen','witness','loot','loot-patrol','bank']
const clips=use.filter(k=>fs.existsSync(path.join(dir,k+'.webm'))),times={}
const inputs=[],filters=[],concat=[]
let frames=0
clips.forEach((name,i)=>{
 const f=path.join(dir,name+'.webm')
 const ts=exec('ffprobe',['-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',f],{encoding:'utf8'}).trim().split('\n')
 const n=Math.round(30*Number(ts.at(-1)))
 if(n<45)throw Error('Missing frames: '+name)
 times[name]=Math.round(frames/30*100)/100
 if(name==='witness')times.patrol=times[name]+5.4
 if(name==='talk'){times.directions=times[name]+3.52;times.insult=times[name]+6.86}
 frames+=n
 inputs.push('-threads','2','-i',f)
 filters.push(`[${i}:v]fps=30,tpad=stop_mode=clone:stop_duration=0.1,trim=end_frame=${n},setpts=PTS-STARTPTS,setsar=1[v${i}]`)
 filters.push(`[${i}:a]aresample=48000:async=1000:first_pts=0,apad,atrim=end_sample=${n*1600},afade=t=in:d=0.04,afade=t=out:st=${n/30-.08}:d=0.08,asetpts=PTS-STARTPTS[a${i}]`)
 concat.push(`[v${i}][a${i}]`)
})
filters.push(concat.join('')+'concat=n='+clips.length+':v=1:a=1[v][a]')
exec('ffmpeg',['-v','error','-y',...inputs,'-filter_complex_threads','2','-filter_complex',filters.join(';'),'-map','[v]','-map','[a]','-threads','3','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','48000','-ac','2','-movflags','+faststart',path.join(output,'gameplay.mp4')],{stdio:'inherit'})
times.end=frames/30
console.log(times)
fs.writeFileSync(path.join(output,'chapters.js'),'const starts = '+JSON.stringify(times,null,1)+'\n')

