// Gobble Run — the world: parallax scenery for the three stages.
// Hills, fences, barns and kitchen windows scroll past at different
// speeds so the run feels like a place, not a treadmill. The gate at
// 1000 m is the Freedom Field: the end of the escape.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

export class World {
  constructor(rng) {
    this.rng = rng;
    this.scroll = 0; // total px scrolled, drives the parallax
    this.props = []; // fences, pumpkins, hay bales, windows — placed by x
    this.nextPropX = 300;
  }

  reset() {
    this.scroll = 0;
    this.props = [];
    this.nextPropX = 300;
  }

  // distanceTravelled: px scrolled this frame; stage: current stage.
  update(distanceTravelled, stage) {
    this.scroll += distanceTravelled;
    this.nextPropX -= distanceTravelled;
    if (this.nextPropX <= 0) {
      const kind =
        stage.id === 'kitchen'
          ? this.rng.pick(['window', 'table', 'pan', 'window', 'shelf'])
          : this.rng.pick(['fence', 'pumpkin-pile', 'hay-bale', 'tree', 'fence', 'barn']);
      this.props.push({ kind, x: VIEW_W + 80, seed: this.rng.next() * 100 });
      this.nextPropX = this.rng.range(260, 520);
    }
    for (const p of this.props) p.x -= distanceTravelled;
    this.props = this.props.filter((p) => p.x > -220);
  }

  // How far along the run, 0..1 — for the progress bar on the HUD.
  get progress() {
    return Math.min(1, this.scroll / (1000 * 10));
  }
}

// Deterministic hill silhouettes: same seed, same hills, every run.
export function hillY(x, seed, amp, base) {
  return base - (Math.sin(x * 0.011 + seed) * 0.5 + Math.sin(x * 0.004 + seed * 2.7) * 0.5) * amp;
}

export { GROUND_Y, VIEW_H, VIEW_W };
