// NOVA SALVAGE — the simulation. Pure logic, no DOM, no wall clock, no
// unseeded randomness: fixed 1/60 s steps driven by the world's own
// rngState. The same seed + the same scripted input always rebuild the
// same world, bit for bit.

import {
  VIEW_W, VIEW_H, SHIP_Y, SHIP_RADIUS, SHIP_SPEED, SHIP_ACCEL,
  SHIP_MAX_LIVES, BULLET_SPEED, BULLET_RADIUS, FIRE_INTERVAL,
  TRIPLE_SHOT_SECONDS, ROCK_MIN_RADIUS, ROCK_MAX_RADIUS,
  ROCK_BASE_SPEED, ROCK_SPEED_PER_WAVE, GOLD_ROCK_SCORE, GOLD_ROCK_CHANCE,
  WISP_RADIUS, WISP_HP, WISP_SCORE, WISP_MIN_WAVE, WISP_TRIPLE_DROP_CHANCE,
  ROCK_SCORE_SMALL, ROCK_SCORE_MEDIUM, ROCK_SCORE_LARGE,
  COMBO_WINDOW_SECONDS, COMBO_KILLS_PER_STEP, COMBO_MAX_MULT,
  DARING_RANGE, DARING_BONUS_RATE, WAVE_BASE_QUOTA, WAVE_QUOTA_PER_WAVE,
  WAVE_CLEAR_BONUS_PER_WAVE, SPAWN_INTERVAL_START, SPAWN_INTERVAL_MIN,
  SPAWN_INTERVAL_PER_WAVE, INVULN_SECONDS, POWERUP_FALL_SPEED,
  POWERUP_RADIUS, SKY_SEED, WAVE_SEED_BASE,
} from './config.js';
import { rand, randInt, chance } from './random.js';
import { spawnExplosion, spawnSparks, addText, updateParticles } from './particles.js';

function makeSky() {
  const scratch = { rngState: SKY_SEED };
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: rand(scratch, 0, VIEW_W),
      y: rand(scratch, 0, VIEW_H),
      r: rand(scratch, 0.6, 2.2),
      phase: rand(scratch, 0, Math.PI * 2),
    });
  }
  const nebulas = [];
  const nebColors = ['#1b2a6b', '#4b1e5e', '#0e3a4a', '#5e1e2e'];
  for (let i = 0; i < 5; i++) {
    nebulas.push({
      x: rand(scratch, 0, VIEW_W),
      y: rand(scratch, 0, VIEW_H),
      r: rand(scratch, 180, 340),
      color: nebColors[i % nebColors.length],
    });
  }
  return { stars, nebulas };
}

export function createWorld(seed) {
  const sky = makeSky();
  const world = {
    seed,
    rngState: seed,
    status: 'title',
    time: 0,
    tick: 0,
    score: 0,
    best: 0,
    lives: SHIP_MAX_LIVES,
    wave: 1,
    kills: 0,
    quota: WAVE_BASE_QUOTA + WAVE_QUOTA_PER_WAVE,
    spawnT: 0.6,
    spawnPause: 0,
    ambientT: 0,
    ship: {
      x: VIEW_W / 2, y: SHIP_Y, vx: 0, tilt: 0,
      fireCd: 0, tripleUntil: 0, invuln: 0, muzzle: 0,
    },
    bullets: [],
    rocks: [],
    wisps: [],
    powerups: [],
    particles: [],
    texts: [],
    events: [],
    stars: sky.stars,
    nebulas: sky.nebulas,
    combo: { streak: 0, timer: 0, mult: 1 },
    banner: { text: 'NOVA SALVAGE', sub: 'PRESS SPACE OR CLICK TO FLY', t: 0 },
    hitFlash: { text: '', t: 0 },
    shakeT: 0,
    shakeMag: 0,
    deathCause: '',
    finalScore: 0,
    finalWave: 0,
  };
  return world;
}

export function resetPlay(world) {
  world.status = 'play';
  world.time = 0;
  world.tick = 0;
  world.score = 0;
  world.lives = SHIP_MAX_LIVES;
  world.wave = 1;
  world.kills = 0;
  world.quota = WAVE_BASE_QUOTA + WAVE_QUOTA_PER_WAVE;
  world.spawnT = 0.6;
  world.spawnPause = 0;
  world.ship.x = VIEW_W / 2;
  world.ship.vx = 0;
  world.ship.tilt = 0;
  world.ship.fireCd = 0;
  world.ship.tripleUntil = 0;
  world.ship.invuln = 0;
  world.ship.muzzle = 0;
  world.bullets = [];
  world.rocks = [];
  world.wisps = [];
  world.powerups = [];
  world.particles = [];
  world.texts = [];
  world.events = [];
  world.combo = { streak: 0, timer: 0, mult: 1 };
  world.banner = { text: 'WAVE 1', sub: `CLEAR ${world.quota} SALVAGE`, t: 2.2 };
  world.hitFlash = { text: '', t: 0 };
  world.shakeT = 0;
  world.shakeMag = 0;
  world.deathCause = '';
  world.finalScore = 0;
  world.finalWave = 0;
}

function rockScore(r) {
  if (r.gold) return GOLD_ROCK_SCORE;
  if (r.r <= 19) return ROCK_SCORE_SMALL;
  if (r.r <= 26) return ROCK_SCORE_MEDIUM;
  return ROCK_SCORE_LARGE;
}

function awardKill(world, base, x, y) {
  const combo = world.combo;
  const prevMult = combo.mult;
  combo.streak += 1;
  combo.timer = COMBO_WINDOW_SECONDS;
  combo.mult = Math.min(COMBO_MAX_MULT, 1 + Math.floor(combo.streak / COMBO_KILLS_PER_STEP));
  const dx = x - world.ship.x;
  const dy = y - world.ship.y;
  const daring = Math.sqrt(dx * dx + dy * dy) < DARING_RANGE;
  let points = base * combo.mult;
  if (daring) points += Math.round(base * combo.mult * DARING_BONUS_RATE);
  world.score += points;
  world.kills += 1;
  addText(
    world, x, y - 10,
    daring ? `+${points} DARING!` : `+${points}`,
    daring ? '#ffd94a' : '#eaf6ff',
    daring ? 22 : 18,
  );
  // Announce the combo only when the multiplier itself steps up, so the
  // screen never fills with a repeated label on every kill.
  if (combo.mult > prevMult) {
    addText(world, world.ship.x, world.ship.y - 44, `COMBO x${combo.mult}`, '#7df9ff', 20);
  }
  return points;
}

export function spawnRock(world, x, y) {
  const roll = rand(world, 0, 1);
  let r;
  if (roll < 0.55) r = rand(world, ROCK_MIN_RADIUS, 19);
  else if (roll < 0.85) r = rand(world, 20, 26);
  else r = rand(world, 27, ROCK_MAX_RADIUS);
  const gold = chance(world, GOLD_ROCK_CHANCE);
  if (gold) r = 16;
  const verts = [];
  for (let i = 0; i < 9; i++) verts.push(rand(world, 0.72, 1.18));
  const rock = {
    x: x !== undefined ? x : rand(world, 30, VIEW_W - 30),
    y: y !== undefined ? y : -40,
    vx: rand(world, -30, 30),
    vy: ROCK_BASE_SPEED + world.wave * ROCK_SPEED_PER_WAVE + rand(world, 0, 60),
    r,
    hp: gold ? 1 : (r <= 19 ? 1 : (r <= 26 ? 2 : 3)),
    maxHp: gold ? 1 : (r <= 19 ? 1 : (r <= 26 ? 2 : 3)),
    gold,
    rot: rand(world, 0, Math.PI * 2),
    vr: rand(world, -1.2, 1.2),
    verts,
  };
  world.rocks.push(rock);
  return rock;
}

export function spawnWisp(world, x, y) {
  const wisp = {
    x: x !== undefined ? x : rand(world, 60, VIEW_W - 60),
    y: y !== undefined ? y : -30,
    baseX: x !== undefined ? x : 0,
    phase: rand(world, 0, Math.PI * 2),
    amp: rand(world, 60, 140),
    speed: 55 + world.wave * 6 + rand(world, 0, 25),
    hp: WISP_HP,
    t: 0,
  };
  if (x === undefined) wisp.baseX = wisp.x;
  world.wisps.push(wisp);
  return wisp;
}

function spawnPowerup(world, x, y) {
  world.powerups.push({ x, y, kind: 'triple', vy: POWERUP_FALL_SPEED });
}

function fireBullets(world) {
  const ship = world.ship;
  const triple = world.time < ship.tripleUntil;
  const spreads = triple ? [-150, 0, 150] : [0];
  for (const vx of spreads) {
    world.bullets.push({ x: ship.x, y: ship.y - 24, vx, vy: -BULLET_SPEED });
  }
  ship.muzzle = 0.06;
  world.events.push('shoot');
}

function killRock(world, rock, index) {
  world.rocks.splice(index, 1);
  const color = rock.gold ? '#ffd94a' : '#c9a37e';
  spawnExplosion(world, rock.x, rock.y, color, rock.gold ? 26 : 16, 260);
  awardKill(world, rockScore(rock), rock.x, rock.y);
  world.events.push('rock');
}

function killWisp(world, wisp, index) {
  world.wisps.splice(index, 1);
  spawnExplosion(world, wisp.x, wisp.y, '#c77dff', 22, 300);
  awardKill(world, WISP_SCORE, wisp.x, wisp.y);
  world.events.push('wisp');
  if (chance(world, WISP_TRIPLE_DROP_CHANCE)) {
    spawnPowerup(world, wisp.x, wisp.y);
  }
}

function clearWave(world) {
  const bonus = WAVE_CLEAR_BONUS_PER_WAVE * world.wave;
  world.score += bonus;
  world.events.push('clear');
  world.banner = {
    text: `WAVE ${world.wave} CLEAR!`,
    sub: `SALVAGE BONUS +${bonus}`,
    t: 2.4,
  };
  world.wave += 1;
  world.kills = 0;
  world.quota = WAVE_BASE_QUOTA + world.wave * WAVE_QUOTA_PER_WAVE;
  world.spawnPause = 1.6;
  world.spawnT = 0.8;
}

function damageShip(world, kind) {
  const ship = world.ship;
  if (ship.invuln > 0 || world.status !== 'play') return;
  world.lives -= 1;
  spawnExplosion(world, ship.x, ship.y, '#ff5d5d', 34, 380);
  world.events.push('ship');
  world.hitFlash = {
    text: kind === 'rock' ? 'ROCK HIT!' : 'WISP HIT!',
    t: 1.4,
  };
  world.deathCause = kind === 'rock'
    ? 'Taken down by a void-rock.'
    : 'Taken down by a wisp.';
  // Blast nearby rocks clear so the respawn is fair.
  for (let i = world.rocks.length - 1; i >= 0; i--) {
    const r = world.rocks[i];
    const dx = r.x - ship.x;
    const dy = r.y - ship.y;
    if (Math.sqrt(dx * dx + dy * dy) < 260) {
      spawnExplosion(world, r.x, r.y, '#c9a37e', 8, 180);
      world.rocks.splice(i, 1);
    }
  }
  for (let i = world.wisps.length - 1; i >= 0; i--) {
    const w = world.wisps[i];
    const dx = w.x - ship.x;
    const dy = w.y - ship.y;
    if (Math.sqrt(dx * dx + dy * dy) < 260) {
      spawnExplosion(world, w.x, w.y, '#c77dff', 8, 180);
      world.wisps.splice(i, 1);
    }
  }
  if (world.lives <= 0) {
    world.status = 'over';
    world.finalScore = world.score;
    world.finalWave = world.wave;
    if (world.score > world.best) world.best = world.score;
    world.events.push('over');
    return;
  }
  ship.invuln = INVULN_SECONDS;
  ship.x = VIEW_W / 2;
  ship.vx = 0;
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function stepPlay(world, input, dt) {
  const ship = world.ship;

  // --- steering: keyboard accelerates, mouse steers to a point ---
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const prevX = ship.x;
  if (dir !== 0) {
    ship.vx += dir * SHIP_ACCEL * dt;
    ship.vx = Math.max(-SHIP_SPEED, Math.min(SHIP_SPEED, ship.vx));
    ship.x += ship.vx * dt;
  } else if (input.mouseX !== null && input.mouseX !== undefined) {
    const target = Math.max(28, Math.min(VIEW_W - 28, input.mouseX));
    const step = SHIP_SPEED * 1.6 * dt;
    ship.x += Math.max(-step, Math.min(step, target - ship.x));
    ship.vx = (ship.x - prevX) / dt;
  } else {
    ship.vx *= Math.max(0, 1 - 8 * dt);
    ship.x += ship.vx * dt;
  }
  ship.x = Math.max(24, Math.min(VIEW_W - 24, ship.x));
  ship.tilt += (Math.max(-1, Math.min(1, ship.vx / SHIP_SPEED)) * 0.38 - ship.tilt) * Math.min(1, 14 * dt);
  if (ship.fireCd > 0) ship.fireCd -= dt;
  if (ship.invuln > 0) ship.invuln -= dt;
  if (ship.muzzle > 0) ship.muzzle -= dt;

  // --- firing ---
  if (input.fire && ship.fireCd <= 0) {
    fireBullets(world);
    ship.fireCd = FIRE_INTERVAL;
  }

  // --- spawning ---
  if (world.spawnPause > 0) {
    world.spawnPause -= dt;
  } else {
    world.spawnT -= dt;
    if (world.spawnT <= 0) {
      const maxRocks = 12 + world.wave;
      if (world.rocks.length < maxRocks) {
        if (world.wave >= WISP_MIN_WAVE && chance(world, 0.25)) spawnWisp(world);
        else spawnRock(world);
      }
      const interval = Math.max(
        SPAWN_INTERVAL_MIN,
        SPAWN_INTERVAL_START - (world.wave - 1) * SPAWN_INTERVAL_PER_WAVE,
      );
      world.spawnT = interval * rand(world, 0.75, 1.25);
    }
  }

  // --- bullets ---
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -24 || b.x < -24 || b.x > VIEW_W + 24) world.bullets.splice(i, 1);
  }

  // --- rocks ---
  for (let i = world.rocks.length - 1; i >= 0; i--) {
    const r = world.rocks[i];
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.rot += r.vr * dt;
    if (r.y - r.r > VIEW_H + 40) world.rocks.splice(i, 1);
  }

  // --- wisps: sine drift downward ---
  for (let i = world.wisps.length - 1; i >= 0; i--) {
    const w = world.wisps[i];
    w.t += dt;
    w.y += w.speed * dt;
    w.x = w.baseX + Math.sin(w.t * 2.2 + w.phase) * w.amp;
    if (w.y - WISP_RADIUS > VIEW_H + 40) world.wisps.splice(i, 1);
  }

  // --- power-ups ---
  for (let i = world.powerups.length - 1; i >= 0; i--) {
    const p = world.powerups[i];
    p.y += p.vy * dt;
    if (p.y > VIEW_H + 30) world.powerups.splice(i, 1);
  }

  // --- bullet vs rock / wisp ---
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    let consumed = false;
    for (let j = world.rocks.length - 1; j >= 0; j--) {
      const r = world.rocks[j];
      const rr = r.r + BULLET_RADIUS;
      if (dist2(b.x, b.y, r.x, r.y) < rr * rr) {
        r.hp -= 1;
        spawnSparks(world, b.x, b.y, '#ffd94a', 5);
        world.bullets.splice(i, 1);
        consumed = true;
        if (r.hp <= 0) killRock(world, r, j);
        break;
      }
    }
    if (consumed) continue;
    for (let j = world.wisps.length - 1; j >= 0; j--) {
      const w = world.wisps[j];
      const rr = WISP_RADIUS + BULLET_RADIUS;
      if (dist2(b.x, b.y, w.x, w.y) < rr * rr) {
        w.hp -= 1;
        spawnSparks(world, b.x, b.y, '#c77dff', 5);
        world.bullets.splice(i, 1);
        if (w.hp <= 0) killWisp(world, w, j);
        break;
      }
    }
  }

  // --- ship vs rock / wisp / power-up ---
  if (ship.invuln <= 0) {
    for (const r of world.rocks) {
      const rr = r.r + SHIP_RADIUS * 0.85;
      if (dist2(ship.x, ship.y, r.x, r.y) < rr * rr) {
        damageShip(world, 'rock');
        break;
      }
    }
    if (world.status === 'play') {
      for (const w of world.wisps) {
        const rr = WISP_RADIUS + SHIP_RADIUS * 0.85;
        if (dist2(ship.x, ship.y, w.x, w.y) < rr * rr) {
          damageShip(world, 'wisp');
          break;
        }
      }
    }
  }
  if (world.status === 'play') {
    for (let i = world.powerups.length - 1; i >= 0; i--) {
      const p = world.powerups[i];
      const rr = POWERUP_RADIUS + SHIP_RADIUS;
      if (dist2(ship.x, ship.y, p.x, p.y) < rr * rr) {
        world.powerups.splice(i, 1);
        ship.tripleUntil = world.time + TRIPLE_SHOT_SECONDS;
        addText(world, ship.x, ship.y - 40, 'TRIPLE SHOT!', '#7df9ff', 24);
        world.events.push('power');
      }
    }
  }

  // --- combo decay ---
  if (world.combo.timer > 0) {
    world.combo.timer -= dt;
    if (world.combo.timer <= 0) {
      world.combo.streak = 0;
      world.combo.mult = 1;
    }
  }

  // --- wave clear ---
  if (world.status === 'play' && world.kills >= world.quota) {
    clearWave(world);
  }

  if (world.banner.t > 0) world.banner.t -= dt;
  if (world.hitFlash.t > 0) world.hitFlash.t -= dt;
  updateParticles(world, dt);
}

function stepTitle(world, dt) {
  world.ambientT -= dt;
  if (world.ambientT <= 0 && world.rocks.length < 9) {
    spawnRock(world);
    world.ambientT = rand(world, 0.5, 1.1);
  }
  for (let i = world.rocks.length - 1; i >= 0; i--) {
    const r = world.rocks[i];
    r.x += r.vx * dt;
    r.y += r.vy * 0.55 * dt;
    r.rot += r.vr * dt;
    if (r.y - r.r > VIEW_H + 40) world.rocks.splice(i, 1);
  }
  updateParticles(world, dt);
}

/** Advance the world one fixed step. Input is ignored outside play. */
export function stepWorld(world, input, dt) {
  world.time += dt;
  world.tick += 1;
  if (world.status === 'play') stepPlay(world, input, dt);
  else if (world.status === 'title') stepTitle(world, dt);
  else updateParticles(world, dt);
}

/** Stage a finished game for the game-over screen (screenshots, tests). */
export function forceGameOver(world, score, wave, cause) {
  world.status = 'over';
  world.score = score;
  world.finalScore = score;
  world.finalWave = wave;
  world.wave = wave;
  world.lives = 0;
  world.deathCause = cause;
  // A stale wave banner must never print through the game-over screen.
  world.banner = { text: '', sub: '', t: 0 };
  world.hitFlash = { text: '', t: 0 };
  if (score > world.best) world.best = score;
}
