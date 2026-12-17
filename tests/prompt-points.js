// Disposable staging and observers only. Operate each service through a trusted
// keypress from the browser driver after its actual HUD prompt has been drawn.
const promptLabels=[]
const text=CanvasRenderingContext2D.prototype.fillText,cls=CanvasRenderingContext2D.prototype.clearRect
CanvasRenderingContext2D.prototype.clearRect=function(...a){if(this.canvas.id==='hud')promptLabels.length=0;return cls.apply(this,a)}
CanvasRenderingContext2D.prototype.fillText=function(s,...a){if(this.canvas.id==='hud')promptLabels.push(String(s));return text.call(this,s,...a)}
let horns=0
const playFx=sound.fx.bind(sound)
sound.fx=(k,...a)=>{if(k==='horn')horns++;return playFx(k,...a)}
route.promptState=()=>({
 labels:promptLabels.slice(),floor:g.inside?.f,roof:g.inside?.roof,levels:g.inside?.b.levels,to:g.lift?.to,
 sit:g.rest?.kind,garage:g.cars[0].trunk,hinge:g.cars[0].model.userData.parts.open,bank:g.bank,horns,
 locks:g.space.locks.size,saved:JSON.parse(localStorage.getItem('eciv.city.save.1'))?.money,tab:g.life.tab
})
route.byPrompt=kind=>{
 const b=g.city.fabric.buildings.find(q=>q.hero===kind)
 const q=kind==='jetty'?g.life.services.find(q=>q.id==='food'):b?b.world(0,b.d*.5+1.74):kind==='trunk'?g.auto.rear(g.cars[0]):kind==='vendor'?g.life.stands[0]:g.inside?g.inside.points.find(q=>q.kind===kind):[...g.actions.points,...g.life.services,...g.life.homes].find(q=>q.kind===kind||q.id===kind)
 if(!q)throw Error('Missing service position '+kind)
 const p=g.player
 Object.assign(p,{x:q.x,z:q.z,y:g.inside?.a.y||0,dy:0,speed:0,vx:0,vz:0,yaw:b?.yaw||0})
 g.yaw=p.yaw;g.actions.refresh();cameraUpdate(.02,true)
 return waitInput(0,true)
}
