const {test}=require('node:test'); const assert=require('node:assert/strict'); const vm=require('node:vm'); const fs=require('node:fs');
test('portrait office fits every desk within the available scene',()=>{
 const ctx=vm.createContext({}); vm.runInContext(fs.readFileSync('public/js/layout.js','utf8')+'\nthis.make=makeLayout;',ctx);
 const l=ctx.make(400,700); assert.equal(l.compact,true); assert.equal(l.W,600); assert.equal(l.desks.length,8);
 for (const desk of l.desks) {assert(desk.x>80 && desk.x<l.W-80); assert(desk.y>0 && desk.y<l.H);}
 assert.equal(l.boss.x,l.W/2); assert(l.H>l.W);
});
test('landscape office remains landscape',()=>{const ctx=vm.createContext({LANDSCAPE_LAYOUT:{W:1280,H:720}});vm.runInContext(fs.readFileSync('public/js/layout.js','utf8')+'\nthis.make=makeLayout;',ctx); assert.equal(ctx.make(1200,650).compact,false);});
test('portrait desks leave space below Hubert and between rows',()=>{
 const ctx=vm.createContext({}); vm.runInContext(fs.readFileSync('public/js/layout.js','utf8')+'\nthis.make=makeLayout;',ctx);
 for(const [w,h] of [[400,700],[700,800],[320,1000]]) {
  const l=ctx.make(w,h); assert(l.desks[0].y-l.boss.deskBottom>=220);
  for(let i=2;i<8;i+=2) assert(l.desks[i].y-l.desks[i-2].y>=75);
  assert(l.desks[6].y<l.H-80);
  assert(l.desks[2].y-l.desks[0].y >= Math.floor((l.desks[6].y-l.desks[0].y)/3)+12, 'écarter les deux premières rangées');
  assert(l.H-l.desks[6].y<=200, 'la salle de repos reste proche des bureaux');
  assert(Math.abs(l.W/l.H-w/h)<.002, 'le plan doit remplir le panneau sans déformation');
 }
});
