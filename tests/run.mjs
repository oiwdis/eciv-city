import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
let failed=false
const suites=['contacts','vehicles','combat','ragdoll','locomotion','ui-jobs','ui-input','map-ui','handset','auto-test','auto-lod','room-nav','rooms-determinism','avatars','library','photo','junction','enforce','places','polish','reports','banks','social','crew','shards','crossing','cabin','window-rays','motors','saga','region','life']
for(const name of suites){
 console.log('\n--- '+name+' ---')
 const r=spawnSync(process.execPath,[fileURLToPath(new URL('./'+name+'.mjs',import.meta.url))],{stdio:'inherit'})
 if(r.status!==0){failed=true;console.error('FAILED',name,r.status)}
}
if(failed)process.exitCode=1
else console.log('PASS '+suites.length+' component suites')
