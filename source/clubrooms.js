import {factions} from './afterlight.js'

// The public frontage stays unmarked. The building's site key selects its
// founding club even if the street outside later changes hands.
const clubs=new Map(factions.flatMap((f,index)=>f.dens.map((title,i)=>[
 f.id+(i+1),{crew:f,index,title,second:i===1}
])))
export function clubFor(room,floor){
 return !floor&&room.site?clubs.get(room.site):undefined
}

// Attach to the existing room batch, keeping the centre aisle and all
// window openings clear. The entrance mat and the suspended double-face
// sign use the same punched-metal pattern in the founding crew's enamel.
export function clubFittings(club,p,cfg,root){
 const {crew,index,title,second}=club
 const {box,sign,at}=p,deep=0x13222a,trim=second?0xdfbd7d:0xc4d2d3
 const paint=crew.paint,H=cfg.h,D=cfg.d*.5
 root.userData.club=title
 const z=D-1.5
 box(0,.006,z,2.38,.006,1.12,deep,7)
 for(const k of [-1,1]){
  box(0,.010,z+k*.474,2.24,.002,.031,paint)
  box(k*1.1,.010,z,.03,.002,.94,paint)
 }
 for(let i=-index-1;i<=index+1;i++)box(i*.155,.011,z,.085,.003,i===0?.62:.36,paint,0,-.39)
 if(H<2.98)return
 const size=H<3.5?.78:1
 const y=Math.min(H-.385,3.17),a=Math.max(-D+2.3,Math.min(D-4.32,.3))
 for(const k of [-1,1]){
  const h=H-y-.25*size
  box(k*1.44,H-h*.5,a,.027,h,.032,deep,31)
  box(k*1.44,H-.022,a,.19,.046,.126,trim,31)
 }
 box(0,y,a,3.78,.543*size,.156,deep,31)
 for(const k of [-1,1]){
  box(0,y+k*.269*size,a,3.82,.026,.175,trim,31)
  box(k*1.88,y,a,.036,.55*size,.18,trim,31)
 }
 for(const face of [0,Math.PI])at(0,a,face,()=>{
  sign(title.toUpperCase(),.202,y, .088,2.98,.386*size,deep,0xffeed0,.39,'800')
  sign(crew.mark,-1.526,y,.088,.505,.39*size,paint,0xffffff,.28)
  for(const k of [-1,1])box(0,y+k*.219*size,.084,3.68,.018,.016,paint,0,0,0,0,1.03)
  for(const k of [-1,1])for(const j of [-1,1])box(k*1.793,y+j*.15*size,.094,.034,.034,.018,trim,31)
 })
 // A low indirect wash under the letterboard.
 cfg.lights.push({x:0,z:a,y:y-.28,local:true,power:.28})
}

