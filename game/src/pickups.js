// Gobble Run — pickups and hiding spots.
//   corn — the turkey's favourite: +100, and every cob nudges the
//     farmer a step back, because a fed turkey runs faster.
//   golden feather — rare: +250 and a burst of speed that pushes the
//     farmer well back.
//   haystack — not a pickup but a hiding spot: slide into it (or land
//     on it) while the farmer is close and he loses the trail.

import { GROUND_Y, VIEW_W } from './config.js';

export class Pickup {
  constructor(kind, x, y, rng) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.rng = rng;
    this.remove = false;
    this.t = rng.range(0, Math.PI * 2);
    this.taken = false;
    if (kind === 'corn') {
      this.w = 30;
      this.h = 44;
    } else if (kind === 'feather') {
      this.w = 34;
      this.h = 44;
    } else {
      // haystack
      this.w = 96;
      this.h = 64;
    }
  }

  get bounds() {
    return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h };
  }

  update(dt, worldSpeed) {
    this.t += dt * 3;
    this.x -= worldSpeed * dt;
    if (this.x < -140) this.remove = true;
  }
}

export class PickupSpawner {
  constructor(rng) {
    this.rng = rng;
    this.nextX = VIEW_W + 500;
  }

  reset() {
    this.nextX = VIEW_W + 500;
  }

  update(dt, distanceTravelled, distance) {
    const out = [];
    this.nextX -= distanceTravelled;
    if (this.nextX <= 0) {
      const roll = this.rng.next();
      if (roll < 0.55) {
        // A little arc of corn to jump through.
        const baseX = VIEW_W + 120;
        const baseY = GROUND_Y - this.rng.range(60, 150);
        for (let i = 0; i < 3; i++) {
          out.push(new Pickup('corn', baseX + i * 46, baseY - Math.sin((i / 2) * Math.PI) * 46, this.rng));
        }
      } else if (roll < 0.72) {
        out.push(new Pickup('feather', VIEW_W + 120, GROUND_Y - this.rng.range(120, 210), this.rng));
      } else {
        // A haystack to hide in — rarer, and worth more when the farmer is near.
        out.push(new Pickup('hay', VIEW_W + 140, GROUND_Y, this.rng));
      }
      this.nextX = this.rng.range(900, 1600);
    }
    return out;
  }
}
