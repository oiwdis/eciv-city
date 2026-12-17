import * as T from './three.module.min.js'
const {sin,cos,PI,min,max}=Math
const tau=PI*2

// The drifting vapor and transient effects share one small generated mask sheet.
// Colors on the sheet are linear multipliers. Each tile has a transparent gutter.
let masks
function sheet(){
  if(masks)return masks
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=384
  const c=canvas.getContext('2d')
  let n=80321
  const rnd=()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296
  function tile(i,f){
    c.save()
    c.translate((i%4)*96+48,Math.floor(i/4)*96+48)
    c.beginPath()
    c.rect(-46,-46,92,92)
    c.clip()
    f()
    c.restore()
  }
  function disc(x,y,r,col='#fff'){
    c.fillStyle=col
    c.beginPath()
    c.arc(x,y,r,0,tau)
    c.fill()
  }
  function glow(x,y,r,opacity=1){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'rgba(255,255,255,'+opacity+')')
    g.addColorStop(.48,'rgba(255,255,255,'+opacity*.48+')')
    g.addColorStop(1,'rgba(255,255,255,0)')
    disc(x,y,r,g)
  }
  function polygon(col,...points){
    c.fillStyle=col
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath()
    c.fill()
  }
  tile(0,()=>{
    for(let i=0;i<56;i++){
      const r=rnd()*29,a=tau*rnd()
      glow(sin(a)*r,cos(a)*r,(44-r)*(.33+.54*rnd()),.12+rnd()*.22)
    }
  })
  tile(1,()=>glow(0,0,45))
  tile(2,()=>{glow(0,0,46,.62);disc(0,0,22)})
  tile(3,()=>{polygon('#bbb',-33,-39,36,-33,13,43);polygon('#fff',-33,-39,26,-10,13,43)})
  tile(4,()=>{
    for(let i=0;i<51;i++){
      const a=tau*rnd(),r=rnd()*39
      disc(sin(a)*r,cos(a)*r,.67+rnd()*(5.5-.121*r))
    }
  })
  tile(5,()=>{
    glow(0,0,44)
    for(let i=0;i<21;i++){
      const a=tau*rnd(),r=rnd()*29
      glow(sin(a)*r,cos(a)*r,12+rnd()*5,.65)
    }
  })
  tile(6,()=>{
    glow(0,0,45)
    for(let i=0;i<17;i++){
      const a=tau*rnd(),r=rnd()*28
      disc(sin(a)*r,cos(a)*r,rnd()*5+1,'#b5afa5')
    }
    disc(0,0,15,'#202023')
    disc(0,-3,13,'#090807')
  })
  tile(7,()=>{
    for(let i=-41;i<=41;i++) {
      c.fillStyle='rgba(255,255,255,'+((i%13===0?.13:.52)+.42*rnd())+')'
      c.fillRect(i,-46,1,92)
    }
  })
  tile(8,()=>{
    c.fillStyle='#9e6f33';c.fillRect(-31,-39,62,77)
    c.fillStyle='#ffd77d';c.fillRect(-13,-39,16,77)
    c.fillStyle='#f7b243';c.fillRect(-35,-40,70,12)
  })
  tile(9,()=>{
    c.lineWidth=5
    c.strokeStyle='#fff'
    c.beginPath();c.arc(0,0,40,0,tau);c.stroke()
    for(let i=0;i<68;i++){
      const a=tau*rnd(),r=34+rnd()*9
      disc(r*sin(a),r*cos(a),rnd()*2.4)
    }
  })
  tile(10,()=>{
    glow(0,0,46,.54)
    for(let i=0;i<24;i++){
      const r=rnd(),x=(rnd()-.5)*31*(1-r)+sin(r*7)*6,y=20-r*55
      glow(x,y,23-12*r,.63)
    }
  })
  tile(11,()=>{
    glow(0,0,45,.75)
    for(let i=0;i<9;i++){
      c.rotate(.69)
      polygon('#fff',-5,1,0,-21-rnd()*23,6,1)
    }
  })
  masks=new T.CanvasTexture(canvas)
  return masks
}

// A single instanced quad batch holds camera-facing particles, tire marks and
// impact decals. Offsets and orientations are applied directly in the vertex shader.
export function stamps(scene,capacity){
  const geo=new T.InstancedBufferGeometry()
  const base=new T.PlaneGeometry()
  geo.setIndex(base.index)
  geo.setAttribute('position',base.attributes.position)
  geo.setAttribute('uv',base.attributes.uv)
  const buffers=[]
  for(const key of ['centerW','form','ink']){
    const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
    attr.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(key,attr)
    buffers.push(attr)
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),masks:{value:sheet()}},
    vertexShader:`
      attribute vec4 centerW,form,ink;
      varying vec2 tex;
      varying vec4 col;
      #include <fog_pars_vertex>
      void main(){
        float c=cos(form.y),s=sin(form.y);
        vec2 p=position.xy*vec2(centerW.w,form.x);
        vec3 center=centerW.xyz;
        if(form.z>1.5)center+=vec3(c*p.x,p.y,-s*p.x);
        else if(form.z>.5)center+=vec3(c*p.x-s*p.y,0.,-s*p.x-c*p.y);
        vec4 mvPosition=modelViewMatrix*vec4(center,1.);
        if(form.z<.5)mvPosition.xy+=mat2(c,s,-s,c)*p;
        gl_Position=projectionMatrix*mvPosition;
        tex=(vec2(mod(form.w,4.),3.-floor(form.w/4.))+uv*.97+.015)*.25;
        col=ink;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D masks;
      varying vec2 tex;
      varying vec4 col;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=texture2D(masks,tex)*col;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.renderOrder=2
  scene.add(mesh)
  let count=0
  return {
    put(x,y,z,w,h,angle,plane,mask,r,g,b,a){
      if(count>=capacity||a<=.001)return
      buffers[0].setXYZW(count,x,y,z,w)
      buffers[1].setXYZW(count,h,angle,plane,mask)
      buffers[2].setXYZW(count++,r,g,b,a)
    },
    flush(){
      geo.instanceCount=count
      mesh.visible=count>0
      if(count)for(const b of buffers){
        b.clearUpdateRanges()
        b.addUpdateRange(0,count*4)
        b.needsUpdate=true
      }
      count=0
    }
  }
}

export function makeAir(scene){
  const mist=stamps(scene,112)
  const geo=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(7200),3).setUsage(T.DynamicDrawUsage)
  const rgb=new T.BufferAttribute(new Float32Array(7200),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',rgb)
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.frustumCulled=false
  scene.add(mesh)
  let count=0
  function vertex(x,y,z,r,g,b){
    pos.setXYZ(count,x,y,z)
    rgb.setXYZ(count++,r,g,b)
  }
  const flocks=[[-428,63],[-454,-115],[-465,233],[-423,-291],[-312,440],[-126,452],[110,455],[271,457],[449,275],[456,-56],[452,-300]]
  const drains=[],scraps=[]
  for(let i=-4;i<=4;i++)for(let j=-4;j<4;j++){
    const u=(i+7)*106+(j+5)*113
    if(u%3===0||i===-4)drains.push([i*100+(u%2?8.826:-8.826),j*100+(u%5?26:74),u])
    for(let k=0;k<3;k++)scraps.push([i*100+(k-1)*4,j*100+21+(u+17*k)%58,u+k*71])
  }
  function update(x,z,t,night,wet,preset){
    count=0
    const day=(1-.86*night)*(1-.48*wet)
    const far=125+preset*36
    for(let i=0;i<flocks.length;i++){
      const [cx,cz]=flocks[i]
      if((cx-x)**2+(cz-z)**2>far*far)continue
      for(let j=0;j<3+preset;j++){
        const id=i*19+j*3.53
        const a=.274*t+i*2.1+j*.174
        const rad=28+3.9*cos(id)
        const dx=cos(a),dz=sin(a)
        const bx=cx+dx*rad,bz=cz+dz*rad
        const by=13+3*sin(a*2+.9)+j*.94+wet*8
        const flap=sin(16*t+id)*max(0,sin(2.6*t+id))
        const body=day*.73
        // Forward axis is the tangent of the flight path, with banking into turns.
        function v(side,forward,y,tint){
          vertex(bx+dx*side-dz*forward,by+y+.21*side,bz+dz*side+dx*forward,tint,tint,tint*1.05)
        }
        for(let s=-1;s<=1;s+=2){
          const mid=.12+flap*.17
          v(0,.33,.02,body);v(.113*s,-.36,0,body);v(0,-.07,-.109,body*.45)
          v(0,.11,0,body);v(.42*s,.146,mid,body);v(0,-.156,0,body*.69)
          v(.42*s,.146,mid,body);v(.49*s,-.061,mid,body*.73);v(0,-.156,0,body*.69)
          v(.42*s,.146,mid,body);v(.49*s,-.061,mid,body*.73);v(.89*s,-.134,.04+.39*flap,.021)
        }
      }
    }
    const range=36+10*preset
    for(const [sx,sz,seed] of scraps){
      if((sx-x)**2+(sz-z)**2>range*range)continue
      const a=t*.83+seed
      const flutter=sin(4.1*a)
      const lift=max(0,sin(a*1.5))**4
      const px=sx+sin(a*.56)*3,pz=sz+sin(.4*a+1.3)*4
      const py=.085+lift*(.4+.19*flutter)
      const tone=day*(.31+.17*sin(seed))
      const u=.105*cos(a*2),v=.105*sin(a*2)
      const y1=py+.037*flutter,y2=py-.037*flutter
      vertex(px-u-v,y1,pz+v-u,tone,tone*.83,tone*.65)
      vertex(px+u-v,y2,pz-v-u,tone,tone,tone*.9)
      vertex(px+u+v,y1,pz-v+u,tone,tone*.83,tone*.65)
      vertex(px+u+v,y1,pz-v+u,tone,tone*.83,tone*.65)
      vertex(px-u+v,y2,pz+v+u,tone,tone,tone*.87)
      vertex(px-u-v,y1,pz+v-u,tone,tone*.83,tone*.65)
    }
    mesh.visible=count>0
    geo.setDrawRange(0,count)
    if(count)for(const a of [pos,rgb]){
      a.clearUpdateRanges()
      a.addUpdateRange(0,count*3)
      a.needsUpdate=true
    }
    for(const [vx,vz,seed] of drains){
      const d=(vx-x)**2+(vz-z)**2
      if(d>65*65)continue
      const amount=min(1,(65*65-d)*.0007)*(.14+.09*sin(t*.7+seed))
      const n=5+preset*2
      for(let j=0;j<n;j++){
        const f=(.36*t+seed+j/n)%1
        const w=.42+1.06*f
        const xx=vx+.22*sin(t*1.4+j)*f+f*f*(.75+wet)
        mist.put(xx,.086+f*1.75,vz+sin(seed+j)*.24,w,w,t*.59+j,0,0,
          .63*day,.71*day,.78*day,amount*(1-f))
      }
    }
    if(x< -395)for(let j=-16;j<=16;j++){
      const q=Math.floor(z/4)+j,f=(t*.37+.595*Math.abs(q))%1
      const surge=sin(q*.65+t*1.35)
      mist.put(-479.4+f*3+surge,.16+f*.83,q*4+surge,5.6+f,1.14+f*.82,q,0,0,
       .84*day,.94*day,day,(1-f)*(.13+wet*.22))
    }
    mist.flush()
  }
  return {update}
}
