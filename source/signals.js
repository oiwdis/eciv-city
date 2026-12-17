// ECIV • Four matching mast arms per junction. +Z faces approaching traffic.
import {junctions as network,signalAt,signalCycle} from './atlas.js'
import * as T from './three.module.min.js'

const PI=Math.PI,V=T.Vector3
const iron=0x3a4449,steel=0x879195,alloy=0xb6bab5,rubber=0x161c21,
      ochre=0xf1a525,shell=0x273035,black=0x10171a

// Street blades, push plates and the two symbols on the countdown displays.
function graphics(){
  const paper=document.createElement('canvas')
  paper.width=paper.height=1024
  const c=paper.getContext('2d')
  c.fillStyle='#10171a';c.fillRect(0,0,1024,1024)
  const streets=[
    'Sunwash','Maris','Vela','Palm Cut','Crown','New Hue','Citrine','Sunfall','Eastway',
    'Coastway','Sundust','Saltrow','Solaya','Midtown','Calora','Silver Tide','Shipyard','Gantry'
  ]
  c.textAlign='center';c.textBaseline='middle'
  streets.forEach((s,i)=>{
    const x=(i%2)*512,y=Math.floor(i/2)*88
    c.fillStyle='#07564f';c.fillRect(x,y,512,88)
    c.strokeStyle='#e9f7e9';c.lineWidth=3
    c.beginPath();c.roundRect(x+7,y+7,498,74,9);c.stroke()
    c.font='700 55px sans-serif';c.fillStyle='#f6fbeb'
    c.fillText(s.toUpperCase(),x+223,y+46,382)
    c.font='bold 29px sans-serif';c.fillText(i<9?'AV':'ST',x+458,y+54)
  })
  c.fillStyle='#000';c.fillRect(0,796,1024,228)
  c.lineWidth=11;c.lineCap='round';c.lineJoin='round'
  c.strokeStyle=c.fillStyle='#fff'
  function line(...v){
    c.beginPath()
    for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1])
    c.stroke()
  }
  c.save();c.translate(0,800)
  // Raised hand.
  c.beginPath();c.roundRect(28,44,57,42,12);c.fill()
  for(let k=0;k<4;k++)line(34+k*15,56,34+k*15,[19,11,16,26][k])
  line(40,78,15,45)
  // Striding figure.
  c.translate(100,0)
  c.beginPath();c.arc(56,15,9,0,PI*2);c.fill()
  line(55,31,46,55,66,69,76,88)
  line(47,54,36,74,20,88)
  line(23,51,37,35,54,31,65,47,80,55)
  c.lineWidth=8
  for(let digit=1;digit<=8;digit++){
    c.translate(100,0)
    const shape=['','12','01346','01236','1256','02356','023456','012','0123456'][digit]
    for(const j of shape)line(...[[29,15,71,15],[75,18,75,45],[75,54,75,82],[29,86,71,86],
      [25,54,25,82],[25,18,25,45],[29,50,71,50]][+j])
  }
  c.restore()
  c.save();c.translate(0,906)
  c.fillStyle='#e1dec8';c.fillRect(0,0,194,112)
  c.font='900 28px sans-serif';c.fillStyle='#151b20';c.fillText('PUSH TO',97,20)
  c.font='900 39px sans-serif';c.fillText('CROSS',97,55)
  c.lineWidth=6;c.strokeStyle='#151b20'
  line(47,90,145,90,129,78);line(145,90,129,101)
  c.translate(224,0)
  c.fillStyle='#b7bcb5';c.fillRect(0,0,224,112)
  c.fillStyle='#202932';c.fillRect(5,5,214,40)
  c.fillStyle='#ffad2d';c.font='900 24px sans-serif';c.fillText('ECIV  •  TRAFFIC',112,26,205)
  c.fillStyle='#1c2529';c.font='bold 18px monospace';c.fillText('CITY PROPERTY',112,58,199)
  for(let i=0;i<58;i++)c.fillRect(11+i*3.49,73,1+(i*17%3),27)
  c.restore()
  const t=new T.CanvasTexture(paper)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
}

function hardwareMaterial(u){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.42,side:T.DoubleSide})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    const vary='varying vec3 part;varying vec2 signalUV;varying vec3 signalWorld;varying float crossFlow,streetNumber;\n'
    s.vertexShader=vary+'attribute vec3 fitting;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      signalUV=uv;
      part=fitting;
      crossFlow=step(.5,abs(instanceMatrix[2].x));
      vec3 base=instanceMatrix[3].xyz;
      streetNumber=crossFlow>.5 ? mod(floor(base.x*.01+4.5),9.) : mod(floor(base.z*.01+4.5),9.)+9.;
      signalWorld=(instanceMatrix*vec4(position,1.)).xyz;
    `)
    s.fragmentShader=vary+`
      uniform sampler2D signalSheet;
      uniform float signalPhase,signalLeft,signalRain,signalNight;
      vec3 readPlate(vec2 origin,vec2 span,vec2 coord){
        vec2 p=origin+vec2(1.)+vec2(coord.x,1.-coord.y)*(span-2.);
        return texture2D(signalSheet,vec2(p.x,1024.-p.y)/1024.).rgb;
      }
      float diodes(vec2 q){
        vec2 f=fract(q)-.5;
        float px=max(fwidth(q.x),fwidth(q.y));
        return mix(1.28-.95*smoothstep(.29,.42,length(f)),.86,smoothstep(.21,.86,px));
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float tag=part.x;
      bool activeAxis=abs(crossFlow-signalPhase)<.4;
      bool go=activeAxis&&signalLeft>0.;
      bool amber=activeAxis&&!go;
      float metalFinish=part.y;
      float polish=part.z;
      if(tag<.5){
        // Mottled galvanized finish on the mast and nuts.
        vec3 q=fract(signalWorld*vec3(26.37,51.22,41.01));
        q+=dot(q,q.zxy+31.28);
        float grain=fract((q.y+q.x)*q.z)-.5;
        float detail=1.-smoothstep(3.,13.,length(vViewPosition));
        float dust=1.-smoothstep(.16,.91,signalWorld.y+grain*.11);
        float rainStreak=sin(114.*signalWorld.x+168.*signalWorld.z+2.*signalWorld.y+grain*.4);
        float stain=sin(31.*signalWorld.z-21.*signalWorld.x+signalWorld.y*6.);
        diffuseColor.rgb*=1.+(grain*.28+rainStreak*.033+stain*.037)*detail;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.116,.069),dust*(.19+.16*grain));
        polish-=signalRain*.14+grain*.078*detail;
      }else if(tag<3.5){
        // Recessed reflector with concentric prismatic ribs and LED emitters.
        vec2 uv=signalUV*2.-1.;
        float radius=length(uv);
        bool on=tag<1.5?go:tag>2.5?!activeAxis:amber;
        vec3 hue=tag<1.5?vec3(.005,.71,.224):tag<2.5?vec3(1.,.36,.009):vec3(1.,.012,.008);
        float ring=.92+.08*cos(89.*radius)*(1.-smoothstep(.018,.05,fwidth(radius)));
        float profile=1.1-.46*radius*radius;
        diffuseColor.rgb=hue*(on?.17:.051)*ring+.006;
        float led=diodes(vec2(18.,19.)*signalUV);
        if(on)totalEmissiveRadiance+=hue*(3.9+.9*signalNight)*ring*profile*led;
        else totalEmissiveRadiance+=hue*.008*ring*led;
      }else if(tag<5.5){
        bool walk=signalLeft>0.&&(tag<4.5?go:!go);
        vec2 uv=signalUV;
        bool number=uv.x>.59;
        float glyph=number?ceil(signalLeft)+1.:(walk?1.:0.);
        uv.x=number?(uv.x-.59)/.41:uv.x/.59;
        float mask=readPlate(vec2(glyph*100.,800.),vec2(100.),uv).r;
        if(number&&signalLeft<=0.)mask=0.;
        mask*=smoothstep(.04,.13,uv.x)*(1.-smoothstep(.88,.96,uv.x));
        mask*=diodes(signalUV*vec2(34.,21.));
        vec3 lamp=walk?vec3(.81,1.,.96):vec3(1.,.043,.006);
        if(number)lamp=walk?vec3(1.,.45,.043):vec3(.59,.038,.016);
        diffuseColor.rgb=vec3(.009,.014,.018);
        totalEmissiveRadiance+=lamp*mask*2.65;
      }else{
        vec3 label;
        if(tag<6.5){
          vec2 origin=vec2(mod(streetNumber,2.)*512.,floor(streetNumber*.5)*88.);
          label=readPlate(origin,vec2(512.,88.),signalUV);
        }else if(tag>8.5){
          label=readPlate(vec2(224.,906.),vec2(224.,112.),signalUV);
        }else{
          vec2 q=signalUV;
          if(tag>7.5&&q.y<.32)q.x=1.-q.x;
          label=readPlate(vec2(0.,906.),vec2(194.,112.),q);
        }
        diffuseColor.rgb=label;
        totalEmissiveRadiance+=label*(.13+.54*signalNight);
      }
    `).replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.078,polish);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=metalFinish;')
  }
  return m
}

function lensMaterial(u){
  const m=new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.078,metalness:.14,
    color:0x374d5a,envMapIntensity:1.55})
  m.onBeforeCompile=s=>{
    s.uniforms.signalNight=u.signalNight
    s.fragmentShader='uniform float signalNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.1);
      vec3 refl=reflect(-normalize(vViewPosition),normal);
      float band=smoothstep(.08,.28,refl.y)*(1.-smoothstep(.28,.61,refl.y));
      outgoingLight+=vec3(.33,.47,.62)*(rim+.47*band)*(1.-.79*signalNight);
      diffuseColor.a=.117+.76*rim+band*.34;
      #include <opaque_fragment>
    `)
  }
  return m
}

// Merge a single post locally. All four rotations use the same vertex buffers.
function geometryBuilder(){
  const positions=[],normals=[],indices=[],uvs=[],colors=[],features=[]
  function vertex(x,y,z,nx,ny,nz,u,v,color,kind,metal,rough){
    positions.push(x,y,z);normals.push(nx,ny,nz);uvs.push(u,v)
    colors.push(color.r,color.g,color.b);features.push(kind,metal,rough)
  }
  const storage=new Map()
  function color(value){
    if(!storage.has(value))storage.set(value,new T.Color(value))
    return storage.get(value)
  }
  function add(geo,tint,kind=0,metal=.48,rough=.48){
    const pos=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv
    const start=positions.length/3,c=color(tint)
    for(let i=0;i<pos.count;i++){
      vertex(pos.getX(i),pos.getY(i),pos.getZ(i),n.getX(i),n.getY(i),n.getZ(i),
        uv?.getX(i)||0,uv?.getY(i)||0,c,kind,metal,rough)
    }
    if(geo.index)for(const i of geo.index.array)indices.push(start+i)
    else for(let i=0;i<pos.count;i++)indices.push(start+i)
  }
  function build(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('fitting',new T.Float32BufferAttribute(features,3))
    g.setIndex(indices);g.computeBoundingSphere()
    return g
  }
  return {add,build}
}

function mast(lod){
  const near=lod===2,mid=lod>0
  const out=geometryBuilder(),glass=geometryBuilder()
  const postSides=near?20:mid?8:5,curveSides=near?28:mid?12:7
  const up=new V(0,1,0),q=new T.Quaternion()
  let turn=0
  function add(g,x,y,z,c,k,m,r){
    g.translate(x,y,z)
    if(turn)g.rotateY(turn)
    out.add(g,c,k,m,r)
  }
  function block(x,y,z,w,h,d,c,metal=.43,rough=.53){
    add(new T.BoxGeometry(w,h,d),x,y,z,c,0,metal,rough)
  }
  function plate(x,y,z,w,h,d,r,c){
    if(!near)return block(x,y,z,w,h,d,c)
    const path=new T.Shape()
    const l=-w/2,b=-h/2,a=w/2,t=h/2
    path.moveTo(l+r,b);path.lineTo(a-r,b);path.quadraticCurveTo(a,b,a,b+r)
    path.lineTo(a,t-r);path.quadraticCurveTo(a,t,a-r,t);path.lineTo(l+r,t)
    path.quadraticCurveTo(l,t,l,t-r);path.lineTo(l,b+r);path.quadraticCurveTo(l,b,l+r,b)
    const g=new T.ExtrudeGeometry(path,{depth:d,curveSegments:2,bevelEnabled:false})
    add(g,x,y,z-d*.5,c)
  }
  function face(x,y,z,w,h,k){
    const plane=new T.PlaneGeometry(w,h)
    if(k===9)plane.rotateY(PI)
    add(plane,x,y,z,0xffffff,k,.095,k===6?.45:.23)
  }
  function tube(a,b,r,c=iron,n=6,r2=r,cap=false){
    const v=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h=v.length()
    q.setFromUnitVectors(up,v.normalize())
    const g=new T.CylinderGeometry(r2,r,h,n,1,!cap).applyQuaternion(q)
    add(g,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,c,0,
      c===rubber?.05:c===alloy?.8:.64,c===rubber?.76:c===alloy?.26:.41)
  }
  const stem=(y,h,r,c,r2=r,cap=false)=>tube([0,y,0],[0,y+h,0],r,c,postSides,r2,cap)
  function bolt(x,y,z,r=.021,c=alloy){
    tube([x,y,z],[x,y,z+.018],r,c,6,r,true)
  }
  function cable(a,b,dip,rad,n=8){
    let last=a
    for(let i=1;i<=n;i++){
      const f=i/n
      const p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f-4*dip*f*(1-f),a[2]+(b[2]-a[2])*f]
      tube(last,p,rad,rubber,4);last=p
    }
  }
  // Galvanized taper, cast access skirt and compression base.
  stem(.16,7.93,.15,steel,.079,true)
  stem(.11,.83,.242,iron,.206,true)
  if(mid){
    block(0,.108,0,.658,.104,.658,0x797976,.02,.93)
    block(0,.185,0,.574,.068,.574,steel)
    stem(.222,.094,.262,shell,.246,true)
    stem(.904,.153,.22,steel,.143,true)
    stem(7.998,.125,.109,iron,.073,true)
    stem(6.703,.455,.148,iron)
    if(near){
      for(let sign of [-1,1])for(let j of [-1,1]){
        const x=.223*sign,z=j*.223
        tube([x,.218,z],[x,.231,z],.045,iron,10,.045,true)
        tube([x,.23,z],[x,.267,z],.035,alloy,6,.035,true)
        tube([x,.267,z],[x,.285,z],.018,steel,8,.018,true)
      }
      for(const y of [.36,.84,1.06,1.52,2.34,2.91,6.73,7.12,7.91]){
        const r=y<1?.233:y<2?.159:y<3?.148:y<7.2?.162:.103
        stem(y,.039,r,alloy,r,true)
      }
      plate(0,.61,.22,.243,.373,.045,.035,shell)
      plate(0,.61,.249,.222,.35,.022,.021,steel)
      for(const y of [.485,.735])bolt(0,y,.259,.019,iron)
      for(let k=0;k<4;k++)block(0,.575+.025*k,.264,.122,.011,.015,iron)
      block(0,1.8,.144,.112,.059,.008,ochre)
      block(0,1.807,.15,.087,.013,.005,rubber)
    }
  }
  // Twin lane heads suspended from a slightly ascending tubular mast arm.
  const height=x=>6.926-x*.039
  tube([0,height(0),0],[-8.29,height(-8.29),0],.132,steel,postSides,.068,true)
  if(mid){
    tube([-.02,7.97,0],[-7.913,height(-7.913)+.049,0],near?.022:.031,iron,5)
    tube([-.12,6.31,0],[-1.44,height(-1.44),0],.054,steel,7)
    cable([-.083,7.03,-.056],[-7.83,7.264,-.05],.27,near?.021:.029,near?13:6)
    block(-.186,6.936,0,.112,.487,.381,iron)
    if(near){
      block(-.271,6.936,0,.059,.417,.357,alloy)
      for(const x of [-.11,-.228])for(const y of [6.775,7.091])bolt(x,y,.19,.027)
      for(const x of [-.48,-1.44,-3.45,-5.39,-7.52,-8.23]){
        const r=.151+x*.0071
        tube([x-.045,height(x),0],[x+.045,height(x),0],r,iron,10,r,true)
      }
      cable([-.04,7.77,.088],[-.61,7.062,.127],.48,.015)
      cable([-.09,7.43,.12],[-.27,7.137,.18],.35,.013)
    }
  }
  // Retroreflective street blade on two straps.
  if(mid){
    block(-1.522,6.146,.101,2.405,.468,.068,alloy)
    face(-1.522,6.146,.139,2.381,.446,6)
    for(const x of [-.604,-2.441]){
      tube([x,6.09,0],[x,height(x),0],.036,iron,6)
      if(near){
        tube([x-.054,height(x),0],[x+.054,height(x),0],.151,alloy,8,.151,true)
        for(const y of [6.315,5.98])bolt(x,y,.143,.019)
      }
    }
  }
  function visor(x,y){
    // The top overhang is longer than either side. Open underside exposes
    // the full convex lens to people standing close to the stop line.
    const n=near?17:7,a0=-.31,a1=PI+.31
    const verts=[],idx=[]
    for(let i=0;i<=n;i++){
      const a=a0+(a1-a0)*i/n,u=Math.cos(a),v=Math.sin(a)
      const depth=.16+.22*(v+1)*.5
      verts.push(x+.18*u,y+.18*v,.448,x+.182*u,y+.182*v,.448+depth)
      if(i)idx.push(2*i-2,2*i,2*i-1,2*i,2*i+1,2*i-1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals()
    out.add(g,rubber,0,.18,.69)
  }
  function head(x){
    const y=5.964
    if(mid){
      // Z castings attach behind the backing plate.
      tube([x,height(x)+.054,0],[x,5.588,0],.047,iron,7)
      for(const v of [5.609,6.42])tube([x,v,0],[x,v,.26],.054,steel,6)
      tube([x-.067,height(x),0],[x+.067,height(x),0],.151,iron,8,.151,true)
      plate(x,y,.133,.749,1.69,.068,.096,black)
      plate(x,y,.176,.719,1.65,.026,.087,ochre)
      plate(x,y,.202,.654,1.584,.042,.069,shell)
      if(near){
        cable([x-.13,height(x)-.07,-.014],[x+.243,y+.538,.123],.24,.019,8)
        plate(x,y,.081,.494,1.314,.072,.08,shell)
        for(const k of [-1,1]){
          block(x+k*.211,y,.042,.037,1.128,.033,iron)
          for(const h of [-.422,.014,.435])block(x+k*.141,y+h,.041,.097,.241,.042,iron)
        }
        face(x+.141,y+.014,.017,.085,.042,9)
        for(const j of [-1,1])for(const k of [-1,1]){
          bolt(x+j*.267,y+k*.727,.225,.019)
          block(x+j*.215,y+k*.368,.104,.079,.143,.081,iron)
        }
      }
    }else{
      block(x,6.6,0,.099,1.22,.131,iron)
      block(x,y,.125,.752,1.72,.097,ochre)
      block(x,y,.27,.653,1.61,.24,shell)
    }
    for(let i=0;i<3;i++){
      const v=y+(i-1)*.455
      if(mid){
        plate(x,v,.323,.468,.447,.209,.047,iron)
        tube([x,v,.416],[x,v,.461],.206,black,curveSides,.199,true)
        visor(x,v)
      }
      const r=mid?.169:.198
      const bulb=new T.CircleGeometry(r,curveSides)
      add(bulb,x,v,mid?.466:.396,0xffffff,i+1,.08,.138)
      if(near){
        const lens=new T.SphereGeometry(.169,24,6,0,PI*2,0,PI/2)
        lens.scale(1,.274,1).rotateX(PI/2).translate(x,v,.471)
        glass.add(lens,0xffffff)
        for(const j of [-1,1]){
          bolt(x+.201,v+.184*j,.434,.015)
          block(x-.238,v+.122*j,.377,.046,.083,.112,steel)
        }
      }
    }
  }
  head(-3.532)
  head(-7.483)
  if(mid){
    // Each pole serves two crossings at right angles.
    for(let axis=0;axis<2;axis++){
      turn=-axis*PI*.5
      const x=axis?-.536:.536
      const y=2.674
      for(const yy of [y-.162,y+.162])tube([0,yy,0],[x,yy,0],.037,steel,6)
      plate(x,y,0,.722,.523,.32,.058,iron)
      plate(x,y,.161,.684,.479,.053,.045,black)
      face(x,y,.192,.591,.371,4+axis)
      block(x,y+.249,.214,.736,.045,.361,ochre)
      block(x,y+.225,.219,.714,.023,.331,rubber)
      if(near){
        for(const k of [-1,1]){
          block(x+k*.349,y,.194,.021,.493,.214,ochre)
          for(const j of [-1,1])bolt(x+k*.314,y+j*.193,.184,.013)
        }
        // Sealed covers and separate cable glands on the service side.
        plate(x,y,-.167,.585,.403,.031,.036,rubber)
        plate(x,y,-.188,.552,.37,.019,.03,iron)
        for(const k of [-1,1])for(const j of [-1,1]){
          const ax=x+.239*k,ay=y+.147*j
          tube([ax,ay,-.197],[ax,ay,-.21],.015,alloy,6,.015,true)
        }
        face(x-.116,y+.034,-.201,.191,.096,9)
        for(let i=0;i<4;i++)block(x+.113,y+.085-i*.044,-.207,.169,.019,.033,rubber)
        const cx=x*.78
        tube([cx,y-.105,-.195],[cx,y-.105,-.237],.031,steel,6,.031,true)
        cable([0,2.46,-.076],[cx,y-.105,-.237],.157,.014,7)
        // Call button with tactile rim and engraved push plate.
        plate(0,1.281,.175,.231,.411,.108,.032,ochre)
        plate(0,1.282,.235,.204,.379,.026,.018,black)
        face(0,1.375,.25,.188,.111,7+axis)
        tube([0,1.213,.251],[0,1.213,.279],.078,steel,24,.079,true)
        tube([0,1.213,.28],[0,1.213,.299],.059,black,24,.056,true)
        tube([0,1.213,.3],[0,1.213,.315],.045,alloy,24,.041,true)
        bolt(0,1.124,.246,.012)
      }
    }
  }
  return {body:out.build(),glass:near?glass.build():null}
}

export function makeSignals(scene){
  const uniforms={signalSheet:{value:graphics()},signalPhase:{value:0},signalLeft:{value:8},
    signalRain:{value:0},signalNight:{value:0}}
  const metal=hardwareMaterial(uniforms),clear=lensMaterial(uniforms),models=[mast(0),mast(1),mast(2)]
  const junctions=[],matrix=new T.Matrix4()
  // A single 20 m junction is the unit of frustum and shadow culling.
  for(const {x,z} of network){
    if(!signalAt(x,z))continue
    const body=new T.InstancedMesh(models[0].body,metal,4)
    const lenses=new T.InstancedMesh(models[2].glass,clear,4)
    for(let i=0;i<4;i++){
      const theta=-i*PI*.5
      matrix.makeRotationY(theta)
      matrix.setPosition(x+9.82*(Math.cos(theta)-Math.sin(theta)),0,z-9.82*(Math.cos(theta)+Math.sin(theta)))
      body.setMatrixAt(i,matrix);lenses.setMatrixAt(i,matrix)
    }
    body.boundingSphere=new T.Sphere(new V(x,4,z),15.8)
    lenses.boundingSphere=body.boundingSphere.clone()
    body.receiveShadow=true
    body.visible=lenses.visible=false
    scene.add(body,lenses)
    junctions.push({body,lenses,x,z})
  }
  const close=[31,46,61],middle=[74,112,151],far=[163,245,325]
  function update(x,z,t,night,wet,preset){
    const phase=signalCycle(t)
    uniforms.signalPhase.value=phase.green||phase.amber?(phase.axis==='z'?0:1):-1
    uniforms.signalLeft.value=phase.left
    uniforms.signalRain.value=wet
    uniforms.signalNight.value=night
    for(const j of junctions){
      const d=(x-j.x)**2+(z-j.z)**2
      const level=d<close[preset]**2?2:d<middle[preset]**2?1:0
      j.body.visible=d<far[preset]**2
      j.lenses.visible=level===2
      if(!j.body.visible)continue
      j.body.geometry=models[level].body
      j.body.castShadow=level!==0
    }
  }
  return {update}
}
