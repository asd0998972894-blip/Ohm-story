// When everything happens in the fight shot (seconds from its start). Used by fight.js and by audio/build_audio.py.
// AT = the moment each hit of the REAL battle log lands, in log order (hits and blocks only; heals follow 0.4 s later).
export const AT = [
  1.24, 3.62,                       // R1: sword, shield bash (crit)
  5.15, 6.9, 8.2, 9.4,              // R2: lightning x1.5, wolf, water, eagle (crit)
  11.42, 12.28,                     // R3: sword, shield bash (crit)
  14.36, 15.5, 16.25, 17.0,         // R4: lightning crit x1.5, wolf, water, eagle
  17.85, 18.66,                     // R5: sword, shield bash (crit)
  20.05, 20.72, 24.3,               // R6: lightning x1.5, wolf, Red's ultimate
  26.75, 29.0,                      // R7: สปาย's ultimate, shield bash
  33.75, 35.0, 35.75, 36.5,         // R8: lightning BLOCKED, wolf, water, eagle (crit)
  37.7, 38.5,                       // R9: sword, shield bash (crit) -> 9 HP left
  43.65,                            // R10: lightning x1.5 -> KO
];
export const ROUND_AT = [0, 4.5, 10.85, 13.2, 17.3, 19.5, 25.3, 29.7, 37.1, 41.5];
export const HEAL_DELAY = 0.42;
export const T = { kneel: 21.05, ultR: 22.35, apex: 23.5, slam: 24.3, charge: 25.5, throwB: 26.4, boom: 26.75, rise: 28.0, rage: 30.6, block: 33.75, gather: 41.7, strike: 43.55, ko: 44.35, land: 45.45, win: 46.4, end: 48.7, you: 51.9, follow: 53.4, tagline: 54.35 };
export const DURATION = 56.4;
