// NOVA SALVAGE — particles and floating score text. Pure presentation
// driven by the simulation: every spawn draws from the world's seeded RNG,
// so effects replay exactly with the run that caused them.

import { rand } from './random.js';

export function spawnExplosion(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = rand(world, 0, Math.PI * 2);
    const v = rand(world, speed * 0.25, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: rand(world, 0.35, 0.8),
      maxLife: 0.8,
      size: rand(world, 2, 6),
      color,
      drag: 0.92,
    });
  }
  world.shakeT = 0.35;
  world.shakeMag = Math.min(14, 6 + count * 0.25);
}

export function spawnSparks(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = rand(world, 0, Math.PI * 2);
    const v = rand(world, 120, 420);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 60,
      life: rand(world, 0.15, 0.4),
      maxLife: 0.4,
      size: rand(world, 1.5, 3.5),
      color,
      drag: 0.94,
    });
  }
}

export function addText(world, x, y, text, color, size) {
  world.texts.push({ x, y, text, color, size: size || 20, life: 1.1, maxLife: 1.1 });
}

export function updateParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= p.drag;
    p.vy *= p.drag;
  }
  for (let i = world.texts.length - 1; i >= 0; i--) {
    const t = world.texts[i];
    t.life -= dt;
    t.y -= 42 * dt;
    if (t.life <= 0) world.texts.splice(i, 1);
  }
  if (world.shakeT > 0) world.shakeT -= dt;
}

export function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const t of world.texts) {
    const a = Math.max(0, t.life / t.maxLife);
    ctx.globalAlpha = a;
    ctx.font = `bold ${t.size}px "Segoe UI", sans-serif`;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}
