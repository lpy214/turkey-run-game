// Gobble Run — every pixel the game draws, in one file.
// All art is drawn in code: the turkey, the farmer, the farm and the
// kitchen. Nothing is loaded from a file, so the game runs offline.

import { GROUND_Y, PALETTE, VIEW_H, VIEW_W } from './config.js';
import { hillY } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function outlineText(ctx, str, x, y, size, color, stroke = 'rgba(43,26,12,0.85)', weight = 'bold') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  // ---- background -------------------------------------------------
  drawBackground(stage, scroll) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    g.addColorStop(0, stage.skyTop);
    g.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

    // Sun / moon.
    ctx.fillStyle = stage.sun;
    ellipse(ctx, VIEW_W - 130, 78, 34, 34);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ellipse(ctx, VIEW_W - 130, 78, 44, 44);
    ctx.fillStyle = stage.sun;
    ellipse(ctx, VIEW_W - 130, 78, 34, 34);

    // Two layers of hills, scrolling at different speeds.
    for (const [amp, base, color, factor] of [
      [46, GROUND_Y - 8, stage.hillFar, 0.25],
      [30, GROUND_Y - 2, stage.hillNear, 0.5],
    ]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y + 2);
      for (let x = 0; x <= VIEW_W; x += 8) ctx.lineTo(x, hillY(x + scroll * factor, 3.1, amp, base));
      ctx.lineTo(VIEW_W, GROUND_Y + 2);
      ctx.closePath();
      ctx.fill();
    }

    // Ground.
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = stage.groundTop;
    ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
    // Tufts of grass scrolling past.
    ctx.strokeStyle = stage.accent;
    ctx.lineWidth = 2;
    const off = scroll % 90;
    for (let x = -off; x < VIEW_W; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 12);
      ctx.lineTo(x + 4, GROUND_Y + 2);
      ctx.moveTo(x + 8, GROUND_Y + 12);
      ctx.lineTo(x + 10, GROUND_Y + 4);
      ctx.stroke();
    }
  }

  // ---- scenery props ----------------------------------------------
  drawProp(p, stage) {
    const ctx = this.ctx;
    const x = p.x;
    const y = GROUND_Y;
    ctx.save();
    switch (p.kind) {
      case 'fence': {
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(x, y - 46, 8, 46);
        ctx.fillRect(x + 72, y - 46, 8, 46);
        ctx.fillRect(x - 10, y - 40, 100, 7);
        ctx.fillRect(x - 10, y - 22, 100, 7);
        break;
      }
      case 'tree': {
        ctx.fillStyle = '#6b4420';
        ctx.fillRect(x + 16, y - 90, 14, 90);
        ctx.fillStyle = stage.id === 'kitchen' ? '#3d5a2e' : '#c96a1e';
        ellipse(ctx, x + 23, y - 110, 44, 38);
        ellipse(ctx, x - 8, y - 88, 26, 22);
        ellipse(ctx, x + 52, y - 88, 26, 22);
        break;
      }
      case 'barn': {
        ctx.fillStyle = '#a33327';
        ctx.fillRect(x, y - 130, 130, 130);
        ctx.fillStyle = '#7a241c';
        ctx.beginPath();
        ctx.moveTo(x - 10, y - 128);
        ctx.lineTo(x + 65, y - 172);
        ctx.lineTo(x + 140, y - 128);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5a1a12';
        ctx.fillRect(x + 48, y - 84, 34, 84);
        ctx.strokeStyle = '#e8d8a8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 48, y - 84);
        ctx.lineTo(x + 82, y);
        ctx.moveTo(x + 82, y - 84);
        ctx.lineTo(x + 48, y);
        ctx.stroke();
        break;
      }
      case 'hay-bale': {
        ctx.fillStyle = '#d9a441';
        ellipse(ctx, x + 30, y - 22, 34, 24);
        ctx.strokeStyle = '#a67c2e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x + 30, y - 22, 24, 15, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'pumpkin-pile': {
        this.drawPumpkin(x + 18, y, 20, p.seed);
        this.drawPumpkin(x + 48, y, 24, p.seed + 1);
        this.drawPumpkin(x + 34, y - 30, 18, p.seed + 2);
        break;
      }
      case 'window': {
        ctx.fillStyle = '#2c1a14';
        ctx.fillRect(x, y - 210, 110, 150);
        ctx.fillStyle = '#ffb347';
        ctx.fillRect(x + 8, y - 202, 94, 134);
        ctx.fillStyle = '#2c1a14';
        ctx.fillRect(x + 50, y - 202, 8, 134);
        ctx.fillRect(x + 8, y - 140, 94, 8);
        // A pie cooling on the sill.
        ctx.fillStyle = '#c96a1e';
        ellipse(ctx, x + 55, y - 58, 26, 8);
        break;
      }
      case 'table': {
        ctx.fillStyle = '#7a4a1f';
        ctx.fillRect(x, y - 70, 130, 10);
        ctx.fillRect(x + 8, y - 60, 10, 60);
        ctx.fillRect(x + 112, y - 60, 10, 60);
        ctx.fillStyle = '#e8e0c8';
        ellipse(ctx, x + 65, y - 78, 30, 8);
        break;
      }
      case 'pan': {
        ctx.fillStyle = '#3a3a3a';
        ellipse(ctx, x + 30, y - 14, 34, 10);
        ctx.fillRect(x + 60, y - 18, 40, 6);
        break;
      }
      case 'shelf': {
        ctx.fillStyle = '#7a4a1f';
        ctx.fillRect(x, y - 150, 120, 8);
        ctx.fillStyle = '#c96a1e';
        for (let i = 0; i < 3; i++) ellipse(ctx, x + 25 + i * 36, y - 162, 13, 12);
        break;
      }
      default:
        break;
    }
    ctx.restore();
  }

  drawPumpkin(x, y, r, seed) {
    const ctx = this.ctx;
    ctx.fillStyle = '#e8710a';
    ellipse(ctx, x, y - r, r, r * 0.92);
    ctx.fillStyle = '#d95f00';
    ellipse(ctx, x - r * 0.45, y - r, r * 0.5, r * 0.92);
    ellipse(ctx, x + r * 0.45, y - r, r * 0.5, r * 0.92);
    ctx.fillStyle = '#3d5a2e';
    ctx.fillRect(x - 3, y - r * 2 - 4, 6, 10);
    ctx.fillStyle = '#2c1a14';
    ellipse(ctx, x - r * 0.35, y - r * 1.1, 3, 4);
    ellipse(ctx, x + r * 0.35, y - r * 1.1, 3, 4);
    ctx.beginPath();
    ctx.arc(x, y - r * 0.7, r * 0.4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#2c1a14';
    ctx.lineWidth = 2;
    ctx.stroke();
    void seed;
  }

  // ---- the turkey ---------------------------------------------------
  drawTurkey(t, time) {
    const ctx = this.ctx;
    if (t.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return; // hurt blink
    ctx.save();
    ctx.translate(t.x, t.y);
    const squashY = 1 - t.squash * 0.25;
    const squashX = 1 + t.squash * 0.25;
    ctx.scale(squashX, squashY);
    const legSwing = t.onGround ? Math.sin(t.runCycle) * 9 : 4;
    const bodyY = t.sliding ? -16 : -30;

    // Tail fan.
    ctx.fillStyle = PALETTE.feather;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(-20, bodyY + 2);
      ctx.rotate(i * 0.38);
      ctx.beginPath();
      ctx.ellipse(-6, -22, 7, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.featherTip;
      ctx.beginPath();
      ctx.ellipse(-6, -42, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.feather;
      ctx.restore();
    }

    // Legs.
    ctx.strokeStyle = '#e8a33d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, bodyY + 16);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(8, bodyY + 16);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 0, bodyY, 26, 20);
    ctx.fillStyle = PALETTE.turkeyLight;
    ellipse(ctx, 6, bodyY + 4, 18, 13);

    // Wing.
    ctx.fillStyle = PALETTE.turkeyDark;
    const wingFlap = t.onGround ? 0 : Math.sin(time * 18) * 0.5;
    ctx.save();
    ctx.translate(-2, bodyY - 4);
    ctx.rotate(-0.4 + wingFlap);
    ctx.beginPath();
    ctx.ellipse(-12, 0, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head, beak, wattle, eye.
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, 24, bodyY - 22, 12, 11);
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(33, bodyY - 25);
    ctx.lineTo(46, bodyY - 20);
    ctx.lineTo(33, bodyY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ellipse(ctx, 30, bodyY - 12, 4, 7);
    ctx.fillStyle = '#1c1210';
    ellipse(ctx, 27, bodyY - 25, 2.4, 2.4);
    // A brave little head feather.
    ctx.strokeStyle = PALETTE.turkeyDark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(22, bodyY - 32);
    ctx.lineTo(20, bodyY - 40);
    ctx.stroke();

    if (t.hidden) {
      // Just the eyes peeking out of the hay.
      ctx.fillStyle = '#fff';
      ellipse(ctx, 18, bodyY - 24, 5, 5);
      ellipse(ctx, 28, bodyY - 24, 5, 5);
      ctx.fillStyle = '#1c1210';
      ellipse(ctx, 19, bodyY - 24, 2, 2);
      ellipse(ctx, 29, bodyY - 24, 2, 2);
    }
    ctx.restore();
  }

  // ---- the farmer ---------------------------------------------------
  drawFarmer(f, time) {
    const ctx = this.ctx;
    const x = f.x;
    const y = f.y;
    ctx.save();
    ctx.translate(x, y);
    const running = f.state !== 'search';
    const swing = running ? Math.sin(time * 12) * 10 : 0;
    const lean = f.state === 'corner' ? 0.14 : 0.06;

    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(-4 + swing, 0);
    ctx.moveTo(8, -34);
    ctx.lineTo(8 - swing, 0);
    ctx.stroke();

    ctx.rotate(lean);
    // Body: shirt and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(ctx, -16, -78, 34, 46, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-14, -58, 30, 26);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-14, -78, 6, 22);
    ctx.fillRect(10, -78, 6, 22);

    // Arms: pumping while he runs, scratching his head while searching.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    if (f.state === 'search') {
      ctx.beginPath();
      ctx.moveTo(12, -70);
      ctx.lineTo(26, -96);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-14, -70);
      ctx.lineTo(-22, -52);
      ctx.stroke();
    } else if (f.throwAnim > 0) {
      // Wind-up: arm cocked back, about to throw.
      ctx.beginPath();
      ctx.moveTo(12, -70);
      ctx.lineTo(34, -88);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-14, -70);
      ctx.lineTo(-24, -48);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(12, -70);
      ctx.lineTo(12 - swing, -46);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-14, -70);
      ctx.lineTo(-14 + swing, -46);
      ctx.stroke();
    }

    // Head, nose, moustache, hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 2, -92, 14, 13);
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 16, -90, 4, 3);
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(8, -84, 14, 4);
    ctx.fillStyle = '#1c1210';
    ellipse(ctx, 8, -95, 2, 2);
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(2, -102, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10, -118, 24, 16);
    ctx.fillStyle = '#8a6d1f';
    ctx.fillRect(-10, -104, 24, 4);

    if (f.state === 'corner') {
      // "!" — he is right behind the turkey.
      outlineText(ctx, '!', 34, -128, 30, '#ff4d3d', 'rgba(43,26,12,0.9)');
    }
    ctx.restore();
  }

  // ---- hazards & pickups --------------------------------------------
  drawHazard(h) {
    const ctx = this.ctx;
    if (h.kind === 'pumpkin') {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.roll);
      this.drawPumpkin(0, 0, h.r, 0);
      ctx.restore();
    } else if (h.kind === 'knife') {
      if (!h.stuck) {
        // The shadow on the ground is the warning: get out of the way.
        ctx.fillStyle = `rgba(43, 26, 12, ${0.35 * h.shadowScale})`;
        ellipse(ctx, h.x, GROUND_Y + 4, 16 * h.shadowScale + 4, 5);
      }
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.fillStyle = '#d8dde3';
      ctx.beginPath();
      ctx.moveTo(-6, -74);
      ctx.lineTo(6, -74);
      ctx.lineTo(6, -30);
      ctx.lineTo(0, -12);
      ctx.lineTo(-6, -30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-5, -12, 10, 14);
      ctx.restore();
    } else if (h.kind === 'oven') {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.fillStyle = '#3a3a3a';
      rr(ctx, -56, -96, 112, 96, 8);
      ctx.fill();
      ctx.fillStyle = '#222';
      rr(ctx, -46, -84, 92, 60, 6);
      ctx.fill();
      // The glowing door: hot enough to roast a turkey.
      const glow = 0.6 + Math.sin(h.flame) * 0.4;
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + glow * 80)}, 40, ${0.75 + glow * 0.25})`;
      rr(ctx, -40, -78, 80, 48, 6);
      ctx.fill();
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 3;
      ctx.strokeRect(-40, -78, 80, 48);
      // Flames licking out of the top.
      ctx.fillStyle = '#ff8c1a';
      for (let i = 0; i < 3; i++) {
        const fx = -30 + i * 30;
        const fh = 12 + Math.sin(h.flame + i * 2) * 6;
        ctx.beginPath();
        ctx.moveTo(fx - 8, -96);
        ctx.quadraticCurveTo(fx, -96 - fh - 8, fx + 8, -96);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#fff';
      text(ctx, 'HOT!', 0, -110, 16, '#ff4d3d');
      ctx.restore();
    } else if (h.kind === 'net') {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.spin);
      ctx.fillStyle = 'rgba(232, 224, 200, 0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6b5a3a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(i * 10, -24);
        ctx.lineTo(i * 10, 24);
        ctx.moveTo(-24, i * 10);
        ctx.lineTo(24, i * 10);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  drawPickup(p) {
    const ctx = this.ctx;
    const bob = Math.sin(p.t) * 4;
    if (p.kind === 'corn') {
      ctx.save();
      ctx.translate(p.x, p.y + bob);
      ctx.fillStyle = '#3d7a2e';
      ctx.beginPath();
      ctx.ellipse(0, 8, 12, 16, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffc93d';
      ellipse(ctx, 0, 0, 11, 18);
      ctx.fillStyle = '#e8a33d';
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) ellipse(ctx, c * 6, r * 8, 2, 2.5);
      }
      ctx.restore();
    } else if (p.kind === 'feather') {
      ctx.save();
      ctx.translate(p.x, p.y + bob);
      ctx.rotate(Math.sin(p.t * 0.7) * 0.3);
      ctx.fillStyle = '#e8a33d';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath();
      ctx.ellipse(0, -4, 5, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 20);
      ctx.lineTo(0, -20);
      ctx.stroke();
      ctx.restore();
    } else {
      // Haystack: a hiding spot, drawn big and golden.
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.quadraticCurveTo(-52, -52, 0, -62);
      ctx.quadraticCurveTo(52, -52, 48, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#a67c2e';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 18, -58 + Math.abs(i) * 8);
        ctx.quadraticCurveTo(i * 20, -30, i * 22, -2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ---- HUD ------------------------------------------------------------
  drawHUD(game) {
    const ctx = this.ctx;
    // Top bar.
    ctx.fillStyle = PALETTE.hudPanel;
    rr(ctx, 12, 10, 330, 64, 12);
    ctx.fill();
    text(ctx, `SCORE ${Math.floor(game.score)}`, 26, 30, 20, PALETTE.hudText, 'left');
    text(ctx, `${Math.floor(game.distance)} m  ·  ${game.stage.name}`, 26, 56, 16, '#ffd98a', 'left');

    // Hearts.
    for (let i = 0; i < 3; i++) {
      const hx = VIEW_W - 40 - i * 36;
      ctx.fillStyle = i < game.lives ? '#ff4d6d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(hx - 6, 30, 8, 0, Math.PI * 2);
      ctx.arc(hx + 6, 30, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 13, 32);
      ctx.lineTo(hx, 46);
      ctx.lineTo(hx + 13, 32);
      ctx.closePath();
      ctx.fill();
    }
    // Hearts, top right — no label, three pink hearts say it all.

    // Farmer proximity meter, bottom left.
    ctx.fillStyle = PALETTE.hudPanel;
    rr(ctx, 12, VIEW_H - 44, 260, 32, 10);
    ctx.fill();
    const frac = 1 - game.farmer.gap / 420;
    ctx.fillStyle = frac > 0.75 ? '#ff4d3d' : frac > 0.45 ? '#ff9e2b' : '#7bc96f';
    rr(ctx, 78, VIEW_H - 36, Math.max(6, 180 * frac), 16, 6);
    ctx.fill();
    text(ctx, 'FARMER', 22, VIEW_H - 28, 13, PALETTE.hudText, 'left');
    if (game.farmer.state === 'search') text(ctx, 'LOST YOU!', 286, VIEW_H - 28, 14, '#7bc96f', 'left');

    // Progress to the Freedom Field, bottom right.
    ctx.fillStyle = PALETTE.hudPanel;
    rr(ctx, VIEW_W - 272, VIEW_H - 44, 260, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#7bc96f';
    rr(ctx, VIEW_W - 202, VIEW_H - 36, Math.max(6, 92 * (game.distance / 1000)), 16, 6);
    ctx.fill();
    text(ctx, 'FREEDOM', VIEW_W - 262, VIEW_H - 28, 13, PALETTE.hudText, 'left');
    text(ctx, `${Math.floor(game.distance)} / 1000 m`, VIEW_W - 22, VIEW_H - 28, 13, PALETTE.hudText, 'right');

    // Floating messages (pickups, stage changes, warnings).
    ctx.textAlign = 'center';
    for (const m of game.messages) {
      const alpha = Math.min(1, m.life / 0.4);
      ctx.globalAlpha = alpha;
      outlineText(ctx, m.text, VIEW_W / 2, m.y, m.size || 26, m.color || '#ffe9b8');
      ctx.globalAlpha = 1;
    }
  }

  drawCenterPanel(title, lines, accent) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(43, 26, 12, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(43, 26, 12, 0.82)';
    rr(ctx, VIEW_W / 2 - 330, 84, 660, 372, 18);
    ctx.fill();
    ctx.strokeStyle = accent || '#ffc93d';
    ctx.lineWidth = 3;
    ctx.stroke();
    outlineText(ctx, title, VIEW_W / 2, 128, 44, '#ffe9b8');
    let y = 186;
    for (const line of lines) {
      text(ctx, line, VIEW_W / 2, y, 20, '#ffe9b8');
      y += 34;
    }
  }
}
