// Original phone wallpapers. Render the palm leaves and reflections once at
// Retina density. No image files, fonts, readbacks or on-disk cache required.
const {sin,cos,PI}=Math
const palettes=[
 ['#0c233e','#974e78','#ff9060','#ffde91','#472f50','#12223d','#123657'],
 ['#0e3046','#208693','#ffcc85','#fff3a2','#226570','#10304a','#256f7b'],
 ['#211d42','#544391','#ee7794','#ffa770','#47265e','#161a39','#453964'],
 ['#0d2538','#205175','#6daa9f','#e0f2b5','#1d4762','#0b2033','#225255']
]
const cache=new Map()
function artwork(style){
 if(cache.has(style))return cache.get(style)
 const surface=document.createElement('canvas')
 surface.width=1024;surface.height=512
 const c=surface.getContext('2d')
 if(!c.createLinearGradient?.(0,0,0,1)?.addColorStop)return null
 c.scale(2,2)
 const [sky,crest,haze,sun,far,dark,sea]=palettes[style]
 let seed=344+style
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function gradient(stops,start,end){
  const g=c.createLinearGradient(0,start,0,end)
  for(const [at,col] of stops)g.addColorStop(at,col)
  return g
 }
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function outline(x,y,points,fill){
  c.beginPath();c.moveTo(x,y)
  for(const p of points)c.lineTo(...p)
  c.closePath();c.fillStyle=fill;c.fill()
 }
 function line(x,y,u,v,k,color){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=k;c.stroke()
 }
 const sx=[364,370,306,357][style],sy=[139,119,150,100][style]
 rect(0,0,512,182,gradient([[0,sky],[.5,crest],[.87,haze],[1,sun]],0,185))
 c.fillStyle=sun;c.beginPath();c.arc(sx,sy,style===3?28:40,0,PI*2);c.fill()
 for(let i=0;i<39;i++){
  const x=rand()*520,y=76+rand()*80
  rect(x,y,rand()*99,rand()*2.5,haze+'40')
 }
 // Two receding silhouettes, clocktower, mast and illuminated balconies.
 for(let row=0;row<2;row++){
  const color=row?dark:far
  for(let x=-4;x<516;){
   const w=6+rand()*21,h=(31+29*row)*Math.pow(rand(),2)+8
   const y=182-h*(Math.abs(sx-x)>80?1:.3)
   rect(x,y,w,184-y,color)
   if(y<150){
    rect(x+w*.18,y-5,w*.58,6,color)
    if(rand()>.48)rect(x+w*.4,y-19,1.1,15,color)
   }
   if(row)for(let j=1;j<(180-y)/5;j++){
    if(rand()>.48)rect(x+3,y+j*5,w*.55,.8,sun+'87')
   }
   x+=w-1
  }
 }
 if(style===1||style===2){
  for(const x of [201,357]){
   rect(x,100,5,82,dark)
   for(const s of [-1,1])for(let i=1;i<7;i++)line(x+2,100+i*6,x+2+s*12*i,158,.95,dark)
  }
  rect(112,158,324,4,dark)
 }
 rect(0,182,512,82,gradient([[0,sea],[1,sky]],182,256))
 for(let i=0;i<340;i++){
  const x=rand()*512,y=182+rand()*71,over=Math.abs(x-sx)<(y-165)*.73
  rect(x,y,rand()*18+5,.4+rand()*1.5,over?sun+'af':(i%2?dark+'ae':haze+'42'))
 }
 for(let i=0;i<5;i++){
  const x=215+i*17+rand()*16,y=118+sin(i)*8+rand()*10
  outline(x-6,y-3,[[x,y-.5],[x+6,y-4],[x,y+1.4]],dark)
 }
 function palm(x,y,r,lean){
  c.save();c.translate(x,y);c.scale(r,r)
  c.beginPath();c.moveTo(-lean-10,220);c.quadraticCurveTo(-lean*.4,41,-3,0)
  c.lineTo(3,0);c.quadraticCurveTo(-lean*.35,41,-lean+8,220);c.fillStyle=dark;c.fill()
  for(let j=0;j<12;j++){
   const s=j%2?1:-1
   c.save();c.scale(s,1);c.rotate((j>>1)*.34-.8+rand()*.3)
   const w=47+rand()*42
   const length=p=>-74*p+97*p*p
   for(let i=0;i<29;i++){
    const k=i/30,t=(i+1)/30,l=Math.sin(PI*k)*10+(1-k)*(9+rand()*10)
    outline(k*w,length(k),[[t*w+1,length(t)],[t*w+l*.48,length(t)+l],[k*w+2,length(k)+l*.4]],dark)
   }
   c.restore()
  }
  c.restore()
 }
 if(!style){palm(45,96,.92,57);palm(462,83,1.12,-54);palm(505,151,.64,-16)}
 else if(style===3){palm(435,72,1.3,-78);palm(370,127,.78,-31)}
 else palm(484,114,1,-48)
 rect(0,0,512,256,gradient([[0,'#07131fe0'],[.48,'#07131f00'],[.82,'#07131f00'],[1,'#07131f']],0,256))
 cache.set(style,surface)
 return surface
}

export function coast(c,x,y,w,h,style=0,r=0){
 const bg=artwork(style)
 c.save();c.beginPath()
 if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)
 c.clip()
 if(bg)c.drawImage(bg,x,y,w,h)
 else{c.fillStyle='#183149';c.fillRect(x,y,w,h)}
 c.restore()
}

// Guillóche engraving on the virtual bank card.
export function waves(c,x,y,w,h,accent){
 c.save()
 c.beginPath();c.roundRect(x,y,w,h,18);c.clip()
 c.lineWidth=.82;c.strokeStyle=accent
 for(let j=0;j<20;j++){
  c.beginPath()
  for(let i=-1;i<16;i++){
   const u=x+w*(.49+i*.045),v=y+h*(.1+.055*j+.32*cos(j*.062+i*.38))
   i<0?c.moveTo(u,v):c.lineTo(u,v)
  }
  c.stroke()
 }
 c.restore()
}

