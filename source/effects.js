import { stamps } from './air.js'
import {land,roadUnder} from './atlas.js'

const {sin,cos,random,min,max,abs,round}=Math
const arc=()=>random()*Math.PI*2
const drift=()=>random()*2-1

// Contact heights match the road paint, sidewalk slabs and saltwater surface.
export function ground(x,z){
  if(x < -480 || x > 435 || abs(z)>435){
    if(!land(x,z))return -.438
    if(z>435&&z<490&&(abs(x+150)<12||abs(x-50)<12||abs(x-250)<12))return .056
    return roadUnder(x,z)&&!roadUnder(x,z,9)?.085:.027
  }
  if(x<-428)return .013
  if(x<-409||x>409||abs(z)>409)return .086
  return abs(x-round(x/100)*100)<9 || abs(z-round(z/100)*100)<9 ? .028 : .085
}

export function effects(scene){
  // Separate circular pools keep long-lived marks safe from a shower of sparks.
  const layers=[]
  let capacity=0
  function pool(n){
    const list=Array.from({length:n},()=>({live:false}))
    let cursor=0
    capacity+=n
    layers.push(list)
    return (kind,x,y,z,tile,w,h,life,r,g,b,a,plane=0,rot=arc())=>{
      const p=list[cursor++]
      if(cursor===n)cursor=0
      p.live=true;p.fresh=true;p.kind=kind;p.x=x;p.y=y;p.z=z
      p.tile=tile;p.w=w;p.h=h;p.life=life;p.age=0;p.r=r;p.g=g;p.b=b;p.a=a
      p.plane=plane;p.rot=rot;p.spin=0;p.vx=0;p.vy=0;p.vz=0;p.gravity=0
      p.grow=0;p.bounces=0;p.floor=0;p.delay=0
      return p
    }
  }
  const rubber=pool(236),wall=pool(82),marks=pool(54)
  const cloud=pool(112),particles=pool(186),heat=pool(92),flash=pool(20)
  const sprites=stamps(scene,capacity)
  function scatter(p,velocity,up,g,bounces=0){
    const theta=arc(),v=random()*velocity
    p.vx=sin(theta)*v;p.vz=cos(theta)*v;p.vy=up*(.26+random()*.74)
    p.gravity=g;p.spin=drift()*16;p.bounces=bounces
    p.floor=ground(p.x,p.z)
    return p
  }
  function burst(kind,x,y,z,scale=1,yaw=0,indoorY){
    if(scale<=0)return
    const s=min(4,scale)
    const floor=indoorY==null?ground(x,z):indoorY+.034
    let p
    switch(kind){
      case 'blood':
        if(floor>=0){
          const w=(.36+random()*.25)*min(s,1.2)
          marks(kind,x+drift()*.16,floor,z+drift()*.16,4,w,w*.87,30,.23,.002,.003,.87,1)
        }
        for(let i=0;i<9;i++){
          const w=s*(.026+random()*.039)
          p=particles(kind,x,y,z,2,w,w*1.37,.44+random()*.21,.42,.004,.005,.94)
          scatter(p,2.23,1.44,11);p.floor=floor
        }
        break
      case 'skid':
        if(floor>=0)rubber(kind,x,max(y+.03,floor),z,7,.295,max(.17,scale*1.12),13,.013,.012,.014,.68,1,yaw)
        break
      case 'hole':
        wall(kind,x+sin(yaw)*.024,y,z+cos(yaw)*.024,6,.148*s,.148*s,37,.48,.45,.39,1,2,yaw)
        break
      case 'smoke':
        p=cloud(kind,x+s*.17*drift(),y,z+s*.17*drift(),0,.75*s,.76*s,1.9+random()*.88,.037,.038,.046,.54)
        p.vx=.31+drift()*.33;p.vz=drift()*.34;p.vy=.83+random()*.5
        p.grow=2.54;p.spin=.53*drift()
        break
      case 'fire':
        p=heat(kind,x+s*.29*drift(),y,z+s*.24*drift(),10,.85*s,1.18*s,.46+random()*.27,5,1.53,.118,.93,0,.32*drift())
        p.vx=drift()*.37;p.vz=drift()*.31;p.vy=1.5+random()*.86;p.spin=.49*drift()
        if(random()<.4){
          p=heat('ember',x,y+.18,z,2,.05*s,.135*s,.7+random()*.48,7,1.73,.14,1)
          scatter(p,1.61,3.7,1.21)
        }
        break
      case 'explosion':
        if(floor>=0)marks(kind,x,floor,z,5,4.86*s,4.4*s,29,.01,.009,.01,.94,1)
        flash(kind,x,y+.22,z,1,8.2*s,7.3*s,.31,11,4.6,1.29,1)
        for(let i=0;i<14;i++){
          const a=arc(),radius=random()*s*1.46
          const xx=x+sin(a)*radius,zz=z+cos(a)*radius
          p=cloud('smoke',xx,y+.28,zz,0,1.32*s,1.36*s,2.1+random()*1.65,.019,.022,.028,.87)
          p.vx=.5+sin(a)*.73;p.vz=cos(a)*.74;p.vy=1.05+random()*1.25
          p.grow=2.92;p.delay=random()*.27;p.spin=drift()
          p=heat('flare',xx,y,zz,0,1.55*s,1.74*s,.46+random()*.53,7,1.94,.153,.98)
          p.vx=sin(a)*1.26;p.vz=cos(a)*1.26;p.vy=.7+random()*2.8
          p.delay=random()*.13;p.grow=1.41;p.spin=drift()*1.5
        }
        for(let i=0;i<52;i++){
          p=heat('ember',x,y+.16,z,2,.046*s,.194*s,.72+random()*1.24,9,2.5,.16,1)
          scatter(p,11*s,9.5*s,12,1)
        }
        break
      case 'spark':
        for(let i=0;i<8;i++){
          p=heat('ember',x,y,z,2,.025*s,.11*s,.19+random()*.29,7,2.94,.68,1)
          scatter(p,4.9,3.8,12,1)
        }
        break
      case 'glass':
        for(let i=0;i<21;i++){
          const w=s*(.02+random()*.087)
          p=particles(kind,x+.13*drift(),y,z+.13*drift(),3,w,w*1.41,.76+random()*1.63,.57,.92,1.16,.84)
          scatter(p,3.1,2.7,12,2)
        }
        break
      case 'muzzle':
        flash(kind,x,y,z,11,.45*s,.45*s,.079,14,6.1,.69,1)
        flash(kind,x,y,z,1,.98*s,.98*s,.114,3.35,1.08,.09,.66)
        p=cloud('smoke',x,y,z,0,.21*s,.24*s,.49,.44,.46,.48,.38)
        p.vy=.48;p.vx=.16;p.grow=1.9
        break
      case 'shell':
        p=particles(kind,x,y,z,8,.027*s,.064*s,2.83,1.13,.86,.51,1)
        scatter(p,.53,1.77,9.81,3);p.floor=floor
        p.vx+=cos(yaw)*1.52;p.vz-=sin(yaw)*1.52
        break
      case 'wake':{
        // Lay down overlapping fans of churn in the boat's local frame.
        // Old foam drifts outward so the trail bends through a turn.
        const co=cos(yaw),si=sin(yaw)
        for(let side=-1;side<=1;side++){
          const span=side*(.852+.13*drift()),along=.35*drift()
          const xx=x+co*span+si*along,zz=z-si*span+co*along
          const a=yaw+side*.225+.12*drift()
          p=cloud(kind,xx,y,zz,0,(side?1.29:2.27)*s,5.42*s,.86+.26*random(),.68,.94,.97,side?.72:.43,1,a)
          p.grow=.86;p.vx=side*co*2.97;p.vz=-side*si*2.97
          p=particles(kind,xx,y+.021,zz,4,1.62*s,4.6*s,.63+.23*random(),.89,1,1.12,.72,1,a)
          p.grow=1.22;p.vx=side*co*2.89;p.vz=-side*si*2.89
          const w=s*(.033+.053*random())
          p=particles(kind,xx,y+.061,zz,2,w,w*1.42,.38,.75,.96,1,.77)
          scatter(p,1.57,1.86*s,10);p.floor=y
        }
        break
      }
      case 'paddle':
      case 'splash':
        if(kind==='paddle'){
          p=cloud('ring',x,y+.048,z,0,1.68*s,1.05*s,.84,.62,.86,.98,.67,1)
          p.grow=1.65
        }else{
          p=cloud('ring',x,y+.03,z,9,.72*s,.72*s,1.18,.68,.89,1,.65,1)
          p.grow=3.1
        }
        for(let i=0;i<8;i++){
          const w=s*(.037+.068*random())
          p=particles(kind,x+.17*drift(),y+.05,z+.17*drift(),2,w,w*1.54,.32+random()*.38,.68,.91,1.15,.86)
          scatter(p,2.3*s,2.83*s,10.3)
          p.floor=y
        }
        break
    }
  }

  function update(dt,t){
    for(const layer of layers)for(const p of layer){
      if(!p.live)continue
      const d=p.fresh?0:dt
      p.fresh=false
      if(p.delay>0){p.delay-=d;continue}
      p.age+=d
      if(p.age>=p.life){p.live=false;continue}
      const f=p.age/p.life
      if(p.kind==='wake'&&p.plane){p.x+=p.vx*d;p.z+=p.vz*d}
      if(!p.plane){
        p.x+=p.vx*d;p.z+=p.vz*d;p.vy-=p.gravity*d;p.y+=p.vy*d
        p.rot+=p.spin*d
        if(p.gravity>0 && p.y<p.floor){
          if(!p.bounces){p.live=false;continue}
          p.bounces--
          p.y=p.floor+.011;p.vy=abs(p.vy)*.37;p.vx*=.68;p.vz*=.68;p.spin*=.57
          if(!p.bounces){
            p.rot+=.7;p.plane=1
          }
        }
      }
      let size=1+p.grow*f,r=p.r,g=p.g,b=p.b
      let a=p.a*min(1,(1-f)*(p.plane?3.8:2.34))
      if(p.kind==='smoke'||p.kind==='ring'||p.kind==='wake')a*=1-f
      else if(p.kind==='fire'||p.kind==='flare'){
        size*=1-f*.59;g*=(1-f)**2;b*=1-f;r*=1-f*.82
      }else if(p.kind==='ember')size*=1-f*.76
      else if(p.kind==='glass')a*=.67+.33*sin(p.rot*2)
      else if(p.kind==='muzzle'||p.kind==='explosion'&&!p.plane)a*=1-f
      sprites.put(p.x,p.y,p.z,p.w*size,p.h*size,p.rot,p.plane,p.tile,r,g,b,a)
    }
    sprites.flush()
  }
  function clearBlood(){
    for(const layer of layers)for(const p of layer)if(p.kind==='blood')p.live=false
    update(0,0)
  }
  return {burst,update,clearBlood}
}
