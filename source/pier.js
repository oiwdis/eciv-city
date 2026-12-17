// Sunwash promenade. Dimensions are in metres, in the wheel's own frame.
import * as T from './three.module.min.js';
const PI=Math.PI, TAU=2*PI, A=.51, C=Math.cos(A), S=Math.sin(A);
const frontZ=x=>(19.4-C*x)/S;
function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function artwork(){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const p=sheet.getContext('2d'),region={},noise=seeded(1930);
  const ink='#123845',sea='#146974',teal='#38aaad',coral='#cf4d32',sun='#ffc864',cream='#fff0cd';
  const rect=(x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(x,y,w,h)};
  function round(x,y,r,c){p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,TAU);p.fill()}
  function line(ax,ay,bx,by,w,c){p.strokeStyle=c;p.lineWidth=w;p.beginPath();p.moveTo(ax,ay);p.lineTo(bx,by);p.stroke()}
  function text(str,x,y,size,max,color,weight=900){
    p.textAlign='center';p.textBaseline='middle';p.fillStyle=color;
    p.font=weight+' '+size+'px sans-serif';p.fillText(str,x,y,max);
  }
  function ring(x,y,r,w,c){p.strokeStyle=c;p.lineWidth=w;p.beginPath();p.arc(x,y,r,0,TAU);p.stroke()}
  function star(x,y,r,c){p.beginPath();for(let i=0;i<8;i++){
    const a=i*PI/4,d=i%2?r*.24:r;p.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)
  }p.closePath();p.fillStyle=c;p.fill()}
  function cartwheel(x,y,r,color){
    ring(x,y,r,r*.025,color);ring(x,y,r*.89,r*.012,color);
    for(let i=0;i<20;i++){
      const a=i*TAU/20,dx=r*Math.cos(a),dy=r*Math.sin(a);
      line(x,y,x+dx,y+dy,r*.009,color);
      round(x+dx,y+dy,.057*r,color);rect(x+dx-r*.032,y+dy-.014*r,.064*r,.04*r,sun);
    }
    for(let s of [-1,1])line(x,y,x+s*.53*r,y+1.26*r,r*.061,color);
    round(x,y,.14*r,color);round(x,y,.087*r,cream);round(x,y,.057*r,coral);
  }
  function wave(x,y,w,color,shift){
    p.beginPath();p.moveTo(x,y);
    for(let i=0;i<5;i++)p.bezierCurveTo(x+w*(i+.29)/5,y-shift,x+w*(i+.71)/5,y+shift,x+w*(i+1)/5,y);
    p.strokeStyle=color;p.lineWidth=7;p.stroke();
  }
  function section(name,x,y,w,h,color,paint){
    region[name]=[(x+3)/2048,1-(y+h-3)/1024,(x+w-3)/2048,1-(y+3)/1024];
    p.save();p.translate(x,y);p.beginPath();p.rect(0,0,w,h);p.clip();
    rect(0,0,w,h,color);paint(w,h);
    for(let i=0;i<w*h/70;i++)rect(noise()*w,noise()*h,.5+noise()*3,noise()*1.6,'rgba(54,27,8,.19)');
    p.restore();
  }
  section('tickets',0,0,1180,263,ink,(w,h)=>{
    rect(9,9,w-18,h-18,sun);rect(15,15,w-30,h-30,ink);
    for(let x of [101,w-101]){star(x,131,62,sun);round(x,131,12,cream)}
    text('TICKETS',595,155,190,851,coral);
    text('TICKETS',590,143,190,851,cream);
  });
  section('banner',0,266,1180,320,coral,(w,h)=>{
    rect(0,9,w,6,sun);rect(0,h-15,w,6,sun);
    text('S U N W A S H',590,118,147,1056,cream);
    text('E C I V    C I T Y     •     B O A R D W A L K',590,229,39,1020,sun);
  });
  section('entry',0,592,644,226,sea,(w,h)=>{
    rect(12,12,w-24,h-24,cream);rect(18,18,w-36,h-36,ink);
    text('ENTRY',402,119,113,376,cream);
    line(57,112,175,112,21,sun);
    for(let s of [-1,1])line(104,112+s*52,52,112,20,sun);
  });
  section('admit',0,825,644,196,cream,(w,h)=>{
    rect(7,9,w-14,h-18,ink);rect(14,16,w-28,h-32,cream);
    text('BOARDING',317,76,66,567,ink);
    text('P A S S   •   0 0 8   •   S U N W A S H',318,136,24,530,coral);
  });
  section('pass',650,592,530,430,cream,(w,h)=>{
    rect(0,0,w,71,sea);text('SUNWASH  /  SKY PASS',w/2,40,31,476,cream);
    rect(20,87,490,4,coral);cartwheel(115,207,73,ink);
    text('ADMIT ONE',347,170,51,274,ink);
    text('COASTAL  LINE',347,231,31,274,coral);
    for(let i=0;i<24;i++)rect(i*22,314,13,2,ink);
    for(let i=0;i<48;i++)rect(26+i*5,338,1+noise()*3,54,ink);
    text('Nº  07  5126',386,365,31,213,ink);
  });
  section('sunset',1186,0,500,1024,cream,(w,h)=>{
    rect(14,14,w-28,996,ink);rect(21,21,w-42,982,cream);
    const gradient=p.createLinearGradient(0,110,0,706);
    gradient.addColorStop(0,'#16647c');gradient.addColorStop(.53,'#58bec3');gradient.addColorStop(1,'#efce91');
    rect(33,38,w-66,674,gradient);
    round(250,426,188,sun);
    for(let i=0;i<8;i++){let yy=411+i*21,r=Math.sqrt(188*188-(yy-426)**2);rect(250-r,yy,r*2,2+i*1.4,'#e67a43')}
    for(let i=0;i<12;i++)star(57+noise()*380,52+noise()*148,3+noise()*10,cream);
    cartwheel(251,447,179,ink);
    rect(33,621,434,89,sea);for(let i=0;i<4;i++)wave(36,634+i*19,428,i%2?teal:cream,25);
    text('SUNWASH',250,784,89,437,ink);text('O B S E R V A T I O N',250,852,29,423,coral);
    text('W H E E L',250,913,48,386,ink);
    text('P A C I F I C    •    E C I V    C I T Y',250,971,18,396,ink);
  });
  section('schedule',1692,0,355,576,ink,(w,h)=>{
    rect(8,8,w-16,h-16,sun);rect(14,14,w-28,h-28,ink);
    cartwheel(w/2,113,67,cream);
    text('SKY PASS',w/2,242,51,295,sun);
    line(37,285,318,285,4,coral);
    text('ONE ROTATION',w/2,329,28,287,cream);
    text('COAST VIEWS',w/2,380,29,278,cream);
    text('DAY  •  NIGHT',w/2,431,28,276,cream);
    line(37,470,318,470,4,coral);
    text('S U N W A S H',w/2,517,28,265,sun);
  });
  section('exit',1692,582,355,199,coral,()=>{
    text('EXIT',179,106,85,296,cream);
    for(let i of [18,180])rect(11,i,333,4,cream);
  });
  section('turn',1692,786,355,237,ink,()=>{
    text('QUEUE',177,68,53,310,cream);line(67,158,291,158,20,sun);
    for(let k of [-1,1])line(108,158+k*41,65,158,18,sun);
  });
  const atlas=new T.CanvasTexture(sheet);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
  return {atlas,region};
}
function timber(){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const p=c.getContext('2d'),random=seeded(646),boards=16;
  const tones=['#b98b62','#a27b5c','#ab8465','#ba9670','#b88b68','#a8805d','#b09270'];
  for(let i=0;i<boards;i++){
    const y=i*64;
    p.fillStyle=tones[Math.floor(random()*tones.length)];p.fillRect(0,y,1024,64);
    p.save();p.beginPath();p.rect(0,y,1024,64);p.clip();
    for(let j=0;j<240;j++){
      const yy=y+random()*64,x=-131+random()*1010,run=44+random()*690;
      p.strokeStyle=random()<.5?'rgba(255,239,201,.14)':'rgba(57,30,16,.17)';
      p.lineWidth=random()*1.55+.28;p.beginPath();p.moveTo(x,yy);
      p.bezierCurveTo(x+run*.26,yy+random()*5,x+run*.72,yy-random()*5,x+run,yy+random()*4-2);p.stroke();
    }
    let cut=Math.floor(random()*960)+32;
    p.fillStyle='rgba(50,32,21,.74)';p.fillRect(cut,y,2,64);
    p.fillRect(0,y,1024,3);p.fillStyle='rgba(255,235,195,.48)';p.fillRect(0,y+3,1024,1.6);
    for(let q of [-12,14,512])for(let r of [14,51]){
      let a=(cut+q)%1024,b=y+r;
      p.fillStyle='#553c2c';p.beginPath();p.arc(a,b,2.7,0,TAU);p.fill();
      p.fillStyle='#a48669';p.beginPath();p.arc(a-.5,b-.5,1.7,0,TAU);p.fill();
    }
    for(let k=0;k<2;k++){
      const x=random()*1024,z=y+11+random()*39;
      for(let n=1;n<7;n++){p.strokeStyle='rgba(49,26,12,.18)';p.beginPath();p.ellipse(x,z,n*3,n*.88,.056,0,TAU);p.stroke()}
    }
    p.restore();
  }
  const img=new T.CanvasTexture(c);img.colorSpace=T.SRGBColorSpace;img.wrapS=img.wrapT=T.RepeatWrapping;img.anisotropy=8;
  const mat=new T.MeshStandardMaterial({map:img,bumpMap:img,bumpScale:.034,roughness:.72});
  return mat;
}

export function makePier(scene){
  const base=new T.Group(),detail=new T.Group(),boxes=[];
  base.position.set(-447,0,27);base.rotation.y=A;base.add(detail);scene.add(base);
  const panes=[],points=[],booth=[]
  let collectingBooth=false
  const board=timber(),{atlas,region}=artwork();
  const paint=new T.MeshStandardMaterial({roughness:.63,metalness:.055});
  const steel=new T.MeshStandardMaterial({roughness:.29,metalness:.59});
  const glass=new T.MeshStandardMaterial({roughness:.1,metalness:.35,color:0x72a3ad,transparent:true,opacity:.29,depthWrite:false});
  const lamps=new T.MeshStandardMaterial({color:0xfce5b5,emissive:0xffc675,roughness:.34});
  const ads=new T.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0xffffff,roughness:.46});
  const dice=seeded(5219),unit=new T.BoxGeometry(1,1,1);
  const tube=new T.CylinderGeometry(1,1,1,10),bulb=new T.SphereGeometry(1,10,7);
  const up=new T.Vector3(0,1,0),temp=new T.Object3D(),matrixGroups=[];
  const chalk=0xf1e2c5,iron=0x32444c,copper=0xb68847,ink=0x193744,sea=0x196972,red=0xc34830,white=0xffffff,cedar=0x865c3f,rope=0xc4a47c;
  function place(shape,material,tint,x,y,z,w,h,d,rotation=null,near=false){
    // Walkers use three simple footprint boxes. Use the actual counter,
    // walls and cornice for contacts so the ticket windows open into space.
    if(collectingBooth&&shape===unit&&material!==glass&&!rotation&&!near&&w*h*d>.075)
      booth.push({x:-447+C*x+S*z,y,z:27-S*x+C*z,w,h,d,yawCos:C,yawSin:S,material:material===steel?'metal':'wood'})
    let group=matrixGroups.find(g=>g.shape===shape&&g.material===material&&g.near===near);
    if(!group){group={shape,material,near,items:[]};matrixGroups.push(group)}
    temp.position.set(x,y,z);temp.scale.set(w,h,d);
    if(rotation?.isQuaternion)temp.quaternion.copy(rotation);
    else temp.rotation.set(0,rotation||0,0);
    temp.updateMatrix();
    group.items.push([temp.matrix.clone(),new T.Color(tint)]);
  }
  const block=(x,y,z,w,h,d,color,m=paint,near=false,rot=0)=>place(unit,m,color,x,y,z,w,h,d,rot,near);
  const post=(x,y,z,r,h,color,m=steel,near=false)=>place(tube,m,color,x,y,z,r,h,r,null,near);
  const orb=(x,y,z,r,m=lamps,color=white,near=false)=>place(bulb,m,color,x,y,z,r,r,r,null,near);
  function rod(a,b,r,color=iron,m=steel,near=false){
    const v=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const h=v.length(),q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
    place(tube,m,color,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,h,r,q,near);
  }
  const signP=[],signUV=[],signI=[];
  function sign(name,x,y,z,w,h,angle=0){
    let [l,b,r,t]=region[name],k=signP.length/3;
    for(let [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      signP.push(x+i*w*.5*Math.cos(angle),y+j*h*.5,z-i*w*.5*Math.sin(angle));signUV.push(i<0?l:r,j<0?b:t);
    }
    signI.push(k,k+1,k+2,k,k+2,k+3);
  }
  function obstacle(x,z,w,d,h){
    boxes.push({x:-447+C*x+S*z,z:27-S*x+C*z,w,d,h,footprint:collectingBooth});
  }
  // Continuous deck and angled pedestrian apron. The world x=-427.6
  // seam overlaps the promenade by forty centimetres.
  {
    const g=new T.BufferGeometry(),surface=[],uv=[],idx=[];
    function quad(corners){
      const k=surface.length/3;
      for(let [x,z] of corners){surface.push(x,.13,z);uv.push(x/3.42,z/2.97)}
      idx.push(k,k+1,k+2,k,k+2,k+3);
    }
    quad([[-22.8,-8],[-22.8,8],[22.8,8],[22.8,-8]]);
    quad([[2,8],[2,frontZ(2)],[8.5,frontZ(8.5)],[8.5,8]]);
    g.setAttribute('position',new T.Float32BufferAttribute(surface,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const floor=new T.Mesh(g,board);floor.receiveShadow=true;base.add(floor);
  }
  for(let side of [-1,1]){
    block(0,.029,8*side,45.7,.202,.097,cedar);
    block(22.8*side,.029,0,.096,.202,16.1,cedar);
  }
  // The apron follows the sloping edge of the walkway, clear of the sand.
  for(let x of [2,8.5]){
    const len=frontZ(x)-8;
    block(x,.046,8+.5*len,.108,.169,len,cedar);
    block(x+(x===2?.29:-.29),.134,8+.5*len,.056,.006,len-.72,chalk);
  }
  // Quay rail with chamfered caps, three rope strands and white marker lights.
  function fence(ax,az,bx,bz,lightEvery=0){
    const n=Math.ceil(Math.hypot(ax-bx,az-bz)/2.72);
    let prevX,prevZ;
    for(let i=0;i<=n;i++){
      const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;
      block(x,.702,z,.179,1.16,.179,cedar);
      block(x,1.22,z,.193,.118,.193,0x606261,steel);
      block(x,.212,z,.219,.171,.219,iron,steel,true);
      if(lightEvery&&i%lightEvery===0){
        post(x,1.47,z,.068,.39,ink);post(x,1.7,z,.143,.106,copper);
        orb(x,1.885,z,.192);post(x,2.04,z,.119,.076,sea);
      }else block(x,1.306,z,.208,.066,.208,copper,steel);
      if(i>0){
        rod([prevX,1.136,prevZ],[x,1.136,z],.044,0xa1734b,paint);
        for(let y of [.52,.836])for(let q=0;q<3;q++){
          const pt=k=>[prevX+(x-prevX)*k,y-.112*Math.sin(PI*k),prevZ+(z-prevZ)*k];
          rod(pt(q/3),pt((q+1)/3),.018,rope,paint,true);
        }
      }
      prevX=x;prevZ=z;
    }
  }
  fence(-22.62,-7.83,22.62,-7.83,4);
  fence(-22.62,-7.83,-22.62,7.83,3);
  fence(-22.62,7.83,-9.27,7.83,3);
  fence(8.5,7.83,17.13,7.83,3);
  fence(2,frontZ(2)-.28,2,11.37,4);
  fence(8.5,frontZ(8.5)-.28,8.5,8.07,4);
  fence(22.62,-7.81,22.62,-2.76,2);

  // Painted timber ticket office with metal corner drums, a sheltered service
  // counter and original printed material sized for close-up inspection.
  const bx=-5.55,bz=5.36,front=bz+1.275;
  collectingBooth=true
  for(let i=-1;i<=1;i++)obstacle(bx+i*1.11,bz,1.39,2.45,3.83);
  block(bx,.228,bz,3.56,.191,2.78,ink);
  block(bx,.704,bz,3.33,.882,2.515,sea);
  block(bx,1.428,bz-1.196,3.34,2.394,.147,sea);
  block(bx,1.486,bz-1.105,3.02,1.97,.054,0x815840);
  for(let i=-10;i<=10;i++){
    const x=bx+i*.14;
    block(x,.745,front-.005,.024,.625,.058,0x2c8582,paint,true);
  }
  for(let x of [bx-1.54,bx+1.54]){
    const side=Math.sign(x-bx);
    block(x,1.477,bz,.265,2.453,2.4,sea);
    block(x+side*.158,1.55,bz,.101,2.098,1.215,ink);
    sign('sunset',x+side*.221,1.55,bz,.962,1.973,side*PI*.5);
    for(let j of [-1,1]){
      const z=bz+j*1.152;
      post(x,.837,z,.177,1.232,ink);
      post(x,1.726,z,.157,1.926,chalk,paint);
      for(let y of [.376,1.152,2.445])post(x,y,z,.19,.083,copper);
    }
    block(x-side*.27,1.956,front-.096,.252,1.446,.221,ink);
    for(let k=0;k<3;k++)block(x-side*.269,1.482+k*.117,front+.043,.245,.039,.046,copper,steel,true);
  }
  block(bx,.432,front,.988,.059,.088,ink);
  block(bx,1.18,front-.06,3.72,.106,.651,0xa76536);
  block(bx,1.242,front-.058,3.76,.042,.644,0xf1c781,steel);
  block(bx,1.157,front+.272,3.684,.115,.048,copper,steel);
  for(let y of [.329,1.072])block(bx,y,front,3.325,.069,.091,0xbf8c4a,steel);
  block(bx,.693,front+.061,2.63,.672,.075,ink);
  sign('banner',bx,.693,front+.108,2.557,.649);
  block(bx,1.436,bz-1.036,1.67,.729,.074,ink);
  sign('pass',bx,1.487,bz-.98,.89,.707);
  // Shelves, ticket rolls, paper ledger and intercom.
  for(let j=0;j<3;j++){
    let y=1.47+j*.366;
    block(bx-.947,y,bz-.98,.792,.061,.38,0xa37f5b,paint,true);
    for(let k=0;k<4;k++){
      const x=bx-1.25+k*.179;
      block(x,y+.138,bz-.92,.141,.213,.141,[red,ink,chalk,copper][(k+j)%4],paint,true);
      block(x,y+.191,bz-.849,.078,.037,.012,chalk,paint,true);
    }
  }
  block(bx+.903,1.421,front-.14,.435,.323,.288,0x4d5450,steel,true);
  block(bx+.9,1.449,front+.01,.344,.126,.041,0x1f3131,steel,true);
  block(bx-.732,1.304,front-.13,.46,.112,.328,red,paint,true);
  for(let i=0;i<3;i++)block(bx-.76+i*.021,1.373+i*.011,front-.1,.285,.012,.205,chalk,paint,true,.09*i);
  // The middle counter slot remains open below the glazing.
  for(let s of [-1,1]){
    block(bx+s*.44,1.95,front-.129,.054,1.423,.072,copper,steel);
    block(bx+s*.801,1.941,front-.115,.673,1.394,.026,white,glass);
    for(let i=0;i<4;i++)block(bx+s*(.513+i*.183),1.958,front-.088,.019,1.307,.032,ink,steel,true);
  }
  block(bx,2.12,front-.112,.828,.969,.028,white,glass);
  block(bx,1.624,front-.107,.871,.038,.078,copper,steel);
  block(bx,2.408,front-.091,2.536,.091,.09,ink,steel);
  block(bx-.79,1.97,front-.026,.598,.851,.057,ink);
  sign('schedule',bx-.79,1.972,front+.007,.571,.828);
  // Layered cornice and a rounded striped pelmet.
  for(const [y,w,d,h,color] of [[2.61,3.6,2.97,.163,ink],[2.737,3.911,3.072,.101,chalk],[2.866,3.697,2.958,.197,red],[2.983,3.934,3.078,.053,copper],[3.107,3.487,2.769,.19,sea]]){
    block(bx,y,bz,w,h,d,color);
  }
  block(bx,2.502,bz+.826,2.57,.057,.206,white,lamps);
  block(bx,2.347,bz-.966,1.884,.044,.121,white,lamps);
  block(bx,2.377,bz-.997,2.051,.056,.21,ink);
  block(bx,1.323,bz-.883,.862,.127,.076,white,lamps);
  block(bx,1.47,bz-.857,1.683,.057,.12,cedar);
  block(bx,3.356,bz+1.308,4.03,1.096,.222,ink);
  sign('tickets',bx,3.371,bz+1.43,3.706,.809);
  for(let s of [-1,1]){
    block(bx,3.363+s*.516,bz+1.418,4.067,.063,.117,copper,steel);
    post(bx+s*1.924,3.482,bz+1.308,.08,1.423,copper);
    orb(bx+s*1.924,4.232,bz+1.308,.114);
    for(let i=0;i<24;i++)orb(bx-1.807+i*3.614/23,3.366+s*.451,bz+1.462,.033,lamps,white,true);
    rod([bx+s*1.697,2.88,bz-1.011],[bx+s*1.697,3.691,bz+1.231],.043,ink);
  }
  for(let i=0;i<19;i++){
    const u=bx+(i-9)*.198,tint=i%2?chalk:red;
    const b=[u,2.533,front+.889];
    const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(0,-.251,.729).normalize());
    place(unit,paint,tint,u,2.658,front+.525,.199,.049,.773,rot);
    block(u,2.449,front+.89,.199,.189,.052,tint);
    place(bulb,paint,tint,u,2.364,front+.89,.099,.073,.026,null,true);
    if(i===0||i===18)rod([u,2.32,front-.363],b,.027,copper);
  }
  // Raised loading deck. Its top is below the lowest cabin floor at y=1.07.
  collectingBooth=false
  block(0,.512,0,8.94,.758,3.7,ink);
  block(0,.885,0,8.98,.061,3.72,0x59666a,steel);
  for(let k of [-1,1]){
    block(0,.794,1.863*k,8.99,.094,.074,copper,steel);
    block(0,.921,1.527*k,8.87,.012,.09,0xf2c34e);
    for(let s of [-1,1]){
      const x=2.055*s;
      for(let i=0;i<4;i++){
        let height=.151*(i+1);
        const z=(2.789-.264*i)*k;
        block(x,.13+height*.5,z,2.017,height,.276,0x72523b);
        block(x,.144+height,z,2.069,.039,.291,0xbb916a);
        block(x,.158+height,z+.141*k,2.072,.031,.031,copper);
      }
      for(let xx of [x-1.05,x+1.05]){
        post(xx,1.288,1.717*k,.033,.843,copper);
        post(xx,.779,2.764*k,.034,1.02,copper);
        rod([xx,1.714,1.717*k],[xx,1.302,2.764*k],.034,copper);
      }
      for(let y of [1.364,1.766]){
        rod([s*3.154,y,k*1.695],[s*4.378,y,k*1.695],.037,sea);
      }
      post(s*4.357,1.357,1.698*k,.05,.967,ink);
      orb(s*4.357,1.852,k*1.698,.071,lamps);
    }
    for(let j=0;j<4;j++)block((j-1.5)*.322,.57,k*1.874,.216,.332,.029,0x576674,steel,true);
  }

  // Brass switchbacks and separate boarding and exit lanes.
  function rail(points,high=.988,strap=red){
    let prev;
    for(const [x,z] of points){
      post(x,.177,z,.132,.085,iron);
      post(x,.57,z,.034,.81,copper);
      post(x,.94,z,.059,.138,ink);
      orb(x,1.043,z,.07,steel,copper);
      if(prev){
        let mid=[(x+prev[0])*.5,high-.061,(z+prev[1])*.5];
        rod([prev[0],high,prev[1]],mid,.032,strap,paint);
        rod(mid,[x,high,z],.032,strap,paint);
      }
      prev=[x,z];
    }
  }
  rail([[-2.772,6.925],[-2.772,5.094],[-2.772,3.19],[-1.329,3.19]]);
  rail([[.101,7.1],[.101,5.091],[.101,3.116],[2.16,3.116],[4.37,3.116],[6.381,3.116],[6.381,5.129],[6.381,7.053]]);
  rail([[.101,5.287],[1.965,5.287],[3.589,5.287],[4.801,5.287]]);
  for(let sx of [-1,1]){
    rail(Array.from({length:9},(_,i)=>[sx*6.72,-4.581+i*.984]),.972,ink);
  }
  rail(Array.from({length:9},(_,i)=>[-6.707+1.676*i,-5.134]),.974,sea);
  for(let i of [-1,1]){
    let x=i===-1?-1.879:4.823,z=i===-1?6.94:7.041;
    post(x,.767,z,.056,1.29,copper);
    post(x,.183,z,.203,.091,ink);
    block(x,1.548,z,1.03,.497,.103,ink);
    sign(i===-1?'exit':'turn',x,1.551,z+.058,.965,.451);
    block(x,1.806,z,1.059,.043,.133,copper,steel);
  }
  // Street-side information case and enamel arrow.
  for(let side of [-1,1]){
    const x=side===-1?1.31:9.175,z=frontZ(x)-1.17;
    post(x,1.192,z,.077,2.162,ink);post(x,.222,z,.212,.17,copper);
    block(x,1.672,z,1.365,2.413,.212,ink,paint,false,.688);
    sign(side===1?'sunset':'schedule',x+Math.sin(.688)*.117,1.669,z+Math.cos(.688)*.117,1.215,2.263,.688);
    block(x,2.893,z,1.534,.095,.316,copper,steel,false,.688);
    block(x+Math.sin(.688)*.164,2.829,z+Math.cos(.688)*.164,1.239,.042,.1,white,lamps,false,.688);
  }
  const qx=8.88,qz=13.42;
  post(qx,1.294,qz,.07,2.427,ink);
  block(qx,2.472,qz,2.09,.786,.195,ink);
  sign('entry',qx,2.471,qz+.102,2.045,.732);
  for(let k of [-1,1])orb(qx+k*.924,2.934,qz,.093);
  // Waiting seats, striped mooring rings, and a rack of beach boards.
  function bench(x,z,facing){
    points.push({x:-447+C*x+S*z,z:27-S*x+C*z,kind:'sit',yaw:A+(facing>0?PI:0)})
    for(let s of [-1,1]){
      const a=x+s*.881;
      block(a,.356,z,.083,.451,.528,iron,steel);
      block(a,.69,z-.259*facing,.076,.823,.088,iron,steel);
      block(a,.72,z,.089,.069,.61,iron,steel);
      block(a,.648,z+.213*facing,.064,.179,.07,iron,steel);
    }
    for(let i=0;i<4;i++)block(x,.586,z+(i-1.5)*.137,2.19,.067,.12,0xb37749);
    for(let i=0;i<3;i++)block(x,.741+i*.133,z-.283*facing,2.19,.109,.069,0xb57948);
    obstacle(x,z,1.83,.68,.73);
  }
  for(let x of [-18.256,-14.84,14.987,18.424])bench(x,-6.451,1);
  bench(-16.089,6.527,-1);bench(13.446,6.471,-1);
  for(let x of [-19.21,18.833]){
    for(let k=0;k<24;k++){
      const point=a=>[x+.372*Math.cos(a),1.04+.372*Math.sin(a),-7.601];
      rod(point(k*TAU/24),point((k+1)*TAU/24),.086,k%6<2?chalk:0xe45821,paint,true);
    }
  }
  for(let i=0;i<4;i++){
    const x=-20.1+i*.653,z=6.988,h=1.826+i*.137,tint=[0xdb4e32,0xffcd63,0x128a95,0xf1804e][i];
    const tilt=new T.Quaternion().setFromEuler(new T.Euler(-.163,.1,-.11));
    place(bulb,paint,tint,x,h*.5+.217,z,.295,h*.5,.071,tilt,true);
    place(bulb,paint,chalk,x+.012,h*.5+.222,z+.012,.066,h*.5,.072,tilt,true);
    place(bulb,paint,ink,x+.021,h*.5+.226,z+.016,.016,h*.5,.073,tilt,true);
  }
  for(let s of [-1,1]){
    block(-19.128+s*1.49,.65,7,.109,1.13,.849,cedar,paint,true);
    block(-19.128,.645+s*.321,7+s*.244,3.07,.122,.11,sea,paint,true);
  }
  // Coastal grasses planted in low boxes at the rail ends.
  for(let [x,z] of [[-21.428,4.97],[-11.928,6.396],[15.86,6.397],[20.237,-4.86],[1.54,12.76],[9.19,9.968]]){
    block(x,.099,z,1.64,.218,.757,0x6d4a36);
    block(x,.438,z,1.726,.622,.857,0x8b6748);
    block(x,.765,z,1.802,.107,.928,0xae855a);
    block(x,.832,z,1.62,.036,.784,0x513b2d);
    for(let dx of [-.629,.629])block(x+dx,.482,z,.049,.56,.879,iron,steel,true);
    for(let j=0;j<38;j++){
      const p=[x+dice()*1.21-.605,.804,z+dice()*.538-.269];
      const end=new T.Vector3((dice()-.5)*.735,.21+dice()*.59,(dice()-.5)*.781);
      const length=end.length(),at=end.clone().multiplyScalar(.49).add(new T.Vector3().fromArray(p));
      const q=new T.Quaternion().setFromUnitVectors(up,end.normalize());
      place(unit,paint,[0x8ca047,0x687c38,0x355e32,0x739348][j%4],at.x,at.y,at.z,.064,length,.028,q,true);
    }
  }
  const signage=new T.BufferGeometry();
  signage.setAttribute('position',new T.Float32BufferAttribute(signP,3));
  signage.setAttribute('uv',new T.Float32BufferAttribute(signUV,2));
  signage.setIndex(signI);signage.computeVertexNormals();
  const placards=new T.Mesh(signage,ads);placards.receiveShadow=true;base.add(placards);
  for(let {shape,material,near,items} of matrixGroups){
    const mesh=new T.InstancedMesh(shape,material,items.length);
    items.forEach(([transform,tint],i)=>{mesh.setMatrixAt(i,transform);mesh.setColorAt(i,tint)});
    if(material===glass)items.forEach(([m],i)=>{
      let [x,y,z]=m.elements.slice(12)
      panes.push({id:'ticket-'+i,center:new T.Vector3(-447+C*x+S*z,y,27-S*x+C*z),normal:new T.Vector3(S,0,C),width:m.elements[0],height:m.elements[5],
      shatter(){mesh.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true}})
    })
    mesh.castShadow=material!==glass&&material!==lamps&&shape!==bulb;
    mesh.receiveShadow=material!==lamps;
    mesh.computeBoundingSphere();
    (near?detail:base).add(mesh);
  }
  matrixGroups.length=0;
  // Warm pools are stamped into the HDR buffer without per-pixel point lights.
  const shade=document.createElement('canvas');shade.width=shade.height=128;
  const c=shade.getContext('2d'),glow=c.createRadialGradient(64,64,0,64,64,64);
  glow.addColorStop(0,'rgba(255,204,124,.8)');glow.addColorStop(.48,'rgba(255,151,47,.29)');glow.addColorStop(1,'rgba(253,130,32,0)');
  c.fillStyle=glow;c.fillRect(0,0,128,128);
  const falloff=new T.CanvasTexture(shade);falloff.colorSpace=T.SRGBColorSpace;
  const glowMat=new T.MeshBasicMaterial({map:falloff,color:0xffdfb0,blending:T.AdditiveBlending,transparent:true,opacity:0,depthWrite:false});
  const lights=[[3.4,2.87,2.14],[-3.4,2.87,2.14],[-17.56,6.751,3.2],[-10.432,6.749,3.4],[-5.55,7.14,4.25],[1.7,7.6,3.1],[8.6,8.9,3.3],[3.27,17.47,3.1],[2.985,25.71,3.3],[7.27,21.422,3.08],[7.032,12.531,3.76],[-18.246,-6.74,3.99],[18.45,-6.742,3.4]];
  const spills=new T.InstancedMesh(new T.PlaneGeometry(),glowMat,lights.length);
  lights.forEach(([x,z,r],i)=>{
    temp.position.set(x,.143,z);
    temp.rotation.set(-PI*.5,0,0);temp.scale.set(r*1.31,r,1);temp.updateMatrix();spills.setMatrixAt(i,temp.matrix);
  });
  base.add(spills);
  function update(x,z,t,night,wet,preset){
    const range=Math.hypot(x+447,z-27);
    base.visible=range<[222,283,354][preset];if(!base.visible)return;
    detail.visible=range<[59,84,112][preset];
    spills.visible=night>.01&&detail.visible;
    lamps.emissiveIntensity=.11+night*3.31;
    ads.emissiveIntensity=.064+night*.891;
    board.roughness=.77-.43*wet;paint.roughness=.62-.19*wet;
    glowMat.opacity=night*(.23+.13*wet);
  }
  return {boxes,booth,update,panes,points};
}
