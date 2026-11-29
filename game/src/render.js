// Drawing: every fighter is a flat vector figure built from polygons, so the
// two silhouettes read at a glance — Veyra tall and angular, Karg low and
// wide — and every attack is visible as a shape change. The HUD (health bars,
// round pips, timer, names, meter) is always on screen.
import { attackExtension, attackPhase, fighterHeight } from './fighter.js';
import { MOVES } from './moves.js';
import { drawSparks } from './spark.js';
import { drawStage } from './stage.js';

export const VIEW_W = 1280;
export const VIEW_H = 480;

function limb(ctx, x, y, angle, len, w, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2, 0, w, len);
  ctx.restore();
}

/**
 * Draw one fighter. `ext` (0..1) is how far the striking limb is extended;
 * the long poke is drawn as a literal lance so reach is visible as shape.
 */
export function drawFighter(ctx, f, time) {
  const h = fighterHeight(f);
  const w = f.def.width;
  const baseY = f.y;
  const dir = f.facing;
  // Breathing sway: a slow idle breath, and a small step-synced bob while
  // walking, so the fighters never read as frozen cut-outs. Upper body only
  // (torso/head/arms ride topY); the legs stay planted on the deck.
  const bobPhase = f.def.id === 'veyra' ? 0 : 2;
  const bob = f.state === 'idle'
    ? Math.sin(time * 0.12 + bobPhase) * 2
    : f.state === 'walk'
      ? Math.sin(time * 0.35 + bobPhase) * 2
      : 0;
  const crouch = f.crouching || f.state === 'crouch';
  const topY = baseY - h + bob;
  const ext = attackExtension(f);
  const phase = attackPhase(f);
  const flash = f.flash > 0;
  const main = flash ? '#ffffff' : f.def.color;
  const dark = f.def.dark;
  const skin = f.def.skin;
  ctx.save();
  ctx.translate(f.x, 0);
  ctx.scale(dir, 1);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, baseY + 4, w * 0.7, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === 'down' || f.state === 'ko') {
    // Lying flat, knocked down.
    ctx.fillStyle = main;
    ctx.fillRect(-w * 0.9, baseY - 26, w * 1.8, 22);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(w * 1.0, baseY - 16, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  // Legs.
  const legLen = crouch ? h * 0.3 : h * 0.42;
  const hipY = baseY - legLen;
  const spread = f.def.id === 'veyra' ? 10 : 16;
  const stepping = f.state === 'walk' ? Math.sin(time * 0.35) * 6 : 0;
  limb(ctx, -spread / 2, hipY, 0.12 + stepping * 0.01, legLen, f.def.id === 'veyra' ? 9 : 16, dark);
  limb(ctx, spread / 2, hipY, -0.12 - stepping * 0.01, legLen, f.def.id === 'veyra' ? 9 : 16, dark);
  // Torso: Veyra a tall triangle, Karg a wide block.
  ctx.fillStyle = main;
  ctx.beginPath();
  if (f.def.id === 'veyra') {
    ctx.moveTo(-w * 0.42, hipY);
    ctx.lineTo(w * 0.42, hipY);
    ctx.lineTo(w * 0.2, topY + h * 0.28);
    ctx.lineTo(-w * 0.2, topY + h * 0.28);
  } else {
    ctx.moveTo(-w * 0.55, hipY);
    ctx.lineTo(w * 0.55, hipY);
    ctx.lineTo(w * 0.5, topY + h * 0.3);
    ctx.lineTo(-w * 0.5, topY + h * 0.3);
  }
  ctx.closePath();
  ctx.fill();
  // Belt.
  ctx.fillStyle = dark;
  ctx.fillRect(-w * 0.5, hipY - 6, w, 6);
  // Head.
  const headY = topY + h * 0.14;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(4, headY, f.def.id === 'veyra' ? 13 : 15, 0, Math.PI * 2);
  ctx.fill();
  // Hair / crest: Veyra a sharp fin, Karg a flat topknot.
  ctx.fillStyle = main;
  ctx.beginPath();
  if (f.def.id === 'veyra') {
    ctx.moveTo(-8, headY - 8);
    ctx.lineTo(22, headY - 26);
    ctx.lineTo(14, headY - 2);
  } else {
    ctx.moveTo(-12, headY - 12);
    ctx.lineTo(16, headY - 12);
    ctx.lineTo(12, headY - 22);
    ctx.lineTo(-6, headY - 22);
  }
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#111';
  ctx.fillRect(10, headY - 3, 4, 4);
  // Arms. Blocking reads as both forearms crossed in front.
  const shoulderY = topY + h * 0.36;
  if (f.blocking && f.state !== 'attack') {
    ctx.strokeStyle = skin;
    ctx.lineWidth = f.def.id === 'veyra' ? 8 : 12;
    ctx.beginPath();
    ctx.moveTo(0, shoulderY);
    ctx.lineTo(w * 0.62, shoulderY + 16);
    ctx.moveTo(0, shoulderY + 14);
    ctx.lineTo(w * 0.62, shoulderY - 2);
    ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.72, shoulderY + 6, 22, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else if (f.attack && phase) {
    // The striking arm extends with the attack; the poke becomes a lance.
    const reach = MOVES[f.attack].range * ext;
    const armY = shoulderY + (f.attack === 'sweep' ? 26 : f.attack === 'uppercut' ? -14 : 4);
    ctx.strokeStyle = skin;
    ctx.lineWidth = f.def.id === 'veyra' ? 8 : 12;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(reach * 0.8, armY - (f.attack === 'uppercut' ? 26 * ext : 0));
    ctx.stroke();
    if (f.attack === 'poke' || f.attack === 'special') {
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(reach * 0.8, armY - 6);
      ctx.lineTo(reach + 22, armY);
      ctx.lineTo(reach * 0.8, armY + 6);
      ctx.closePath();
      ctx.fill();
    }
    if (f.attack === 'kick' || f.attack === 'sweep') {
      // The leg does the work instead: draw it long and low.
      ctx.strokeStyle = dark;
      ctx.lineWidth = f.def.id === 'veyra' ? 10 : 16;
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(reach * 0.85, hipY + (f.attack === 'sweep' ? 22 : -6));
      ctx.stroke();
    }
    // Rear arm tucked back.
    ctx.strokeStyle = skin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, shoulderY + 10);
    ctx.lineTo(-w * 0.5, shoulderY + 22);
    ctx.stroke();
  } else {
    // Guard arms, loose and ready.
    const swing = f.state === 'walk' ? Math.sin(time * 0.35) * 8 : 0;
    ctx.strokeStyle = skin;
    ctx.lineWidth = f.def.id === 'veyra' ? 8 : 12;
    ctx.beginPath();
    ctx.moveTo(0, shoulderY);
    ctx.lineTo(w * 0.45, shoulderY + 20 + swing * 0.3);
    ctx.moveTo(0, shoulderY + 12);
    ctx.lineTo(w * 0.4, shoulderY + 26 - swing * 0.3);
    ctx.stroke();
  }
  // Startup telegraph: a bright edge on the striking side.
  if (f.attack && phase === 'startup') {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(w * 0.5, topY, 4, h * 0.6);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function healthBar(ctx, x, y, w, f, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 24);
  ctx.fillStyle = '#3f1d1d';
  ctx.fillRect(x, y, w, 20);
  const frac = Math.max(0, f.health / 100);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(1, '#ef4444');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, 20);
  else ctx.fillRect(x, y, w * frac, 20);
  // Meter under the bar.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y + 26, w + 4, 8);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(x, y + 28, w, 4);
  ctx.fillStyle = f.meter >= 100 ? '#fbbf24' : '#38bdf8';
  ctx.fillRect(x, y + 28, w * (f.meter / 100), 4);
}

function pip(ctx, x, y, won) {
  ctx.fillStyle = won ? '#fbbf24' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawHUD(ctx, p1, p2, match) {
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p1.def.name, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1240, 44);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.title + '  ·  ' + 'P1: A/D W S, G light, H heavy', 40, 62);
  ctx.textAlign = 'right';
  ctx.fillText('P2: ←/→ ↑ ↓, N light, M heavy  ·  ' + p2.def.title, 1240, 62);
  healthBar(ctx, 40, 72, 480, p1, false);
  healthBar(ctx, 760, 72, 480, p2, true);
  // Round pips.
  pip(ctx, 40 + 20, 116, p1.roundsWon >= 1);
  pip(ctx, 40 + 44, 116, p1.roundsWon >= 2);
  pip(ctx, 1240 - 20, 116, p2.roundsWon >= 1);
  pip(ctx, 1240 - 44, 116, p2.roundsWon >= 2);
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(600, 66, 80, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, match.timer)), 640, 99);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('ROUND ' + match.round, 640, 124);
  ctx.textAlign = 'left';
}

export function drawBanner(ctx, text, sub) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(340, 150, 600, 110);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.strokeRect(340, 150, 600, 110);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(text, 640, 205);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(sub, 640, 240);
  }
  ctx.restore();
}

export function drawTitle(ctx, time) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('LINE AND MASS', 640, 130);
  ctx.fillStyle = '#2dd4ff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME  ·  REACH COSTS RECOVERY', 640, 168);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('VEYRA, the tall striker  —  long lance, long recovery', 640, 210);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillText('KARG, the low defender  —  short reach, heavy punishes', 640, 238);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  const blink = Math.sin(time * 0.15) > 0;
  if (blink) ctx.fillText('PRESS ENTER TO FIGHT', 640, 300);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('P1  A/D move · W jump · S crouch · G light · H heavy · G+H special (full meter)', 640, 340);
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ crouch · N light · M heavy · N+M special (full meter)', 640, 364);
  ctx.fillText('Hold away from your rival to block · Best of 3 rounds · 60 second timer', 640, 388);
  ctx.restore();
}

export function drawMatchEnd(ctx, match) {
  const w = match.matchWinner;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(280, 120, 720, 200);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.strokeRect(280, 120, 720, 200);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText((w ? w.def.name : 'DRAW') + ' WINS', 640, 185);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(w ? w.def.blurb : 'Evenly matched. Run it back.', 640, 225);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER FOR A REMATCH', 640, 275);
  ctx.restore();
}

/** Draw a whole frame: stage, fighters, sparks, HUD, and any banner. */
export function drawFrame(ctx, game) {
  const shake = game.shake;
  // Deterministic shake: a hash of the frame number, so the same seed gives
  // the same frame in the screenshot scenes.
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const sx = shake > 0 ? (hash(game.time) * 2 - 1) * shake : 0;
  const sy = shake > 0 ? (hash(game.time + 7) * 2 - 1) * shake : 0;
  drawStage(ctx, game.time, sx, sy);
  ctx.save();
  ctx.translate(sx, sy);
  if (game.screen === 'title') {
    drawFighter(ctx, game.p1, game.time);
    drawFighter(ctx, game.p2, game.time);
  } else {
    drawFighter(ctx, game.p1, game.time);
    drawFighter(ctx, game.p2, game.time);
  }
  drawSparks(ctx, game.sparks);
  ctx.restore();
  drawHUD(ctx, game.p1, game.p2, game.match);
  if (game.screen === 'title') drawTitle(ctx, game.time);
  else if (game.match.phase === 'intro') drawBanner(ctx, 'ROUND ' + game.match.round, 'VEYRA vs KARG — first to two rounds');
  else if (game.match.phase === 'fight' && game.match.phaseTime < 40) drawBanner(ctx, 'FIGHT!', '');
  else if (game.match.phase === 'roundEnd') drawBanner(ctx, game.match.announce, game.match.matchWinner ? '' : 'Next round in a moment…');
  else if (game.match.phase === 'matchEnd') drawMatchEnd(ctx, game.match);
}
