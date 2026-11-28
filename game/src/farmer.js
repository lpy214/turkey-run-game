// Gobble Run — the farmer: the chaser who never gives up.
// He has three moods. CHASE: he gains on the turkey whenever it
// dawdles or gets hit. SEARCH: the turkey hid in a haystack, so he
// slows, looks around, and loses ground. CORNER: he is close enough
// that the turkey can see the net in his hand — the warning state.

import { GROUND_Y, RUN } from './config.js';

export const FARMER_STATE = {
  CHASE: 'chase',
  SEARCH: 'search',
  CORNER: 'corner',
};

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = RUN.farmerStartGap; // px behind the turkey
    this.state = FARMER_STATE.CHASE;
    this.stateTimer = 0;
    this.netTimer = 5; // seconds until the next thrown net
    this.throwAnim = 0; // arm-windup animation, counts down
    this.runCycle = 0;
    this.searchLook = 0; // head-scratch timer while searching
  }

  get x() {
    // The turkey sits at a fixed screen x; the farmer hangs behind it.
    return 190 - this.gap;
  }

  get y() {
    return GROUND_Y;
  }

  get catching() {
    return this.gap <= RUN.farmerCatchGap;
  }

  get close() {
    return this.gap < 110;
  }

  // The turkey hid: the farmer loses the trail and falls back.
  loseTrail(pushback) {
    this.gap = Math.min(this.gap + pushback, RUN.farmerMaxGap);
    this.state = FARMER_STATE.SEARCH;
    this.stateTimer = 2.2;
    this.searchLook = 0;
  }

  pushBack(px) {
    this.gap = Math.min(this.gap + px, RUN.farmerMaxGap);
  }

  closeIn(px) {
    this.gap = Math.max(this.gap - px, 0);
  }

  update(dt, turkey, stage, sounds) {
    if (this.stateTimer > 0) this.stateTimer -= dt;
    if (this.throwAnim > 0) this.throwAnim -= dt;

    if (this.state === FARMER_STATE.SEARCH) {
      // Puzzled: he shuffles, scratches his head, loses ground.
      this.gap = Math.min(this.gap + 26 * dt, RUN.farmerMaxGap);
      this.searchLook += dt;
      if (this.stateTimer <= 0) this.state = FARMER_STATE.CHASE;
    } else {
      // Chase: he gains whenever the turkey is slow or careless, and
      // loses ground while the turkey runs clean.
      const turkeySlow = turkey.hidden || turkey.sliding;
      const drift = turkeySlow ? RUN.farmerBaseGain : -RUN.farmerBaseLoss;
      this.gap += drift * dt;
      this.gap = Math.max(0, Math.min(this.gap, RUN.farmerMaxGap));
      this.state = this.close ? FARMER_STATE.CORNER : FARMER_STATE.CHASE;
    }

    // Throwing the net: telegraphed with a wind-up, then a net flies.
    this.netTimer -= dt;
    if (stage.netEvery && this.netTimer <= 0 && this.state !== FARMER_STATE.SEARCH) {
      this.netTimer = stage.netEvery;
      this.throwAnim = 0.55;
      if (sounds && this.close) sounds.spotted();
      return 'throw-net';
    }
    return null;
  }
}
