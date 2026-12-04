const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
test('portrait stays on the wall and above Hubert in both layouts',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(fs.readFileSync('public/js/scene.js','utf8')+'\nthis.portraitFrame=portraitFrame;',ctx);
  for(const l of [{compact:true,boss:{x:300,bossBottom:164},wallBottom:150}, {compact:false,boss:{x:640,bossBottom:256},wallBottom:150}]) {
    const p=ctx.portraitFrame(l);
    assert(p.y>=0 && p.y+p.size<l.wallBottom-12);
    assert(p.size>=110, 'le portrait est bien agrandi');
    assert(p.x>l.boss.x+34 || p.y+p.size<l.boss.bossBottom-95, 'le cadre ne masque pas Hubert');
    assert(p.x+p.size<l.boss.x+197, 'le cadre ne masque pas la bibliothèque en vue étroite');
  }
});
