// Line and Mass — the game loop. A fixed 60 Hz world step drives two
// fighters, the round clock, sparks and shake; the renderer draws the frame.
// The same createGame/stepWorld pair runs the live game and the deterministic
// screenshot scenes in shots.js, so a screenshot is a real game, not a pose.
import { FIGHTERS, makeFighter, startAttack, stepFighter, isBusy, ARENA, WALK_SPEED, JUMP_SPEED } from './fighter.js';
import { makeInput, keyDown, keyUp, readPlayer, intentToMove, endFrame, P1_KEYS, P2_KEYS } from './input.js';
import { resolveCombat } from './combat.js';
import { makeSparks, burst, dust, damageNumber, stepSparks } from './spark.js';
import { makeAudio, ensureAudio, playSound } from './audio.js';
import { makeMatch, startRound, stepMatch, stepRoundEnd } from './round.js';
import { drawFrame, VIEW_W, VIEW_H } from './render.js';
import { MOVES } from './moves.js';

export const STEP = 1 / 60;

export function createGame() {
  const p1 = makeFighter(FIGHTERS.veyra, 420, 1);
  const p2 = makeFighter(FIGHTERS.karg, 860, -1);
  const match = makeMatch();
  startRound(match, p1, p2);
  return {
    p1, p2, match, sparks: makeSparks(), audio: makeAudio(),
    input: makeInput(), screen: 'title', time: 0,
    shake: 0, hitStop: 0, seed: 20261129,
  };
}

/** Apply one player's intent to their fighter for this frame. */
function applyIntent(game, fighter, rival, intent) {
  fighter.walkingForward = intent.move === fighter.facing;
  fighter.crouching = intent.crouch && !fighter.airborne;
  fighter.holdingUp = intent.upHeld;
  fighter.blocking = intent.block && !fighter.airborne && !isBusy(fighter);
  if (isBusy(fighter)) return;
  if (intent.dash && !fighter.airborne) {
    fighter.dashTime = 9;
    fighter.dashDir = intent.dash;
    dust(game.sparks, fighter.x, fighter.y, 6);
    return;
  }
  if (intent.jump && !fighter.airborne) {
    fighter.vy = JUMP_SPEED;
    fighter.airborne = true;
    fighter.state = 'jump';
    fighter.stateTime = 0;
    dust(game.sparks, fighter.x, fighter.y, 5);
    playSound(game.audio, 'jump');
    return;
  }
  if (intent.button) {
    const move = intentToMove(intent, fighter);
    if (move && startAttack(fighter, move)) playSound(game.audio, MOVES[move].sound);
    return;
  }
  if (intent.move !== 0 && !fighter.crouching && !fighter.blocking) {
    fighter.x += intent.move * fighter.def.speed * STEP;
    fighter.x = Math.max(ARENA.left + fighter.def.width / 2, Math.min(ARENA.right - fighter.def.width / 2, fighter.x));
    fighter.state = 'walk';
  } else if (fighter.crouching) {
    fighter.state = 'crouch';
  } else if (!fighter.airborne) {
    fighter.state = 'idle';
  }
}

/** One fixed 60 Hz step of the whole world. Intents are { p1, p2 } frames. */
export function stepWorld(game, intents) {
  game.time += 1;
  if (game.hitStop > 0) {
    game.hitStop -= 1;
    return;
  }
  if (game.match.phase === 'fight') {
    const f1 = game.p1;
    const f2 = game.p2;
    if (!isBusy(f1) && !isBusy(f2) && !f1.airborne && !f2.airborne) {
      f1.facing = f1.x < f2.x ? 1 : -1;
      f2.facing = f2.x < f1.x ? 1 : -1;
    }
    applyIntent(game, f1, f2, intents.p1);
    applyIntent(game, f2, f1, intents.p2);
  }
  stepFighter(game.p1, STEP);
  stepFighter(game.p2, STEP);
  const events = resolveCombat(game.p1, game.p2, (frames) => {
    game.hitStop = Math.max(game.hitStop, frames);
    game.shake = Math.max(game.shake, frames >= 7 ? 7 : 4);
  });
  for (const ev of events) {
    game.seed = (game.seed * 1103515245 + 12345) >>> 0;
    if (ev.type === 'hit') {
      burst(game.sparks, ev.x, ev.y, ev.damage >= 20 ? 'ko' : 'hit', game.seed);
      damageNumber(game.sparks, ev.x, ev.y - 30, '-' + ev.damage, '#fde047');
      playSound(game.audio, ev.damage >= 20 ? 'ko' : MOVES[ev.move].sound);
    } else if (ev.type === 'block') {
      burst(game.sparks, ev.x, ev.y, 'block', game.seed);
      damageNumber(game.sparks, ev.x, ev.y - 30, 'BLOCK', '#7dd3fc');
      playSound(game.audio, 'block');
    }
  }
  stepSparks(game.sparks, STEP);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - 0.6);
  const result = stepMatch(game.match, game.p1, game.p2, STEP);
  if (result === 'ko') playSound(game.audio, 'ko');
  if (game.match.phase === 'roundEnd' && stepRoundEnd(game.match)) {
    startRound(game.match, game.p1, game.p2);
  }
}

// ---- live game: keyboard, loop, screenshot scenes --------------------------

const IDLE = { move: 0, jump: false, upHeld: false, crouch: false, block: false, dash: 0, button: null };

function liveIntents(game) {
  const input = game.input;
  const toward1 = game.p1.x < game.p2.x ? 1 : -1;
  const toward2 = -toward1;
  const p1 = readPlayer(input, P1_KEYS, toward1, input.p1Tap);
  const p2 = readPlayer(input, P2_KEYS, toward2, input.p2Tap);
  endFrame(input);
  return { p1, p2 };
}

function startMatch(game) {
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.match.round = 1;
  startRound(game.match, game.p1, game.p2);
  game.screen = 'fight';
  playSound(game.audio, 'select');
}

async function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const game = createGame();
  window.__game = game;
  game.screen = shot ? 'fight' : 'title';
  if (shot) {
    // Deterministic screenshot scene: no live input, no audio, fixed seed.
    const { stageShot } = await import('./shots.js');
    stageShot(shot, game);
    drawFrame(ctx, game);
    document.title = 'Line and Mass — shot ' + shot;
    return;
  }
  function fit() {
    const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
    canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    ensureAudio(game.audio);
    if (e.code === 'Enter' && (game.screen === 'title' || game.match.phase === 'matchEnd')) {
      startMatch(game);
      return;
    }
    keyDown(game.input, e.code);
  });
  window.addEventListener('keyup', (e) => keyUp(game.input, e.code));
  canvas.addEventListener('click', () => ensureAudio(game.audio));
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      acc -= STEP;
      if (game.screen === 'fight') stepWorld(game, liveIntents(game));
      else game.time += 1;
    }
    drawFrame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
