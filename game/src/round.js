// Round flow: best of three, a 60-second timer, KO or time-up ends a round,
// the winner takes a pip, and the match ends at two pips. The match state is
// a plain object so the screenshot scenes can drive it step by step.
import { MAX_HEALTH } from './fighter.js';

export const ROUND_TIME = 60;
export const WIN_ROUNDS = 2;

export function makeMatch() {
  return {
    phase: 'intro', // 'intro' | 'fight' | 'roundEnd' | 'matchEnd'
    phaseTime: 0,
    round: 1,
    timer: ROUND_TIME,
    timerAcc: 0,
    winner: null,
    matchWinner: null,
    announce: 'ROUND 1',
  };
}

export function startRound(match, p1, p2) {
  match.phase = 'intro';
  match.phaseTime = 0;
  match.timer = ROUND_TIME;
  match.timerAcc = 0;
  match.winner = null;
  match.announce = `ROUND ${match.round}`;
  for (const f of [p1, p2]) {
    f.health = MAX_HEALTH;
    f.meter = 0;
    f.state = 'idle';
    f.stateTime = 0;
    f.attack = null;
    f.crouching = false;
    f.vx = 0; f.vy = 0; f.airborne = false;
    f.koPose = false;
  }
  p1.x = 420; p2.x = 860;
  p1.y = 400; p2.y = 400;
  p1.facing = 1; p2.facing = -1;
}

/** Step the match clock. Returns 'ko' | 'time' | null when a round ends. */
export function stepMatch(match, p1, p2, dt) {
  match.phaseTime += 1;
  if (match.phase === 'intro') {
    if (match.phaseTime >= 70) {
      match.phase = 'fight';
      match.phaseTime = 0;
      match.announce = 'FIGHT!';
    }
    return null;
  }
  if (match.phase !== 'fight') return null;
  match.timerAcc += dt;
  if (match.timerAcc >= 1) {
    match.timerAcc -= 1;
    match.timer -= 1;
  }
  if (p1.health <= 0 || p2.health <= 0) {
    endRound(match, p1, p2, p1.health <= 0 ? p2 : p1);
    return 'ko';
  }
  if (match.timer <= 0) {
    const winner = p1.health === p2.health ? null : p1.health > p2.health ? p1 : p2;
    endRound(match, p1, p2, winner);
    return 'time';
  }
  return null;
}

function endRound(match, p1, p2, winner) {
  match.phase = 'roundEnd';
  match.phaseTime = 0;
  match.winner = winner;
  if (winner) {
    winner.roundsWon += 1;
    winner.koPose = true;
    match.announce = winner.def.name + ' TAKES ROUND ' + match.round;
  } else {
    match.announce = 'DRAW';
  }
  if (winner && winner.roundsWon >= WIN_ROUNDS) {
    match.matchWinner = winner;
    match.announce = winner.def.name + ' WINS THE MATCH';
  }
}

/** Advance the round-end pause; returns true when the next round should start. */
export function stepRoundEnd(match) {
  if (match.phase !== 'roundEnd') return false;
  match.phaseTime += 1;
  if (match.phaseTime < 130) return false;
  if (match.matchWinner) {
    match.phase = 'matchEnd';
    match.phaseTime = 0;
    return false;
  }
  match.round += 1;
  return true;
}
