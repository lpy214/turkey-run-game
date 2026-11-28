// Gobble Run — the turkey: physics, jumps, slides, hiding and hurt.
// The turkey auto-runs; the player only steers it over, under and
// around what the farm throws at it.

import { GROUND_Y, PHYSICS, PLAYER_X } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = PLAYER_X;
    this.y = GROUND_Y;
    this.vy = 0;
    this.onGround = true;
    this.flapsLeft = 1; // one extra wing-flap while airborne
    this.sliding = false;
    this.slideTimer = 0;
    this.dashing = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnerable = 0;
    this.hidden = false; // tucked inside a haystack
    this.hidingSpot = null;
    this.runCycle = 0; // drives the leg animation
    this.squash = 0; // landing squash, 1 = fully squashed, decays to 0
    this.dead = false;
  }

  get width() {
    return this.sliding ? 62 : 52;
  }

  get height() {
    return this.sliding ? 30 : 56;
  }

  get bounds() {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  get speed() {
    return this.dashing ? PHYSICS.dashSpeed : 0; // world speed is set by main; dash adds on top there
  }

  jump(sounds) {
    if (this.hidden) {
      this.leaveHaystack();
      return;
    }
    if (this.onGround) {
      this.vy = PHYSICS.jumpVelocity;
      this.onGround = false;
      this.sliding = false;
      this.squash = 0;
      if (sounds) sounds.jump();
    } else if (this.flapsLeft > 0) {
      this.flapsLeft--;
      this.vy = PHYSICS.flapVelocity;
      if (sounds) sounds.flap();
    }
  }

  slide() {
    if (!this.onGround || this.hidden) return;
    this.sliding = true;
    this.slideTimer = PHYSICS.slideTime;
  }

  dash() {
    if (this.dashCooldown <= 0 && !this.dashing) {
      this.dashing = true;
      this.dashTimer = PHYSICS.dashTime;
      this.dashCooldown = PHYSICS.dashCooldown;
    }
  }

  hideIn(spot) {
    this.hidden = true;
    this.hidingSpot = spot;
    this.vy = 0;
    this.onGround = true;
  }

  leaveHaystack() {
    this.hidden = false;
    this.hidingSpot = null;
  }

  hurt() {
    this.invulnerable = PHYSICS.invulnerableTime;
    this.sliding = false;
  }

  update(dt, input, sounds) {
    if (this.dead) return;

    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;

    if (this.hidden) {
      // Hiding is a choice with a cost: the turkey stays put while the
      // world scrolls, so it must pop out before the haystack passes.
      if (this.hidingSpot && this.hidingSpot.x < this.x - 90) this.leaveHaystack();
      if (input.justPressed('jump')) this.jump(sounds);
      return;
    }

    if (this.dashing) {
      this.dashTimer -= dt;
      if (this.dashTimer <= 0) this.dashing = false;
    }
    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }
    if (input.justPressed('jump')) this.jump(sounds);
    if (input.held('slide')) this.slide();
    if (input.justPressed('dash')) this.dash();

    // Gravity and the ground.
    this.vy = Math.min(this.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      if (!this.onGround && this.vy > 500) this.squash = 1;
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      this.flapsLeft = 1;
    } else {
      this.onGround = false;
    }
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 5);
    this.runCycle += dt * (this.onGround ? 14 : 4);
  }
}
