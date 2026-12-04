const {test}=require('node:test'); const assert=require('node:assert/strict'); const fs=require('node:fs'); const vm=require('node:vm');
const scope={document:{createElement:()=>({getContext:()=>({})})}, LAYOUT:{W:800,H:600,wallBottom:150,boss:{x:400,deskBottom:260},compact:false}, SPRITES:{get:()=>null,draw:()=>{}}};
vm.createContext(scope);vm.runInContext(fs.readFileSync('public/js/scene.js','utf8')+'\nthis.Scene=Scene;',scope);
test('pool animation cycles through falling, splash, suction and pause',()=>{
 const s=new scope.Scene();
 assert.equal(s.poolFrame(0).phase,'fall'); assert.equal(s.poolFrame(1500).phase,'splash'); assert.equal(s.poolFrame(2300).phase,'suction'); assert.equal(s.poolFrame(3500).phase,'pause'); assert.equal(s.poolFrame(8000).phase,'fall');
});
test('pool objects vary between cycles and stay valid',()=>{
 const s=new scope.Scene(); for(let n=0;n<12;n++) { const f=s.poolFrame(n*8000); assert(['duck','ball','ring','boat'].includes(f.object)); }
 assert.notEqual(s.poolFrame(0).object,s.poolFrame(8000).object);
});
test('smiley only peeks briefly and returns out of sight each cycle',()=>{
 const s=new scope.Scene();
 assert.equal(s.smileyPeek(0),0); assert(s.smileyPeek(15000)>0); assert.equal(s.smileyPeek(30000),0); assert.equal(s.smileyPeek(70000),0);
});
test('main pool is to the right of the boss and above desk rows in both layouts',()=>{
 const s=new scope.Scene();
 for (const [w,h,bx,by,compact] of [[1280,720,640,352,false],[600,850,300,260,true]]) {
  Object.assign(scope.LAYOUT,{W:w,H:h,boss:{x:bx,deskBottom:by},compact});
  const p=s.poolBounds(); assert(p.x>bx+150); assert(p.x+p.w<=w); assert(p.y+p.h<by+125); assert(p.w>50);
 }
});
test('backrooms figure appears only during a brief crossing and respects reduced motion',()=>{
 const s=new scope.Scene();
 assert.equal(s.backroomsGhost(0,false),null);
 assert.equal(s.backroomsGhost(22000,true),null);
 assert.equal(s.backroomsGhost(30000,false),null);
 const a=s.backroomsGhost(22000,false), b=s.backroomsGhost(22500,false);
 assert(a>=0 && b>a && b<=1);
});
