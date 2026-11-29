// The arena: one original stage, "The Broken Span" — a dusk bridge over a
// slow river, drawn in flat parallax layers that sit behind the fighters and
// never compete with them. All shapes are canvas paths; no image is loaded.
export const STAGE = {
  name: 'THE BROKEN SPAN',
  skyTop: '#1b2340', skyBottom: '#5b3a5e',
  sun: '#ff9a3d', far: '#2c3357', mid: '#232a4a', near: '#1a2038',
  floor: '#3a2f2a', floorLine: '#ff9a3d',
};

function ridge(ctx, y, color, points, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 480);
  let s = seed;
  for (const [x, h] of points) {
    s = (s * 31 + 7) % 97;
    ctx.lineTo(x, y - h - (s % 18));
  }
  ctx.lineTo(1280, 480);
  ctx.closePath();
  ctx.fill();
}

export function drawStage(ctx, time, shakeX, shakeY) {
  const W = 1280;
  const H = 480;
  ctx.save();
  ctx.translate(shakeX * 0.3, shakeY * 0.3);
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(1, STAGE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, W + 40, 360);
  // Low sun and its glow.
  const glow = ctx.createRadialGradient(960, 210, 10, 960, 210, 180);
  glow.addColorStop(0, 'rgba(255,154,61,0.85)');
  glow.addColorStop(1, 'rgba(255,154,61,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(760, 10, 400, 400);
  ctx.fillStyle = STAGE.sun;
  ctx.beginPath();
  ctx.arc(960, 210, 52, 0, Math.PI * 2);
  ctx.fill();
  // Far skyline, slow parallax.
  ridge(ctx, 330, STAGE.far, [[0, 40], [180, 90], [420, 55], [640, 110], [900, 60], [1120, 95], [1280, 50]], 11);
  // Mid towers.
  ridge(ctx, 350, STAGE.mid, [[0, 30], [240, 70], [520, 40], [760, 80], [1040, 45], [1280, 65]], 23);
  // River band with a slow shimmer.
  ctx.fillStyle = '#2a3a5e';
  ctx.fillRect(-20, 352, W + 40, 26);
  ctx.fillStyle = 'rgba(255,154,61,0.25)';
  for (let i = 0; i < 6; i += 1) {
    const x = ((i * 260 + time * 12) % 1400) - 60;
    ctx.fillRect(x, 360 + (i % 3) * 6, 90, 2);
  }
  // Near bridge deck the fighters stand on.
  ctx.fillStyle = STAGE.near;
  ctx.fillRect(-20, 378, W + 40, 102);
  ctx.fillStyle = STAGE.floor;
  ctx.fillRect(-20, 400, W + 40, 80);
  ctx.fillStyle = STAGE.floorLine;
  ctx.fillRect(-20, 398, W + 40, 3);
  // Broken planks and rivets on the deck.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let x = 40; x < 1280; x += 130) ctx.fillRect(x, 420, 70, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let x = 90; x < 1280; x += 130) ctx.fillRect(x, 404, 4, 4);
  // Drifting embers over the Broken Span: slow warm motes rising off the
  // river, purely ambient. Deterministic from `time` (fixed seeds, no
  // randomness), so screenshot scenes stay reproducible.
  for (let i = 0; i < 12; i += 1) {
    const seed = i * 137.5;
    const cycle = 540 + (i % 5) * 90; // frames for one rise
    const t = (time + seed) % cycle;
    const y = 392 - (t / cycle) * 270;
    const x = 50 + ((seed * 7.31) % 1180) + Math.sin((time + seed) * 0.02) * 12;
    ctx.globalAlpha = 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(time * 0.05 + i * 1.7));
    ctx.fillStyle = '#ffb36b';
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
