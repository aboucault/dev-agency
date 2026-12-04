const {test} = require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
for(const compact of [false,true]) test(`routes bypass game table (${compact?'portrait':'landscape'})`,()=>{
 const layout=compact?{compact,W:600,H:1000,aisleX:300,boss:{deskBottom:260},door:{x:300,y:988},desks:[],restSpots:[],queueSlots:[]}:{compact,W:1280,H:720,aisleX:610,boss:{deskBottom:260},door:{x:1200,y:680},desks:[],restSpots:[],queueSlots:[]};
 const c=vm.createContext({LAYOUT:layout,CloudBubble:class{},BossBubble:class{},SPRITES:{}});
 vm.runInContext(fs.readFileSync('public/js/actors.js','utf8')+'\nthis.avoid=avoidGameTable;this.intersects=tableSegmentCrosses;',c);
 const x=compact?300:1070,y=compact?885:620;
 const route=c.avoid({x:x-180,y:y-10},[{x:x+180,y:y-10}]);
 let prev={x:x-180,y:y-10};for(const p of route){assert.equal(c.intersects(prev,p),false);prev=p;}
 assert.equal(prev.x,x+180);assert.equal(prev.y,y-10);
});
test('route avoids intermediate corridor points inside the table',()=>{
 const layout={compact:true,W:600,H:1000,aisleX:300,boss:{deskBottom:260},door:{x:300,y:988},desks:[],restSpots:[],queueSlots:[]};
 const c=vm.createContext({LAYOUT:layout,CloudBubble:class{},BossBubble:class{},SPRITES:{}});
 vm.runInContext(fs.readFileSync('public/js/actors.js','utf8')+'\nthis.avoid=avoidGameTable;this.intersects=tableSegmentCrosses;',c);
 const start={x:180,y:895}; const route=c.avoid(start,[{x:300,y:895},{x:300,y:700}]);
 let prev=start;for(const p of route){assert.equal(c.intersects(prev,p),false);prev=p;}
});
