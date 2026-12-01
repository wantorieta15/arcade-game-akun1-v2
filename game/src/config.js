// NOVA SALVAGE — tuning constants. One place owns every number the
// simulation uses, so balancing never means hunting through logic.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const SHIP_Y = 712;
export const SHIP_RADIUS = 16;
export const SHIP_SPEED = 540;
export const SHIP_ACCEL = 4200;
export const SHIP_MAX_LIVES = 3;

export const BULLET_SPEED = 780;
export const BULLET_RADIUS = 4;
export const FIRE_INTERVAL = 0.16;
export const TRIPLE_SHOT_SECONDS = 12;

export const ROCK_MIN_RADIUS = 14;
export const ROCK_MAX_RADIUS = 34;
export const ROCK_BASE_SPEED = 70;
export const ROCK_SPEED_PER_WAVE = 14;
export const ROCK_HP_SMALL = 1;
export const ROCK_HP_LARGE = 3;
export const GOLD_ROCK_SCORE = 150;
export const GOLD_ROCK_CHANCE = 0.07;

export const WISP_RADIUS = 15;
export const WISP_HP = 2;
export const WISP_SCORE = 80;
export const WISP_MIN_WAVE = 2;
export const WISP_TRIPLE_DROP_CHANCE = 0.4;

export const ROCK_SCORE_SMALL = 25;
export const ROCK_SCORE_MEDIUM = 40;
export const ROCK_SCORE_LARGE = 60;

export const COMBO_WINDOW_SECONDS = 2.5;
export const COMBO_KILLS_PER_STEP = 3;
export const COMBO_MAX_MULT = 6;

export const DARING_RANGE = 175;
export const DARING_BONUS_RATE = 0.5;

export const WAVE_BASE_QUOTA = 6;
export const WAVE_QUOTA_PER_WAVE = 4;
export const WAVE_CLEAR_BONUS_PER_WAVE = 100;
export const SPAWN_INTERVAL_START = 0.9;
export const SPAWN_INTERVAL_MIN = 0.3;
export const SPAWN_INTERVAL_PER_WAVE = 0.06;

export const INVULN_SECONDS = 2.0;
export const SHAKE_SECONDS = 0.35;
export const FIXED_DT = 1 / 60;

export const POWERUP_FALL_SPEED = 95;
export const POWERUP_RADIUS = 15;

// Fixed seeds: the same seed always deals the same sky, the same waves.
export const SKY_SEED = 20261201;
export const WAVE_SEED_BASE = 977;
