// NOVA SALVAGE — all drawing. Reads the world, writes pixels, keeps no
// state of its own: the same world always paints the same frame.

import {
  VIEW_W, VIEW_H, SHIP_Y, SHIP_RADIUS, SHIP_MAX_LIVES,
  WISP_RADIUS, POWERUP_RADIUS, TRIPLE_SHOT_SECONDS,
} from './config.js';
import { drawParticles } from './particles.js';

function rockPath(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < r.verts.length; i++) {
    const a = (i / r.verts.length) * Math.PI * 2 + r.rot;
    const rr = r.r * r.verts[i];
    const x = r.x + Math.cos(a) * rr;
    const y = r.y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawRock(ctx, r) {
  rockPath(ctx, r);
  if (r.gold) {
    ctx.fillStyle = '#8a6d1f';
    ctx.fill();
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.font = `bold ${Math.round(r.r)}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', r.x, r.y + 1);
  } else {
    ctx.fillStyle = r.hp < r.maxHp ? '#8a6a52' : '#6b4f3a';
    ctx.fill();
    ctx.strokeStyle = '#c9a37e';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Crack lines show remaining hit points on tough rocks.
    if (r.maxHp > 1) {
      ctx.strokeStyle = 'rgba(234,246,255,0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r.x - r.r * 0.4, r.y - r.r * 0.2);
      ctx.lineTo(r.x + r.r * 0.3, r.y + r.r * 0.35);
      ctx.stroke();
    }
  }
  ctx.textBaseline = 'alphabetic';
}

function drawWisp(ctx, w, time) {
  const pulse = 1 + Math.sin(time * 6 + w.phase) * 0.12;
  const r = WISP_RADIUS * pulse;
  const glow = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, r * 2.6);
  glow.addColorStop(0, 'rgba(199,125,255,0.55)');
  glow.addColorStop(1, 'rgba(199,125,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(w.x, w.y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9d5ff';
  ctx.beginPath();
  ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7b2fbe';
  ctx.beginPath();
  ctx.arc(w.x - r * 0.35, w.y - r * 0.15, r * 0.18, 0, Math.PI * 2);
  ctx.arc(w.x + r * 0.35, w.y - r * 0.15, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  // Hit-point pips under the wisp.
  ctx.fillStyle = '#c77dff';
  for (let i = 0; i < w.hp; i++) {
    ctx.fillRect(w.x - 10 + i * 11, w.y + r + 8, 8, 3);
  }
}

function drawShip(ctx, world) {
  const ship = world.ship;
  const blink = ship.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.tilt);
  if (blink) ctx.globalAlpha = 0.35;
  // Engine flame.
  const flame = 14 + Math.sin(world.time * 31) * 5;
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath();
  ctx.moveTo(-7, 14);
  ctx.lineTo(0, 14 + flame);
  ctx.lineTo(7, 14);
  ctx.closePath();
  ctx.fill();
  // Hull: a salvage dart in cyan steel.
  ctx.fillStyle = '#2ec5d3';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(13, 12);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a5f3fc';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(0, -8, 5, 0, Math.PI * 2);
  ctx.fill();
  // Wing lights.
  ctx.fillStyle = '#ff5d5d';
  ctx.fillRect(-14, 8, 3, 3);
  ctx.fillRect(11, 8, 3, 3);
  ctx.restore();
  // Muzzle flash on the nose.
  if (ship.muzzle > 0) {
    ctx.fillStyle = 'rgba(255, 240, 150, 0.95)';
    ctx.beginPath();
    ctx.moveTo(ship.x - 6, ship.y - 26);
    ctx.lineTo(ship.x, ship.y - 42);
    ctx.lineTo(ship.x + 6, ship.y - 26);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPowerup(ctx, p, time) {
  const bob = Math.sin(time * 5 + p.x) * 3;
  const y = p.y + bob;
  const glow = ctx.createRadialGradient(p.x, y, 2, p.x, y, POWERUP_RADIUS * 2.2);
  glow.addColorStop(0, 'rgba(125,249,255,0.5)');
  glow.addColorStop(1, 'rgba(125,249,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, y, POWERUP_RADIUS * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0e7490';
  ctx.beginPath();
  ctx.arc(p.x, y, POWERUP_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7df9ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e0faff';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('x3', p.x, y + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#070b1d');
  g.addColorStop(0.6, '#0a1030');
  g.addColorStop(1, '#120a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of world.nebulas) {
    const glow = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.r);
    glow.addColorStop(0, n.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(world.time * 2 + s.phase);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.textBaseline = 'alphabetic';
  // Lives, top-left: ship icons + count.
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 24, 34);
  for (let i = 0; i < SHIP_MAX_LIVES; i++) {
    const x = 84 + i * 30;
    const y = 28;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = i < world.lives ? '#2ec5d3' : 'rgba(120,130,150,0.4)';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, 7);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Score, top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillText('SCORE', VIEW_W / 2, 28);
  ctx.font = 'bold 40px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(world.score), VIEW_W / 2, 66);
  // Combo meter under the score.
  if (world.combo.mult >= 2) {
    ctx.font = 'bold 19px "Segoe UI", sans-serif';
    ctx.fillStyle = '#7df9ff';
    ctx.fillText(
      `COMBO x${world.combo.mult}  —  ${world.combo.streak} CHAIN`,
      VIEW_W / 2, 92,
    );
  }
  // Triple-shot timer under the score.
  const tripleLeft = world.ship.tripleUntil - world.time;
  if (tripleLeft > 0) {
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(
      `TRIPLE SHOT ${tripleLeft.toFixed(0)}s`,
      VIEW_W / 2, world.combo.mult >= 2 ? 116 : 92,
    );
  }

  // Wave + clear progress, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillText('WAVE', VIEW_W - 24, 28);
  ctx.font = 'bold 40px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(world.wave), VIEW_W - 24, 66);
  const frac = Math.min(1, world.kills / world.quota);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(VIEW_W - 184, 78, 160, 10);
  ctx.fillStyle = '#2ec5d3';
  ctx.fillRect(VIEW_W - 184, 78, 160 * frac, 10);
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`CLEAR ${world.kills}/${world.quota}`, VIEW_W - 24, 106);

  // Hit flash: the reason for the last lost life, centre screen.
  if (world.hitFlash.t > 0) {
    ctx.globalAlpha = Math.min(1, world.hitFlash.t);
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Segoe UI", sans-serif';
    ctx.fillStyle = '#ff5d5d';
    ctx.fillText(world.hitFlash.text, VIEW_W / 2, 300);
    ctx.globalAlpha = 1;
  }

  // Wave banner, centre screen.
  if (world.banner.t > 0) {
    ctx.globalAlpha = Math.min(1, world.banner.t);
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(world.banner.text, VIEW_W / 2, 330);
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.fillStyle = '#7df9ff';
    ctx.fillText(world.banner.sub, VIEW_W / 2, 362);
    ctx.globalAlpha = 1;
  }
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(4, 6, 18, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, world) {
  overlay(ctx, 0.45);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7df9ff';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.fillText('— A SALVAGE RUN IN THE VOID —', VIEW_W / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px "Segoe UI", sans-serif';
  ctx.fillText('NOVA SALVAGE', VIEW_W / 2, 322);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 24px "Segoe UI", sans-serif';
  ctx.fillText('Blast void-rocks. Hunt wisps. Dare the close kill.', VIEW_W / 2, 372);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '20px "Segoe UI", sans-serif';
  ctx.fillText('ARROWS / A D or MOUSE to fly   •   SPACE or CLICK to fire   •   P to pause', VIEW_W / 2, 430);
  ctx.fillText('Chain kills for COMBO up to x6  •  Gold rocks pay 150  •  Wisps drop TRIPLE SHOT', VIEW_W / 2, 462);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Segoe UI", sans-serif';
  ctx.fillText('PRESS SPACE OR CLICK TO START', VIEW_W / 2, 540);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = '#7df9ff';
    ctx.font = 'bold 18px "Segoe UI", sans-serif';
    ctx.fillText(`BEST SALVAGE ${world.best}`, VIEW_W / 2, 584);
  }
}

function drawPaused(ctx, world) {
  overlay(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px "Segoe UI", sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 380);
  ctx.fillStyle = '#7df9ff';
  ctx.font = '20px "Segoe UI", sans-serif';
  ctx.fillText('Press P to keep flying', VIEW_W / 2, 424);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.fillText(`SCORE ${world.score}   •   WAVE ${world.wave}`, VIEW_W / 2, 470);
}

function drawGameOver(ctx, world) {
  overlay(ctx, 0.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = 'bold 84px "Segoe UI", sans-serif';
  ctx.fillText('GAME OVER', VIEW_W / 2, 300);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 24px "Segoe UI", sans-serif';
  ctx.fillText(world.deathCause, VIEW_W / 2, 352);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 420);
  ctx.font = 'bold 64px "Segoe UI", sans-serif';
  ctx.fillText(String(world.finalScore), VIEW_W / 2, 486);
  ctx.fillStyle = '#7df9ff';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.fillText(`WAVE REACHED ${world.finalWave}   •   BEST ${world.best}`, VIEW_W / 2, 536);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", sans-serif';
  ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', VIEW_W / 2, 606);
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shakeT > 0) {
    const m = world.shakeMag * (world.shakeT / 0.35);
    ctx.translate((Math.sin(world.time * 91) * m) | 0, (Math.cos(world.time * 113) * m) | 0);
  }
  drawBackground(ctx, world);
  for (const p of world.powerups) drawPowerup(ctx, p, world.time);
  for (const r of world.rocks) drawRock(ctx, r);
  for (const w of world.wisps) drawWisp(ctx, w, world.time);
  // Bullets: bright salvage bolts.
  ctx.fillStyle = '#a5f3fc';
  for (const b of world.bullets) {
    ctx.fillRect(b.x - 2.5, b.y - 12, 5, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x - 1, b.y - 12, 2, 16);
    ctx.fillStyle = '#a5f3fc';
  }
  // The ship flies on title, play and pause; on game over it is wreckage,
  // so the screen shows only the explosion's fading particles.
  if (world.status !== 'over') drawShip(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();
  if (world.status !== 'title') drawHud(ctx, world);
  if (world.status === 'title') drawTitle(ctx, world);
  else if (world.status === 'paused') drawPaused(ctx, world);
  else if (world.status === 'over') drawGameOver(ctx, world);
  // Thin frame so the playfield reads at a glance.
  ctx.strokeStyle = 'rgba(125,249,255,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, VIEW_W - 2, VIEW_H - 2);
}
