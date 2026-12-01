// NOVA SALVAGE — seeded randomness (mulberry32). The simulation never
// touches Math.random, Date.now or performance.now: every random draw goes
// through the world's rngState, so a run is replayable bit for bit.
//
// The state is one plain number kept on the world object, which keeps the
// whole world JSON-serialisable for determinism checks.

/** Advance a mulberry32 state once; returns [value in [0,1), nextState]. */
export function nextRand(state) {
  let s = (state + 0x6d2b79f5) | 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, s];
}

/** Draw a float in [min, max) from world.rngState, advancing it. */
export function rand(world, min, max) {
  const [v, s] = nextRand(world.rngState);
  world.rngState = s;
  return min + v * (max - min);
}

/** Draw an integer in [min, max] from world.rngState, advancing it. */
export function randInt(world, min, max) {
  return Math.floor(rand(world, min, max + 1));
}

/** True with probability p, drawn from world.rngState. */
export function chance(world, p) {
  return rand(world, 0, 1) < p;
}

/** Pick one element of arr, drawn from world.rngState. */
export function pick(world, arr) {
  return arr[randInt(world, 0, arr.length - 1)];
}
