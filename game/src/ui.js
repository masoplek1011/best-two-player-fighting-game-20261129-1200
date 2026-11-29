// HUD text and screen flow helpers: what the top of the screen says, and
// which screen the game is on. Kept apart from drawing so the outline shows
// the split (render draws, ui names).
import { CONTROLS } from './input.js';

export const SCREENS = ['title', 'fight', 'over'];

/** The one-line control summary shown on the title screen and in the README. */
export function controlsText() {
  return CONTROLS.map(([who, keys]) => `${who} — ${keys}`).join('\n');
}

/** Announce text for a round result, for the banner and the status line. */
export function roundResultText(match) {
  if (match.matchWinner) return `${match.matchWinner.def.name} wins the match`;
  if (match.winner) return `${match.winner.def.name} takes round ${match.round}`;
  return `Round ${match.round} is a draw`;
}

/** Whether the match is waiting for the player to press Enter. */
export function waitsForEnter(game) {
  return game.screen === 'title' || game.match.phase === 'matchEnd';
}
