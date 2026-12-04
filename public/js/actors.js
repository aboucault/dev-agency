/* dynamic actors: workers (subagents) and the boss (orchestrator).
   Worker animation is a small state machine driven by server events:
     spawning -> working -> (completed) delivering -> resting
     resting/working <- recalled ; working -> failed -> failed_idle
*/
"use strict";

const teamMembers = () => typeof AGENCY_CONFIG === 'undefined'
  ? [{key:'devon',name:'Devon'},{key:'ursula',name:'Ursula'},{key:'karen',name:'Karen'},{key:'gregoire',name:'Grégoire'}] : AGENCY_CONFIG.team;
const normalizedName = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const WALK_SPEED = 150;         // px/s
const FRAME_MS = 170;           // walk frame flip
const PRESENT_MS = 1900;        // standing at the boss with documents
const ZZZ_MS = 950;

const deliveryQueue = [];       // worker ids waiting at the boss
let deliveredPile = 0;          // paper stack on the boss desk
const restSpotOwners = new Map(); // spotIndex -> workerId

function claimRestSpot(id) {
  for (let i = 0; i < LAYOUT.restSpots.length; i++) {
    if (!restSpotOwners.has(i)) {
      restSpotOwners.set(i, id);
      return { idx: i, ...LAYOUT.restSpots[i] };
    }
  }
  // all taken: squeeze beside the last spot with a small offset
  const s = LAYOUT.restSpots[LAYOUT.restSpots.length - 1];
  return { idx: -1, ...s, x: s.x - 26 };
}
function releaseRestSpot(id) {
  for (const [i, owner] of restSpotOwners) if (owner === id) restSpotOwners.delete(i);
}

// Route moving actors around the tabletop, whose dimensions match scene.js.
function gameTableBounds() {
  const x = LAYOUT.compact ? LAYOUT.W / 2 : 1070;
  const y = LAYOUT.compact ? LAYOUT.H - 115 : 620;
  return {left:x-82, right:x+82, top:y-66, bottom:y+22};
}
function tableSegmentCrosses(a, b) {
  const r=gameTableBounds(), dx=b.x-a.x, dy=b.y-a.y;
  let enter=0, leave=1;
  for (const [p,q] of [[-dx,a.x-r.left],[dx,r.right-a.x],[-dy,a.y-r.top],[dy,r.bottom-a.y]]) {
    if (p===0) { if (q<=0) return false; continue; }
    const t=q/p;
    if (p<0) enter=Math.max(enter,t); else leave=Math.min(leave,t);
    if (enter>=leave) return false;
  }
  return leave>0 && enter<1;
}
function avoidGameTable(start, points) {
  const r=gameTableBounds(), m=12;
  const corners=[{x:r.left-m,y:r.top-m},{x:r.right+m,y:r.top-m},{x:r.left-m,y:r.bottom+m},{x:r.right+m,y:r.bottom+m}];
  const result=[]; let current=start;
  for (const requested of points) {
    let target=requested;
    if (target.x>r.left && target.x<r.right && target.y>r.top && target.y<r.bottom) {
      const options=[{x:r.left-m,y:target.y},{x:r.right+m,y:target.y},{x:target.x,y:r.top-m},{x:target.x,y:r.bottom+m}];
      target=options.reduce((a,b)=>Math.hypot(a.x-requested.x,a.y-requested.y)<Math.hypot(b.x-requested.x,b.y-requested.y)?a:b);
    }
    if (!tableSegmentCrosses(current,target)) { result.push(target); current=target; continue; }
    const nodes=[current,...corners,target], dist=nodes.map(()=>Infinity), prev=nodes.map(()=>-1), used=new Set(); dist[0]=0;
    while (used.size<nodes.length) {
      let i=-1; for(let j=0;j<nodes.length;j++) if(!used.has(j) && (i<0 || dist[j]<dist[i])) i=j;
      if(i<0 || !Number.isFinite(dist[i]) || i===nodes.length-1) break;
      used.add(i);
      for(let j=1;j<nodes.length;j++) if(!used.has(j) && !tableSegmentCrosses(nodes[i],nodes[j])) {
        const d=dist[i]+Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y);
        if(d<dist[j]) {dist[j]=d;prev[j]=i;}
      }
    }
    if(prev[nodes.length-1]<0) { result.push(target); current=target; continue; }
    const path=[]; for(let i=nodes.length-1;i>0;i=prev[i]) path.unshift(nodes[i]);
    result.push(...path); current=target;
  }
  return result;
}
function corridorY(deskY) { return deskY + 20; }

class Worker {
  constructor(id, name, deskIdx) {
    this.id = id;
    this.name = name;
    this.deskIdx = deskIdx;                  // -1 => no desk (overflow)
    this.desk = deskIdx >= 0 ? LAYOUT.desks[deskIdx] : null;
    this.state = "spawning";
    this.x = LAYOUT.door.x;
    this.y = LAYOUT.door.y;
    this.waypoints = [];
    this.facing = 1;                         // 1 right, -1 left (side sprites)
    this.bubble = new CloudBubble();
    this.task = "";
    this.history = [];
    this.bobT = Math.random() * 10;
    this.frame = 0;
    this.lastFrame = 0;
    this.presentUntil = 0;
    this.zzz = [];                           // resting particles
    this.lastZzz = 0;
    this.throwAnim = null;                   // {t0, from, to}
    this.alpha = 1;
    if (this.desk) {
      this.waypoints = this.pathTo(this.desk.x - 12, this.desk.y + 4);
    } else {
      // overflow: stand by the door with a briefcase
      const n = deliveryQueue.length;
      this.waypoints = [{ x: LAYOUT.door.x - 180 + (id.charCodeAt(3) % 5) * 46, y: LAYOUT.door.y - 6 }];
    }
  }

  /* ---------- movement ---------------------------------------------- */
  pathTo(x, y) {
    // L-shaped walk through the aisle so he never crosses desks
    const pts = [];
    const corr = LAYOUT.compact ? Math.max(LAYOUT.boss.deskBottom + 55, Math.min(LAYOUT.H - 30, y + 38)) : (this.y <= 567 ? 512 : 668);
    if (Math.abs(this.x - LAYOUT.aisleX) > 40) {
      pts.push({ x: this.x, y: corr });
      pts.push({ x: LAYOUT.aisleX, y: corr });
    }
    pts.push({ x: LAYOUT.aisleX, y });
    pts.push({ x, y });
    return avoidGameTable({x:this.x,y:this.y}, pts);
  }

  moveStep(now, dt) {
    if (!this.waypoints.length) return false;
    const tgt = this.waypoints[0];
    const dx = tgt.x - this.x, dy = tgt.y - this.y;
    const dist = Math.hypot(dx, dy);
    const step = WALK_SPEED * dt / 1000;
    if (dist <= step) {
      this.x = tgt.x; this.y = tgt.y;
      this.waypoints.shift();
      return this.waypoints.length > 0;
    }
    this.x += dx / dist * step;
    this.y += dy / dist * step;
    if (Math.abs(dx) > Math.abs(dy)) this.facing = dx > 0 ? 1 : -1;
    if (now - this.lastFrame > FRAME_MS) { this.frame ^= 1; this.lastFrame = now; }
    return true;
  }

  /* ---------- server-driven state changes --------------------------- */
  setText(text) { this.bubble.setText(text); }
  setTask(task) { this.task = String(task || "").trim(); }
  setHistory(history) {
    this.history = Array.isArray(history)
      ? history.map(text => String(text || "").trim()).filter(Boolean) : [];
  }
  appendProgress(text) {
    text = String(text || "").replace(/\r/g, "").trim();
    if (!text) return false;
    this.history.push(text);
    return true;
  }

  onCompleted(now) {
    if (["delivering", "resting", "rest_walk"].includes(this.state)) return;
    this.state = "delivering";
    this.waypoints = this.pathTo(LAYOUT.queueSlots[0].x, LAYOUT.queueSlots[0].y);
    if (!deliveryQueue.includes(this.id)) deliveryQueue.push(this.id);
  }

  onRecalled() {
    if (this.state === "working") return;
    this.loungeMoving = false;
    const qi = deliveryQueue.indexOf(this.id);
    if (qi >= 0) deliveryQueue.splice(qi, 1);
    this.presentUntil = 0;
    this.state = "recalled";
    this.bubble.mood = "normal";
    releaseRestSpot(this.id);
    this.restSpot = null;
    if (this.desk) this.waypoints = this.pathTo(this.desk.x - 12, this.desk.y + 4);
  }

  onFailed(now) {
    if (this.state === "failed" || this.state === "failed_idle") return;
    const qi = deliveryQueue.indexOf(this.id);
    if (qi >= 0) deliveryQueue.splice(qi, 1);
    this.presentUntil = 0;
    this.throwAnim = null;
    releaseRestSpot(this.id);
    this.restSpot = null;
    this.state = "failed";
    // walk to the nearest trash bin, then throw the papers away
    let bin = LAYOUT.trashBins[0];
    if (this.desk) {
      for (const b of LAYOUT.trashBins) {
        if (Math.hypot(b.x - this.desk.x, b.y - this.desk.y) <
            Math.hypot(bin.x - this.desk.x, bin.y - this.desk.y)) bin = b;
      }
    }
    this.bin = bin;
    this.waypoints = this.pathTo(bin.x - 20, bin.y + 12);
    this.bubble.mood = "error";
  }

  /* ---------- per-frame update -------------------------------------- */
  update(now, dt, workers) {
    this.bubble.update(now);
    switch (this.state) {
      case "spawning": {
        this.alpha = Math.min(1, (this.alpha ?? 0) + dt / 500);
        if (!this.moveStep(now, dt)) this.state = "working";
        break;
      }
      case "working":
        this.bobT += dt;
        break;
      case "delivering": {
        if (this.moveStep(now, dt)) break;
        // wait for our queue slot (only the front worker presents)
        const qi = deliveryQueue.indexOf(this.id);
        const slot = LAYOUT.queueSlots[Math.min(qi, LAYOUT.queueSlots.length - 1)];
        if (Math.abs(this.x - slot.x) > 2 || Math.abs(this.y - slot.y) > 2) {
          this.waypoints = [{ x: slot.x, y: slot.y }];
          break;
        }
        if (qi === 0) {
          if (!this.presentUntil) this.presentUntil = now + PRESENT_MS;
          if (now >= this.presentUntil) {
            deliveryQueue.shift();
            this.presentUntil = 0;
            deliveredPile = Math.min(deliveredPile + 1, 6);
            Boss.nod(now);
            this.state = "rest_walk";
            this.restSpot = claimRestSpot(this.id);
            const s = this.restSpot;
            const standX = s.kind === "chaise" ? s.x - 46 : s.x;
            this.waypoints = this.pathTo(standX, s.y);
          }
        }
        break;
      }
      case "rest_walk":
        if (!this.moveStep(now, dt)) {
          this.state = "resting";
          this.bubble.mood = "dim";
          if (!this.bubble.text) this.bubble.setText(typeof OfficeLanguage === "undefined" ? "Mission terminée." : OfficeLanguage.t("finished"));
        }
        break;
      case "resting":
        if (now - this.lastZzz > ZZZ_MS) {
          this.lastZzz = now;
          this.zzz.push({ x: this.x + 26, y: this.y - 58, t: 0 });
          if (this.zzz.length > 3) this.zzz.shift();
        }
        for (const z of this.zzz) z.t += dt;
        break;
      case "recalled":
        if (!this.moveStep(now, dt)) this.state = "working";
        break;
      case "failed": {
        if (this.moveStep(now, dt)) break;
        if (!this.throwAnim) {
          this.throwAnim = { t0: now, from: { x: this.x + 8, y: this.y - 44 }, to: this.bin };
        }
        if (now - this.throwAnim.t0 > 650) {
          this.throwAnim = null;
          this.state = "failed_back";
          if (this.desk) this.waypoints = this.pathTo(this.desk.x - 12, this.desk.y + 4);
          else this.state = "failed_idle";
        }
        break;
      }
      case "failed_back":
        if (!this.moveStep(now, dt)) this.state = "failed_idle";
        break;
      case "failed_idle":
        break;
    }
  }

  /* ---------- drawing ------------------------------------------------ */
  drawMember(ctx, pose, x, y, opts = {}) {
    const member = teamMembers().find(x => normalizedName(x.name) === normalizedName(this.name))?.key || normalizedName(this.name);
    const variant = `${member}_${pose}`;
    SPRITES.draw(ctx, SPRITES.get(variant) ? variant : pose, x, y, opts);
  }

  drawSprite(ctx, now) {
    const walking = this.waypoints.length > 0 &&
      (this.loungeMoving || ["spawning", "delivering", "rest_walk", "recalled", "failed", "failed_back"].includes(this.state));

    if (walking) {
      const dx = this.waypoints[0].x - this.x;
      const dy = this.waypoints[0].y - this.y;
      let name;
      if (Math.abs(dx) >= Math.abs(dy)) {
        name = this.frame ? "walk_side_a" : "walk_side_b";
        this.drawMember(ctx, name, this.x, this.y, { flip: this.facing === 1, alpha: this.alpha });
      } else {
        name = dy < 0 ? "walk_back" : "walk_front";
        // subtle 2-frame hop so vertical walks don't look static
        this.drawMember(ctx, name, this.x, this.y + (this.frame ? -2 : 0), { alpha: this.alpha });
      }
      return;
    }

    switch (this.state) {
      case "delivering": {
        // standing in front of the boss holding the documents
        this.drawMember(ctx, "documents", this.x, this.y);
        break;
      }
      case "failed": {
        this.drawMember(ctx, "documents", this.x, this.y);
        break;
      }
      case "resting": {
        // lounging depends on the spot: chaise tilt / cushion sit / coffee stand
        const kind = this.restSpot ? this.restSpot.kind : "cushion";
        if (kind === "chaise") {
          this.drawMember(ctx, "sit_naked", this.x + 38, this.y - 4, { rotate: -0.16 });
        } else if (kind === "cushion") {
          this.drawMember(ctx, "sit_naked", this.x, this.y - 4);
        } else if (kind === 'game') {
          const direction = this.restSpot.facing;
          this.drawMember(ctx, direction === 'up' ? 'stand_back' : 'stand_side', this.x, this.y,
            { flip: direction === 'right' });
          this.drawGameAction(ctx, now);
        } else {
          this.drawMember(ctx, "coffee", this.x, this.y);
        }
        break;
      }
      case "failed_idle": {
        // face-down on the desk: slumped low, only the back of the head shows
        if (this.desk) this.drawMember(ctx, "upper_back", this.desk.x - 8, this.desk.y - 18);
        else this.drawMember(ctx, "stand_front", this.x, this.y);
        break;
      }
      case "working": {
        if (this.desk) {
          const bob = Math.sin(this.bobT / 140) * 1.6;
          this.drawMember(ctx, "upper_back", this.desk.x - 8, this.desk.y + 2 + bob);
        } else {
          this.drawMember(ctx, "briefcase", this.x, this.y);
        }
        break;
      }
      default:
        this.drawMember(ctx, "stand_front", this.x, this.y, { alpha: this.alpha });
    }
  }

  drawGameAction(ctx, now) {
    const spot = this.restSpot;
    const cycle = Math.floor(now / 2200);
    if (cycle % 4 !== spot.seat || now % 2200 > 1500) return;
    const tableX = LAYOUT.compact ? LAYOUT.W / 2 : 1070;
    const tableY = LAYOUT.compact ? LAYOUT.H - 115 : 620;
    const handX = tableX + [-53, 53, -30, 30][spot.seat];
    const handY = tableY - 49 + Math.round(3 * Math.sin(now / 180));
    const shoulderX = this.x + (spot.facing === 'right' ? 16 : spot.facing === 'left' ? -16 : 8);
    const shoulderY = this.y - 56;
    ctx.save();
    ctx.strokeStyle = '#37445d'; ctx.lineWidth = 8; ctx.lineCap = 'square';
    ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.fillStyle = '#e2b990'; ctx.fillRect(handX - 4, handY - 4, 8, 8);
    if (cycle % 2 === 0) {
      // Move a small armoured miniature in the player's hand.
      ctx.fillStyle = '#4d79a5'; ctx.fillRect(handX + 3, handY - 6, 6, 8);
      ctx.fillStyle = '#d5d9d4'; ctx.fillRect(handX + 5, handY - 8, 3, 3);
    } else {
      // A tiny die changes face as it is rolled onto the board.
      ctx.fillStyle = '#f6edda'; ctx.fillRect(handX + 6, handY + 2, 8, 8);
      ctx.fillStyle = '#3a3028'; ctx.fillRect(handX + 8 + (Math.floor(now / 200) % 2) * 3, handY + 5, 2, 2);
    }
    ctx.restore();
  }

  visualPose() {
    const walking = this.waypoints.length > 0 &&
      (this.loungeMoving || ["spawning", "delivering", "rest_walk", "recalled", "failed", "failed_back"].includes(this.state));
    if (walking) return { x: this.x, y: this.y, sprite: "walk_front" };
    if (this.state === "working" && this.desk) {
      return { x: this.desk.x - 8, y: this.desk.y + 2, sprite: "upper_back" };
    }
    if (this.state === "failed_idle" && this.desk) {
      return { x: this.desk.x - 8, y: this.desk.y - 18, sprite: "upper_back" };
    }
    if (this.state === "resting") {
      const kind = this.restSpot ? this.restSpot.kind : "cushion";
      if (kind === "chaise") {
        return { x: this.x + 38, y: this.y - 4, sprite: "sit_naked", pad: 14 };
      }
      if (kind === "cushion") {
        return { x: this.x, y: this.y - 4, sprite: "sit_naked" };
      }
      if (kind === 'game') return { x: this.x, y: this.y, sprite: 'stand_back' };
      return { x: this.x, y: this.y, sprite: "coffee" };
    }
    if (this.state === "working" && !this.desk) {
      return { x: this.x, y: this.y, sprite: "briefcase" };
    }
    if (this.state === "delivering" || this.state === "failed") {
      return { x: this.x, y: this.y, sprite: "documents" };
    }
    return { x: this.x, y: this.y, sprite: "stand_front" };
  }

  headPos() {
    const pose = this.visualPose();
    const sprite = SPRITES.get(pose.sprite);
    return { x: pose.x, y: pose.y - (sprite?.h || 90) + 20 };
  }

  hitBounds() {
    const pose = this.visualPose();
    const sprite = SPRITES.get(pose.sprite);
    const pad = pose.pad || 10;
    const w = Math.max(sprite?.w || 56, 56) + pad * 2;
    const h = (sprite?.h || 90) + pad * 2;
    return { x: pose.x - w / 2, y: pose.y - h + pad, w, h };
  }

  hitTest(px, py) {
    const b = this.hitBounds();
    return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
  }

  drawBubble(ctx, now) {
    // while delivering / heading to the lounge the documents pose tells the
    // story — hide the cloud so it never covers the boss
    const hidden = this.state === "resting" || ["delivering", "rest_walk", "spawning"].includes(this.state)
      && this.waypoints.length > 0;
    this.bubble.visible = !hidden;
    const h = this.headPos();
    const cx = Math.max(BUBBLE.width / 2 + 6,
      Math.min(LAYOUT.W - BUBBLE.width / 2 - 6, h.x));
    const minTop = LAYOUT.compact ? LAYOUT.boss.deskBottom + 18 : undefined;
    this.bubble.draw(ctx, cx, h.x, h.y, now, minTop);
    if (this.state === "resting") {
      ctx.save();
      ctx.font = "bold 18px 'PingFang SC', serif";
      for (const z of this.zzz) {
        const t = z.t / 1400;
        if (t > 1) continue;
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = "#4a6db5";
        ctx.strokeStyle = "#22304a";
        ctx.lineWidth = 2.5;
        const zx = z.x + t * 16, zy = z.y - t * 30;
        ctx.strokeText("Z", zx, zy);
        ctx.fillText("Z", zx, zy);
      }
      ctx.restore();
    }
    if (this.throwAnim) {
      const t = Math.min(1, (now - this.throwAnim.t0) / 650);
      const { from, to } = this.throwAnim;
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - 14 - from.y) * t - 46 * Math.sin(Math.PI * t);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 5);
      ctx.fillStyle = "#f5f2e8";
      ctx.strokeStyle = "#4a3b2c";
      ctx.lineWidth = 1.5;
      ctx.fillRect(-6, -4, 12, 9);
      ctx.strokeRect(-6, -4, 12, 9);
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ boss */
const Boss = {
  nodUntil: 0,
  nodCount: 0,
  bubble: new BossBubble(),
  nextShout: 0,
  rateLimits: null,
  contextRemaining: null,

  nod(now) {
    this.nodUntil = now + 620;
  },

  update(now, anyWorking) {
    if (anyWorking) {
      if (!this.nextShout) this.nextShout = now + 12000 + Math.random() * 8000;
      if (now >= this.nextShout && now > this.bubble.until) {
        this.bubble.shout(now);
        this.nextShout = now + 20000 + Math.random() * 20000;   // 20-40s
      }
    } else {
      this.nextShout = 0;
    }
  },

  draw(ctx, now, theme = 'office') {
    const nodding = now < this.nodUntil;
    const dy = nodding ? Math.round(Math.sin((this.nodUntil - now) / 90) * 2 + 2) : 0;
    SPRITES.draw(ctx, "boss_chair", LAYOUT.boss.x, LAYOUT.boss.chairBottom, { dy });
    SPRITES.draw(ctx, "boss", LAYOUT.boss.x, LAYOUT.boss.bossBottom, { dy });
    const phase = now % 24000;
    const bx = LAYOUT.boss.x, by = LAYOUT.boss.deskBottom;
    const desk = SPRITES.get('boss_desk');
    const coffee = theme === 'office' && phase >= 13000 && phase < 16500 && desk;
    // Hide the original cup only while it is being moved; the moving sprite
    // below is cropped from that same cup in the desk image.
    ctx.save();
    if (coffee) {
      const top = by - desk.h;
      const scale = desk.w / desk.img.width;
      ctx.beginPath();
      ctx.rect(0, 0, LAYOUT.W, LAYOUT.H);
      ctx.rect(bx - desk.w / 2 + 388 * scale, top, 45 * scale, 56 * scale);
      ctx.clip('evenodd');
    }
    if (theme === 'office') SPRITES.draw(ctx, "boss_desk", bx, by);
    else {
      const pool = theme === 'poolrooms';
      ctx.fillStyle = pool ? '#b9d1cf' : '#9a886b'; ctx.fillRect(bx-170,by-117,340,20);
      ctx.fillStyle = pool ? '#789d9b' : '#756b5a'; ctx.fillRect(bx-158,by-97,316,97);
      ctx.fillStyle = pool ? '#d2e8de' : '#cbbd9e'; ctx.fillRect(bx-161,by-123,322,8);
      if (pool) {
        ctx.fillStyle='#397e9b'; ctx.fillRect(bx+91,by-172,47,51); ctx.fillRect(bx+85,by-166,59,39);
        ctx.fillStyle='#72c3d8'; ctx.fillRect(bx+94,by-169,41,43); ctx.fillRect(bx+89,by-162,51,29);
        ctx.fillStyle='#d9f0e9'; ctx.fillRect(bx+96,by-164,37,29); ctx.fillStyle='#285c70'; ctx.fillRect(bx+100,by-160,29,21);
        ctx.fillStyle='#9bdee5'; ctx.fillRect(bx+103,by-156,20,3);
      } else {
        ctx.fillStyle='#cbbd9e'; ctx.fillRect(bx+85,by-164,59,45);
        ctx.fillStyle='#eee5c8'; ctx.fillRect(bx+89,by-160,51,36);
        ctx.fillStyle='#3a514a'; ctx.fillRect(bx+94,by-155,41,26);
      }
    }
    ctx.restore();
    ctx.save();
    if (phase < 4500) {
      // The report is already on the desk; the sleeve starts at the torso.
      const penX = bx - 45 + Math.round((phase % 1000) / 250) * 2;
      ctx.strokeStyle = '#25365e'; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(bx - 22, by - 130 + dy); ctx.lineTo(penX + 5, by - 125); ctx.stroke();
      ctx.fillStyle = '#e6bb8d'; ctx.fillRect(penX, by - 130, 9, 7);
      ctx.fillStyle = '#332c26'; ctx.fillRect(penX - 2, by - 125, 3, 10);
    } else if (coffee) {
      const t = Math.min(1, (phase - 13000) / 600, (16500 - phase) / 600);
      const scale = desk.w / desk.img.width;
      const cupX = bx - desk.w / 2 + 388 * scale - 38 * t;
      const cupY = by - desk.h - 18 * t;
      ctx.strokeStyle = '#25365e'; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(bx + 22, by - 130 + dy); ctx.lineTo(cupX + 5, cupY + 22); ctx.stroke();
      ctx.fillStyle = '#e6bb8d'; ctx.fillRect(cupX + 1, cupY + 18, 8, 8);
      ctx.drawImage(desk.img, 388, 0, 45, 56, cupX, cupY, 45 * scale, 56 * scale);
    }
    ctx.restore();
    // A nameplate for the agency director.
    ctx.save();
    ctx.fillStyle = "#b89454"; ctx.fillRect(LAYOUT.boss.x - 34, LAYOUT.boss.deskBottom - 94, 68, 34);
    ctx.fillStyle = "#34251b"; ctx.font = "bold 16px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText((typeof AGENCY_CONFIG === "undefined" ? "Hubert" : AGENCY_CONFIG.bossName).toUpperCase(), LAYOUT.boss.x, LAYOUT.boss.deskBottom - 77);
    ctx.restore();
    // delivered paper pile on the desk
    ctx.save();
    for (let i = 0; i < deliveredPile; i++) {
      ctx.fillStyle = "#f5f2e8";
      ctx.strokeStyle = "#8a7a5c";
      ctx.lineWidth = 1;
      const px = LAYOUT.boss.x - 128 + (i % 3) * 5;
      const py = LAYOUT.boss.deskBottom - 106 - Math.floor(i / 3) * 4;
      ctx.fillRect(px, py, 26, 5);
      ctx.strokeRect(px, py, 26, 5);
    }
    ctx.restore();
  },

  drawQuota(ctx) {
    const bx = LAYOUT.boss.x, by = LAYOUT.boss.deskBottom;
    // Remaining quota is a percentage from Codex, never a token estimate.
    ctx.save();
    ctx.fillStyle = '#2c2922'; ctx.fillRect(bx - 67, by - 56, 134, 42);
    ctx.strokeStyle = '#b89454'; ctx.lineWidth = 2; ctx.strokeRect(bx - 67, by - 56, 134, 42);
    ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const remaining = item => item && item.resetsAt * 1000 > Date.now() ? `${Math.round(item.remaining)}%` : '—';
    ctx.fillStyle = '#f4e3b4';
    const week = typeof OfficeLanguage === 'undefined' ? '7d' : OfficeLanguage.t('weekShort');
    const context = typeof OfficeLanguage === 'undefined' ? 'Context' : OfficeLanguage.t('context');
    const value = Number.isFinite(this.contextRemaining) ? `${this.contextRemaining}%` : '—';
    ctx.fillText(`${context} ${value}`, bx, by - 44);
    ctx.fillText(`5h ${remaining(this.rateLimits?.fiveHours)}  ${week} ${remaining(this.rateLimits?.week)}`, bx, by - 27);
    ctx.restore();
  },

  drawBubble(ctx, now) {
    this.bubble.draw(ctx, LAYOUT.boss.headX, LAYOUT.boss.headY, now);
  },
};

/* ------------------------------------------------------- office director */
class Office {
  constructor() {
    this.workers = new Map();   // id -> Worker
    this.freeDesks = [...Array(LAYOUT.desks.length).keys()];
    this.usedDesks = new Map(); // id -> deskIdx
    this.initLounge();
  }

  initLounge() {
    this.lounge = teamMembers().map(({name}, i) => {
      const w = new Worker('lounge-' + i, name, i);
      w.state = 'resting'; w.waypoints = [];
      const spot = LAYOUT.restSpots[i + 3] || LAYOUT.restSpots[i];
      w.x = spot.x; w.y = spot.y; w.restSpot = { ...spot, kind: 'coffee' };
      return w;
    });
    this.nextLounge = 0;
  }

  visibleWorkers() {
    // Sessions stay separate for their events and history; one known specialist
    // is represented by one person, favouring the currently active session.
    const known = new Set(teamMembers().map(m => normalizedName(m.name)));
    const rank = w => ['spawning','working','recalled'].includes(w.state) ? 3
      : ['delivering','presenting','rest_walk','failed'].includes(w.state) ? 2 : 1;
    const visible = new Map();
    for (const w of this.workers.values()) {
      const name = normalizedName(w.name);
      const key = known.has(name) ? name : w.id;
      const previous = visible.get(key);
      if (!previous || rank(w) >= rank(previous)) visible.set(key, w);
    }
    return [...visible.values()];
  }

  visibleLounge() {
    const realNames = new Set(this.visibleWorkers().map(w => normalizedName(w.name)));
    return this.lounge.filter(w => !realNames.has(normalizedName(w.name)));
  }

  loungeActors() {
    return [...this.visibleLounge(), ...this.visibleWorkers().filter(w => w.state === 'resting')];
  }

  gameSpots() {
    const x = LAYOUT.compact ? LAYOUT.W / 2 : 1070;
    const y = LAYOUT.compact ? LAYOUT.H - 115 : 620;
    return [
      {x:x-120,y:y+10,facing:'right'}, {x:x+120,y:y+10,facing:'left'},
      {x:x-45,y:y+55,facing:'up'}, {x:x+45,y:y+55,facing:'up'},
    ];
  }

  changeLounge(now) {
    const play = Math.random() < 0.5;
    const people = this.loungeActors();
    people.forEach((w, i) => {
      const compact = LAYOUT.compact;
      const game = this.gameSpots()[i % 4];
      const x = play ? game.x
        : (compact ? LAYOUT.W / 2 - 210 : 100) + (i % 4) * 55;
      const y = play ? game.y : (compact ? LAYOUT.H - 20 : 365);
      w.restSpot = { x, y, kind: play ? 'game' : 'coffee', facing: game.facing, seat: i % 4 };
      w.waypoints = w.pathTo(x, y); w.loungeMoving = true;
    });
    this.nextLounge = now + 14000 + Math.random() * 8000;
  }

  spawn(id, name) {
    if (this.workers.has(id)) return this.workers.get(id);
    const key = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const preferred = teamMembers().findIndex(member => normalizedName(member.name) === key);
    // Known specialists always use their own desk, even with parallel sessions.
    // Unrecognised agents use only desks beyond the permanent team's places.
    const chosen = preferred >= 0 ? preferred : this.freeDesks.find(i => i >= teamMembers().length);
    const deskIdx = chosen === undefined ? -1 : chosen;
    const freeIndex = this.freeDesks.indexOf(deskIdx);
    if (freeIndex >= 0) this.freeDesks.splice(freeIndex, 1);
    const w = new Worker(id, name, deskIdx);
    if (deskIdx >= 0) this.usedDesks.set(id, deskIdx);
    this.workers.set(id, w);
    return w;
  }

  get(id) { return this.workers.get(id); }

  reset() {
    this.workers.clear();
    this.freeDesks = [...Array(LAYOUT.desks.length).keys()];
    this.usedDesks.clear();
    deliveryQueue.length = 0;
    restSpotOwners.clear();
    deliveredPile = 0;
    this.initLounge();
  }

  anyWorking() {
    return [...this.workers.values()].some(w =>
      ["working", "spawning", "delivering", "recalled"].includes(w.state));
  }

  update(now, dt) {
    if (!this.nextLounge || now >= this.nextLounge) this.changeLounge(now);
    for (const w of this.loungeActors()) {
      if (w.loungeMoving && !w.moveStep(now, dt)) { w.loungeMoving = false; w.waypoints = []; }
    }
    for (const w of this.workers.values()) {
      if (!w.loungeMoving) w.update(now, dt, this.workers);
    }
    Boss.update(now, this.anyWorking());
  }

  draw(ctx, now) {
    // z-order: boss (back) -> entities sorted by feet y -> bubbles on top
    Boss.draw(ctx, now, this.theme);

    const ents = [];
    ents.push({ y: LAYOUT.chaise.y, draw: () => SPRITES.draw(ctx, "chaise", LAYOUT.chaise.x, LAYOUT.chaise.y) });
    for (const c of LAYOUT.cushions) {
      ents.push({
        y: c.y,
        draw: () => {
          ctx.save();
          ctx.fillStyle = "#3e8878";
          ctx.strokeStyle = "#2b2a24";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(c.x, c.y - 8, 30, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#57a894";
          ctx.beginPath();
          ctx.ellipse(c.x - 4, c.y - 10, 18, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        },
      });
    }
    for (const b of LAYOUT.trashBins) {
      ents.push({ y: b.y, draw: () => SPRITES.draw(ctx, "trash", b.x, b.y) });
    }
    // The four permanent desks remain visible even between missions.
    if (LAYOUT.compact || this.theme === 'backrooms' || this.theme === 'poolrooms') {
      const names = teamMembers().map(member => member.name);
      const occupied = new Set(this.visibleWorkers().map(w => w.deskIdx));
      for (let i = 0; i < names.length; i++) {
        if (occupied.has(i)) continue;
        const d = LAYOUT.desks[i];
        ents.push({y: d.y, draw: () => { this.drawDesk(ctx, d); this.drawNameplate(ctx, {name:names[i], desk:d, state:"idle"}); }});
      }
    }
    // every occupied desk is its own entity
    for (const w of this.visibleWorkers()) {
      const deskIdx = w.deskIdx;
      if (deskIdx < 0) continue;
      const d = LAYOUT.desks[deskIdx];
      ents.push({
        y: d.y,
        draw: () => {
          this.drawDesk(ctx, d);
          if (w) this.drawNameplate(ctx, w);
        },
      });
    }
    // workers: seated ones sit on a chair in front of their desk
    for (const w of [...this.visibleWorkers(), ...this.visibleLounge()]) {
      const seated = w.desk && ["working", "failed_idle"].includes(w.state);
      if (seated) {
        ents.push({
          y: w.desk.y + 16,
          draw: () => SPRITES.draw(ctx, "chair", w.desk.x - 8, w.desk.y + 18),
        });
        ents.push({ y: w.desk.y + 18, draw: () => w.drawSprite(ctx, now) });
      } else {
        ents.push({ y: w.y, draw: () => w.drawSprite(ctx, now) });
      }
    }
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) e.draw();

    // bubbles above everything
    const visibleWorkers = this.visibleWorkers().filter(w => w.state !== "resting" && w.bubble.text);
    if (LAYOUT.compact && visibleWorkers.length) {
      // Cycle messages so large, readable bubbles do not cover each other.
      visibleWorkers[Math.floor(now / 5000) % visibleWorkers.length].drawBubble(ctx, now);
    } else if (!LAYOUT.compact) {
      for (const w of visibleWorkers) w.drawBubble(ctx, now);
    }
    if (!LAYOUT.compact) Boss.drawBubble(ctx, now);
    Boss.drawQuota(ctx);
  }

  drawDesk(ctx, d) {
    if (this.theme !== 'backrooms' && this.theme !== 'poolrooms') {
      SPRITES.draw(ctx, 'desk', d.x, d.y); return;
    }
    const pool = this.theme === 'poolrooms', x = d.x, y = d.y;
    ctx.save();
    // Chunky desk and a CRT, in beige office plastic or translucent blue.
    ctx.fillStyle = pool ? '#6d8884' : '#9a886b'; ctx.fillRect(x-78,y-50,156,12);
    if (pool) { ctx.fillStyle='#9fbab2'; ctx.fillRect(x-78,y-50,156,4); }
    ctx.fillStyle = pool ? '#526c68' : '#776c5c'; ctx.fillRect(x-72,y-38,10,38); ctx.fillRect(x+62,y-38,10,38);
    if (pool) {
      // Stepped, rounded blue shell with a pale inset like a translucent iMac.
      ctx.fillStyle='#387d9f'; ctx.fillRect(x-21,y-103,42,49); ctx.fillRect(x-26,y-97,52,36); ctx.fillRect(x-17,y-107,34,5);
      ctx.fillStyle='#65bdd7'; ctx.fillRect(x-19,y-102,38,44); ctx.fillRect(x-24,y-94,48,29);
      ctx.fillStyle='#d9efed'; ctx.fillRect(x-16,y-98,32,31); ctx.fillRect(x-19,y-94,38,23);
      ctx.fillStyle='#285b72'; ctx.fillRect(x-13,y-94,26,22);
      ctx.fillStyle='#83d4e4'; ctx.fillRect(x-10,y-91,19,3);
      ctx.fillStyle='#9be0e6'; ctx.fillRect(x-14,y-64,28,5);
      ctx.fillStyle='#438ca5'; ctx.fillRect(x-17,y-56,34,5);
    } else {
      ctx.fillStyle='#cbbd9e'; ctx.fillRect(x-25,y-98,50,45);
      ctx.fillStyle='#eee5c8'; ctx.fillRect(x-21,y-94,42,37);
      ctx.fillStyle='#3a514a'; ctx.fillRect(x-17,y-90,34,25);
      ctx.fillStyle='#93b4a1'; ctx.fillRect(x-14,y-87,25,2);
      ctx.fillStyle='#ac9e84'; ctx.fillRect(x-14,y-54,28,5);
    }
    ctx.fillStyle = pool ? '#e5f2ee' : '#dbd0b6'; ctx.fillRect(x+26,y-57,31,5);
    ctx.restore();
  }

  drawNameplate(ctx, w) {
    const d = w.desk;
    ctx.save();
    const label = w.name.length > 9 ? w.name.slice(0, 9) : w.name;
    ctx.font = "bold 17px sans-serif";
    const tw = Math.max(70, ctx.measureText(label).width + 23);
    // bottom-right corner of the desk front, clear of the seated worker
    const x = d.x + 82 - tw, y = d.y - 8;
    ctx.fillStyle = "#8a5a33";
    ctx.strokeStyle = "#4c2f1a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y - 5, tw, 24, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffe9c9";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + 12, y + 8.5);
    // state LED
    const colors = {
      working: "#5fce5f", spawning: "#e8c94a", delivering: "#e8c94a",
      resting: "#6a9fd8", failed: "#e05a4a", failed_idle: "#e05a4a",
      completed: "#e8c94a", recalled: "#5fce5f",
    };
    ctx.fillStyle = colors[w.state] || "#999";
    ctx.beginPath();
    ctx.arc(x + 7, y + 8, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
