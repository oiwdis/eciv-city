// Vehicle contact in the ground plane, in metres, seconds and tonnes.
// The chassis is a rectangle, rotated with the car. Use both sets of face
// normals so a grazing corner and a side-to-side pass have different results.
import {wallContact} from './contacts.js'
const {abs,min,max,sin,cos,hypot,sign,exp}=Math
const mass={sport:1.38,compact:1.12,sedan:1.57,pickup:2.25,cruiser:1.91,van:2.35,bike:.31}
const clamp=(v,l,h)=>max(l,min(v,h))

export function dent(c,point,strength=.35){
 const parts=c.model.userData.parts
 if(!point||!parts?.deform||strength<=0)return
 const {L,W,H}=parts,s=sin(c.yaw),t=cos(c.yaw),dx=point.x-c.x,dz=point.z-c.z
 const x=dx*t-dz*s,z=dx*s+dz*t,y=clamp((point.y??.66)-(c.y||0),.27,H-.03)
 const d=clamp(strength,.001,1)
 // Project capsule or bumper contacts that lie outside the rounded shell
 // back onto its nearest panel. A sharp strike affects only a small patch.
 const k=abs(z)/L>=abs(x)/W
 const sx=sign(x)||1,sz=sign(z)||-1
 const axis=k?{x:0,z:sz}:{x:sx,z:0}
 const local={x:k?clamp(x,-W*.92,W*.92):sx*(W-.018),y,z:k?sz*(L-.066):clamp(z,-L*.91,L*.91)}
 parts.deform(local,axis,d,.216+d*.929)
}

function frame(c,x,z){
 const {L,W}=c.model.userData.parts
 const m=mass[c.type]||1.5,s=sin(c.yaw),t=cos(c.yaw),v=c.speed||0,slide=c.side||0
 return {x,z,s,t,l:L-.035,w:W-.026,m,inv:1/m,turn:3/(m*(L*L+W*W)),
   vx:-s*v+t*slide,vz:-t*v-s*slide}
}
const span=(f,x,z)=>abs(f.t*x-f.s*z)*f.w+abs(f.s*x+f.t*z)*f.l
function axis(a,b,dx,dz){
 let depth=1e6,x=0,z=0,facing=0
 for(const f of [a,b]){
  for(let j=0;j<2;j++){
   const u=j?f.t:f.s,v=j?-f.s:f.t
   const pa=span(a,u,v),pb=span(b,u,v),dot=u*dx+v*dz,overlap=pa+pb-abs(dot)
   if(overlap<=0)return null
   if(overlap<depth){
    const polarity=dot<0?-1:1
    x=polarity*u;z=polarity*v;depth=overlap
    facing=pa-.5*overlap
   }
  }
 }
 // The midpoint of the shared contact edge is the centre of impulse.
 const ta=span(a,-z,x),tb=span(b,-z,x),lateral=-z*dx+x*dz
 const mid=.5*(max(-ta,lateral-tb)+min(ta,lateral+tb))
 return {x,z,depth,ax:x*facing-z*mid,az:z*facing+x*mid}
}
function push(c,f,dx,dz,omega){
 if(c.damage>=1)return
 c.speed=clamp((c.speed||0)-dx*f.s-dz*f.t,-35,55)
 c.side=clamp((c.side||0)+dx*f.t-dz*f.s,-21,21)
 c.spin=clamp((c.spin||0)+omega,-3.8,3.8)
 c.sliding=1.85
}
function shift(g,c,dx,dz){
 const x=c.x+dx,z=c.z+dz
 if(g.solid&&!!g.inside===(c.indoorId!==undefined)&&wallContact(g,c,x,z))return false
 c.x=x;c.z=z
 return true
}
export function collide(g,c,b,x=c.x,z=c.z){
 if(c===b||!c.active||!b.active||b.type==='boat'||c.type==='boat'||c.indoorId!==b.indoorId)return null
 const dx=b.x-x,dz=b.z-z
 if(abs(dx)>6||abs(dz)>6||abs((c.y||0)-(b.y||0))>1.15)return null
 const A=frame(c,x,z),B=frame(b,b.x,b.z)
 const h=axis(A,B,dx,dz)
 if(!h)return null
 const {x:nx,z:nz,ax,az}=h,bx=ax-dx,bz=az-dz
 const armA=az*nx-ax*nz,armB=bz*nx-bx*nz,inv=A.inv+B.inv
 const relative=(A.vx-B.vx)*nx+(A.vz-B.vz)*nz+armA*(c.spin||0)-armB*(b.spin||0)
 const squeeze=max(0,h.depth-.003)*.85/inv
 // Correct existing overlap, but never hold a reversing driver against the other car.
 if(x===c.x&&z===c.z||relative>.03){
  shift(g,c,-nx*squeeze*A.inv,-nz*squeeze*A.inv)
  shift(g,b,nx*squeeze*B.inv,nz*squeeze*B.inv)
 }
 if(relative<=0)return null
 const j=relative*1.13/(inv+armA*armA*A.turn+armB*armB*B.turn)
 const slip=clamp((-(A.vx-B.vx)*nz+(A.vz-B.vz)*nx)/inv,-j*.24,j*.24)
 const ix=nx*j-nz*slip,iz=nz*j+nx*slip
 push(c,A,-ix*A.inv,-iz*A.inv,(ax*iz-az*ix)*A.turn)
 push(b,B,ix*B.inv,iz*B.inv,(bz*ix-bx*iz)*B.turn)
 const point={x:x+ax,y:max(c.y||0,b.y||0)+.641,z:z+az}
 return {point,relative,deltaA:j*A.inv,deltaB:j*B.inv}
}
export function afterContact(g,c,dt){
 if(!c.sliding)return
 const own=g.car===c
 c.sliding=max(0,c.sliding-dt)
 c.yaw+=c.spin*dt
 c.spin*=exp(-dt*3.15)
 if(!own){
  const drive=c.traffic||c.cop||c.reserved?0:c.speed,s=sin(c.yaw),t=cos(c.yaw)
  if(!shift(g,c,(t*c.side-s*drive)*dt,(-s*c.side-t*drive)*dt)){
   c.side*=-.15;c.speed*=-.17
  }
  c.side*=exp(-dt*3.72)
  if(c.traffic){
   const heading=c.flow==='z'?(c.dir<0?0:Math.PI):(c.dir<0?Math.PI/2:-Math.PI/2)
   c.yaw+=Math.atan2(sin(heading-c.yaw),cos(heading-c.yaw))*(1-exp(-2.2*dt))
   if(!c.sliding)c.yaw=heading
  }
 }
 if(!c.sliding){c.spin=0;if(!own)c.side=0}
}
