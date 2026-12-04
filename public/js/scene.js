/* static background: floor, wall, wall decor, rug, edge props.
   Everything floor-standing is bottom-anchored ON the floor; wall decor sits
   fully inside the wall band — nothing gets clipped by the wall/floor seam. */
"use strict";

function portraitFrame(layout) {
  return {x: layout.boss.x + 38, y: 10, size: 118};
}

class Scene {
  constructor() {
    this.layer = document.createElement("canvas");
    this.layer.width = LAYOUT.W;
    this.layer.height = LAYOUT.H;
    this.built = false;
    this.poolObjects = ['duck', 'ball', 'ring', 'boat'];
    for (let i = this.poolObjects.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.poolObjects[i], this.poolObjects[j]] = [this.poolObjects[j], this.poolObjects[i]]; }
  }

  build() {
    this.layer.width = LAYOUT.W;
    this.layer.height = LAYOUT.H;
    const ctx = this.layer.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const { W, H, wallBottom } = LAYOUT;

    if (this.theme && this.theme !== 'office') {
      this.drawAlternateRoom(ctx, this.theme);
      this.built = true;
      return;
    }

    // floor: 96px wood tiles with slight tone variation
    const ft = SPRITES.get("floor_tile");
    if (ft) {
      for (let y = wallBottom, row = 0; y < H; y += ft.h, row++) {
        for (let x = 0, col = 0; x < W; x += ft.w, col++) {
          ctx.save();
          if ((row + col) % 3 === 1) ctx.globalAlpha = 0.94;
          else if ((row + col) % 3 === 2) ctx.globalAlpha = 0.97;
          ctx.drawImage(ft.img, x, y, ft.w, ft.h);
          ctx.restore();
        }
      }
    } else {
      ctx.fillStyle = "#c88a4e";
      ctx.fillRect(0, wallBottom, W, H);
    }

    // wall
    const wt = SPRITES.get("wall_tile");
    if (wt) {
      for (let x = 0; x < W; x += wt.w) {
        ctx.drawImage(wt.img, x, 0, wt.w, wallBottom - 12);
      }
    } else {
      ctx.fillStyle = "#e8d3a8";
      ctx.fillRect(0, 0, W, wallBottom - 12);
    }
    // baseboard
    ctx.fillStyle = "#6d4526";
    ctx.fillRect(0, wallBottom - 12, W, 12);
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(0, wallBottom - 12, W, 3);

    if (LAYOUT.compact) {
      const dx = (W - 600) / 2;
      SPRITES.draw(ctx, "window", 145+dx, 138);
      SPRITES.draw(ctx, "clock", 525+dx, 80);
      this.drawPortrait(ctx);
      SPRITES.draw(ctx, "bookshelf", 555+dx, LAYOUT.boss.deskBottom + 10);
      SPRITES.draw(ctx, "plant1", 45+dx, 205);
      SPRITES.draw(ctx, "rug", LAYOUT.boss.x, LAYOUT.boss.deskBottom + 30);
      this.drawGameTable(ctx, W/2, H - 115);
      this.built = true;
      return;
    }

    // wall decor — all fully inside the wall band
    SPRITES.draw(ctx, "window", 250, 138);       // bottom y=138 < 150
    SPRITES.draw(ctx, "certificate", 66, 128);
    SPRITES.draw(ctx, "clock", 560, 92);
    this.drawPortrait(ctx);

    // floor-standing furniture, bottom-anchored
    SPRITES.draw(ctx, "bookshelf", 1162, 396);   // right wall, stands on floor
    SPRITES.draw(ctx, "plant2", 1046, 318);
    SPRITES.draw(ctx, "plant1", 66, 214);
    // Classified filing cabinet.
    ctx.fillStyle = "#59604d"; ctx.fillRect(42, 500, 60, 100);
    ctx.strokeStyle = "#333b30"; ctx.lineWidth = 3; ctx.strokeRect(42, 500, 60, 100);
    for (let y = 509; y < 590; y += 25) {
      ctx.strokeRect(47, y, 50, 20); ctx.fillStyle = "#d2bd86"; ctx.fillRect(65, y + 6, 14, 5);
    }

    SPRITES.draw(ctx, "plant1", 1006, 706);

    // rug under the boss zone
    SPRITES.draw(ctx, "rug", LAYOUT.boss.x, LAYOUT.boss.deskBottom + 30);
    this.drawGameTable(ctx, 1070, 620);

    this.built = true;
  }

  drawAlternateRoom(ctx, theme) {
    const {W, H, wallBottom} = LAYOUT;
    const pool = theme === 'poolrooms';
    if (pool) {
      // Warm ceramic architecture, with a turquoise pool at the room's edge.
      ctx.fillStyle = '#e5dabc'; ctx.fillRect(0, 0, W, wallBottom);
      ctx.fillStyle = '#ddd0ae'; ctx.fillRect(0, wallBottom, W, H-wallBottom);
      ctx.fillStyle = '#c9bea0'; ctx.fillRect(0, wallBottom-8, W, 8);
      ctx.fillStyle = '#f1e8ce'; ctx.fillRect(0, wallBottom, W, 5);
      // Patches of light and shadow give the tiles the depth of a sunlit interior.
      ctx.fillStyle = '#f0e5c7'; ctx.fillRect(W*.23, 0, W*.17, wallBottom-8);
      ctx.fillStyle = '#d1c5a6'; ctx.fillRect(W*.74, 0, W*.12, wallBottom-8);
      ctx.fillStyle = '#e9dec0'; ctx.fillRect(W*.20, wallBottom+10, W*.18, H-wallBottom-100);
      ctx.strokeStyle = '#c8bda1'; ctx.lineWidth = 1;
      for (let x=0; x<W; x+=32) {ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,wallBottom-8);ctx.stroke();}
      for (let y=0; y<wallBottom-8; y+=24) {ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
      ctx.strokeStyle = '#cbbf9f';
      for (let y=wallBottom+32; y<H; y+=48) {ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
      for (let x=0; x<W; x+=64) {ctx.beginPath();ctx.moveTo(x,wallBottom);ctx.lineTo(x,H);ctx.stroke();}
      // Painted false sky runs across the upper third, behind the wall furnishings.
      ctx.fillStyle='#387cb0'; ctx.fillRect(0,0,W,Math.floor(wallBottom/3));
      ctx.fillStyle='#569bcb'; ctx.fillRect(0,25,W,Math.floor(wallBottom/3)-25);
      for (let x=160; x<W; x+=245) {
        ctx.fillStyle='#d9e8e4'; ctx.fillRect(x,27,83,10); ctx.fillRect(x+12,20,52,10);
        ctx.fillStyle='#f6f5e9'; ctx.fillRect(x+5,25,67,8); ctx.fillRect(x+22,16,30,10);
      }
      // Tiled columns stay on the wall edges, clear of the portrait and work areas.
      for (const x of [Math.round(W*.16), Math.round(W*.86)]) {
        ctx.fillStyle='#aa9e80'; ctx.fillRect(x+5,0,40,wallBottom-8);
        ctx.fillStyle='#e7dcc0'; ctx.fillRect(x,0,38,wallBottom-8);
        ctx.fillStyle='#f6edd5'; ctx.fillRect(x+6,0,20,wallBottom-8);
        ctx.fillStyle='#c8bca0'; ctx.fillRect(x+34,0,4,wallBottom-8);
        ctx.strokeStyle='#c9bea4';
        for (let y=12;y<wallBottom-8;y+=24) {ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+38,y);ctx.stroke();}
        for (let dx=10;dx<38;dx+=12) {ctx.beginPath();ctx.moveTo(x+dx,0);ctx.lineTo(x+dx,wallBottom-8);ctx.stroke();}
      }
      // A pipe emerging from the tiled wall, above an oval tiled basin.
      ctx.fillStyle='#a1cbc2'; ctx.fillRect(42, 0, 60, 94);
      ctx.fillStyle='#e2f1e7'; ctx.fillRect(49, 0, 46, 91);
      ctx.fillStyle='#baded3'; ctx.fillRect(49, 20, 6, 70);
      ctx.fillStyle='#a8cec4'; ctx.beginPath(); ctx.ellipse(72, 92, 33, 22, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle='#edf6e9'; ctx.beginPath(); ctx.ellipse(72, 92, 28, 18, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle='#376d70'; ctx.beginPath(); ctx.ellipse(72, 95, 22, 13, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle='#1f4b51'; ctx.beginPath(); ctx.ellipse(72, 96, 17, 9, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle='#d9eee2'; ctx.beginPath(); ctx.ellipse(89, wallBottom+43, 69, 33, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle='#8bc9c0'; ctx.beginPath(); ctx.ellipse(89, wallBottom+43, 62, 26, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle='#1daaa0'; ctx.beginPath(); ctx.ellipse(89, wallBottom+42, 57, 21, 0, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle='#b9e8dd'; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(89, wallBottom+42, 51, 17, 0, 0, Math.PI*2); ctx.stroke();
      ctx.fillStyle='#2d6871'; ctx.beginPath(); ctx.ellipse(114,wallBottom+43,6,3,0,0,Math.PI*2); ctx.fill();
      // A separate pool beside the boss desk, clear of the main floor.
      const p=this.poolBounds();
      ctx.fillStyle='#a99e80'; ctx.fillRect(p.x+5,p.y+7,p.w,p.h);
      ctx.fillStyle='#f2e9cf'; ctx.fillRect(p.x,p.y,p.w,p.h);
      ctx.fillStyle='#c9bda1';
      for(let x=p.x+24;x<p.x+p.w;x+=32) {ctx.fillRect(x,p.y,1,9);ctx.fillRect(x,p.y+p.h-9,1,9);}
      ctx.fillStyle='#167c7d'; ctx.fillRect(p.x+10,p.y+10,p.w-20,p.h-20);
      ctx.fillStyle='#20a49d'; ctx.fillRect(p.x+13,p.y+14,p.w-26,p.h-27);
      ctx.fillStyle='#37b8aa'; ctx.fillRect(p.x+13,p.y+14,p.w-26,12);
      ctx.fillStyle='#86d7c6';
      for(let x=p.x+24;x<p.x+p.w-30;x+=80) {ctx.fillRect(x,p.y+34,38,2);ctx.fillRect(x+20,p.y+61,24,2);}
    } else {
      // Yellow patterned wallpaper and an ochre carpet, inspired by the references.
      ctx.fillStyle='#d3c36f'; ctx.fillRect(0,0,W,wallBottom);
      ctx.fillStyle='#b9aa70'; ctx.fillRect(0,wallBottom,W,H-wallBottom);
      ctx.fillStyle='#c4b47c';
      for(let y=wallBottom+12;y<H;y+=45) for(let x=(y%90 ? 12 : 39);x<W;x+=75) ctx.fillRect(x,y,30,2);
      ctx.fillStyle='#ae9f6a';
      for(let y=wallBottom+31;y<H;y+=64) for(let x=28;x<W;x+=110) ctx.fillRect(x,y,18,2);
      ctx.strokeStyle='#c3b363'; ctx.lineWidth=1;
      for(let x=8;x<W;x+=18) for(let y=6;y<wallBottom-12;y+=22) {
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+4,y+6);ctx.lineTo(x,y+12);ctx.lineTo(x-4,y+6);ctx.closePath();ctx.stroke();
      }
      ctx.fillStyle='#e7e1b5'; for (let x=45;x<W;x+=230) {ctx.fillRect(x,16,130,16);ctx.fillStyle='#f8f2d8';ctx.fillRect(x+5,20,120,8);ctx.fillStyle='#e7e1b5';}
      ctx.fillStyle='#8c8050';ctx.fillRect(0,wallBottom-10,W,10);
      // Inverted chair: four legs above a foreshortened seat, back below.
      ctx.fillStyle='#59402c';
      ctx.fillRect(127,0,6,40); ctx.fillRect(180,0,6,40);
      ctx.fillRect(139,0,6,34); ctx.fillRect(192,0,6,34);
      ctx.fillRect(125,36,66,8); ctx.fillRect(136,29,62,7);
      ctx.fillRect(125,36,6,48); ctx.fillRect(185,36,6,48);
      ctx.fillRect(125,80,66,8);
      ctx.fillRect(137,53,43,5); ctx.fillRect(137,66,43,5);
      ctx.fillStyle='#4b7374'; ctx.fillRect(132,33,51,5);
      ctx.fillStyle='#987750'; ctx.fillRect(128,38,61,3);
      // A plastic palm emerging from the carpet next to the boss's desk.
      const px=Math.min(W-45,LAYOUT.boss.x+195), py=LAYOUT.boss.deskBottom-5;
      ctx.fillStyle='#7d724e';ctx.beginPath();ctx.ellipse(px,py,34,8,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#745b3c';ctx.fillRect(px-4,py-45,8,42);
      ctx.strokeStyle='#536746';ctx.lineWidth=5;
      for(const [dx,dy] of [[-32,-55],[-23,-73],[-6,-77],[13,-76],[29,-60]]) {
        ctx.beginPath();ctx.moveTo(px,py-43);ctx.lineTo(px+dx,py+dy);ctx.stroke();
        ctx.beginPath();ctx.moveTo(px+dx,py+dy);ctx.lineTo(px+dx+(dx<0?-9:9),py+dy+9);ctx.stroke();
      }
    }
    this.drawPortrait(ctx);
    this.drawGameTable(ctx, LAYOUT.compact ? W/2 : 1070, LAYOUT.compact ? H-115 : 620);
  }

  drawPortrait(ctx) {
    const portrait = SPRITES.get('aurelia_portrait');
    if (!portrait) return;
    const {x, y, size} = portraitFrame(LAYOUT);
    ctx.save();
    ctx.fillStyle = '#50351f'; ctx.fillRect(x, y, size, size);
    ctx.fillStyle = '#c9a968'; ctx.fillRect(x+3, y+3, size-6, size-6);
    ctx.fillStyle = '#493421'; ctx.fillRect(x+5, y+5, size-10, size-10);
    ctx.drawImage(portrait.img, x+7, y+7, size-14, size-14);
    ctx.restore();
  }

  drawGameTable(ctx, x, y) {
    // Miniatures and small ruins on a pixel-art skirmish table.
    ctx.save();
    ctx.translate(x - 80, y - 64);
    ctx.fillStyle = '#342317'; ctx.fillRect(0, 35, 160, 8);
    ctx.fillStyle = '#593a22'; ctx.fillRect(6, 43, 148, 20);
    ctx.fillStyle = '#2c2118'; ctx.fillRect(10, 61, 10, 22); ctx.fillRect(140, 61, 10, 22);
    ctx.fillStyle = '#c69a64'; ctx.fillRect(0, 0, 160, 36);
    ctx.fillStyle = '#475944'; ctx.fillRect(5, 4, 150, 28);
    ctx.fillStyle = '#828879'; ctx.fillRect(33, 5, 25, 16); ctx.fillRect(33, 2, 5, 8);
    ctx.fillRect(53, 2, 5, 15); ctx.fillRect(105, 12, 24, 14); ctx.fillRect(110, 7, 8, 7);
    ctx.fillStyle = '#353e37'; ctx.fillRect(39, 13, 8, 8); ctx.fillRect(112, 18, 8, 8);
    ctx.fillStyle = '#baaa86'; ctx.fillRect(69, 24, 11, 3); ctx.fillRect(133, 27, 8, 3);
    for (const [px, py, col, light] of [[13,10,'#a23029','#da6550'],[65,3,'#a23029','#da6550'],[85,17,'#28578a','#568cc1'],[135,4,'#28578a','#568cc1']]) {
      // Bulky shoulder plates, helmet and backpack silhouette evoke armoured marines.
      ctx.fillStyle = '#252b2a'; ctx.fillRect(px-2, py+18, 16, 3);
      ctx.fillStyle = '#333a37'; ctx.fillRect(px+3, py+15, 3, 4); ctx.fillRect(px+9, py+15, 3, 4);
      ctx.fillStyle = col; ctx.fillRect(px+2, py+5, 11, 10); ctx.fillRect(px, py+5, 4, 6); ctx.fillRect(px+11, py+5, 4, 6);
      ctx.fillStyle = light; ctx.fillRect(px+3, py+5, 3, 3); ctx.fillRect(px+10, py+5, 3, 3);
      ctx.fillStyle = col; ctx.fillRect(px+5, py, 6, 6);
      ctx.fillStyle = '#c8d6ca'; ctx.fillRect(px+6, py+2, 4, 1);
      ctx.fillStyle = '#342c27'; ctx.fillRect(px+13, py+9, 7, 2);
    }
    ctx.restore();
  }

  poolBounds() {
    const x = LAYOUT.boss.x + 175;
    return {x, y:LAYOUT.wallBottom+22, w:Math.min(260,LAYOUT.W-x-12), h:LAYOUT.compact?92:125};
  }

  smileyPeek(now) {
    const t=now%70000;
    if(t<12000 || t>=22000) return 0;
    return Math.min(1,(t-12000)/1800,(22000-t)/1800);
  }

  drawSmiley(ctx, now) {
    const amount=this.smileyPeek(now);
    if(!amount) return;
    // Drawn behind the boss: it peeks to the right, then hides again.
    const x=LAYOUT.boss.x+128+amount*38, y=LAYOUT.boss.deskBottom-65;
    ctx.save();
    ctx.fillStyle='#b78416';ctx.beginPath();ctx.arc(x+4,y+3,57,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f1c52e';ctx.beginPath();ctx.arc(x,y,55,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffe35c';ctx.beginPath();ctx.arc(x-13,y-17,28,Math.PI*1.05,Math.PI*1.65);ctx.lineTo(x-13,y-17);ctx.fill();
    ctx.fillStyle='#29241c';ctx.beginPath();ctx.ellipse(x-19,y-12,7,10,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(x+19,y-12,7,10,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#29241c';ctx.lineWidth=7;ctx.beginPath();ctx.arc(x,y+1,32,0.2,Math.PI-0.2);ctx.stroke();
    ctx.restore();
  }

  backroomsGhost(now, reducedMotion) {
    if (reducedMotion) return null;
    const t=now%70000;
    return t>=22000 && t<22900 ? (t-22000)/900 : null;
  }

  drawBackroomsGhost(ctx, now) {
    const reduced=typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t=this.backroomsGhost(now,reduced);
    if(t === null) return;
    const x=-35+t*(LAYOUT.W+70), y=LAYOUT.wallBottom+68;
    const shake=Math.sin(now*.18)*3;
    ctx.save();ctx.globalAlpha=.52;ctx.strokeStyle='#342e23';ctx.fillStyle='#342e23';ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(x+shake,y-40,9,13,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(x+shake,y-26);ctx.lineTo(x-2-shake,y+5);ctx.lineTo(x-20,y+35);
    ctx.moveTo(x-2-shake,y+5);ctx.lineTo(x+19,y+36);ctx.moveTo(x+shake,y-23);ctx.lineTo(x-23,y-4);
    ctx.moveTo(x+shake,y-23);ctx.lineTo(x+22,y-9);ctx.stroke();ctx.restore();
  }

  poolFrame(now) {
    const cycle = Math.floor(now / 8000), t = now % 8000;
    return {phase: t < 1400 ? 'fall' : t < 2100 ? 'splash' : t < 3100 ? 'suction' : 'pause',
      progress: t < 1400 ? t / 1400 : t < 2100 ? (t-1400)/700 : t < 3100 ? (t-2100)/1000 : 1,
      object: this.poolObjects[cycle % this.poolObjects.length]};
  }

  drawPoolAnimation(ctx, now) {
    const frame = this.poolFrame(now), waterY = LAYOUT.wallBottom + 34;
    if (frame.phase === 'pause') return;
    const x = frame.phase === 'suction' ? 72 + frame.progress * 36 : 72;
    const y = frame.phase === 'fall' ? 104 + (waterY-104) * frame.progress * frame.progress : waterY;
    const size = frame.phase === 'suction' ? Math.max(0, 1-frame.progress) : 1;
    ctx.save(); ctx.translate(x,y); ctx.scale(size,size);
    if (frame.object === 'duck') {
      ctx.fillStyle='#f9d83d'; ctx.fillRect(-12,-7,23,11); ctx.fillRect(3,-16,10,12);
      ctx.fillStyle='#f0932e'; ctx.fillRect(12,-12,6,4); ctx.fillStyle='#26271c'; ctx.fillRect(9,-14,2,2);
      ctx.fillStyle='#d8a82a'; ctx.fillRect(-6,-4,10,3);
    } else if (frame.object === 'ball') {
      ctx.fillStyle='#f26b5f'; ctx.fillRect(-8,-14,16,14); ctx.fillStyle='#f7e293'; ctx.fillRect(-3,-14,5,14);
    } else if (frame.object === 'ring') {
      ctx.fillStyle='#ed8da9'; ctx.fillRect(-12,-9,24,9); ctx.fillStyle='#449ca7'; ctx.fillRect(-6,-6,12,4);
    } else {
      ctx.fillStyle='#f4bf50'; ctx.fillRect(-12,-7,24,7); ctx.fillRect(-8,0,16,3); ctx.fillStyle='#e8f4e7'; ctx.fillRect(-1,-18,3,11); ctx.fillRect(2,-16,7,7);
    }
    ctx.restore();
    if (frame.phase === 'splash') {
      ctx.fillStyle='#e3f7ef'; const d=Math.round(frame.progress*12);
      ctx.fillRect(55-d,waterY-7-d,4,7); ctx.fillRect(87+d,waterY-8-d,4,7); ctx.fillRect(66,waterY-17-d,4,6);
    }
    if (frame.phase === 'suction') {
      ctx.strokeStyle='#d1f4ec'; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(111,waterY+5,13,5,0,0,Math.PI*2); ctx.stroke();
    }
  }

  draw(ctx, now = 0) {
    if (!this.built) this.build();
    ctx.drawImage(this.layer, 0, 0);
    if (this.theme === 'poolrooms') { this.drawPoolAnimation(ctx, now); this.drawSmiley(ctx, now); }
    if (this.theme === 'backrooms') this.drawBackroomsGhost(ctx, now);
  }
}
