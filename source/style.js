import {symbol} from './marks.js'
export const ink='#07131f',panel='#101f30',card='#1c3043',mint='#62eed8',gold='#ffb665',coral='#ff806c',paper='#fff8ea',mute='#afc4d5',edge='#344b60'
export const clock=g=>[Math.floor(g.hour),Math.floor((g.hour%1)*60)].map(n=>('0'+n).slice(-2)).join(':')
export const cash=v=>'$'+Math.round(v||0).toLocaleString('en-US')
export const metrics={space:8,small:12,label:14,body:16,head:24,title:38,radius:12,outer:22,hover:100,enter:210,leave:155}
export const ease=v=>1-Math.pow(1-Math.min(1,Math.max(0,v)),3)
export const family='system-ui, sans-serif',display='"Arial Black",system-ui,sans-serif'
export function toolkit(g,canvas){
 const c=canvas.getContext('2d')
 const tools={c,W:1300,H:806,scale:1,size:()=>({W:tools.W,H:tools.H})}
 let actions=[],buttons=[],focus=0,keyboard=true,pointer={x:-1,y:-1},hover='',previous='',slide=null,paintAt=0
 function box(x,y,w,h,col,r=0){
  if(w<=0||h<=0)return
  c.fillStyle=col
  if(!r){c.fillRect(x,y,w,h);return}
  c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function stroke(x,y,w,h,col,r=12,lineWidth=1){
  c.strokeStyle=col;c.lineWidth=lineWidth;c.beginPath();c.roundRect(x,y,w,h,r);c.stroke()
 }
 function dot(x,y,r,col){if(r<=0)return;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function path(arr,col,width=0){
  c.beginPath()
  for(let i=0;i<arr.length;i++)i?c.lineTo(...arr[i]):c.moveTo(...arr[i])
  if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}else{c.closePath();c.fillStyle=col;c.fill()}
 }
 function font(size,weight,face){return weight+' '+size+'px '+(face===display?display:family)}
 function txt(s,x,y,size=16,col=paper,weight=600,align='left',face=family,spacing=0,mw){
  if(s==null||s==='')return
  c.fillStyle=col;c.font=font(size,weight,face);c.textAlign=align;c.textBaseline='middle'
  if(spacing)c.letterSpacing=spacing+'px'
  if(mw)c.fillText(String(s),x,y,mw);else c.fillText(String(s),x,y)
  if(spacing)c.letterSpacing='0px'
 }
 const caps=(s,x,y,col=paper,size=11,align='left',max)=>txt(String(s).toUpperCase(),x,y,size,col,790,align,family,1.28,max)
 const fit=(s,x,y,w,size=16,col=paper,weight=600,align='left')=>txt(s,x,y,size,col,weight,align,family,0,Math.max(1,w))
 function lineText(s,x,y,maxw,size,col=paper,weight=500){
  c.font=font(size,weight)
  let line=''
  for(const word of String(s||'').split(' ')){
   if(line&&c.measureText(line+' '+word).width>maxw){txt(line,x,y,size,col,weight);y+=size*1.33;line=''}
   line+=(line?' ':'')+word
  }
  txt(line,x,y,size,col,weight);return y
 }
 function icon(name,x,y,size=20,col=paper,weight,fill){symbol(c,name,x,y,size,col,weight,fill)}
 // Same paths and transforms as site/eciv.svg. Never blit a file URL into
 // the HUD. A local SVG image can make a canvas unreadable for recordings.
 let logoPaths
 function logo(x,y,w){
  if(typeof Path2D==='undefined'||!c.createLinearGradient)return txt('ECIV CITY',x,y+w*.11,w*.18,paper,900,'left',display)
  logoPaths??=[
   new Path2D('M4 48a45 45 0 0 1 90 0C64 36 43 68 4 48Zm1 8c34 16 58-12 88 0l-2 8C64 54 44 82 7 64Z'),
   new Path2D('M10 73c32 10 51-13 77-2l-6 8c-20-6-41 12-60 4Zm20 17c17-2 29-9 43-5-13 11-29 12-43 5Z'),
   new Path2D('M0 0h44v14H17v13h21v14H17v14h27v15H0Zm51 9 9-9h31l8 8v18H82V14H68v41h14V43h17v18l-9 9H59l-8-8ZM105 0h17v70h-17Zm22 0h18l8 46 9-46h18l-17 70h-21Z'),
   new Path2D('M51 9 60 0h31l8 8v18H82V14H68v41h14V43h17v18l-9 9H59l-8-8ZM105 0h17v70h-17Zm23 0h49v15h-16v55h-17V15h-16Zm52 0h18l9 25 9-25h19l-19 43v27h-18V43Z')
  ]
  c.save();c.translate(x,y);c.scale(w/460,w/460)
  const sun=c.createLinearGradient(0,3,0,70)
  sun.addColorStop(0,'#ffce75');sun.addColorStop(1,'#ff705c')
  c.fillStyle=sun;c.fill(logoPaths[0]);c.fillStyle=mint;c.fill(logoPaths[1])
  c.translate(115,15);c.transform(1,0,Math.tan(-Math.PI/18),1,0,0)
  c.fillStyle=paper;c.fill(logoPaths[2])
  c.translate(150,0);c.scale(.81,1);c.fill(logoPaths[3]);c.restore()
 }
 function bounds(a,x,y){return x>=a.x&&y>=a.y&&x<=a.x+a.w&&y<=a.y+a.h}
 function register(x,y,w,h,fn,key){
  y+=tools.offsetY||0
  const b={x,y,w,h,fn}
  if(key){b.index=actions.length;actions.push(b)}
  buttons.push(b)
  if(!keyboard&&bounds(b,pointer.x,pointer.y)){
   if(key)focus=b.index
   hover=(b.index??'m')+':'+Math.round(x)+'/'+Math.round(y);return true
  }
  return key&&keyboard&&focus===b.index
 }
 function zone(x,y,w,h,fn,active=true){return active&&register(x,y,w,h,fn,false)}
 function hit(x,y,w,h,fn,disabled=false){return !disabled&&register(x,y,w,h,fn,true)}
 function btn(x,y,w,h,label,fn,right='',primary=false,disabled=false,mark){
  const over=hit(x,y,w,h,fn,disabled)
  const bg=disabled?'#18283a':over?mint:primary?gold:card
  const fg=disabled?mute:over||primary?ink:paper,pad=w>104?15:10
  box(x,y,w,h,bg,Math.min(h*.32,11))
  if(!primary&&!over&&!disabled)stroke(x+.5,y+.5,w-1,h-1,'#ffffff12',Math.min(h*.32,11))
  const detail=String(right??'')
  c.font=font(13,640)
  const space=detail?Math.min(w*.49,c.measureText(detail).width+4):0
  const left=x+pad+(mark?28:0),size=h<37?13.5:15.5
  if(mark)icon(mark,x+pad+9,y+h*.5,18,fg)
  if(w<=64&&!mark&&!detail&&label.length===1)txt(label,x+w*.5,y+h*.5,21,fg,700,'center')
  else fit(label,left,y+h*.5+.3,w-2*pad-(mark?28:0)-(space?space+10:0),size,fg,700)
  if(space)fit(detail,x+w-pad,y+h*.5+.3,space,13,fg===paper?mint:fg,640,'right')
  return over
 }
 function resetFocus(){buttons=[];actions=[];focus=0;previous='';keyboard=true;paintAt=performance.now()}
 function move(e){
  pointer={x:e.clientX/tools.scale,y:e.clientY/tools.scale};keyboard=false
  // Resolve focus now too, for an Enter or gamepad press before the next frame.
  for(let i=actions.length-1;i>=0;i--)if(bounds(actions[i],pointer.x,pointer.y)){focus=i;break}
  if(slide)slide.fn(pointer.x,pointer.y)
 }
 function click(e){
  move(e)
  for(let i=buttons.length-1;i>=0;i--){
   const b=buttons[i]
   if(bounds(b,pointer.x,pointer.y)){
    if(b.index!=null)focus=b.index
    g.sound.fx('click');b.fn?.(pointer.x,pointer.y);return true
   }
  }
 }
 function navigate(code,shift=false){
  const n=actions.length
  if(!n)return
  keyboard=true
  if(code==='Enter'||code==='Space'){
   const b=actions[focus]||actions[0]
   g.sound.fx('click');b.fn?.(b.x+b.w*.5,b.y+b.h*.5);return
  }
  if(code==='Tab'){focus=(focus+n+(shift?-1:1))%n;g.sound.fx('hover');return}
  const dx=['ArrowLeft','KeyA'].includes(code)?-1:['ArrowRight','KeyD'].includes(code)?1:0
  const dy=['ArrowUp','KeyW'].includes(code)?-1:['ArrowDown','KeyS'].includes(code)?1:0
  if(!dx&&!dy)return
  const q=actions[focus]||actions[0]
  let best=Infinity,index=-1
  for(const [i,b] of actions.entries()){
   const u=b.x-q.x+(b.w-q.w)/2,v=b.y-q.y+(b.h-q.h)/2
   const along=u*dx+v*dy,lateral=Math.abs(v*dx-u*dy)
   if(along<2)continue
   const score=along+lateral*2.7
   if(score<best){best=score;index=i}
  }
  focus=index<0?(focus+dx+dy+n)%n:index
  g.sound.fx('hover')
 }
 function portrait(name,x,y,r){
  const seed=Array.from(String(name)).reduce((s,a)=>(Math.imul(s,31)+a.charCodeAt(0))>>>0,237)
  const [base,shade,light]=[['#ce8056','#884732','#ffbb82'],['#a3634c','#683943','#de916a'],['#f2ae83','#be694b','#ffd6ad'],['#9a5b43','#613145','#df9a68'],['#eb9367','#a55344','#ffbc87']][Math.floor(seed/5)%5]
  const accent=[mint,'#f89174','#fbce71','#9dbffc','#cbb0ff'][seed%5]
  c.save();c.translate(x,y);c.scale(r/50,r/50);c.beginPath();c.arc(0,0,50,0,Math.PI*2);c.clip()
  box(-50,-50,100,100,accent);path([[-50,14],[50,-40],[50,50],[-50,50]],'#05193338')
  const hair=['#251d29','#442736','#241e24','#592e2a','#161f2e'][Math.floor(seed/25)%5],long=/Isa|Mina|Tess|Sera|Runa|Cleo|Juno/.test(name)||(!/Rio|Lio|Ivo|Rafe|Mika|Dario/.test(name)&&Math.floor(seed/125)%2)
  if(long){dot(-9,-7,28,hair);dot(6,-8,23,hair);path([[-31,-15],[24,-12],[32,36],[-36,36]],hair)}
  path([[-12,2],[13,4],[11,20],[38,31],[48,51],[-48,51],[-34,30],[-13,21]],shade)
  path([[-15,19],[2,31],[13,20],[35,28],[53,55],[-53,55],[-35,28]],ink)
  path([[-16,18],[-3,33],[-23,27],[-12,38],[-26,27]],accent)
  path([[13,20],[6,32],[23,27],[13,33],[29,26]],accent)
  dot(-18,-4,5,base)
  path([[-20,-25],[-3,-35],[17,-29],[21,-13],[17,6],[8,17],[-2,17],[-15,8],[-19,-4]],base)
  path([[-19,-18],[6,-22],[-6,-11],[-9,1],[7,16],[-2,17],[-16,8]],shade)
  path([[0,-19],[17,-21],[19,-12],[6,-14],[3,-5],[9,-1],[3,1],[1,-7]],light)
  path([[11,1],[18,-7],[16,3]],light)
  if(long)path([[-22,5],[-25,-28],[1,-40],[17,-31],[23,-16],[11,-26],[5,-19],[-11,-13],[-16,7]],hair)
  else for(let i=0;i<7;i++)dot(-16+i*5.25,-24-Math.sin(i*.5)*6,7+(seed+i)%4,hair)
  for(const u of [-5,12]){
   path([[u-6,-11],[u,-13],[u+5,-11],[u+5,-9],[u,-10],[u-6,-9]],hair)
   path([[u-4,-7],[u,-8],[u+4,-6],[u,-5]],paper);dot(u,-6.7,1.8,hair)
  }
  path([[0,0],[3,1],[8,0],[4,3]],shade)
  path([[-3,6],[4,5],[11,6],[5,8]],'#762e37')
  if(!long&&seed%3===0)path([[-14,1],[-5,10],[7,12],[16,5],[10,16],[-2,19],[-13,10]],'#3d232b')
  if(seed%4===0){box(-13,-10,15,9,ink,3);box(6,-10,14,9,ink,3);box(-5,-9,16,2,ink)}
  c.restore()
 }
 return Object.assign(tools,{box,stroke,dot,path,txt,caps,fit,lineText,logo,icon,portrait,hit,zone,btn,navigate,move,click,resetFocus,
  useKeyboard(){keyboard=true},
  focus(index){if(index!=null){focus=index;keyboard=true}return focus},
  begin(){tools.offsetY=0;buttons=[];actions=[];hover='';c.clearRect(0,0,tools.W,tools.H)},
  end(){if(focus>=actions.length)focus=0;if(hover&&hover!==previous)g.sound.fx('hover');previous=hover;return !!hover},
  drag(fn,finish){slide={fn,finish}},
  release(){
   if(!slide)return false
   const {finish}=slide
   slide=null
   if(finish)finish()
   else{g.resize();g.save()}
   return true
  },
  since(){return performance.now()-paintAt}
 })
}
