// Gobble Run — hazards: what the farm throws at the turkey.
// Three kinds, each dodged a different way:
//   pumpkin — rolls along the ground, jump or dash over it.
//   knife — a carving knife drops from the sky with a shadow warning.
//   oven — a hot kitchen oven; its door glows, and its floor is fire.
// A net is thrown by the farmer (see farmer.js): it arcs through the
// air and must be jumped or slid under.

import { GROUND_Y, VIEW_W } from './config.js';

export class Hazard {
  constructor(kind, x, rng) {
    this.kind = kind;
    this.x = x;
    this.rng = rng;
    this.remove = false;
    this.t = 0;
    if (kind === 'pumpkin') {
      this.y = GROUND_Y;
      this.r = 26;
      this.roll = rng.range(0, Math.PI * 2);
      this.w = 52;
      this.h = 52;
    } else if (kind === 'knife') {
      this.y = -90; // falls in from above
      this.vy = 0;
      this.w = 16;
      this.h = 74;
      this.stuck = false;
      this.stuckTimer = 0;
      this.targetX = x;
      this.shadowScale = 0.2;
    } else if (kind === 'oven') {
      this.y = GROUND_Y;
      this.w = 118;
      this.h = 96;
      this.flame = rng.range(0, Math.PI * 2);
    } else if (kind === 'net') {
      this.y = GROUND_Y - 150;
      this.vy = 0;
      this.vx = 0;
      this.w = 54;
      this.h = 54;
      this.spin = 0;
    }
  }

  get bounds() {
    if (this.kind === 'pumpkin') return { x: this.x - 24, y: this.y - 50, w: 48, h: 50 };
    if (this.kind === 'knife') return { x: this.x - 8, y: this.y - 74, w: 16, h: 74 };
    if (this.kind === 'oven') return { x: this.x - 56, y: this.y - 92, w: 112, h: 92 };
    return { x: this.x - 26, y: this.y - 26, w: 52, h: 52 }; // net
  }

  update(dt, worldSpeed) {
    this.t += dt;
    if (this.kind === 'pumpkin') {
      this.x -= worldSpeed * dt;
      this.roll -= (worldSpeed * dt) / this.r;
    } else if (this.kind === 'knife') {
      if (!this.stuck) {
        this.vy += 2600 * dt;
        this.y += this.vy * dt;
        this.x = this.targetX;
        this.shadowScale = Math.min(1, (this.y + 90) / (GROUND_Y + 90));
        if (this.y >= GROUND_Y) {
          this.y = GROUND_Y;
          this.stuck = true;
          this.stuckTimer = 1.4;
        }
      } else {
        this.stuckTimer -= dt;
        this.x -= worldSpeed * dt;
        if (this.stuckTimer <= 0) this.remove = true;
      }
    } else if (this.kind === 'oven') {
      this.x -= worldSpeed * dt;
      this.flame += dt * 9;
    } else if (this.kind === 'net') {
      this.vy += 1500 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.spin += dt * 10;
      if (this.y >= GROUND_Y - 10) this.remove = true;
    }
    if (this.x < -160) this.remove = true;
  }
}

export class HazardSpawner {
  constructor(rng) {
    this.rng = rng;
    this.nextX = VIEW_W + 300; // distance (px of world) until the next spawn
    this.knifeTimer = 2;
  }

  reset() {
    this.nextX = VIEW_W + 300;
    this.knifeTimer = 2;
  }

  // Called every frame with how far the world scrolled; returns new hazards.
  update(dt, distanceTravelled, stage, hazards, farmerGap) {
    const out = [];
    this.nextX -= distanceTravelled;
    if (this.nextX <= 0) {
      const kind = this.rng.pick(stage.hazards);
      const h = new Hazard(kind, VIEW_W + this.rng.range(60, 200), this.rng);
      // Never spawn a knife right on top of a pumpkin.
      out.push(h);
      const [lo, hi] = stage.spawnGap;
      this.nextX = this.rng.range(lo, hi);
    }
    if (stage.knifeEvery) {
      this.knifeTimer -= dt;
      if (this.knifeTimer <= 0) {
        this.knifeTimer = stage.knifeEvery * this.rng.range(0.85, 1.2);
        // Knives aim a little ahead of the turkey, never behind it.
        const aimX = 190 + this.rng.range(40, 260);
        out.push(new Hazard('knife', aimX, this.rng));
      }
    }
    return out;
  }
}
