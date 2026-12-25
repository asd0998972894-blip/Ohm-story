// All timing of the "Tee vs Red" episode in one place (pure data: used by wheel_split.js, fight.js, build_audio.py and check_log.mjs).
// Results come from the one real roll in episodes/2026-12-25_spin_battle_tee/roll.json.

// ---------------- part 1: the wheels. slot = index in WHEELS_V2[w].slots, land = where inside the slice it stops
export const ROUNDS = [
  { w: 0, red: { slot: 7, land: -0.4 }, ohm: { slot: 5, land: 0.45 } },   // Red: vampire (rare)  | Tee: werewolf
  { w: 1, red: { slot: 2, land: 0.3 },  ohm: { slot: 6, land: -0.4 } },   // Red: wind            | Tee: poison
  { w: 2, red: { slot: 3, land: 0.5 },  ohm: { slot: 2, land: -0.3 } },   // Red: shield          | Tee: sword
  { w: 3, red: { slot: 4, land: -0.4 }, ohm: { slot: 3, land: 0.5 } },    // Red: wolf            | Tee: frog
  { w: 4, red: { slot: 2, land: 0.2 },  ohm: { slot: 7, land: 0.2 } },    // Red: chair           | Tee: power bomb (pity: rare+ only)
];
export const W = {
  START: [6.4, 11.95, 18.95, 23.8, 31.2], STOP_R: [8.91, 14.2, 21.46, 26.34, 34.44], STOP_V: [10.71, 15.77, 23.05, 30.6, 38.81],
  SPLIT: [4.15, 4.55], PITY_SPIN: 35.5, PITY: 36.84, MERGE: 39.8, FIGHT: 40.65, DURATION: 41.7,
};

// ---------------- part 2: the fight, in the exact order of the real log
// h = moment it lands, by = who acts, k = kind, dmg / heal (Red's lifesteal) / crit / x (matchup) / res: 'block' | 'dodge'
export const ACTS = [
  { r: 1, h: 2.1, by: 'red', k: 'weapon', dmg: 14, crit: 1, heal: 3 }, { r: 1, h: 4.15, by: 'you', k: 'weapon', res: 'block' },
  { r: 2, h: 6.3, by: 'red', k: 'power', dmg: 24, x: 1.5, heal: 5 }, { r: 2, h: 8.2, by: 'red', k: 'pet', dmg: 14, heal: 3 },
  { r: 2, h: 10.7, by: 'you', k: 'power', res: 'dodge' }, { r: 2, h: 11.6, by: 'you', k: 'pet', dmg: 3 },
  { r: 3, h: 13.45, by: 'you', k: 'weapon', dmg: 8 }, { r: 3, h: 14.5, by: 'red', k: 'weapon', dmg: 10, heal: 2 },
  { r: 4, h: 16.2, by: 'you', k: 'power', dmg: 9 }, { r: 4, h: 17.0, by: 'you', k: 'pet', dmg: 3 },
  { r: 4, h: 19.4, by: 'red', k: 'power', dmg: 23, x: 1.5, heal: 5 }, { r: 4, h: 20.1, by: 'red', k: 'pet', dmg: 15, heal: 3 },
  { r: 5, h: 21.2, by: 'you', k: 'weapon', res: 'block' }, { r: 5, h: 21.95, by: 'red', k: 'weapon', dmg: 9, heal: 2 },
  { r: 6, h: 23.8, by: 'red', k: 'power', dmg: 28, x: 1.5, heal: 6 }, { r: 6, h: 24.6, by: 'red', k: 'pet', dmg: 14, heal: 3 },
  { r: 6, h: 27.5, by: 'you', k: 'ult', dmg: 32 },
  { r: 7, h: 31.3, by: 'red', k: 'weapon', dmg: 9, heal: 2 }, { r: 7, h: 32.1, by: 'you', k: 'weapon', dmg: 9 },
  { r: 8, h: 33.8, by: 'red', k: 'power', dmg: 26, x: 1.5, heal: 5 }, { r: 8, h: 34.6, by: 'red', k: 'pet', dmg: 13, heal: 3 },
  { r: 8, h: 38.6, by: 'you', k: 'power', dmg: 14 }, { r: 8, h: 39.2, by: 'you', k: 'pet', dmg: 6 },
  { r: 9, h: 39.95, by: 'you', k: 'weapon', dmg: 13 }, { r: 9, h: 41.35, by: 'red', k: 'weapon', dmg: 15, crit: 1, heal: 3 },
  { r: 10, h: 43.5, by: 'you', k: 'power', dmg: 16 }, { r: 10, h: 44.3, by: 'you', k: 'pet', dmg: 7 },
  { r: 10, h: 47.4, by: 'red', k: 'power', dmg: 29, x: 1.5, heal: 6 },
];
export const ROUND_AT = [0.2, 5.0, 12.15, 15.1, 20.6, 22.5, 30.6, 32.65, 39.5, 41.9];
export const MAX = { red: 230, you: 230 };
export const T = { charge: 26.0, throwB: 27.15, boom: 27.5, reveal: 29.6, rage: 36.6, giant: 45.9, ko: 47.4, koFall: 48.55, win: 48.9,
  card: 50.1, unused: 52.95, end: 54.3, you: 57.3, follow: 58.65, make: 59.7, DURATION: 61.8 };
