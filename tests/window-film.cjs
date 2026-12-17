// One native canvas and game-audio take per clip. No scene replacements.
const {execFileSync:exec}=require('node:child_process'),fs=require('node:fs'),path=require('node:path')
const dir=path.resolve('work/windows'),output=path.resolve(__dirname,'../screenshots/windows')
const data={}
for(const name of ['outside','inside','crash','vault','dive','upper','car','ball','eject']){
 const file=path.join(dir,name+'.webm'),target=path.join(output,name+'.mp4')
 const ts=exec('ffprobe',['-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',file],{encoding:'utf8'}).trim().split('\n')
 const n=Math.round(30*Number(ts.at(-1)))
 if(n<50)throw Error('Missing frames '+name)
 exec('ffmpeg',['-v','error','-y','-threads','2','-i',file,
  '-vf','fps=30,tpad=stop_mode=clone:stop_duration=0.1,trim=end_frame='+n+',setpts=PTS-STARTPTS,setsar=1',
  '-af','aresample=48000:async=1000:first_pts=0,apad,atrim=end_sample='+n*1600+',afade=t=in:d=0.04,afade=t=out:st='+(n/30-.08)+':d=0.08,asetpts=PTS-STARTPTS',
  '-threads','3','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','48000','-ac','2','-movflags','+faststart',target],{stdio:'inherit'})
 const meta=JSON.parse(exec('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames,duration','-of','json',target],{encoding:'utf8'}))
 data[name]=meta.streams
 console.log(name,meta.streams[0].duration,meta.streams.map(s=>s.codec_name))
}
fs.writeFileSync(path.join(dir,'clips.json'),JSON.stringify(data,null,2)+'\n')
