// ECIV CITY | shared Rocketbox rigs and articulated transport.
import {spec} from './motors.js'
import {dress} from './wardrobe.js'
import {avatarIndex,skinActor,bodyLanguage} from './avatars.js'
import {pavement} from './ground.js'
import {gaitController} from './locomotion.js'
import * as T from './three.module.min.js';

const PI=Math.PI, S=Math.sin, C=Math.cos, clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const INK=0x171c25, TIRE=0x15161c, DARK=0x2f3643, WHITE=0xf3eddd, ALLOY=0xaebac7, HONEY=0xf9b22d, GLASS=0x284256;
const tint=(color,f)=>new T.Color(color).multiplyScalar(f).getHex();
const unitBox=new T.BoxGeometry(), shapes=new Map();


const solids=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,side:T.DoubleSide});
const vec=(p)=>new T.Vector3(...p);
function primitive(key,make){
  if(!shapes.has(key))shapes.set(key,make());
  return shapes.get(key);
}

// Bake each local part into a single indexed, per-vertex colored, rigid-skinned mesh.
const panelScratch=[],panelU=new T.Vector3(),panelV=new T.Vector3()
class Forge {
  p=[]; n=[]; c=[]; f=[]; joints=[]; ids=[]; lights=[];
  root=new T.Group(); joint=null; light=0; finishes=[]; coat=null;
  bone(parent,x=0,y=0,z=0){
    const b=new T.Bone();
    b.position.set(x,y,z);
    b.userData.rest=b.position.clone();
    if(parent)b.userData.rest.add(parent.userData.rest);
    b.userData.id=this.joints.length;
    this.joints.push(b); if(parent) parent.add(b);
    return this.joint=b;
  }
  vertex(pos,n,rgb){
    const o=this.joint?.userData.rest, id=this.p.length/3;
    this.p.push(pos.x+(o?.x||0),pos.y+(o?.y||0),pos.z+(o?.z||0));
    this.n.push(n.x,n.y,n.z);
    this.c.push(rgb.r,rgb.g,rgb.b);
    if(this.coat){
      this.finishes.push(this.coat[0],this.coat[1],this.coat[2],0);
      if(this.light)this.lights.push([id,this.light]);
    }
    if(o)this.ids.push(this.joint.userData.id,0,0,0);
  }
  solid(c,geometry,x,y,z,w,h,d,a=0,b=0,r=0){
    const start=this.p.length/3,q=new T.Quaternion().setFromEuler(new T.Euler(a,b,r)),v=new T.Vector3(),n=new T.Vector3();
    const {position,normal}=geometry.attributes, rgb=new T.Color(c);
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).set(v.x*w,v.y*h,v.z*d).applyQuaternion(q);
      v.x+=x;v.y+=y;v.z+=z;
      n.fromBufferAttribute(normal,i).set(n.x/w,n.y/h,n.z/d).normalize().applyQuaternion(q);
      this.vertex(v,n,rgb);
    }
    if(geometry.index) for(const i of geometry.index.array)this.f.push(i+start);
    else for(let i=0;i<position.count;i++)this.f.push(i+start);
  }
  box(c,...args){this.solid(c,unitBox,...args)}
  ball(c,x,y,z,w,h,d,n=8,a=0,b=0,r=0){
    this.solid(c,primitive('s'+n,()=>new T.SphereGeometry(.5,n,Math.max(4,n/2|0))),x,y,z,w,h,d,a,b,r);
  }
  cyl(c,x,y,z,w,h,d,n=10,a=0,b=0,r=0,k=1){
    this.solid(c,primitive('b'+n+','+k,()=>new T.CylinderGeometry(.5*k,.5,1,n)),x,y,z,w,h,d,a,b,r);
  }
  stick(c,a,p,w=0.02,n=8,slope=1){
    const start=vec(a),end=vec(p),v=end.clone().sub(start),h=v.length();
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()),angles=new T.Euler().setFromQuaternion(q);
    const mid=start.lerp(end,.5);
    this.cyl(c,mid.x,mid.y,mid.z,w,h,w,n,angles.x,angles.y,angles.z,slope);
  }
  face(c,...points){
    const verts=points.map(vec), n=verts[1].clone().sub(verts[0]).cross(verts[2].clone().sub(verts[0])).normalize();
    const off=this.p.length/3, rgb=new T.Color(c);
    for(const p of verts)this.vertex(p,n,rgb);
    for(let j=2;j<verts.length;j++)this.f.push(off,off+j-1,off+j);
  }
  // Elliptical cross sections, row = [height, width, depth, z offset, optional color, x offset].
  lathe(c,rows,segments=10){
    const start=this.p.length/3;
    for(let i=0;i<rows.length;i++){
      const [y,w,d,z=0,shade=c,x=0]=rows[i],rgb=new T.Color(shade);
      const lo=rows[Math.max(i-1,0)],hi=rows[Math.min(i+1,rows.length-1)];
      for(let j=0;j<segments;j++){
        const a=j*PI*2/segments, s=S(a),k=C(a);
        const dy=((lo[1]-hi[1])*s*s+(lo[2]-hi[2])*k*k)*.5/(hi[0]-lo[0]||.1);
        const normal=new T.Vector3(s*d/Math.max(.01,w),dy,k).normalize();
        this.vertex(new T.Vector3(x+w*s*.5,y,z+d*k*.5),normal,rgb);
        const b=start+i*segments+j,t=start+i*segments+(j+1)%segments;
        if(i)this.f.push(b-segments,t-segments,t,b-segments,t,b);
      }
    }
    const end=start+(rows.length-1)*segments;
    for(let j=2;j<segments;j++)this.f.push(start,start+j,start+j-1,end,end+j-1,end+j);
  }
  grid(c,nu,nv,point){
    const base=this.p.length/3, colors=typeof c==='function', rgb=colors?null:new T.Color(c);
    // Scratch vertices are shared only for the lifetime of one synchronous panel.
    const vertices=panelScratch,du=panelU,dv=panelV;
    let count=0;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const v=vertices[count++]??=new T.Vector3()
      v.fromArray(point(i/nu,j/nv))
    }
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const index=j*(nu+1)+i, k=index+base;
      const v=vertices[index]
      du.subVectors(vertices[index+(i<nu?1:0)],vertices[index-(i>0?1:0)]);
      dv.subVectors(vertices[index+(j<nv?nu+1:0)],vertices[index-(j>0?nu+1:0)]);
      this.vertex(v,du.cross(dv).normalize(),colors?new T.Color(c(i/nu,j/nv)):rgb);
      if(i&&j)this.f.push(k-nu-2,k-nu-1,k,k-nu-2,k,k-1);
    }
  }
  fabric(c,rows,segments,f=1){
    const start=this.p.length;
    this.lathe(c,rows,segments);
    for(let i=start;i<this.p.length;i+=3){
      const x=this.p[i],y=this.p[i+1],z=this.p[i+2];
      const u=64*y+12*S(8*x+5*z)+1.2*S(z*24+y*5),h=S(u)*.46+.29*S(1.27*u+x*12)+.22*S(4*u+60*x);
      this.p[i]+=.0067*h*f*this.n[i];
      this.p[i+2]+=.0067*h*f*this.n[i+2];
      this.p[i+1]+=.0028*S(29*x+8*z+10*y)*f;
      this.n[i+1]+=.178*f*h;
      const shadow=1+f*.11*h;
      for(let j=0;j<3;j++)this.c[i+j]*=shadow;
    }
  }
  finish(material){
    const g=new T.BufferGeometry(), attr=(name,arr,size=3)=>g.setAttribute(name,new T.Float32BufferAttribute(arr,size));
    attr('position',this.p); attr('normal',this.n); attr('color',this.c); g.setIndex(this.f);
    if(this.finishes.length)attr('finish',this.finishes,4);
    g.computeBoundingSphere();
    const rigged=this.joints.length>0, mesh=rigged?new T.SkinnedMesh(g,material):new T.Mesh(g,material);
    mesh.castShadow=true; mesh.receiveShadow=true;
    if(rigged){
      // Each rigid panel has one influence, encoded exactly by a byte.
      const Indices=this.joints.length<256?T.Uint8BufferAttribute:T.Uint16BufferAttribute;
      g.setAttribute('skinIndex',new Indices(this.ids,4));
      const weights=new Uint8Array(this.ids.length);
      for(let i=0;i<weights.length;i+=4)weights[i]=255;
      g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
      mesh.add(this.joints[0]); mesh.bind(new T.Skeleton(this.joints));
      mesh.boundingSphere=g.boundingSphere.clone(); mesh.boundingSphere.radius+=1;
    }
    this.root.add(mesh);
    return mesh;
  }
}

const props=[];

// Local contact occlusion, including the tire contact patches hidden by broad sun shadows.
const contactMaps=new Map(), contactGeo=new T.PlaneGeometry(1,1).rotateX(-PI/2);
function contact(kind,w,d){
  if(!contactMaps.has(kind)){
    const D=96, data=new Uint8Array(D*D*4);
    for(let y=0;y<D;y++)for(let x=0;x<D;x++){
      const u=Math.abs((x+.5)/D-.5)*2, v=Math.abs((y+.5)/D-.5)*2, i=(x+y*D)*4;
      let shade;
      if(kind==='car'){
        const center=Math.max(0,1-(u/.965)**5-(v/.925)**8);
        const rubber=Math.exp(-77*(u-.579)**2-78*(v-.474)**2);
        shade=Math.min(.89,.62*center**2+.52*rubber);
      }else if(kind==='bike'){
        shade=.62*Math.exp(-3*u*u-1.1*v*v)+.34*Math.exp(-41*(v-.598)**2-10*u*u);
      }else{
        shade=.38*Math.exp(-3.8*u*u-3.28*v*v)+.23*Math.exp(-25*(u-.219)**2-15*v*v);
      }
      data[i]=1;data[i+1]=2;data[i+2]=3;
      data[i+3]=255*shade*clamp((1-Math.max(u,v))*6);
    }
    const map=new T.DataTexture(data,D,D,T.RGBAFormat);
    map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    contactMaps.set(kind,material);
  }
  const shade=new T.Mesh(contactGeo,contactMaps.get(kind));
  shade.scale.set(w,1,d);shade.position.y=.021;return shade;
}
function handheld(id){
  if(!props[id]){
    const b=new Forge();
    // These stylized props are oriented along local -Z before attachment.
    if(id===1){
      b.cyl(0xb37440,0,.21,0,.04,.79,.04,10,0,0,0,1.85);
      b.cyl(INK,0,-.065,0,.047,.23,.047);
      b.cyl(0xeabe78,0,.58,0,.077,.032,.077);
    }else if(id===6){
      b.box(0x252832,0,0,0,.074,.148,.011);
      b.box(0x37769b,0,0,.006,.069,.137,.002);
      b.box(0x272839,.021,.048,-.006,.026,.035,.005);
      for(let i=0;i<2;i++)b.cyl(0x080e19,.021,.04+i*.016,-.01,.012,.003,.012,8,PI/2);
      b.box(WHITE,0,.044,.008,.051,.016,.002);
      for(let j=0;j<4;j++)b.box(j%2?0xc0e4ff:0x84c6ad,.008*(j%2?1:-1),.021-j*.016,.008,.038,.009,.002);
    }else{
      const length=itemSpan[id], color=[0,0,0x475a6b,0x364e50,0x995335,0x364153][id];
      const trim=[0,0,0xe3bd65,0x19a69c,0xd79452,0x76abcb][id];
      b.box(INK,0,0,0,.047,.155,.062,-.16);
      b.box(color,0,.078,.055-length*.5,.063,.072,length);
      b.box(INK,0,.08,-length+.036,.066,.075,.08);
      b.cyl(0x313641,0,.082,-length-.012,.046,.024,.046,10,PI/2);
      for(const side of [-1,1]){
        b.box(trim,.032*side,.101,.011-length*.17,.005,.011,length*.237);
        b.box(ALLOY,.032*side,.074,.008-length*.42,.005,.008,length*.221);
        for(let i=0;i<4;i++)b.box(DARK,.033*side,.082,.02-i*.011,.005,.041,.006,-.18);
      }
      if(id>2){
        b.box(DARK,0,.064,.139,.073,.103,.203);
        b.box(INK,0,.06,.244,.09,.135,.026);
        b.box(0x202a33,0,.126,-.08,.047,.035,.171);
        if(id===5)b.box(0x465460,0,.159,-.08,.042,.029,.089);
        b.box(INK,0,.031,-length*.55,.076,.058,length*.39);
      }
      if(id===5||id===3)b.box(INK,0,-.02,-.14,.04,.165,.058,.16);
    }
    props[id]=b.finish(solids).geometry;
  }
  const m=new T.Mesh(props[id],solids);
  m.castShadow=true; return m;
}

// A rendered object follows its wrist even when the lower-detail skin is selected.
// Animation, localized effects and the test harness sample this same transform.
function attachProps(root,rig){
  const {hips,spine,head,limbs,mesh}=rig,cache=[],V=T.Vector3,Q=T.Quaternion
  const neutral=new V(0,-1,0),shoulders=new V(),basis=new Q(),inverse=new Q(),dir=new V(),camPoint=new V()
  const part=new T.Matrix4(),local=new T.Matrix4(),handToCenter=new T.Matrix4(),one=new V(1,1,1)
  const wrist=new Q(),itemRotation=new Q(),leftWrist=new Q(),angles=new T.Euler()
  const itemPos=new V(),palm=new V(),target=new V(),bend=new V(),first=new V(),second=new V()
  const rightPos=new V(),leftPos=new V(),toward=new Q(),under=new Q(),look=new V()
  const grip=new V(-.037,-.027,-.002),support=new V(.038,-.052,0)
  let active=0,object=null,tip=null,port=null,dual=false
  function select(i){
    if(active===i)return
    if(object)root.remove(object)
    object=null;tip=null;port=null;active=i
    if(!i)return
    object=cache[i]??=handheld(i)
    object.name='Held item '+i
    object.frustumCulled=false;object.matrixAutoUpdate=false
    if(i>=2&&i<6){
      if(!object.userData.sockets){
        const end=new T.Object3D(),side=new T.Object3D()
        end.name='Flash origin';side.name='Shell origin'
        end.position.set(0,.082,-itemSpan[i]-.024)
        side.position.set(.057,.09,-Math.min(.102,itemSpan[i]*.4))
        object.add(end,side);object.userData.sockets=[end,side]
      }
      ;[tip,port]=object.userData.sockets
    }
    root.add(object)
  }
  // Solve both arm segments in the space of the current torso pose. The
  // authored pole keeps the elbow outside the ribcage during the reach.
  function reach(i,whose,pivot){
    const {s,arm,hand,elbow,digit}=limbs[i]
    target.copy(pivot).applyQuaternion(inverse).sub(arm.position)
    const a=-elbow.position.y,b=-hand.position.y,len=clamp(target.length(),.025,a+b-.0001)
    target.normalize()
    bend.set(.63*s,-1,.26)
    bend.addScaledVector(target,-target.dot(bend))
    if(bend.lengthSq()<.00001)bend.set(s,0,0)
    bend.normalize()
    const projection=(a*a+len*len-b*b)/(2*len),drop=Math.sqrt(Math.max(0,a*a-projection*projection))
    first.copy(target).multiplyScalar(projection).addScaledVector(bend,drop)
    second.copy(target).multiplyScalar(len).sub(first)
    arm.quaternion.setFromUnitVectors(neutral,first.normalize())
    toward.copy(arm.quaternion).invert()
    under.setFromUnitVectors(neutral,second.normalize())
    elbow.quaternion.copy(toward).multiply(under)
    hand.quaternion.copy(under).invert().multiply(inverse).multiply(whose)
    digit.rotation.z=-s*1.12
  }
  function copyPose(){
    hips.updateMatrix();spine.updateMatrix();mesh.updateMatrix()
    basis.copy(hips.quaternion).multiply(spine.quaternion);inverse.copy(basis).invert()
    shoulders.set(0,limbs[1].arm.position.y,0).applyQuaternion(basis)
    local.copy(mesh.matrix).multiply(hips.matrix).multiply(spine.matrix)
  }
  function handMatrix(i){
    const {arm,elbow,hand}=limbs[i]
    arm.updateMatrix();elbow.updateMatrix();hand.updateMatrix()
    return part.copy(local).multiply(arm.matrix).multiply(elbow.matrix).multiply(hand.matrix)
  }
  function handPose(id,action,t,speed,step,punch,kick,dt){
    const data=root.userData
    // Hide the prop for full-body actions. Keep cached meshes for instant swaps.
    if(action==='fall'||action==='drive'||action==='sit'||action==='climb'||action==='pull'||action==='smash')id=0
    select(id);dual=false
    if(!object)return
    copyPose()
    const phone=id===6,bat=id===1,reload=action==='reload',aim=action==='aim'||action==='shoot'||data.kick>=.99
    if(phone&&data.filming){
      // Bring the phone up to eye level. Grip its lower corners from opposite
      // sides so the hands stay together without covering the rear camera.
      dual=true
      itemPos.set(.032,.163+.009*Math.sin(2*t),-.42).add(shoulders)
      itemRotation.setFromEuler(angles.set(-.058,.016*Math.sin(t*1.4),.018))
      for(const [i,s] of [[0,-1],[1,1]]){
        palm.set(s*.072,-.094,.037).applyQuaternion(itemRotation).add(itemPos)
        wrist.copy(itemRotation).multiply(toward.setFromEuler(angles.set(2.62,0,-s*.38)))
        reach(i,wrist,palm)
      }
      handToCenter.compose(itemPos.applyQuaternion(inverse),itemRotation.premultiply(inverse),one)
      object.matrix.copy(local).multiply(handToCenter)
      object.matrixWorldNeedsUpdate=true
      return
    }
    if(phone||bat){
      if(phone){
        const {arm,elbow,hand}=limbs[1]
        itemRotation.copy(arm.quaternion).multiply(elbow.quaternion).multiply(hand.quaternion).invert()
        itemPos.set(-.036,.033,-.017).applyQuaternion(itemRotation)
        itemRotation.multiply(toward.setFromEuler(angles.set(-.461,-.022,.021)))
      }else{
        itemPos.copy(grip)
        itemRotation.setFromEuler(angles.set(action==='punch'?-.76-punch*.69:-.67,0,-.22))
      }
      handToCenter.compose(itemPos,itemRotation,one)
    }else{
      const changing=reload?Math.sin(clamp(t/1.27)*PI):0
      const bounce=step*clamp(speed*.14)
      const long=id>2
      const hold=long?.308:.402
      const rise=aim?.028:long?-.194:-.32
      const depth=aim?hold:long?.229:.242
      const shift=aim?long?.149:.153:long?.134:.274
      const recoil=Math.max(kick,data.kick||0)
      data.kick=(data.kick||0)*Math.exp(-dt*34)
      let pitch=aim?-.032:long?-.43:-.762,yaw=aim?0:long?.63:.097
      if(aim){
        if(data.lookAtPoint){
          root.updateWorldMatrix(true,false)
          look.copy(data.lookAtPoint)
          root.worldToLocal(look)
          camPoint.set(0,limbs[1].arm.position.y,0).applyMatrix4(local)
          dir.subVectors(look,camPoint).normalize()
        }else if(data.camera){
          data.camera.getWorldDirection(dir)
          dir.applyAxisAngle(upAxis,-root.rotation.y)
        }else dir.set(0,0,-1)
        pitch=Math.asin(clamp(dir.y,-.953,.953))
        yaw=clamp(Math.atan2(-dir.x,-dir.z),-1.26,1.26)
      }
      pitch+=.066*recoil+changing*.985+(aim?0:bounce*.051)
      yaw+=changing*-.215
      itemRotation.setFromEuler(angles.set(pitch,yaw,-changing*.696+(aim?0:-.153),'YXZ'))
      itemPos.set(shift,rise+(aim?0:bounce*.025),.028+recoil*.031)
      itemPos.add(dir.set(0,0,-depth).applyQuaternion(itemRotation)).add(shoulders)
      itemPos.y+=changing*.126
      // Move the held item with the arm reaction before solving the grip.
      if(action==='hit'&&data.flinch?.zone==='arm'){
        const impulse=Math.sin(clamp(t/.245)*PI)
        itemPos.x+=data.flinch.side*impulse*.13
        itemPos.z+=impulse*.17
      }
      wrist.copy(itemRotation)
      rightPos.copy(grip).applyQuaternion(wrist).multiplyScalar(-1).add(itemPos)
      reach(1,wrist,rightPos)
      handToCenter.makeTranslation(grip.x,grip.y,grip.z)
      if(long||aim||reload){
        dual=true
        // Supporting hand crosses the midline and drops away during the
        // middle of the reload clip before closing on its rest marker.
        const d=long?id===3?.137:.18:.012
        const lower=reload?Math.sin(clamp((t-.11)/.89)*PI)**2:0
        leftWrist.copy(itemRotation).multiply(toward.setFromEuler(angles.set(.06,0,long?.61:.27)))
        palm.set(-.029-.138*lower,(long?.023:-.016)-.193*lower,-d+lower*.085)
        leftPos.copy(support).applyQuaternion(leftWrist).multiplyScalar(-1)
        leftPos.add(palm.applyQuaternion(itemRotation)).add(itemPos)
        reach(0,leftWrist,leftPos)
      }
    }
    object.matrix.multiplyMatrices(handMatrix(1),handToCenter)
    object.matrixWorldNeedsUpdate=true
  }
  // Same two-link solve for functional vehicle contact points. All transforms
  // are converted into torso space before solving, including suspension roll.
  const armSpace=new T.Matrix4(),qArm=new Q(),qElbow=new Q(),qHand=new Q()
  root.userData.steer=wheel=>{
    copyPose();root.updateMatrix();root.parent.updateMatrix();wheel.updateMatrix()
    armSpace.copy(root.parent.matrix).multiply(root.matrix).multiply(local).invert().multiply(wheel.matrix)
    for(let i=0;i<2;i++){
      const s=limbs[i].s
      palm.set(s*.143,.070,.025).applyMatrix4(armSpace).applyQuaternion(basis)
      wrist.setFromEuler(angles.set(.417,-s*.19,-s*.15))
      palm.add(dir.set(0,.045,0).applyQuaternion(wrist))
      reach(i,wrist,palm)
    }
  }
  root.userData.touchDoor=(door,blend)=>{
    if(!door?.handle||blend<=.001)return
    copyPose();root.updateWorldMatrix(true,false)
    armSpace.copy(root.matrixWorld).multiply(local).invert()
    const side=door.side>0?0:1,limb=limbs[side]
    door.hinge.localToWorld(palm.copy(door.handle))
    palm.applyMatrix4(armSpace).applyQuaternion(basis);palm.y+=.045
    wrist.setFromEuler(angles.set(.207,0,.39*door.side))
    qArm.copy(limb.arm.quaternion);qElbow.copy(limb.elbow.quaternion);qHand.copy(limb.hand.quaternion)
    reach(side,wrist,palm)
    limb.arm.quaternion.slerp(qArm,1-blend)
    limb.elbow.quaternion.slerp(qElbow,1-blend)
    limb.hand.quaternion.slerp(qHand,1-blend)
    limb.digit.rotation.z*=blend
  }
  let tote,light
  root.userData.ambient=(bag,smoke,t)=>{
    if(tote)tote.visible=bag
    if(light)light.visible=smoke
    if(!bag&&!smoke)return
    copyPose()
    if(bag){
      if(!tote){
        const b=new Forge()
        b.box(0xb59267,0,-.275,0,.12,.296,.252)
        b.box(0x9c7655,0,-.13,0,.123,.019,.254)
        for(const s of [-1,1])b.stick(0x55422f,[0,-.134,s*.092],[0,0,0],.01,5)
        tote=b.finish(solids);root.add(tote)
      }
      tote.position.set(0,-.089,-.019).applyMatrix4(handMatrix(1))
      tote.rotation.x=Math.sin(t*2.19)*.089
      limbs[1].digit.rotation.z=-1.07
    }else if(smoke){
      if(!light){
        const b=new Forge()
        b.cyl(0xede5d9,0,0,-.035,.009,.073,.009,6,Math.PI/2)
        b.cyl(0xe86e29,0,0,-.074,.009,.008,.009,6,Math.PI/2)
        light=b.finish(solids);root.add(light)
      }
      const f=Math.pow(.5+.5*Math.cos(t*.96),5)
      handMatrix(1);palm.set(0,0,0).applyMatrix4(part)
      head.updateMatrix();armSpace.copy(local).multiply(head.matrix)
      target.set(.047,.043,-.08).applyMatrix4(armSpace)
      palm.lerp(target,f).applyMatrix4(armSpace.copy(local).invert()).applyQuaternion(basis)
      wrist.setFromEuler(angles.set(f*2.44,0,-.26))
      reach(1,wrist,palm)
      light.position.set(0,-.078,-.018).applyMatrix4(handMatrix(1))
      light.rotation.y=-.28
    }
  }
  root.userData.holster=()=>select(0)
  root.userData.holdState=()=>{
    if(!object)return null
    object.updateWorldMatrix(true,true)
    return {id:active,object,dual,grip:object.getWorldPosition(new V()),
      muzzle:tip?.getWorldPosition(new V()),eject:port?.getWorldPosition(new V()),
      direction:tip?new V(0,0,-1).transformDirection(object.matrixWorld):undefined}
  }
  return handPose
}
const upAxis=new T.Vector3(0,1,0)
const itemSpan=[0,0,.228,.418,.793,.722]


// Woven insignia on the player's shirt, projected in bind pose.
function insignia(){
  if(typeof document==='undefined')return detail;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d'),ivory='#f8e8c4',navy='#112a37';
  c.translate(256,248);
  const disk=(r,color)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,2*PI);c.fill()};
  const polygon=(color,points)=>{
    c.fillStyle=color;c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fill();
  };
  disk(155,navy);disk(150,ivory);disk(145,navy);
  c.save();
  c.beginPath();c.arc(0,0,112,0,2*PI);c.clip();
  let i=0;
  for(const tone of ['#ffdf80','#ffbf36','#ff9029','#ff6a31','#f0552b','#d03825','#a62b23','#e27235','#24aca6','#288e95','#1d7e8c','#1a6678']){
    c.fillStyle=tone;c.fillRect(-116,-114+i++*19,232,15);
  }
  c.restore();
  for(let j=0;j<2;j++){
    polygon(navy,[[0,6],[82,-54],[204,-41],[105,-15],[22,40],[0,53]]);
    polygon(ivory,[[0,14],[83,-46],[199,-37],[90,-22],[0,48]]);
    polygon(ivory,[[0,33],[90,-17],[159,-27],[85,-2],[0,52]]);
    polygon(ivory,[[0,37],[19,37],[38,72],[0,52]]);
    c.scale(-1,1);
  }
  polygon(ivory,[[-6,29],[-6,-4],[2,-10],[20,-5],[7,-1],[12,28]]);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=ivory;
  c.font='900 22px sans-serif';
  const arc=(text,r,step,side)=>{
    for(let j=0;j<text.length;j++){
      c.save();c.rotate((j-(text.length-1)/2)*step*side);
      c.fillText(text[j],0,-r*side);c.restore();
    }
  };
  arc('ECIV CITY',127,.165,1); c.font='bold 15px sans-serif';arc('HARBOR CREW',128,.121,-1);
  // Binding and interrupted topstitch along the yoke, side panel and hem.
  for(const y of [-202,186]){
    c.beginPath();c.moveTo(-239,y-29);c.quadraticCurveTo(0,y+23,239,y-29);
    c.strokeStyle='#2914107d';c.lineWidth=6;c.stroke();
    c.strokeStyle='#fff1c5a3';c.lineWidth=2;c.setLineDash([6,3]);c.stroke();c.setLineDash([]);
  }
  for(const s of [-1,1]){
    c.beginPath();c.moveTo(s*212,-226);c.quadraticCurveTo(s*132,-92,s*179,228);
    c.strokeStyle='#33161773';c.lineWidth=6;c.stroke();
    c.strokeStyle='#ebcc977b';c.setLineDash([4,3]);c.lineWidth=2;c.stroke();c.setLineDash([]);
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
}
let patch;
// The offline rebinder targets these local pivots. Keep these in
// order so every shared skin can use the same IK and ragdoll conventions.
export function human(seed=0,outfit=0,role='civilian',hero=0){
  const b=new Forge(), player=role==='player', index=hero===1&&player?7:avatarIndex(seed,role), female=!!(index>=7&&index%2)
  const hips=b.bone(null,0,.935,0),spine=b.bone(hips,0,.03,0),head=b.bone(spine,0,.519,-.02)
  const eye=b.bone(head,0,.15,-.091),lips=b.bone(head,0,.075,-.112),limbs=[]
  for(const s of [-1,1]){
    const arm=b.bone(spine,s*(female?.19:.218),.396,0)
    const elbow=b.bone(arm,0,-.286,0),hand=b.bone(elbow,0,-.295,0),digit=b.bone(hand,0,-.074,0)
    const thigh=b.bone(hips,s*.098,-.038,0),knee=b.bone(thigh,0,-.412,-.013),foot=b.bone(knee,0,-.394,.013)
    limbs.push({arm,elbow,hand,digit,thigh,knee,foot,s})
  }
  const gaze=[-1,1].map(s=>b.bone(head,.031*s,.15,-.092))
  const joints=b.joints,previous=joints.map(()=>new T.Quaternion())
  const root=b.root,mesh=new T.SkinnedMesh(),shadow=contact('person',1.07,1.04)
  mesh.add(hips);mesh.bind(new T.Skeleton(joints))
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.89,0),1.99)
  mesh.castShadow=mesh.receiveShadow=true
  let far
  if(!player){
    const h=(female?.925:.94)+(seed%9)*.014,build=(female?.947:.948)+((seed*37)%11)*.014
    mesh.scale.set(build,h,build*.98)
    far=new T.SkinnedMesh()
    far.bind(mesh.skeleton,mesh.bindMatrix);far.scale.copy(mesh.scale)
    far.boundingSphere=mesh.boundingSphere.clone();far.castShadow=far.receiveShadow=true
    const lod=new T.LOD(),near=new T.Group()
    near.add(mesh,shadow);lod.addLevel(near,0);lod.addLevel(far,21,.109);root.add(lod)
  }else root.add(mesh,shadow)
  const data=root.userData
  data.rig={hips,spine,head,eye,gaze,limbs,mesh,far,shadow,joints}
  data.role=role;data.outfit=outfit;data.female=female
  data.changeSkin=i=>skinActor(root,i,detail,patch??=insignia())
  data.changeSkin(index)
  let phase=(seed*.131)%1,fromY=.935,last='',blendAge=1,blendSpan=0,previousTime=0;
  let oldX=0,oldZ=0,along=1,across=0,elapsed=seed*.719;
  const locomotion=gaitController(root,seed),language=bodyLanguage(root,seed);
  const handPose=attachProps(root,root.userData.rig);
  root.userData.pose=(action='idle',t=0,weapon=0,amount,dt,speed,ducking=false)=>{
    const run=action==='run', walking=action==='walk'||run, fall=action==='fall', sit=action==='sit'||action==='drive', jump=action==='jump'||action==='climb';
    const loot=action==='loot',u=loot?clamp(amount??0):0;
    const bend=loot?.5-.5*C(PI*clamp(Math.min(u/.39,(1-u)/.34))):0;
    const gather=loot?S(PI*clamp((u-.16)/.62)):0;
    const crouch=!jump&&!sit&&!fall&&(ducking||action==='crouch'||action==='cover'||loot);
    const aiming=action==='aim'||action==='shoot'||action==='reload', reach=action==='punch'||action==='smash'||action==='pull';
    const rise=action==='drive'||root.userData.floorBound?0:pavement(root.position.x,root.position.z);
    mesh.position.y=rise;if(far)far.position.y=rise;
    shadow.visible=action!=='drive'&&root.position.y<1.65;
    shadow.position.y=rise+.02-(jump?Math.max(0,root.position.y-(root.userData.floorLevel||0)):0);
    shadow.scale.z=fall?2.59:1.04;
    const id=weapon||(action==='phone'?6:0);
    // Start from the action pose. Retarget the captured channels before solving both hands.
    dt=clamp(dt??(t-previousTime),0,.12);
    elapsed+=dt;
    const talk=action==='talk',phone=action==='phone',stretch=action==='stretch',idle=action==='idle'||talk||phone||stretch;
    const liftHands=stretch?clamp(.76-.85*C((t%7.25)*2*PI/7.25)):0;
    const extend=liftHands*liftHands*(3-2*liftHands);
    const chatter=talk?clamp(.48+.69*S(elapsed*2.26)+.39*S(elapsed*3.28)):0;
    const gesture=chatter*(.62+.38*S(elapsed*5.78));
    const blink=(elapsed%(3.9+.716*C(seed)))-1.85;
    eye.scale.y=1-.964*Math.exp(-blink*blink*126);
    lips.scale.y=1+chatter*(.79+.56*S(elapsed*18.75));
    lips.position.y=.075-.0039*(lips.scale.y-1);
    previousTime=t;
    speed=clamp(speed??(run?5.9:walking?1.67:0),0,7.4);
    const dx=root.position.x-oldX,dz=root.position.z-oldZ,travel=Math.hypot(dx,dz);
    oldX=root.position.x;oldZ=root.position.z;
    const walk=(walking||speed>.07)&&!sit&&!jump&&!fall&&action!=='pull'&&action!=='smash';
    if(walk&&travel>.0001&&travel<1.1){
      const s=S(root.rotation.y),c=C(root.rotation.y);
      across=(dx*c-dz*s)/travel;
      along=(-dx*s-dz*c)/travel;
    }else if(!walk){along=1;across=0;}
    if(last!==action){
      for(let i=0;i<joints.length;i++)previous[i].copy(joints[i].quaternion);
      fromY=hips.position.y;
      blendAge=0;
      blendSpan=(!last||sit||last==='drive'||last==='sit')?0:(action==='shoot'||action==='hit'||fall)?.048:(reach||jump)?.081:.128;
      last=action;
    }
    blendAge+=dt;
    const h=mesh.scale.y,jog=clamp((speed-1.85)/2.52),fast=clamp((speed-3.2)/3.2);
    const strideLength=(crouch?.86:clamp(.71+speed*.429,1.02,2.43)+fast*.621)*h;
    const contact=crouch?.473:clamp(.723/strideLength*h,.264,.567);
    if(walk)phase=(phase+speed*dt/strideLength)%1;
    const swing=C(2*PI*(phase-contact*.5+.25)), st=clamp(amount??1,.15,1), f=fall?clamp(amount??t/.62):0, ease=f*f*(3-2*f);
    const breath=S(elapsed*(2.19+.171*S(seed))), recoil=action==='shoot'?Math.exp(-t*16):0, punch=reach?S(clamp(action==='punch'?t/.4:amount??t/.82)*PI):0;
    const gait=walk?(.368+jog*.341+.036*S(seed))*st:0;
    const sway=walk?.021*S(2*PI*(phase+.048)):idle?.016*S(elapsed*1.51)+.009*C(elapsed*.81):0;
    const cycle=(phase%.5), duty=Math.min(contact,.5), stance=cycle<duty, normalized=clamp(cycle/duty);
    let hipHeight=.93+breath*.003;
    if(loot)hipHeight-=.36*bend;
    else if(crouch)hipHeight=.575+(walk?.045*swing*swing:0);
    else if(walk){
      const low=.812+.032*(1-fast), high=.905-.041*jog;
      hipHeight=stance?mix(low,high,S(normalized*PI)**2):low+(.122*jog+.031)*S((cycle-contact)/(.5-contact)*PI)**2;
    }else if(sit)hipHeight=action==='drive'?.62:.55;
    hips.position.x=sway;
    hips.position.y=hipHeight-ease*.785;
    hips.rotation.set(ease*1.55,walk?swing*gait*.074:0,-ease*.23);
    spine.rotation.set((crouch?-.43:walk?-.095-.205*jog:jump?-.21:action==='drive'?-.27:-.028)+recoil*.083+
        (action==='hit'?.36*S(clamp(t/.27)*PI):0)-(action==='pull'?.26*punch:0),
      aiming?.174:walk?-swing*gait*.42:reach?.49*punch:S(t*1.32)*.036,walk?.047*S(phase*2*PI):0);
    if(loot){
      spine.rotation.set(-.028-.98*bend,.095*gather,-.09*gather);
    }
    if(idle){
      spine.rotation.z=-1.83*sway+.194*extend*S((t-1.85)*1.285);
      spine.rotation.x+=.014*breath+(phone?-.081:talk?-.082*gesture:.11*extend);
      spine.rotation.y+=.048*S(elapsed*1.37)+.13*gesture;
    }
    const glance=idle||action==='sit'?.31*S(elapsed*1.41)*clamp(.45+.73*S(elapsed*.79)):0;
    head.rotation.set(-spine.rotation.x*.62+breath*.022,-spine.rotation.y*.76+glance,-spine.rotation.z*.34);
    if(phone)head.rotation.set((data.filming?-.031:-.551)+.057*S(t*2.14),-.04+.031*S(t*1.9),-.047);
    if(talk)head.rotation.set(-.055+gesture*.109*C(elapsed*6.01),-.107*S(elapsed*1.61),.076*C(elapsed*1.85));
    if(stretch)head.rotation.x=.278*extend;
    if(loot)head.rotation.x=-.23*bend;
    if(walk)head.rotation.y+=.074*S(elapsed*1.08);
    for(const {s,arm,elbow,hand,digit,thigh,knee,foot} of limbs){
      const stride=s*swing;
      let a=.09,k=-.15,spread=s*.041-sway*.98,toe=0;
      if(sit){a=action==='drive'?1.18:1.47;k=action==='sit'?-1.56:-1.61;spread=s*(action==='drive'?.47:.135);}
      else if(jump){a=s===1?1.38:.17;k=s===1?-1.24:-1.05;spread=.081*s;}
      else if(fall){a=(s===1?.21:.58)*ease;k=-a*1.23;spread=s*.31*ease;}
      else if(walk||crouch){
        const q=(phase+(s<0?.5:0))%1, u=clamp((q-contact)/(1-contact)), strideDist=strideLength/(mesh.scale.z||1);
        const reachZ=walk?(q<contact?(.5*contact-q)*strideDist:
          strideDist*(contact*(u*u*(3-2*u)-.5)-.43*(1-contact)*u*(1-u)*(1-2*u))):0;
        const lift=walk?S(u*PI):0, footHeight=.092+lift*(crouch?.094:.108+.208*jog+.098*jog*S(2*u*PI));
        const x=reachZ*across+s*(loot?.053:crouch?.106:.031)-sway, y=hipHeight-.038-footHeight;
        const z=reachZ*along+(loot?s*.034:crouch?s*.124:0);
        const vertical=Math.hypot(y,x), d=clamp(Math.hypot(vertical,z),.16,.80636);
        const l1=.412205,l2=.394215;
        a=Math.atan2(z,vertical)+Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1))-.03154;
        k=.0645-Math.acos(clamp((d*d-l1*l1-l2*l2)/(2*l1*l2),-1,1));
        spread=Math.atan2(x,y);
        toe=-lift*(.254+.56*jog)*(.7+.3*S(2*u*PI));
      }
      thigh.rotation.set(a,0,spread,'ZXY');
      knee.rotation.x=k;foot.rotation.set(-a-k+toe,0,-spread);
      let ax=walk?-stride*gait-.168-.211*jog:-.114+breath*.029+.028*S(t*1.926+s), ex=walk?.313+1.057*jog-.095*stride:.246, az=s*.136, ay=0;
      if(walk){
        ax+=.062*s*S(2*PI*phase);
        ay=s*(.026+.165*jog);
        az+=s*.043*stride;
      }
      if(crouch){ax=.47-stride*gait*.46;ex=.91;az=s*.34;}
      if(jump){ax=s===1?1.04:-.82;ex=.76;az=s*.84;}
      if(loot){
        // Right hand reaches out and draws back, left arm braces against the knee.
        const reach=s===1;
        ax=-.114+(reach?1.04:.62)*bend+(reach?.62*gather:0);
        ex=.246+(reach?.52*bend-.70*gather:.74*bend);
        ay=(reach?.17:.12)*bend;
        az=s*(.136-(reach?.32:.13)*bend);
      }
      if(action==='climb'){ax=2.13;ex=.58;az=s*.21;}
      if(action==='drive'){ax=1.22;ex=.514;az=.214*s;}
      if(phone){
        const scroll=.5+.5*S(4.21*t+.42*S(7*t));
        ax=s===1?.56+.026*S(1.75*t):.544+.164*scroll;
        ex=s===1?1.761:1.759-.237*scroll;
        ay=s*(s===1?.415:.47+.019*scroll);
        az=s*.121;
        if(data.filming){ax=1.12+.019*S(t*2);ex=.913;ay=s*.35;az=s*.09}
      }
      if(talk){
        const active=(S(elapsed*1.04)*s+.85)*.5;
        ax=.035+.41*gesture+.148*active;
        ex=.46+.61*gesture+.456*active;
        az=s*(.132+gesture*.281);
        ay=s*(.199+.263*active);
      }
      if(stretch){
        ax=mix(-.071,2.949,extend);
        ex=mix(.276,.179,extend)+S(extend*PI)*.551;
        ay=s*.143;
        az=s*(.135+.122*extend+.513*S(extend*PI));
      }
      if(action==='hit'){ax=.82;ex=.66;az=s*.88;}
      if(reach&&(s===1||action==='pull')){ax=1.43*punch;ex=1.73-1.51*punch;ay=-s*.16;az=s*.27;}
      if(aiming){
        const reload=action==='reload'?S(clamp(t/1.22)*PI):0;
        if(s===1){
          ax=(weapon>2?1.112:1.398)-reload*.72+recoil*.08-spine.rotation.x;
          ex=(weapon>2?.59:.267)+reload*.53;ay=-.106; az=-.082;
        }else{
          ax=1.225-reload*.42-spine.rotation.x; ex=.523+reload*.53;ay=-.944;az=.107;
        }
      }
      if(fall){ax=.17*s;ex=.32;az=s*(.16+ease*(s===1?1.07:.61));}
      arm.rotation.set(ax,ay,az,'YZX'); elbow.rotation.set(ex,0,0);
      hand.rotation.set(talk?.135*gesture:0,talk?s*(.669+.17*S(t*4)):0,phone?-.096*s:0);
      digit.rotation.z=-s*(loot?.19+gather*.84:phone?.434:aiming||reach||id&&s===1?.98:talk?.118:stretch?.051:.24+.072*breath);
    }
    language(action,t,elapsed,dt,id,walk)
    if(blendAge<blendSpan){
      const u=blendAge/blendSpan, remaining=1-u*u*(3-2*u);
      hips.position.y=mix(hips.position.y,fromY,remaining);
      for(let j=0;j<joints.length;j++)joints[j].quaternion.slerp(previous[j],remaining);
    }
    const flinch=root.userData.flinch;
    if(flinch&&action==='hit'){
      const r=S(clamp(t/.245)*PI)*flinch.side;
      if(flinch.zone==='head'){head.rotation.z+=r*.42;head.rotation.x+=Math.abs(r)*.213;}
      else if(flinch.zone==='leg'){hips.rotation.z+=r*.184;spine.rotation.z-=r*.163;}
      else if(flinch.zone==='arm')limbs[flinch.side>0?1:0].arm.rotation.z+=r*.519;
      else{spine.rotation.y+=r*.327;spine.rotation.z+=r*.196;}
    }
    locomotion(dt,action,!sit&&!jump&&!fall&&!reach&&!stretch&&!phone&&!talk&&!loot,crouch,walking||action==='idle'||crouch);
    handPose(id,data.cabin?(data.cabin.reload?'reload':'aim'):action,data.cabin?.reload?1.27-data.cabin.reload:t,speed,swing,punch,recoil,dt);
    if(data.bag||data.smoke||data.accessory){
      const bag=!!data.bag&&!id&&(action==='idle'||action==='walk')
      const smoke=!!data.smoke&&!id&&action==='idle'
      data.ambient(bag,smoke,elapsed)
      data.accessory=bag||smoke
    }
  };
  root.userData.pose();return root;
}

// Microtexture derived from seeded noise. Green and blue encode tangent-space slopes.
function grain(){
  const D=256, data=new Uint8Array(D*D*4);let seed=324091;
  for(let i=0;i<data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed>>>24; data[i+3]=255;
  }
  for(let y=0;y<D;y++)for(let x=0;x<D;x++){
    const ix=(x+y*D)*4;
    data[ix+1]=128+(data[((x+1)%D+y*D)*4]-data[ix])*.48;
    data[ix+2]=128+(data[(x+(y+1)%D*D)*4]-data[ix])*.48;
  }
  const map=new T.DataTexture(data,D,D,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter; map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true; map.needsUpdate=true; return map;
}
// Mold a periodic tire heightfield. Tread grooves, sidewall stamps and the
// edge slopes used as tangent detail share one compact procedural texture.
function tireTexture(){
  if(typeof document==='undefined')return detail;
  const canvas=document.createElement('canvas'),D=1024,H=256;
  canvas.width=D;canvas.height=H;
  const c=canvas.getContext('2d');
  c.fillStyle='#888';c.fillRect(0,0,D,H);
  for(const side of [-1,1]){
    c.save();c.translate(D/2,H/2);c.scale(side,side);
    c.fillStyle='#a5a5a5';
    for(const y of [65,68,104,106,112])c.fillRect(-D/2,y,D,1.7);
    c.fillStyle='#414141';
    for(const y of [5,14,24])c.fillRect(-D/2,y,D,2);
    c.strokeStyle='#373737';c.lineWidth=2.35;
    for(let j=-35;j<35;j++){
      c.beginPath();c.moveTo(j*16,0);c.lineTo(j*16+7,15);c.lineTo(j*16+9,23);c.lineTo(j*16+17,42);c.lineTo(j*16+22,62);c.stroke();
      c.fillStyle='#777';c.fillRect(j*16+3,67,2,7);
    }
    c.font='bold 23px sans-serif';c.fillStyle='#b5b5b5';c.textAlign='center';
    for(const x of [-250,250])c.fillText('ECIV    •    245 / 40    R18',x,97);
    for(let i=0;i<16;i++)for(let j=-1;j<=1;j++){
      c.save();c.translate(j*512-45+i*6,88);c.rotate(.28);c.fillRect(-1,-10,2.5,20);c.restore();
    }
    c.restore();
  }
  const mapData=c.getImageData(0,0,D,H).data,rgba=new Uint8Array(mapData.length);
  for(let y=0;y<H;y++)for(let x=0;x<D;x++){
    const i=4*(x+D*y),h=mapData[i];
    rgba[i]=h;rgba[i+1]=128+mapData[4*((x+1)%D+D*y)]-h;
    rgba[i+2]=128+mapData[4*(x+D*((y+1)%H))]-h;
    rgba[i+3]=255;
  }
  const map=new T.DataTexture(rgba,D,H,T.RGBAFormat);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.wrapS=T.RepeatWrapping;map.needsUpdate=true;
  return map;
}
const detail=grain(),tread=tireTexture(), PAINT=[.225,.426,.93], RUBBER=[.83,.01,0], CHROME=[.19,.89,.06], ABS=[.52,.09,.06], PANE=[.128,.17,-1], SIDE=[.128,.17,-2], LENS=[.177,.27,.66];
function vehicleMaterial(condition,glass=false){
  const mat=new T.MeshPhysicalMaterial({vertexColors:true,clearcoat:1,clearcoatRoughness:.082,side:T.DoubleSide,transparent:glass,depthWrite:!glass});
  if(glass){
    mat.defines.ECIV_GLASS=1;mat.forceSinglePass=true;mat.envMapIntensity=1.61;
  }
  mat.onBeforeCompile=sh=>{
    sh.uniforms.eGrain={value:detail};sh.uniforms.eCondition={value:condition};sh.uniforms.eTread={value:tread};
    sh.vertexShader='attribute vec4 finish; varying vec4 vFinish; varying vec3 vPanel;\n'+sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish=finish; vPanel=position;')
    .replace('#include <skinning_vertex>',`
      #include <skinning_vertex>
      #ifdef USE_SKINNING
      if(finish.w<-.1){
        float squash=1.-smoothstep(.0,.13,transformed.y);
        transformed.x+=.034*sign(transformed.x+finish.w+3.)*squash;
        transformed.y=max(.008,transformed.y);
      }
      #endif
    `);
    sh.fragmentShader='uniform sampler2D eGrain; uniform sampler2D eTread; uniform vec3 eCondition; varying vec4 vFinish; varying vec3 vPanel;\n'+sh.fragmentShader
    .replace('#include <metalnessmap_fragment>',`
    vec2 panelUV = vec2(vPanel.x+vPanel.z,vPanel.y+vPanel.z*.27);
    vec3 micro = texture2D(eGrain,panelUV*.67).rgb;
    float streak = texture2D(eGrain,panelUV*vec2(.083,.141)).r;
    float roadDust = clamp(eCondition.x * (1.0-smoothstep(.22,1.24,vPanel.y)) * (.28+.93*streak+.43*micro.r),0.,.78);
    float metalnessFactor = vFinish.y*(1.-roadDust);
    roughnessFactor=mix(vFinish.x,.856,roadDust);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.204,.143,.085)*(.53+.75*micro.r),roadDust);
    float wet=eCondition.z;
    vec2 flakeUV=panelUV*3.2;
    float flake=texture2D(eGrain,flakeUV).r;
    if(vFinish.z>.76){
      float scar=smoothstep(.55,.71,texture2D(eGrain,panelUV*vec2(.078,2.87)).x)*eCondition.y;
      roughnessFactor=mix(roughnessFactor,.124,wet)+scar*.32;
      // Directional sparkle dies out before the screen footprint aliases.
      float nearCoat=1.-smoothstep(3.,12.,length(vViewPosition));
      float sparkle=nearCoat*smoothstep(.71,.93,flake)*smoothstep(.48,.88,micro.r);
      diffuseColor.rgb*=.942+flake*.118+sparkle*.36;
      metalnessFactor=clamp(metalnessFactor+.21*sparkle,0.,1.);
      roughnessFactor=max(.053,roughnessFactor-.061*sparkle);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31),scar*.44);
      micro.gb+=vec2(flake-.5,streak-.5)*.23;
    }
    bool tire=vFinish.z < -3.5;
    if(tire){
      vec3 grooves=texture2D(eTread,vec2(-4.-vFinish.z,vFinish.y)).rgb;
      metalnessFactor=.016;
      diffuseColor.rgb*=.25+1.78*grooves.r+1.28*max(0.,grooves.r-.61);
      micro.gb=grooves.gb;
      roughnessFactor=mix(.955,.58,grooves.r);
    }
    totalEmissiveRadiance+=max(0.,vFinish.a)*diffuseColor.rgb;
    `)
    .replace('#include <normal_fragment_maps>',`
    normal=normalize(normal+vec3(micro.gb-.5,0.)*(tire?1.28:(.014+.126*roadDust+roughnessFactor*.058)));
    #ifdef ECIV_GLASS
      float angle=abs(dot(normal,normalize(vViewPosition)));
      float fresnel=pow(max(0.,1.-angle),2.16);
      diffuseColor.a=.239+.612*fresnel+.094*roadDust;
      roughnessFactor=clamp(.08+.29*roadDust+.062*(streak-.5)-.043*wet,.038,.4);
      diffuseColor.rgb*=mix(vec3(.73,.89,.98),vec3(.99),fresnel);
      normal=normalize(normal+wet*.042*vec3(micro.gb-.5,0.));
    #endif
    `)
    .replace('#include <lights_physical_fragment>',`
    #include <lights_physical_fragment>
    material.clearcoat=max(0.,vFinish.z)*(1.-roadDust)+.1*wet;
    material.clearcoatRoughness=clamp(.099+.044*(flake-.5)+.15*roadDust-.049*wet,.038,.4);
    #ifdef ECIV_GLASS
      material.clearcoat=.87;
    #endif
    `);
  };
  return mat;
}
const mix=(x,y,t)=>x+(y-x)*t;
function wheel(b,parent,x,y,z,radius,width,side,style){
  const hub=b.bone(parent,x,y,z), rot=PI/2, diameter=radius*2;
  b.coat=RUBBER;
  const rubberStart=b.p.length/3;
  // Crown, shoulder, sidewall and recessed rim share a single revolved profile.
  const sport=style==='sport',truck=style==='pickup'||style==='van', cruiser=style==='cruiser';
  const profile=[[-.441,.648],[-.49,.705],[-.511,.826],[-.48,.933],[-.413,.978],[-.358,.996],[0,1],[.358,.996],[.413,.978],[.48,.933],[.511,.826],[.49,.705],[.441,.648]];
  const steps=side?36:32;
  b.grid((u,v)=>{ b.coat=[.86,v,-4-u]; return 0x1c1d21;},steps,profile.length-1,(u,v)=>{
    const [depth,span]=profile[Math.round(v*(profile.length-1))];
    return [depth*width,span*radius*C(u*2*PI),span*radius*S(u*2*PI)];
  });
  hub.userData.rubber=[rubberStart,b.p.length/3];
  b.coat=ABS;
  b.cyl(0x16191d,0,0,0,diameter*.665,width*.391,diameter*.665,26,0,0,rot);
  b.coat=CHROME;
  const facings=side?[side]:[-1,1];
  for(const s of facings){
    const rim=b.rim||0
    const x=width*.466*s, count=rim?[0,6,15,11][rim]:sport?5:truck?6:style==='compact'?9:7;
    const point=(a,r,offset)=>[x+offset*s,C(a)*r*radius,S(a)*r*radius];
    const rimColor=[cruiser?0x404650:sport?0xb4c2cb:0xb8bec2,0x353c49,0xdc965c,0xf4f6ed][rim]
    if(rim===3)b.cyl(0xa6b7c7,x-s*.012,0,0,diameter*.589,.017,diameter*.589,32,0,0,rot)
    if(rim>0)b.grid(rim===2?0xe2be8c:ALLOY,steps,2,(u,v)=>point(u*2*PI,.673+v*.031,.016*S(v*PI)+.004))
    b.grid(0x373d47,steps,1,(u,v)=>point(u*2*PI,.616,-.095*v));
    b.grid(rimColor,steps,3,(u,v)=>point(u*2*PI,.607+v*.085,.016*S(v*PI)-.006*v));
    b.grid(0x767e88,steps,2,(u,v)=>point(u*2*PI,.274+v*.255,-.047));
    b.cyl(DARK,x-s*.047,0,0,diameter*.292,.012,diameter*.292,16,0,0,rot);
    b.cyl(0x58616a,x-s*.009,0,0,diameter*.182,.041,diameter*.182,16,0,0,rot);
    b.coat=[.299,.61,.29];
    for(let j=0;j<count;j++){
      const a=j*2*PI/count;
      for(const branch of (rim===1||rim===2||!rim&&sport)?[-1,1]:[1]){
        const angle=a+branch*(rim===2?.253:sport?.168:.083);
        const A=point(a-(rim===2?.09:.232),.162,.011),B=point(a+(rim===2?.09:.232),.162,.011);
        const C1=point(angle+.066,.631,.004),D1=point(angle-.066,.631,.004);
        b.face(rimColor,A,B,C1,D1);
        b.face(0x53606c,A,D1,point(angle-.106,.62,-.021),point(a-.27,.174,-.017));
        b.face(0x87929c,B,C1,point(angle+.092,.62,-.017),point(a+.259,.174,-.017));
      }
    }
    b.coat=CHROME;
    for(let j=0;j<5;j++){
      const [X,Y,Z]=point(j*2*PI/5,.139,.016);
      b.cyl(0x9299a2,X,Y,Z,.016,.014,.016,6,0,0,rot);
    }
    b.cyl(INK,x+s*.017,0,0,diameter*.092,.017,diameter*.092,12,0,0,rot);
    b.cyl(sport?0xc95b35:ALLOY,x+s*.027,0,0,diameter*.061,.005,diameter*.061,12,0,0,rot);
    // Caliper stays fixed relative to the axle as the spokes turn.
    b.joint=parent;b.coat=PAINT;
    b.box(sport?0xaa291c:0x666972,hub.position.x+x-s*.04,y+.015,z+radius*.445,.023,radius*.47,radius*.171,-.155);
    b.joint=hub;
  }
  return hub;
}

// One continuous aperture per windshield or door. The body is genuinely open
// beneath the glass so that oblique views can see through both rows of seats.
function paneGrid(glass,tag,u,v,fn,side=false){
  const start=glass.f.length;
  glass.coat=side?SIDE:PANE;
  glass.grid(0x142431,u,v,fn);
  const center=vec(fn(.5,.5)), axis=vec(fn(1,.5)).sub(vec(fn(0,.5))), up=vec(fn(.5,1)).sub(vec(fn(.5,0)));
  const width=axis.length(),height=up.length(),normal=axis.cross(up).normalize();
  if((side?normal.x*center.x:normal.z*center.z)<0)normal.negate();
  const spec={tag,start,end:glass.f.length,width,height,center,normal};
  (glass.panes??=[]).push(spec);
  return spec;
}
function windowFrame(b,glass,surface,paint,outer,inner,columns,side=false){
  const [u0,v0,u1,v1]=outer,[a,c,d,e]=inner;
  function ring(color,from,to,fn){
    const [l,bottom,r,top]=from, [li,bi,ri,ti]=to;
    for(const [k,h] of [[bottom,bi],[top,ti]])b.grid(color,columns,2,(u,v)=>fn(mix(mix(l,r,u),mix(li,ri,u),v),mix(k,h,v)));
    for(const [k,h] of [[l,li],[r,ri]])b.grid(color,2,7,(u,v)=>fn(mix(k,h,u),mix(mix(bottom,top,v),mix(bi,ti,v),u)));
  }
  const mid=[a-.009,c-.015,d+.009,e+.015];
  b.coat=PAINT;ring(paint,[u0,v0,u1,v1],mid,surface);
  b.coat=ABS;ring(0x141b22,mid,inner,surface);
  const [x,,z]=surface(.5,.5);
  const tag=side?(x<0?'left':'right')+(a>.1?'-rear':'-front'):z<0?'front':'rear';
  return paneGrid(glass,tag,columns,7,(u,v)=>surface(mix(a,d,u),mix(c,e,v)),side);
}

function cabin(b,body,type,W,H,waist,af,ar,doors,bf){
  const sport=type==='sport', tall=type==='van'||type==='pickup'||H>1.68;
  const seatX=.441*W, head=Math.min(H-.211,waist+(tall?.426:.302)), seatZ=sport?.113:.058, deck=waist-.081;
  const trim=sport?0x554137:tall?0x3a4148:0x493f3a, edge=sport?0x855c40:0x57565a;
  // A sculpted instrument cowl, glare hood, vents and recessed illuminated cluster.
  b.coat=ABS;
  b.box(0x121519,0,deck-.172,af+.129,1.744*W,.385,.582);
  b.ball(0x22262c,0,deck+.041,af+.13,1.87*W,.223,.793,12);
  b.ball(INK,-seatX,deck+.063,-.699,.54,.191,.391,10);
  b.box(DARK,0,deck-.116,-.549,.313,.298,.217,-.123);
  b.box(0x0d1219,0,deck-.058,-.427,.257,.154,.03,-.123);
  b.light=1;
  b.box(0x27536b,0,deck-.053,-.411,.222,.116,.008,-.123);
  for(const s of [-1,1])b.cyl(0x47788b,-seatX+s*.079,deck+.038,-.526,.103,.03,.103,10,PI/2);
  b.light=0;
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)b.box(INK,s*W*.718,deck-.015-j*.022,af+.435,.184,.012,.016);
    const door=doors[s>0?1:0],start=b.ids.length;
    const z=(door.front+door.back)*.5,span=door.back-door.front-.05;
    b.box(0x15181e,s*W*.877,deck-.207,z,.091,.51,span);
    b.box(DARK,s*W*.851,deck+.042,z,.141,.064,span);
    b.box(0x747981,s*W*.797,deck-.028,z+.18,.019,.03,.17);
    b.box(trim,s*W*.809,deck-.183,z+.055,.082,.068,span*.55);
    b.box(DARK,s*W*.818,deck-.337,z,.039,.13,span*.66);
    b.cyl(0x15181e,s*W*.792,deck-.311,z-.218,.142,.026,.142,12,0,0,PI/2);
    for(let j=start;j<b.ids.length;j+=4)b.ids[j]=door.hinge.userData.id;
    if(door.back<.7)b.box(0x15181e,s*W*.88,deck-.171,(door.back+.83)*.5,.1,.48,.83-door.back);
    // Bucket, bolsters, lumbar insert, twin headrest pins and rolled headrest.
    const x=seatX*s;
    b.ball(trim,x,head-.597,seatZ-.131,.546,.173,.602,10);
    b.ball(trim,x,head-.355,seatZ+.207,.493,.614,.198,12,-.192);
    b.ball(edge,x,head-.318,seatZ+.165,.317,.485,.177,10,-.184);
    for(const n of [-1,1]){
      b.ball(trim,x+n*.197,head-.358,seatZ+.143,.129,.503,.218,10,-.205);
      b.cyl(ALLOY,x+n*.067,head-.079,seatZ+.249,.015,.112,.015,6);
      b.box(0x9d8e80,x+n*.14,head-.314,seatZ+.091,.007,.316,.007,-.191);
    }
    b.ball(trim,x,head-.022,seatZ+.233,.28,.234,.171,12,-.125);
    if(!sport&&!tall)b.ball(trim,x,head-.173,ar-.367,.288,.203,.136,8);
  }
  b.box(INK,0,deck-.298,.091,.198,.374,1.205);
  b.box(trim,0,deck-.104,.19,.195,.106,.425);
  b.cyl(DARK,0,deck-.071,-.23,.044,.16,.044,8);b.ball(ALLOY,0,deck+.016,-.23,.061,.063,.067);
  if(type!=='van')b.box(0x141a22,0,deck,ar-.235,1.69*W,.237,.53);
  if(!sport&&!tall)b.box(trim,0,deck-.147,ar-.398,1.568*W,.527,.191,-.193);
  const mirrorZ=af+(bf-af)*.965;
  b.box(INK,0,H-.163,mirrorZ,.241,.071,.048);
  b.box(DARK,0,H-.117,mirrorZ,.035,.081,.033);
  const steering=b.bone(body,-seatX,deck+.031,-.417);
  b.coat=ABS;
  b.solid(0x14191e,primitive('steering',()=>new T.TorusGeometry(.16,.017,6,24)),0,0,0,1,1,1);
  b.cyl(DARK,0,0,0,.13,.059,.13,16,PI/2);
  for(let j=0;j<3;j++){
    const a=j*PI*.5;
    b.box(0x373f48,C(a)*.097,-S(a)*.097,0,.129,.035,.026,0,0,-a);
  }
  // Keep the seat transforms part of the existing vehicle rig. The occupants
  // share the same adult appearance and hand solve as their on-foot selves.
  const driver=b.bone(body,-seatX,head,seatZ-.035)
  const passenger=b.bone(body,seatX,head,seatZ-.035)
  b.joint=body
  return {driver,passenger,steering,seatX,seatZ,head}
}
function seatedActor(parts,seat,type,occupied,t,steer,passenger=false){
  seat.visible=!!occupied
  seat.scale.setScalar(occupied?1:.001)
  if(!occupied)return
  const player=occupied===2,role=player?'player':type==='cruiser'?'cop':'civilian'
  const seed=(parts.driverId||0)+(passenger?7:0)
  if(!seat.figure){
    const figure=seat.figure=human(seed,0,role==='player'?'civilian':role)
    seat.add(figure)
    figure.position.set(0,-.958,.052);figure.scale.set(.908,.767,.933)
    const {mesh,far}=figure.userData.rig
    mesh.scale.setScalar(1);far.scale.setScalar(1)
    mesh.castShadow=far.castShadow=false
    if(!passenger&&parts.farDriver){
      const proxy=new T.SkinnedMesh(far.geometry,far.material)
      proxy.bind(mesh.skeleton,mesh.bindMatrix)
      proxy.frustumCulled=false;proxy.castShadow=false
      parts.farDriver.add(proxy);seat.proxy=proxy
    }
  }
  const figure=seat.figure,d=figure.userData,avatar=player&&parts.hero===1?7:avatarIndex(seed,role)
  const outfit=player?(parts.outfit||0):0
  const update=d.avatar!==avatar||d.outfit!==outfit
  if(update){
    d.role=role;d.outfit=outfit;d.changeSkin(avatar)
    if(seat.proxy){
      seat.proxy.geometry=d.rig.far.geometry
      seat.proxy.material=d.rig.far.material
    }
  }
  if(player||d.clothing) dress(figure,player?parts.hero:0,player?parts.look:undefined,player)
  const cabin=player&&!passenger?parts.cabin:null
  if(!cabin&&!d.cabin&&!update&&seat.nextPose>t&&Math.abs(steer-seat.steer)<.018)return
  seat.steer=steer;seat.nextPose=t+(passenger?.085:.049)
  d.cabin=cabin
  d.lookAtPoint=cabin?.focus||null
  d.pose('drive',t,cabin?.id||0,1,.05,0)
  d.rig.head.rotation.y=cabin?cabin.turn*.69:-steer*.26+.073*S(t*.85+seed)
  if(cabin)return
  if(!passenger&&parts.interior)d.steer(parts.interior.steering)
  else if(seat.yoke){
    seat.yoke.rotation.z=-.39*steer
    d.steer(seat.yoke)
  }
  else for(const limb of d.rig.limbs){
    limb.arm.rotation.x=.092;limb.elbow.rotation.x=1.052
    limb.arm.rotation.z=limb.s*.094
  }
}
function roadCar(b,base,model,paint){
  const {type,kit}=model
  const [length,width,height,shoulder,spacing,r,af,bf,br,ar]=model.body, L=length/2,W=width/2;
  const sport=type==='sport',van=type==='van',pickup=type==='pickup',cop=type==='cruiser', tall=van||pickup||height>1.68, compact=type==='compact';
  const body=b.bone(base), hubs=[],glass=new Forge(),hatch=van||compact||height>1.68&&!pickup||model.className==='Wagon';
  // The liftgate hinge also carries the rear pane on short-deck vehicles.
  // Keep closed geometry in bind space, with its skin indices assigned to the hinge.
  const lid=b.bone(body,0,hatch?height-.055:shoulder+(pickup?.13:.076),hatch?br:ar);
  b.joint=body;
  const attachLid=start=>{for(let i=start;i<b.ids.length;i+=4)b.ids[i]=lid.userData.id};
  const gateGlass=hatch?new Forge():null;
  const doorFront=af+.038,doorBack=mix(af,ar,pickup?.92:van?.391:sport?.651:.506);
  const doors=[-1,1].map(side=>{
    const hinge=b.bone(body,side*W*.963,0,doorFront);
    return {side,hinge,front:doorFront,back:doorBack,glass:new Forge()};
  });
  const attachDoor=(s,start)=>{
    const id=doors[s>0?1:0].hinge.userData.id;
    for(let i=start;i<b.ids.length;i+=4)b.ids[i]=id;
  };
  b.joint=body;
  const headlights=[];
  paint=cop?(b.custom?paint:model.color):paint;
  const skirt=sport?.129:tall?.26:.176, dz=sport?-.026:-.074, front=-spacing*.5+dz, rear=spacing*.5+dz;
  const gaussian=x=>Math.exp(-x*x);
  const waist=v=>.915+.092*S(v*2.719)+.013*S(v*8.87)+.032*gaussian((v-.798)/.092)-.051*clamp((v-.875)/.125)**2;
  const fender=z=>gaussian((z-front)/.576)+gaussian((z-rear)/.609);
  const edge=z=>shoulder+.046*z/L+(sport?.063:.029)*fender(z)-(sport?.152:.107)*Math.pow(clamp(-z/L),3)-.022*clamp((z/L-.86)/.14)**2;
  const tailRise=z=>clamp((z-rear-r-.056)/.461)**.85*(sport?.127:tall?.119:.102);
  const bottom=(z)=>{const u=Math.min(Math.abs(z-front),Math.abs(z-rear));return u<r+.043?r+Math.sqrt(Math.max(0,(r+.043)**2-u*u)):skirt+tailRise(z);};
  const flank=(z,v,offset=0,s=1)=>{
    const y=mix(bottom(z),edge(z),v);
    const t=(y-skirt-tailRise(z))/(edge(z)-skirt-tailRise(z));
    return shell(s*(waist(t)+offset),y,z);
  };
  function shell(x,y,z){
    // Quarter panels swell over the axles. Taper and curl both bumper corners.
    const tip=clamp((Math.abs(z)/L-.755)/.245),v=(y-skirt)/(edge(z)-skirt);
    const bustle=(tall?.019:.042)*fender(z), nose=z<0;
    const taper=1-(nose?.092:.069)*tip**2 + bustle-.011;
    const round=(nose?.274:.239)*Math.abs(x)**4;
    const contour=(nose?.089:.071)*clamp((v-.71)/.29)**2+.022*(v-.48)**2;
    const crease=(nose?.016:.047)*gaussian((v-.612)/.132);
    return [x*W*taper,y,z-Math.sign(z)*tip**2*(round+contour+crease)];
  }
  function deck(x,z){
    const [X,y,Z]=shell(waist(1)*x,edge(z),z);
    return [X,y+.047*(1-x*x)+.039*(1-x**8),Z];
  }
  const zTracks=[-L,-L+.059,-L+.113,af,ar,L-.107,L-.049,L,doorFront,doorBack];
  for(const mid of [front,rear]){
    for(let j=0;j<=20;j++)zTracks.push(mid+(r+.0429)*C(j*PI/20));
    zTracks.push(mid-r-.059,mid+r+.059);
  }
  for(let j=1;j<12;j++)zTracks.push(-L+j*length/12);
  zTracks.sort((a,b)=>a-b);
  b.coat=PAINT;
  for(const s of [-1,1]){
    const point=(u,v)=>flank(zTracks[Math.round(u*(zTracks.length-1))],v,0,s);
    // Split the actual body skin at the jambs, so an open door leaves a hole.
    for(const [lo,hi] of [[-L,doorFront],[doorFront,doorBack],[doorBack,L]]){
      const start=b.ids.length,first=zTracks.indexOf(lo),last=zTracks.indexOf(hi);
      b.grid((u,v)=>v<.1?tint(paint,.63):paint,last-first,12,
        (u,v)=>flank(zTracks[first+Math.round(u*(last-first))],v,0,s));
      if(lo===doorFront){
        for(const z of [lo,hi])b.grid(0x20242a,1,9,(u,v)=>flank(z,v,-u*.109,s));
        attachDoor(s,start);
      }
    }
    b.coat=ABS;
    b.grid(INK,zTracks.length-1,1,(u,v)=>{
      const [x,y,z]=point(u,0);return [x-s*v*.19,y-.019*v,z];
    });
    b.grid(INK,12,3,(u,v)=>{
      const z=mix(front+r+.058,rear-r-.058,u);
      const p=flank(z,.028*v,.011+.051*v,s);p[1]-=.049*v;return p;
    });
    for(const mid of [front,rear]){
      b.coat=tall?ABS:PAINT;
      b.grid(tall?INK:tint(paint,.83),22,3,(u,v)=>{
        const arc=r+.043+v*.042,z=mid+arc*C(u*PI);
        const y=r+arc*S(u*PI), weight=(y-skirt)/(edge(z)-skirt);
        return shell(s*(waist(weight)+.008+.014*S(v*PI)),y,z);
      });
      b.coat=ABS;
      b.box(TIRE,s*W*.699,r+.047,mid,.081,1.73*r,2.31*r);
    }
    b.coat=PAINT;
    const splits=pickup||sport?[doorFront,doorBack]:[doorFront,doorBack,van?1.64:ar-.34];
    for(const z of splits)b.grid(0x252629,1,12,(u,v)=>flank(z+u*.007-.043*S(v*PI),v,.005,s));
    for(const z of splits.slice(1)){
      const start=b.ids.length,[x,y,Z]=flank(z-.192,.775,.017,s);
      b.coat=CHROME;
      b.ball(0x272932,x,y,Z,.027,.057,.201,12);
      b.ball(tall?INK:ALLOY,x+s*.018,y+.009,Z,.043,.029,.179,12);
      if(z===doorBack){
        attachDoor(s,start)
        const door=doors[s>0?1:0]
        door.handle=new T.Vector3(x+s*.018,y+.009,Z).sub(door.hinge.position)
      }
    }
    if(cop){
      b.coat=PAINT;
      for(const [lo,hi] of [[doorFront,doorBack],[doorBack,.949]]){
        const start=b.ids.length;
        b.grid(0xe4e5df,7,10,(u,v)=>flank(mix(lo,hi,u),.061+v*.917,.007,s));
        b.grid(0x194c7f,7,1,(u,v)=>flank(mix(lo,hi,u),.314+v*.192,.018,s));
        if(lo===doorFront){
          b.cyl(HONEY,s*(W+.048),.598,-.42,.323,.018,.323,6,0,0,PI/2);
          b.cyl(0x113364,s*(W+.064),.598,-.42,.251,.018,.251,6,0,0,PI/2);
          attachDoor(s,start);
        }
      }
    }
    const mirror=b.ids.length;
    b.coat=ABS;
    b.box(INK,s*W*.983,edge(af)+.062,af+.227,.211,.059,.088,.13,0,-s*.29);
    b.coat=PAINT;
    b.ball(paint,s*W*1.088,edge(af)+.113,af+.203,.276,.136,.168,10);
    b.coat=PANE;
    b.ball(0x354251,s*W*1.088,edge(af)+.115,af+.257,.232,.103,.082,8);
    attachDoor(s,mirror);
    b.coat=PAINT;
  }
  b.coat=ABS;b.box(TIRE,0,skirt+.057,-.217,width*.721,.095,length-.821);
  b.coat=PAINT;
  // Decks and bonnet. Carve two restrained ridges beside the engine cover.
  for(const end of [-1,1]){
    const cabin=end<0?af:ar,deckStart=b.ids.length;
    b.grid(paint,24,12,(u,v)=>{
      const x=u*2-1,z=mix(end*L,cabin,v), p=deck(x,z);
      if(end>0&&pickup)p[1]-=.155*S(v*PI);
      if(end<0)p[1]+=.038*gaussian((Math.abs(x)-.64+v*.189)/.117)*S(PI*v);
      else p[1]+=.022*S(v*PI)*gaussian(v/.268);
      return p;
    });
    b.coat=ABS;
    if(end>0&&pickup)continue;
    for(const s of [-1,1]){
      b.grid(0x202024,2,12,(u,v)=>{
        const z=mix(end*(L-.101),cabin,v),p=deck(s*(.856+u*.006+.018*v),z);
        p[1]+=.003;return p;
      });
    }
    if(end>0)attachLid(deckStart);
    b.coat=PAINT;
  }
  // Recess the luggage liner inside the rounded rear quarter panels. The
  // sealing lip follows the deck contour, including both tapered corners.
  if(!pickup){
    const startZ=van?.53:ar,stop=L-.21,reach=stop-startZ,back=(startZ+stop)*.5;
    const floor=van?.59:shoulder-.286;
    b.coat=ABS;
    b.box(INK,0,floor,back,width*.698,.052,reach+.036);
    b.box(DARK,0,(floor+shoulder)/2,startZ,1.419*W,shoulder-floor+.073,.037);
    for(const sign of [-1,1]){
      b.box(INK,sign*W*.736,(floor+shoulder)/2,back,.071,shoulder-floor+.028,reach);
      b.grid(DARK,12,3,(u,v)=>{
        const p=deck(sign*(.975-.25*v),mix(ar,L-.023,u));
        p[1]-=.006+.031*v;
        return p;
      });
      b.grid(INK,12,1,(u,v)=>{
        const p=deck(sign*.727,mix(ar,L-.052,u));
        p[1]-=.033+.185*v;
        return p;
      });
      if(shoulder>.94)b.box(0x575c65,sign*.52,shoulder-.116,stop-.054,.113,.062,.054);
    }
    if(van){
      b.box(DARK,0,1.273,.518,1.775,1.451,.052);
      for(let k=-6;k<=6;k++)b.box(0x5e5d5a,k*.131,floor+.025,back,.027,.019,reach);
      for(let k=0;k<3;k++){
        const x=(k-1)*.423,h=.261+.124*k,z=back+.214*(k%2);
        b.box(0x997553,x,floor+.061+h*.5,z,.376,h,.521);
        b.box(0xd4b881,x,floor+.062+h*.5,z,.06,h+.003,.523);
      }
    }else if(!hatch){
      b.box(0x50382d,.165,shoulder-.169,back,.67,.165,reach*.66,0,.061);
      for(const x of [-.042,.368])b.box(0x191c23,x,shoulder-.159,back,.05,.167,reach*.714,0,.061);
      b.box(0xc79848,.169,shoulder-.074,back,.18,.029,.053);
      const start=b.ids.length;
      b.box(INK,0,shoulder+.024,back,W*1.412,.031,reach*.977);
      b.box(DARK,0,shoulder+.006,back,W*1.222,.01,reach*.752);
      b.box(0x505967,0,shoulder+.009,stop-.026,.106,.034,.057);
      for(const x of [-.486,.486]){
        b.box(0x313640,x,shoulder+.001,back,.045,.023,reach*.97);
        for(const end of [-1,1])b.cyl(ALLOY,x,shoulder-.012,back+.364*reach*end,.021,.009,.021,6);
      }
      attachLid(start);
    }
  }
  b.coat=PAINT;
  const crown=(x,z)=>height-.044*x*x-.054*x**8-.034*((z-(br+bf)*.5)/((br-bf)*.5))**2;
  const roofWidth=tall?.884:sport?.723:.783;
  const roof=(x,z)=>[W*x*(roofWidth+.027*S((z-bf)/(br-bf)*PI)),crown(x,z),z];
  const capPaint=kit==='black'||kit==='lux'?INK:kit==='crest'||kit==='camper'?WHITE:paint
  b.grid(capPaint,24,10,(u,v)=>roof(2*u-1,mix(bf,br,v)));
  for(const s of [-1,1]){
    const a=s<0?af:ar, top=s<0?bf:br;
    const pane=(x,v,h=0)=>{
      const lo=deck(x,a),hi=roof(x,top);
      return [mix(lo[0],hi[0],v)+.051*x*S(v*PI),mix(lo[1],hi[1],v)+.039*S(v*PI)+h,mix(lo[2],hi[2],v)+s*(.041*S(v*PI)+h)];
    };
    const frameStart=b.ids.length,panels=s>0&&hatch?gateGlass:glass;
    const panel=windowFrame(b,panels,(u,v)=>pane(2*u-1,v),paint,[0,0,1,1],[.045,.063,.955,.922],18);
    if(s>0&&hatch)attachLid(frameStart);
    if(s<0){
      b.coat=ABS;
      for(const x of [-.44,.382])b.grid(0x17191d,8,1,(u,v)=>pane(x+(u-.5)*.681,.118+u*.044+v*.014,.007));
    }
    if(s>0&&!pickup&&!van){
      b.coat=ABS;
      for(let i=1;i<8;i++)panels.grid(0x413a39,12,1,(u,v)=>pane((u*2-1)*.872,.087+i*.099+v*.004,.018));
      panel.end=panels.f.length;
    }
  }
  for(const s of [-1,1]){
    const sidePane=(u,v,d=0)=>{
      const q=deck(s,mix(af,ar,u)),p=roof(s,mix(bf,br,u));
      return [mix(q[0],p[0],v)+s*(.051*S(v*PI)+d),mix(q[1],p[1],v)+.039*S(v*PI),mix(q[2],p[2],v)+(2*u-1)*.041*S(v*PI)];
    };
    const limit=van?.358:pickup?.918:.94;
    const split=van?.391:pickup?1:sport?.651:.506,start=b.ids.length;
    const frontGlass=doors[s>0?1:0].glass;
    if(pickup||van)windowFrame(b,frontGlass,sidePane,paint,[0,0,split,1],[.057,.061,limit,.863],14,true);
    else windowFrame(b,frontGlass,sidePane,paint,[0,0,split,1],[.049,.059,split-.012,.865],12,true);
    b.coat=CHROME;
    b.grid(sport?DARK:ALLOY,8,1,(u,v)=>sidePane(mix(.032,split,u),.022+v*.022,.021));
    attachDoor(s,start);
    if(van){
      b.coat=PAINT;b.grid(paint,12,7,(u,v)=>sidePane(.391+.609*u,v));
      if(kit==='rescue'||kit==='delivery'||kit==='camper'){
        for(const y of [0,.078])b.grid(y?kit==='rescue'?0xe95537:0xe5a638:0x296469,18,2,
          (u,v)=>sidePane(.407+.585*u,.1+.425*u+y+v*(y?.047:.082),.016))
        if(kit==='rescue'){
          b.grid(0x097671,5,5,(u,v)=>sidePane(.557+.094*(u-v),.567+.184*(u+v-1),.021))
          b.grid(WHITE,5,5,(u,v)=>sidePane(.557+.047*(u-v),.567+.09*(u+v-1),.028))
        }
      }
    }
    if(!pickup&&!van){
      windowFrame(b,glass,sidePane,paint,[split,0,1,1],[split+.021,.059,limit,.865],10,true);
      b.coat=CHROME;
      b.grid(sport?DARK:ALLOY,5,1,(u,v)=>sidePane(mix(split,limit,u),.022+v*.022,.021));
    }
  }
  for(const s of [-1,1]){
    const face=(u,v,d=0)=>{
      const x=(u*2-1), lo=flank(s*L,v,0,Math.sign(x)), top=deck(x,s*L);
      const p=shell(x*(waist(v)),lo[1]+(top[1]-edge(s*L))*v,s*L);
      p[2]=mix(p[2],top[2],clamp((v-.924)/.076)**2)+s*d;return p;
    };
    b.coat=PAINT;b.grid(paint,28,16,face);
    const panel=(color,x0,x1,y0,y1,depth,tilt=0,shrink=0)=>b.grid(color,Math.max(2,Math.ceil(Math.abs(x1-x0)*9)),Math.max(1,Math.ceil((y1-y0)*18)),(u,v)=>face(.5+.5*mix(x0,x1,u)*(1-shrink*v),mix(y0,y1,v)+tilt*u,depth));
    const front=s===-1;
    b.coat=ABS;
    panel(INK,-.927,.927,.004,front?.126:.168,.014);
    if(!front){
      panel(0x21232c,-.444,.444,.145,.223,.024,0,.142);
      for(let j=-3;j<=3;j++){
        const p=face(.5+j*.063,.089,.018);
        b.box(0x101319,p[0],p[1]-.022,p[2]-.041,.016,.083,.123,-.17);
      }
      b.coat=CHROME;panel(0x717781,-.778,.778,.251,.269,.014);b.coat=ABS;
    }
    if(front){
      panel(0x0f131b,-.534,.534,.207,tall?.901:.619,.018,0,.22);
      b.coat=CHROME;
      for(let i=0;i<(tall?7:5);i++)panel(tall?ALLOY:0x343c42,-.458+i*.009,.458-i*.009,.253+i*.078,.276+i*.078,.027);
      b.coat=ABS;
      for(let i=-7;i<=7;i++)panel(0x171a1e,i*.05-.006,i*.05+.006,.226,tall?.89:.589,.032);
    }else{
      panel(0x121317,-.265,.265,.339,.623,.019,0,.049);
      panel(0xddd9cb,-.211,.211,.368,.592,.027);
      const digits=[[0,1,3,4,5,6],[5,6],[0,2,3,4,5],[0,2,4,5,6],[1,2,5,6],[0,1,2,4,6],[0,1,2,3,4,6],[0,5,6],[0,1,2,3,4,5,6],[0,1,2,4,5,6]];
      const number=paint===0xffb02f&&sport?725:100+((paint*157+Math.floor(length*214))%900);
      const segments=[[0,1,2,3,4],[0,1,3,4],digits[Math.floor(number/100)],digits[Math.floor(number/10)%10],digits[number%10]];
      const strokes=[[0,.8,1,1],[0,.5,.157,1],[.114,.419,.883,.588],[0,0,.125,.5],[0,0,1,.2],[.857,.5,1,1],[.857,0,1,.6]];
      for(let digit=0;digit<5;digit++)for(const j of segments[digit]){
        const [x0,y0,x1,y1]=strokes[j],x=-.167+.067*digit+(digit>1?.022:0);
        b.grid(INK,1,1,(u,v)=>face(.5+(x+mix(x0,x1,u)*.046)*.5,.423+mix(y0,y1,v)*.118,.033));
      }
      panel(0x1b1b23,-.946,.946,.641,.826,.023);
      b.coat=LENS;b.light=2;panel(0xed1916,-.88,.88,.732,.754,.034);b.light=0;
    }
    for(const side of [-1,1]){
      b.coat=ABS;
      const sign=side, left=front?.471:.398, top=front?.615:.657,lightStart=b.p.length/3;
      panel(TIRE,sign*(left-.063),sign*.975,top-.078,top+.138,.039,.091);
      b.coat=LENS;
      panel(front?0x354353:0x69161d,sign*left,sign*.944,top-.029,top+.094,.045,.078);
      b.light=front?1:2;
      panel(front?0xf2faff:0xff1913,sign*left,sign*.945,top+.066,top+.095,.056,.078);
      if(front){
        // Twin sealed projector lenses with a swept daylight strip.
        for(let k=0;k<2;k++){
          const px=left+.096+k*.173,py=top+.012+k*.031;
          const lens=(color,radius,h,depth)=>b.grid(color,14,2,(u,v)=>face(.5+.5*sign*(px+C(2*PI*u)*radius*(.004+.996*v)),py+h*S(2*PI*u)*(.004+.996*v),depth+.007*(1-v*v)));
          b.light=0;lens(0x9aabbc,.062,.063,.052);
          lens(0x0a121d,.051,.05,.059);
          b.light=1;lens(0xc3e3ff,.037,.043,.067);
        }
      }else{
        panel(0xe3201a,sign*left,sign*.911,top-.009,top+.014,.056,.076);
        panel(0xf2231a,sign*.9,sign*.94,top+.064,top+.17,.057);
        for(let k=0;k<12;k++){
          const x=left+.034+k*.037,y=top+.022+k*.005;
          panel(0xb70d16,sign*x,sign*(x+.019),y,y+.031,.059,.004);
        }
      }
      b.light=sign>0?5:6;
      panel(0xff8613,sign*.826,sign*.943,top+.018,top+.058,.071);
      b.light=0;
      b.coat=ABS;
      if(front){
        panel(INK,sign*.67,sign*.886,.228,.403,.021,-.041);
        b.light=1;panel(WHITE,sign*.693,sign*.851,.312,.341,.029,-.041);b.light=0;
        headlights.push([lightStart,b.p.length/3]);
      }else{
        b.coat=CHROME;
        b.cyl(ALLOY,sign*W*.69,skirt+tailRise(L)+.057,L-.094,.116,.169,.116,22,PI/2);
        b.cyl(INK,sign*W*.69,skirt+tailRise(L)+.057,L-.007,.101,.011,.101,22,PI/2);
      }
    }
    b.coat=CHROME;
    const crest=face(.5,.88,.016);
    b.cyl(ALLOY,crest[0],crest[1],crest[2],.082,.014,.054,6,PI/2);
    b.cyl(DARK,crest[0],crest[1],crest[2]+s*.008,.062,.007,.034,6,PI/2);
  }
  if(sport){
    const start=b.ids.length;
    b.coat=ABS;
    for(const s of [-1,1])b.box(DARK,s*.53,.982,L-.238,.032,.129,.124,-.206);
    for(const s of [-1,1])b.grid(INK,18,6,(u,v)=>{
      const x=u*2-1,w=S(v*PI);
      return [x*.868,1.046-.017*x*x+.042*(v-.5)+s*(.003+.016*w),L-.27+(v-.5)*.172-.053*x*x];
    });
    b.light=2;b.box(0xc81917,0,1.049,L-.189,.436,.015,.017);b.light=0;
    attachLid(start);
  }
  if(pickup){
    const start=b.ids.length;
    b.coat=ABS;b.box(INK,0,shoulder+.127,1.589,width-.384,.046,1.62);
    for(let i=-6;i<=6;i++)b.box(DARK,i*.121,shoulder+.148,1.582,.058,.019,1.548);
    attachLid(start);
    b.box(0x29282c,0,shoulder+.018,1.579,width-.374,.044,1.664);
    b.coat=PAINT;
    for(const s of [-1,1]){
      b.box(paint,s*.857,shoulder+.111,1.572,.142,.169,1.729);
      b.box(INK,s*.855,shoulder+.199,1.577,.14,.016,1.712);
    }
    b.box(paint,0,shoulder+.102,L-.196,1.59,.173,.149);
    b.box(DARK,0,shoulder+.181,L-.196,1.674,.035,.141);
  }
  if(cop){
    b.coat=ABS;b.box(INK,0,height+.037,.072,1.298,.075,.26);
    b.coat=LENS;
    for(const s of [-1,1]){
      b.light=s===1?3:4;
      b.box(s===1?0x145bff:0xff1610,s*.328,height+.116,.072,.623,.094,.212);
      b.light=0;
    }
  }
  // Trim follows the real panel surfaces, right down to the hinge assignment.
  // All additions here are in the same batched lit mesh, including the lamps.
  b.joint=body
  const belt=(color,lo,hi)=>{
    for(const s of [-1,1]){
      for(const [a,h] of [[-L,doorFront],[doorFront,doorBack],[doorBack,L]]){
        const start=b.ids.length,first=zTracks.indexOf(a),last=zTracks.indexOf(h)
        b.grid(color,last-first,2,(u,v)=>{
          const z=zTracks[first+Math.round(u*(last-first))],y=edge(z)-mix(lo,hi,v)
          const f=clamp((y-bottom(z))/(edge(z)-bottom(z)),.061,1)
          return flank(z,f,.016,s)
        })
        if(a===doorFront)attachDoor(s,start)
      }
    }
  }
  if(kit==='twin'||kit==='rally'||kit==='blade'){
    b.coat=PAINT
    const ribbon=kit==='rally'?HONEY:kit==='blade'?0xd9e2d8:INK
    for(const s of [-1,1]){
      const x=u=>s*(kit==='blade'?.28+u*.019:.035+u*.137)
      const start=b.ids.length
      for(const end of [1,-1]){
        b.grid(ribbon,3,12,(u,v)=>{
          const z=mix(end*(L-.044),end===1?ar:af,v),p=deck(x(u),z)
          p[1]+=.008+(end===1?.022*S(v*PI)*gaussian(v/.268):.038*gaussian((Math.abs(x(u))-.64+v*.189)/.117)*S(PI*v))
          return p
        })
        if(end===1)attachLid(start)
      }
      b.grid(ribbon,3,10,(u,v)=>{
        const p=roof(x(u)/roofWidth,mix(bf,br,v));p[1]+=.007;return p
      })
    }
  }
  if(kit==='rally'||kit==='wing'||kit==='blade'){
    const start=b.ids.length,y=hatch?height+.043:shoulder+(kit==='wing'?.401:.296)
    const z=hatch?br+.187:L-.197
    b.coat=ABS
    for(const s of [-1,1]){
      b.stick(INK,[s*W*.507,hatch?height-.049:edge(z)+.016,z-.216],[s*W*.507,y,z],.047)
      b.box(kit==='blade'?paint:DARK,s*W*.864,y,z,.022,.139,.33,-.168)
      if(kit==='rally'){
        b.coat=LENS;b.light=1
        b.cyl(0xffcc68,s*.293,.463,-L+.01,.139,.101,.139,14,PI/2)
        b.light=0;b.coat=ABS
      }
    }
    b.box(INK,0,y,z,W*1.734,.044,.249,-.117)
    attachLid(start)
    belt(kit==='wing'?INK:HONEY,.16,.198)
  }
  if(kit==='bright'||kit==='crest'||kit==='lux'||kit==='black'){
    b.coat=CHROME
    belt(kit==='crest'?0xcfa05d:ALLOY,.111,.14)
    if(kit==='lux'||kit==='bright')belt(0x969ba5,.187,.206)
    for(const s of [-1,1])b.box(ALLOY,s*W,skirt+.017,(front+rear)*.5,.08,.042,rear-front-2*r-.138)
  }
  if(['roof','trail','suv','lux','shield','ladder','camper','delivery'].includes(kit)){
    b.coat=CHROME
    for(const s of [-1,1]){
      const x=s*W*roofWidth*.81
      b.stick(kit==='lux'?ALLOY:DARK,[x,height+.048,bf+.144],[x,height+.048,br-.16],.049)
      for(const z of [bf+.175,br-.216])b.box(INK,x,height-.006,z,.066,.129,.174)
    }
    if(['trail','ladder','camper','delivery'].includes(kit)){
      const mid=(br+bf)/2
      for(const z of [bf+.381,br-.38])b.stick(INK,[-W*.791,height+.089,z],[W*.791,height+.089,z],.051)
      if(kit==='ladder'){
        const span=br-bf-.05
        for(const x of [-.39,.08])b.box(ALLOY,x,height+.147,mid,.042,.08,span)
        for(let j=0;j<=10;j++)b.box(ALLOY,-.155,height+.155,mid+(j-5)*span*.093,.448,.038,.038)
      }else if(kit==='camper'){
        b.box(0xded8bd,0,height+.157,mid,1.293,.153,br-bf-.488)
        b.box(0x56534b,0,height+.246,mid,1.286,.028,br-bf-.553)
        b.box(WHITE,0,height+.278,mid,1.284,.042,br-bf-.546)
      }else{
        for(const s of [-1,1])b.box(DARK,s*.631,height+.172,mid,.023,.147,br-bf-.488)
        for(let j=0;j<7;j++)b.box(DARK,0,height+.117,mid+(j-3)*(br-bf)*.146,1.304,.026,.063)
        if(kit==='trail'){
          b.coat=ABS
          b.box(0x52483c,.302,height+.252,mid,.514,.257,1.176)
          b.box(0x37463a,-.275,height+.282,mid-.109,.485,.343,1.42)
          for(const z of [mid-.35,mid+.327])b.box(INK,-.275,height+.46,z,.488,.014,.046)
        }
      }
    }
  }
  if(kit==='fare'){
    b.coat=ABS
    b.box(INK,0,height+.047,.137,.685,.041,.237)
    b.coat=LENS;b.light=1
    b.box(0xffad27,0,height+.128,.137,.578,.134,.179)
    b.light=0
    for(let j=0;j<8;j++)b.box(INK,(j-3.5)*.067,height+.103,.232,.034,.037,.01)
    belt(INK,.128,.198)
  }
  if(kit==='rescue'){
    b.coat=PAINT
    belt(0xed5929,.063,.211)
    belt(0x017370,.224,.276)
    for(const z of [bf+.298,br-.323]){
      b.coat=ABS
      b.box(INK,0,height+.024,z,W*1.385,.066,.181)
      b.coat=LENS
      for(const s of [-1,1]){
        b.light=s>0?3:4
        b.box(s>0?0xff3b1e:WHITE,s*W*.36,height+.102,z,W*.661,.112,.159)
        b.light=0
      }
    }
  }
  if(pickup&&kit){
    const mid=(ar+L-.271)/2,y=shoulder+.189
    b.coat=CHROME
    if(kit==='bar'||kit==='cage'){
      for(const s of [-1,1]){
        const front=[s*.757,height-.069,ar+.269]
        b.stick(ALLOY,[s*.816,y,ar+.183],front,.093)
        b.stick(ALLOY,[s*.831,y,L-.519],front,.088)
        if(kit==='cage')b.stick(ALLOY,[s*.828,y,L-.254],[s*.828,y,ar+.118],.058)
      }
      b.stick(ALLOY,[-.756,height-.064,ar+.269],[.756,height-.064,ar+.269],.099)
      if(kit==='cage'){
        b.coat=LENS;b.light=1
        for(let i=-1;i<3;i++)b.cyl(0xffe4a0,(i-.5)*.353,height+.042,ar+.277,.155,.119,.155,12,PI/2)
        b.light=0
      }
    }else if(kit==='stake'){
      b.coat=ABS
      for(const s of [-1,1]){
        for(const z of [ar+.182,mid,L-.342])b.box(INK,s*.817,y+.265,z,.057,.545,.068)
        for(let i=0;i<3;i++)b.box(0x8c613b,s*.86,y+.092+i*.178,mid,.048,.152,L-ar-.388)
      }
    }else{
      b.box(ALLOY,0,shoulder+.215,ar+.347,1.764,.38,.543)
      b.box(0x6c7881,0,shoulder+.439,ar+.347,1.814,.067,.555)
      b.box(INK,0,shoulder+.307,ar+.629,.248,.077,.023)
    }
  }
  const interior=cabin(b,body,type,W,height,shoulder,af,ar,doors,bf);
  for(const z of [front,rear])for(const s of [-1,1]){
    const depth=tall?.291:sport?.283:.235;
    hubs.push(wheel(b,base,s*(W-depth*.5-.027),r,z,r,depth,s,type));
  }
  return {body,hubs,r,L,interior,glass,gateGlass,headlights,lid,hatch,doors};
}

function bikeModel(b,base,paint,kit){
  const body=b.bone(base);
  b.coat=ABS;
  b.box(INK,0,.535,.075,.355,.403,.596,.228);
  b.box(TIRE,0,.801,.247,.334,.085,.584,-.102);
  b.ball(INK,0,.825,.343,.32,.106,.484,12,-.096);
  b.coat=PAINT;
  b.ball(paint,0,.829,-.195,.481,.341,.601,16,.037);
  b.box(paint,0,.885,.693,.269,.11,.327,-.136);
  b.ball(paint,0,.937,-.597,.391,.323,.343,12,.238);
  const lightStart=b.p.length/3,glass=new Forge();
  b.coat=LENS;b.light=1;
  b.ball(0xf7fbff,0,.947,-.739,.214,.172,.073,12,.125);b.light=2;
  const headlights=[[lightStart,b.p.length/3]];
  b.box(0xea2629,0,.883,.856,.187,.038,.042);b.light=0;
  b.coat=PANE;
  paneGrid(glass,'front',5,4,(u,v)=>[(u-.5)*(.33-.065*v),1.011+v*.233,-.645+.126*v]);
  b.coat=CHROME;
  b.cyl(DARK,0,1.107,-.411,.044,.766,.044,10,0,0,PI/2);
  for(const s of [-1,1]){
    for(const [z,y,h,c] of [[-.653,.647,.785,ALLOY],[-.599,.768,.363,HONEY]]){
      b.cyl(c,s*.123,y,z,h<.4?.063:.051,h,h<.4?.063:.051,12,.366);
    }
    b.box(DARK,s*.124,.37,.414,.057,.079,.632,.131);
    b.cyl(INK,s*.319,1.107,-.405,.056,.139,.056,10,0,0,PI/2);
    b.cyl(ALLOY,s*.164,.486,0,.284,.069,.284,16,0,0,PI/2);
    b.cyl(INK,s*.205,.486,0,.172,.024,.172,16,0,0,PI/2);
    for(let j=0;j<4;j++)b.box(DARK,s*.175,.571+.029*j,-.107,.118,.016,.188,-.315);
    b.box(ALLOY,s*.25,.358,.054,.177,.027,.044);
    b.cyl(ALLOY,s*.194,.52,.634,.113,.458,.113,14,1.19);
    b.cyl(INK,s*.194,.606,.849,.085,.012,.085,14,1.19);
    b.box(INK,s*.297,1.113,-.489,.021,.218,.017,-.643,0,-s*.64);
    b.ball(DARK,s*.358,1.19,-.55,.143,.083,.058);
  }
  if(kit==='racer'){
    b.coat=PAINT
    for(const s of [-1,1]){
      b.ball(paint,s*.189,.719,-.346,.185,.471,.571,12,.167)
      b.ball(0xbb302a,s*.274,.721,-.347,.016,.069,.327,8,.171)
      b.box(INK,s*.181,.894,.592,.084,.051,.332,-.185)
    }
    b.ball(paint,0,.291,-.02,.481,.196,.695,14,.079)
  }else if(kit==='case'){
    for(const s of [-1,1]){
      b.coat=ABS
      b.box(INK,s*.286,.681,.59,.271,.371,.512,.081)
      b.coat=PAINT
      b.box(paint,s*.286,.885,.605,.279,.069,.518,.081)
      b.coat=LENS;b.light=2
      b.box(0xff422a,s*.287,.789,.863,.196,.047,.013,.081)
      b.light=0
      b.coat=CHROME
      b.box(ALLOY,s*.423,.737,.612,.021,.046,.119,.081)
    }
  }else if(kit==='dirt'){
    b.coat=PAINT
    b.ball(paint,0,.777,-.875,.229,.103,.694,10,.12)
    b.box(paint,0,.918,.787,.194,.066,.563,-.16)
    b.coat=CHROME
    b.box(ALLOY,0,.286,.019,.379,.118,.522)
    for(const s of [-1,1]){
      b.coat=ABS
      b.cyl(INK,s*.124,.475,-.719,.076,.213,.076,10,.366)
      b.box(0xc25e2c,s*.319,1.135,-.477,.166,.082,.047,.251)
      b.coat=PAINT
      b.ball(paint,s*.169,.692,.305,.111,.237,.394,10,.085)
    }
  }
  const hubs=[wheel(b,base,0,.314,-.771,.314,.137,0,'bike'),wheel(b,base,0,.314,.703,.314,.192,0,'bike')];
  return {body,hubs,r:.314,L:1.11,headlights,glass};
}
function launchModel(b,base,paint,kit){
  const fan=kit==='fan'||kit==='reed'
  const body=b.bone(base),glass=new Forge();
  const hull=(u,v,s=1,pad=0)=>{const tip=u**3;
    return [s*(1.065-.909*tip**2)*(.38+.624*v**.48+pad),-.388+v*.998+tip*.392,2.467-u*5.551+.467*(1-v)*tip];
  };
  b.coat=PAINT;
  for(const s of [-1,1]){
    b.grid(WHITE,24,10,(u,v)=>hull(u,v,s));
    b.grid(paint,24,3,(u,v)=>hull(u,.437+v*.386,s,.009));
    b.grid(INK,24,1,(u,v)=>hull(u,.914+v*.053,s,.017));
    b.grid(WHITE,24,2,(u,v)=>hull(u,1,s,-.131*v));
    b.grid(paint,24,1,(u,v)=>hull(u,.815+v*.056,s,.014));
    b.coat=CHROME;
    b.cyl(ALLOY,s*.887,.694,.974,.035,2.648,.035,8,PI/2);
    for(let j=0;j<4;j++)b.box(ALLOY,s*.885,.62,.854*j-.274,.035,.162,.031);
    paneGrid(glass,s<0?'left-front':'right-front',8,3,(u,v)=>[s*(.893-v*.087),.603+.495*v,-.906+u*1.273+.422*v],true);
    b.coat=PAINT;
    b.ball(WHITE,s*.471,.722,.483,.613,.209,.623,10);
    b.ball(WHITE,s*.471,.979,.715,.604,.662,.213,10,-.17);
    b.ball(paint,s*.471,1.046,.638,.468,.42,.129,10,-.179);
    b.coat=ABS;
    if(!fan)b.box(DARK,s*.429,.277,2.633,.444,.741,.449,-.18);
    if(!fan)b.ball(INK,s*.429,.576,2.683,.526,.468,.585,12);
    b.coat=PAINT;
    if(!fan)b.box(paint,s*.429,.558,2.932,.361,.097,.061);
    b.coat=LENS;b.light=2;b.box(s>0?0x43dc94:0xfd3838,s*.813,.79,-1.238,.118,.079,.103);b.light=0;
    b.coat=PAINT;
  }
  b.grid(WHITE,20,6,(u,v)=>{
    const [x,y,z]=hull(.616+.384*u,1,1);return [x*(v*2-1),y+.102*S(v*PI),z];
  });
  b.grid(WHITE,6,6,(u,v)=>{
    const [x,y,z]=hull(0,v);return [x*(u*2-1),y,z];
  });
  b.box(WHITE,0,.369,.744,1.66,.392,3.423);
  b.box(0xb28051,0,.575,1.112,1.703,.039,2.458);
  for(let i=-6;i<=6;i++)b.box(0x362621,i*.125,.597,1.112,.006,.008,2.457);
  b.box(INK,0,.713,-.515,1.715,.219,.514,.036);
  b.cyl(DARK,.465,.934,-.31,.106,.365,.106,10,1.154);
  b.cyl(INK,.465,.999,-.161,.329,.042,.329,18,1.154);
  b.cyl(0x777f88,.465,1.014,-.153,.237,.047,.237,16,1.154);
  b.cyl(INK,.465,1.025,-.136,.129,.057,.129,12,1.154);
  b.coat=PANE;
  paneGrid(glass,'front',14,4,(u,v)=>[(u*2-1)*(.895-v*.088),.631+v*.474,-.909+.429*v-.127*S(PI*u)]);
  b.coat=CHROME;b.cyl(ALLOY,0,1.082,-.55,.044,1.707,.044,10,0,0,PI/2);
  let prop
  if(kit==='tower'||kit==='wake'){
    for(const s of [-1,1]){
      b.stick(ALLOY,[s*.938,.635,1.701],[s*.673,2.183,.499],.068)
      b.stick(ALLOY,[s*.938,.635,.136],[s*.713,2.183,.952],.052)
      b.stick(ALLOY,[s*.795,1.619,.666],[s*.773,1.771,.93],.036)
      b.cyl(INK,s*.507,2.037,.578,.203,.318,.203,14,PI/2)
      b.cyl(ALLOY,s*.507,2.036,.744,.134,.045,.134,12,PI/2)
    }
    b.stick(ALLOY,[-.68,2.183,.498],[.68,2.183,.498],.076)
    b.stick(ALLOY,[-.729,2.183,.953],[.729,2.183,.953],.066)
    b.coat=ABS
    if(kit==='tower'){
      b.ball(paint,0,2.213,.579,2.083,.124,2.128,16)
      b.box(INK,0,2.318,.617,.161,.138,.163)
      b.coat=LENS;b.light=1;b.ball(WHITE,0,2.43,.616,.08,.107,.08,8);b.light=0
    }else{
      for(const s of [-1,1]){
        b.stick(ALLOY,[s*.71,2.089,.531],[s*.949,2.319,.631],.049)
        b.ball(s<0?0x38a79e:0xb14027,s*.982,2.297,.704,.381,.078,1.845,10,0,0,.631*s)
      }
    }
  }else if(fan){
    const cy=1.651,cz=1.89
    b.coat=ABS
    b.box(INK,0,.717,1.918,1.813,.162,.708)
    b.box(DARK,0,1.628,1.591,.312,.323,.519)
    for(const s of [-1,1]){
      b.stick(INK,[s*.711,.805,1.686],[0,cy,1.675],.09)
      b.stick(INK,[s*.761,.713,2.19],[0,cy,1.675],.047)
      b.coat=PAINT
      b.box(paint,s*.293,cy,2.277,.044,1.339,.385)
      b.box(WHITE,s*.293,cy+.361,2.277,.047,.116,.389)
      b.coat=CHROME
      b.stick(DARK,[s*.671,.751,1.12],[s*.816,.751,2.181],.271)
      // A cage surrounds the independently rotating fan, with narrow radial struts.
      for(const radius of [.941,.659,.36]){
        b.grid(radius===.941?DARK:ALLOY,36,5,(u,v)=>{
          const ring=radius+(radius===.941?.029:.009)*C(v*PI*2)
          return [ring*S(u*PI*2),cy+ring*C(u*PI*2),cz+s*.188+.013*S(v*PI*2)]
        })
      }
      for(let j=0;j<12;j++){
        const x=.941*S(j*PI/6),y=cy+.941*C(j*PI/6)
        b.stick(ALLOY,[0,cy,cz+s*.19],[x,y,cz+s*.19],.011,4)
        if(s<0)b.stick(DARK,[x,y,cz-.19],[x,y,cz+.19],.024,5)
      }
    }
    b.coat=CHROME
    b.cyl(ALLOY,0,cy,cz,.198,.531,.198,18,PI/2)
    prop=b.bone(body,0,cy,cz)
    const blades=kit==='reed'?5:3
    for(let j=0;j<blades;j++){
      const a=j*2*PI/blades
      b.coat=ABS
      b.ball(INK,C(a)*.476,S(a)*.476,0,.837,.147,.028,10,0,0,a)
      b.coat=PAINT
      b.box(HONEY,C(a)*.799,S(a)*.799,0,.047,.092,.029,0,0,a)
    }
  }
  return {body,hubs:[],L:3.09,glass,prop};
}
// Airframes share a glazed cockpit with a real seated pilot and detachable panes.
function canopy(b,body,glass,paint,width,lip,roof,nose,back){
 const height=roof-lip,helm=(nose+back)/2
 const windshield=(s,u,v)=>[width*(2*u-1)*(1-.102*v),lip+height*v,(s<0?nose:back)-s*(.44*v-.087*S(u*PI))]
 const side=(s,u,v)=>[s*width*(1-.102*v),lip+height*v,mix(nose+.44*v,back-.44*v,u)]
 b.coat=ABS
 b.box(INK,0,lip-.045,helm,width*2,.104,back-nose)
 b.box(DARK,0,lip+.052,nose+.251,width*1.89,.119,.455)
 b.coat=PAINT
 b.box(paint,0,roof+.017,helm,1.82*width,.116,back-nose-.748)
 for(const s of [-1,1]){
  paneGrid(glass,s<0?'front':'rear',12,5,(u,v)=>windshield(s,u,v))
  paneGrid(glass,s<0?'left-front':'right-front',12,5,(u,v)=>side(s,u,v),true)
  b.coat=PAINT
  for(const u of [0,1])b.stick(paint,side(s,u,0),side(s,u,1),.105)
  b.coat=ABS
  b.stick(DARK,side(s,.735,0),side(s,.735,1),.049)
  b.stick(INK,windshield(s,.5,0),windshield(s,.5,1),.041)
  b.stick(INK,side(s,0,0),side(s,1,0),.059)
  b.box(0x332e2c,s*.298,lip-.13,helm,.522,.115,.619)
  b.box(0x4c4640,s*.298,lip+.127,helm+.31,.502,.644,.158,-.12)
  b.box(INK,s*.298,lip+.476,helm+.355,.293,.187,.137,-.08)
  b.stick(ALLOY,[s*.298,lip+.056,nose+.46],[s*.298,lip+.221,helm-.332],.029)
  if(s>0)b.stick(INK,[s*.298-.119,lip+.221,helm-.332],[s*.298+.119,lip+.221,helm-.332],.036)
 }
 const seat=new T.Group()
 seat.position.set(-.298,lip+.508,helm+.003);body.add(seat)
 seat.yoke=b.bone(body,-.298,lip+.153,helm-.357)
 b.stick(INK,[-.142,.07,.025],[.142,.07,.025],.034)
 for(const s of [-1,1])b.stick(DARK,[s*.142,.02,.026],[s*.142,.123,.026],.041)
 b.joint=body
 return seat
}
function bushPlane(b,base,paint){
 const body=b.bone(base),glass=new Forge(),hubs=[]
 const pilot=canopy(b,body,glass,paint,.685,1.389,2.164,-1.307,.891)
 const stripe=0xa63725
 b.coat=PAINT
 // Successive elliptic sections taper into the tailcone.
 const profile=[[-3.176,.319,1.265,.336],[-2.836,.574,1.18,.486],[-1.3,.695,1.047,.417],[.84,.711,1.035,.414],[1.395,.552,1.362,.696],[2.383,.399,1.383,.498],[3.98,.176,1.434,.219],[4.57,.104,1.496,.155],[4.654,.021,1.51,.045]]
 const section=(u,v,o=0)=>{
  const [z,w,cy,h]=profile[Math.round(v*(profile.length-1))]
  return [(w+o)*S(u*2*PI),cy+(h+o)*C(u*2*PI),z]
 }
 b.grid(paint,32,profile.length-1,(u,v)=>section(u,v))
 for(const s of [-1,1]){
  b.grid(stripe,3,profile.length-1,(u,v)=>section(s*(.223+u*.058),v,.015))
  b.coat=ABS
  b.box(INK,s*.411,1.354,-2.914,.21,.137,.065,.098,s*-.591)
  b.cyl(ALLOY,s*.346,.836,-2.17,.082,.191,.082,10,.122)
  // Cambered wing and separate tailplane with outboard registration bands.
  b.coat=PAINT
  const wing=(u,v,k)=>{
   const chord=(1-.324*v**4)*(k?.99:1.815)
   return [s*v*(k?1.674:5.069),(k?1.629:2.213)+v*.098+(k?.061:.114)*S(2*PI*u)*(1-.29*v),(k?3.889:-.29)+(.5*C(2*PI*u)+.15*v*v)*chord]
  }
  for(const k of [0,1]){
   b.grid((u,v)=>v>.91?stripe:paint,20,12,(u,v)=>wing(u,v,k))
   b.grid(stripe,20,1,(u,v)=>{const [x,y,z]=wing(u,1,k);return [x,mix(y,k?1.727:2.311,v),z]})
   b.grid(INK,1,5,(u,v)=>{const [x,y,z]=wing(.085+u*.006,.48+v*.52,k);return [x,y+.005,z]})
  }
  b.stick(paint,[s*.516,.798,-.479],[s*3.208,2.256,-.69],.066)
  b.stick(paint,[s*.541,.82,-.15],[s*3.208,2.256,.049],.055)
  b.stick(ALLOY,[s*.322,.841,.237],[s*1.116,.19,.29],.123,8,.52)
  b.stick(DARK,[s*.347,.781,.698],[s*1.116,.19,.29],.07)
  b.coat=LENS;b.light=1
  b.ball(s<0?0xff3120:0x39de8e,s*5.06,2.309,-.258,.078,.071,.119)
  b.ball(WHITE,s*3.483,2.265,-1.014,.178,.083,.101);b.light=0
  b.coat=PAINT
  const fin=(u,v)=>[s*(1-.648*v)*.082,1.52+1.326*v,mix(3.26+v,4.581+.192*v,u)]
  b.grid(paint,2,3,fin)
  b.grid(stripe,2,1,(u,v)=>{let [x,y,z]=fin(u,.672+.164*v);return [x+s*.005,y,z]})
 }
 b.stick(stripe,[0,1.54,3.28],[0,2.838,4.257],.141,10,.461)
 b.stick(stripe,[0,2.838,4.257],[0,2.838,4.762],.062)
 b.stick(ALLOY,[0,.877,-2.18],[0,.18,-2.172],.067)
 b.coat=CHROME
 b.cyl(INK,0,1.264,-3.19,.648,.133,.648,20,PI/2)
 b.ball(ALLOY,0,1.264,-3.373,.31,.31,.527,16)
 const prop=b.bone(body,0,1.264,-3.306)
 b.coat=ABS
 for(let i=0;i<3;i++){
  const a=i*PI*2/3
  b.ball(DARK,C(a)*.599,S(a)*.599,0,1.047,.121,.042,10,.0,.0,a)
  b.box(HONEY,C(a)*1.011,S(a)*1.011,0,.054,.087,.043,0,0,a)
 }
 for(const s of [-1,1])hubs.push(wheel(b,base,s*1.116,.191,.29,.191,.136,s,'bike'))
 hubs.push(wheel(b,base,0,.172,-2.17,.172,.103,0,'bike'))
 return {body,hubs,L:4.25,r:.191,glass,prop,pilot}
}
function rotorcraft(b,base,paint){
  const body=b.bone(base),glass=new Forge();
  const pilot=canopy(b,body,glass,paint,.907,1.268,2.188,-2.089,.316)
  b.coat=PAINT;
  b.ball(paint,0,.914,-.214,2.186,1.014,4.462,22);
  b.ball(WHITE,0,1.524,.866,2.129,1.668,2.038,18);
  b.ball(paint,0,2.191,-.241,1.861,.457,2.993,14);
  b.stick(INK,[.596,2.448,.589],[.573,2.452,1.654],.224,12,.868)
  b.stick(INK,[-.596,2.448,.589],[-.573,2.452,1.654],.224,12,.868)
  b.ball(INK,0,2.386,.463,1.201,.592,2.388,12);
  b.cyl(paint,0,1.925,3.439,.704,4.979,.704,14,1.334,0,0,.379);
  b.box(paint,0,2.795,5.697,.156,1.989,.562,.317);
  b.box(WHITE,0,3.388,5.912,.159,.382,.577,.317);
  b.box(paint,0,2.344,4.917,2.135,.103,.395);
  for(const s of [-1,1]){
    b.coat=PAINT
    b.box(paint,s*.837,1.098,-.91,.17,.342,2.358)
    b.coat=ABS;
    b.stick(INK,[s*.98,.136,-1.839],[s*.98,.314,-2.164],.124)
    b.box(ALLOY,s*.962,1.161,-.159,.048,.048,.239)
    b.cyl(INK,s*.986,.123,-.137,.124,3.544,.124,12,PI/2);
    for(const z of [-.889,.941])b.cyl(DARK,s*.803,.482,z,.094,.909,.094,10,0,0,s*.477);
    b.coat=LENS;b.light=s>0?3:4;
    b.ball(s>0?0x267cff:0xf91a23,s*1.058,2.35,4.913,.154,.145,.145,8);
    b.light=0;
  }
  b.coat=CHROME;b.cyl(ALLOY,0,2.756,.085,.186,.612,.186);
  b.coat=LENS;b.light=1;b.ball(WHITE,0,.712,-1.715,.39,.422,.376);b.light=0;
  b.coat=ABS;
  const main=b.bone(body,0,3.116,.085);
  b.cyl(DARK,0,0,0,.64,.179,.64);
  for(let i=0;i<4;i++){
    const a=i*PI/2;
    b.box(INK,C(a)*2.61,0,S(a)*2.61,5.206,.066,.268,0,-a);
    b.box(HONEY,C(a)*5.147,.011,S(a)*5.147,.211,.067,.273,0,-a);
  }
  const tail=b.bone(body,.229,2.762,5.73);
  b.box(INK,0,0,0,.045,1.772,.14);b.box(INK,0,0,0,.045,.14,1.772);
  return {body,hubs:[main,tail],L:4,glass,pilot};
}
// Distant vehicles keep their silhouettes and animated lights. Geometry changes once
// per crossing, with a narrow hysteresis band to prevent flickering at the boundary.
function distantCar(model,color,material,glassMaterial,custom){
  const {type,kit}=model
  const b=new Forge(),[length,width,H,shoulder,spacing,r,af,bf,br,ar]=model.body;
  const L=length/2,W=width/2, paint=type==='cruiser'&&!custom?model.color:color, sport=type==='sport';
  const floor=type==='van'||type==='pickup'?.253:sport?.143:.196;
  const w0=W*.964,w1=W*((type==='pickup'||type==='van')?.88:.77),h=shoulder+.033;
  b.coat=PAINT;
  b.box(paint,0,(h+floor)*.5,0,w0*2,h-floor,length-.075);
  b.box(paint,0,H-.067,(bf+br)/2,w1*2,.094,br-bf);
  b.coat=ABS;
  b.box(INK,0,.307,-L+.01,1.026,.219,.104);
  const panes=new Map(),glass=new Forge()
  glass.coat=PANE
  const window=(name,...vertices)=>{
    const start=glass.f.length
    glass.face(0x142431,...vertices)
    panes.set(name,{start,end:glass.f.length})
  }
  for(const s of [-1,1]){
    b.coat=PANE;
    const a=s>0?ar:af,p=s>0?br:bf;
    window(s<0?'front':'rear',[-w0,h,a],[w0,h,a],[w1,H-.041,p],[-w1,H-.041,p]);
    const split=type==='pickup'?1:type==='van'?.391:sport?.651:.506,side=s>0?'right':'left'
    const left=[s*w0,h,af],right=[s*w0,h,ar],topLeft=[s*w1,H-.041,bf],topRight=[s*w1,H-.041,br]
    const bottom=[s*w0,h,mix(af,ar,split)],top=[s*w1,H-.041,mix(bf,br,split)]
    window(side+'-front',left,bottom,top,topLeft)
    if(type==='van')b.face(paint,bottom,right,topRight,top)
    else if(split<1)window(side+'-rear',bottom,right,topRight,top)
    b.coat=PAINT;
    b.box(paint,s*(W+.024),h+.067,af+.236,.243,.103,.136);
    for(const z of [-spacing/2-.067,spacing/2-.067]){
      b.coat=RUBBER;
      b.cyl(TIRE,s*(W-.073),r,z,2.04*r,.233,2.04*r,11,0,0,PI/2);
      b.coat=CHROME;
      b.cyl(ALLOY,s*(W+.044),r,z,1.21*r,.016,1.21*r,9,0,0,PI/2);
    }
    if(type==='cruiser'){
      b.coat=PAINT;b.box(WHITE,s*w0,.598,-.095,.027,.682,1.96);
      b.coat=LENS;b.light=s===1?3:4;
      b.box(s===1?0x145bff:0xff1610,s*.328,H+.057,.072,.623,.125,.212);
    }
    b.coat=LENS;
    b.light=1;b.box(0xf7faff,s*W*.62,h*.673,-L+.029,.437,.092,.047);
    b.light=2;b.box(0xea241e,s*W*.648,h*.802,L-.029,.497,.093,.047);b.light=0;
    b.light=s>0?5:6;
    for(const end of [-1,1])b.box(0xff8613,s*W*.886,h*(end<0?.673:.802),end*(L-.022),.136,.088,.048);
    b.light=0;
  }
  if(kit==='fare'||kit==='rescue'||kit==='camper'||kit==='trail'||kit==='stake'||kit==='ladder'){
    b.coat=PAINT
    if(kit==='stake')b.box(0x815636,0,shoulder+.536,1.61,1.82,.756,1.721)
    else if(kit==='fare')b.box(HONEY,0,H+.06,.17,.49,.172,.2)
    else if(kit==='rescue')b.box(0xcd4141,0,H+.06,.17,1.41,.167,.23)
    else b.box(kit==='camper'?WHITE:INK,0,H+.118,(bf+br)*.5,1.41,.228,br-bf)
  }
  const mesh=b.finish(material),glazing=glass.finish(glassMaterial);
  glazing.castShadow=false;
  const driver=new T.Group()
  driver.visible=false
  mesh.add(driver,glazing);
  return {mesh,lights:b.lights,panes,glazing,driver};
}
export function vehicle(id='sedan',color,mods={}){
  const model=spec(id), {type}=model
  const b=new Forge(),base=b.bone(null), bike=type==='bike',boat=model.water,heli=type==='heli',plane=type==='plane',paint=new T.Color(color??model.color).getHex();
  b.rim=clamp(mods?.wheels|0,0,3)
  b.custom=!!mods?.paint
  const {body,hubs,r,L,interior,glass,gateGlass,headlights=[],lid,hatch,doors=[],prop,pilot}=bike?bikeModel(b,base,paint,model.kit):boat?launchModel(b,base,paint,model.kit):heli?rotorcraft(b,base,paint):plane?bushPlane(b,base,paint):roadCar(b,base,model,paint);
  const condition=new T.Vector3(.026,0,0),material=vehicleMaterial(condition);
  const mesh=b.finish(material),root=b.root,{position,finish,skinIndex}=mesh.geometry.attributes,lamps=b.lights;
  const W=model.body?.[1]*.5||(bike?.337:boat?1.062:1.32),H=model.body?.[2]||(bike?1.28:boat?1.11:3.38);
  const parts=root.userData.parts={id:model.id,mesh,body,hubs,r,L,W,H,lid,hatch,doors,interior,pilot,headlights,panes:[],failed:0,sag:0,tip:0};
  if(glass){
    const glazing=vehicleMaterial(condition,true);
    for(const [builder,parent] of [[glass,body],[gateGlass,lid],...doors.map(d=>[d.glass,d.hinge])]){
      if(!builder)continue;
      const panes=builder.finish(glazing);
      panes.castShadow=false;panes.receiveShadow=false;parent.add(panes);
      panes.position.copy(parent.userData.rest).negate();
      for(const spec of builder.panes)parts.panes.push({...spec,parent,mesh:panes});
    }
  }
  for(const door of doors)delete door.glass;
  const lightSets=[[finish,lamps]];
  if(!bike&&!boat&&!heli&&!plane){
    const far=distantCar(model,paint,material,parts.panes[0].mesh.material,b.custom),lod=new T.LOD();
    parts.farDriver=far.driver;
    parts.far=far.mesh;
    for(const spec of parts.panes){
      const span=far.panes.get(spec.tag)
      if(span)spec.far={mesh:far.glazing,...span}
    }
    lightSets.push([far.mesh.geometry.attributes.finish,far.lights]);
    const near=new T.Group(),shadow=contact('car',3.046,L*2.51);
    near.add(mesh,shadow);lod.addLevel(near,0);lod.addLevel(far.mesh,37,.09);root.add(lod);
    root.userData.ground=shadow;
  }else if(bike){
    const shadow=contact('bike',1.27,2.56);root.add(shadow);root.userData.ground=shadow;
  }
  for(const [i,[,items]] of lightSets.entries()){
    for(const entry of items){
      const [id,kind]=entry;
      if(kind!==1)continue;
      if(i)entry[2]=parts.far.geometry.attributes.position.getX(id)>0?2:1;
      else {
        const slot=headlights.findIndex(([start,end])=>id>=start&&id<end);
        entry[2]=slot<0?0:1<<slot;
      }
    }
  }
  let lastTime,lastSpeed=0,roll=0,pitch=0,spin=0,lastLamp=-1;
  const panels=new Set([body.userData.id,lid?.userData.id,...doors.map(d=>d.hinge.userData.id)]);
  const normal=mesh.geometry.attributes.normal;
  // Allocate backup data only for a vehicle that actually receives a dent.
  let initial,normals;
  parts.deform=(p,axis,strength,radius)=>{
    initial??=position.array.slice();normals??=normal.array.slice();
    const m=position.array,n=normal.array;
    const depth=.018+.326*strength,rr=radius*radius;
    for(let i=0;i<position.count;i++){
      if(!panels.has(skinIndex.getX(i)))continue;
      const k=i*3,x=initial[k],y=initial[k+1],z=initial[k+2];
      const dx=x-p.x,dy=y-p.y,dz=z-p.z;
      const q=1-(dx*dx+dy*dy+dz*dz)/rr;
      if(q<=0)continue;
      const fold=S(dx*25+dy*18.6)*C(dz*18.93-dy*7.84);
      const bend=depth*q*q*(1+fold*.194);
      m[k]=x+clamp(m[k]-x-axis.x*bend,-.38,.38);
      m[k+1]=y+clamp(m[k+1]-y+fold*.24*bend,-.11,.11);
      m[k+2]=z+clamp(m[k+2]-z-axis.z*bend,-.49,.49);
      const slope=-depth*4*q/rr;
      const nx=n[k]+slope*dx,ny=n[k+1]+slope*dy,nz=n[k+2]+slope*dz;
      const mag=Math.hypot(nx,ny,nz)||1;
      n[k]=nx/mag;n[k+1]=ny/mag;n[k+2]=nz/mag;
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
  parts.restore=()=>{
    if(!normals)return;
    position.array.set(initial);normal.array.set(normals);
    position.needsUpdate=normal.needsUpdate=true;
    normals=initial=null;
  };
  root.userData.drive=(t=0,speed=0,steer=0,damage=0,night=0,siren=false,lean=0,rain=0,occupied=Math.abs(speed)>.1?1:0)=>{
    if(pilot)seatedActor(parts,pilot,type,parts.boarding?.driver??occupied,t,steer)
    if(interior){
      interior.steering.rotation.set(-.259,0,-steer*1.07);
      if(!occupied&&Math.abs(speed)>.1&&!parts.boarding&&!parts.unoccupied&&damage<1)occupied=1;
      if(parts.boarding)occupied=parts.boarding.driver;
      parts.farDriver.visible=!!occupied
      interior.driver.rotation.z=.043*lean
      seatedActor(parts,interior.driver,type,occupied,t,steer)
      seatedActor(parts,interior.passenger,type,parts.passenger?1:0,t,0,true)
    }
    const shade=root.userData.ground;
    if(shade){
      shade.visible=root.position.y<.31;
      shade.position.y=pavement(root.position.x,root.position.z)+.023-root.position.y;
      shade.rotation.set(-root.rotation.x,0,-root.rotation.z,'ZXY');
    }
    const dt=clamp(t-(lastTime??t),0,.094),velocity=Math.abs(speed),mixRate=1-Math.exp(-dt*10);
    const acceleration=dt?clamp((speed-lastSpeed)/dt,-15,12):0;
    lastSpeed=speed;lastTime=t;
    condition.x=clamp(condition.x+velocity*dt*.000255-dt*rain*.096,.012,.54);
    condition.y=damage;condition.z=mix(condition.z,rain,Math.min(1,dt*(rain>.3?.76:.063)));
    const brake=parts.braking||acceleration<-3, flashing=(siren||model.kit==='rescue'&&occupied&&velocity>3)?((t*8|0)%2?3:4):0;
    const indicator=parts.indicator&&(t%.76)<.38?parts.indicator:0;
    const lightKey=(night*21|0)+flashing*40+(brake?300:0)+(damage>.89?1000:0)+parts.failed*2000+indicator*10000;
    if(lightKey!==lastLamp){
      lastLamp=lightKey;
      for(const [attr,ids] of lightSets){
        for(const [id,kind,mask] of ids){
          const blink=kind>=5&&(indicator===2||indicator===(kind===5?1:-1))
          const amount=kind===1?.029+night*8:kind===2?.146+night*1.43+(brake?3.35:0):blink||flashing===kind?8:.046;
          attr.setW(id,damage>.89||mask&parts.failed?0:amount);
        }
        attr.needsUpdate=true;
      }
    }
    roll=mix(roll,(bike?-.414:.064)*(lean||steer)*clamp(velocity*.109),mixRate);
    pitch=mix(pitch,acceleration*(bike?.004:.00271),mixRate);
    if(heli){
      const flying=root.position.y>.15&&!parts.landedRoof
      const rpm=occupied||flying||siren?Math.max(.1,1-damage*damage):0
      spin=(spin+dt*rpm*28)%(PI*2)
      hubs[0].rotation.y=spin;hubs[1].rotation.x=spin*2
      body.rotation.set(flying?-.052-.095*clamp(speed/32):0,0,flying?.039*S(t*1.28):0)
      body.position.y=flying?.069*S(2.26*t):0
    }else if(plane){
      spin=(spin+dt*(occupied||speed?48:0)*clamp(1-damage))%(PI*2)
      prop.rotation.z=spin
      for(let i=0;i<hubs.length;i++)hubs[i].rotation.x-=speed*dt/.191
    }else if(boat){
      if(prop)prop.rotation.z=(prop.rotation.z+dt*(occupied||speed?28+velocity:0)*clamp(1-damage))%(PI*2)
      body.rotation.set(.051*S(t*2.38)+.083*clamp(velocity*.142),0,-roll+.032*S(1.88*t));
      body.position.y=.059*S(2.89*t);
    }else{
      spin=(spin-speed*dt/r)%(PI*2);
      for(let i=0;i<hubs.length;i++)hubs[i].rotation.set(spin,i<(bike?1:2)?-.491*steer:0,bike?roll:0,'ZYX');
      body.rotation.set(pitch,0,roll+parts.tip);body.position.y=.018*S(t*12.9)*clamp(velocity*.052)+.003*S(t*21.3)-parts.sag;
    }
  };
  root.userData.drive();
  return root;
}
