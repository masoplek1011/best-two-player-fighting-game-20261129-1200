// Combat resolution: hit detection, blocking, chip damage, pushback, meter
// gain, hit-stop and screen shake. Pure numbers in, events out — the caller
// turns the returned events into sparks, sounds and numbers on screen.
import { MOVES } from './moves.js';
import { fighterFront, fighterHeight, isBusy, applyDamage, ARENA } from './fighter.js';

/** The attack hitbox of fighter `a` while its attack is in its active frames. */
export function attackBox(a) {
  if (!a.attack) return null;
  const m = MOVES[a.attack];
  const active = a.attackTime >= m.startup && a.attackTime < m.startup + m.active;
  if (!active) return null;
  const reach = m.range * (0.55 + 0.45 * 1);
  const front = fighterFront(a);
  const x0 = a.facing === 1 ? front : front - reach;
  const top = a.y - fighterHeight(a) + (m.height === 'low' ? fighterHeight(a) * 0.55 : 8);
  const height = m.height === 'low' ? fighterHeight(a) * 0.45 : fighterHeight(a) * 0.5;
  return { x: x0, y: top, w: reach, h: height, move: a.attack, data: m };
}

export function bodyBox(f) {
  const h = fighterHeight(f);
  return { x: f.x - f.def.width / 2, y: f.y - h, w: f.def.width, h };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Resolve one frame of combat between `a` and `b`. Returns a list of events:
 * { type: 'hit'|'block'|'whiff', by, move, x, y, damage, blocked }.
 * `onHitStop` is called with the freeze length in frames.
 */
export function resolveCombat(a, b, onHitStop) {
  const events = [];
  for (const [attacker, defender] of [[a, b], [b, a]]) {
    if (!attacker.attack || attacker.attackHasHit) continue;
    const box = attackBox(attacker);
    if (!box) continue;
    const body = bodyBox(defender);
    if (defender.state === 'ko') continue;
    if (!boxesOverlap(box, body)) continue;
    attacker.attackHasHit = true;
    const m = box.data;
    const midX = Math.max(box.x, body.x) + Math.min(box.w, body.w) / 2;
    const midY = body.y + body.h * 0.45;
    const blocking = defender.blocking && defender.state !== 'attack'
      && defender.state !== 'hit' && defender.state !== 'down'
      && !(m.height === 'low' && !defender.crouching)
      && !(m.height === 'high' && defender.crouching);
    if (blocking) {
      defender.health = Math.max(0, defender.health - m.chip);
      defender.meter = Math.min(100, defender.meter + 6);
      attacker.meter = Math.min(100, attacker.meter + 4);
      defender.x += attacker.facing * m.pushback * 0.45;
      defender.x = Math.max(ARENA.left + defender.def.width / 2, Math.min(ARENA.right - defender.def.width / 2, defender.x));
      onHitStop(Math.max(2, Math.floor(m.hitStop / 2)));
      events.push({ type: 'block', by: attacker, move: attacker.attack, x: midX, y: midY, damage: m.chip, blocked: true });
    } else {
      const dmg = Math.round(m.damage * defender.def.weight);
      applyDamage(defender, dmg, { knockdown: !!m.knockdown, launch: m.launch || 0 });
      defender.x += attacker.facing * m.pushback;
      defender.x = Math.max(ARENA.left + defender.def.width / 2, Math.min(ARENA.right - defender.def.width / 2, defender.x));
      attacker.meter = Math.min(100, attacker.meter + 10);
      defender.meter = Math.min(100, defender.meter + 5);
      onHitStop(m.hitStop);
      events.push({ type: 'hit', by: attacker, move: attacker.attack, x: midX, y: midY, damage: dmg, blocked: false });
    }
  }
  return events;
}
