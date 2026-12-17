// Release inspection only. No browser, external libraries or game hooks.
import assert from 'node:assert/strict'
import {readFileSync, readdirSync, statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url))
const site=join(root,'site'), gallery=join(root,'screenshots/max')
const read=(dir,name)=>readFileSync(join(dir,name),'utf8')
const files=readdirSync(site,{recursive:true}).filter(f=>statSync(join(site,f)).isFile())
let bytes=0,largest=0,packs=0
for(const f of files){
 const n=statSync(join(site,f)).size
 assert(n>0 && n<=20_000_000, f)
 bytes+=n
 largest=Math.max(largest,n)
 if(!/^packs[\\/]/.test(f))continue
 const pack=read(site,f)
 const prefix='document.currentScript.dispatchEvent(new CustomEvent("pack",{detail:'
 assert(pack.startsWith(prefix)&&pack.endsWith('}));\n'),f)
 // Confirm the wrappers only carry data. Never execute a pack in the test.
 const obj=JSON.parse(pack.slice(prefix.length,-5))
 if(f.endsWith('.ktx2.js')) assert.equal(Buffer.from(obj.slice(0,16),'base64').toString('hex'),'ab4b5458203230bb0d0a1a0a',f)
 packs++
}
assert(bytes<=300_000_000,'site over budget')
assert(packs>=130,'missing local packs')
const review=join(root,"screenshots/final")
for(const dir of [site,gallery,review]){
 const html=read(dir,'index.html')
 const csp=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/i)?.[1]
 assert(csp,'missing policy')
 const directives=csp.split(';').map(s=>s.trim())
 for(const expected of ["default-src 'none'","script-src 'self'","style-src 'self'",dir!==gallery?"connect-src 'self'":"connect-src 'none'"])
  assert(directives.includes(expected),expected)
 assert.doesNotMatch(csp,/unsafe-|https?:/i)
 assert.doesNotMatch(html,/<style\b|\s(?:style|on\w+)\s*=/i)
 assert.equal(html.match(/<script\b/ig)?.length,1)
 const src=html.match(/<script\b[^>]*\bsrc="([\w.-]+)"[^>]*>\s*<\/script>/i)?.[1]
 assert(src,'expected one local script with no inline content')
 assert.doesNotMatch(read(dir,src),/\b(?:eval\s*\(|new\s+Function\s*\(|serviceWorker\b|__game\b|__qa\b)/)
 for(const [,url] of html.matchAll(/\s(?:href|src)="([^"]+)"/ig)){
  assert(!/^(?:[a-z]+:|\/)/i.test(url),url)
  if(url.startsWith("#"))continue
  assert(statSync(join(dir,url)).isFile(),url)
 }
}

function jpegDimensions(b){
 assert.equal(b.readUInt16BE(0),0xffd8)
 assert.equal(b.readUInt16BE(b.length-2),0xffd9)
 for(let p=2;p+9<b.length;){
  assert.equal(b[p++],255)
  while(b[p]===255)p++
  const marker=b[p++],len=b.readUInt16BE(p)
  if([0xc0,0xc1,0xc2].includes(marker))return [b.readUInt16BE(p+5),b.readUInt16BE(p+3)]
  if(marker===0xda || len<2)break
  p+=len
 }
 assert.fail('no JPEG dimensions')
}
const cameras=JSON.parse(read(gallery,'cameras.json'))
const names='beach downtown residential harbor hotel office home street person car'.split(' ')
for(const id of names){
 assert.equal(cameras[id].eye.length,3)
 assert.equal(cameras[id].target.length,3)
 const images=['before','after'].map(when=>readFileSync(join(gallery,id+'-'+when+'.jpg')))
 for(const img of images)assert.deepEqual(jpegDimensions(img),[1920,1080],id)
 assert(!images[0].equals(images[1]),id+' has identical captures')
}
const png=readFileSync(join(gallery,'path-traced.png'))
assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a')
assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1280,720])
console.log('PASS release budgets, local policies, packs and gallery',{files:files.length,bytes,largest,packs,pairs:names.length})

const pairs=readdirSync(review,{recursive:true}).filter(name=>name.endsWith('-before.jpg'))
assert.equal(pairs.length,38)
assert.equal(pairs.filter(f=>f.startsWith("faces/")).length,18)
assert.equal(pairs.filter(f=>f.startsWith("places/")).length,17)
for(const name of pairs){
 const a=readFileSync(join(review,name)), b=readFileSync(join(review,name.replace('-before.jpg','-after.jpg')))
 for(const img of [a,b])assert.deepEqual(jpegDimensions(img),name.startsWith('faces/')?[1440,960]:[1920,1080],name)
 assert(!a.equals(b),name)
}
for(const name of ["gameplay","impact-20","impact-50","impact-80","impact-120"]){
 const video=readFileSync(join(review,name+".mp4"))
 assert.equal(video.toString("ascii",4,8),"ftyp")
 assert(video.includes(Buffer.from("avc1")))
}
console.log('PASS 38 matched review pairs and five H.264 files')

const review2=join(root,'screenshots/round2')
const game=read(site,'eciv.js')
assert.doesNotMatch(game,/testRec|waitInput|window\.route|window\.QA|\bstartClip\b|__game|__qa\b|\bnew Function\s*\(|\beval\s*\(/)
assert(game.includes('eciv.city.save.1'))
const gameHTML=read(site,'index.html')
assert(gameHTML.includes("worker-src 'none'"))
const r2=read(review2,'index.html')
assert(!/(?:unsafe-|\son\w+=|<style|style=|https?:\/\/)/i.test(r2))
assert(r2.includes("connect-src 'none'")&&r2.includes("media-src 'self'"))
for(const [,f] of r2.matchAll(/\s(?:href|src)="([^"]+)"/ig))if(!f.startsWith('#'))assert(statSync(join(review2,f)).isFile(),f)
for(const [,src] of r2.matchAll(/<script defer src="([\w.-]+)"><\/script>/g))assert.doesNotMatch(read(review2,src),/\beval\s*\(|\bnew Function\s*\(|serviceWorker|__game/)
const r2photos=readdirSync(review2).filter(n=>n.endsWith('.jpg'))
assert.equal(r2photos.length,39)
for(const name of r2photos)assert.deepEqual(jpegDimensions(readFileSync(join(review2,name))),[3420,1970],name)
const film=readFileSync(join(review2,'gameplay.mp4'))
assert.equal(film.toString("ascii",4,8),"ftyp")
assert(film.includes(Buffer.from("avc1"))&&film.includes(Buffer.from("mp4a")))
console.log('PASS Round 2 build separation, save key, 39 screenshots, H.264/AAC and local review links')


const windows=join(root,'screenshots','windows'),reviewPage=read(windows,'index.html')
assert(!/(?:unsafe-|\son\w+=|<style|style=|https?:\/\/)/i.test(reviewPage))
assert(reviewPage.includes("connect-src 'none'")&&reviewPage.includes("media-src 'self'"))
for(const [,file] of reviewPage.matchAll(/\s(?:href|src)="([^"]+)"/ig))assert(statSync(join(windows,file)).isFile())
assert.doesNotMatch(read(windows,'index.js'),/\beval\s*\(|\bnew Function\s*\(|serviceWorker|__game/)
for(const slug of ['outside','inside','crash','vault','dive','upper','car','ball','eject','windshield']){
 assert.deepEqual(jpegDimensions(readFileSync(join(windows,slug+'.jpg'))),[3420,1970],slug)
 if(slug==='windshield')continue
 const clip=readFileSync(join(windows,slug+'.mp4'))
 assert.equal(clip.toString("ascii",4,8),"ftyp")
 assert(clip.includes(Buffer.from("avc1"))&&clip.includes(Buffer.from("mp4a")))
}
assert.doesNotMatch(game,/window\.burst|testRec|startClip|extraBreaksPerSecond|window\.QA|__game|__qa/)
assert(statSync(join(site,'WINDOWS-LICENSE.txt')).isFile())
console.log('PASS Windows build separation, 10 stills, 9 H.264/AAC videos and local gallery policy')

const expansion=join(root,'screenshots','expansion'),page=read(expansion,'index.html')
assert(!/(?:unsafe-|\son\w+=|<style|style=|https?:\/\/)/i.test(page))
assert(page.includes("connect-src 'none'")&&page.includes("media-src 'self'"))
assert.doesNotMatch(read(expansion,'coastline.js'),/\beval\s*\(|\bnew Function\s*\(|serviceWorker|__game/)
for(const [,file] of page.matchAll(/\s(?:href|src)="([^"]+)"/ig))assert(statSync(join(expansion,file)).isFile(),file)
const contents=readdirSync(expansion),films=contents.filter(f=>f.endsWith('.mp4')),stills=contents.filter(f=>f.endsWith('.jpg'))
for(const name of stills){
 assert.deepEqual(jpegDimensions(readFileSync(join(expansion,name))),[3420,1970],name)
 assert(page.includes('href="'+name+'"'),name)
}
for(const file of films){
 const clip=readFileSync(join(expansion,file))
 assert.equal(clip.toString("ascii",4,8),"ftyp")
 assert(clip.includes(Buffer.from("avc1"))&&clip.includes(Buffer.from("mp4a")),file)
 assert(page.includes('href="'+file+'"'),file)
}
for(const [prefix,count] of [['story-',15],['district-',9],['hideout-',10]])assert.equal(films.filter(f=>f.startsWith(prefix)).length,count)
for(const name of 'bystanders radio deposit-loud vista-boardwalk vista-towers vista-sunwash vista-light vista-quay vista-city vista-lagoon territory-war switch nightstorm pursuit escape crowd stunt race taxi postcard side-delivery side-store street-crash street-theft street-directions plane heli boat airboat swim map phone property garage wardrobe equipment food cashpoint storage vendor policeStation hospital drive-traffic'.split(' ')){
 assert(films.includes(name+'.mp4'),name)
}
const mapPng=readFileSync(join(expansion,'state-map.png'))
assert.equal(mapPng.toString('hex',0,8),'89504e470d0a1a0a')
assert.deepEqual([mapPng.readUInt32BE(16),mapPng.readUInt32BE(20)],[3072,3072])
assert.doesNotMatch(game,/testRec|choosePoint|diagnose\(\)|startClip|stopClip|beginRoadTest|__game|__qa|serviceWorker|globalThis\.bench/)
assert.equal(packs,222)
const bootLimit=files.filter(f=>!f.endsWith('.txt')&&!(f.startsWith('packs/')&&files.includes('packs/launch/'+f.slice(6)))).reduce((n,f)=>n+statSync(join(site,f)).size,0)
assert(bootLimit<60_000_000)
assert(statSync(join(site,'EXPANSION-LICENSE.txt')).isFile())
console.log('PASS Afterlight launch upper bound',bootLimit,'bytes, complete state map, CSP,',stills.length,'stills and',films.length,'films')

// UI release gate. Comparisons for genuinely new pages only have an after.
const ui=join(root,'screenshots','ui')
const uiPage=read(ui,'index.html'),uiScript=read(ui,'gallery.js')
assert(!/(?:unsafe-|\son\w+=|<style|style=|https?:\/\/)/i.test(uiPage))
assert(uiPage.includes("default-src 'none'")&&uiPage.includes("media-src 'self'"))
assert.doesNotMatch(game,/galleryTest|uiFixture|testRec|releaseBoot|\.uiFreeze\b|window\.__|window\.QA|globalThis\.bench/)
assert.doesNotMatch(uiScript,/\beval\s*\(|new Function\s*\(|serviceWorker/)
for(const file of ['eciv.svg','sunwash.jpg','UI-LICENSE.txt'])assert(statSync(join(site,file)).isFile())
assert(readFileSync(join(site,'sunwash.jpg')).equals(readFileSync(join(expansion,'vista-boardwalk.jpg'))))
const views=readdirSync(ui).filter(f=>f.endsWith('.jpg'))
const paired=views.filter(f=>f.startsWith('before-')),newer=views.filter(f=>f.startsWith('after-'))
assert.equal(paired.length,55);assert.equal(newer.length,74)
for(const f of views){
 const bytes=readFileSync(join(ui,f)),id=f.slice(f.indexOf('-')+1,-4)
 assert.deepEqual(jpegDimensions(bytes),[3420,1970],f)
 assert(uiScript.includes("'"+id+"'"),'Gallery missing '+id)
 if(f.startsWith('before-'))assert(!bytes.equals(readFileSync(join(ui,'after-'+id+'.jpg'))))
}
const walkthrough=readFileSync(join(ui,'walkthrough.mp4'))
assert.equal(walkthrough.toString('ascii',4,8),'ftyp')
assert(walkthrough.includes(Buffer.from('avc1'))&&walkthrough.includes(Buffer.from('mp4a')))
console.log('PASS UI media, local assets, release separation, 55 matched pairs, 19 new views and H.264/AAC walkthrough')
