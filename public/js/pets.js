/* Small visitors are intentionally independent of the session's agent state. */
class Pet {
  constructor(kind, random = Math.random) {
    this.kind = kind; this.random = random; this.state = 'hidden'; this.x = 0; this.y = 0;
  }
  setEnabled(enabled, now) {
    this.state = enabled ? 'waiting' : 'hidden';
    this.next = now + 2500 + this.random() * 10000;
  }
  update(now, dt, people) {
    if (this.state === 'hidden') return;
    if (this.state === 'waiting') {
      if (now < this.next) return;
      this.x = this.random() < .5 ? -90 : LAYOUT.W + 90;
      this.y = Math.max(LAYOUT.wallBottom || 150, Math.min(LAYOUT.H-35, LAYOUT.door.y-45));
      const target = people.length ? people[Math.floor(this.random() * people.length)] : LAYOUT.boss;
      this.target = {x:Math.max(30, Math.min(LAYOUT.W-30, target.x + 30)),
        y:Math.max(180, Math.min(LAYOUT.H-30, target.y || target.deskBottom + 20))};
      const r=gameTableBounds();
      if (this.target.x > r.left-12 && this.target.x < r.right+12 && this.target.y > r.top-12 && this.target.y < r.bottom+12) {
        const left=Math.abs(this.target.x-(r.left-14)), right=Math.abs(this.target.x-(r.right+14));
        this.target.x=left<right ? r.left-14 : r.right+14;
      }
      this.path=avoidGameTable({x:this.x,y:this.y},[this.target]);
      this.state = 'entering';
    }
    if (this.state === 'entering' || this.state === 'leaving') {
      const goal = this.path[0];
      const dx = goal.x-this.x, dy = goal.y-this.y, d = Math.hypot(dx,dy), step = dt * .09;
      this.facing = dx >= 0 ? 1 : -1;
      if (d <= step) {
        this.x=goal.x; this.y=goal.y;
        this.path.shift();
        if (this.path.length) return;
        if (this.state === 'entering') { this.state='visiting'; this.until=now+5500+this.random()*4500; this.fart=this.kind==='brioche' && this.random()<.5; }
        else { this.state='waiting'; this.next=now+12000+this.random()*24000; }
      } else { this.x+=dx/d*step; this.y+=dy/d*step; }
    } else if (this.state === 'visiting' && now >= this.until) {
      this.exit = {x:this.random() < .5 ? -90 : LAYOUT.W + 90, y:this.y};
      this.path=avoidGameTable({x:this.x,y:this.y},[this.exit]);
      this.state='leaving';
    }
  }
  draw(ctx, now) {
    if (this.state === 'hidden' || this.state === 'waiting') return;
    const rub = this.kind === 'brioche' && this.state === 'visiting' ? Math.round(Math.sin(now / 230) * 5) : 0;
    ctx.save(); ctx.translate(Math.round(this.x + rub), Math.round(this.y)); ctx.scale((this.facing || 1)*1.35,1.35);
    const walking = this.state !== 'visiting';
    const bounce = walking ? Math.floor(now/180)%2 : 0;
    ctx.translate(0,-bounce*2);
    if (this.kind === 'brioche') {
      // Bengal: warm coat, dark rosettes, upright tail and pointed ears.
      ctx.fillStyle='#33271e'; ctx.fillRect(-24,-27,6,25); ctx.fillRect(-28,-34,6,10);
      ctx.fillRect(-18,-24,36,21); ctx.fillRect(10,-31,17,18); ctx.fillRect(10,-36,5,7); ctx.fillRect(22,-36,5,7);
      ctx.fillStyle='#ce9455'; ctx.fillRect(-16,-22,31,17); ctx.fillRect(12,-29,13,14);
      ctx.fillStyle='#644329'; for (const [x,y] of [[-12,-19],[-5,-16],[3,-20],[7,-12],[-10,-9]]) ctx.fillRect(x,y,4,4);
      ctx.fillStyle='#e7c598'; ctx.fillRect(20,-19,7,5); ctx.fillStyle='#24201a'; ctx.fillRect(19,-25,2,2);
      ctx.fillRect(-13,-5,5,5); ctx.fillRect(9,-5,5,5);
    } else {
      // Priya: shaggy blue-merle shepherd, with a white ruff, drop ears and muzzle.
      ctx.fillStyle='#262a2b';
      ctx.fillRect(-28,-26,40,20); ctx.fillRect(-31,-22,6,13); ctx.fillRect(-25,-9,10,6);
      ctx.fillRect(7,-32,19,23); ctx.fillRect(22,-26,13,12); // head and long muzzle
      ctx.fillRect(-35,-29,7,5); ctx.fillRect(-39,-26,6,5); ctx.fillRect(-36,-21,6,5); // bushy tail
      ctx.fillRect(-23,-8,7,8); ctx.fillRect(-9,-8,7,8); ctx.fillRect(10,-9,7,9); ctx.fillRect(20,-12,6,12);
      ctx.fillStyle='#a5a9a7'; ctx.fillRect(-26,-25,33,15); ctx.fillRect(8,-30,14,17);
      ctx.fillRect(-29,-22,5,9); ctx.fillRect(-21,-10,5,6); ctx.fillRect(-7,-10,5,6);
      ctx.fillStyle='#585f60'; ctx.fillRect(-25,-24,8,7); ctx.fillRect(-16,-18,6,8); ctx.fillRect(-6,-24,7,4);
      ctx.fillRect(1,-19,7,7); ctx.fillRect(12,-29,6,5); ctx.fillRect(6,-26,4,8);
      ctx.fillStyle='#edf0e7'; ctx.fillRect(6,-21,9,16); ctx.fillRect(10,-12,8,7); ctx.fillRect(20,-22,14,7);
      ctx.fillRect(15,-31,4,9); ctx.fillRect(13,-6,5,5); ctx.fillRect(21,-7,4,6); // blaze, feet
      ctx.fillStyle='#383d3e'; ctx.fillRect(8,-31,6,10); ctx.fillRect(6,-27,4,8); // folded ear
      ctx.fillStyle='#aa754e'; ctx.fillRect(19,-26,4,4); ctx.fillRect(19,-20,4,3); ctx.fillRect(-20,-6,4,4);
      ctx.fillStyle='#1f2525'; ctx.fillRect(20,-28,2,2); ctx.fillRect(31,-22,4,4); // eye and nose
      ctx.fillStyle='#c08383'; ctx.fillRect(26,-15,4,3); // mouth hint
    }
    if (this.fart && this.state === 'visiting' && now > this.until-3000) {
      ctx.fillStyle='green'; ctx.fillRect(-50,-32,23,19); ctx.fillRect(-55,-27,33,11);
      ctx.fillStyle='#e8f4cb'; ctx.fillRect(-47,-29,16,11); ctx.fillRect(-44,-18,10,5);
      ctx.fillStyle='#1d5222'; ctx.fillRect(-45,-26,3,3); ctx.fillRect(-37,-26,3,3); ctx.fillRect(-41,-21,3,3);
    }
    ctx.restore();
  }
}
