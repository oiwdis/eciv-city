import {lands} from './atlas.js'
import {districtStream} from './district-stream.js'
import {buildRegion} from './region.js'
import {fixtures} from './fixtures.js'
import {makeFabric} from './fabric.js'
import {onPier} from './wheel.js'
import {makePalms} from './palms.js'
// ECIV CITY — street atlas, modular architecture and coastal scenery.
import * as T from './three.module.min.js';

const PI=Math.PI, TAU=2*PI;
let seed=724911;
function roll(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
const pick=a=>a[Math.floor(roll()*a.length)], range=(a,b)=>a+roll()*(b-a);
const signs=['MARIS','SUPPLY','VELA','NEW HUE','CITY PATROL','CLINIC','PICONA','LUMEAH','TIDEWARD','CALORA','AZUREN','RIVASTE','SOLAYA','PEARLDAY','MIRALO','CITRELL','DOCK 06','ECIV CITY','SUNDUST','SALTROW','VISTOYA','PALM CUT'];
const signsBg=['#186774','#cb533d','#762f53','#81499d','#22475d','#129089','#ef6540','#216670','#282e49','#ad3154','#1b7086','#784471','#bf503a','#4f8b7c','#196060','#de6a4b','#2b4146','#0f6d73','#d04836','#385557','#226453','#346286'];
function makeAtlas(){
  // Padded cells are wrapped in the material, so a single draw can cover a block.
  const a=document.createElement('canvas'); a.width=a.height=2048;
  const c=a.getContext('2d');
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  function tile(i,fun){
    c.save(); c.translate(i%8*256+4,Math.floor(i/8)*256+4); c.scale(248/256,248/256);
    rect(-5,-5,266,266,'#fff'); fun(); c.restore();
    const a0=i%8*256+4,b0=Math.floor(i/8)*256+4;
    for(let j of [0,1]){
      c.drawImage(a,a0+j*247,b0,1,248,a0-4+252*j,b0,4,248);
      c.drawImage(a,a0-4,b0+j*247,256,1,a0-4,b0-4+252*j,256,4);
    }
  }
  function grain(n,alpha){
    c.globalAlpha=alpha;
    for(let k=0;k<n;k++) rect(roll()*256,roll()*256,range(.4,2.5),range(.4,1.6),roll()>.45?'#000':'#fff');
    c.globalAlpha=1;
  }
  function grad(x,y,w,h,col1,col2){
    const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,col1);g.addColorStop(1,col2);rect(x,y,w,h,g);
  }
  function lettering(s,size,color='#f8f5dd',x=128,y=128){
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
    c.font='900 '+size+'px sans-serif';c.fillText(s,x,y,227);
  }
  tile(0,()=>{});
  tile(1,()=>{rect(-4,-4,264,264,'#696863');grain(46000,.083)});
  tile(2,()=>{rect(-4,-4,264,264,'#c7bfb1');grain(17000,.13);
    for(const i of [0,128]){rect(i,0,2,256,'#948c81');rect(0,i,256,2,'#948c81');rect(i+2,0,1,256,'#e6dac5')}
  });
  tile(3,()=>{rect(-4,-4,264,264,'#edd2a1');grain(44000,.11)});
  tile(4,()=>{rect(-4,-4,264,264,'#74924d');grain(34000,.22)});
  tile(5,()=>{for(let i=0;i<16;i++){rect(0,i*16,256,16,pick(['#af8160','#c09675','#aa7c5b']));rect(0,i*16,256,1.6,'#67513f');rect(180,i*16,1,16,'#705747')}grain(9000,.12)});
  for(let k=6;k<=10;k++) tile(k,()=>{
    const nx=k<9?4:2,ny=k<9?4:2,w=256/nx,h=256/ny,margin=k<9?3:16;
    rect(-4,-4,264,264,k===8?'#4b6472':'#f2f0e9');
    for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){
      const x=i*w,y=j*h;
      rect(x,y,w,h,k===7?'#53636b':k===8?'#375866':'#ebe7e0');
      if(k>=9)rect(x+margin-5,y+margin-5,w-2*margin+10,h-2*margin+12,'#b7a98f');
      rect(x+margin,y+margin,w-2*margin,h-2*margin,'#162a38');
      const top=k===6?'#7fa0ae':k===7?'#98bac8':k===8?'#679ea9':'#628797';
      const dh=h-margin*2-4;
      grad(x+margin+2,y+margin+2,w-margin*2-4,dh,top,k===7?'#375568':'#253b47');
      if(roll()<.3)rect(x+margin,y+margin,w-margin*2,dh*range(.25,.95),'rgba(17,32,52,.43)');
      if(k!==8)rect(x+w/2,y+margin,2,h-2*margin,'#bccad0');
      if(k>8){rect(x+margin-4,y+h-margin,w-margin*2+8,6,'#fffcf5');rect(x+margin,y+margin,5,dh,'#d0b590')}
      if(k===10)rect(x,y+h-10,w,10,'#a49480');
    }
    grain(1400,.05);
  });
  tile(11,()=>{
    grad(-4,-4,264,264,'#698899','#172c36');
    for(let i=0;i<4;i++){const x=i*64;
      rect(x+5,55,26,159,'rgba(10,29,31,.3)');
      rect(x,0,5,256,'#c9c1ad');rect(x+2,0,1,256,'#fff');
      rect(x+6,195,57,2,pick(['#486578','#35506a','#2e586e']));
      rect(x+19,22,32,2,'#f1ffef');
    }
    rect(0,43,256,6,'#ccc5b8');rect(0,228,256,28,'#8d8c84');
  });
  tile(12,()=>{for(let i=0;i<32;i++)grad(0,i*8,256,8,'#f7f5ed','#a8a599')});
  tile(13,()=>{rect(-4,-4,264,264,'#fff');for(let i=0;i<8;i++)rect(i*32,0,16,256,'#cb4934')});
  tile(14,()=>{rect(-4,-4,264,264,'#eabb4a');for(let i=-8;i<16;i++){c.beginPath();c.moveTo(i*40,0);c.lineTo(i*40+20,0);c.lineTo(i*40+276,256);c.lineTo(i*40+256,256);c.fillStyle='#332f2e';c.fill()}});
  tile(15,()=>{for(let i=0;i<16;i++){rect(i*16,0,16,256,'#e6e6e6');rect(i*16+5,0,3,256,'#acacac');rect(i*16+8,0,3,256,'#fff')}});
  for(let k=0;k<signs.length;k++)tile(20+k,()=>{
    const style=(k*13+1)%5
    rect(-4,-4,264,264,signsBg[k])
    if(style===1||style===3){
      rect(3,9,250,238,'#ffebc2');rect(6,16,244,224,signsBg[k])
    }
    if(style===2){
      rect(0,0,256,256,'#e6ddca')
      rect(0,18,256,8,signsBg[k]);rect(0,230,256,8,signsBg[k])
    }
    if(!style||style===4){
      rect(0,205,256,4,'#d9a35b');rect(0,212,256,3,'#d9a35b')
    }
    c.fillStyle=style===2?signsBg[k]:'#f7ebd6'
    c.textAlign='center';c.textBaseline='middle'
    c.font=['italic 700 141px serif','900 163px sans-serif','900 157px sans-serif','bold 133px serif','600 129px sans-serif'][style]
    c.fillText(style===4?signs[k].split('').join(' '):signs[k],128,style===0||style===4?111:128,222)
  });
  tile(42,()=>{rect(-4,-4,264,264,'#1d645e');rect(4,8,248,240,'#faf9e2');rect(6,12,244,232,'#1d645e');lettering('ECIV  •  COAST',68,'#f1f5de',128,68);lettering('↑  NORTH     →  CENTRE',57,'#f1f5de',128,176)});
  tile(43,()=>{rect(-4,-4,264,264,'#233e44');lettering('06',200,'#ffe9bf')});
  tile(44,()=>{rect(-4,-4,264,264,'#c58b62');for(let i=0;i<12;i++) {grad(0,i*22,256,22,'#a3593c','#d98764');rect(i%2*12,i*22,2,22,'#965436')}grain(13000,.17)});
  tile(45,()=>{rect(-4,-4,264,264,'#dba358');lettering('↑',220,'#252833')});
  tile(46,()=>{
    rect(-4,-4,264,264,'#43443e');
    for(let i=0;i<16;i++){
      rect(0,16*i,256,6,'#77756e');rect(16*i,0,5,256,'#64615b');
    }
    for(let r of [82,111,121]){
      c.strokeStyle='#292e2e';c.lineWidth=7;c.beginPath();c.arc(128,128,r,0,TAU);c.stroke();
    }
    rect(41,100,174,56,'#464641');lettering('E  •  C',38,'#a7a393');
    grain(8300,.28);
  });
  tile(47,()=>{
    rect(-4,-4,264,264,'#ddd8c9');
    rect(0,0,256,32,'#1c2f3a');rect(0,226,256,31,'#1c2f3a');
    lettering('COASTWAY',28,'#1c2f3a',128,64);lettering('60',123,'#1c2f3a',128,151);
  });
  tile(48,()=>{
    rect(-4,-4,264,264,'#586669');rect(8,7,240,242,'#d4d3be');
    for(let i=0;i<19;i++)grad(14,i*12+14,228,12,'#f1f1dc','#536269');
    grain(3400,.15);
  });
  tile(49,()=>{
    rect(-4,-4,264,264,'#1c554b');lettering('SUNWASH',132);
  });
  tile(53,()=>{
    rect(-4,-4,264,264,'#eee4cd')
    for(let j=0;j<6;j++){
      const x=j*256/6
      rect(x,0,20.8,256,'#677672')
      rect(x+22,0,1,256,'#808479')
      rect(x+41,0,1,256,'#808479')
    }
    for(let y=10;y<256;y+=15)rect(0,y,256,1,'rgba(86,73,61,.16)')
  })
  tile(54,()=>rect(-4,-4,264,264,'#f4e4bf'));
  for(let n=0;n<7;n++)tile(55+n,()=>{
    const letters=['MARIS','SUPPLY','VELA','HUE','PATROL','CLINIC','CALORA'][n];
    const fill=signsBg[n];
    rect(-4,-4,264,264,fill);rect(12,4,232,247,'#f7d3a2');rect(17,7,222,241,fill);
    c.save();c.scale(3.25,1);
    for(let i=0;i<letters.length;i++)lettering(letters[i],Math.min(49,206/letters.length),'#fff1d3',39,13+(i+.5)*229/letters.length);
    c.restore();
  });
  tile(62,()=>{
    rect(-4,-4,264,264,'#15343e');
    c.beginPath();c.arc(128,102,84,0,TAU);c.fillStyle='#f59d55';c.fill();
    for(let j=0;j<4;j++){
      c.beginPath();c.moveTo(0,120+j*17);
      c.bezierCurveTo(70,98+j*17,148,147+j*17,256,117+j*17);
      c.lineTo(256,260);c.lineTo(0,260);c.closePath();
      c.fillStyle='#15343e';c.fill();c.strokeStyle='#e6d7a5';c.lineWidth=5;c.stroke();
    }
    lettering('ECIV',39,'#fff3dc',128,218);
  });
  tile(63,()=>{
    rect(-4,-4,264,264,'#e3e2da');rect(4,4,248,248,'#008477');
    rect(88,30,80,196,'#faf4e9');rect(30,88,196,80,'#faf4e9');
  });

  tile(16,()=>{
    rect(-3,-3,262,262,'#165943');rect(3,7,250,242,'#faf9e4');rect(5,12,246,232,'#175442')
    lettering('E A S T    0 2',37,'#bbd8cc',128,44)
    lettering('GANTRY',63,'#fff4da',128,115);lettering('↑    HARBOR',50,'#f5f5de',128,194)
  })
  tile(17,()=>{
    rect(-3,-3,262,262,'#21566b');rect(3,7,250,242,'#d2d9d6');rect(5,12,246,232,'#204b62')
    rect(6,12,245,57,'#e3ad41');lettering('EXIT   07',49,'#0e2230',128,39)
    lettering('CITRINE',64,'#fff4da',128,121);lettering('HEIGHTS   ↗',48,'#fff4da',128,193)
  })
  tile(18,()=>{
    rect(-3,-3,262,262,'#171e25');lettering('COASTWAY',40,'#fff2ce',128,44)
    for(let x=0;x<4;x++){rect(16+58*x,91,45,5,'#d8912a');rect(16+58*x,224,45,5,'#d8912a')}
    lettering('›   ›   ›',86,'#ffc14b',128,159)
  })
  // An original hand-lettered harbor mural and two weathered event flyers.
  tile(50,()=>{
    rect(-4,-4,264,264,'#9d8978')
    c.lineJoin=c.lineCap='round'
    for(const [w,color] of [[21,'#34333a'],[13,'#c3ddd5'],[3,'#eab344']]){
      c.strokeStyle=color;c.lineWidth=w;c.beginPath()
      c.moveTo(23,185);c.bezierCurveTo(74,-126,106,98,42,142)
      c.lineTo(161,77);c.lineTo(69,187);c.lineTo(216,106)
      c.bezierCurveTo(137,242,194,178,231,120);c.stroke()
    }
    for(let j=0;j<28;j++)rect(45+(j*91)%146,173-j%7,1,8+(j*23)%48,'#2c292952')
  })
  for(let j=0;j<2;j++)tile(51+j,()=>{
    rect(-4,-4,264,264,j?'#ceb670':'#1e6658')
    lettering(j?'PIER':'LATE',79,'#fdf1cf',128,62)
    lettering(j?'CLUB':'SHOW',65,'#fff5ec',128,127)
    lettering(j?'SAT    19:00':'HALL   04',33,'#f0e9d0',128,196)
    rect(21,215,216,6,'#fae5b3')
  })
  const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4; return t;
}
// Interior backs, side walls, ceiling and floor. The room shader intersects
// a separate unit box behind each window and projects its visible wall here.
function interiors(){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=1024;
  const c=sheet.getContext('2d'),tones=['#8b614b','#e4bf8a','#577675','#543c39','#aba691','#7c5542','#bb7147','#516079'];
  let local=42851;
  const rand=()=>((local=(Math.imul(local,1664525)+1013904223)>>>0)/4294967296);
  const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const fade=(x,y,w,h,a,b)=>{
    let g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,a);g.addColorStop(1,b);fill(x,y,w,h,g);
  }
  function picture(x,y,w,h){
    fill(x-3,y-2,w+6,h+7,'#3c302a');fill(x,y,w,h,'#eee2c8');
    fill(x+3,y+3,w-6,h-6,tones[Math.floor(rand()*8)]);
    for(let k=0;k<8;k++)fill(x+w*.14+rand()*w*.51,y+h*.13+rand()*h*.59,w*rand()*.23,h*rand()*.12,tones[k]);
  }
  function shelf(x,y,w,h,n,glass){
    fill(x,y,w,h,'#493932');fill(x+4,y+4,w-8,h-8,'#302d2b');
    for(let row=1;row<=n;row++){
      let py=y+h*row/n;
      for(let px=x+6;px<x+w-11;){
        let bw=glass?9:3+rand()*7,bh=(.36+rand()*.45)*h/n;
        fill(px,py-bh,bw,bh-3,tones[Math.floor(rand()*8)]);
        if(glass)fill(px+bw*.33,py-bh-6,bw*.4,6,'#617967');
        fill(px+1,py-bh*.8,bw-2,bh*.29,glass?'#dcd5bc':'#decaba73');
        px+=bw+rand()*2;
      }
      fill(x+2,py-3,w-4,3,'#7d5a42');
    }
  }
  function sofa(x,y,w,h){
    fill(x,y,w,h,'#685749');fill(x+4,y+6,w-8,h*.58,'#a08a77');
    fill(x+6,y+h*.62,w-12,h*.16,'#c0aa93');
    for(let s=0;s<3;s++){
      fill(x+7+s*(w-12)/3,y+7,(w-18)/3,h*.46,'#bcaa91');
      fill(x+7+s*(w-12)/3,y+h*.65,(w-18)/3,h*.1,'#d9c3a8');
    }
    for(let dx of [0,w-13])fill(x+dx,y+16,13,h-16,'#8d785e');
  }
  for(let t=0;t<16;t++){
    c.save();
    c.translate((t%4)*256+3,Math.floor(t/4)*256+3);c.scale(250/256,250/256);
    c.beginPath();c.rect(-4,-4,264,264);c.clip();
    fade(-4,-4,264,264,'#f1dfc4','#958675');
    fill(-4,235,264,21,'#5a4636');
    if(t===0||t===1){
      picture(62,43,117,76);sofa(26,155,197,76);
      fill(230,124,4,109,'#6b4b2d');fade(211,87,41,42,'#fff2d4','#efd7af');
      if(t===1)for(let x=0;x<256;x+=19)fill(x,0,4,256,'rgba(40,32,26,.3)');
    }else if(t===2||t===3){
      shelf(7,14,102,218,5,false);picture(142,48,83,67);
      fill(121,167,120,69,'#805b41');fill(114,163,135,6,'#aa835d');
      fill(155,108,63,45,'#36383b');fill(157,111,59,39,'#567880');fill(185,151,4,14,'#3d3833');
      if(t===3)fill(8,2,244,248,'rgba(31,52,65,.39)');
    }else if(t===4||t===5){
      shelf(5,40,246,137,4,true);fill(2,180,253,59,'#835c4a');
      for(let x=4;x<254;x+=26)fill(x,182,2,54,'#594135');
      fill(0,175,256,9,'#422e24');fill(0,173,256,3,'#cab899');
      for(let x=30;x<254;x+=70){
        fill(x,0,2,64,'#3a3228');fade(x-17,55,36,15,'#a17741','#faedbf');fill(x-13,70,28,4,'#fffbe0');
      }
    }else if(t===6||t===7){
      for(let i=0;i<3;i++)shelf(5+i*84,36,80,201,5,false);
      for(let i=0;i<2;i++)picture(14+i*112,10,94,18);
    }else if(t===9){
      // Paper behind the coin-box glass, including ruled columns and skyline.
      fill(-4,-4,264,264,'#e5dec7');fill(5,9,246,49,'#142830');
      c.textAlign='center';c.textBaseline='middle';c.font='900 35px serif';c.fillStyle='#f7efcf';c.fillText('ECIV PRESS',128,35,230);
      c.font='bold 17px sans-serif';c.fillStyle='#333333';c.fillText('THE COAST AT DAWN',128,75,230);
      fade(9,91,158,86,'#dd9167','#517689');
      for(let j=0;j<12;j++){const h=rand()*51;fill(9+j*13,177-h,14,h,'#264958')}
      for(let k=0;k<3;k++)for(let j=k===2?0:16;j<27;j++)fill(9+k*82,92+j*5.4,64+rand()*12,2,'#827967');
      fill(9,182,157,2,'#4c4a3f');
    }else if(t===11){
      fill(-4,-4,264,264,'#e8e0c9');fill(0,0,256,36,'#1e5963');
      c.textAlign='center';c.textBaseline='middle';c.font='bold 23px sans-serif';c.fillStyle='#fff3cd';c.fillText('ECIV TRANSIT',128,19,228);
      for(let x=8;x<248;x+=12)for(let y=46;y<183;y+=12)fill(x,y,10,10,rand()<.89?'#bebfb1':'#8da281');
      for(let k=0;k<3;k++){
        c.strokeStyle=['#cf563c','#28788c','#ac8130'][k];c.lineWidth=4;c.beginPath();
        c.moveTo(34+32*k,43);c.lineTo(34+32*k,75+21*k);c.lineTo(170+k*18,75+21*k);c.lineTo(170+k*18,177);c.stroke();
        fill(31+32*k,72+21*k,7,7,'#fff5df');
      }
      for(let k=0;k<4;k++)for(let j=0;j<7;j++)fill(9+k*61,194+j*7,39+rand()*13,3,'#716f64');
    }else if(t===8){
      picture(32,42,54,83);picture(110,43,54,83);
      fill(181,29,67,210,'#4f3c32');fill(186,33,58,198,'#775a45');fill(191,126,9,6,'#f9ce83');
    }else if(t===10||t===11){
      shelf(6,14,241,221,6,t===10);
    }else if(t===12){
      fill(-4,-4,264,264,'#988e7d');
      for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32)fill(x,y,31,31,'#aea291');
    }else if(t===13){
      fill(-4,-4,264,264,'#604b36');
      for(let x=0;x<256;x+=13)for(let y=-55+rand()*30;y<256;y+=68)fill(x,y,12,67,tones[Math.floor(rand()*4)]);
    }else{
      fill(-4,-4,264,264,'#9e9481');
      for(let x=0;x<256;x+=64)for(let y=0;y<256;y+=64)fill(x,y,63,63,'#d9cdb7');
      for(let x of [48,191]){fill(x-14,42,28,166,'#868275');fill(x-12,44,24,162,'#fffdea')}
    }
    for(let k=0;k<1300;k++)fill(256*rand(),256*rand(),1,1,'rgba(28,16,7,.1)');
    const shade=c.createRadialGradient(120,97,55,128,108,183);
    shade.addColorStop(0,'rgba(18,14,13,0)');shade.addColorStop(.82,'rgba(18,14,13,.29)');shade.addColorStop(1,'rgba(18,14,13,.52)');fill(-4,-4,264,264,shade);
    c.restore();
  }
  const result=new T.CanvasTexture(sheet);result.colorSpace=T.SRGBColorSpace;return result;
}

function streetMaterial(uniforms,scans){
  const m=new T.MeshStandardMaterial({map:makeAtlas(),roughness:.79});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader='varying vec3 cityOut; flat varying vec2 glassIndex; attribute float panelStart,wallAge; varying vec2 buildingKey; varying vec3 facadeSize; attribute vec4 cityTile; varying vec4 cityUV; varying vec3 cityPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 rep=vec2(abs(normal.x)>.5?cityTile.w:cityTile.y,abs(normal.y)>.5?cityTile.w:cityTile.z);
      float id=cityTile.x;
      if(abs(normal.y)>.5 && id>=6. && id<=11.)id=0.;
      if((id>=16.&&id<=18.)||(id>=20.&&id<=43.)||(id>=55.&&id<=63.)||id==49.||id==47.){
        float width=length(instanceMatrix[0].xyz),depth=length(instanceMatrix[2].xyz);
        if(abs(normal.y)>.5||(abs(normal.z)>.5&&depth>width)||(abs(normal.x)>.5&&width>depth))id=0.;
      }
      float mul=id==64.?1.:id>=9.&&id<11.?2.:4.;
      float ny=(id==11.||id==64.)?1.:ceil(cityTile.z*mul);
      float nx=cityTile.y*mul,nz=cityTile.w*mul;
      float off=normal.x>.5?0.:normal.x<-.5?nz:normal.z>.5?2.*nz:2.*nz+nx;
      glassIndex=vec2(panelStart+off*ny,abs(normal.x)>.5?nz:nx);
      cityOut=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
      buildingKey=floor(instanceMatrix[3].xz);
      facadeSize=vec3(length(instanceMatrix[abs(normal.x)>.5?2:0].xyz),length(instanceMatrix[1].xyz),wallAge);
      cityUV=vec4(uv*rep,id,position.y+.5);
      cityPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    `);
    s.fragmentShader=(scans.header||'')+'\nvarying vec3 cityOut; varying vec2 buildingKey; varying vec3 facadeSize; uniform sampler2D roomAtlas,paneMask; flat varying vec2 glassIndex; uniform vec4 opened; uniform vec2 band; varying vec4 cityUV; varying vec3 cityPos; uniform float night,wet,now,rainfall; uniform sampler2D grainTex;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      float id=floor(cityUV.z+.5);
      if(cityPos.y>band.x&&cityPos.y<band.y&&all(lessThan(abs(cityPos.xz-opened.xy),opened.zw)))discard;
      float damageCode=0.;
      if(id==64.||(id>=6.&&id<=11.)){
        vec2 cell=floor(cityUV.xy*(id==64.?vec2(0.):id==11.?vec2(4.,1.):id<9.?vec2(4.):vec2(2.)));
        int slot=int(glassIndex.x+cell.y*glassIndex.y+cell.x+.5);
        damageCode=texelFetch(paneMask,ivec2(slot%1024,slot/1024),0).r;
        if(id==64.&&damageCode>.5)discard;
      }
      vec2 surface=cityPos.xz+vec2(.25,1.)*cityPos.y;
      vec4 speck=texture2D(grainTex,surface*.31);
      vec4 wear=texture2D(grainTex,surface*.054);
      vec2 g=mod(cityPos.xz+50.,100.)-50.;
      float puddle=wet*smoothstep(.46,.68,wear.r+.18*(speck.r-.5));
      float glossy=0.;
      vec2 offset=vec2(mod(id,8.),7.-floor(id/8.));
      vec2 tc=fract(cityUV.xy);
      vec2 baseUV=(offset+0.016+tc*.968)*.125;
      vec4 paint=textureGrad(map,baseUV,dFdx(cityUV.xy)*.121,dFdy(cityUV.xy)*.121);
      vec3 eye=normalize(cameraPosition-cityPos);
      bool glassSurface=false;
      if(id>=6. && id<=11.){
        vec2 roomCount=id==11.?vec2(4.,1.):vec2(id<9.?4.:2.);
        vec2 room=floor(cityUV.xy*(id==11.?vec2(1.):roomCount));
        vec2 pane=fract(cityUV.xy*roomCount);
        vec2 roomKey=room+floor(buildingKey+.5);
        float lamp=fract(sin(dot(roomKey,vec2(123.3,427.1))+4.61*facadeSize.z)*437.34);
        float style=floor(fract(lamp*8.13)*4.);
        bool storeBay=id==11.&&facadeSize.y>2.66;
        if(storeBay&&style==3.)style=lamp>.62?1.:0.;
        vec3 tangent=vec3(cityOut.z,0.,-cityOut.x);
        float gaze=max(.017,dot(eye,cityOut));
        vec2 span=id==11.?vec2(.92,.68):id>=9.?vec2(.694,.692):vec2(.852,.86);
        vec2 centered=vec2(id==11.?.534:.5,id==11.?.464:.5);
        vec2 aperture=(pane-centered)/span+.5;
        float edge=min(min(aperture.x,1.-aperture.x),min(aperture.y,1.-aperture.y));
        glassSurface=edge>=.0;
        if(glassSurface){
          // A box intersection keeps each mapped wall stationary while the
          // viewer moves past the opening. Interior partitions follow the bays.
          float nearRoom=1.-smoothstep(56.,126.,length(cameraPosition-cityPos));
          vec3 interior=vec3(.14,.17,.19)*(.6+.5*lamp);
          if(nearRoom>.001){
            if(id==11.)aperture.x=fract(cityUV.x);
            vec2 run=vec2(-dot(eye,tangent),-eye.y)*vec2(id==11.?.63:.86,.88)/gaze;
            vec2 walls=(step(vec2(0.),run)-aperture)/(run+mix(vec2(-.0001),vec2(.0001),step(vec2(0.),run)));
            float reach=min(1.,min(walls.x,walls.y));
            vec2 hit=aperture+reach*run;
            float plane=style+(storeBay?4.:0.);
            if(reach<1.){
              if(walls.x<walls.y){
                hit.x=run.x>0.?1.-reach:reach;
                plane=8.+(storeBay&&style>1.?2.:0.);
              }else{
                hit.y=run.y>0.?1.-reach:reach;
                plane=(run.y>0.?14.:12.)+mod(style,2.);
              }
            }
            vec2 wallUV=(vec2(mod(plane,4.),3.-floor(.25*plane))+.015+.97*clamp(hit,0.,1.))*.25;
            float roomLOD=clamp(log2(max(1.,.107*length(cameraPosition-cityPos)/max(.18,gaze))),0.,5.);
            vec3 roomTexel=textureLod(roomAtlas,wallUV,roomLOD).rgb;
            interior=mix(interior,roomTexel*(.72+.2*lamp),nearRoom);
          }
          float drape=step(.69,lamp)*smoothstep(.27,.36,abs(aperture.x-.5)+.17*(lamp-.81));
          vec3 linen=vec3(.63,.558,.452)*(.74+.19*cos(95.*aperture.x))*(.83+.17*aperture.y);
          interior=mix(interior,linen,drape*.87);
          float blinds=step(lamp,.46)*step(.11+lamp*1.55,aperture.y)*(.76+.12*cos(aperture.y*149.));
          interior=mix(interior,vec3(.31,.275,.24),blinds);
          vec3 reflected=reflect(-eye,cityOut);
          float fresnel=.04+.96*pow(1.-min(gaze,1.),5.);
          vec3 sky=mix(vec3(.11,.177,.228),vec3(.41,.66,.81),smoothstep(-.03,.52,reflected.y));
          vec3 mirrored=mix(vec3(.093,.11,.127),sky,smoothstep(-.076,.03,reflected.y));
          // The distant reflected block is outside screen-space reflections.
          // Map a virtual parallel facade, except on ocean-facing elevations.
          if(cityPos.x> -385. && nearRoom>.02 && gaze>.13){
            vec3 other=cityPos+27.*reflected/gaze;
            if(other.y>0.&&other.y<33.){
              vec2 across=vec2(dot(other,tangent),other.y)/13.5;
              vec2 aUV=(vec2(7.,7.)+.018+.964*fract(across))*.125;
              mirrored=mix(mirrored,textureLod(map,aUV,2.6).rgb,.64*nearRoom);
            }
          }
          vec3 glassTint=mix(vec3(.47,.65,.68),vec3(.66,.78,.83),lamp);
          glassTint*=mix(vec3(.86,1.05,1.11),vec3(1.08,.94,.89),facadeSize.z);
          mirrored*=mix(vec3(.85,1.,1.08),vec3(1.04,.96,.88),facadeSize.z);
          float mirrorBias=id<9.?.47:id==11.?.29:.25;
          vec3 body=interior*glassTint*((id<9.?.24:.5)+.21*lamp);
          float shine=(mirrorBias+fresnel*.43)*(.9+.12*speck.r);
          paint.rgb=mix(body,mirrored,shine)*(.78+.22*smoothstep(0.,.075,edge));
          paint.rgb*=1.-(.05+.22*facadeSize.z)*smoothstep(.54,.93,wear.r);
          float lit=step(.2,mod(damageCode,.502));
          if(damageCode>.5){lit*=.46;paint.rgb=interior*.185;}
          vec3 bulb=mix(vec3(1.,.63,.29),vec3(.64,.82,1.),step(.86,lamp));
          totalEmissiveRadiance+=night*lit*bulb*(.077+interior*(.79+1.12*lamp))*(1.-.69*blinds);
          totalEmissiveRadiance+=(1.-night)*.087*paint.rgb;
        }else{
          vec2 rainUV=vec2(dot(cityPos,tangent)*.78,cityPos.y*.058);
          float streaks=texture2D(grainTex,rainUV).r;
          float sill=1.-smoothstep(0.,.166,abs(pane.y-.86));
          paint.rgb*=1.-(.08+.39*facadeSize.z+.23*sill)*smoothstep(.49,.9,streaks);
        }
        paint.rgb*=.76+.24*cityUV.w;
        if(night>.01)totalEmissiveRadiance+=night*vec3(.012,.026,.047)*paint.rgb;
      }
      if((id>=16.&&id<=18.)||(id>=20.&&id<=43.)||(id>=55.&&id<=63.))totalEmissiveRadiance+=night*paint.rgb*(id>=55.?2.4:1.5);
      // Atlas slots 50–52 are printed paper and a mural. The mast lights
      // are shaded separately and must not replace these tiles at night.
      if(id>=50.&&id<54.)paint.rgb*=.64+.47*wear.r+.12*speck.r;
      if(id==54.)totalEmissiveRadiance+=night*vec3(3.7,2.76,1.82)*(cityPos.z>411.?4.:1.);
      if(night>.01&&cityPos.z>411.){
       float crane=abs(min(abs(cityPos.x-132.),min(abs(cityPos.x+75.),abs(cityPos.x-324.)))-6.);
       float pool=exp(-.022*crane*crane-.032*pow(abs(cityPos.y-21.),2.));
       totalEmissiveRadiance+=night*diffuseColor.rgb*paint.rgb*pool*vec3(.31,.17,.082);
      }
      if(id==65.||id==66.){
        vec2 uvPaper=vec2(id==65.?1.:3.,1.)+.016+.968*fract(cityUV.xy);
        paint.rgb=texture2D(roomAtlas,uvPaper*.25).rgb;
        totalEmissiveRadiance+=paint.rgb*night*(id==65.?.068:.41);
      }
      if(id==64.){
        float edgeGlow=.13+.45*pow(max(0.,1.-abs(dot(eye,cityOut))),3.);
        paint.rgb=vec3(.56,.73,.79)*(.49+.39*cityUV.w)+edgeGlow;
      }
      if(id==1.||id==2.){
        // Irregular asphalt depressions hold water longer than the raised wheel tracks.
        float poolDepth=smoothstep(.37,.59,wear.r+.21*speck.r-.06);
        float slick=clamp(wet*.33+.49*puddle+.43*poolDepth*smoothstep(.04,.63,wet),0.,1.)*(id==1.?1.:.50);
        glossy=slick;
        float wav=sin(cityPos.x*4.+cityPos.z*3.)*.08;
        float glint=pow(1.-abs(eye.y),5.)*(.9+wav);
        paint.rgb*=1.-slick*.75;
        vec3 refl=vec3(.17,.23,.28)*(1.-.86*night);
        vec2 projectLamp=cityPos.xz-7.2*eye.xz/max(.048,eye.y);
        vec2 axis=mod(projectLamp+50.,100.)-50.;
        vec2 A=abs(axis)-vec2(6.75,26.);
        vec2 B=abs(axis)-vec2(26.,6.75);
        vec2 L=dot(A,A)<dot(B,B)?A:B;
        float mirror=exp(-.06*dot(L,L))*(.4+wear.r*speck.r*2.);
        totalEmissiveRadiance+=slick*glint*(refl+night*mirror*vec3(.48,.253,.14));
        if(slick>.02&&cityOut.y>.9){
          vec2 along=eye.xz/max(.001,length(eye.xz));
          // Spread the reflected streetlamp along the viewing direction.
          vec2 delta=dot(A,A)<dot(B,B)?axis-sign(axis)*vec2(6.75,26.):axis-sign(axis)*vec2(26.,6.75);
          float across=dot(delta,vec2(-along.y,along.x))+(speck.r-.5)*2.;
          float streak=exp(-.39*across*across-.004*dot(delta,delta));
          totalEmissiveRadiance+=night*slick*glint*streak*vec3(1.7,.82,.36)*(.24+speck.a);
          // Concentric impact rings are fixed to the pavement, with independently
          // staggered droplets. Water remains glossy after the rain stops.
          float nearWet=1.-smoothstep(7.,19.,distance(cameraPosition,cityPos));
          if(rainfall>0.&&nearWet>0.){
            vec2 cell=cityPos.xz*2.3;
            vec3 rnd=textureLod(grainTex,(floor(cell)+.5)*.03125,0.).rgb;
            float age=fract(now*1.62+dot(rnd,vec3(17.,31.,13.)));
            float radial=length(fract(cell)-.5-(fract(rnd.gb*13.)-.5)*.45);
            float ring=1.-smoothstep(.01,.06,abs(radial-.29*age));
            float ripple=ring*(1.-age)*nearWet*rainfall*slick;
            totalEmissiveRadiance+=ripple*vec3(.036,.068,.092);
            glossy*=1.-.37*ripple;
          }
        }
      }
      if(id==1.){
        float lane=min(abs(g.x),abs(g.y));
        float scuff=pow(abs(cos(lane*1.59)),4.);
        float travelAxis=abs(g.x)<abs(g.y)?cityPos.z:cityPos.x;
        float drift=.078*sin(travelAxis*.094)+.034*sin(travelAxis*.24);
        float rut=abs(abs(mod(lane+drift+.02*wear.r,3.6)-1.8)-.79);
        float braking=1.-smoothstep(10.,31.,max(abs(g.x),abs(g.y)));
        paint.rgb*=1.-.145*braking*(1.-smoothstep(.019,.125,rut))*(.61+speck.r);
        float splits=abs(wear.g-.47+.041*(speck.g-.5));
        float splitMask=(1.-smoothstep(.003,.011+fwidth(splits),splits))*smoothstep(.43,.67,wear.r);
        paint.rgb*=1.-.28*splitMask;
        paint.rgb*=1.-.18*(1.-smoothstep(.07,.33,rut))*(.52+wear.r);
        float vib=texture2D(grainTex,cityPos.xz*1.47).r;
        paint.rgb*=.83+.34*vib;
        if(night>.1){
          vec2 lights=mod(cityPos.xz+50.,100.)-50.;
          float strip=exp(-.072*pow(abs(min(abs(lights.x),abs(lights.y))-7.),2.));
          totalEmissiveRadiance+=vec3(.028,.022,.016)*night*strip*(.39+wear.r);
        }
        paint.rgb*=.97+(speck.r-.5)*.38+(speck.a-.5)*.35+(wear.r-.5)*.29-.067*scuff;
        float tar=1.-smoothstep(0.,.018,abs(wear.r-.24+.06*speck.r));
        paint.rgb*=1.-tar*.37;
      }else if(id==2.||id==3.||id==4.||id==5.) {
        paint.rgb*=.93+(speck.r-.5)*.33+(speck.a-.5)*.25+(wear.r-.5)*.27;
        if(id==3.){
          float swash=.49*sin(now*.78+cityPos.z*.31)+.29*cos(cityPos.z*.87-now*1.32);
          float shore=smoothstep(-479.3,-473.,cityPos.x+wear.r*1.44+swash);
          float border=1.-smoothstep(.03,.32,abs(cityPos.x+477.+swash+.43*wear.r));
          paint.rgb*=1.-border*.16*(.45+speck.r);
          paint.rgb*=mix(vec3(.57,.48,.45),vec3(1.),shore);
          glossy=.52*(1.-shore);
        }
      }else if(id==0.||id==12.||id==15.){
        paint.rgb*=.978+(speck.r-.5)*.21+(speck.a-.5)*.22+(wear.r-.5)*.13;
        float dirt=(1.-smoothstep(0.,.68,cityPos.y))*smoothstep(.2,.8,speck.r);
        paint.rgb*=1.-.42*dirt;
        if(id==12.||id==15.)paint.rgb=mix(paint.rgb,vec3(.26,.067,.021),.64*smoothstep(.64,.84,speck.r+.24*wear.r)*(.3+dirt));
      }
      if(cityPos.y<.4&&night>.001){
        vec2 a=vec2(g.x,g.y-sign(g.y)*50.)-vec2(6.75,-24.)*sign(g.y-sign(g.y)*50.)*(-1.);
        vec2 b=vec2(g.x-sign(g.x)*50.,g.y)-vec2(24.,-6.75)*sign(g.x-sign(g.x)*50.);
        float pool=exp(-min(dot(a,a),dot(b,b))*.033);
        totalEmissiveRadiance+=night*pool*paint.rgb*diffuseColor.rgb*vec3(.96,.68,.37);
      }
      ${scans.paint||''}
      if(facadeSize.z>0.&&abs(cityOut.y)<.23&&id<=15.&&!glassSurface){
        float runoff=smoothstep(.36,.84,wear.r+.23*speck.r);
        float tideMark=1.-smoothstep(.31,1.47,cityPos.y+.41*speck.a);
        float underLip=smoothstep(.87,1.,cityUV.w);
        paint.rgb*=1.-facadeSize.z*runoff*vec3(.78,.92,1.)*(.114+.35*tideMark+.21*underLip);
      }
      diffuseColor*=paint;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      if(id==1.||id==2.||id==3.)roughnessFactor=.85-.745*glossy;
      if(id==64.)roughnessFactor=.154;
      if(id>=6.&&id<12.)roughnessFactor=glassSurface?.117+.043*speck.r:.78;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(id<6.||id==12.||id==15.){
        float amount=id==1.?.082:id==0.?.049:.084;
        vec2 micro=(speck.gb-.5)*amount*(1.-glossy*.94)+(wear.gb-.5)*.043;
        normal=normalize(normal+mat3(viewMatrix)*vec3(micro.x,.3*(micro.x+micro.y),micro.y));
      }
      ${scans.normals||''}`);
  };
  return m;
}

function surfaceNoise(){
  // Periodic fractal noise packed with grit and a micro-normal field.
  const n=512, data=new Uint8Array(n*n*4), field=new Float32Array(n*n);
  for(let size=4;size<=n;size*=2){
    const noise=Float32Array.from({length:size*size},()=>roll()-.5);
    const weight=1.24/Math.sqrt(size);
    for(let y=0;y<n;y++){
      let v=y*size/n,b=Math.floor(v),d=(b+1)%size;v-=b;v*=v*(3-2*v);
      for(let x=0;x<n;x++){
        let u=x*size/n,a=Math.floor(u),c=(a+1)%size;u-=a;u*=u*(3-2*u);
        field[x+y*n]+=weight*((noise[a+size*b]*(1-u)+noise[c+size*b]*u)*(1-v)+(noise[a+size*d]*(1-u)+noise[c+size*d]*u)*v);
      }
    }
  }
  const byte=t=>Math.min(255,Math.max(0,Math.floor(t)));
  for(let i=0;i<n*n;i++){
    data[4*i]=byte(127+field[i]*225);data[4*i+1]=byte(127+(field[i]-field[(i+1)%(n*n)])*1390);
    data[4*i+2]=byte(127+(field[i]-field[(i+n)%(n*n)])*1390);data[4*i+3]=roll()*255;
  }
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true; return tex;
}
// Two-pass chamfer field sampled by the ocean material. Only dry parcels
// enter the mask so pilings under bridges do not create a false shoreline.
function shoals(){
 const n=1024,units=3,field=new Uint8Array(n*n)
 field.fill(255)
 for(const [x,z,r,b] of lands){
  const from=Math.round(x/units)+512,to=Math.round(r/units)+512
  for(let j=Math.round(z/units)+512;j<Math.round(b/units)+512;j++)field.fill(0,j*n+from,j*n+to)
 }
 for(let j=1;j<n;j++)for(let k=j*n+1,end=k+n-2;k<end;k++){
  field[k]=Math.min(field[k],field[k-1]+12,field[k-n]+12,field[k-n-1]+17,field[k-n+1]+17)
 }
 for(let j=n-2;j>=0;j--)for(let k=(j+1)*n-2,end=j*n;k>end;k--){
  field[k]=Math.min(field[k],field[k+1]+12,field[k+n]+12,field[k+n-1]+17,field[k+n+1]+17)
 }
 const tex=new T.DataTexture(field,n,n,T.RedFormat)
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
function coast(scene,u,expanded,sky={}){
  const water=new T.ShaderMaterial({
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog]), fog:true,
    vertexShader:`
    varying vec3 pos,macroWave;
    uniform float now,wet;
    // Gravity waves using deep-water dispersion and directional horizontal displacement.
    void swell(inout vec3 offset,inout vec2 gradient,vec2 p,vec2 D,float len,float amplitude){
      float k=6.283185/len;
      float phase=k*dot(D,p)-sqrt(9.81*k)*now;
      offset+=amplitude*vec3(D.x*cos(phase)*.56,sin(phase),D.y*cos(phase)*.56);
      gradient+=D*(k*amplitude*cos(phase));
    }
    #include <fog_pars_vertex>
    void main(){
      pos=(modelMatrix*vec4(position,1.)).xyz;
      float coast=1.-smoothstep(-486.,-439.,pos.x);
      float level=mix(.19,1.,coast)*(1.+wet*.42);
      vec3 offset=vec3(0.); vec2 grad=vec2(0.);
      swell(offset,grad,pos.xz,vec2(.98,-.199),16.7,.192);
      swell(offset,grad,pos.xz,vec2(.79,.614),9.27,.086);
      swell(offset,grad,pos.xz,vec2(.45,-.893),5.64,.054);
      swell(offset,grad,pos.xz,vec2(.99,.141),3.43,.029);
      if(pos.x < -501. || abs(pos.z)>435.)level=min(.86,level);
      pos+=offset*level;
      macroWave=vec3(grad*level,offset.y*level);
      vec4 mvPosition=viewMatrix*vec4(pos,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader:`
      uniform float now,night,wet;
      uniform vec3 sunDir;
      uniform sampler2D grainTex;
      ${expanded?'uniform sampler2D shoalDist,marineDay,marineGold,marineStorm;':''}
      varying vec3 pos,macroWave;
      #include <fog_pars_fragment>
      void main(){
        vec2 p=pos.xz;
        vec3 V=normalize(cameraPosition-pos);
        vec4 a=texture2D(grainTex,p*.017+vec2(-now*.019,now*.004));
        vec4 b=texture2D(grainTex,p*.083+vec2(-now*.023,-now*.018));
        vec2 slope=(a.gb-.5)*.37+(b.gb-.5)*.44;
        float shore=abs(pos.x+480.);
        float dock=abs(pos.z-435.);
        float sideDist=min(min(abs(pos.x+150.),abs(pos.x-50.)),abs(pos.x-250.));
        float pier=max(abs(pos.z-462.5)-27.5,sideDist-12.);
        float edgeDist=max(0.,min(dock,pier));
        float wave=sin(p.x*.78+p.y*.27-now*1.6+4.*a.r+2.*b.r)
          * (1.-smoothstep(.17,1.3,fwidth(p.x)));
        float port=smoothstep(-426.,-388.,p.x)*smoothstep(417.,443.,p.y)*(1.-smoothstep(503.,572.,p.y));
        port=max(port,smoothstep(369.,525.,p.x)*smoothstep(480.,562.,p.y));
        // At eye height the tiny directional ripples break the reflected horizon.
        vec4 ripples=texture2D(grainTex,vec2(.127,.46)*p-vec2(now*.084,now*.216));
        slope+=(ripples.gb-.5)*(.21+.11*wet)*(1.-smoothstep(16.,64.,length(cameraPosition-pos)));
        slope=(slope+vec2(wave*.065,0.))*(1.-.52*port)-macroWave.xy;
        vec3 N=normalize(vec3(slope.x,1.,slope.y));
        vec3 R=reflect(-V,N);
        float f=.035+.965*pow(max(0.,1.-dot(N,V)),4.);
        vec3 sky=mix(vec3(.19,.46,.54),vec3(.11,.29,.56),clamp(abs(R.y),0.,1.));
        vec3 blue=mix(vec3(.025,.51,.49),vec3(.006,.135,.212),smoothstep(0.,60.,shore));
        blue=mix(blue,vec3(.009,.069,.088),port)*(.8+.34*a.r);
        blue+=vec3(.036,.28,.184)*smoothstep(.035,.28,macroWave.z)*(.38+.62*max(0.,dot(-V,sunDir)));
        // Shifting water colour follows salinity and sediment, not a weather switch.
        float bay=smoothstep(522.,665.,p.y)*(1.-smoothstep(235.,326.,p.x))*smoothstep(-769.,-570.,p.x);
        float keys=(1.-smoothstep(-710.,-550.,p.x))*(1.-smoothstep(1040.,1230.,abs(p.y)));
        blue=mix(blue,vec3(.021,.283,.307)*(.71+.58*a.r),keys*.81);
        blue=mix(blue,vec3(.059,.108,.063)*(.36+.95*b.r),bay);
        ${expanded?`
        float shoal=max(0.,texture2D(shoalDist,.5+p/3072.).r*63.75-1.3);
        blue+=vec3(.044,.164,.096)*(1.-smoothstep(.7,26.,shoal))*(1.-bay)*(.66+.43*a.r);`:''}
        float gold=1.-smoothstep(.04,.48,abs(sunDir.y));
        sky=mix(sky,vec3(1.,.38,.23),gold*.84);
        ${expanded?`
        // Match the panorama azimuth and logarithmic encoding of the sky pass.
        float az=atan(R.z,R.x)-atan(sunDir.z,sunDir.x);
        vec2 envUV=vec2(.59473-az*.159155+now*.00019,.5-asin(clamp(abs(R.y),.026,1.))*.31831);
        vec3 day=(exp2(textureLod(marineDay,envUV,2.).rgb*8.)-1.)*vec3(.045,.0804,.145);
        vec3 warm=(exp2(textureLod(marineGold,envUV+vec2(.00488,0.),2.).rgb*8.)-1.)*vec3(.174,.069,.061);
        vec3 storm=(exp2(textureLod(marineStorm,envUV,2.).rgb*8.)-1.)*vec3(.042,.0526,.059);
        vec3 reflection=mix(mix(day,warm,gold),storm,wet);
        sky=mix(sky,min(reflection,vec3(2.4)),.72);
        blue*=.73+.39*smoothstep(.1,.79,a.r+.21*ripples.r);
        `:''}
        float oil=port*(1.-smoothstep(469.,513.,p.y))*smoothstep(.52,.77,a.r+.22*(b.r-.5));
        blue+=oil*.037*(.5+.5*cos(vec3(.4,2.49,4.6)+a.r*61.+dot(V,N)*4.));
        vec3 color=mix(blue,sky,clamp(f,0.,1.));
        float glint=pow(max(0.,dot(R,sunDir)),192.);
        color+=vec3(1.,.86,.57)*glint*6.2+vec3(1.,.77,.41)*gold*pow(max(0.,dot(R,sunDir)),28.)*.63;
        float foam=(1.-smoothstep(1.,5.,shore))*smoothstep(.36,.86,a.r+.42*wave+b.r*.36);
        foam=max(foam,smoothstep(.189,.285,macroWave.z+wave*.054)*smoothstep(.28,.56,b.r));
        float strand=shore-1.44-.76*sin(p.y*.36-now*.95)-.83*(b.r-.54);
        float lace=(1.-smoothstep(.12,1.36,abs(strand)))*smoothstep(.31,.66,a.r*.84+b.r*.33);
        foam=max(foam,lace*.94);
        color=mix(color,vec3(.86,.95,.96),foam*step(abs(pos.z),439.));
        float froth=(1.-smoothstep(.13,1.53,edgeDist))*smoothstep(.34,.81,b.r+wave*.23+a.r*.25);
        color=mix(color,vec3(.77,.87,.83),froth*step(abs(pos.x),435.));
        ${expanded?`
        float line=shoal+sin(p.x*.382+now*.93)*.47+.27*cos(p.y*.786-now)+.52*(b.r-.5);
        float fringe=(1.-smoothstep(.03,2.52,abs(line-.64)))*smoothstep(.34,.84,a.r+.36*wave+b.r*.23);
        color=mix(color,vec3(.69,.82,.77),fringe*(.72-.56*bay));`:''}
        color*=mix(vec3(1.),vec3(.05,.087,.156),night)*(1.-.34*wet);
        float column=mod(p.x-(b.r-.5)*9.-V.x*dock*.72+10.,50.)-25.;
        float at=p.x-V.x*dock/max(.45,abs(V.z))+(b.r-.5)*8.;
        float crane=min(abs(at-132.),min(abs(at+75.),abs(at-324.)));
        float shine=exp(-.054*pow(abs(crane-6.),2.))*smoothstep(.28,.93,b.r+.42*wave);
        color+=vec3(1.,.473,.128)*shine*night*exp(-dock*.038);
        color+=night*vec3(1.3,.67,.267)*exp(-column*column*.093-.041*dock)*max(0.,.24+wave*.52+b.r-.31);
        gl_FragColor=vec4(color,.1);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  Object.assign(water.uniforms,u);
  if(expanded)Object.assign(water.uniforms,{shoalDist:{value:shoals()},
    marineDay:{value:sky.day},marineGold:{value:sky.sunset},marineStorm:{value:sky.storm}})
  // Concentrate vertices in the two navigable strips. Extend only the outer
  // boundaries to the horizon to avoid tessellating the hidden land mass.
  const strip=(x,z,w,d,n,m)=>{
   const geo=new T.PlaneGeometry(w,d,n,m),sea=new T.Mesh(geo,water)
   sea.rotation.x=-PI/2;sea.position.set(x,-.42,z);sea.receiveShadow=true;scene.add(sea)
  }
  const seas=[]
  if(expanded){
   // Contiguous patches share their vertex spacing along the seams. A wave
   // therefore has the same position on both sides of every square.
   const nearGeometry=new T.PlaneGeometry(200,200,78,78)
   const farGeometry=new T.PlaneGeometry(200,200,26,26)
   for(let x=-1800;x<1800;x+=200)for(let z=-1800;z<1800;z+=200){
    if(lands.some(([a,b,u,v])=>x>=a&&x+200<=u&&z>=b&&z+200<=v))continue
    const near=x>=-1400&&x<1400&&z>=-1400&&z<1400
    const geo=near?nearGeometry:farGeometry
    const sea=new T.Mesh(geo,water)
    sea.rotation.x=-PI/2;sea.position.set(x+100,-.42,z+100);sea.visible=false
    sea.renderOrder=200;sea.receiveShadow=true;scene.add(sea);seas.push(sea)
   }
  }else{
  strip(-620,0,362,1360,142,390)
  strip(-1300,0,998,3200,2,2)
  strip(29,567,936,266,241,80)
  strip(29,1090,936,780,2,2)
  strip(686,0,498,3080,22,20)
  strip(-1,-1050,880,1230,11,6)
  strip(-610,1070,386,780,2,2);strip(-610,-1070,386,780,2,2)
  }
  const drift=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.78}),84)
  const unit=new T.Object3D(),tint=new T.Color()
  for(let i=0;i<84;i++){
   unit.position.set((i*117.6)%418-122,-.395+.015*Math.sin(i),439+21*(1+Math.sin(i*1.71)))
   unit.scale.set(.093+(i%5)*.083,.053,.069+(i%3)*.037)
   unit.rotation.y=i*2.49;unit.updateMatrix();drift.setMatrixAt(i,unit.matrix)
   drift.setColorAt(i,tint.set([0x714325,0x555334,0x363c35,0xb19d77][i%4]))
  }
  scene.add(drift)
  drift.onBeforeRender=()=>{drift.position.x=.86*Math.sin(u.now.value*.26);drift.position.y=.018*Math.cos(u.now.value*1.9)}
  return (x,z,preset)=>{
   const d=[588,675,780][preset]**2
   for(const mesh of seas)mesh.visible=(x-mesh.position.x)**2+(z-mesh.position.z)**2<d
  }
}
function mountains(scene,expanded){
  // Craggy coastal islands beyond the lagoon.
  const p=[],c=[],idx=[];
  const islandRadius=t=>1550/Math.max(Math.abs(Math.sin(t)),Math.abs(Math.cos(t)))
  const n=460;
  for(let r=0;r<13;r++)for(let i=0;i<=n;i++){
    const t=TAU*i/n;
    const ridge=(.45+.18*Math.sin(t*6)+.10*Math.cos(19*t)+.064*Math.sin(t*37)+.08*roll()+.02*Math.sin(110*t))*Math.sin(PI*r/12);
    const rad=(expanded?islandRadius(t):780)+33*r+55*Math.sin(12*t)+range(-8,8);
    const h=-12+ridge*(Math.sin(t)<-.62?17:Math.cos(t)>.26?31:46);
    p.push(Math.sin(t)*rad,h,Math.cos(t)*rad);
    const col=new T.Color(0x60796b).lerp(new T.Color(0xa28e7b),Math.max(0,ridge));
    c.push(col.r,col.g,col.b);
    const k=r*(n+1)+i;
    if(r&&i)idx.push(k,k-1,k-n-1,k-1,k-n-2,k-n-1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(idx);g.computeVertexNormals();
  scene.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})));
}

export function makeCity(scene,scans={},library,expanded=false){
  seed=724911;
  const fabric=makeFabric(),{points}=fabric;
  const stock=library?.streets(scene,fabric)
  const uniforms={...fabric.uniforms,...scans.uniforms,roomAtlas:{value:interiors()},night:{value:0},wet:{value:0},now:{value:0},
    grainTex:{value:surfaceNoise()},sunDir:{value:new T.Vector3(.4,.8,.1)},rainfall:{value:0}};
  const material=streetMaterial(uniforms,scans), cube=new T.BoxGeometry(1,1,1);
  let stream,region
  const boxes=[], chunks=new Map(), closeCells=new Map(), batch=(x,z)=>{
    let i=Math.floor((x+500)/200),j=Math.floor((z+500)/200),k=i+','+j;
    if(!chunks.has(k))chunks.set(k,{x:i*200-400,z:j*200-400,base:[],detail:[],trees:[]});
    return chunks.get(k);
  };
  const temp=new T.Object3D(),up=new T.Vector3(0,1,0);
  const white=0xffffff,iron=0x384149, ivory=0xf5ecdd, trim=0xe0d8cb, gold=0xedb744;
  function box(x,y,z,w,h,d,c=white,id=0,s=0,detail=false,rotation=null,horizontal=s){
    temp.position.set(x,y,z); temp.scale.set(w,h,d);
    if(rotation?.isQuaternion)temp.quaternion.copy(rotation);
    else temp.rotation.set(...(rotation||[0,0,0]));
    temp.updateMatrix();
    const rep=(a,q)=>q?Math.max(1,Math.round(a/q)):1;
    const rx=rep(w,horizontal),ry=((id===9||id===10)&&s===6.4)?h/s:id===8&&s===11&&h===9.68?.75:rep(h,id===11?0:s),rz=rep(d,horizontal);
    if(stream){
      const item={matrix:temp.matrix.clone(),color:new T.Color(c),tile:[id,rx,ry,rz]}
      fabric.add(item,x,y,z,w,h,d,id)
      if(!item.link){stream.push(item,x,y,z,w,h,d,detail);return}
    }
    let dest;
    if(detail==='fine'){
      const i=Math.floor(x/60),j=Math.floor(z/60),key=i*100+j;
      if(!closeCells.has(key))closeCells.set(key,{x:i*60+30,z:j*60+30,items:[]});
      dest=closeCells.get(key).items;
    }else dest=batch(x,z)[detail?'detail':'base'];
    const item={matrix:temp.matrix.clone(),color:new T.Color(c),tile:[id,rx,ry,rz]};
    fabric.add(item,x,y,z,w,h,d,id);
    dest.push(item);
  }
  function beam(a,b,w,c=iron,detail=true){
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const h=v.length(),q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
    box(...a.map((f,i)=>(f+b[i])*.5),w,h,w,c,0,0,detail,q);
  }
  function solid(x,z,w,d,h,b){boxes.push({x,z,w,d,h,b})}
  function palm(x,z,scale=1){
    if(onPier(x,z)||expanded&&!stream&&x< -409&&Math.abs(z+300)<10){roll();return}
    temp.position.set(x,0,z);temp.rotation.set(0,roll()*TAU,0);temp.scale.setScalar(scale);temp.updateMatrix();
    const mat=temp.matrix.clone()
    const crown=new T.Vector3(1.13,9.18,0).applyMatrix4(mat)
    const tree=fabric.part('palm',crown.x,crown.z,5.7*scale,4.3*scale,5.7*scale,crown.y-.85*scale)
    tree.scale=scale;tree.foot={x,z};mat.tree=tree
    if(stream||!stock?.tree(x,z,scale,temp.rotation.y,tree))batch(x,z).trees.push(mat);
    box(x,.092,z,1.05,.062,1.05,0x725642,0,0,true);
  }
  const bulbs=[]
  function light(x,z,angle){
    const dx=Math.cos(angle),dz=Math.sin(angle);
    bulbs.push(x+dx*3,7.14,z+dz*3)
    box(x,3.5,z,.135,7,.135,iron,0,0,true);
    box(x,.63,z,.31,1.26,.31,0x505253,0,0,true);
    beam([x,6.48,z],[x+dx*1.55,7.3,z+dz*1.55],.106);
    beam([x+dx*1.55,7.3,z+dz*1.55],[x+dx*3,7.3,z+dz*3],.106);
    box(x+dx*3,7.28,z+dz*3,.95,.15,.42,iron,0,0,true,[0,-angle,0]);
    box(x+dx*3,7.194,z+dz*3,.81,.035,.365,white,54,0,true,[0,-angle,0]);
  }
  function bench(x,z){
    points.push({kind:'sit',x,z,yaw:-PI/2})
    fabric.surfaces.push({x,z,y:.61,w:.67,d:2.1,h:.92,material:'wood'})
    stock?.add('bench',x,x<-414?.069:.064,z,PI*.5,2.09,.89,.66)
  }
  function street(x,z,vertical,outer){
    const place=(a,b,y,w,d,c,id=0,rep=0,detail=true,h=.012)=>{
      if(y>0&&y<.010&&w!==.24&&id===0)id=19
      if(vertical) box(x+a,y,z+b,w,h,d,c,id,rep,detail);
      else box(x+b,y,z+a,d,h,w,c,id,rep,detail);
    };
    place(0,0,-.12,18,82,outer?0xd6dae0:0xf7f5f3,1,8,false,.24);
    for(let k of [-1,1]){
      place(.156*k,0,.009,.134,72,0xeec35b);
      place(7.42*k,0,.009,.12,72,ivory);
      // Faded curbside parking marks and small windrows of paper and filters.
      for(let j=-26;j<30;j+=13){
        place(k*8.16,j,.011,1.33,.061,0xc4bc9f,19)
        const phase=Math.sin(x*.13+z*.03+j*4.8+k)
        place(k*(8.58+.18*phase),j+3*phase,.016,.117,.182,j%2?0xf6ebd2:0xa4a6a1,0)
        for(let n=0;n<3;n++)place(k*(8.61+phase*.21),j+phase+n*.132,.022,.017,.064,n===1?0xe0d2a4:0xa3693f,0)
      }
      for(let i=-4;i<=4;i++)place(k*3.81,i*7.6,.008,.135,3.6,ivory);
      place(k*4.54,(vertical?1:-1)*k*35.6,.009,7.36,.48,ivory);
      for(let i=-8;i<=8;i++)place(i*.965,k*38.46,.009,.51,3.29,ivory);
      // granite kerb and rain channels
      place(k*9.13,0,.073,.3,81.96,0xbcb2a6,2,2.8,true,.154)
      for(let n=-40;n<=40;n+=2.5)place(k*9.13,n,.151,.31,.027,0x4b4948)
      place(k*8.92,0,.044,.103,81.96,0x89847d,0,0,true,.103)
      place(k*8.87,0,.009,.24,81.96,0x6c6866);
      for(let j of [-31,0,31]){
       place(k*8.668,j,.021,.54,.98,0x1d2024,0)
       for(let q=-.41;q<.46;q+=.074)place(k*8.668,j+q,.029,.45,.035,0x656662)
       place(k*8.668,j,.036,.045,.92,0x74716b)
      }
    }
    const s=1;
    if(vertical){light(x-9.75, z+24,0);light(x+9.75,z-24,PI)}
    else{light(x+24*s,z-9.75,PI/2);light(x-24*s,z+9.75,-PI/2)}
  }
  for(let i=-400;i<=400;i+=100)for(let j=-400;j<=400;j+=100){
    box(i,-.12,j,18,.24,18,white,1,8);
    if(j<400)street(i,j+50,true,Math.abs(i)===400);
    if(i<400)street(i+50,j,false,Math.abs(j)===400);
  }
  for(const [x,z] of [[-104,250],[296,-150],[-304,-250]]){
    box(x,1.066,z,5,.16,10.26,0x707477,12,5,false,[.226,0,0]);
    for(let i of [-1,1])box(x+i*2.36,1.171,z,.28,.066,10.28,white,14,.9,false,[.226,0,0]);
    box(x,1.15,z-4.92,4.98,2.3,.17,white,14,3);
    for(let i=-2;i<=2;i++)box(x+i*1.12,.71,z-2.1,.15,1.41,.16,iron);
  }

  // Shoreline, waterfront promenades and tidal basins.
  const seaUpdate=coast(scene,uniforms,expanded,scans.assets);mountains(scene,expanded);
  for(let i=-400;i<400;i+=100){
    box(-454,-.478,i+50,52,.95,100,white,3,7);
    // Remove the through-road portions of the old waterfront sidewalk.
    function abut(open,fn){
      const a=i+(expanded&&open.includes(i)?9:0),b=i+100-(expanded&&open.includes(i+100)?9:0)
      fn((a+b)*.5,b-a)
    }
    abut([-300],(q,n)=>{
      box(-421,-.31,q,14,.76,n,white,5,3)
      box(-411.5,-.37,q,5,.87,n,white,2,3)
    })
    abut([-300,0,300],(q,n)=>{
      box(422,-.35,q,26,.829,n,white,2,4)
      box(q,-.34,-422,n,.8,26,white,2,4)
    })
    abut([300],(q,n)=>box(q,-.35,422,n,.835,26,white,2,4))
    for(let q of [9,26,46,62,81,93]) palm(-412.65+range(-.8,.8),i+q,range(.85,1.32));
    for(let q of [15,78])palm(-430+range(-1.6,.6),i+q,range(.73,1.06));
    bench(-425,i+36);bench(-425,i+64);
    palm(412,i+45,1.14);palm(i+45,-412,.97);
    for(let j=0;j<5;j++){
      let x=range(-465,-438),z=i+range(6,94),c=pick([0xcb5130,0x178296,0xffb92f,0x218b87]);
      if(expanded&&Math.abs(z+300)<11||onPier(x,z)||Math.hypot(x+447,z-27)<17||Math.hypot(x+452,z-i-77)<7)continue;
      box(x,1.2,z,.075,2.4,.075,ivory,0,0,true);
      for(let s=0;s<10;s++){
        let a=s*TAU/10;
        box(x+Math.sin(a)*.72,2.13,z+Math.cos(a)*.72,.74,.05,1.64,s%2?c:ivory,0,0,true,[.33,a,0,'YXZ']);
      }
      box(x-.5,.19,z+1.14,2.15,.15,.73,ivory,13,0,true);
    }
  }
  // Corner slabs, piles, mooring cleats.
  for(let sign of [-1,1]){
    box(-444.5,-.452,417.5*sign,71,.9,35,white,3,7);
    box(422,-.35,422*sign,26,.82,26,white,2,4);
    box(-404.5,-.35,422*sign,9,.82,26,white,2,4);
    box(-413.5,-.35,404.5*sign,9,.82,9,white,2,4);
    box(404.5,-.35,422*sign,9,.82,26,white,2,4);
    box(422,-.35,404.5*sign,26,.82,9,white,2,4);
  }
  for(let x of [-150,50,250]){
    box(x,-.32,462.5,24,.72,55,white,5,4);
    for(let s of [-1,1])for(let j=438;j<=489;j+=8.5){
      box(x+11.6*s,-.1,j,.52,1.79,.52,0x5b493d);
      box(x+11.6*s,.76,j,.59,.13,.59,0xd59b25);
    }
  }

  // Corner plots leave connected alleys through every block.
  const civic=[[-386,167,0],[-186,45,1],[-286,-154,2],[114,242,3],[14,-148,4],[214,-56,5]];
  const stucco=[0xe4d8c3,0xd7d9d2,0xc1d5c9,0xd9d4c3,0xf4d6be,0xe5cfa6,0xe4cbc8,0xd4e6da];
  const accents=[0x298581,0xcb714b,0xc58267,0x4c8691,0xdeb766,0x316773,0x94a498];
  const facade=[0xd9ebe9,0xcfdce2,0xe7e5d8,0xefdfd9,0xf8e9d3];
  // Color families belong to neighborhoods. Shape decisions are independent
  // of color so a street cannot alternate between only two complete kits.
  const districts={
    beach:[0xcadfcf,0xf1cfba,0xd6dfe9,0xf2dc98,0x77bbbe,0xebe1d5,0xd7a499,0xa1c2db],
    midtown:[0xbeb9a7,0xac9f91,0xefeada,0xc78c68,0xd4af86,0xadc0b4,0xc69a91,0xe7cd9f],
    residential:[0xdcc39f,0xb7d5d2,0xeab598,0xd1d3bd,0xddd1cd,0x9ab4c1,0xc0c994,0xf4d795],
    downtown:[0xa8cfdf,0x85bebc,0xd0d6e0,0x8c989f,0x9ca6bb,0xe7ceb2,0xbad1d3,0x598a9c],
    industrial:[0x70868a,0xa59783,0xb6a884,0x8b9493,0xc5c0ad,0xb89b8e,0x97b0a9,0xb6b09c]
  }
  const tones=[0x197782,0xbf634e,0x315e79,0xdb9a47,0x8a9a86,0x665056,0x256a5a,0x42515a]
  const fins=[0xf0e6cf,0xa08053,0x466368,0xa7b6bb,0x364650,0xb2947b,0x777670,0xad7048]
  const tileRoofs=[0xffe7ce,0x617783,0xbf8671,0x938478,0xd09c84]
  const finish=(v,base)=>new T.Color(base).lerp(new T.Color(districts[v.district][v.plaster]),.84).multiplyScalar(1.06-.26*v.age)
  const trimOf=(v,base)=>new T.Color(base).lerp(new T.Color((v.district==='downtown'?fins:tones)[v.trim]),.93)
  // Fine relief is organized into smaller cells than the skyline. The depth
  // of jambs, windowsills, flashing and rails is modeled on the street faces.
  const fine=(x,y,z,w,h,d,tint=ivory,id=0,rot=null)=>box(x,y,z,w,h,d,tint,id,0,'fine',rot);
  const posMod=a=>a-100*Math.floor(a/100);
  function facadePlane(x,z,w,d,side){
    const dx=[-1,1,0,0][side],dz=[0,0,-1,1][side];
    const reach=(dx?w:d)*.5,originX=x+dx*reach,originZ=z+dz*reach;
    const panel=(u,y,depth,length,height,thickness,tint=ivory,id=0)=>{
      fine(originX+u*dz+depth*dx,y,originZ-u*dx+depth*dz,dx?thickness:length,height,dx?length:thickness,tint,id);
    };
    panel.lengthM=dx?d:w;
    return panel;
  }
  function roofPlant(x,z,h,w,d,tall=false,variant=0){
    const px=x-w*(variant%2?.25:.32),pz=z-d*.26;
    for(let i=0;i<2+variant%3;i++){
      let atZ=pz+i*1.91;
      fine(px,h+.26,atZ,2.89,.23,1.77,0x534e45);
      fine(px,h+.79,atZ,2.56,.97,1.52,0xbab9b2,48);
      fine(px,h+1.32,atZ,2.74,.11,1.61,0xe1ddd0);
    }
    fine(px+1.45,h+.52,pz+3.4,.43,.37,7.11,0x9a9d99,12);
    fine(x+w*.22,h+.36,z+d*.37,w*.45,.39,.18,0x75776f);
    for(let off of [0,.76,1.34]){
      const py=h+1.8+off;
      fine(x+w*.31-off,py-1.84,z+d*.32,.22,3.68,.22,0x777879);
      fine(x+w*.31-off,py,z+d*.32,.43,.22,.43,0x5f635e);
    }
    if(Math.cos(x+z)>.025){
      const q=x+.23*w,k=z+.1*d
      fine(q,h+.67,k,.093,1.31,.097,iron)
      for(let i=0;i<12;i++){
       const a=i*.5236,delta=.512*Math.cos(a)
       fine(q+delta,h+1.64+.52*Math.sin(a),k-.079,.318,.103,.197,0xc5c5b7,0,[0,0,a+1.571])
      }
      for(let i=-4;i<=4;i++)fine(q,h+1.645+.111*i,k-.1,Math.sqrt(1-.048*i*i),.117,.085,0xbcbfb9)
      beam([q,h+1.14,k],[q,h+1.62,k+.62],.042,iron,'fine')
      fine(q,h+1.62,k+.62,.137,.111,.22,ivory)
    }
    if(variant===1||variant===3){
      for(let k of [-1,1]){
        const cx=x+k*w*.105
        fine(cx,h+.71,z-d*.18,w*.184,.116,d*.168,0x303f57,0,[.19,0,0])
        for(let side of [-1,1])fine(cx+side*w*.089,h+.35,z-d*.18,.06,.72,.071,iron)
      }
    }
    const antenna=x+w*(variant%2?.36:.27);
    fine(antenna,h+2.61,z-d*.33,.071,5.23,.071,iron);
    for(let i=0;i<4;i++)fine(antenna,h+5.16-.31*i,z-d*.33,1.39+i*.31,.046,.076,iron);
    if(!tall)for(let s of [-1,1]){
      fine(x-w*.5*s,h+.51,z,.19,.68,d+.08,0xd1c7b2);
      fine(x,h+.51,z-d*.5*s,w,.68,.19,0xd1c7b2);
      fine(x-w*.5*s,h+.86,z,.26,.09,d+.08,0x786e60);
      fine(x,h+.86,z-d*.5*s,w,.09,.26,0x786e60);
    }
  }
  function glazing(x,z,w,d,h,levels,body,accent,tall,v){
    const sideA=posMod(x)<50?0:1,sideB=posMod(z)<50?2:3;
    const coast=x< -355;
    const frame=tall?fins[v.trim]:v.style%2?0xd9d2bf:0x525557,store=tall?4.88:4.54;
    const spacing=[5.58,6.4,7.27][v.bays]
    const shopSpan=[5.41,6.3,7.54][v.bays]
    for(let side of [sideA,sideB]){
      const panel=facadePlane(x,z,w,d,side),length=panel.lengthM;
      const glassW=length-(side<2?.28:.18);
      const bays=Math.max(1,Math.round(glassW/shopSpan))*4;
      const setback=side<2?-.09:-.14;
      // Deep curtain-wall mullions, lintel, transom and kickplate.
      for(let i=0;i<=bays;i++){
        let p=glassW*(i/bays-.5);
        const major=i%[3,4,6,2][v.style%4]===0;
        panel(p,1.98,setback+.08,major?.173:.064,3.66,major?.31:.145,major?accent:iron);
      }
      panel(0,.52,.028,length,.094,.28,0x897c69);
      const corner=length*.5-.37
      panel(corner,1.68,.361,.336,.492,.014,white,51+(side%2))
      if(!tall&&z>280&&side>1)panel(-length*.21,1.52,.254,3.17,1.42,.032,white,50)
      for(let i=0;i<3;i++)panel(corner-.26,1.1+.43*i,.31,.094,.021,.113,0x575959)
      panel(0,store-.92,.075,length,.162,.29,0x584840);
      panel(0,store-1.49,.024,length,.071,.19,0x525f64);
      panel(0,store-.14,.298,length+.46,.073,.68,trim);
      for(let s of [-1,1]){
        let edge=s*(length*.5-.36);
        panel(edge,1.23,.17,.83,2.46,.34,frame);
        panel(edge,.44,.16,.92,.68,.39,0x645953);
        panel(edge,store-1.13,.286,.38,.41,.17,0x504c45);
        panel(edge,store-1.15,.372,.27,.28,.04,white,54);
      }
      if(side>=2)panel(-length*.26,store-.57,.267,Math.min(6.3,length*.35),1.02,.37,white,20+[9,10,12,13,14,15,18,20][v.shop]);
      if(!tall){
        const n=2*Math.max(1,Math.round(length/spacing)),step=length/n;
        for(let i=0;i<=n;i++){
          const p=step*i-length*.5;
          const fluted=v.style%3===1&&i%2===1
          panel(p,h*.5+2.26,.021,step*(fluted?.225:.28),h-4.55,fluted?.66:.39,fluted?accent:body);
          if(fluted)panel(p,h*.5+2.26,.358,.053,h-4.65,.092,ivory);
          if(i<n)panel(p+.5*step,h*.5+2.21,.018,.061,h-4.53,.12,frame);
        }
        for(let j=0;j<levels;j++){
          const y=4.55+j*3.2;
          panel(0,y+.27,.032,length+.059,.487,.34,body);
          panel(0,y+2.98,.025,length+.086,.44,.37,body);
          panel(0,y+.51,.121,length+.11,.096,.27,ivory);
          panel(0,y+2.72,.091,length+.12,.074,.221,0x81796b);
          panel(0,y+2.13,.014,length,.059,.122,frame);
          if(side===0&&(coast||j%2===0)){
            for(let i=-3;i<=3;i++)panel(i*length*.101,y+.48,1.41,.048,.874,.073,0x878475);
            panel(0,y+.121,1.426,length*.834,.071,.075,0x858780);
            if((j+1)%2===0){
              const at=length*((j%3)-1)*.21;
              panel(at,y+.37,.96,1.76,.48,.83,0xae7558);
              panel(at,y+.79,.68,1.89,.58,.24,0xc4b598);
              panel(at,y+.62,1.13,1.73,.22,.55,0xd2baa0);
            }
          }else if(coast&&side===3&&j%2===0){
            // Corner apartments have a separate south-facing loggia.
            let at=-length*.21;
            panel(at,y+.15,.8,9.25,.26,1.62,ivory);
            panel(at,y+.67,1.55,9.17,.72,.063,0x8bafb4,64);
            panel(at,y+1.067,1.55,9.25,.091,.126,frame);
            for(let k of [-1,0,1])panel(at+4.6*k,y+.67,1.56,.073,.84,.099,frame);
          }
          if((j+side)%2===0||coast){
            const sign=(j+v.trim)%3===1?-1:1;
            const at=sign*length*(v.style%2?.273:.313);
            panel(at,y+2.4,.347,1.17,.68,.42,0xc3bdb2);
            panel(at,y+2.42,.565,.91,.56,.038,white,48);
            panel(at,y+2.03,.313,1.25,.079,.56,0x584e43);
            panel(at+.665,y+2.65,.227,.064,1.056,.071,0x68665f);
          }
        }
        for(let k of [-1,1]){
          const at=(length*.5-.46)*k;
          panel(at,h*.5+2.31,.216,.101,h-4.58,.106,0x817965);
          panel(at,h-.51,.223,.234,.84,.231,0x9c958a);
          panel(at,h+.277,.238,.287,.091,.287,0x644e3c);
        }
        if(coast&&side===3&&v.style%3!==1){
          for(let i=0;i<6;i++){
            const t=-length*.5+.32+i*.357;
            panel(t,h*.5+2.27,.37,.15,h-4.34,.83,i%2?ivory:accent);
          }
          for(let i=0;i<3;i++)panel(-length*.5+5,h-.2-i*.46,.47,10,.211,1.02,accent);
        }
      }else{
        // Vertical brise-soleil or floor-by-floor horizontal sun shelves.
        let n=4*Math.max(1,Math.round(length/11));
        if(v.style%3===0){
          for(let j=1;j<n;j++)panel(length*(j/n-.5),9.72,.42,.124,9.84,.94,accent)
        }else if(v.style%3===1){
          for(let j=0;j<3;j++)for(let k=0;k<3;k++)panel(0,7.91+j*3.22-k*.22,.372,length+.16,.083,.86,accent)
        }else for(let i=0;i<=n;i+=2){
          panel(length*(i/n-.5),9.72,.23,.58,10.06,.574,accent)
          panel(length*(i/n-.5),9.72,.526,.071,9.94,.021,ivory)
        }
        for(let i=0;i<=n;i++)panel(length*(i/n-.5),9.71,.083,.122,9.63,.19,frame);
        for(let y of [8.10,11.33])panel(0,y,.08,length,.142,.17,frame);
        panel(0,5.56,.14,length,.22,.29,0x8d877e);
        panel(0,13.85,.15,length,.45,.33,0x8d877e);
      }
    }
    if(!tall)roofPlant(x,z,h,w,d,false,v.roof);
  }
  function towerGlass(x,z,w,d,h,accent,v,spacing){
    for(const side of [posMod(x)<50?0:1,posMod(z)<50?2:3]){
      const panel=facadePlane(x,z,w,d,side),span=panel.lengthM;
      const bays=4*Math.round(span/spacing),levels=4*Math.max(1,Math.round((h-14.67)/13.5));
      for(let i=0;i<=bays;i++)panel(span*(i/bays-.5),.5*(h+14.67),.094,i%2?.13:.272,h-14.67,.261,i%2?0x7a8b90:accent);
      for(let i=1;i<levels;i++)panel(0,14.67+(h-14.67)*i/levels,.043,span,.138,.22,0x647377);
    }
    roofPlant(x,z,h+2.89,w*.83,d*.81,true,v.roof);
  }
  function villaTrim(x,z,w,d,h,s,tint){
    const front=facadePlane(x,z,w,d,s<0?0:1);
    for(let k of [-1,1]){
      const u=d*k*.289;
      for(let y of h>6?[1.92,4.97]:[1.92]){
        front(u,y-1,.147,3.67,.163,.36,0xf5e6d3);
        front(u,y+1,.098,3.58,.156,.276,0xd3c7b5);
        front(u,y+.44,.158,3.26,.071,.113,0x827565);
        for(let q of [-1,1]){
          front(u+q*1.74,y,.089,.184,2.05,.271,0xe9dcc5);
          front(u+q*1.994,y,.063,.41,1.95,.17,tint,48);
        }
      }
      const face=facadePlane(x,z,w,d,k<0?2:3);
      for(let y of h>6?[1.87,4.92]:[1.87]){
        if(y>3)face(0,y,.044,w*.71,1.84,.113,white,11);
        face(0,y+1,.116,w*.75,.138,.39,ivory);
        face(0,y-1,.116,w*.75,.19,.36,ivory);
        for(let u of [-.362,0,.362])face(w*u,y,.131,.25,1.89,.277,0xd7c8b3);
      }
      front(1.12*k,1.46,.17,.132,2.91,.36,0x604332);
      front(1.43*k,2.1,.151,.172,.322,.28,0x493837);
      front(1.43*k,2.08,.316,.121,.221,.063,white,54);
    }
    front(.772,1.135,.229,.084,.29,.104,0xc79551);
    front(0,.134,.82,3.19,.142,1.74,0xcdbba7);
    front(0,.266,.71,2.71,.123,1.52,0xd8d0c7);
    front(-d*.353,.798,.414,1.497,.83,.656,0xd9ccbc);
    front(-d*.353,.804,.748,1.32,.654,.03,white,48);
  }

  function canopy(x,z,w,d,y,c,fac){
    box(x,y,z,w+1.66,.28,d+1.43,c,0,0,true);
    for(let sign of [-1,1]){
      box(x+sign*(w*.5+.81),y+.06,z,.061,.067,d+1.46,white,54,0,true);
      box(x,y+.051,z+sign*(d*.5+.71),w+1.66,.05,.06,white,54,0,true);
    }
    for(let sign of [-1,1])for(let k of [-1,1])
      box(x+sign*(w*.5-.22),y/2,z+k*(d*.5-.22),.71,y,.71,fac,0,0,true);
  }
  function shop(x,z,w,d,h,sign,c,v,branch){
    let marque
    if(branch){
      const board=document.createElement('canvas')
      board.width=768;board.height=128
      const ctx=board.getContext('2d'),gold='#'+branch.metal.toString(16)
      ctx.fillStyle='#'+branch.color.toString(16).padStart(6,'0')
      ctx.fillRect(0,0,768,128)
      ctx.strokeStyle=gold;ctx.lineWidth=3
      ctx.strokeRect(6,6,756,116)
      ctx.fillStyle=gold
      for(let j=-1;j<=1;j++)ctx.fillRect(71+16*j,52+12*Math.abs(j),11,42-12*Math.abs(j))
      ctx.beginPath();ctx.moveTo(34,52);ctx.lineTo(76,25);ctx.lineTo(118,52);ctx.fill()
      ctx.fillRect(40,97,72,5);ctx.fillRect(134,26,2,76)
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff4d5'
      ctx.font='700 61px serif';ctx.fillText(branch.name.toUpperCase(),442,69,558)
      const map=new T.CanvasTexture(board)
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
      marque=new T.MeshStandardMaterial({map,roughness:.54,metalness:.15,emissive:0xfff2cf,emissiveMap:map,emissiveIntensity:.44})
    }
    const shade=[5.41,6.3,7.54][v.bays]
    box(x,h*.5,z,w-.18,h,d-.28,white,11,shade);
    box(x,.24,z,w+.12,.42,d+.07,0x635b56,0,0,true);
    box(x,h-.41,z,w+.28,.8,d+.31,c);
    for(let side of [-1,1]){
      const edge=x+side*w*.5;
      const mode=v.shop%4,span=Math.min(d*.63,[6.55,7.25,8.57,8.04][mode])
      box(edge+side*.28,h-.61,z,.39,mode===1?1.06:1.29,span,marque?branch.color:white,marque?0:20+sign,0,true)
      if(marque){
        const face=new T.Mesh(new T.PlaneGeometry(span,mode===1?1.06:1.29),marque)
        face.position.set(edge+side*.488,h-.61,z);face.rotation.y=side*PI/2
        scene.add(face)
      }
      if(mode===1||mode===2){
        for(const dir of [-1,1])fine(edge+side*.495,h-.61,z+dir*(span*.5+.14),.082,1.149,.106,c)
        fine(edge+side*.55,h-.006,z,.52,.08,span+.44,iron)
      }
      if(v.district==='downtown'){
        const deep=[1.89,1.28,2.04,1.67][mode]
        box(edge+side*deep*.5,3.48,z,deep,.125,span+.71,c,0,0,'fine')
        for(const k of [-1,1]){
          beam([edge+side*.16,4.64,z+k*span*.438],[edge+side*deep,3.51,z+k*span*.438],.048,iron,'fine')
          fine(edge+side*deep*.81,3.398,z+k*span*.43,.21,.059,.31,white,54)
        }
      }else if(mode&&d>14.5&&!(v.district==='beach'&&side<0&&Math.abs(posMod(z)-50)>16)&&sign!==3){
        const len=Math.min(6.41,d*.314),stripe=mode===3?53:0
        for(const k of [-1,1]){
          const az=z+k*d*.284
          box(edge+side*.839,3.14,az,1.59,.107,len,c,stripe,0,'fine',[0,0,-side*.25])
          fine(edge+side*1.61,2.857,az,.084,.232,len,c,stripe)
          fine(edge+side*1.617,2.752,az,.094,.034,len+.028,ivory)
          for(let f of [-1,1])beam([edge,2.64,az+f*len*.49],[edge+side*1.55,2.952,az+f*len*.49],.043,iron,'fine')
        }
      }
      box(edge,1.65,z,.19,3.24,3.27,iron,0,0,true);
      box(edge+side*.12,1.59,z,.1,3.07,3.05,white,11,0,true);
      for(let i of [-1,1])box(edge+side*.24,1.28,z+i*.18,.08,.59,.058,0xc4aa62,0,0,true);
      for(let k of [-.32,.32])box(edge,h*.47,z+k*d,.25,h*.92,.42,c,0,0,true);
    }
    if(sign===3){
      box(x-w*.5-.47,1.82,z,.071,3.64,6.88,0x77838c,12,0,true);
      box(x-w*.5-.53,2.41,z,.094,.52,6.89,0x21343a,0,0,true);
      box(x-w*.5-.56,.32,z,.09,.41,6.89,white,14,0,true);
    }
    canopy(x,z,w,d,h,c,ivory);
  }
  function apartment(x,z,w,d,sign,coastline=false){
    let c=pick(stucco),accent=pick(accents),levels=sign===3?1:coastline?pick([3,4,5,6,7]):pick([2,3,4,5]);
    const h=3.2*levels+4.57;
    const building=fabric.begin(x,z,w,d,h,'block',posMod(x)<50?-1:1,levels+1,sign);
    const v=building.visual
    c=finish(v,c);accent=trimOf(v,accent)
    sign=({home:0,store:6,diner:19,beach:21,bar:8})[building.hero]??sign
    solid(x,z,w,d,h,building);
    shop(x,z,w,d,4.54,sign,accent,v,building.branch);
    glazing(x,z,w,d,h,levels,c,accent,false,v);
    box(x,4.55+levels*1.6,z,w,levels*3.2,d,c,pick([9,10]),6.4,false,null,[5.58,6.4,7.27][v.bays]);
    box(x,h,z,w+.77,.44,d+.77,ivory);
    box(x,h+.58,z,w*.59,1.08,d*.62,c);
    box(x+w*.21,h+.99,z-d*.1,w*.22,2.05,d*.4,trim,12,0,true);
    // Projecting balcony slabs and tinted balustrades.
    const edge=x-w*.5;
    for(let j=0;j<levels;j++){
      let y=4.7+j*3.2;
      box(x,y,z,w+.9,.21,d+.92,ivory,0,0,true);
      if(coastline||j%2===0){
        box(edge-.68,y,z,1.48,.2,d*.84,ivory,0,0,true);
        const rail=[0x95bdc4,0x657e8e,0x82c2ba,0x8d979c][v.style%4]
        box(edge-1.38,y+.49,z,.08,.78,d*.84,rail,64,0,true);
        if(v.style%4===1||v.style%4===2){
          const side=v.style%4===2&&j%2===0?-1:1
          box(edge-1.462,y+.514,z+side*d*.271,.091,.831,d*.294,c,0,0,'fine')
          for(let a=0;a<4;a++)fine(edge-1.52,y+.514,z+side*(d*.335+.25*a),.081,.878,.072,accent)
        }
        if((j+v.trim)%3===1)for(let k=0;k<4;k++)fine(edge-.76,y+1.58,z+.17*k,1.4,2.99,.092,accent)
        box(edge-1.39,y+.94,z,.12,.094,d*.84,ivory,0,0,true);
        for(let k of [-1,0,1])box(edge-.66,y+.51,z+k*d*.411,1.38,.94,.13,trim,0,0,true);
      }
    }
    for(let k of [-1,1]){
      box(edge-.22,(h+4.6)*.5,z+k*d*.455,.92,h-4.08,.95,accent);
      box(edge-.71,(h+4.6)*.5,z+k*d*.455,.095,h-4.68,.12,white,54,0,true);
    }
    if(coastline){
      let side=roll()<.5?1:-1,high=range(2.9,4.1);
      box(edge+4.3,h+high*.32,z+d*.5*side,7.4,high*.84,.71,white,20+sign);
      for(let k=0;k<3;k++)box(edge+4.3,h-high*.64-.47*k,z+d*.5*side,7.84,.18,.52,accent,0,0,true);
    }
    fabric.end();
  }
  function office(x,z,w,d){
    let s=pick([6,7,8]), c=pick(facade), accent=pick([ivory,0x9eabae,0x5d6b72,0xd5c6b7]);
    let h=pick([28,36,48,55,64,76,84,102,125]);
    const landmark=x>0&&x<50&&z>-100&&z<-50;
    if(landmark)h=166;
    const sign=pick([7,16,18,20,21]),building=fabric.begin(x,z,w,d,h,'office',posMod(x)<50?-1:1,6,sign)
    const v=building.visual,span=[10.6,13.5,15.9][v.bays]
    c=finish(v,c);accent=trimOf(v,accent)
    solid(x,z,w,d,h,building);shop(x,z,w,d,4.88,[7,9,10,11,12,14,15,20][v.shop],accent,v,building.branch);
    box(x,9.72,z,w,9.68,d,c,8,11);
    box(x,14.57,z,w+.9,.45,d+.87,accent);
    const tw=w*range(.77,.95),td=d*range(.79,.96);
    building.tw=td;building.td=tw;building.story=(h-14.67)/(4*Math.max(1,Math.round((h-14.67)/13.5)))
    glazing(x,z,w,d,h,0,c,accent,true,v);towerGlass(x,z,tw,td,h,accent,v,span);
    box(x,(h+14.67)*.5,z,tw,h-14.67,td,c,s,13.5,false,null,span);
    box(x,h,z,tw+.9,.95,td+.86,accent);
    for(let dir of [-1,1])for(let k of [-1,1]){
      box(x+dir*(tw*.5-.42),(h+14)*.5,z+k*(td*.5-.42),1.39,h-13,1.28,accent);
      if(s===6||landmark)box(x+dir*tw*.5,(h+15)*.5,z+k*td*.21,1.66,h-13,1.74,accent);
    }
    if(s!==6){
      for(let l=18;l<h-2;l+=s===7?7:14)box(x,l,z,tw+.45,.44,td+.47,accent);
      for(let side of [-1,1])box(x+side*(tw*.5+.12),(h+15)*.5,z,.29,h-15,.35,white,54);
    }
    box(x,h+1.2,z,tw*.83,2.4,td*.81,0x576673,12,4);
    box(x,h+2.64,z,tw*.84,.46,td*.83,trim);
    if(h>83){
      box(x,h+6,z,tw*.65,8,td*.66,0x859da2,8,11);
      box(x,h+10,z,tw*.65,.34,td*.66,white,54);
      const p=landmark?22:9;
      box(x,h+10+p*.5,z,.46,p,.46,iron);box(x,h+10+p,z,.61,.9,.61,0xdb5240,54);
    }
    fabric.end();
  }
  function villa(x,z,w,d,orientation){
    const base=pick(stucco),h=pick([3.8,3.9,6.8]),s=orientation;
    const building=fabric.begin(x,z,w,d,h,'villa',s,h>6?2:1)
    const v=building.visual,wall=finish(v,base),color=tones[v.trim]
    solid(x,z,w,d,h+1.4,building);villaTrim(x,z,w,d,h,s,color);
    box(x,h*.5,z,w,h,d,wall);
    box(x,.43,z,w+.22,.74,d+.22,0x918579,0,0,true);
    const front=x+s*w*.5;
    box(front,1.39,z,.36,2.76,2.06,color,0,0,true);
    const rim=v.style%2?ivory:color
    const rise=[1.37,.86,1.57,1.12,1.28][v.roof],pitch=Math.atan(2*rise/d)
    const porch=v.style%4===0?d*.671:3.9
    if(v.style%3===1){
      box(front+s*1.99,3.135,z,.24,.32,porch+.31,color,0,0,true)
      for(let i=-2;i<=2;i++)fine(front+s*1.07,3.22,z+i*porch*.203,2.24,.15,.127,ivory)
    }else if(v.style%3===2){
      for(let k of [-1,1])fine(front+s*1.916,1.478,z+1.712*k,.381,2.94,.39,wall)
    }
    for(let i of [-1,1]){
      const e=z+i*d*.475
      fine(front+s*.073,h*.5,e,.14,h-.04,.117,rim)
      fine(front+s*.151,.47,e,.117,.083,.138,iron)
      fine(front+s*.146,h-.43,e,.11,.08,.13,iron)
      if(v.style%2===1){
        box(front+s*.507,2.992,z+i*d*.289,1.04,.11,3.87,color,0,0,'fine',[0,0,-s*.226])
        fine(front+s*.981,2.79,z+i*d*.289,.081,.176,3.89,color)
      }
    }
    box(front+s*.22,1.91,z,.04,.71,1.58,0x2b444b,64,0,true);
    box(front+s*.99,2.99,z,2.12,.24,porch,rim,0,0,true);
    for(let k of [-1,1]){
      box(front+s*1.94,1.54,z+1.73*k,.18,3.08,.18,ivory,0,0,true);
      box(x,1.87,z+k*d*.5,w*.74,1.88,.28,ivory,9,3.75,true);
      box(front,1.92,z+d*k*.289,.23,1.92,3.26,white,11,0,true);
      box(front+s*.13,2.9,z+d*k*.289,.64,.19,3.67,ivory,0,0,true);
      if(h>6)box(front,4.97,z+d*k*.289,.18,1.94,3.26,white,11,0,true);
      box(x,h+rise*.46,z+d*k*.25,w+.97,.25,d*.548,tileRoofs[v.roof],44,2,false,[k*pitch,0,0])
      box(x,h-.14,z+d*k*.514,w+.91,.273,.12,rim)
      box(front+s*.39,h+rise*.46-.116,z+d*k*.25,.14,.274,d*.548,ivory,0,0,true,[k*pitch,0,0]);
    }
    box(x,h+rise*.965,z,w+1,.24,.34,0x7d5640);
    if(v.roof===1||v.roof===3)fine(x+w*.174,h+rise*.46+.186,z-d*.25,w*.25,.134,d*.27,0x293748,0,[-pitch,0,0])
    // Infill under the gable. Match the plaster courses to the two rafters.
    for(let i=0;i<8;i++)fine(front+s*.171,h+rise*(i+.5)*.108,z,.108,rise*.116,d*(.89-i*.108),wall)
    fine(front+s*.232,h+rise*.35,z,.045,rise*.29,.84,white,48)
    box(x-w*.26,h+1.12,z+d*.25,.91,2.42,.81,wall);
    fabric.end();
    const fence=front+s*4.72;
    if(!stream)stock?.villa(fence,z,d,s)
    for(let k of [-1,1]){
      box(fence,.52,z+k*d*.347,.34,.99,d*.494,v.style%2?wall:0xd9cfba);
      for(const f of [.109,.582])box(fence,.61,z+k*d*f,.481,1.21,.462,rim,0,0,true)
      solid(fence,z+k*d*.347,.34,d*.494,1.015);
      box(fence,1.07,z+k*d*.347,.42,.14,d*.494,ivory,0,0,true);

    }
    box(front+s*3.25,.077,z,6.49,.016,3.08,white,2,2,true);
  }
  function container(x,z,y,color){
    box(x,y+1.28,z,11.9,2.56,2.43,color,15,4);
    for(let k of [-1,1]){
      box(x,y+1.28+k*1.19,z,12,.14,2.5,color,0,0,true);
      box(x+5.94*k,y+1.28,z,.1,2.58,2.51,color,0,0,true);
      box(x+6.01*k,y+1.31,z,.07,2.35,.14,iron,0,0,true);
    }
  }
  function port(x,z){
    const colors=[0xb94930,0x6c8882,0x9e4a3b,0x3d6384,0xd5aa61,0x82929c];
    let w=58,d=22,h=range(8,12);
    const b=fabric.begin(x,z-22,w,d,h,'warehouse',0,1)
    const v=b.visual,paint=finish(v,0xbdb9a9),color=tones[v.trim]
    box(x,h*.5,z-22,w,h,d,paint,15,6);
    for(let k of [-1,1]){
      box(x+28.74*k,h*.5,z-10.82,.33,h,.34,iron)
      for(let y=1;y<h-1;y+=2)fine(x+28.74*k,y,z-10.816,.38,.128,.4,0xb59b70)
      for(let j=0;j<3;j++){
        const ax=x+k*(11+j*1.55)
        fine(ax,h-2.67,z-10.89,1.31,.86,.24,white,48)
        fine(ax,h-3.16,z-10.74,1.42,.106,.524,iron)
      }
      for(let j=0;j<2+v.roof%3;j++){
        const cx=x+k*(6+j*3.34)
        box(cx,h+.81,z-27,2.198,1.49,2.011,0x9ca39e,48,0,true)
        box(cx,h+1.569,z-27,2.23,.126,2.076,iron,0,0,true)
      }
    }
    box(x,h-1.061,z-10.82,9.4,1.51,.356,white,20+[16,17,9,18,15,10,11,12][v.shop],0,true)
    box(x-14.92,1.818,z-10.97,4.67,2.32,.111,white,50,0,true)
    for(let i of [-25,-12,12,25])fine(x+i,3.28,z-10.86,.59,6.56,.31,color)
    
    solid(x,z-22,w,d,h,b)
    box(x,1.46,z-10.91,2.34,2.91,.27,0x165564,0,0,true)
    box(x,1.91,z-10.755,1.48,.71,.044,0xb8dded,64,0,true)
    box(x-.7,1.1,z-10.69,.36,.085,.16,0xfcebbb,0,0,true)
    fabric.end()
    box(x,h,z-22,w+.84,.61,d+1,0x5d6972);
    box(x,h-1.24,z-22,w+.25,1.63,d+.17,color);
    for(let i of [-21,-7,7,21]){
      b.doors.push({b,side:1,x:x+i,z:z-11})
      box(x+i,2.89,z-11,7.33,5.79,.38,0x6a7475,12,0,true);
      for(let k of [-1,1])fine(x+i+3.76*k,2.85,z-10.747,.22,5.68,.373,color)
      fine(x+i,4.95,z-10.773,7.33,.33,.076,color)
      box(x+i,5.98,z-10.54,8.01,.28,1.36,iron,0,0,true);
      box(x+i,5.78,z-10.23,3,.14,.26,white,54,0,true);
      box(x+i,1.22,z-10.78,7.39,.46,.11,white,14,0,true);
    }
    box(x-w*.5,h*.54,z-22,.29,3.6,10.6,white,20+[16,17,9,18,15,10,11,12][v.shop]);
    for(let k of [-1,1])for(let j of [-1,1]){
      const a=x+21*k,b=z+16+9*j;
      const n=pick([1,2,3]);
      for(let m=0;m<n;m++)container(a,b,m*2.6,pick(colors));
      solid(a,b,12,2.56,n*2.6);
    }
    for(let k of [-1,1])for(let j=0;j<3;j++){
      box(x+9*k,.023,z+3+j*1.3,3.14,.045,.92,0xa18b6b,5,0,true);
    }
  }
  function gantry(x,z){
    const orange=0xcb5932;
    for(let k of [-1,1]){
      for(let s of [-1,1]){
        let px=x+8*k,pz=z+s*7;
        box(px,1.12,pz,2.08,2.2,4.7,iron);
        solid(px,pz,2.2,4.7,2.2);
        beam([px,1.4,pz],[x+6*k,21,z+6*s],1.45,orange,false);
      }
      box(x+6*k,21,z,1.88,2.34,16,orange);
      beam([x+6*k,21,z],[x+6*k,35,z-3],1.06,orange,false);
      beam([x+6*k,34.6,z-3],[x+6*k,22,z+33],.16,iron,false);
      beam([x+6*k,34.6,z-3],[x+6*k,22,z-13],.16,iron,false);
      box(x+6*k,22,z+10,1.26,1.32,49,orange);
      for(let i=0;i<9;i++)box(x+6*k,22.71,z-12+i*5.6,1.29,.12,2.81,ivory,0,0,true);
    }
    box(x,34.71,z-3,13.1,1.14,1.52,orange);
    for(let k of [-1,1])box(x,21.4,z+6*k,13,2.17,1.19,orange);
    box(x,23.1,z-9,12.3,5.23,7.11,ivory,15,6);
    box(x,21.4,z+20,13.2,1.48,2.51,iron);
    for(let k of [-1,1])box(x+3.57*k,16.37,z+20,.066,10,.066,iron);
    box(x,11.6,z+20,8.57,.86,2.46,white,14,3);
  }
  for(let x of [-75,132,324])gantry(x,425);
  for(let i=-400;i<400;i+=100)for(let j=-400;j<400;j+=100){
    const x=i+50,z=j+50;
    const harbor=i>=-200&&j===300;
    const urban=i>=-100&&i<=100&&j>=-200&&j<=100;
    const special=civic.find(([a,b])=>a===i+14&&j<b&&b<j+100);
    const suburban=!urban&&!harbor&&i!==-400&&!special&&(j<=-200||i===300||i===-300||j>=200);
    box(x,-.271,z,82,.672,82,white,2,3.01);
    if(suburban)box(x,.068,z,72,.008,72,white,4,4);
    if(harbor)port(x,z);
    else if(suburban){
      for(let a of [-1,1])for(let b of [-1,0,1]){
        villa(x+a*19.72,z+b*23.42,17.73,range(13,18),a);
      }
    }else{
      for(let a of [-1,1]){
        const shopfront=a<0?special:null;
        const w=30,px=x+21*a;
        const plots=shopfront?[[shopfront[1],Math.min(34,2*Math.min(shopfront[1]-j-15,j+85-shopfront[1])),shopfront[2]]]:[];
        if(shopfront){
          const [f,d]=plots[0],head=f-d*.5-j-16,tail=j+84-(f+d*.5);
          if(head>=12)plots.push([j+14+head*.5,head]);
          if(tail>=12)plots.push([j+86-tail*.5,tail]);
        }else if(i===-400){
          for(let m of [-1,0,1])plots.push([z+24.6*m,22.55]);
        }else{
          plots.push([z-19,34],[z+19,34]);
        }
        for(let [pz,d,sign] of plots){
          if(urban&&sign==null)office(px,pz,w,d);
          else apartment(px,pz,w,d,sign??pick([6,7,8,9,10,11,12,13,14,15,18,19,20,21]),i===-400);
        }
      }
    }
    if(!harbor)for(let a of [-1,1]){
      for(let n of (i===-400?[16,36,59,82]:[21,64])){
        palm(x+a*39.48,j+n,range(.79,1.18));
      }
      if(!suburban||roll()>.45)palm(x+range(-22,23),z+a*39.52,range(.83,1.33));
    }
  }
  // Cantilever highway signs, aligned with the northbound traffic.
  for(let z of [-321,66,243]){
    box(-389.96,3.85,z,.38,7.7,.38,0x676c6f);
    box(-395.74,7.2,z,11.51,.38,.28,0x757b81);
    box(-395.6,7.32,z+.18,8.26,2.32,.32,white,42);
    for(let k of [-1,1])beam([-390,5.8,z],[-393,7.2,z+k*.16],.21,0x676c6f);
  }

  // North viaduct. Split-direction signs and reflective barriers follow the outer lanes.
  for(const span of [-343,-143,57,257]){
    for(const side of [-1,1]){
      const z=-400+side*9.48
      box(span,3.52,z,.36,7.04,.36,0x66777d)
      box(span,.69,z,.83,1.38,.84,0x848988)
      for(const height of [6.33,7.53])box(span,height,-400,.22,.21,19.18,0x63717a)
      for(let k=0;k<9;k++)beam([span,6.38,-409+k*2],[span,7.48,-407+k*2],.083,0x7f898e)
      const tile=side===1?17:16
      box(span-.25,6.58,-400+side*4.47,.24,2.73,7.93,white,tile)
      box(span+.02,6.58,-400+side*4.47,.13,2.76,7.95,0x4c5a5a)
      box(span-.51,5.18,-400+side*4.47,.69,.11,7.64,iron)
      for(let j of [-2,0,2]){
        box(span-.81,5.29,-400+side*4.47+j,.14,.24,.93,iron)
        box(span-.81,5.44,-400+side*4.47+j,.13,.068,.88,white,54)
      }
      box(span,8.4,-400,1.49,.083,3.8,0x69787e)
    }
  }
  for(let i=-400;i<400;i+=100){
    for(let side of [-1,1]){
      const z=-400+side*9.28,x=i+50
      box(x,.56,z,72,.23,.14,0x97a2a2)
      box(x,.78,z,72,.085,.16,0xbec0b7)
      for(let n=-35;n<=35;n+=5){
        box(x+n,.44,z,.14,.81,.14,iron,0,0,true)
        box(x+n,.727,z-side*.091,.23,.093,.042,0xffb945,54,0,true)
      }
    }
    for(let side of [-1,1]){
      box(400+side*9.22,.54,i+50,.16,.42,66,0x9aa5a5)
      for(let j=-31;j<=31;j+=6)box(400+side*9.22,.38,i+50+j,.19,.73,.15,iron,0,0,true)
    }
  }
  for(let i of [-200,0,200]){
    if(expanded&&!i)continue
    box(i,2.92,-421,.41,5.85,.41,iron)
    box(i,5.9,-421,9.16,3.5,.5,white,18)
  }
  for(let x of [-75,132,324]){
    for(let s of [-1,1]){
      box(x+6*s,35.47,422,.58,.85,.58,0xff5426,54)
      box(x+6*s,22.86,457,.54,.39,.61,0xff5537,54)
      box(x+6*s,20.7,432,1.4,.43,1.84,0xffc670,54)
      for(let k=0;k<6;k++)box(x+6*s,22.25,422+k*6,.18,.18,.28,0xfff1cd,54)
    }
    box(x,20.99,446.39,12.12,.29,.38,0xffbe58,54)
    for(const s of [-1,1])for(let i=0;i<6;i++){
     const a=x+6.73*s,b=427+i*6
     box(a,22,b,.295,.371,.36,white,54)
     box(a,21.11,b,.39,.35,.47,0xffc989,54)
    }
    for(let i=0;i<5;i++)box(x-5+i*2.5,23.33,419.76,1.91,1.17,.23,0x98e9ff,54)
  }
  for(let k=-335;k<=420;k+=50){
    box(k,1.82,433.5,.12,3.64,.12,iron)
    box(k,3.7,433.5,.35,.5,.35,0xffc979,54)
    box(k,3.97,433.5,.41,.085,.41,iron)
  }

  // Sand impressions are pooled and re-used as older tracks disappear.
  function beachTracks(){
    const max=42;
    const impressions=new T.InstancedMesh(new T.CircleGeometry(1,9),new T.MeshBasicMaterial({color:0x51331c,transparent:true,opacity:.24,depthWrite:false}),max*2);
    impressions.count=0;impressions.frustumCulled=false;scene.add(impressions);
    let lastX=0,lastZ=0,lastT=0,slot=0;
    return (x,z,t)=>{
      impressions.visible=x<-353;
      if(onPier(x,z)||x>=-428||x<-479.5||Math.abs(z)>398){lastT=0;return}
      const ds=Math.hypot(x-lastX,z-lastZ);
      if(lastT&&ds<.62)return;
      if(lastT&&ds<2.1&&ds/(t-lastT)<9.8){
        let dx=(x-lastX)/ds,dz=(z-lastZ)/ds,side=slot%2?.107:-.107;
        for(let i=0;i<2;i++){
          const offset=i?.083:-.057;
          temp.position.set(x+dz*side+offset*dx,.005,z-dx*side+offset*dz);
          temp.rotation.set(-PI*.5,Math.atan2(dx,dz),0,'YXZ');temp.scale.set(i?.059:.051,i?.091:.057,1);
          temp.updateMatrix();impressions.setMatrixAt(slot*2+i,temp.matrix);
        }
        slot=(slot+1)%max;impressions.count=Math.min(max*2,impressions.count+2);
        impressions.instanceMatrix.needsUpdate=true;
      }
      lastX=x;lastZ=z;lastT=t;
    };
  }
  const tracks=beachTracks();

  function bin(x,z){
    const link=fabric.part('bin',x,z,.69,1.2,.67)
    stock?.add('can',x,.065,z,z*.035,.82,1.12,.67,white,link)
    if(Math.sin(z*14.9)>.1)stock?.add('sack',x+.051,.061,z+.592,z*.22,.49,.57,.48)
  }
  function shelter(x,z,s){
    for(let side of [-1,1]){
      box(x,.47,z+side*1.57,.52,.9,.096,iron,0,0,true);
      box(x+s*.32,1.44,z+side*2.11,.13,2.83,.13,iron,0,0,true);
    }
    points.push({x,z,kind:'sit',yaw:s*PI/2})
    for(const k of [-1,1])box(x+s*.31,1.45,z+k*1.05,.11,2.32,2.07,0x718592,64,0,true);
    box(x+s*.22,1.76,z,.09,.87,3.82,white,37,0,true);
    box(x,2.89,z,1.73,.2,4.8,iron,0,0,true);
    box(x,2.74,z,1.42,.11,4.09,white,54,0,true);
    box(x,.52,z,.56,.091,3.98,0x5c695e,0,0,true);
    fabric.group('sign',x,z-2.95,.39,3.24,.23,undefined,()=>{
      box(x,1.63,z-2.95,.085,3.22,.085,iron,0,0,true);
      box(x,2.79,z-2.95,.39,.74,.21,white,43,0,true);
    })
    for(let k of [-1,1]){
      fine(x,1.49,z+k*2.17,1.41,2.56,.16,iron);
      fine(x,1.61,z+k*2.268,1.22,1.93,.041,white,66);
      fine(x,2.64,z+k*2.29,1.27,.075,.13,white,54);
    }
    fine(x,2.88,z,1.78,.084,4.83,0xd59832);
    fine(x-s*.83,2.87,z,.112,.431,4.77,0x2d5c63);
    fine(x-s*.9,2.85,z,.044,.36,2.9,white,49);
  }
  function lookout(x,z){
    const frame=0xe8ddc0,tint=pick([0xe5b246,0x26a898,0xb84937]);
    for(let s of [-1,1])for(let k of [-1,1]){
      beam([x+s*1.93,.06,z+k*2.53],[x+s*1.64,2.36,z+k*2.27],.18,0x86694d);
      beam([x+s*1.93,.06,z+k*2.53],[x-s*1.64,2.36,z+k*2.27],.12,0x86694d);
    }
    box(x,2.34,z,4.48,.29,5.68,frame,5,2,true);
    box(x,2.97,z,3.1,1.11,3.8,tint,15,0,true);
    box(x,4.02,z,3.1,1.04,3.79,white,11,0,true);
    box(x,4.61,z,4.35,.24,5.1,frame,0,0,true,[0,0,.052]);
    for(let j=0;j<11;j++)box(x+2.46+j*.225,2.31-j*.213,z,1.45,.105,.27,0x967359,0,0,true,[0,PI*.5,0]);
    box(x,5.85,z, .07,2.42,.07,frame,0,0,true);
    box(x,6.54,z+.57,.029,.72,1.12,tint,0,0,true);
    solid(x,z,3.4,3.86,4.57);
  }
  for(let j=-400;j<400;j+=100){
    for(let i of [27,71]){
      const px=-426.94,pz=j+i;
      box(px,1.97,pz,.092,3.94,.092,iron,0,0,true);
      box(px,.44,pz,.22,.86,.22,iron,0,0,true);
      box(px,4.05,pz,.38,.46,.38,white,54,0,true);
      box(px,4.32,pz,.48,.1,.48,iron,0,0,true);
    }
    bin(-425,j+38);bin(-425,j+62);bin(-390.22,j+24);
    if(j%200===0){
      shelter(-410.457,j+55,-1);
      lookout(-452,j+77);
    }
    for(let k=0;k<5;k++){
      const z=j+18.72*k+5.4;
      if(z>39&&z<61||expanded&&Math.abs(z+300)<12.5)continue;
      points.push({x:-427.45,z,kind:'lean',yaw:PI/2})
      box(-428,.34,z,.14,.64,5.24,0x7f674a,5,1.64,true);
      for(let i of [-1,1])box(-428,.51,z+2.47*i,.2,.97,.2,0x907957,0,0,true);
    }
    for(let i=-300;i<=300;i+=100){
      const x=i+9.71,z=j+26.34;
      parkingMeter(x,z);
      if((i+j)%200===0)bin(x,j+16);
      if((i+j)%300===0)shelter(i-10.42,j+42,-1);
      if(j<=-200&&i!==0){
        const y=8.5;
        box(i-10.42,y/2,j+12,.17,y,.17,0x5e5043,0,0,true);
        box(i-10.42,y-.41,j+12,1.99,.13,.115,iron,0,0,true);
        for(let q of [-.77,.79])for(let k=0;k<6;k++){
          let segment=t=>[i-10.42+q,y-.27-1.62*Math.sin(t*PI),j+12+t*100];
          beam(segment(k/6),segment((k+1)/6),.025,iron);
        }
      }
    }
  }

  // Container carriers anchored outside the navigable channel.
  function freighter(x,z,hull){
    box(x,1.71,z,93,5.32,17.5,hull);
    box(x,.09,z,94,1.23,17.73,0x9b4030);
    box(x,4.11,z,94.1,.72,18.3,0xd8d3c6);
    for(let side of [-1,1]){
      box(x+50,2.24,z+5.08*side,13,4.39,8.46,hull,0,0,false,[0,side*.49,0]);
      box(x+50,4.26,z+4.93*side,13.24,.49,8.57,ivory,0,0,false,[0,side*.49,0]);
    }
    box(x-37,9,z,11.5,9.2,11.56,ivory,9,6);
    box(x-37,14.04,z,12.7,2.13,15.82,white,11,4);
    box(x-37,15.28,z,13.55,.54,16.13,ivory);
    box(x-38,19,z,.27,8,.27,iron);
    box(x-38,20.16,z,.24,.23,8.72,iron);
    box(x-38,22.82,z,.58,.54,.58,white,54);
    box(x-43,10,z,4.48,12.83,4.46,0xcb5133);
    box(x-43,16.21,z,4.52,1.12,4.47,iron);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const h=pick([2,3,4]);
      for(let k=0;k<h;k++)box(x-23+i*12.1,5.69+k*2.57,z+j*3.58-5.4,11.86,2.54,3.52,pick([0x356080,0xaf503d,0xc49e59,0x7c847c,0x7a978c]),15,4);
    }
  }
  freighter(expanded?708:-207,expanded?1218:696,0x31455a);freighter(expanded?906:157,expanded?1240:682,0x33424a);
  for(const z of [-315,-183,35,143,337]){
    const x=-range(675,704)-(expanded?570:0);
    box(x,.59,z,13.69,2.19,4.61,ivory);
    box(x,1.86,z,7.2,1.26,3.45,0x3f596a,11,0);
    box(x,2.52,z,7.94,.19,3.68,ivory);
    box(x-1,8.67,z,.16,14.13,.16,ivory);
    for(let i=0;i<15;i++){
      const w=6.31*(1-i/15);
      box(x-1+w*.5,3.35+i*.81,z,w,.824,.14,i===2?0xb64c2c:trim);
      box(x-2-w*.45,3.35+i*.81,z,w*.9,.824,.16,i===2?0xb64c2c:trim);
    }
  }
  for(let x=-375;x<425;x+=25){
    if([-150,50,250].includes(x))continue;
    box(x,.37,434.2,.47,.63,.51,iron,0,0,true);
    box(x,.71,434.2,.92,.2,.66,iron,0,0,true);
    box(x,.079,434.33,5.7,.021,1.34,white,14,1.3,true);
  }
  for(let x of [-202,-100,5,96,185,expanded?273:298,368]){
    const height=pick([1,2,3]);
    for(let k=0;k<height;k++)container(x,428,.07+k*2.6,pick([0xaa452d,0x366279,0x819294,0xdfab49]));
    solid(x,428,12.15,2.63,height*2.6);
    for(let i=0;i<3;i++){
      let px=x+6.4+i*1.75;
      fabric.surfaces.push({x:px,y:.67,z:426,w:1.23,d:1.16,h:1.21,material:'wood'})
      if(i===1)stock?.add('barrel',px,.067,426,x*.127,.82,1.21,.82)
      else for(let r=0;r<2;r++)stock?.add('crate',px,.064+r*.602,426,PI*.5,.98,.603,1.23)
    }
  }

  function agave(x,y,z,scale){
    const yaw=roll()*TAU
    if(!onPier(x,z))stock?.bed(x,y,z,scale,yaw)
  }
  function planter(x,z,length,wood=false){
    box(x,.312,z,.92,.57,length,wood?0x956b49:0xa9a69b,wood?5:0,1.7,true);
    box(x,.607,z,.99,.12,length+.12,wood?0x75533e:trim,0,0,true);
    box(x,.68,z,.83,.034,length-.08,0x48301e,0,0,true);
    for(let k=-length*.5+.37;k<length*.5;k+=.56)agave(x,.66,z+k,range(.49,.86));
  }
  for(let j=-400;j<400;j+=100){
    planter(-411.34,j+32,5.4,true);planter(-412.12,j+83,4.1,true);
    planter(-389.82,j+43,3.2);planter(-389.81,j+70,4.1);
    for(let k=0;k<22;k++){
      const z=j+range(4,95),x=range(-433,-428.45);
      agave(x,0,z,range(.35,.97));
    }
    for(let i=-300;i<=300;i+=100){
      if(j===300&&i>=-200)continue;
      if((i+j)%200===0)planter(i+9.85,j+51,3.35);
      if(i===300||j<=-200)for(let sign of [-1,1])for(let k=0;k<4;k++){
        agave(i+50+sign*31.81,.06,j+39.4+24.17*k-24,range(.72,1.13));
      }
    }
  }
  // Street-level retail and coastal wayfinding.
  function blade(edge,z,sign){
    for(let y of [4.22,7.69])box(edge-.82,y,z,1.58,.12,.13,iron,0,0,true);
    box(edge-1.71,5.91,z,1.05,4.2,.44,white,55+sign,0,true);
    box(edge-1.74,8.02,z,1.21,.12,.49,iron,0,0,true);
    box(edge-1.74,3.81,z,1.21,.12,.49,iron,0,0,true);
  }
  for(const [x,z,s] of civic){
    blade(x,z-6.3,s);
    if(s===5){
      box(x-1,8.23,z,.41,3.82,3.82,white,63,0,true);
      box(x-1.4,8.23,z,.34,3.86,3.86,white,63,0,true);
    }
    if(s===3){
      box(x-2.48,.081,z,4.93,.052,7.65,white,1,5,true);
      for(let k of [-1,1])box(x-2.5,.116,z+3.7*k,4.95,.022,.31,white,14,1,true);
    }
  }
  for(let j=-400;j<400;j+=100){
    for(let sign of [-1,1]){
      const z=j+50+24.6*sign;
      for(let k of [-1,1]){
        const x=-386.79,pz=z+k*5;
        box(x,3.28,pz,1.7,.11,3.87,white,13,0,true,[0,0,.26]);
        box(x-.82,2.955,pz,.072,.263,3.87,white,13,0,true);
        box(x+.11,.57,pz,.44,1.1,.44,0x975948,0,0,true);
        agave(x+.11,1.09,pz,.75);
      }
      if(sign<0)blade(-386,z-5.88,6);
      for(let k=0;k<3;k++)box(-385.45+k*.97,4.88,z+11.44,.89,.67,.37,white,48,0,true);
    }
    let x=-414.18,z=j+17.5;
    box(x,2.92,z,.092,5.82,.092,iron,0,0,true);
    box(x-.79,5.83,z,1.64,.082,.1,iron,0,0,true);
    box(x-.82,4.78,z,1.42,1.93,.052,white,62,0,true);
    for(let k of [-1,1]){
      fabric.group('sign',-400+9.8*k,j+50,.69,3.58,.141,undefined,()=>{
        box(-400+9.8*k,1.76,j+50,.082,3.52,.082,iron,0,0,true);
        box(-400+9.8*k,3.19,j+50,.69,.81,.113,white,47,0,true);
      })
    }
    for(let i=-400;i<=400;i+=100){
      for(let lane of [-1,1]){
        const px=i+lane*2.31,pz=j+50-lane*30;
        box(px,.011,pz,.245,.017,3.28,ivory,0,0,true);
        for(let k of [-1,1])box(px+.45*k,.012,pz-lane*.91,.25,.018,1.91,ivory,0,0,true,[0,k*lane*.52,0]);
      }
    }
  }

  function parkingMeter(x,z,...args){fabric.group('meter',x,z,.25,1.6,.28,undefined,()=>parkingMeterParts(x,z,...args))}
  function parkingMeterParts(x,z){
    fine(x,.133,z,.196,.156,.196,0x5b6667);
    fine(x,.614,z,.092,1.003,.092,0x75838a);
    fine(x,1.149,z,.138,.244,.154,0x51595c);
    fine(x,1.335,z,.192,.334,.269,0x425059);
    fine(x,1.531,z,.191,.069,.221,0x697275);
    fine(x,1.568,z,.183,.037,.156,0x6d767a);
    for(let k of [-1,1]){
      fine(x+k*.099,1.394,z,.019,.134,.214,0x1a2327);
      fine(x+k*.111,1.408,z,.012,.074,.159,0x9aa993);
      fine(x+k*.103,1.291,z,.024,.033,.127,0x252a2b);
      fine(x+k*.117,1.228,z,.035,.039,.048,0xc0aa80);
    }
  }
  function papers(x,z,...args){fabric.group('box',x,z,.63,1.3,.62,undefined,()=>papersParts(x,z,...args))}
  function papersParts(x,z,side,paint){
    fine(x,.146,z,.52,.137,.57,0x424b48);
    fine(x,.42,z,.243,.52,.26,paint);
    fine(x,.891,z,.54,.691,.573,paint);
    fine(x,1.248,z,.59,.062,.607,0x405059);
    fine(x+.283*side,.87,z,.034,.524,.501,0x232e30);
    fine(x+.304*side,.861,z,.011,.446,.413,white,65);
    fine(x+.311*side,1.151,z,.033,.057,.412,0x758489);
    fine(x+.321*side,1.151,z+.047,.053,.024,.19,0x223133);
    fine(x+.342*side,.848,z-.231,.054,.229,.032,iron);
  }
  function cafe(x,z,side){
    fine(x,.158,z,.46,.159,.46,iron);
    fine(x,.478,z,.081,.763,.081,iron);
    fine(x,.879,z,.833,.072,.841,0xa26b46);
    fine(x,.933,z,.829,.034,.828,0xc79362);
    fine(x,.989,z,.18,.094,.18,0xc6b494);
    for(let i of [-1,1]){
      const atZ=z+i*.85;
      stock?.add('chair',x,.067,atZ,i>0?PI:0,.54,.979,.57,i>0?0xf5e5c8:0xfaf8eb)
    }
    fine(x+side*.514,.47,z,.094,.731,2.44,0x39565b);
    fine(x+side*.514,.86,z,.104,.082,2.49,0x263539);
    for(let q of [-1,1])fine(x+side*.514,.522,z+q*1.22,.083,.91,.083,iron);
  }
  function lampsAndWires(x,j,k){
    const y=7.47;
    fine(x,y*.5,j+22,.162,y,.162,0x805e40);
    fine(x,y-.31,j+22,1.91,.129,.155,0x574c3c);
    fine(x+.084,1.51,j+22,.013,.342,.162,white,51);
    fine(x+.3,y-1.41,j+22,.43,.79,.42,0x7b8885);
    fine(x+.3,y-1.01,j+22,.52,.067,.5,0x566364);
    fine(x,y-1.84,j+22,.85,.073,.13,iron);
    for(let offset of [-.74,.75]){
      fine(x+offset,y-.165,j+22,.127,.264,.124,0xa5aa89);
      if(k)for(let seg=0;seg<8;seg++){
        const q=t=>[x+offset,y-.074-1.07*Math.sin(PI*t),j+22+t*50];
        beam(q(seg/8),q((seg+1)/8),.029,0x232b2a,'fine');
      }
    }
  }
  for(let j=-400;j<400;j+=100){
    for(let offset of [20.8,38.2,57.7,76.7])parkingMeter(-390.216,j+offset);
    papers(-390.17,j+84.21,1,0xd55b32);papers(-390.18,j+85.07,1,0x3a8196);
    papers(-411.3,j+60.16,-1,0xc38636);
    bin(-410.61,j+17.1);bench(-410.76,j+38.43);
    for(const dz of [14,29,51,73,89])stock?.add('lamp',-426.9,.068,j+dz,PI*.5,.76,4.29,.45)
    if(j!==100)for(let offset of [19.91,80.13])cafe(-387.05,j+offset,-1);
    for(let i=-300;i<=300;i+=100){
      if(i>=-200&&j===300)continue;
      if((i+j)%200===0){
        papers(i-9.8,j+28.26,-1,0xc15f3a);papers(i-9.8,j+29.1,-1,0x26686d);
        bench(i-10.27,j+58);
        parkingMeter(i+9.81,j+73.3);
      }
      if(j<100&&j>=-200&&i>=-100&&i<=100){
        parkingMeter(i+9.82,j+39.1);parkingMeter(i-9.82,j+19.64);
        planter(i-9.98,j+67.28,3.98);
      }
    }
    if(j>=-300&&j<300){
      lampsAndWires(-390.41,j+1,true);
      lampsAndWires(-390.41,j+51,j<200);
    }
  }

  fixtures(fabric,box)
  if(expanded){
    stream=districtStream(scene,fabric,cube,material)
    region=buildRegion({scene,stock,assets:scans.assets,box,beam,solid,fabric,light,bench,palm,villa,apartment,office,container,gantry,freighter,port,uniforms})
    stream.finish()
  }
  stock?.finish()

  // A single depth-tested draw for haze around the actual lamp heads.
  const glowGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  glowGeo.setAttribute('bulb',new T.InstancedBufferAttribute(new Float32Array(bulbs),3))
  glowGeo.instanceCount=bulbs.length/3
  const glow=new T.Mesh(glowGeo,new T.ShaderMaterial({
    uniforms:{night:uniforms.night,rainfall:uniforms.rainfall},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 bulb;uniform float night,rainfall;varying float power;varying vec2 offset;
    void main(){
      vec4 center=viewMatrix*vec4(bulb,1.);
      float d=length(center.xyz);
      power=night*(1.-smoothstep(48.,86.,d));
      offset=position.xy*2.;
      center.xy+=offset*(1.24+.017*d+rainfall*.72);
      gl_Position=projectionMatrix*center;
    }`,
    fragmentShader:`varying float power;varying vec2 offset;
    void main(){
      float r=length(offset);
      float halo=exp(-5.8*r)*.65+exp(-32.*r)*2.4;
      gl_FragColor=vec4(1.,.59,.26,power*halo*(1.-smoothstep(.7,1.,r)));
    }`
  }))
  glow.frustumCulled=false;scene.add(glow)

  // Split static geometry into cells. Every cell and detail tier has independent
  // bounds, so the render and shadow cameras can cull them separately.
  const {palms,leaves}=makePalms(scans,uniforms)
  const layers=[];
  for(let cell of chunks.values()){
    let draws={x:cell.x,z:cell.z};
    for(let level of ['base','detail']){
      const src=cell[level];
      if(!src.length)continue;
      const geo=cube.clone(), tiles=new Float32Array(src.length*4);
      const mesh=new T.InstancedMesh(geo,material,src.length);
      for(let i=0;i<src.length;i++){
        mesh.setMatrixAt(i,src[i].matrix);mesh.setColorAt(i,src[i].color);tiles.set(src[i].tile,i*4);
      }
      geo.setAttribute('cityTile',new T.InstancedBufferAttribute(tiles,4));fabric.bind(mesh,src);
      mesh.receiveShadow=true;mesh.castShadow=true;mesh.computeBoundingSphere();
      scene.add(mesh);draws[level]=mesh;
    }
    if(cell.trees.length)for(let i=0;i<2;i++){
      const mesh=new T.InstancedMesh(palms[i],leaves,cell.trees.length);
      cell.trees.forEach((m,j)=>{mesh.setMatrixAt(j,m);m.tree.parts.push({mesh,slot:j,matrix:m})});
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();
      scene.add(mesh);draws['tree'+i]=mesh;
    }
    layers.push(draws);
  }
  chunks.clear();
  const nearLayers=[];
  for(const cell of closeCells.values()){
    const src=cell.items,geo=cube.clone(),tiles=new Float32Array(src.length*4);
    const mesh=new T.InstancedMesh(geo,material,src.length);
    for(let i=0;i<src.length;i++){
      mesh.setMatrixAt(i,src[i].matrix);mesh.setColorAt(i,src[i].color);tiles.set(src[i].tile,i*4);
    }
    geo.setAttribute('cityTile',new T.InstancedBufferAttribute(tiles,4));fabric.bind(mesh,src);
    mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
    nearLayers.push({x:cell.x,z:cell.z,mesh});
  }
  closeCells.clear();
  function update(x,z,t,night,wet,preset,sunDir,weather=0){
    glow.visible=night>.01
    uniforms.rainfall.value=T.MathUtils.smoothstep(weather,.58,.92)
    seaUpdate(x,z,preset)
    stream?.update(x,z,preset)
    region?.update(x,z,t,night,wet,preset,sunDir)
    tracks(x,z,t);
    stock?.update(x,z,t,night,wet,preset,sunDir)
    uniforms.night.value=night;uniforms.wet.value=wet;uniforms.now.value=t;

    if(sunDir)uniforms.sunDir.value.copy(sunDir);
    const rangeM=[57,87,123][preset];
    for(const o of nearLayers){
      const dx=Math.max(Math.abs(x-o.x)-30,0),dz=Math.max(Math.abs(z-o.z)-30,0);
      const squared=dx*dx+dz*dz;
      o.mesh.visible=squared<rangeM*rangeM;
      o.mesh.castShadow=squared<(preset===0?480:preset===1?1740:5000);
    }
    for(const o of layers){
      let dx=Math.max(Math.abs(x-o.x)-100,0),dz=Math.max(Math.abs(z-o.z)-100,0);
      const d=Math.hypot(dx,dz);
      if(o.base){o.base.visible=d<[370,480,620][preset];o.base.castShadow=d<239}
      if(o.detail){o.detail.visible=d<[92,146,215][preset];o.detail.castShadow=d<[38,87,161][preset]}
      if(o.tree1){
        const hi=d<[38,78,114][preset];
        o.tree1.visible=hi;
        o.tree0.visible=!hi&&d<[250,360,470][preset];
        o.tree0.castShadow=d<204;
      }
    }
  }
  fabric.finish()
  return {boxes,update,fabric,region:stream,illuminate:region?.illuminate};
}
