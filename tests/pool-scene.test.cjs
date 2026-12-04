const {test}=require('node:test'); const assert=require('node:assert/strict'); const fs=require('node:fs'); const vm=require('node:vm');
for(const compact of [false,true]) test(`pool room contains warm tile and a distinct turquoise pool (${compact?'compact':'wide'})`,()=>{
 const fills=[]; let color=''; const ctx=new Proxy({}, {set(o,p,v){ if(p==='fillStyle') color=v; o[p]=v; return true; },get(o,p){if(p==='fillRect') return (x,y,w,h)=>fills.push({color,x,y,w,h}); return o[p]||(()=>{});}});
 const LAYOUT={W:compact?600:1280,H:compact?850:720,wallBottom:150,boss:{x:compact?300:640,deskBottom:260},compact};
 const scope={document:{createElement:()=>({getContext:()=>ctx})},LAYOUT,SPRITES:{get:()=>null,draw:()=>{}}};vm.createContext(scope);vm.runInContext(fs.readFileSync('public/js/scene.js','utf8')+'\nthis.Scene=Scene;',scope);
 new scope.Scene().drawAlternateRoom(ctx,'poolrooms');
 const large=fills.filter(f=>f.w*f.h>10000); const rgb=s=>s.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)?.slice(1).map(x=>parseInt(x,16));
 assert(large.some(f=>{let c=rgb(f.color);return c&&c[0]>180&&c[1]>165&&c[0]>=c[2]+10}), 'warm ivory tile absent');
 assert(large.some(f=>{let c=rgb(f.color);return c&&c[1]>c[0]*1.3&&c[2]>c[0]*1.2}), 'distinct turquoise water absent');
});
