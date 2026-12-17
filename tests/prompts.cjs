const assert=require('node:assert/strict')
module.exports=async q=>{
 const {page,key,tick}=q
 const info=()=>page.evaluate(()=>route.promptState())
 const stage=async k=>{await page.evaluate(z=>route.byPrompt(z),k);await tick(0,true)}
 const take=async rx=>{
  for(let i=0;i<12&&!rx.test(q.state.prompt);i++)await key('BracketRight')
  await tick(0,true)
  assert(rx.test(q.state.prompt),String(rx)+' expected, saw '+q.state.prompt)
  const p=q.state.prompt
  assert((await info()).labels.some(l=>l.includes(p)),'Missing HUD prompt '+p)
  await key('KeyE');await tick(0,true)
  console.log('E',p)
 }
 await key('KeyK')
 await stage('bar')
 await take(/^Ring doorbell/);assert.match(q.state.msg,/Come in/)
 await take(/^Lock door/);assert.equal((await info()).locks,1)
 await take(/^Locked/);assert.equal(q.state.inside,null)
 await take(/^Unlock/);assert.equal((await info()).locks,0)
 await take(/^Enter Tideward/);assert.equal((await info()).floor,0)
 const snack=async(kind,rx,cost)=>{
  await stage(kind);const money=q.state.money
  await take(rx);assert.equal(q.state.money,money-cost)
 }
 await snack('drink',/^Buy a drink/,3)
 const sit=async kind=>{
  await stage(kind);await take(kind==='sit'?/^Sit/:/^Lean/)
  assert.equal((await info()).sit,kind)
  await tick(12,true);await take(/^Stand/);assert(!(await info()).sit)
 }
 await sit('sit')
 await stage('arcade');await take(/^Play Rift/);await key('ArrowRight');assert.equal(q.state.arcade,2)
 await key('KeyE');assert.equal(q.state.arcade,undefined)
 for(const [rx,n] of [[/^Stairs up/,1],[/^Stairs down/,0]]){
  if(n)await stage('stairs')
  await take(rx);await tick(75,true);assert.equal((await info()).floor,n)
 }
 for(const roof of [true,false]){
  await stage('lift');await take(/^Use elevator/)
  const levels=(await info()).levels
  for(let i=0;i<=levels&&(await info()).to!==(roof?levels:0);i++)await key('ArrowRight')
  await tick(1,true);assert.ok((await info()).labels.includes(roof?'Roof':'Ground'))
  await key('KeyE');await tick(65,true);assert.equal((await info()).roof,roof)
 }
 await stage('exit');await take(/^Leave/);assert.equal(q.state.inside,null)
 await stage('home');await take(/^Enter Maris/)
 await stage('save');await take(/^Save at Maris/);assert.equal((await info()).saved,q.state.money)
 await stage('exit');await take(/^Leave/);assert.equal(q.state.inside,null)
 await sit('sit');await sit('lean')
 await snack('food',/^Fresh fruit/,6);await snack('drink',/^Buy a drink/,3);await snack('vendor',/^Buy lunch/,8)
 await stage('phone');await take(/^Call the crew/);assert.match(q.state.msg,/Ivo/)
 const cash=q.state.money
 await stage('atm');await take(/Deposit/);assert.equal((await info()).bank,50);assert.equal(q.state.money,cash-50)
 await take(/Withdraw/);assert.equal((await info()).bank,0);assert.equal(q.state.money,cash)
 for(const [id,name,tab] of [['maris',/^Manage Maris/,'property'],['dealer',/^Slipstream/,'fleet'],['threads',/^Duskline/,'closet'],['jetty',/^Jetty Lunch/,'food'],['mod',/^Copper/,'garage'],['cypressHome',/^Buy Egret/,'property']]){
  await stage(id);await take(name);assert.equal(q.state.menu,'life');assert.equal((await info()).tab,tab)
  await key('Escape');await tick(1,true);assert.equal(q.state.menu,'')
 }
 await stage('ticket');await take(/^Ride the wheel/);await tick(825,true)
 await take(/^Finish ride/);await tick(110,true);assert(!q.state.ride)
 await stage('trunk');await tick(4,true);await take(/^Open trunk/);assert((await info()).garage)
 await tick(45,true);assert.equal((await info()).hinge,1)
 await take(/^Close trunk/);assert(!(await info()).garage)
 await key('KeyF');await tick(146,true);assert(q.state.car)
 const horns=(await info()).horns
 await take(/^Honk/);assert((await info()).horns>horns)
 console.log('PASS service prompts, linked doors, two levels and roof, property and stores, seats, ATM, vending, phone booth, trunk and horn')
}
