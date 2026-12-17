import {readFileSync,writeFileSync,readdirSync,existsSync,statSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {episodes,protagonists,factions} from '../source/afterlight.js'
import {districts} from '../source/atlas.js'
const folder=fileURLToPath(new URL('../screenshots/expansion/',import.meta.url))
const items=[],number=i=>String(i).padStart(2,'0')
function add(group,id,title,caption){
 if(!existsSync(folder+id+'.jpg'))return
 items.push({group,id,title,caption})
}
const map='Atlas',campaign='Afterlight',dens='Crews',service='City life',machines='Transport',event='Activities',roads='Road tests'
add(map,'map','State map','Nine districts · full extent')
add(map,'zoom','Luma crossing','GPS and fast travel')
const desc=['Glass towers and street-level lobbies','The wheel, boardwalk and ocean','Island homes and long causeways','Wetland channels and cypress','Homes, schools and stores','Cranes and cargo at the quay','Murals and corner clubs','Farms and racing country','Runways and hangars']
for(const [i,d] of districts.entries())add(map,'district-'+d.id,d.name,desc[i])
for(const [slug,name] of [['boardwalk','Evening on the promenade'],['sunwash','Last light at the wheel'],['towers','Across the rooftops'],['city','Evening over Crown Center'],['light','After hours'],['quay','Working waterfront'],['lagoon','Driftlight Marina']])add('Photo mode','vista-'+slug,name,'Ultra   /   Free camera')
for(const [i,m] of episodes.entries())add(campaign,'story-'+number(i+1),m.title,number(i+1)+'    /    '+protagonists[m.hero]+'    ·    '+m.contact)
add(campaign,'deposit-loud','Sixth Window','Alternate approach')
for(const [i,q] of factions.entries())for(const [j,title] of q.dens.entries())add(dens,'hideout-'+number(i*2+j+1),title,q.name+'    /    '+(j?q.second:q.boss))
add(dens,'territory-war','Change of hands','Territory takeover')
for(const [group,entries] of [
 [event,[['race','Breakwater Sprint'],['race-complete','Street race result'],['stunt','Over the ramp'],['taxi','Taxi shift'],['taxi-complete','Fare collected'],['side-delivery','The Parcel Run'],['side-store','The cash drawer'],['street-theft','Street theft'],['street-crash','Calling a tow'],['street-directions','A lost visitor'],['postcard','New Season'],['pursuit','Five stars'],['escape','Clear of pursuit']]],
 [service,[['bystanders','Changing shifts at Sunwash'],['radio','Three stations on the road'],['switch','Switch protagonists'],['phone','Coastline phone'],['feed','Sandwire social feed'],['wardrobe','Duskline Studio'],['property','Egret Landing'],['storage','Private storage'],['cashpoint','Cash point'],['food','Jetty Lunch'],['vendor','Street vendor'],['equipment','Equipment counter'],['wheel','Selection wheel'],['policeStation','Patrol station'],['hospital','South Clinic'],['nightstorm','Hurricane at night'],['crowd','Boardwalk crowds'],['swim','Open water']]],
 [machines,[['dealership','Slipstream Motors'],['garage','Copper Yard'],['delivery','Delivered and tuned'],['boat','Launch at Luma Keys'],['airboat','Marsh runner'],['heli','Rotary flight'],['plane','Runway departure']]]
])for(const [id,title] of entries)add(group,id,title,group+'    /    Gameplay')
for(const id of ['traffic','loop',...districts.slice(1).map(d=>d.id)])add(roads,'drive-'+id,id==='traffic'?'Coastal traffic':id==='loop'?'Highway circuit':districts.find(d=>d.id===id).name,'Drive test    /    Keyboard input')
const files=readdirSync(folder)
for(const s of files.filter(t=>t.endsWith('.jpg')))if(!items.find(o=>o.id===s.slice(0,-4)))add('More',s.slice(0,-4),s.slice(0,-4).replaceAll('-',' '),'Field study')
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')
const groups=Array.from(new Set(items.map(o=>o.group)))
const companion={'zoom':'map','delivery':'garage','dealership':'garage','feed':'phone','wheel':'equipment','taxi-complete':'taxi','race-complete':'race'}
const shots=items.filter(o=>files.includes(o.id+'.mp4')).length
const attr=(name,s)=>name+'="'+escape(s)+'"'
mkdirSync(folder+'thumbs',{recursive:true})
for(const o of items){
 const file=folder+o.id+'.jpg',thumb=folder+'thumbs/'+o.id+'.jpg'
 if(!existsSync(thumb)||statSync(file).mtimeMs>statSync(thumb).mtimeMs)execFileSync('sips',['-Z','720',file,'--out',thumb],{stdio:'ignore'})
 o.film=files.includes(o.id+'.mp4')?o.id:files.includes(companion[o.id]+'.mp4')?companion[o.id]:''
}
const hero=items.find(o=>o.id==='vista-boardwalk')||items.find(o=>o.id==='vista-sunwash')||items.find(o=>o.id==='district-beach')||items.find(o=>o.id==='airboat')||items[0]
const cards=items.map((o,i)=>`<article data-group="${o.group}" id="${o.id}">
 <button class="open" aria-label="View ${escape(o.title)}">
  <img src="thumbs/${o.id}.jpg" alt="${escape(o.title)}" loading="lazy" width="720" height="415">
  <span class="medium">${o.film===o.id?'▶ &nbsp; PLAY':o.film?'STILL + CLIP':'STILL'}</span>
 </button>
 <h2>${escape(o.title)}</h2><p>${escape(o.caption)}</p>
 <a href="${o.id}.jpg">Full image ↗</a>${o.film?' <a href="'+o.film+'.mp4">'+(o.id===o.film?'MP4':'Related clip')+' ↗</a>':''}
</article>`).join('\n')
writeFileSync(folder+'index.html',`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; media-src 'self'; style-src 'self'; script-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Afterlight • Eciv City</title>
<link rel="stylesheet" href="coastline.css">
<script src="coastline.js" defer></script>
</head>
<body>
<header><a class="brand" href="../../site/index.html">ECIV <b>CITY</b></a><span>GAMEPLAY ARCHIVE</span><a href="state-map.png">Full map ↗</a></header>
<main>
<section class="hero"><img src="${hero.id}.jpg" alt=""><div class="slab"><div class="edition">ECIV CITY &nbsp; / &nbsp; THE COASTAL STATE</div><h1>Afterlight</h1><p class="dek">Nine districts. Two couriers. One last run for the waterfront.</p><p class="credit">Captured in game &nbsp; · &nbsp; ${items.length} stills &nbsp; / &nbsp; ${shots} films</p></div></section>
<nav aria-label="Collections">${['All',...groups].map(g=>'<button type="button" aria-pressed="'+(g==='All')+'">'+g+'</button>').join('')}</nav>
<div class="status"><span id="total" aria-live="polite">${items.length} entries</span><span>Choose a frame to review the take</span></div>
<section id="cards">${cards}</section>
<footer>Recorded with browser input and isolated scene setup. Some takes use repositioning between objectives.<a href="../../RESULTS.md">Read testing notes ↗</a></footer>
</main>
<dialog aria-labelledby="name"><div class="stage">
<div class="heading"><div><h2 id="name"></h2><p id="about"></p></div><button id="dismiss" aria-label="Close">×</button></div>
<div class="viewer"><video id="clip" controls playsinline preload="none"></video><img id="still" alt=""></div>
<div class="transport"><button id="prev">← Previous</button><button id="mode">Show still</button><button id="next">Next →</button></div></div></dialog>
</body></html>`)
console.log(items.length,'stills',shots,'films',groups)

