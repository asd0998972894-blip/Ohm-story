/* Stickman Battle EP2 choreography, shared copy for the 3D version (battle3d.html).
 * Copied from battle.html (tracks, value tracks, hit-stops, impacts, flashes). Beat times also match audio/build_audio.py.
 * Load after stickman.js, effects.js, motion.js, rig.js. Defines globals used by battle3d.html.
 */
'use strict';
const S = Stickman, M = StickMotion, R = StickRig, { ease, lerp, clamp, sampleValue } = S;
const PC = '#A020F0', CC = '#00E5FF';
// ======================================================================== fighter tracks (StickRig: flowing curves, rubbery limbs, flips)
const FL = [13.65, 13.8, 13.95, 14.1, 14.25, 14.4, 14.55, 14.7]; // CYAN flurry hits
const FLP = ['jab', 'cross', 'hook', 'cross', 'jab', 'elbow', 'hook', 'cross'];
const KP = [ // PURPLE, left, faces right (never turns). rot < 0 = back-flip (knocked away from CYAN)
  { t: 0, pose: 'powerup', x: -420, facing: 1 }, { t: 0.82, pose: 'windUp' }, { t: 0.95, pose: 'roar', ease: 'quick' }, { t: 2.6, pose: 'powerup' },
  { t: 3.9, pose: 'crouch' }, { t: 5.3, pose: 'hurtBend' }, { t: 5.8, pose: 'fightIdle' }, { t: 6.12, pose: 'bigWind' },
  { t: 6.3, pose: 'roar', ease: 'quick' }, { t: 7.3, pose: 'roar' }, { t: 7.8, pose: 'beckon' }, { t: 8.3, pose: 'fightIdle' },
  { t: 12.2, pose: 'fightIdle' }, { t: 12.9, pose: 'lowGuard', x: -330 },
  { t: 13.28, pose: 'blockHigh', x: -340, ease: 'quick' }, { t: 13.5, pose: 'blockHigh', x: -385 },
  ...FL.map((tk, k) => ({ t: tk - 0.01, pose: k % 2 ? 'parry' : 'blockHigh', x: -385 - 8 * k, ease: 'quick' })),
  { t: 14.82, pose: 'landCrouch', x: -450 }, { t: 15.05, pose: 'sideKick', x: -400, air: 50, ease: 'quick' }, { t: 15.18, pose: 'sideKick', x: -398, air: 40 },
  { t: 15.32, pose: 'landCrouch', x: -410, air: 0 }, { t: 15.6, pose: 'fightIdle', x: -420 },
  { t: 15.8, pose: 'fightIdle', x: -420 }, { t: 16.3, pose: 'lowGuard', x: -110, gait: 'run', ease: 'linear' },
  { t: 16.38, pose: 'windUp', x: -110 }, { t: 16.5, pose: 'jab', x: -70, ease: 'quick' }, { t: 16.6, pose: 'jab', x: -72 },
  { t: 16.75, pose: 'fightIdle', x: -100 }, { t: 16.82, pose: 'windUp', x: -100 }, { t: 16.9, pose: 'cross', x: -50, ease: 'quick' },
  { t: 17.02, pose: 'cross', x: -52 }, { t: 17.25, pose: 'fightIdle', x: -90 },
  // uppercut launches PURPLE: back-flip up, mid-air clash, another back-flip down
  { t: 17.4, pose: 'headSnap', x: -110, air: 90, ease: 'quick' }, { t: 17.9, pose: 'tuck', x: -210, air: 500, rot: -300 },
  { t: 18.15, pose: 'airGuard', x: -330, air: 560, rot: -360 }, { t: 18.3, pose: 'jab', x: -290, air: 560, ease: 'quick' },
  { t: 18.45, pose: 'sprawl', x: -380, air: 560 }, { t: 18.75, pose: 'tuck', x: -430, air: 300, rot: -560 },
  { t: 19.02, pose: 'landCrouch', x: -450, air: 0, rot: -720 }, { t: 19.45, pose: 'fightIdle', x: -400 },
  { t: 20.4, pose: 'fightIdle', x: -400 }, { t: 21.15, pose: 'lowGuard', x: -175, gait: 'run', ease: 'linear' },
  { t: 21.25, pose: 'windUp', x: -140 }, { t: 21.35, pose: 'jab', x: -90, ease: 'quick' }, { t: 21.45, pose: 'jab', x: -92 },
  { t: 21.65, pose: 'headSnap', x: -160, ease: 'quick' }, { t: 21.85, pose: 'fightIdle', x: -170 },
  { t: 21.95, pose: 'windUp', x: -170 }, { t: 22.05, pose: 'hook', x: -130, ease: 'quick' }, { t: 22.2, pose: 'fightIdle', x: -165 },
  { t: 22.42, pose: 'blockHigh', x: -180, ease: 'quick' }, { t: 22.62, pose: 'fightIdle', x: -175 },
  { t: 22.82, pose: 'flung', x: -240, air: 60, ease: 'quick' }, { t: 23.2, pose: 'tuck', x: -440, air: 160, rot: -1050 },
  { t: 23.38, pose: 'slideKneel', x: -480, air: 0, rot: -1080 }, { t: 23.75, pose: 'slideKneel', x: -520, plant: false },
  { t: 24.4, pose: 'kneelHurt', x: -520 }, { t: 25.0, pose: 'fightIdle' }, { t: 25.6, pose: 'powerup' },
  // shadow portal
  { t: 25.95, pose: 'powerup' }, { t: 26.1, pose: 'crouch', ease: 'quick' }, { t: 26.6, pose: 'crouch' }, { t: 26.9, pose: 'crouch', x: 190, plant: false },
  { t: 27.25, pose: 'uppercut', x: 215, air: 60, ease: 'quick' }, { t: 27.5, pose: 'uppercut', x: 210, air: 20 }, { t: 27.8, pose: 'fightIdle', x: 200, air: 0 },
  { t: 28.0, pose: 'fightIdle' }, { t: 28.25, pose: 'raise', ease: 'quick' }, { t: 28.8, pose: 'point' }, { t: 29.3, pose: 'raise' },
  { t: 29.8, pose: 'taunt' }, { t: 30.45, pose: 'raise' },
  { t: 30.62, pose: 'flung', x: 150, air: 40, ease: 'quick' }, { t: 31.05, pose: 'tuck', x: -230, air: 200, rot: -1410 },
  { t: 31.2, pose: 'landCrouch', x: -270, air: 0, rot: -1440 }, { t: 31.6, pose: 'fightIdle', x: -280 },
  { t: 32.0, pose: 'fightIdle', x: -280 }, { t: 33.2, pose: 'lowGuard', x: -420, gait: 'walk', ease: 'linear' },
  // THUNDER DRAGON hits
  { t: 34.2, pose: 'fightIdle' }, { t: 36.5, pose: 'lowGuard' }, { t: 38.9, pose: 'blockHigh', ease: 'quick' }, { t: 39.8, pose: 'blockHigh', x: -430 },
  { t: 39.82, pose: 'flung', x: -480, air: 40, ease: 'quick' }, { t: 40.25, pose: 'tuck', x: -600, air: 200, rot: -1770 },
  { t: 40.4, pose: 'lyingBack', x: -640, air: 0, rot: -1800 }, { t: 43.0, pose: 'lyingBack' }, { t: 44.3, pose: 'kneelHurt' },
  { t: 50.0, pose: 'kneelHurt' },
  // comeback: shadow titan
  { t: 50.5, pose: 'slideKneel' }, { t: 51.0, pose: 'fightIdle' }, { t: 51.35, pose: 'bigWind' }, { t: 51.5, pose: 'raise', ease: 'quick' },
  { t: 55.6, pose: 'raise' }, { t: 56.0, pose: 'point' }, { t: 57.5, pose: 'point' }, { t: 57.8, pose: 'raise' },
  { t: 64.3, pose: 'raise' }, { t: 64.6, pose: 'charge' }, { t: 65.45, pose: 'charge' }, { t: 65.55, pose: 'beam', ease: 'quick' },
  { t: 70.5, pose: 'beam' }, { t: 70.6, pose: 'beamPush', ease: 'quick' }, { t: 75.9, pose: 'beamPush', x: -610 },
  { t: 76.5, pose: 'beam' }, { t: 77.5, pose: 'exhausted', x: -620 }, { t: 82.0, pose: 'powerup' }, { t: 82.3, pose: 'bigWind' },
  { t: 82.5, pose: 'victory', ease: 'quick' }, { t: 90, pose: 'victory' },
];
const KC = [ // CYAN, right, faces left (never turns)
  { t: 0, pose: 'powerup', x: 420, facing: -1 }, { t: 0.82, pose: 'windUp' }, { t: 0.95, pose: 'roar', ease: 'quick' }, { t: 2.6, pose: 'powerup' },
  { t: 8.55, pose: 'landCrouch', x: 420 }, { t: 8.62, pose: 'landCrouch', ease: 'quick' }, { t: 9.3, pose: 'fightIdle' },
  { t: 9.9, pose: 'shrug' }, { t: 10.15, pose: 'bigWind' }, { t: 10.3, pose: 'roar', ease: 'quick' }, { t: 11.3, pose: 'roar' }, { t: 11.9, pose: 'fightIdle' },
  { t: 12.85, pose: 'fightIdle', x: 420 }, { t: 13.0, pose: 'dashLow', x: 390, ease: 'quick' }, { t: 13.22, pose: 'dashLow', x: -20, ease: 'linear', plant: false },
  { t: 13.3, pose: 'lunge', x: -45, ease: 'quick' }, { t: 13.45, pose: 'lunge', x: -42 }, { t: 13.58, pose: 'fightIdle', x: -30 },
  ...FL.flatMap((tk, k) => [{ t: tk - 0.075, pose: 'fightIdle', x: -38 - 8 * k }, { t: tk, pose: FLP[k], x: -58 - 8 * k, ease: 'quick' }]),
  { t: 14.85, pose: 'fightIdle', x: -100 },
  // kicked away: back-flip tumble, lands crouched
  { t: 15.05, pose: 'flung', x: -60, air: 40, ease: 'quick' }, { t: 15.5, pose: 'tuck', x: 170, air: 260, rot: -300 },
  { t: 15.68, pose: 'landCrouch', x: 220, air: 0, rot: -360 }, { t: 16.05, pose: 'fightIdle', x: 230 },
  { t: 16.45, pose: 'blockHigh', x: 225, ease: 'quick' }, { t: 16.62, pose: 'blockHigh', x: 245 },
  { t: 16.9, pose: 'headSnap', x: 262, ease: 'quick' }, { t: 17.1, pose: 'hurtBend', x: 280 }, { t: 17.28, pose: 'lowGuard', x: 260 },
  { t: 17.4, pose: 'uppercut', x: 120, ease: 'quick' }, { t: 17.52, pose: 'uppercut', x: 115 },
  { t: 17.64, pose: 'crouch', x: 120 }, { t: 17.72, pose: 'tuck', x: 130, air: 80, ease: 'quick' },
  { t: 18.15, pose: 'airGuard', x: 330, air: 560, rot: 0 }, { t: 18.3, pose: 'jab', x: 290, air: 560, ease: 'quick' },
  { t: 18.45, pose: 'sprawl', x: 380, air: 560 }, { t: 18.75, pose: 'tuck', x: 430, air: 300, rot: -200 },
  { t: 19.02, pose: 'landCrouch', x: 450, air: 0, rot: -360 }, { t: 19.45, pose: 'fightIdle', x: 400 },
  { t: 19.8, pose: 'beckon', x: 400 }, { t: 20.25, pose: 'fightIdle', x: 400 },
  { t: 20.4, pose: 'fightIdle', x: 400 }, { t: 21.15, pose: 'lowGuard', x: 195, gait: 'run', ease: 'linear' },
  { t: 21.35, pose: 'headSnap', x: 170, ease: 'quick' }, { t: 21.5, pose: 'fightIdle', x: 180 },
  { t: 21.57, pose: 'windUp', x: 180 }, { t: 21.65, pose: 'cross', x: 145, ease: 'quick' }, { t: 21.8, pose: 'fightIdle', x: 178 },
  { t: 22.02, pose: 'blockHigh', x: 182, ease: 'quick' }, { t: 22.2, pose: 'fightIdle', x: 180 },
  { t: 22.32, pose: 'kneeUp', x: 180 }, { t: 22.42, pose: 'sideKick', x: 160, ease: 'quick' }, { t: 22.55, pose: 'sideKick', x: 162 },
  { t: 22.66, pose: 'fightIdle', x: 180 }, { t: 22.73, pose: 'bigWind', x: 185 }, { t: 22.8, pose: 'throwR', x: 145, ease: 'quick' },
  { t: 23.15, pose: 'throwR', x: 148 }, { t: 23.6, pose: 'fightIdle', x: 180 },
  { t: 24.5, pose: 'fightIdle', x: 180 }, { t: 25.8, pose: 'lowGuard', x: 420, gait: 'walk', ease: 'linear' },
  { t: 26.25, pose: 'fightIdle', x: 420 },                                   // stands in guard, looking for PURPLE
  // uppercut from the portal: back-flip
  { t: 27.25, pose: 'headSnap', x: 440, air: 70, ease: 'quick' }, { t: 27.7, pose: 'tuck', x: 560, air: 320, rot: -630 },
  { t: 28.05, pose: 'landCrouch', x: 600, air: 0, rot: -720 }, { t: 28.45, pose: 'fightIdle', x: 600 },
  // dodging the serpents: back-flip, block, then the lightning burst
  { t: 28.72, pose: 'crouch', x: 600 }, { t: 29.05, pose: 'tuck', x: 680, air: 220, rot: -900 }, { t: 29.22, pose: 'landCrouch', x: 700, air: 0, rot: -1080 },
  { t: 29.32, pose: 'blockHigh', x: 690, ease: 'quick' }, { t: 29.6, pose: 'blockHigh', x: 720 }, { t: 30.0, pose: 'charge', x: 720 },
  { t: 30.5, pose: 'bigWind' }, { t: 30.6, pose: 'roar', ease: 'quick' }, { t: 31.6, pose: 'roar' }, { t: 32.0, pose: 'fightIdle' },
  { t: 33.9, pose: 'lowGuard', x: 420, gait: 'walk', ease: 'linear' },
  // THUNDER DRAGON
  { t: 34.05, pose: 'bigWind' }, { t: 34.25, pose: 'raise', ease: 'quick' }, { t: 39.0, pose: 'raise' }, { t: 39.3, pose: 'point', ease: 'quick' },
  { t: 41.0, pose: 'point' }, { t: 42.0, pose: 'fightIdle' }, { t: 44.0, pose: 'exhausted' }, { t: 49.9, pose: 'exhausted' },
  { t: 50.3, pose: 'lowGuard', ease: 'quick' },
  // dodging the titan with lightning dashes (+ a front flip back in)
  { t: 55.8, pose: 'lowGuard', x: 420 }, { t: 55.9, pose: 'dashLow', x: 440, ease: 'quick' }, { t: 56.05, pose: 'dashLow', x: 760, ease: 'out', plant: false },
  { t: 56.3, pose: 'landCrouch', x: 780, ease: 'quick' }, { t: 56.7, pose: 'fightIdle', x: 780 },
  { t: 58.35, pose: 'crouch', x: 780 }, { t: 58.5, pose: 'tuck', x: 740, air: 120, ease: 'quick' }, { t: 58.78, pose: 'tuck', x: 560, air: 180, rot: -720 },
  { t: 58.92, pose: 'landCrouch', x: 530, air: 0, rot: -720 }, { t: 59.05, pose: 'blockHigh', x: 530, ease: 'quick' }, { t: 59.4, pose: 'blockHigh', x: 565 },
  { t: 59.9, pose: 'fightIdle', x: 560 }, { t: 61.0, pose: 'lowGuard', x: 520, gait: 'walk', ease: 'linear' },
  // RAIJIN MODE + beam clash
  { t: 61.9, pose: 'bigWind' }, { t: 62.15, pose: 'raise', ease: 'quick' }, { t: 62.5, pose: 'roar', ease: 'quick' }, { t: 64.3, pose: 'roar' },
  { t: 64.6, pose: 'charge' }, { t: 65.45, pose: 'charge' }, { t: 65.55, pose: 'beam', ease: 'quick' },
  { t: 67.0, pose: 'beamPush', x: 500 }, { t: 70.5, pose: 'beamPush', x: 490 }, { t: 71.0, pose: 'beamStrain', x: 520 }, { t: 75.8, pose: 'beamStrain', x: 570 },
  { t: 76.02, pose: 'flung', x: 620, air: 50, ease: 'quick' }, { t: 76.55, pose: 'tuck', x: 790, air: 220, rot: -1050 },
  { t: 76.7, pose: 'lyingBack', x: 820, air: 0, rot: -1080 }, { t: 78.0, pose: 'lyingBack' }, { t: 78.9, pose: 'kneelHurt' },
  { t: 80.2, pose: 'kneelHurt' }, { t: 80.7, pose: 'lyingFace', x: 830, ease: 'in' }, { t: 90, pose: 'lyingFace' },
];
// the shadow titan (PURPLE's power, drawn huge behind him, legs under the ground)
const TP = (lean, armR, armL, curl) => ({ lean, armR, armL, legR: [26, 8], legL: [-26, -8], hands: { R: 'fist', L: 'fist' }, curl: curl || 0 });
S.POSES.titanUp = TP(-12, [178, 176], [-140, -160], -10);
S.POSES.titanSlam = TP(34, [57, 38], [-30, 10], 12);
S.POSES.titanBeam = TP(-6, [120, 112], [112, 106]);
S.POSES.titanRoar = TP(-10, [125, 150], [-125, -150], -8);
const TX = -1250, TK = 6.5;
const KT = [
  { t: 0, pose: 'raise', x: 0, facing: 1 }, { t: 50.8, pose: 'raise' }, { t: 54.0, pose: 'titanRoar' }, { t: 55.0, pose: 'titanRoar' },
  { t: 55.95, pose: 'titanUp' }, { t: 56.2, pose: 'titanSlam', ease: 'in' },
  { t: 57.2, pose: 'titanSlam' }, { t: 57.9, pose: 'titanRoar' }, { t: 64.3, pose: 'titanRoar' },
  { t: 64.9, pose: 'titanBeam' }, { t: 76.0, pose: 'titanBeam' }, { t: 76.4, pose: 'titanRoar', ease: 'quick' }, { t: 90, pose: 'titanRoar' },
];
const trP0 = R.track(KP, { seed: 4 }), trC0 = R.track(KC, { seed: 5 }), trT = R.track(KT, { seed: 9, idle: 0.6 });
const STOPS = [[13.3, 0.06], [15.05, 0.08], [16.9, 0.05], [17.4, 0.08], [18.3, 0.1], [21.35, 0.05], [21.65, 0.05], [22.8, 0.08],
  [27.25, 0.1], [30.6, 0.08], [39.8, 0.12], [56.2, 0.1], [76.0, 0.12]];
const stP = (t) => trP0(M.timewarp(t, STOPS)), stC = (t) => trC0(M.timewarp(t, STOPS));
const WP = (t) => R.joints(stP(t)), WC = (t) => R.joints(stC(t));

// ======================================================================== value tracks
const AURA_P = [[0, 0], [0.85, 0], [0.95, 2.2, 'snap'], [2.8, 1.2], [4.4, 1.0], [6.3, 2.6, 'snap'], [7.5, 1.3], [12, 1.1], [24.9, 1.0],
  [25.9, 2.4], [26.6, 2.4], [28.25, 2.8, 'snap'], [30.6, 1.2], [38.8, 1.2], [39.8, 0.3], [44, 0.0], [50.0, 0], [50.1, 3.0, 'snap'], [64, 2.4],
  [65.6, 3.0, 'snap'], [70.6, 3.4, 'snap'], [76.2, 2.4], [78, 1.4], [82.5, 2.6, 'snap'], [84, 1.6]];
const AURA_C = [[0, 0], [0.85, 0], [0.95, 2.2, 'snap'], [2.8, 1.2], [8.6, 2.6, 'snap'], [9.6, 1.2], [10.3, 2.6, 'snap'], [11.5, 1.3], [13, 1.6],
  [15.05, 1.0], [25, 1.1], [30.6, 3.0, 'snap'], [31.8, 1.4], [34.2, 2.6], [39.8, 3.0], [42, 1.4], [44, 1.0], [56, 1.6], [62.5, 3.4, 'snap'],
  [64, 3.0], [71, 2.6], [75.9, 2.0], [76.05, 0.6], [80.6, 0.4], [81.4, 0]];
const EYE_P = [[0, 0], [0.3, 0], [0.4, 1.6, 'snap'], [1, 1.2], [39.8, 1.0], [40.4, 0.3], [49.9, 0.25], [50.0, 3.0, 'snap'], [51.5, 1.6], [70.5, 1.6], [70.6, 3, 'snap'], [72, 1.6]];
const EYE_C = [[0, 0], [0.6, 0], [0.7, 1.6, 'snap'], [1, 1.2], [76.0, 1.0], [80.6, 0.6], [81.4, 0]];
const SINK_P = [[0, 0], [3.9, 0], [3.95, 700, 'hold'], [4.4, 700], [5.6, 0, 'out'], [26.1, 0], [26.55, 700, 'in'], [27.0, 700], [27.22, 0, 'snap']];
const RISE_T = [[0, 0], [50.8, 0], [54.0, 1, 'out'], [90, 1]];
const ALPHA_T = [[0, 1], [76.1, 1], [77.9, 0]];
const PURP_L = [[0, 0], [0.9, 0.6], [3, 0.9], [8, 0.5], [25.9, 0.9], [30.6, 0.4], [44, 0.1], [50.1, 1.0, 'snap'], [64, 0.9], [76, 1.0], [80, 0.7], [86, 0]];
const CYAN_L = [[0, 0], [0.9, 0.6], [3, 0.4], [8.6, 1.0, 'snap'], [12, 0.5], [30.6, 1.0, 'snap'], [32, 0.5], [34.2, 0.8], [44, 0.6], [50.1, 0.2], [62.5, 1.0, 'snap'], [76, 0.9], [78, 0.2], [86, 0]];
const CITY = [[0, 1], [50.3, 1], [51.5, 0], [78, 0], [80, 0.6], [86, 0.6]];        // window lights (go out when the titan wakes)
const SHADOWFLOOR = [[0, 0], [50.2, 0], [51.6, 1, 'out'], [76.2, 1], [77.8, 0]];
const DARK = [[0, 1], [0.88, 1], [0.95, 0, 'snap'], [85.6, 0], [86.2, 0.94]];
const BEAM_SHAKE = [[0, 0], [34.2, 0], [36, 4], [39.0, 8], [39.8, 0, 'hold'], [53.9, 0], [51, 3], [54, 6], [54.2, 0], [65.5, 0], [65.6, 8], [70.6, 12], [75.9, 18], [76.0, 0, 'hold']];

// camera: locked shots + hard cuts, like the hand-animated reference (no gliding, no auto-zoom).
// [t, x, y, zoom, opt]  x,y = world point at screen centre. opt.follow = 'P'|'C' (chase shot: x tracks that fighter + opt.ox)
// zoom guide: 0.4–0.7 huge powers / sky · 1.0–1.3 both fighters full body · 1.8–2.4 one fighter full body · 2.8–3.6 upper body / face
const SHOTS = [
  [0, 0, -330, 1.0],                          // dark hook: only eyes
  [0.95, 0, -380, 1.0],                       // both power up (titles)
  [2.0, -330, -470, 3.0],                     // PURPLE close
  [2.9, 330, -470, 3.0],                      // CYAN close
  [3.95, -420, -300, 1.7],                    // PURPLE rises from his shadow pool
  [5.6, -330, -330, 2.2],                     // full body, name card
  [6.25, -420, -470, 3.3],                    // roar (close)
  [7.3, -380, -360, 2.0],
  [7.95, 420, -900, 0.7],                     // sky over the empty spot... the bolt falls
  [8.62, 420, -380, 1.4],                     // CYAN lands
  [9.3, 470, -350, 2.3],
  [10.25, 420, -480, 3.3],                    // roar (close)
  [11.3, 450, -360, 2.0],
  [12.0, 0, -340, 1.0],                       // FIGHT! both
  [12.85, -250, -330, 1.8],                   // on PURPLE: CYAN streaks in from off-screen right
  [13.3, -220, -400, 1.7],                    // flurry
  [13.95, -360, -470, 3.0],                   // PURPLE blocking, close
  [14.4, -250, -390, 1.95],
  [14.95, -40, -380, 1.15],                   // side kick sends CYAN flipping away
  [15.75, 0, -340, 2.0, { follow: 'P', ox: 130 }], // chase PURPLE's run
  [16.42, 80, -400, 1.85],                     // punches
  [17.36, 0, -560, 1.35],                     // uppercut launches PURPLE
  [17.9, 0, -880, 1.35],                      // mid-air
  [18.5, 0, -520, 0.95],                      // both fall + flip
  [19.1, 0, -310, 1.15],
  [19.7, 420, -440, 3.0],                     // CYAN beckons (close)
  [20.35, 0, -340, 1.1],                      // both run in
  [21.2, 10, -400, 1.7],
  [21.6, 10, -430, 2.2],                      // CYAN's cross (closer)
  [22.0, -10, -400, 1.7],
  [22.75, -220, -380, 1.1],                   // lightning palm: PURPLE flies away
  [23.75, -420, -330, 2.6],                   // PURPLE on his knee
  [24.5, -60, -350, 1.1],                     // CYAN backs away
  [25.4, -500, -430, 3.0],                    // PURPLE powers up (close)
  [25.95, -500, -300, 1.6],                   // sinks into the shadow
  [26.6, 470, -430, 2.4],                     // CYAN looks around (close)
  [26.9, 330, -420, 1.35],                     // PURPLE comes up under him
  [27.25, 400, -560, 1.25],                   // uppercut
  [28.25, 340, -780, 0.62],                   // SHADOW SERPENTS (huge)
  [29.0, 650, -500, 1.5],                     // CYAN flips away
  [29.55, 700, -450, 2.6],                    // CYAN blocks
  [30.0, 720, -500, 3.2],                     // CYAN charges (close)
  [30.58, 300, -600, 0.62],                   // lightning burst
  [31.35, -260, -360, 2.4],                   // PURPLE lands
  [32.0, 150, -380, 0.8],                    // both walk
  [33.3, 400, -400, 2.2],                     // CYAN walks in
  [34.0, 420, -460, 2.4],                     // CYAN raises his hands
  [34.6, 200, -900, 0.75],                    // the storm forms
  [35.4, -420, -470, 3.0],                    // PURPLE looks up (close)
  [36.0, 0, -1550, 0.42],                     // THUNDER DRAGON circles (title over the dragon)
  [37.7, 250, -1350, 0.5],
  [39.0, -300, -900, 0.6],                    // the dragon dives
  [39.6, -460, -420, 1.2],                    // hit
  [40.0, -420, -500, 0.65],                   // aftermath
  [41.2, -640, -250, 2.0],                    // PURPLE down
  [42.4, 420, -450, 2.6],                     // CYAN points (close)
  [43.0, -200, -400, 0.85],
  [44.0, -640, -260, 1.8],
  [47.0, 420, -400, 1.6],
  [48.6, -560, -340, 3.0],                    // PURPLE's face
  [50.0, -580, -360, 2.8],                    // eyes flare
  [50.6, -660, -380, 1.6],
  [51.5, -700, -560, 0.85],
  [52.0, 420, -500, 2.2],                     // CYAN looks up
  [52.6, -650, -1050, 0.45],                  // SHADOW TITAN rises (title over the titan)
  [54.2, -500, -1150, 0.42],
  [55.6, -300, -950, 0.48],                   // the slam
  [56.4, 700, -400, 1.6],                     // CYAN escaped
  [57.0, -250, -900, 0.5],
  [57.7, 650, -700, 0.75],                    // tendrils
  [59.05, 560, -440, 2.4],                    // CYAN blocks (close)
  [59.9, 450, -450, 1.15],
  [61.0, 520, -450, 2.2],
  [62.0, 520, -900, 0.7],                     // RAIJIN MODE
  [62.6, 520, -1000, 0.6],
  [63.6, 520, -480, 3.0],                     // roar (close)
  [64.4, 350, -850, 0.6],
  [65.5, -420, -1050, 0.45],                  // beam clash
  [67.0, 500, -480, 2.4],                     // CYAN strains
  [68.2, -560, -470, 2.4],                    // PURPLE feeds the titan
  [69.2, -400, -1000, 0.47],
  [70.55, -1300, -1650, 0.75],                // titan's face: ABYSS CANNON
  [71.6, -420, -1050, 0.45],
  [72.8, 540, -480, 2.8],                     // CYAN strains (close)
  [73.8, 0, -800, 0.7],
  [74.8, -380, -1000, 0.48],
  [75.6, 560, -560, 3.6],                     // CYAN's face before the end
  [76.0, 400, -600, 0.65],                    // explosion
  [77.0, 350, -500, 0.7],
  [78.05, 800, -260, 1.6],                    // CYAN down
  [79.6, 800, -330, 2.8],
  [80.5, 640, -300, 1.2],                     // falls
  [81.6, -620, -420, 2.4],                    // PURPLE
  [82.45, -620, -400, 1.4],                   // victory
  [84.2, -560, -480, 2.2],
  [85.6, 0, -400, 0.9],                       // outro in the dark
];
const SHAKES = [[0.95, 30], [6.3, 22], [8.6, 50], [10.3, 20], [12.0, 22], [13.3, 30], ...FL.map((t) => [t, 9]), [15.05, 35], [16.9, 14], [17.4, 35],
  [18.3, 45], [19.06, 14], [21.35, 12], [21.65, 12], [22.8, 40], [23.3, 14], [27.25, 45], [28.3, 30], [29.25, 18], [30.6, 60], [31.18, 12],
  [36.0, 20], [39.8, 95], [40.38, 20], [50.0, 40], [52.0, 30], [54.0, 25], [56.2, 90], [57.6, 35], [59.05, 25], [62.5, 75], [65.6, 40], [70.6, 50],
  [76.0, 110], [76.7, 20], [80.7, 10], [82.5, 25]];
const IMPACTS = [[8.6, 0.067, 'white'], [13.3, 0.067, 'cyan'], [15.05, 0.067, 'purple'], [17.4, 0.067, 'white'], [18.3, 0.067, 'invert'],
  [22.8, 0.067, 'cyan'], [27.25, 0.067, 'purple'], [30.6, 0.067, 'white'], [30.667, 0.067, 'cyan'], [39.8, 0.067, 'white'], [39.867, 0.067, 'invert'],
  [39.934, 0.067, 'cyan'], [50.0, 0.067, 'purple'], [56.2, 0.067, 'white'], [56.267, 0.067, 'purple'], [62.5, 0.067, 'white'], [65.55, 0.067, 'invert'],
  [70.6, 0.067, 'purple'], [76.0, 0.067, 'white'], [76.067, 0.067, 'invert'], [76.134, 0.067, 'purple']];
const FLASHES = [[0.95, 0.6, 0.5], [8.6, 1.0, 0.9], [12.0, 0.3, 0.4], [13.3, 0.4, 0.3], [18.3, 0.5, 0.4], [30.6, 0.8, 0.8], [37.2, 0.5, 0.3],
  [38.1, 0.6, 0.3], [39.8, 1.0, 1.4], [56.2, 0.6, 0.6], [62.5, 1.0, 1.0], [65.6, 0.5, 0.5], [70.6, 0.5, 0.5], [76.0, 1.0, 2.2]];
const STORM_FLASH = [34.6, 35.3, 35.9, 36.4, 37.2, 37.6, 38.1, 38.5, 38.9, 39.3];

