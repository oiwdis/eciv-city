// Launch the installed Safari using a loopback-only, short-lived origin.
// The test observer is a second local script on this one response only.
// It never reads the user's file:// save and has no access to game internals.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {execFileSync}=require('node:child_process'),crypto=require('node:crypto')
const site=path.resolve(__dirname,'../site'), report=path.resolve('work/expansion/safari.json')
const name=crypto.randomBytes(12).toString('hex'),server=http.createServer(receive)
const index=fs.readFileSync(path.join(site,'index.html'),'utf8').replace('<script defer','<script src="'+name+'.js"></script>\n<script defer')
const results=[]
let total=0,done=false
function shutdown(ok){
 if(done)return
 done=true
 fs.writeFileSync(report,JSON.stringify({files:total,results},null,2))
 console.log('Safari',ok?'PASS':'FAILED',total,'local files')
 server.closeAllConnections();server.close();process.exit(ok?0:1)
}
function receive(req,res){
 const host='127.0.0.1:'+server.address().port
 const url=req.url.split('?')[0].slice(1)
 const end=(status,type,txt)=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(txt)}
 if(req.headers.host!==host)return end(400,'text/plain','Bad host')
 if(req.method==='POST'&&url===name&&req.headers.origin==='http://'+host){
  let body=''
  req.on('data',b=>{if(body.length<30000)body+=b})
  req.on('end',()=>{
   end(204,'text/plain','')
   try{
    const row=JSON.parse(body);results.push(row);console.log(JSON.stringify(row).slice(0,680))
    if(row.done)setTimeout(()=>shutdown(row.ok),300)
   }catch{}
  })
  return
 }
 if(req.method!=='GET')return end(403,'text/plain','')
 if(url===name+'.js')return end(200,'text/javascript',fs.readFileSync(path.join(__dirname,'safari-observer.js'),'utf8'))
 if(url===name+'.html')return end(200,'text/html; charset=utf-8',index)
 if(url==='favicon.ico')return end(204,'text/plain','')
 if(!/^(?:eciv\.js|coast\.css|eciv\.svg|sunwash\.jpg|packs\/(?:launch\/)?[A-Za-z0-9_. -]+\.js)$/.test(url)||!fs.existsSync(path.join(site,url)))return end(404,'text/plain','Missing')
 total++
 const file=path.join(site,url)
 res.writeHead(200,{'Content-Length':fs.statSync(file).size,'Content-Type':url.endsWith('css')?'text/css':url.endsWith('svg')?'image/svg+xml':url.endsWith('jpg')?'image/jpeg':'text/javascript','Cache-Control':'no-store'})
 fs.createReadStream(file).pipe(res)
}
server.listen(0,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port+'/'+name+'.html'
 console.log('Testing installed Safari from loopback',url)
 execFileSync('open',['-a','Safari',url])
 setTimeout(()=>shutdown(false),135000)
})
