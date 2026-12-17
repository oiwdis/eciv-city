// UI files required by every isolated browser entry. Historical snapshots
// predate the loading illustration and wordmark.
const fs=require('node:fs'),path=require('node:path')
module.exports=function stageShell(site,dir){
 for(const name of ['index.html','coast.css','eciv.svg','sunwash.jpg']){
  const source=path.join(site,name)
  if((name==='eciv.svg'||name==='sunwash.jpg')&&!fs.existsSync(source))continue
  fs.copyFileSync(source,path.join(dir,name))
 }
}
