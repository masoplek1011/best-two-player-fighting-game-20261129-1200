// Move data for Line and Mass: every attack is one row of numbers, so reach,
// speed and risk are visible in one place. The defining rule of the game is
// "reach costs recovery": the longer an attack reaches, the longer its owner
// stands extended and punishable after it.
//
// Times are in frames at 60 frames a second. Damage is in health points
// (fighters have 100). Range is in pixels from the attacker's front edge.
export const MOVE_LIST = ['jab', 'poke', 'kick', 'uppercut', 'sweep', 'special'];

export const MOVES = {
  // Fast, short, safe. The pressure tool.
  jab: {
    name: 'Jab', startup: 5, active: 3, recovery: 8,
    range: 62, damage: 5, chip: 1, pushback: 30, hitStop: 4, launch: 0,
    height: 'mid', sound: 'jab',
  },
  // The signature move: a long straight lance that reaches far across the
  // screen, then leaves the striker stretched out and open for a long while.
  poke: {
    name: 'Lance Poke', startup: 11, active: 4, recovery: 26,
    range: 150, damage: 9, chip: 2, pushback: 70, hitStop: 6, launch: 0,
    height: 'mid', sound: 'heavy',
  },
  // A heavy roundhouse while walking forward. Big damage, slow to come out.
  kick: {
    name: 'Heavy Kick', startup: 14, active: 4, recovery: 20,
    range: 105, damage: 12, chip: 3, pushback: 110, hitStop: 7, launch: 0,
    height: 'mid', sound: 'heavy',
  },
  // Anti-air launcher: heavy while holding up. Throws the rival into the air.
  uppercut: {
    name: 'Uppercut', startup: 9, active: 5, recovery: 24,
    range: 70, damage: 11, chip: 2, pushback: 60, hitStop: 7, launch: -620,
    height: 'high', sound: 'upper',
  },
  // A low sweep from a crouch. Knocks the rival down; whiffing it is costly.
  sweep: {
    name: 'Sweep', startup: 12, active: 4, recovery: 24,
    range: 95, damage: 8, chip: 2, pushback: 90, hitStop: 5, launch: 0,
    height: 'low', knockdown: true, sound: 'sweep',
  },
  // The meter move: only when the super meter is full. Huge, and hugely open.
  special: {
    name: 'Mass Driver', startup: 18, active: 6, recovery: 34,
    range: 130, damage: 22, chip: 5, pushback: 200, hitStop: 10, launch: -380,
    height: 'mid', sound: 'special',
  },
};

/** Pick which move a pressed button means, from the fighter's current pose. */
export function pickMove(button, fighter) {
  if (button === 'special') return 'special';
  if (button === 'light') return fighter.crouching ? 'jab' : 'jab';
  // Heavy: pose decides the move, so one button gives four different attacks.
  if (fighter.crouching) return 'sweep';
  if (fighter.holdingUp) return 'uppercut';
  if (fighter.walkingForward) return 'kick';
  return 'poke';
}

/** Frame counts of one move, for the HUD and the judge outline. */
export function moveFrames(move) {
  const m = MOVES[move];
  return m.startup + m.active + m.recovery;
}
