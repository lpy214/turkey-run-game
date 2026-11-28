// Gobble Run — the game itself: states, the loop, collisions, scoring.
// The turkey runs from the farmyard, through the barn and the kitchen,
// to the Freedom Field gate 1000 m away. The farmer is always behind it.

import { GROUND_Y, PHYSICS, RUN, VIEW_H, VIEW_W, stageFor } from './config.js';
import { makeRng } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer, FARMER_STATE } from './farmer.js';
import { Hazard, HazardSpawner } from './hazards.js';
import { Pickup, PickupSpawner } from './pickups.js';
import { World } from './world.js';
import { Renderer, outlineText, text } from './render.js';

const STATES = { TITLE: 'title', PLAY: 'play', PAUSED: 'paused', CAUGHT: 'caught', ESCAPED: 'escaped' };

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    const params = new URLSearchParams(window.location.search);
    const seed = parseInt(params.get('seed') || '20261128', 10) || 20261128;
    this.rng = makeRng(seed);
    this.shot = params.get('shot') || null;
    this.sounds = new SoundBank();
    this.input = new Input(canvas, () => {
      this.sounds.ensure();
      this.sounds.startMusic();
    });
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.hazards = new HazardSpawner(this.rng);
    this.pickups = new PickupSpawner(this.rng);
    this.world = new World(this.rng);
    this.state = STATES.TITLE;
    this.score = 0;
    this.distance = 0;
    this.lives = RUN.startLives;
    this.stage = stageFor(0);
    this.hazardList = [];
    this.pickupList = [];
    this.messages = [];
    this.time = 0;
    this.best = parseInt(window.localStorage.getItem('gobble-run-best') || '0', 10) || 0;
    this.confetti = [];
    this.shotPosed = false;
    this.frozen = false; // screenshot mode: the posed scene holds still
    this.autoPilot = false; // in screenshot mode the turkey plays itself
    window.__game = this;
    window.__ready = false;
  }

  reset() {
    this.turkey.reset();
    this.farmer.reset();
    this.hazards.reset();
    this.pickups.reset();
    this.world.reset();
    this.score = 0;
    this.distance = 0;
    this.lives = RUN.startLives;
    this.stage = stageFor(0);
    this.hazardList = [];
    this.pickupList = [];
    this.messages = [];
    this.confetti = [];
    this.state = STATES.PLAY;
  }

  addMessage(text, color = '#ffe9b8', size = 26, life = 1.4) {
    this.messages.push({ text, color, size, life, y: 150 + this.messages.length * 0 });
  }

  worldSpeed() {
    const s = PHYSICS.baseSpeed + this.distance * PHYSICS.speedPerMetre;
    const capped = Math.min(s, PHYSICS.maxSpeed);
    return this.turkey.dashing ? capped + 180 : capped;
  }

  start() {
    this.reset();
    this.sounds.gobble();
  }

  // ---- the frame ----------------------------------------------------
  frame(now) {
    const dt = Math.min(0.033, (now - (this.lastNow ?? now)) / 1000 || 0.016);
    this.lastNow = now;
    this.time += dt;

    if (this.shot && !this.shotPosed) this.poseShot();

    // A posed screenshot holds still: no simulation after the pose.
    if (!this.frozen) {
      if (this.input.justPressed('mute')) {
        const muted = this.sounds.toggleMute();
        this.addMessage(muted ? 'SOUND OFF (M to turn back on)' : 'SOUND ON', '#ffe9b8', 18, 1);
      }

      if (this.state === STATES.TITLE) {
        if (this.input.justPressed('jump') || this.input.justPressed('restart')) this.start();
        this.world.update(60 * dt, this.stage);
        this.turkey.runCycle += dt * 6;
      } else if (this.state === STATES.PLAY) {
        if (this.input.justPressed('pause')) {
          this.state = STATES.PAUSED;
        } else {
          this.updatePlay(dt);
        }
      } else if (this.state === STATES.PAUSED) {
        if (this.input.justPressed('pause') || this.input.justPressed('jump')) this.state = STATES.PLAY;
      } else if (this.state === STATES.CAUGHT || this.state === STATES.ESCAPED) {
        this.updateConfetti(dt);
        if (this.input.justPressed('restart') || this.input.justPressed('jump')) this.start();
      }
    }

    for (const m of this.messages) {
      m.life -= dt;
      m.y -= dt * 12;
    }
    this.messages = this.messages.filter((m) => m.life > 0);

    this.draw();
    this.input.endFrame();
    window.__ready = true;
    requestAnimationFrame((t) => this.frame(t));
  }

  updatePlay(dt) {
    const speed = this.worldSpeed();
    const travelled = speed * dt;
    this.distance += travelled / 10; // 10 px = 1 m
    this.score += travelled / 10;

    // Stage changes, with a bonus and a shout.
    const stage = stageFor(this.distance);
    if (stage !== this.stage) {
      this.stage = stage;
      this.score += RUN.stageBonus;
      this.addMessage(`${stage.name}!  +${RUN.stageBonus}`, '#ffc93d', 30, 1.8);
      this.sounds.spotted();
    }

    // Autopilot for screenshots: jump over what is coming, hide when the farmer is close.
    if (this.autoPilot) this.driveAutopilot();

    this.turkey.update(dt, this.input, this.sounds);
    const event = this.farmer.update(dt, this.turkey, this.stage, this.sounds);
    if (event === 'throw-net') {
      const net = new Hazard('net', this.farmer.x + 40, this.rng);
      net.vx = speed + 260;
      net.vy = -320;
      this.hazardList.push(net);
    }

    this.world.update(travelled, this.stage);
    for (const h of this.hazards.update(dt, travelled, this.stage, this.hazardList, this.farmer.gap)) {
      this.hazardList.push(h);
    }
    for (const p of this.pickups.update(dt, travelled, this.distance)) this.pickupList.push(p);

    for (const h of this.hazardList) h.update(dt, speed);
    for (const p of this.pickupList) p.update(dt, speed);
    this.hazardList = this.hazardList.filter((h) => !h.remove);
    this.pickupList = this.pickupList.filter((p) => !p.remove);

    this.checkCollisions();

    // The farmer caught up: dinner time.
    if (this.farmer.catching) {
      this.endCaught('The farmer caught you!');
      return;
    }
    // The gate: 1000 m, and the turkey is free.
    if (this.distance >= RUN.totalDistance) {
      this.endEscaped();
    }
  }

  driveAutopilot() {
    const t = this.turkey;
    if (t.hidden) return;
    const ahead = this.hazardList
      .filter((h) => h.x > t.x - 20 && h.x < t.x + 190)
      .sort((a, b) => a.x - b.x)[0];
    if (ahead && t.onGround) {
      if (ahead.kind === 'oven' || ahead.kind === 'pumpkin') t.jump(this.sounds);
    }
    const knife = this.hazardList.find((h) => h.kind === 'knife' && !h.stuck && Math.abs(h.x - t.x) < 60);
    if (knife && t.onGround) t.dash();
    const hay = this.pickupList.find((p) => p.kind === 'hay' && Math.abs(p.x - t.x) < 70);
    if (hay && this.farmer.close && t.onGround) t.slide();
  }

  checkCollisions() {
    const t = this.turkey;
    const tb = t.bounds;

    // Pickups and haystacks.
    for (const p of this.pickupList) {
      if (p.taken) continue;
      if (!overlaps(tb, p.bounds)) continue;
      if (p.kind === 'corn') {
        p.taken = true;
        p.remove = true;
        this.score += RUN.cornScore;
        this.farmer.pushBack(6);
        this.sounds.pickup();
      } else if (p.kind === 'feather') {
        p.taken = true;
        p.remove = true;
        this.score += RUN.featherScore;
        this.farmer.pushBack(RUN.featherPushback);
        this.addMessage('GOLDEN FEATHER! +250', '#ffc93d', 24, 1.2);
        this.sounds.feather();
      } else if (p.kind === 'hay') {
        // Hiding only counts while the farmer is actually a threat.
        if (this.farmer.close && !t.hidden && t.onGround) {
          t.hideIn(p);
          this.farmer.loseTrail(RUN.hidePushback);
          this.addMessage('HIDDEN! The farmer lost you!', '#7bc96f', 26, 1.6);
          this.sounds.gobble();
        }
      }
    }

    // Hazards.
    if (t.invulnerable <= 0 && !t.hidden) {
      for (const h of this.hazardList) {
        if (h.kind === 'knife' && !h.stuck) continue; // a falling knife cannot hit yet
        if (overlaps(tb, h.bounds)) {
          h.remove = true;
          this.lives -= 1;
          this.turkey.hurt();
          this.farmer.closeIn(-RUN.hitPushback);
          this.sounds.hurt();
          this.addMessage(this.lives > 0 ? 'OUCH! A heart lost!' : 'CAUGHT!', '#ff4d3d', 28, 1.2);
          if (this.lives <= 0) {
            this.endCaught('The farmer caught you!');
            return;
          }
          break;
        }
      }
    }
  }

  endCaught(reason) {
    this.state = STATES.CAUGHT;
    this.turkey.dead = true;
    this.sounds.caught();
    this.sounds.stopMusic();
    if (this.score > this.best) {
      this.best = Math.floor(this.score);
      window.localStorage.setItem('gobble-run-best', String(this.best));
    }
    this.caughtReason = reason;
  }

  endEscaped() {
    this.state = STATES.ESCAPED;
    this.score += 1000;
    this.sounds.escaped();
    this.sounds.stopMusic();
    for (let i = 0; i < 90; i++) {
      this.confetti.push({
        x: this.rng.range(0, VIEW_W),
        y: this.rng.range(-VIEW_H, 0),
        vy: this.rng.range(60, 190),
        vx: this.rng.range(-30, 30),
        color: this.rng.pick(['#ffc93d', '#ff4d3d', '#7bc96f', '#3f6fb5', '#e8a33d']),
        size: this.rng.range(5, 10),
        rot: this.rng.range(0, Math.PI),
      });
    }
    if (this.score > this.best) {
      this.best = Math.floor(this.score);
      window.localStorage.setItem('gobble-run-best', String(this.best));
    }
  }

  updateConfetti(dt) {
    for (const c of this.confetti) {
      c.y += c.vy * dt;
      c.x += c.vx * dt;
      c.rot += dt * 3;
      if (c.y > VIEW_H + 12) {
        c.y = -12;
        c.x = this.rng.range(0, VIEW_W);
      }
    }
  }

  // One simulated frame that cannot end the run: a screenshot pose is
  // a scene, not a playthrough, so a death mid-pose is repaired at once.
  simStep() {
    this.updatePlay(1 / 60);
    if (this.state === STATES.CAUGHT) {
      this.state = STATES.PLAY;
      this.turkey.dead = false;
      this.turkey.invulnerable = 2;
      this.lives = 3;
      this.farmer.gap = Math.max(this.farmer.gap, 180);
    }
  }

  // ---- screenshot posing ---------------------------------------------
  // ?shot= poses the game in a fixed, lively state with a fixed seed,
  // so the screenshots are real renders of the game's own code.
  poseShot() {
    this.shotPosed = true;
    this.autoPilot = true;
    if (this.shot === 'title') {
      this.state = STATES.TITLE;
      this.farmer.gap = 150; // close enough to see him lurking at the edge
      return;
    }
    this.reset();
    this.autoPilot = true;
    if (this.shot === 'play') {
      // Run ~5 s so the scene is busy, then compose it: a pumpkin to
      // jump and a corn arc to chase, with the farmer in view behind.
      for (let i = 0; i < 300; i++) this.simStep();
      if (!this.hazardList.some((h) => h.kind === 'pumpkin' && h.x > 400 && h.x < 800)) {
        this.hazardList.push(new Hazard('pumpkin', 640, this.rng));
      }
      if (!this.pickupList.some((p) => p.kind === 'corn')) {
        for (let i = 0; i < 3; i++) {
          this.pickupList.push(new Pickup('corn', 730 + i * 46, GROUND_Y - 110 - Math.sin((i / 2) * Math.PI) * 40, this.rng));
        }
      }
      this.farmer.gap = 180;
      this.turkey.hidden = false;
      this.turkey.hidingSpot = null;
      this.turkey.vy = -420; // caught mid-jump over the pumpkin
      this.turkey.onGround = false;
      this.turkey.y = GROUND_Y - 60;
      this.frozen = true;
    } else if (this.shot === 'chase') {
      for (let i = 0; i < 420; i++) this.simStep();
      this.farmer.gap = 62; // right on the turkey's tail feathers
      this.turkey.hidden = false;
      this.turkey.hidingSpot = null;
      this.turkey.vy = -300;
      this.turkey.onGround = false;
      this.turkey.y = GROUND_Y - 40;
      const net = new Hazard('net', this.farmer.x + 60, this.rng);
      net.vx = 420;
      net.vy = -160;
      net.y = GROUND_Y - 170;
      this.hazardList.push(net);
      this.addMessage('HE IS RIGHT BEHIND YOU!', '#ff4d3d', 26, 99);
      this.frozen = true;
    } else if (this.shot === 'caught') {
      for (let i = 0; i < 300; i++) this.simStep();
      this.lives = 0;
      this.endCaught('The farmer caught you!');
      this.frozen = true;
    } else if (this.shot === 'escaped') {
      this.distance = 1000;
      this.endEscaped();
      // Scatter the confetti across the visible screen for the shot.
      for (const c of this.confetti) {
        c.y = this.rng.range(0, VIEW_H);
        c.x = this.rng.range(0, VIEW_W);
      }
      this.frozen = true;
    }
  }

  // ---- drawing ---------------------------------------------------------
  draw() {
    const r = this.renderer;
    const ctx = r.ctx;
    r.drawBackground(this.stage, this.world.scroll);
    for (const p of this.world.props) r.drawProp(p, this.stage);

    // The Freedom Field gate, visible as the turkey nears 1000 m.
    if (this.distance > 880) {
      const gx = VIEW_W - (this.distance - 880) * 10 - 40;
      ctx.fillStyle = '#7a4a1f';
      ctx.fillRect(gx, GROUND_Y - 150, 12, 150);
      ctx.fillRect(gx + 120, GROUND_Y - 150, 12, 150);
      ctx.fillStyle = '#7bc96f';
      ctx.fillRect(gx, GROUND_Y - 168, 132, 22);
      ctx.fillStyle = '#2c5a1e';
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FREEDOM FIELD', gx + 66, GROUND_Y - 153);
    }

    for (const p of this.pickupList) r.drawPickup(p);
    for (const h of this.hazardList) r.drawHazard(h);

    if (this.state === STATES.TITLE) {
      r.drawTurkey(this.turkey, this.time);
      r.drawFarmer(this.farmer, this.time);
      this.drawTitle();
    } else if (this.state === STATES.CAUGHT) {
      // The farmer stands over the turkey, net in hand.
      r.drawFarmer(this.farmer, this.time);
      r.drawTurkey(this.turkey, this.time);
      r.drawCenterPanel('CAUGHT!', [
        this.caughtReason || 'The farmer caught you!',
        `You ran ${Math.floor(this.distance)} m and scored ${Math.floor(this.score)}.`,
        `Best score: ${this.best}`,
        '',
        'Press R or tap to try again — Thanksgiving is not today!',
      ], '#ff4d3d');
    } else if (this.state === STATES.ESCAPED) {
      r.drawTurkey(this.turkey, this.time);
      r.drawCenterPanel('ESCAPED!', [
        'You made it past Thanksgiving!',
        `1000 m in the bag — score ${Math.floor(this.score)}.`,
        `Best score: ${this.best}`,
        '',
        'Press R or tap to run again.',
      ], '#7bc96f');
      // Confetti falls over the panel: it is a celebration, after all.
      for (const c of this.confetti) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
        ctx.restore();
      }
    } else {
      r.drawFarmer(this.farmer, this.time);
      r.drawTurkey(this.turkey, this.time);
      r.drawHUD(this);
      if (this.state === STATES.PAUSED) {
        r.drawCenterPanel('PAUSED', ['Take a breath, turkey.', '', 'Press P or tap to keep running.'], '#ffc93d');
      }
    }
  }

  drawTitle() {
    const ctx = this.renderer.ctx;
    ctx.fillStyle = 'rgba(43, 26, 12, 0.45)';
    ctx.fillRect(0, 0, VIEW_W, 190);
    outlineText(ctx, 'GOBBLE RUN', VIEW_W / 2, 66, 58, '#ffe9b8');
    text(ctx, "A turkey's great escape from Thanksgiving dinner", VIEW_W / 2, 112, 20, '#ffd98a');
    text(ctx, 'SPACE / TAP — jump & flap    ↓ — slide & hide in hay    SHIFT — dash', VIEW_W / 2, 148, 17, '#fff3cf');
    text(ctx, 'Outrun the farmer, dodge pumpkins, knives and the oven — reach 1000 m!', VIEW_W / 2, 176, 17, '#fff3cf');
    outlineText(ctx, 'PRESS SPACE TO RUN', VIEW_W / 2, 330, 24, Math.floor(this.time * 2) % 2 ? '#ffc93d' : '#ffe9b8');
    text(ctx, `Best score: ${this.best}`, VIEW_W / 2, 500, 16, '#ffe9b8');
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
requestAnimationFrame((t) => game.frame(t));
