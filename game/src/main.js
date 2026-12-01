// NOVA SALVAGE — boot and frame loop. The loop only paces: every
// simulation step is a fixed 1/60 s, and the world never reads the clock.
// ?scene=title|play|action|over stages a fixed seeded state for screenshots.

import { VIEW_W, VIEW_H, FIXED_DT, WAVE_SEED_BASE } from './config.js';
import { createWorld, resetPlay, stepWorld, spawnRock, spawnWisp, forceGameOver } from './world.js';
import { createInput, readInput } from './input.js';
import { drawWorld } from './render.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const audio = createAudio();
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const scene = params.get('scene') || 'title';

const world = createWorld(WAVE_SEED_BASE + 1337);

function drainEvents() {
  for (const e of world.events) {
    if (e === 'shoot') audio.shoot();
    else if (e === 'rock') audio.rockHit();
    else if (e === 'wisp') audio.wispHit();
    else if (e === 'ship') audio.shipHit();
    else if (e === 'power') audio.power();
    else if (e === 'clear') audio.waveClear();
    else if (e === 'over') audio.gameOver();
  }
  world.events.length = 0;
}

/** Stage one fixed seeded state per screenshot scene. */
function stageScene(name) {
  if (name === 'play') {
    resetPlay(world);
    // Wave 1, mid-action: a few rocks already falling, ship firing.
    spawnRock(world, 300, 180);
    spawnRock(world, 640, 120);
    spawnRock(world, 940, 240);
    spawnRock(world, 520, 60);
    for (let i = 0; i < 30; i++) stepWorld(world, { left: false, right: false, fire: true, mouseX: null }, FIXED_DT);
    world.banner = { text: 'WAVE 1', sub: `CLEAR ${world.quota} SALVAGE`, t: 1.2 };
  } else if (name === 'action') {
    resetPlay(world);
    world.wave = 3;
    world.quota = 20;
    world.kills = 11;
    world.score = 2840;
    world.combo = { streak: 8, timer: 2.1, mult: 3 };
    world.ship.tripleUntil = world.time + 9;
    world.ship.x = 560;
    spawnRock(world, 420, 200);
    spawnRock(world, 640, 140);
    spawnRock(world, 860, 260);
    spawnRock(world, 220, 320);
    spawnRock(world, 1060, 180);
    const gold = spawnRock(world, 760, 90);
    gold.gold = true;
    gold.r = 16;
    gold.hp = 1;
    gold.maxHp = 1;
    spawnWisp(world, 480, 150);
    spawnWisp(world, 900, 110);
    for (let i = 0; i < 45; i++) stepWorld(world, { left: false, right: true, fire: true, mouseX: null }, FIXED_DT);
    world.banner = { text: 'WAVE 3', sub: 'WISPS INBOUND — CLEAR 20 SALVAGE', t: 1.4 };
  } else if (name === 'over') {
    resetPlay(world);
    world.score = 3420;
    spawnRock(world, 300, 200);
    spawnRock(world, 900, 140);
    for (let i = 0; i < 20; i++) stepWorld(world, { left: false, right: false, fire: false, mouseX: null }, FIXED_DT);
    forceGameOver(world, 3420, 3, 'Taken down by a void-rock.');
  }
  // 'title' needs no staging: the world opens on it.
}

stageScene(scene);
drawWorld(ctx, world);

let last = performance.now();
let acc = 0;

function frame(now) {
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25;
  acc += elapsed;
  const snapshot = readInput(input);
  audio.unlock();

  if (world.status === 'title' && snapshot.anyPressed) {
    resetPlay(world);
  } else if (world.status === 'over' && snapshot.restartPressed) {
    resetPlay(world);
  } else if (world.status === 'play' && snapshot.pausePressed) {
    world.status = 'paused';
  } else if (world.status === 'paused' && snapshot.pausePressed) {
    world.status = 'play';
  }

  let steps = 0;
  while (acc >= FIXED_DT && steps < 5) {
    stepWorld(world, snapshot, FIXED_DT);
    acc -= FIXED_DT;
    steps += 1;
  }
  if (steps === 5) acc = 0;
  drainEvents();
  drawWorld(ctx, world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Debug hook for scripted play-tests: window.__nova.world is the live world.
window.__nova = { world, resetPlay, stepWorld };
