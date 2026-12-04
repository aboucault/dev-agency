const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
function makeOffice() {
  const LAYOUT = {compact:true,W:600,H:1000,aisleX:300,boss:{deskBottom:260,frontY:304},door:{x:300,y:988},desks:Array.from({length:8},(_,i)=>({x:i%2?455:145,y:490+Math.floor(i/2)*100})),restSpots:Array.from({length:8},(_,i)=>({x:60+i*55,y:976,kind:'coffee'})),queueSlots:[{x:300,y:304}]};
  const context=vm.createContext({LAYOUT, CloudBubble:class {constructor(){this.text='';} update(){}}, BossBubble:class {}, SPRITES:{get(){return null;}}});
  vm.runInContext(fs.readFileSync('public/js/actors.js','utf8')+'\nthis.Office=Office;',context);
  return new context.Office();
}
test('idle specialists remain visible without fictitious real tasks',()=>{
  const office=makeOffice();
  assert.equal(office.workers.size,0);
  assert.deepEqual(Array.from(office.visibleLounge(),x=>x.name),['Devon','Ursula','Karen','Grégoire']);
  office.spawn('actual','Devon');
  assert.equal(office.workers.size,1);
  assert.equal(office.visibleLounge().length,3);
  assert.equal(office.visibleLounge().some(x=>x.name==='Devon'),false);
});
test('a recalled specialist stops its lounge activity and returns to a desk',()=>{
  const office=makeOffice();
  const w=office.spawn('actual','Devon');
  w.state='resting'; office.changeLounge(1);
  assert.equal(w.loungeMoving,true);
  w.onRecalled();
  assert.equal(w.state,'recalled');
  assert.equal(w.loungeMoving,false);
  assert(w.waypoints.length>0);
});
test('idle interactions pick one shared activity without creating real work',()=>{
  const office=makeOffice(); office.changeLounge(100);
  const group=office.loungeActors();
  assert.equal(group.length,4);
  assert.equal(new Set(group.map(x=>x.restSpot.kind)).size,1);
  assert.equal(office.anyWorking(),false);
  assert.equal(office.workers.size,0);
});
test('game players take distinct places around the table and face inward',()=>{
  const office=makeOffice();
  const spots=office.gameSpots();
  assert.equal(new Set(spots.map(s=>`${s.x},${s.y}`)).size,4);
  assert(spots[0].x<spots[2].x && spots[1].x>spots[3].x);
  assert(spots[0].y<spots[2].y && spots[1].y<spots[3].y);
  assert.deepEqual(Array.from(spots,s=>s.facing),['right','left','up','up']);
});
test('only the player whose turn it is performs a game gesture',()=>{
  const office=makeOffice(), player=office.lounge[0];
  const spot=office.gameSpots()[0];
  player.x=spot.x; player.y=spot.y; player.restSpot={...spot,kind:'game',seat:0};
  const painted=[];
  const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(...p){painted.push(p)}};
  player.drawGameAction(ctx,100);
  assert(painted.length>=2, 'geste avec main et figurine');
  painted.length=0; player.drawGameAction(ctx,2300);
  assert.equal(painted.length,0);
});
test('concurrent sessions for one specialist share one visible person and the reserved desk',()=>{
 const office=makeOffice(); const first=office.spawn('devon-old','Devon'); first.state='resting';
 const second=office.spawn('devon-new','Devon'); second.state='working';
 const ursula=office.spawn('ursula-active','Ursula'); ursula.state='working';
 assert.equal(first.deskIdx,0); assert.equal(second.deskIdx,0); assert.equal(ursula.deskIdx,1);
 assert.equal(office.workers.size,3, 'all sessions retained');
 assert.deepEqual(Array.from(office.visibleWorkers(),w=>w.id),['devon-new','ursula-active']);
 assert.deepEqual(Array.from(office.visibleLounge(),w=>w.name),['Karen','Grégoire']);
 second.state='resting'; first.state='working';
 assert.equal(office.visibleWorkers().find(w=>w.name==='Devon').id,'devon-old');
});
test('unknown session does not occupy a specialist reserved desk',()=>{
 const office=makeOffice(); const other=office.spawn('other','Auditeur');
 assert.equal(other.deskIdx,4); assert.equal(office.spawn('ursula','Ursula').deskIdx,1);
});
