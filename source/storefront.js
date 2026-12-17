import {fleet,looks,wheels,spec,streetCar} from './motors.js'
import {districtAt} from './atlas.js'
import {arms} from './play.js'
import {protagonists} from './afterlight.js'
import {postcard} from './postcards.js'
const {min,max,round,ceil}=Math
import {cash,ink,panel,card,paper,mute as muted,mint,gold,coral} from './style.js'
const titles={directory:'Shops & homes',closet:'Duskline Studio',garage:'Copper Yard',homes:'Sundial Realty',fleet:'Slipstream Motors',food:'Jetty Lunch',kit:'Equipment'}
const symbols={directory:'shop',closet:'clothes',garage:'tool',homes:'home',property:'home',fleet:'car',food:'food',kit:'gear'}
const cuts={
 fleet:['All','Cars','Bikes','Water','Air','Owned'],
 homes:['All','Owned','For sale'],
 closet:['All','Outfits','Accessories'],
 garage:['All','Paint','Upgrades'],
 kit:['All','Power','Upgrades','Supplies'],
 food:['All','Drinks','Meals']
}
const badge={fleet:'Fleet',garage:'Tuning',homes:'Properties',closet:'Style',food:'Meals',kit:'Supplies'}
const notes={
 fleet:'Order a ride from the street or choose a craft to collect at its berth.',
 garage:'Preview finishes, fit new wheels or upgrade a vehicle parked nearby.',
 homes:'Buy your own place on the coast. Each home comes with a locker and garage.',
 closet:'Find a new outfit or change your accessories, hair and ink.',
 food:'Order lunch and restore your health. Delivery is included.',
 kit:'Refill equipment and choose upgrades for your personal devices.'
}
const makeView=(tab,index=0)=>({tab,index,page:0,filter:0,chosen:0})
const vehicle=m=>({kind:'motor',model:m,sky:m.air?'airport':m.water?'keys':'downtown'})
const house=h=>({kind:'house',id:h.id,sky:districtAt(h.x,h.z).id})
const sample={
 fleet:vehicle(spec('sport')),garage:vehicle(spec('pip')),
 homes:{kind:'house',id:'marinaHome',sky:'keys'},closet:{kind:'apparel',index:0},
 food:{kind:'lunch',index:1},kit:{kind:'gear',symbol:'shield'}
}

export function catalog(g,ops){
 const {town,homes,services,styles,shades,palettes,showVehicle,style,mod,buy,pin,near,order,say,stash,parkData,deliver,property,outfit,close}=ops
 const e=g.exp
 let view=makeView('directory'),stack=[],invoice=null,reset
 function open(tab,index=0){view=makeView(tab,index);stack=[];invoice=null}
 function changed(){ops.clear();reset?.()}
 function go(tab,index=0){stack.push(view);view=makeView(tab,index);changed()}
 function undo(){
  if(invoice)invoice=null
  else if(stack.length)view=stack.pop()
  else return false
  changed();return true
 }
 function key(code){return code==='Escape'&&undo()}
 // All checkout actions are proposals. The confirm button is the only route
 // to the transaction. The original game operations still validate proximity
 // and funds when the receipt is applied.
 function listing(){
  const {tab,index}=view
  const cards=[]
  function row(label,run,right,description,art,options={}){
   cards.push({label,run,right,description,art,symbol:symbols[tab],...options})
  }
  function offer(label,price,run,description,art,options={}){
   row(label,run,options.tag||cash(price),description,art,{price,...options})
  }
  if(tab==='directory'){
   for(const id of ['fleet','garage','homes','closet','food','kit']){
    row(titles[id],()=>go(id),badge[id],notes[id],sample[id],{symbol:symbols[id]})
   }
   row('Nearest vendor',()=>pin(town.vendor()),'GPS','Meet a street vendor nearby. Fresh lunch costs $8.',{kind:'lunch',index:2},{symbol:'map'})
   row('Bank balance',()=>pin(town.atm()),cash(g.bank),'Find a nearby cash point to deposit or withdraw funds.',{sky:'downtown'},{symbol:'bank'})
  }else if(tab==='homes'){
   homes.forEach((h,i)=>{
    const owner=!!e.homes[h.id],where=districtAt(h.x,h.z).name
    row(h.name,()=>go('property',i),owner?'Owned':cash(h.price),h.kind+' in '+where+'. '+(owner?'Visit to use your wardrobe, garage and locker.':'Includes a private garage and equipment locker.'),house(h),{group:owner?'Owned':'For sale',kicker:h.kind})
   })
  }else if(tab==='property'){
   const h=homes[index],a=e.homes[h.id],m=a?.car,here=near(h),art=house(h),place=districtAt(h.x,h.z).name
   const sub=h.kind+' in '+place+'. '+(a?here?'Use your local services here.':'Visit to use your services.':'Includes a garage, locker and wardrobe.')
   row('Set waypoint',()=>pin(h),place,sub,art,{symbol:'map',title:h.name,kicker:a?'Owned':'For sale'})
   if(!a)offer('Buy property',h.price,()=>property(h),sub,art,{title:h.name,kicker:h.kind})
   else{
    const local={disabled:!here,kicker:h.name}
    row('Save game',()=>{if(g.save())say('Saved at '+h.name)},here?'Ready':'Visit home','Record your progress on this device.',art,{...local,symbol:'check'})
    row('Change clothes',()=>go('closet'),'Wardrobe','Visit Duskline Studio from your wardrobe.',{kind:'apparel',index:g.outfit},{...local,symbol:'clothes'})
    row(a.put?'Retrieve equipment':'Stash equipment',()=>stash(h),a.held?arms[a.equipment]:'Locker',a.put?'Take the stored equipment and reserves you have room to carry.':'Store your selected equipment and all reserves here.',{kind:'gear',symbol:'gear'},{...local,symbol:'gear'})
    const c=showVehicle(),ok=streetCar(c)&&c.damage<1
    row('Store nearby vehicle',()=>{a.car=parkData(c);g.garage=a.car;g.save();say('Stored '+spec(c.id).name)},ok?spec(c.id).name:'Bring a car','Save this vehicle in your home garage. Any previous record will be replaced.',ok?vehicle(spec(c.id)):art,{...local,symbol:'car',disabled:!here||!ok})
    row('Retrieve stored car',()=>{if(deliver(m,h))g.save()},m?spec(m.id||m.type).name:'Empty bay','Collect your saved vehicle on foot outside the property.',m?{...vehicle(spec(m.id||m.type)),paint:m.color,rim:m.mods?.wheels}:art,{...local,symbol:'car',disabled:!here||!m})
   }
  }else if(tab==='fleet'){
   for(const m of fleet){
    const owned=e.owned.includes(m.id)
    const group=m.air?'Air':m.water?'Water':m.type==='bike'?'Bikes':'Cars'
    const text=m.air?'Collect at Sora Field.':m.water?'Collect at the marked berth.':'Stand by a road to collect.'
    offer(m.name,owned?0:m.price,()=>order(m),text+' '+(owned?'Delivery is free.':'Includes free future deliveries.'),vehicle(m),{
     group,owned,symbol:m.air?m.type:m.water?'boat':'car',kicker:m.className,tag:owned?'Owned  ·  Deliver':null,detail:round(m.top*3.6)+' km/h   ·   '+m.className
    })
   }
  }else if(tab==='closet'){
   styles.forEach((label,i)=>{
    const worn=g.outfit===i
    offer(label,15,()=>buy(15,()=>{outfit(g,i);e.styles[g.hero]=i;say(label+' equipped')}),'A complete change of color for '+protagonists[g.hero]+'. Accessories stay on.',{kind:'apparel',index:i},{group:'Outfits',tag:worn?'Worn':null,disabled:worn,kicker:worn?'Equipped':'Outfit'})
   })
   for(const [i,k] of Object.keys(looks).entries()){
    const at=e.looks[g.hero][k],next=(at+1)%4
    const before=looks[k][at],after=looks[k][next]
    offer(['Hat','Glasses','Tattoo','Haircut'][i],12,()=>style(k),'Currently wearing '+before+'. '+(k==='hair'&&e.looks[g.hero].hat?'Remove the hat to see your hair.':'Choose again to cycle styles.'),{kind:'apparel',accessory:k,variant:next,person:protagonists[g.hero]},{title:after,kicker:['Hat','Glasses','Tattoo','Haircut'][i],group:'Accessories',detail:after})
   }
  }else if(tab==='garage'){
   const c=showVehicle()
   if(!streetCar(c)){
    row('Route to garage',()=>pin(services[3]),'GPS','Bring a road vehicle or stand within reach of one.',sample.garage,{symbol:'map'})
    row('Browse vehicles',()=>go('fleet'),'Order','Choose from the Slipstream Motors catalog.',sample.fleet,{symbol:'car'})
   }else{
    const m=spec(c.id||c.type),rim=((c.mods?.wheels||0)+1)%4,engine=c.mods?.engine||0
    const current={...vehicle(m),paint:c.color,rim:c.mods?.wheels}
    palettes.forEach((color,i)=>{
     const fitted=c.color===color
     offer(shades[i],38,()=>mod(c,{color},38),'Repainting repairs body damage and clears the pursuit.',{...current,paint:color},{group:'Paint',swatch:'#'+color.toString(16).padStart(6,'0'),kicker:m.name,tag:fitted?'Fitted  ·  $38':null})
    })
    offer('Wheels',32,()=>mod(c,{wheels:rim},32),'Fit '+wheels[rim]+' wheels. Current set is '+wheels[c.mods?.wheels||0]+'.',{...current,rim},{group:'Upgrades',kicker:m.name,detail:wheels[rim]})
    offer('Engine upgrade',66,()=>mod(c,{engine:engine+1},66),engine>=3?'All three levels are fitted.':'Increase acceleration and top speed. Current level is '+engine+' of 3.',current,{group:'Upgrades',kicker:m.name,tag:engine>=3?'Maximum':null,disabled:engine>=3,detail:'Level '+min(3,engine+1)})
   }
  }else if(tab==='kit'){
   for(const [i,label] of ['Tide pulse','Aegis'].entries()){
    const n=e.tools[i],full=n>=24
    offer(label,24,()=>buy(24,()=>{e.tools[i]=min(24,n+6);say('Charged')}),full?'All 24 charges are ready.':'Refill '+min(6,24-n)+' charges. '+(i?'Aegis restores armor.':'The pulse briefly unbalances nearby characters.'),{kind:'gear',symbol:i?'shield':'w6',charges:ceil(n/4)},{symbol:i?'shield':'w6',kicker:n+' of 24 charges',group:'Power',tag:full?'Full':null,disabled:full})
   }
   offer('Resonance module',79,()=>buy(79,()=>{e.enhanced=true;say('Improved pulse range and armor')}),'Boosts both pulse range and the armor recovered by Aegis.',{kind:'gear',symbol:'plus'},{symbol:'plus',group:'Upgrades',tag:e.enhanced?'Fitted':null,disabled:e.enhanced})
   const n=(e.tint+1)%5,names=['Sky','Coral','Sun','Lime','Lilac']
   offer('Prism attachment',9,()=>buy(9,()=>{e.tint=n;say(names[n]+' fitted')}),'Change the pulse ring from '+names[e.tint]+' to '+names[n]+'.',{kind:'gear',symbol:'star',accent:['#6ce9ff','#ff664a','#ffcc66','#d3ee89','#e4acff'][n]},{symbol:'star',group:'Upgrades',detail:names[n]})
   const full=g.reserve.slice(2).every(n=>n>=1000)
   offer('Ammo pack',28,()=>buy(28,()=>{for(let i=2;i<6;i++)g.reserve[i]=min(1000,g.reserve[i]+24);say('Reserve replenished')}),'Adds up to 24 units to each reserve.',{kind:'gear',symbol:'gear'},{group:'Supplies',tag:full?'Full':null,disabled:full})
  }else if(tab==='food'){
   for(const [i,name] of ['Cold guava','Pier sandwich','Sunset plate'].entries()){
    const hp=[15,32,66][i],price=[4,8,16][i]
    offer(name,price,()=>buy(price,()=>{g.hp=min(100,g.hp+hp);say('Health   '+round(g.hp))}),'Restores up to '+hp+' health. '+['Fresh guava over ice.','A toasted roll with fresh greens.','A hot sandwich and a side of fries.'][i],{kind:'lunch',index:i},{group:i?'Meals':'Drinks',kicker:round(g.hp)+' / 100 health',disabled:g.hp>=100,detail:'+'+hp+' HP'})
   }
   row('Visit Jetty Lunch',()=>pin(services[2]),'GPS','Set a route to the lunch counter.',{sky:'beach'},{symbol:'map'})
  }
  return cards
 }
 function panelPage(t,back){
  const {box,fit,caps,btn,txt,icon,stroke,hit,W,H}=t
  reset=t.resetFocus
  const {tab,index}=view
  const title=tab==='property'?homes[index].name:titles[tab]
  const ready=listing(),filters=tab==='garage'&&ready.length===2?null:cuts[tab]
  const count=tab==='fleet'?8:10
  const rows=filters&&view.filter?ready.filter(o=>filters[view.filter]==='Owned'&&(tab==='fleet')?o.owned:o.group===filters[view.filter]):ready
  const pages=max(1,ceil(rows.length/count))
  view.page=min(view.page,pages-1)
  const shown=rows.slice(view.page*count,view.page*count+count)
  const w=924,h=558,x=(W-w)/2,y=(H-h)/2,left=x+26,z=x+440,width=w-466
  box(0,0,W,H,'#03091587')
  box(x,y,w,h,panel,20);stroke(x,y,w,h,'#3a5367',20)
  box(left,y+22,54,54,card,15)
  icon(symbols[tab],left+27,y+49,29,mint)
  caps(invoice?'Review order':'Coastline   /   '+protagonists[g.hero],left+70,y+32,mint,10)
  fit(title,left+70,y+60,461,29,paper,850)
  caps('Cash',x+w-28,y+30,muted,10,'right')
  fit(cash(g.money),x+w-28,y+58,208,24,gold,800,'right')
  box(left,y+94,w-52,1,'#304355')
  const bottom=y+h-67
  const display=a=>{
   if(!a)return
   postcard(t,left,y+116,388,207,a.art)
   caps(a.kicker||a.group||a.right||title,left,y+349,mint,11)
   fit(a.title||a.label,left,y+379,384,25,paper,800)
   t.lineText(a.description,left,y+410,382,15,muted)
   if(a.detail)fit(a.detail,left,y+461,370,14,gold,760)
  }
  if(invoice){
   const a=invoice
   display(a)
   const cost=a.price
   const ok=cost<=g.money
   box(z,y+116,width,278,ink,16)
   caps(a.owned?'Vehicle delivery':'Order summary',z+21,y+147,mint,11)
   const rows=[['Item',a.title||a.label],['Payment',cost?'Cash':'No charge'],['Price',cash(cost)]]
   for(const [i,[label,data]] of rows.entries()){
    const top=y+190+i*46
    txt(label,z+21,top,15,muted)
    fit(data,z+width-21,top,width-140,16,paper,700,'right')
   }
   box(z+21,y+311,width-42,1,'#33485b')
   txt(ok?'Cash after order':'Shortfall',z+21,y+352,16,paper,700)
   fit(cash(Math.abs(g.money-cost)),z+width-21,y+352,189,24,ok?mint:coral,850,'right')
   btn(z,y+418,width,53,'Confirm',()=>{
    if(invoice!==a||cost>g.money)return
    invoice=null;changed();a.run()
   },ok?cost?cash(cost):'Free':'Need '+cash(cost-g.money),true,!ok,'check')
   btn(z,bottom,width,43,'Cancel',undo,'Esc',false,false,'left')
   return
  }
  let active=shown[min(view.chosen,shown.length-1)]
  const pair=tab==='closet'
  const rowCount=pair?ceil(shown.length/2):shown.length
  const height=filters?min(pair?62:55,Math.floor((pages>1?292:322)/max(1,rowCount))):min(58,Math.floor(360/max(1,rowCount)))
  const rw=pair?width/2-4:width
  for(const [j,a] of shown.entries()){
   const u=z+(pair?j%2*(rw+8):0)
   const v=y+(filters?162:116)+(pair?Math.floor(j/2):j)*height
   const action=()=>{
    if(invoice||a.disabled)return
    view.chosen=j;ops.clear()
    if(a.price!==undefined){invoice=a;changed()}
    else a.run()
   }
   const right=pair&&a.group==='Accessories'?'$12':a.right
   const on=btn(u,v,rw,height-5,a.label,action,right,false,!!a.disabled,pair?null:a.symbol)
   if(a.swatch){
    const cx=u+rw-128,cy=v+(height-5)/2
    t.dot(cx,cy,9,on?ink:muted)
    t.dot(cx,cy,7,a.swatch)
   }
   if(on){active=a;view.chosen=j}
  }
  if(filters){
   const step=(width+5)/filters.length
   for(const [j,label] of filters.entries()){
    const u=z+j*step,active=j===view.filter
    const pressed=hit(u,y+116,step-5,33,()=>{view.filter=j;view.page=view.chosen=0;changed()})
    box(u,y+116,step-5,33,active?mint:pressed?'#30495e':ink,10)
    if(pressed)stroke(u,y+116,step-5,33,mint,10)
    fit(label,u+(step-5)/2,y+133,step-15,13,active?ink:pressed?paper:muted,740,'center')
   }
  }
  if(!shown.length){
   active={label:'No vehicles yet',description:'When you purchase a vehicle, return here for free delivery.',art:sample.fleet,kicker:'Owned'}
   icon('car',z+width/2,y+260,44,muted)
   txt('Your garage is empty',z+width/2,y+310,18,paper,750,'center')
   btn(z,y+354,width,46,'All vehicles',()=>{view.filter=0;changed()},'Browse')
  }
  if(pages>1){
   const change=i=>{view.page=(view.page+i+pages)%pages;view.chosen=0;changed()}
   btn(z,y+450,138,35,'Previous',()=>change(-1),'',false,false,'left')
   txt((view.page+1)+' / '+pages,z+width/2,y+467,14,muted,700,'center')
   btn(z+width-138,y+450,138,35,'Next',()=>change(1),'',false,false,'right')
  }
  display(active)
  if(ops.feedback)fit(ops.feedback,z+width,y+513,width-149,15,gold,700,'right')
  else fit(tab==='directory'||tab==='homes'?'Select a service':'Select an item for details',z+width,y+513,width-149,13,muted,600,'right')
  btn(left,bottom,142,43,'Back',()=>{if(!undo())back()},'Esc',false,false,'left')
  if(tab==='closet')btn(left+154,bottom,157,43,'View outfit',close,'',false,false,'clothes')
  btn(z,bottom,127,43,'Resume',close)
 }
 return {open,panel:panelPage,key,get tab(){return view.tab},get confirming(){return !!invoice}}
}
