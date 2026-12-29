import assert from 'node:assert/strict'
import {interfaceLayer} from '../source/ui.js'
import {ink,panel,card,mint,paper,gold,coral,mute} from '../source/style.js'
import {paths} from '../source/marks.js'
import {credits} from '../source/credits.js'
const nop=()=>{}
const labels=[]
const context=new Proxy({measureText:v=>({width:String(v).length*8}),fillText:s=>labels.push(s),
 createLinearGradient:()=>({addColorStop:nop})},{get:(obj,k)=>obj[k]||nop})
const canvas={getContext:()=>context}
Object.assign(globalThis,{innerHeight:985,innerWidth:1710,devicePixelRatio:2,document:{createElement:()=>canvas,pointerLockElement:null}})
const buttons=Array.from({length:16},()=>({pressed:false})),axes=[0,0]
let attached=true
Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>attached?[null,{connected:true,axes,buttons}]:[]})
const g={t:1,keys:new Set(),sound:{fx:nop},request:nop,save:()=>true,resize:()=>ui.resize(),player:{x:-392,z:152},hero:0,
 city:{fabric:{points:[]},buildings:[]},space:{doors:[]},cars:[],people:[],pier:{points:[]},stars:0,grade:1,upscale:false,uiScale:1,hour:16.12,reduceMotion:true,money:350,menu:'',scale:1,progress:0,exp:{mail:[]},
 crew:{people:[],route:()=>null,selected:0,next:0,select:nop},life:{icons:[],homes:[]},saga:{route:()=>null,icons:()=>[],done:0,data:{notes:[],raided:[]}},found:[],jumps:[]}
let soundStarts=0
g.sound.start=()=>{g.sound.c={};soundStarts++}
const ui=interfaceLayer(g,canvas)
g.panel=ui.open
ui.resize()
const draw=()=>{labels.length=0;ui.draw()}
function press(n){
 buttons[n].pressed=true;ui.pad();buttons[n].pressed=false;ui.pad()
 if(g.menu)draw()
}
press(9);assert.equal(g.menu,'pause');assert.equal(soundStarts,1)
press(13);press(13);press(0);assert.equal(g.menu,'settings')
assert(labels.includes('Medium'))
press(15);assert.equal(g.grade,2)
press(14);assert.equal(g.grade,1)
press(1);assert.equal(g.menu,'pause')
axes[1]=1;ui.pad();axes[1]=0;ui.pad()
press(0);assert.equal(g.menu,'map')
press(1);assert.equal(g.menu,'pause')
press(1);assert.equal(g.menu,'')
ui.open('phone');draw()
press(13);press(13);press(13);press(0);assert.equal(g.menu,'controls')
press(1);assert.equal(g.menu,'phone')
press(4);press(0);assert.equal(g.menu,'')
attached=false;press(9);assert.equal(g.menu,'')
attached=true;press(9);assert.equal(g.menu,'pause')
console.log('PASS mock standard controller, D-pad, stick, shoulders, A/B, Start, settings adjustment and disconnect')
g.kills={humans:13,animals:9};g.tickets={count:4,fines:1250}
ui.key('KeyJ');draw();assert.equal(g.menu,'stats')
for(const label of ['KILLS','22','HUMANS','13','ANIMALS','9','TICKETS','4','FINES','$1,250'])assert.ok(labels.includes(label),label)
ui.key('Escape');draw();ui.key('KeyS');draw();assert.equal(g.menu,'settings')
ui.key('Escape');draw();ui.key('KeyN');draw();assert.equal(g.menu,'map')
ui.key('Escape');draw();ui.key('Enter');assert.equal(g.menu,'')
console.log('PASS keyboard shortcuts and return stack')
let replaced=false
g.reloadWorld=()=>{replaced=true;return true}
for(const useController of [false,true]){
 ui.open('pause');draw();ui.open('reset');draw()
 ui.key('ArrowRight');draw()
 const factor=Math.min(innerWidth/1300,innerHeight/806)
 ui.move({clientX:innerWidth/2-170*factor,clientY:innerHeight/2+97*factor})
 if(useController){draw();press(0)}else ui.key('Enter')
 assert(!replaced);assert.equal(g.menu,'pause')
}
console.log('PASS keyboard and gamepad activate the Cancel under the pointer, even within a single frame')
assert.equal(credits.length>48,true)
for(const name of 'w0 w1 w2 w3 w4 w5 w6 w7 map jobs contacts mail feed bank home car afterlight shop camera swap controls settings save right hideout gang property plane heli boat'.split(' '))assert.match(paths[name],/^M/)
console.log('PASS',Object.keys(paths).length,'vector identifiers,',credits.length,'credit rows')
const light=h=>h.slice(1).match(/../g).map(v=>parseInt(v,16)/255).reduce((s,n,i)=>s+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4),0)
let lowest=Infinity,total=0
for(const bg of [ink,panel,card,'#1d394f'])for(const text of [mint,paper,gold,coral,mute]){
 const ratio=(light(text)+.05)/(light(bg)+.05)
 assert(ratio>=4.5,[bg,text,ratio].join(' '));total++;lowest=Math.min(lowest,ratio)
}
console.log('PASS',total,'opaque text and panel token combinations, minimum ratio',lowest.toFixed(2))
