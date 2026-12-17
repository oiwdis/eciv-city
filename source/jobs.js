import {streetCar} from './motors.js'
export const sites=[
 {x:-388,z:167,name:'Maris Apartments',type:'Home',symbol:'H'},
 {x:-188,z:45,name:'Pier Supply',type:'Ammo',symbol:'+'},
 {x:-288,z:-154,name:'Vela',type:'Clothes',symbol:'V'},
 {x:112,z:242,name:'New Hue',type:'Repaint',symbol:'G'},
 {x:12,z:-148,name:'City Patrol',type:'Station',symbol:'P'},
 {x:212,z:-56,name:'South Clinic',type:'Hospital',symbol:'✚'}
]
export const ramps=[[-104,250],[296,-150],[-304,-250]]
export const relics=[[-424,-317],[-452,120],[50,477],[-150,482],[312,255],[-112,265],[387,-275],[-258,-389],[312,-167],[85,-213],[-89,45],[-312,136]]
export const kits=[[-411,123],[-189,-58],[92,134],[212,316],[-313,-263],[-12,-342],[290,42],[387,295],[-412,-148],[188,-155],[-188,332],[278,389]]
export const area=(x,z)=>z>=382&&Math.abs(x)<330?'Gantry Harbor':Math.abs(x)>381&&x>-387||z<-381||z>395?'Coastway Loop':x<-340?'Sunwash Beach':x<-155||z<-220||x>220?'Citrine Heights':'Crown Center'
export const jobs=[
 ['No Loose Ends','Ivo missed the last ferry. Get him off the strip before the harbor patrol closes in.',550],
 ['Custom Order','Sera needs a blue coupe for a false delivery. Take the marked car to New Hue.',850],
 ['Night Freight','The Coil crew has our berth numbers. Clear the loading lane so Ivo can read the ledger.',1200],
 ['Running Lights','Their courier has the vault schedule. Stay close on the Coastway while Sera copies the signal.',1450],
 ['White Water','Take the launch from the east pier. Carry the schedule past the patrol line to Sunwash.',1850],
 ['The Deep Cut','The Coil payroll is on the west pier. Take the cases and get home. The harbor is ours by sunrise.',4200],
 ['Breakwater Sprint','Run the west coast checkpoints. Beat 75 seconds to collect the purse.',380],
 ['Crown Circuit','Cut through downtown and finish at the waterfront within 90 seconds.',490],
 ['Night Fare','Pick up a passenger in a four-wheeled car. Choose Night Fare again for the next rider.',260],
 ['Closing Tide','The harbor syndicate left one account open. Collect its cash at Ostra Vale and bring the bag clear of pursuit.',1800]
]
const routes=[
 [[-400,50],[-400,-180],[-400,-396],[-155,-400],[0,-398],[0,-210]],
 [[100,200],[100,-100],[-100,-100],[-100,100],[0,100],[0,300],[200,300],[200,395]]
]
function target(x,z,label,r=14){return {x,z,label,r}}
const landcar=g=>streetCar(g.car)
const four=g=>landcar(g)&&g.car.type!=='bike'
export const reward=(g,j)=>{
 const [name,,pay]=jobs[j.id]
 g.money+=pay
 if(j.id===g.progress&&j.id<6)g.progress++
 if(j.id===9)g.progress=7
 if(g.completed&&!g.completed.includes(j.id))g.completed.push(j.id)
 const won=j.racer&&j.raceLeg<j.course.length
 if(won)g.money+=150
 if(j.racer){j.racer.active=false;j.racer.reserved=false}
 if(j.id===8)g.fares=(g.fares||0)+1
 g.job=null;g.cut=j.id===5?4:0;g.clearTeam();g.sound.fx('success');g.save()
 g.crew?.complete(j,pay+(won?150:0))
 g.notify(j.id===5?'The harbor is yours  ·  +$4,200':name+'  ·  +$'+(pay+(won?150:0))+(won?'  First place':''),5)
}
export function cancel(g,msg='Job cancelled'){
 if(!g.job)return
 if(g.job.ride)g.job.ride.reserved=false
 if(g.job.racer){g.job.racer.reserved=false;g.job.racer.active=false}
 g.clearTeam();const failed=g.job
 g.job=null;g.cut=0;g.sound.fx('fail');g.notify(msg)
 g.crew?.fail(failed,msg)
}
export function begin(g,id){
 if(!Number.isInteger(id)||id<0||id>=jobs.length||id<6&&id>g.progress||id===9&&g.progress<6)return
 if(g.job)cancel(g)
 const j=g.job={id,step:0,goal:null,elapsed:0,sync:0,ride:null}
 g.waypoint=null;g.menu='';g.cut=2.8;g.sound.fx('phone')
 if(id===6||id===7){
  j.course=routes[id-6];j.raceLeg=1
  const [x,z]=j.course[0]
  j.racer=g.special('compact',x-3.1,z,0,0x9151c5)
  j.racer.noEntry=true
 }
 if(id===8){
  const fares=[[206,-56,-400,145,'South Clinic','Sunwash Beach'],[-394,172,112,249,'Maris','New Hue'],[-293,-155,2,393,'Vela','Gantry Harbor']]
  j.fare=fares[(g.fares||0)%fares.length]
 }
 if(id===1){
  j.ride=g.special('sport',-194,-165,0,0x1c64ce);j.ride.locked=true
 }
 if(id===4){
  j.ride=g.cars.find(c=>c.type==='boat'&&c===g.car)||g.special('boat',234,450,Math.PI,0xfcf2db)
 }
 if(id===2||id===5){
  // Starting supplies are minimums. Preserve larger store purchases.
  g.reserve[2]=Math.max(g.reserve[2],84);g.reserve[5]=Math.max(g.reserve[5],120)
  g.clips[5]=Math.max(g.clips[5],30);g.armor=Math.max(g.armor,60)
  if(g.weapon===5)g.reload=0
 }
 if(id===3)j.ride=g.special('van',-309,-396,-Math.PI/2,0xe16840)
 updateJob(g,0)
}
export function updateJob(g,dt){
 const j=g.job
 if(!j||g.death)return
 const p=g.player,id=j.id,dist=(x,z)=>Math.hypot(p.x-x,p.z-z),ride=j.ride
 const outside=!g.inside&&!g.travel&&!g.ride&&!g.entry
 const set=(...args)=>{j.goal=target(...args);return outside&&dist(j.goal.x,j.goal.z)<j.goal.r}
 const next=(hint)=>{j.step++;g.sound.fx('pickup');if(hint)g.notify(hint)}
 if(ride&&ride.damage>=1){cancel(g,'The target vehicle was destroyed');return}
 if(id===9){
  const branch=g.banks?.branches?.find(b=>b.story)||g.crew?.branch
  const hud=g.banks?.hud
  if(hud&&g.banks.active?.branch===branch){j.step=1;j.goal=hud.goal||target(branch.x,branch.z,hud.label);return}
  if(branch)set(branch.x,branch.z,g.inside?.b.branch===branch?'Go to the teller counter':'Enter '+branch.name,3)
 }else if(id===0){
  if(!j.step){
   if(set(-400,52,four(g)?'Pick up Ivo on the strip':'Bring a four-wheeled car for Ivo',16)&&four(g)){
    next('Ivo is in  ·  Lose the patrol');(g.alert||g.crime)(1)
   }
  }
  if(j.step&&set(-300,-48,!four(g)?'Get a car for Ivo':g.stars?'Lose the patrol and reach the lockup':'Drive Ivo to the lockup')&&four(g)&&!g.stars)reward(g,j)
 }else if(id===1){
  if(g.car!==ride)set(ride.x,ride.z,'Steal the blue coupe')
  else if(set(106,242,'Deliver the coupe to New Hue',16)){g.clearHeat();ride.reserved=false;reward(g,j)}
 }else if(id===2||id===5){
  const x=id===2?49:-150,z=id===2?400:430
  if(!j.step&&set(x,z,'Reach the '+(id===2?'loading lane':'west pier'),52)){
   next(g.car?'Coil crew ahead  ·  F to get out':'Coil crew ahead  ·  Press 6 for the rifle')
   for(const [dx,dz] of [[-7,2],[6,9],[2,22],[-3,33],[5,40]].slice(0,id===2?4:5))g.enemy(x+dx,z+dz)
  }
  if(j.step===1){
   const foes=g.people.filter(n=>n.team&&n.hp>0)
   if(foes.length){
    const nearest=foes.sort((a,b)=>dist(a.x,a.z)-dist(b.x,b.z))[0]
    set(nearest.x,nearest.z,'Clear the Coil crew  ·  '+foes.length+' left')
   }else if(id===2){reward(g,j);return}
   else next('The cases are on the pier')
  }
  if(j.step===2&&set(-150,482,'Collect the payroll cases',6)){next('Get the cases back to Maris');(g.alert||g.crime)(3)}
  if(j.step===3&&(set(-394,167,g.stars?'Escape the search and return to Maris':'Return to Maris',17)||g.inside?.a?.hero==='home')&&!g.stars)reward(g,j)
 }else if(id===3){
  if(!j.step&&set(ride.x,ride.z,'Approach the orange courier van in a vehicle',63)&&landcar(g))next('Stay within 65 m for 14 seconds')
  if(j.step){
   j.behind=dist(ride.x,ride.z)>105?(j.behind||0)+dt:0
   if(j.behind>9){cancel(g,'The courier escaped');return}
   const pts=[[394,-396],[396,394],[-394,396],[-396,-394]]
   const [x,z]=pts[j.lap||0],turn=Math.atan2(ride.x-x,ride.z-z)
   ride.yaw=turn;ride.speed=Math.min(21,ride.speed+6*dt);ride.x-=Math.sin(turn)*dt*ride.speed;ride.z-=Math.cos(turn)*dt*ride.speed
   if(Math.hypot(x-ride.x,z-ride.z)<7)j.lap=((j.lap||0)+1)%4
   if(outside&&landcar(g)&&dist(ride.x,ride.z)<65)j.sync+=dt
   set(ride.x,ride.z,'Tail the courier  ·  '+Math.floor(100*j.sync/14)+'% copied')
   if(j.sync>=14){ride.reserved=false;ride.speed=0;reward(g,j)}
  }
 }else if(id===4){
  if(g.car!==ride){set(ride.x,ride.z,j.step?'Return to the launch':'Board the launch at the east pier',12);return}
  if(!j.step){next('Head west beyond the pier ends');(g.alert||g.crime)(2)}
  const pts=[[212,520],[-243,515],[-516,468],[-506,116]]
  const channel=()=>set(...pts[j.step-1],'Run the channel  ·  '+j.step+' / 4',31)
  if(channel()){
   if(j.step===4){g.clearHeat();ride.reserved=false;reward(g,j)}
   else{next();channel()}
  }
 }else if(id===6||id===7){
  const pts=routes[id-6],limit=id===6?75:90
  const checkpoint=()=>set(...pts[j.step],j.step?'Checkpoint '+(j.step+1)+' / '+pts.length+'  ·  '+Math.ceil(limit-j.elapsed)+' s':'Drive to the start line',18)
  if(j.step){
   j.elapsed+=dt
   const rival=j.racer
   if(j.raceLeg<pts.length&&rival.damage<1){
    const [px,pz]=pts[j.raceLeg-1],[qx,qz]=pts[j.raceLeg]
    const tx=qx+(px===qx?-3.15:0),tz=qz+(px!==qx?-3.15:0)
    const angle=Math.atan2(rival.x-tx,rival.z-tz)
    rival.yaw=angle
    rival.speed=Math.min(17.7,rival.speed+8*dt)
    rival.x-=Math.sin(angle)*dt*rival.speed;rival.z-=Math.cos(angle)*dt*rival.speed
    if(Math.hypot(tx-rival.x,tz-rival.z)<5){j.raceLeg++;rival.speed=j.raceLeg===pts.length?0:11}
   }
   if(j.elapsed>limit){cancel(g,'You ran out of time');return}
  }
  if(checkpoint()&&landcar(g)){
   if(j.step===pts.length-1)reward(g,j)
   else{
    next(j.step?'':'Beat the violet car for $150 extra')
    checkpoint()
   }
  }
 }else{
  const [x,z,u,v,from,to]=j.fare
  if(!j.step&&set(x,z,four(g)?'Pick up the fare at '+from:'Bring a four-wheeled car to '+from,16)&&four(g))next('Passenger aboard')
  if(j.step&&set(u,v,four(g)?'Take your fare to '+to:'Find a car for your fare',16)&&four(g))reward(g,j)
 }
}
