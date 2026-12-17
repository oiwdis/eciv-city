// One native canvas and game-audio take per clip. No scene replacements.
const {execFileSync:exec}=require('node:child_process'),fs=require('node:fs'),path=require('node:path')
const dir=path.resolve('work/expansion'),output=path.resolve(__dirname,'../screenshots/expansion')
const data=fs.existsSync(path.join(dir,'clips.json'))?JSON.parse(fs.readFileSync(path.join(dir,'clips.json'),'utf8')):{}
for(const name of process.argv.length>2?process.argv.slice(2):fs.readdirSync(dir).filter(f=>f.endsWith('.webm')&&fs.existsSync(path.join(output,f.slice(0,-5)+'.jpg'))).map(f=>f.slice(0,-5))){
 const file=path.join(dir,name+'.webm'),target=path.join(output,name+'.mp4')
 if(fs.existsSync(target)&&fs.statSync(file).mtimeMs<fs.statSync(target).mtimeMs&&data[name])continue
 const ts=exec('ffprobe',['-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',file],{encoding:'utf8'}).trim().split('\n')
 const n=Math.round(30*Number(ts.at(-1)))
 if(n<50)throw Error('Missing frames '+name)
 exec('ffmpeg',['-v','error','-y','-threads','2','-i',file,
  '-vf','fps=30,tpad=stop_mode=clone:stop_duration=0.1,trim=end_frame='+n+',setpts=PTS-STARTPTS,setsar=1',
  '-af','aresample=48000:async=1000:first_pts=0,apad,atrim=end_sample='+n*1600+',afade=t=in:d=0.04,afade=t=out:st='+(n/30-.08)+':d=0.08,asetpts=PTS-STARTPTS',
  '-threads','2','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','48000','-ac','2','-movflags','+faststart',target],{stdio:'inherit'})
 const meta=JSON.parse(exec('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames,duration','-of','json',target],{encoding:'utf8'}))
 data[name]=meta.streams
 fs.writeFileSync(path.join(dir,'clips.json'),JSON.stringify(data,null,2)+'\n')
 console.log(name,meta.streams[0].duration,meta.streams.map(s=>s.codec_name))
}
fs.writeFileSync(path.join(dir,'clips.json'),JSON.stringify(data,null,2)+'\n')
