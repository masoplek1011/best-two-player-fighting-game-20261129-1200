// One fighter's body, state and physics. A fighter is a position, a facing,
// a health bar, a super meter and a small state machine (idle, walk, jump,
// crouch, block, attack, hit, down, ko). Nothing here draws or reads input;
// it only moves numbers, so the same code runs in the browser and in the
// deterministic screenshot scenes.
import { MOVES } from './moves.js';

export const ARENA = { left: 70, right: 1210, floor: 400 };
export const GRAVITY = 2400;
export const WALK_SPEED = 260;
export const DASH_SPEED = 620;
export const JUMP_SPEED = -820;
export const MAX_HEALTH = 100;

/** The two original fighters of Line and Mass. */
export const FIGHTERS = {
  veyra: {
    id: 'veyra', name: 'VEYRA', title: 'The Line',
    color: '#2dd4ff', dark: '#0e7490', skin: '#ffe3c2',
    height: 150, width: 44, speed: 300, weight: 1.0,
    blurb: 'Tall, angular, all reach. Her lance poke crosses half the stage — and leaves her open.',
  },
  karg: {
    id: 'karg', name: 'KARG', title: 'The Mass',
    color: '#ff7a1a', dark: '#9a3412', skin: '#e8b98a',
    height: 108, width: 72, speed: 210, weight: 0.72,
    blurb: 'Low, wide, immovable. He trades reach for armour and punishes every whiff.',
  },
};

export function makeFighter(def, x, facing) {
  return {
    def, x, y: ARENA.floor, vx: 0, vy: 0, facing,
    health: MAX_HEALTH, meter: 0,
    state: 'idle', stateTime: 0,
    crouching: false, blocking: false, holdingUp: false, walkingForward: false,
    attack: null, attackTime: 0, attackHasHit: false,
    hitTime: 0, downTime: 0, roundsWon: 0, koPose: false,
    airborne: false, dashTime: 0, dashDir: 0,
    flash: 0, lastDamage: 0,
  };
}

export function fighterFront(f) {
  return f.facing === 1 ? f.x + f.def.width / 2 : f.x - f.def.width / 2;
}

export function fighterBack(f) {
  return f.facing === 1 ? f.x - f.def.width / 2 : f.x + f.def.width / 2;
}

export function fighterHeight(f) {
  if (f.state === 'down' || f.state === 'ko') return 34;
  if (f.crouching || f.state === 'crouch') return f.def.height * 0.62;
  return f.def.height;
}

export function isBusy(f) {
  return f.state === 'attack' || f.state === 'hit' || f.state === 'down' || f.state === 'ko';
}

/** Start an attack. Returns false when the fighter cannot attack right now. */
export function startAttack(f, moveName) {
  if (isBusy(f) || f.airborne) return false;
  if (moveName === 'special' && f.meter < 100) return false;
  if (moveName === 'special') f.meter = 0;
  f.attack = moveName;
  f.attackTime = 0;
  f.attackHasHit = false;
  f.state = 'attack';
  f.stateTime = 0;
  f.crouching = false;
  return true;
}

/** The attack's current phase: 'startup' | 'active' | 'recovery' | null. */
export function attackPhase(f) {
  if (!f.attack) return null;
  const m = MOVES[f.attack];
  if (f.attackTime < m.startup) return 'startup';
  if (f.attackTime < m.startup + m.active) return 'active';
  return 'recovery';
}

/** How far the striking limb is extended right now, 0..1 (drives the render). */
export function attackExtension(f) {
  if (!f.attack) return 0;
  const m = MOVES[f.attack];
  const t = f.attackTime;
  if (t < m.startup) return (t / m.startup) * 0.55;
  if (t < m.startup + m.active) return 1;
  const r = (t - m.startup - m.active) / m.recovery;
  return Math.max(0, 1 - r);
}

export function applyDamage(f, amount, opts) {
  f.health = Math.max(0, f.health - amount);
  f.lastDamage = amount;
  f.flash = 6;
  if (opts.knockdown || f.health <= 0) {
    f.state = f.health <= 0 ? 'ko' : 'down';
    f.downTime = 0;
    f.vy = opts.launch ? opts.launch : -260;
    f.airborne = true;
  } else {
    f.state = 'hit';
    f.hitTime = 0;
    // A launcher (the uppercut) throws the rival up even without a knockdown.
    if (opts.launch) {
      f.vy = opts.launch;
      f.airborne = true;
    }
  }
  f.attack = null;
  f.crouching = false;
}

/** Step one fighter's physics and state machine by one 60 Hz frame. */
export function stepFighter(f, dt) {
  f.stateTime += 1;
  if (f.flash > 0) f.flash -= 1;
  if (f.state === 'attack' && f.attack) {
    f.attackTime += 1;
    const m = MOVES[f.attack];
    if (f.attackTime >= m.startup + m.active + m.recovery) {
      f.attack = null;
      f.state = 'idle';
      f.stateTime = 0;
    }
  } else if (f.state === 'hit') {
    f.hitTime += 1;
    if (f.hitTime >= 12) { f.state = 'idle'; f.stateTime = 0; }
  } else if (f.state === 'down') {
    f.downTime += 1;
    if (!f.airborne && f.downTime >= 45) { f.state = 'idle'; f.stateTime = 0; }
  }
  if (f.dashTime > 0) {
    f.dashTime -= 1;
    f.x += f.dashDir * DASH_SPEED * dt;
  }
  // Gravity and floor.
  if (f.airborne || f.y < ARENA.floor) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= ARENA.floor) {
      f.y = ARENA.floor;
      f.vy = 0;
      if (f.airborne) { f.airborne = false; if (f.state === 'down' && f.downTime < 45) f.downTime = 40; }
    }
  }
  f.x = Math.max(ARENA.left + f.def.width / 2, Math.min(ARENA.right - f.def.width / 2, f.x));
}
