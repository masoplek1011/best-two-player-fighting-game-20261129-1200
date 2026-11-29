// Deterministic screenshot scenes behind ?shot=start|play|block|end. Each one
// plays the real rules forward from a fresh match for a fixed number of 60 Hz
// steps, steered by a scripted autopilot (walk in, throw the move, hold the
// block), so the frame is what a short real game looks like and the same seed
// always gives the same frame. No randomness: the only seed is the fixed one
// in createGame, and sparks use it.
import { createGame, stepWorld } from './main.js';
import { startRound } from './round.js';

const IDLE = { move: 0, jump: false, upHeld: false, crouch: false, block: false, dash: 0, button: null };
const INTRO_FRAMES = 75;

function fresh(game) {
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.match.round = 1;
  startRound(game.match, game.p1, game.p2);
  game.screen = 'fight';
  game.hitStop = 0;
  game.shake = 0;
}

function run(game, frames, p1Fn, p2Fn) {
  for (let i = 0; i < frames; i += 1) {
    stepWorld(game, { p1: p1Fn(i), p2: p2Fn(i) });
  }
}

function walkToward(game, who) {
  return who === 1 ? (game.p1.x < game.p2.x ? 1 : -1) : (game.p2.x < game.p1.x ? 1 : -1);
}

/** The neutral opening: both fighters set, ROUND 1 banner up. */
function stageStart(game) {
  fresh(game);
  run(game, 50, () => ({ ...IDLE }), () => ({ ...IDLE }));
}

/** Mid-fight: Veyra walks in and lands her long lance poke — hit spark live. */
function stagePlay(game) {
  fresh(game);
  run(game, INTRO_FRAMES, () => ({ ...IDLE }), () => ({ ...IDLE }));
  run(game, 30,
    () => ({ ...IDLE, move: walkToward(game, 1) }),
    () => ({ ...IDLE, move: walkToward(game, 2) }));
  run(game, 1, () => ({ ...IDLE, button: 'heavy' }), () => ({ ...IDLE }));
  // Step until the spark appears, then hold a few frames so it reads.
  for (let i = 0; i < 40 && game.sparks.list.length === 0; i += 1) {
    stepWorld(game, { p1: { ...IDLE }, p2: { ...IDLE } });
  }
  run(game, 3, () => ({ ...IDLE }), () => ({ ...IDLE }));
}

/** The readable block: Karg holds away, Veyra's poke lands on his guard. */
function stageBlock(game) {
  fresh(game);
  run(game, INTRO_FRAMES, () => ({ ...IDLE }), () => ({ ...IDLE }));
  // Veyra walks in while Karg stands his ground; only then does Karg hold
  // away to block, so the poke lands on his guard instead of whiffing.
  run(game, 40,
    () => ({ ...IDLE, move: walkToward(game, 1) }),
    () => ({ ...IDLE }));
  run(game, 10,
    () => ({ ...IDLE, move: walkToward(game, 1) }),
    () => ({ ...IDLE, move: -walkToward(game, 2), block: true }));
  run(game, 1, () => ({ ...IDLE, button: 'heavy' }), () => ({ ...IDLE, move: -walkToward(game, 2), block: true }));
  for (let i = 0; i < 40 && game.sparks.list.length === 0; i += 1) {
    stepWorld(game, { p1: { ...IDLE }, p2: { ...IDLE, move: -walkToward(game, 2), block: true } });
  }
  run(game, 3, () => ({ ...IDLE }), () => ({ ...IDLE, move: -walkToward(game, 2), block: true }));
}

/** The round ends: a poke KOs Karg, Veyra stands over him, banner up. */
function stageEnd(game) {
  fresh(game);
  game.p2.health = 6;
  run(game, INTRO_FRAMES, () => ({ ...IDLE }), () => ({ ...IDLE }));
  run(game, 30,
    () => ({ ...IDLE, move: walkToward(game, 1) }),
    () => ({ ...IDLE, move: walkToward(game, 2) }));
  run(game, 1, () => ({ ...IDLE, button: 'heavy' }), () => ({ ...IDLE }));
  for (let i = 0; i < 60 && game.match.phase !== 'roundEnd'; i += 1) {
    stepWorld(game, { p1: { ...IDLE }, p2: { ...IDLE } });
  }
  run(game, 50, () => ({ ...IDLE }), () => ({ ...IDLE }));
}

/**
 * Set `game` to the named scene (start, play, block or end; anything else is
 * start). Called by main.js when the page opens with ?shot=<name>.
 */
export function stageShot(name, game) {
  if (name === 'play') stagePlay(game);
  else if (name === 'block') stageBlock(game);
  else if (name === 'end') stageEnd(game);
  else stageStart(game);
}
