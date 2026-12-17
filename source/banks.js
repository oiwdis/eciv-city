// Bank addresses are the same plots the street and floor generation already use.
// Only the lobby changes. Upper stories and all existing doors remain connected.
export const branches=[
 {id:155,name:'Ostra Vale Bank',story:true,x:-14,z:69,s:1,color:0x17475a,metal:0xf5b66a},
 {id:36,name:'Sunwash Mutual',x:-386,z:250,s:-1,color:0x953c3e,metal:0xffdd88},
 {id:215,name:'Verdant Quay',x:114,z:-169,s:-1,color:0x215449,metal:0xcde1af}
]
const {min,max,hypot,ceil,floor,sin,cos}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const activeBranch=g=>g.inside?.f===0?g.inside.b.branch:null
const cashText=x=>'$'+x.toLocaleString('en-US')
const delay=360000
const clocks=n=>floor(n/60)+':'+String(n%60).padStart(2,'0')
const ready=n=>n?.active&&n.hp>0
const counterDuration=8,vaultDuration=6
export function makeBanks(g,saved){
 const cooldowns={}
 for(const b of branches){
  const expiry=saved?.bankCooldowns?.[b.id]
  if(Number.isSafeInteger(expiry)&&expiry>Date.now())cooldowns[b.id]=min(expiry,Date.now()+delay)
 }
 let active=null,hud=null,aimHold=0,ignored=false
 const inside=()=>activeBranch(g)
 const point=kind=>g.inside?.points.find(q=>q.kind===kind)
 const tellers=()=>g.inside?.room.people.filter(n=>n.job==='teller'&&ready(n))||[]
 const remaining=branch=>max(0,ceil(((cooldowns[branch?.id]||0)-Date.now())/1000))
 const closed=branch=>{
  if(!branch)return 'Lobby closed'
  const seconds=remaining(branch)
  if(seconds)return 'Reopens in '+clocks(seconds)
  if(g.canRobBank?.(branch)===false)return branch.story?'Speak to the crew first':'Finish the current job first'
  if(!tellers().length)return 'No tellers on duty'
  return ''
 }
 function counterLabel(){
  if(active)return active.branch===inside()?'Cash bag   '+cashText(active.amount):'Finish the current job'
  return closed(inside())||'Rob '+inside().name
 }
 function vaultLabel(){
  if(!active||active.branch!==inside())return 'Vault   /   Visit the counter first'
  if(active.phase==='escape')return 'Finish the escape'
  if(active.vault>=vaultDuration)return 'Vault emptied'
  if(active.fill<counterDuration)return 'Vault   /   Wait for the tellers'
  if(active.phase==='vault')return 'Opening vault'
  return 'Open vault   +$1,500   ·   6s'
 }
 function witness(){
  return !!g.inside?.room.monitors?.some(m=>!m.broken)
 }
 function counter(aimed=false){
  const branch=inside()
  if(!branch||g.death||g.car||g.travel||g.entry||g.rest)return
  if(active){g.notify(counterLabel());return}
  const block=closed(branch)
  if(block){g.notify(branch.name+'   /   '+block);return}
  if(!aimed&&dist(g.player,point('counter'))>2.2)return
  active={branch,amount:0,fill:0,vault:0,phase:'fill',alarm:g.t+(witness()?1.1:6),alerted:false}
  g.notify('Teller    “All right. Take the bag.”',2.1)
  g.sound.fx('phone')
  g.onBankStart?.(branch)
  status()
 }
 function vault(){
  if(!active||active.branch!==inside()||active.phase!=='ready'){
   g.notify(vaultLabel());return
  }
  if(dist(g.player,point('vault'))>2.2)return
  active.phase='vault';g.sound.fx('doorbell')
  status()
 }
 function cancel(){
  active=hud=null;aimHold=0;ignored=false
 }
 function status(){
  const {branch,phase,amount,fill,vault}=active
  let label,progress=1,target
  if(phase==='escape'){
   label=!active.alerted?'Get clear of the bank':g.stars?'Lose the patrol':'Get away from the bank'
   target=null
  }else if(phase==='fill'){
   target=point('counter')
   progress=fill/counterDuration
   label=dist(g.player,target)>4.3?(fill?'Return to the counter':'Go to the teller counter'):'Filling the bag   ·   '+ceil(counterDuration-fill)+'s'
  }else if(phase==='vault'){
   target=point('vault')
   progress=vault/vaultDuration
   label=dist(g.player,target)>2.7?'Return to the vault':'Opening the vault   ·   '+ceil(vaultDuration-vault)+'s'
  }else if(phase==='ready'){
   label='Leave or visit the vault   +$1,500'
   target=point('vault')
  }else{
   label='Take the cash outside'
   target=point('exit')
  }
  hud={title:branch.name,label,cash:amount,progress,goal:target?{x:target.x,z:target.z,label}:null}
 }
 function aimedAtTeller(){
  if(!g.aim||g.weapon<2||g.car||g.travel||g.entry||g.rest||g.death)return false
  const {x,z,y}=g.player
  const s=sin(g.yaw),c=cos(g.yaw)
  for(const n of tellers()){
   const dx=n.x-x,dz=n.z-z,t=-(dx*s+dz*c)
   if(t<0||t>12||Math.abs(dx*c-dz*s-.70)>.59)continue
   if(Math.abs(y+1.50-n.y-1.16-Math.tan(g.pitch)*t)>.65)continue
   let blocked=false
   for(let j=.24;j<t;j+=.24)if(g.space.solid(x+dx*j/t,z+dz*j/t,.03,y+1.4)){blocked=true;break}
   if(!blocked)return true
  }
  return false
 }
 function update(dt){
  const branch=inside()
  if(!active){
   if(branch&&aimedAtTeller()){
    aimHold+=dt
    if(!ignored&&aimHold>=.22){ignored=true;counter(true)}
   }else{aimHold=0;ignored=false}
   return
  }
  const a=active
  if(g.death){
   cancel();g.onBankLost?.(a.branch);return
  }
  if(!a.alerted&&g.t>=a.alarm){
   a.alerted=true;g.alert(3,a.branch);g.sound.fx('alarm')
  }
  if(a.phase!=='escape'&&a.branch!==branch){
   // A stair or elevator ride does not count as a clean exit.
   if(g.inside?.b.branch===a.branch){
    const goal=point('lift')
    hud={title:a.branch.name,label:'Take the lift to the lobby',cash:a.amount,progress:0,goal:goal&&{...goal,label:'Return to lobby'}}
    return
   }
   if(!a.amount){
    // An interrupted job can never convert an empty bag into income.
    if(!a.alerted)g.alert(3,a.branch)
    cancel();g.notify('Empty bag   /   Job interrupted');g.onBankLost?.(a.branch);return
   }
   a.phase='escape'
   if(a.alerted&&g.stars<3)g.alert(max(.01,3-(g.heat||0)),a.branch)
  }
  if(a.phase==='fill'&&dist(g.player,point('counter'))<=4.3){
   if(!tellers().length){
    if(!a.alerted)g.alert(3,a.branch)
    cancel();g.notify('No tellers left   /   Job interrupted');g.onBankLost?.(a.branch);return
   }
   a.fill=min(counterDuration,a.fill+dt)
   const newAmount=floor(a.fill*2)*75
   if(newAmount>a.amount)g.sound.fx('pay',.34)
   a.amount=newAmount
   if(a.fill>=counterDuration){a.phase='ready';g.sound.fx('pickup')}
  }else if(a.phase==='vault'&&dist(g.player,point('vault'))<=2.7){
   a.vault=min(vaultDuration,a.vault+dt)
   if(a.vault>=vaultDuration){a.phase='full';a.amount+=1500;g.sound.fx('pickup')}
  }else if(a.phase==='escape'&&a.alerted&&!g.stars&&!g.inside&&dist(g.player,a.branch)>34){
   // Carried cash is deliberately transient. Commit the credit and cooldown
   // in the same save so a reload cannot collect an in-progress bag.
   cooldowns[a.branch.id]=Date.now()+delay
   g.money+=a.amount
   cancel()
   g.notify(a.branch.name+'   /   +'+cashText(a.amount),4)
   g.sound.fx('success');g.onBankEscape?.(a.branch,a.amount);g.save()
   return
  }
  status()
 }
 return {cooldowns,remaining,counter,vault,counterLabel,vaultLabel,witness,cancel,update,
  get active(){return active},get hud(){return hud},branches}
}
