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
    ctx.fillStyle = pool ? '#d9efdf' : '#cbbd76'; ctx.fillRect(0, 0, W, wallBottom);
    ctx.fillStyle = pool ? '#89ced0' : '#aea16c'; ctx.fillRect(0, wallBottom, W, H-wallBottom);
    // Repeating tiles and fluorescent panels evoke two different liminal spaces.
    ctx.strokeStyle = pool ? '#b7d8ca' : '#b5a762'; ctx.lineWidth = 2;
    for (let x=0; x<W; x+=48) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,wallBottom); ctx.stroke(); }
    for (let y=0; y<wallBottom; y+=32) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
    ctx.strokeStyle = pool ? '#aeddd8' : '#b9ab75';
    for (let y=wallBottom; y<H; y+=48) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
    if (pool) {
      ctx.fillStyle='#57aeb9'; ctx.fillRect(0, H-38, W, 38);
      ctx.fillStyle='#d3f0e2'; for (let x=0;x<W;x+=75) ctx.fillRect(x,H-24,38,3);
    } else {
      ctx.fillStyle='#e7e1b5'; for (let x=45;x<W;x+=230) {ctx.fillRect(x,16,130,16);ctx.fillStyle='#f8f2d8';ctx.fillRect(x+5,20,120,8);ctx.fillStyle='#e7e1b5';}
      ctx.fillStyle='#8c8050';ctx.fillRect(0,wallBottom-10,W,10);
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

  draw(ctx) {
    if (!this.built) this.build();
    ctx.drawImage(this.layer, 0, 0);
  }
}
