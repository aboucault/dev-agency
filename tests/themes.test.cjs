const {test} = require('node:test'); const assert = require('node:assert/strict');
const fs = require('node:fs'); const vm = require('node:vm');
const fills=[]; const ctx=new Proxy({}, {get:(_,p)=>p==='fillStyle'?'':()=>{},set:(_,p,v)=>{if(p==='fillStyle') fills.push(v);return true;}});
const scope={document:{createElement:()=>({getContext:()=>ctx})},LAYOUT:{W:800,H:600,wallBottom:150,boss:{x:400,deskBottom:260},compact:false},SPRITES:{get:()=>null,draw:()=>{}}};
vm.createContext(scope);vm.runInContext(fs.readFileSync('public/js/scene.js','utf8')+'\nthis.Scene=Scene;',scope);
test('backrooms and poolrooms render distinct palettes',()=>{
 const s=new scope.Scene();s.theme='backrooms';s.build();const a=fills.join(',');fills.length=0;
 s.theme='poolrooms';s.build();const b=fills.join(',');assert.notEqual(a,b);
});
