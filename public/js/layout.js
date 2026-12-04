/* The scene uses different room plans, not a cropped desktop view. */
function makeLayout(width, height) {
  const compact = width / Math.max(height, 1) < 1.15;
  if (!compact) return { ...LANDSCAPE_LAYOUT, compact: false };
  const W = Math.max(600, Math.round(850 * width / Math.max(height, 1)));
  const H = Math.round(W * height / Math.max(width, 1));
  const dx = (W - 600) / 2;
  const bossY = 260;
  const y1 = Math.max(bossY + 230, Math.round(H * .49));
  const step = Math.floor((H - y1 - 95) / 3), bottom = H - 12;
  return {
    compact: true, W, H, wallBottom: 150,
    boss: { x: W/2, deskBottom: bossY, chairBottom: bossY-47, bossBottom: bossY-96,
      headX: W/2, headY: bossY-172, frontY: bossY+44 },
    queueSlots: Array.from({length:8}, (_,i)=>({x:W/2+(i%2 ? 18 : -18), y:Math.min(bottom-75,bossY+44+i*38)})),
    door: {x: W/2, y:bottom}, aisleX:W/2,
    chaise: {x: 520+dx, y:bottom},
    restSpots: [ {x:520+dx,y:bottom-12,kind:'chaise'}, {x:450+dx,y:bottom-12,kind:'cushion'},
      {x:375+dx,y:bottom-12,kind:'cushion'}, {x:100+dx,y:bottom-12,kind:'coffee'},
      {x:155+dx,y:bottom-12,kind:'coffee'}, {x:230+dx,y:bottom-12,kind:'cushion'},
      {x:60+dx,y:bottom-12,kind:'coffee'}, {x:285+dx,y:bottom-12,kind:'cushion'} ],
    cushions: [{x:450+dx,y:bottom},{x:375+dx,y:bottom},{x:230+dx,y:bottom}],
    trashBins:[{x:80+dx,y:bossY+25},{x:275+dx,y:y1+20},{x:325+dx,y:y1+step+20}],
    desks: Array.from({length:8}, (_,i)=>{
      const row = Math.floor(i/2);
      return {x:(i%2 ? 455 : 145)+dx, y:y1+row*step+[0,15,8,0][row]};
    })
  };
}
