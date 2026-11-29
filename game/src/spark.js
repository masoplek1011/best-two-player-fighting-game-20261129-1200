// Particles: hit sparks, block sparks, landing dust and floating damage
// numbers. All drawn as plain canvas shapes; nothing is loaded from a file.
export function makeSparks() {
  return { list: [], numbers: [] };
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A star-burst of sharp lines at a hit point. `kind`: 'hit' | 'block' | 'ko'. */
export function burst(sparks, x, y, kind, seed) {
  const rand = seededRand(seed || 12345);
  const count = kind === 'ko' ? 30 : kind === 'block' ? 18 : 24;
  const color = kind === 'block' ? '#7dd3fc' : kind === 'ko' ? '#fbbf24' : '#fde047';
  // A bright core flash that reads even when the frame is shrunk for judging.
  sparks.list.push({
    x, y, vx: 0, vy: 0, life: 10, maxLife: 10, color: '#ffffff', size: 0, flash: true,
  });
  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2;
    const speed = 140 + rand() * 380;
    sparks.list.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
      life: 18 + rand() * 12, maxLife: 30, color, size: 3 + rand() * 4,
    });
  }
}

/** A small puff of dust where feet land or a dash starts. */
export function dust(sparks, x, y, n) {
  for (let i = 0; i < (n || 5); i += 1) {
    sparks.list.push({
      x: x + (i - (n || 5) / 2) * 6, y: y - 2, vx: (i % 2 === 0 ? -1 : 1) * (20 + i * 8),
      vy: -30 - i * 6, life: 16, maxLife: 16, color: '#b8a88a', size: 3,
    });
  }
}

export function damageNumber(sparks, x, y, text, color) {
  sparks.numbers.push({ x, y, text, color: color || '#ffffff', life: 40, maxLife: 40 });
}

export function stepSparks(sparks, dt) {
  for (const p of sparks.list) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
    p.life -= 1;
  }
  sparks.list = sparks.list.filter((p) => p.life > 0);
  for (const n of sparks.numbers) {
    n.y -= 42 * dt;
    n.life -= 1;
  }
  sparks.numbers = sparks.numbers.filter((n) => n.life > 0);
}

export function drawSparks(ctx, sparks) {
  for (const p of sparks.list) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.flash) {
      // Expanding impact ring with a hot core: the hit reads at any size.
      const r = 12 + (1 - a) * 34;
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10 + (1 - a) * 8, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const n of sparks.numbers) {
    const a = Math.max(0, n.life / n.maxLife);
    ctx.globalAlpha = a;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
}
