// Keyboard input for two players on one keyboard. No two bindings share a
// key, and every key is read by its code (not its character), so layouts do
// not matter. Holding away from the rival blocks; that is the only block.
//
// P1 — VEYRA: A/D move, W jump, S crouch, G light, H heavy, G+H special.
// P2 — KARG:  ←/→ move, ↑ jump, ↓ crouch, N light, M heavy, N+M special.
// Dash: double-tap toward. Rematch: Enter. Mute: KeyM is P2 heavy, so use 0.
import { pickMove } from './moves.js';

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  light: 'KeyG', heavy: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  light: 'KeyN', heavy: 'KeyM',
};

export function makeInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    p1Tap: { dir: 0, time: -99 },
    p2Tap: { dir: 0, time: -99 },
    frame: 0,
  };
}

export function keyDown(input, code) {
  if (input.keys.has(code)) return;
  input.keys.add(code);
  input.pressed.add(code);
}

export function keyUp(input, code) {
  input.keys.delete(code);
}

function held(input, code) {
  return input.keys.has(code);
}

function justPressed(input, code) {
  return input.pressed.has(code);
}

/** Read one player's intent for this frame. `toward` is +1 when the rival is to the right. */
export function readPlayer(input, keys, toward, tap) {
  const left = held(input, keys.left);
  const right = held(input, keys.right);
  let move = 0;
  if (left && !right) move = -1;
  if (right && !left) move = 1;
  const towardHeld = move === toward;
  const awayHeld = move === -toward;
  // Double-tap toward = dash.
  let dash = 0;
  const dirCode = move === 1 ? keys.right : move === -1 ? keys.left : null;
  if (dirCode && justPressed(input, dirCode) && move === toward) {
    if (tap.dir === move && input.frame - tap.time <= 14) dash = move;
    tap.dir = move;
    tap.time = input.frame;
  }
  const light = justPressed(input, keys.light);
  const heavy = justPressed(input, keys.heavy);
  const button = light && heavy ? 'special' : light ? 'light' : heavy ? 'heavy' : null;
  return {
    move, jump: justPressed(input, keys.up), upHeld: held(input, keys.up),
    crouch: held(input, keys.down),
    block: awayHeld, dash, button,
  };
}

/** Turn a player's intent into a move name (or null). */
export function intentToMove(intent, fighter) {
  if (!intent.button) return null;
  fighter.crouching = intent.crouch;
  fighter.holdingUp = intent.upHeld;
  return pickMove(intent.button, fighter);
}

export function endFrame(input) {
  input.pressed.clear();
  input.frame += 1;
}

/** Human-readable control list for the HUD and README. */
export const CONTROLS = [
  ['P1 VEYRA', 'A/D move · W jump · S crouch · G light · H heavy · G+H special · double-tap A/D dash · hold away to block'],
  ['P2 KARG', '←/→ move · ↑ jump · ↓ crouch · N light · M heavy · N+M special · double-tap ←/→ dash · hold away to block'],
];
