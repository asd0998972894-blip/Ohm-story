// EP3 (viewer "ชีวา" vs Red): every time and result used by the shots, the sound (audio/build_audio.py) and check_log.mjs.
// Results are the one real roll in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 58956d9d...); only the timing is chosen here.

// ---------------- wheels: slot = index in WHEELS_V2[w].slots; land = where inside the slice it stops
export const ROUNDS = [
  { w: 0, red: { slot: 4, land: -0.4 }, you: { slot: 4, land: 0.5 } },    // robot        | robot
  { w: 1, red: { slot: 1, land: 0.3 }, you: { slot: 5, land: -0.5 } },    // water        | lightning
  { w: 2, red: { slot: 5, land: 0.4 }, you: { slot: 6, land: -0.3 } },    // giant hammer | spear
  { w: 3, red: { slot: 3, land: -0.4 }, you: { slot: 3, land: 0.6 } },    // frog         | frog
  { w: 4, red: { slot: 7, land: 0.1 }, you: { slot: 7, land: 0.2 } },     // power bomb   | power bomb (both guaranteed)
];
export const W = {
  START: [9.9, 14.75, 22.3, 27.1, 33.0], STOP_R: [11.95, 17.05, 24.25, 29.58, 39.0], STOP_V: [14.0, 18.56, 26.38, 32.4, 41.15],
  RELEASE: 0.6, PITY_SPIN: 35.35, PITY: 36.89, SPLIT_IN: [4.35, 4.75], BONUS: 6.7, TWINS: 42.15, MERGE: 44.15, FIGHT: 45.0, DUR: 46.05,
};

// ---------------- fight
export const T = {
  spear1: 2.9, ham1: 3.85, bolt1: 6.75, zap1: 7.05, frogY1: 10.35, water1: 11.65, wet1: 12.0, frogR1: 15.2, duel1: 16.15, duel2: 16.95,
  spear2: 18.2, ham2: 19.1, bolt2: 21.05, zap2: 21.35, frogY2: 23.4, water2: 23.95, wet2: 24.25, frogR2: 24.95, spear3: 26.0,
  chargeR: 27.9, throwR: 30.3, boomR: 30.85, reveal: 32.75, bolt3: 34.8, zap3: 35.15, frogY3: 36.35, water3: 36.75, wet3: 37.05, frogR3: 37.65,
  chargeY: 40.2, throwY: 42.45, ko: 42.95, koFall: 44.0, win: 44.6, card: 45.9, card2: 47.2, end: 48.75, you: 51.85, follow: 53.2, make: 54.25, dur: 56.3,
};
export const MAX = { red: 250, you: 250 };
export const ROUND_AT = [0.2, 5.6, 17.5, 20.5, 25.4, 33.85, 39.6];
// [time, who gets it, amount, kind] in the exact order of the log
export const EVENTS = [
  [T.spear1, 'red', -15, 'weapon'], [T.ham1, 'you', -16, 'weapon'],
  [T.zap1, 'red', -53, 'bolt'], [T.frogY1, 'red', -3, 'pet'], [T.wet1, 'you', -25, 'water'], [T.frogR1, 'you', -3, 'pet'],
  [T.spear2, 'red', -16, 'weapon'], [T.ham2, 'you', -13, 'weapon'],
  [T.zap2, 'red', -44, 'bolt'], [T.frogY2, 'red', -3, 'pet'], [T.wet2, 'you', -22, 'water'], [T.frogR2, 'you', -2, 'pet'],
  [T.spear3, 'red', -18, 'weapon'], [T.boomR, 'you', -51, 'ultR'],
  [T.zap3, 'red', -52, 'bolt'], [T.frogY3, 'red', -3, 'pet'], [T.wet3, 'you', -21, 'water'], [T.frogR3, 'you', -2, 'pet'],
  [T.ko, 'red', -82, 'ultY'],
];
