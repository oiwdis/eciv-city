// Inspect real Canvas text backplates in the development scene bundle.
// For each label, composite the underlying HUD samples onto a white and a
// black world. Use the un-antialiased CSS fill for the contrast calculation.
const assert=require('node:assert/strict'),fs=require('node:fs')
module.exports=async({page,press,wait,errors})=>{
 await press('Enter',100);await page.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()});await wait(600)
 const names=fs.readFileSync('outputs/tests/ui-layout.cjs','utf8').match(/const names='([^']+)'/)[1].split(' ')
 const data=[]
 for(const scale of [.8,1,1.3])data.push(...await page.evaluate(({names,scale})=>{
  const rows=[],c=document.querySelector('#hud').getContext('2d'),original=c.fillText
  const mask=document.createElement('canvas')
  mask.width=1200;mask.height=200
  const glyph=mask.getContext('2d',{willReadFrequently:true})
  const L=rgb=>rgb.reduce((s,q,i)=>{
   q/=255
   return s+[.2126,.7152,.0722][i]*(q<=.04045?q/12.92:Math.pow((q+.055)/1.055,2.4))
  },0)
  const mix=(lo,hi,a)=>lo.map((v,i)=>v+(hi[i]-v)*a)
  let id
  galleryTest.settings(scale)
  c.fillText=function(str,x,y,width){
   const tr=c.getTransform(),style=c.fillStyle
   if(typeof style==='string'&&style.startsWith('#')&&!tr.b&&!tr.c&&str.trim()){
    const m=c.measureText(str),w=Math.min(width||Infinity,m.width),h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
    const l=c.textAlign==='right'?w:c.textAlign==='center'?w*.5:0
    const a=Math.ceil(w+6),b=Math.ceil(h+6)
    glyph.clearRect(0,0,a,b)
    for(const key of ['font','textAlign','letterSpacing','textBaseline','wordSpacing'])glyph[key]=c[key]
    const q=[str,l+3,m.actualBoundingBoxAscent+3]
    if(width)q.push(width)
    glyph.fillText(...q)
    const region=glyph.getImageData(0,0,a,b).data
    const size=Math.ceil(a*tr.a),bh=Math.ceil(b*tr.d)
    const base=c.getImageData(Math.round(tr.a*(x-l-3)+tr.e),Math.round(tr.d*(y-m.actualBoundingBoxAscent-3)+tr.f),size,bh).data
    const ratios=[]
    const color=style.slice(1).match(/../g).map(v=>parseInt(v,16))
    for(let i=3;i<region.length;i+=4){
     if(region[i]<160)continue
     const j=Math.floor(i/4)
     const k=4*(Math.floor((j%a+.5)*tr.a)+Math.floor((Math.floor(j/a)+.5)*tr.d)*size)
     const back=[base[k],base[k+1],base[k+2]]
     for(const neutral of [255,0]){
      const bg=mix([neutral,neutral,neutral],back,base[k+3]/255),v=L(bg)+.05,u=L(mix(bg,color,c.globalAlpha))+.05
      ratios.push(Math.max(u/v,v/u))
     }
    }
    if(ratios.length){
     ratios.sort((a,b)=>a-b)
     const font=Number(c.font.match(/([0-9.]+)px/)[1]),large=font>=24||font>=18.67&&parseFloat(c.font)>=700
     const at=i=>Number(ratios[Math.floor(ratios.length*i)].toFixed(3))
     rows.push({scale,id,str,style,alpha:c.globalAlpha,large,min:at(0),p05:at(.05),p25:at(.25)})
    }
   }
   return original.apply(this,arguments)
  }
  for(id of names){galleryTest.ready(id);galleryTest.draw()}
  delete c.fillText
  return rows
 },{names,scale}))
 assert.deepEqual(errors,[])
 assert(data.length>2800)
 const flagged=data.filter(r=>r.min<(r.large?3:4.5))
 console.log('Screen count',names.length,'labels inspected',data.length,'candidates',flagged.length)
 for(const r of flagged)console.log(r.scale,r.id,r.str,r.style,r.alpha,r.min,r.p05,r.p25)
 fs.writeFileSync('work/ui/contrast.json',JSON.stringify(data,null,1))
 assert.equal(flagged.length,0)
 console.log('PASS',new Set(data.map(q=>q.id)).size,'screens at three UI scales, lowest sampled ratio',Math.min(...data.map(q=>q.min)))
}

