// Spin Battle EP2, part 2: the fight + the ending. It plays the REAL battle log (./roll.js) hit by hit: 10 rounds,
// every damage number, critical, x1.5 matchup, block, lifesteal and HP bar comes from BATTLE.log; ./beats.js says when.
// สปาย (left, faces +x): werewolf + lightning + sword + wolf + "power burst". เรด (right, faces -x): vampire + water + shield + eagle + ground pound.
// The camera stays on the +z side of the line between them, so left/right never flips.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import { subCues } from './vo_cues.js';
import { SPY, RED, BATTLE } from './roll.js';
import { AT, ROUND_AT, HEAL_DELAY, T, DURATION } from './beats.js';

const Z = 1, BX = 2.2, SPYN = SPY.name, clamp01 = (x) => Math.max(0, Math.min(1, x)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

// ---------------- the real log -> timed events
const EV = []; // { t, to:'spy'|'red', type:'hit'|'heal'|'block', amount, kind, crit, mult, hp:{spy,red} after }
{
  const hp = { spy: SPY.hp ?? BATTLE.maxHp[SPYN], red: BATTLE.maxHp[RED.name] }; hp.spy = BATTLE.maxHp[SPYN]; let i = 0, last = 0;
  for (const e of BATTLE.log) {
    if (e.t === 'hit' || e.t === 'block') {
      last = AT[i++]; const to = e.t === 'hit' ? (e.to === SPYN ? 'spy' : 'red') : (e.who === SPYN ? 'spy' : 'red');
      if (e.t === 'hit') hp[to] = e.hpLeft;
      EV.push({ t: last, to, type: e.t, amount: e.dmg || 0, kind: e.kind, crit: !!e.crit, mult: e.mult || 1, hp: { ...hp } });
    } else if (e.t === 'heal') {
      const to = e.who === SPYN ? 'spy' : 'red'; hp[to] = Math.min(BATTLE.maxHp[e.who], hp[to] + e.amount);
      EV.push({ t: last + HEAL_DELAY, to, type: 'heal', amount: e.amount, hp: { ...hp } });
    }
  }
  if (i !== AT.length) throw new Error(`beats.js has ${AT.length} hit times but the log has ${i}`);
}
const MAX = { spy: BATTLE.maxHp[SPYN], red: BATTLE.maxHp[RED.name] };
function hpAt(who, t) { let v = MAX[who]; for (const e of EV) if (e.t <= t) v = e.hp[who]; return v; }
const hitsOn = (who) => EV.filter((e) => e.type === 'hit' && e.to === who);

// ---------------- movement (x only; y arcs below)
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), eout = (x) => 1 - Math.pow(1 - x, 3);
function kx(t, keys) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b, e] = keys[i + 1]; if (t <= t1) return a + (b - a) * (e || eio)((t - t0) / (t1 - t0)); } return keys[keys.length - 1][1]; }
const SX = [[0, -6.4], [0.3, -6.4], [1.14, 0.3], [3.62, 0.3], [4.15, -5, eout], [8.2, -5], [8.8, -5.9, eout], [9.4, -5.9], [9.9, -6.5, eout], [10.85, -6.3], [11.34, -1.3], [12.28, -1.3], [12.8, -5.3, eout], [16.25, -5.3], [16.7, -5.8, eout], [17.35, -5.7], [17.78, 0.4], [18.66, 0.4], [19.15, -5.3, eout], [24.3, -5.3], [25.05, -7.3, eout], [27.7, -7.1], [28.5, -5], [29.0, -5], [29.5, -6.4, eout], [32.4, -6.2], [33.0, -5.2], [35.75, -5.3], [36.2, -6, eout], [36.5, -6], [36.95, -6.6, eout], [37.15, -6.4], [37.62, -0.2], [38.5, -0.2], [39.05, -5.3, eout], [43.4, -5.3], [43.62, 0.2, eout], [48.6, 0.2]];
const RX = [[0, 4.2], [1.24, 4.2], [1.6, 4.7, eout], [3.2, 4.7], [3.58, 3.3], [4.5, 4.4], [5.15, 4.4], [6.0, 5.0, eout], [6.9, 5], [7.3, 5.4, eout], [10.85, 4.8], [11.32, 2.5], [11.42, 2.5], [11.75, 3.0, eout], [12.24, 1.7], [13.3, 3.6], [14.36, 3.6], [14.95, 5.0, eout], [17.4, 5], [17.8, 4.3], [18.15, 4.8, eout], [18.62, 3.4], [19.4, 4.4], [20.05, 4.4], [20.5, 5, eout], [T.ultR, 5], [T.apex, 0.5], [T.slam, -1.6], [25.2, -1.6], [25.7, BX], [T.boom, BX], [27.5, 6.4, eout], [28.45, 6.4], [28.95, -1.7], [29.4, -1.7], [30.2, 4.2], [33.75, 4.2], [34.4, 4.9, eout], [37.2, 4.6], [37.6, 3.8], [38.05, 4.3, eout], [38.46, 2.8], [39.3, 4.2], [T.ko, 4.4], [T.land, 6.4, (x) => x], [60, 6.4]];
const arc = (t, a, b, h) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0);
const spyY = (t) => arc(t, 24.3, 25.05, 3.2) + arc(t, 17.45, 17.8, 1.4) + arc(t, 43.38, 43.62, 1.2);
function redY(t) {
  if (t >= T.ultR && t < T.slam) return t < T.apex ? eout((t - T.ultR) / (T.apex - T.ultR)) * 11 : t < 24.02 ? 11 + Math.sin((t - T.apex) * 6) * 0.15 : 11 * (1 - Math.pow((t - 24.02) / (T.slam - 24.02), 2));
  return arc(t, 25.2, 25.7, 1.2) + arc(t, T.boom, 27.5, 3.4) + arc(t, T.ko, T.land, 3.6);
}
// lying on his back: 0 standing .. 1 flat
const redLie = (t) => (t < T.boom ? 0 : t < 30 ? smooth((t - T.boom) / 0.6) * (1 - smooth((t - T.rise) / 0.45)) : smooth((t - T.ko) / 0.95));
const spyLie = (t) => arc(t, 24.3, 25.1, 0.75);

// ---------------- poses
const LEGS = { hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.18 };
const LUNGE = { hipR: [-0.75, 0, -0.1], kneeR: [0.75, 0, 0], hipL: [0.55, 0, 0.1], kneeL: [0.25, 0, 0], hipsY: -0.42 };
const KNEE = { hipL: [-1.5, 0, 0.12], kneeL: [1.5, 0, 0], hipR: [0.05, 0, -0.1], kneeR: [1.5, 0, 0], footR: [0.4, 0, 0], hipsY: -1.2 };
const P = {
  // สปาย (sword in the right hand, near the camera)
  ready: { torso: [0.1, -0.3, 0], head: [-0.05, 0.1, 0], shoulderR: [-0.85, 0, -0.35], elbowR: [-0.95, 0, 0], shoulderL: [-0.75, 0, 0.35], elbowL: [-1.35, 0, 0], ...LEGS },
  wind: { torso: [-0.15, -0.5, 0], head: [0.05, 0.25, 0], shoulderR: [-2.75, 0, -0.35], elbowR: [-0.55, 0, 0], shoulderL: [-1.1, 0, 0.3], elbowL: [-0.5, 0, 0], ...LEGS },
  slash: { torso: [0.42, 0.35, 0], head: [-0.35, -0.15, 0], shoulderR: [-0.75, 0.25, 0.15], elbowR: [-0.05, 0, 0], shoulderL: [0.6, 0, 0.6], elbowL: [-0.5, 0, 0], ...LUNGE },
  cast: { torso: [0.08, -0.55, 0], head: [-0.05, 0.35, 0], shoulderL: [-1.52, 0, 0.12], elbowL: [-0.03, 0, 0], shoulderR: [0.25, 0, -0.45], elbowR: [-0.5, 0, 0], ...LEGS },
  skySword: { torso: [-0.1, -0.2, 0], head: [-0.5, 0, 0], shoulderR: [-1.75, 0, -0.1], elbowR: [-0.05, 0, 0], shoulderL: [0.3, 0, 0.7], elbowL: [-0.4, 0, 0], hipL: [-0.2, 0, 0.18], hipR: [0.15, 0, -0.18], hipsY: -0.1 },
  callUp: { torso: [-0.12, 0, 0], head: [-0.4, 0, 0], shoulderL: [-2.75, 0, 0.35], elbowL: [-0.2, 0, 0], shoulderR: [-2.75, 0, -0.35], elbowR: [-0.2, 0, 0], hipL: [-0.2, 0, 0.18], hipR: [0.15, 0, -0.18], hipsY: -0.1 },
  hurl: { torso: [0.45, 0, 0], head: [-0.4, 0, 0], shoulderL: [-1.35, 0, 0.1], elbowL: [0, 0, 0], shoulderR: [-1.35, 0, -0.1], elbowR: [0, 0, 0], ...LUNGE },
  hurt: { torso: [-0.45, 0.15, 0.05], head: [0.35, 0.1, 0.1], shoulderL: [-0.9, 0, 0.9], elbowL: [-0.6, 0, 0], shoulderR: [-0.7, 0, -0.95], elbowR: [-0.5, 0, 0], hipL: [-0.5, 0, 0.1], kneeL: [0.25, 0, 0], hipR: [0.2, 0, -0.1], kneeR: [0.4, 0, 0], hipsY: -0.15 },
  howl: { torso: [-0.25, 0, 0], head: [-0.6, 0, 0], shoulderL: [0.45, 0, 0.9], elbowL: [-0.9, 0, 0], shoulderR: [0.45, 0, -0.9], elbowR: [-0.9, 0, 0], hipL: [-0.25, 0, 0.22], kneeL: [0.3, 0, 0], hipR: [-0.25, 0, -0.22], kneeR: [0.3, 0, 0], hipsY: -0.12 },
  kneel: { torso: [0.35, -0.15, 0], head: [-0.1, 0.1, 0], shoulderR: [-0.55, 0, -0.2], elbowR: [-0.15, 0, 0], shoulderL: [-0.9, 0, 0.05], elbowL: [-0.7, 0, 0], ...KNEE },
  // เรด (shield on the left arm, near the camera)
  guard: { torso: [0.1, 0.3, 0], head: [-0.05, -0.1, 0], shoulderL: [-0.6, 0, 0.18], elbowL: [-1.0, 0, 0], shoulderR: [-0.8, 0, -0.35], elbowR: [-1.5, 0, 0], hipR: [-0.35, 0, -0.12], kneeR: [0.35, 0, 0], hipL: [0.3, 0, 0.12], kneeL: [0.2, 0, 0], hipsY: -0.18 },
  bashWind: { torso: [-0.05, 0.65, 0], head: [0, -0.35, 0], shoulderL: [0.35, 0, 0.35], elbowL: [-1.5, 0, 0], shoulderR: [-0.9, 0, -0.2], elbowR: [-0.8, 0, 0], hipR: [-0.35, 0, -0.12], kneeR: [0.35, 0, 0], hipL: [0.3, 0, 0.12], kneeL: [0.2, 0, 0], hipsY: -0.2 },
  bash: { torso: [0.3, -0.5, 0], head: [-0.25, 0.3, 0], shoulderL: [-1.5, 0, 0], elbowL: [-0.12, 0, 0], shoulderR: [0.5, 0, -0.5], elbowR: [-0.8, 0, 0], hipL: [-0.75, 0, 0.1], kneeL: [0.75, 0, 0], hipR: [0.55, 0, -0.1], kneeR: [0.25, 0, 0], hipsY: -0.42 },
  beam: { torso: [0.08, 0.55, 0], head: [-0.05, -0.35, 0], shoulderR: [-1.52, 0, -0.08], elbowR: [-0.03, 0, 0], shoulderL: [0.1, 0, 0.45], elbowL: [-0.6, 0, 0], hipR: [-0.35, 0, -0.12], kneeR: [0.35, 0, 0], hipL: [0.3, 0, 0.12], kneeL: [0.2, 0, 0], hipsY: -0.18 },
  block: { torso: [0.25, -0.15, 0], head: [0.05, 0.05, 0], shoulderL: [-0.95, -0.1, 0.02], elbowL: [-0.6, 0, 0], shoulderR: [-1.0, 0.2, -0.1], elbowR: [-1.0, 0, 0], ...LUNGE },
  power: { torso: [-0.15, 0, 0], head: [-0.25, 0, 0], shoulderL: [-0.2, 0, 1.3], elbowL: [-0.5, 0, 0], shoulderR: [-0.2, 0, -1.3], elbowR: [-0.5, 0, 0], hipL: [-0.4, 0, 0.2], kneeL: [0.6, 0, 0], hipR: [-0.4, 0, -0.2], kneeR: [0.6, 0, 0], hipsY: -0.35 },
  leap: { torso: [0.1, 0, 0], head: [0.25, 0, 0], shoulderL: [-2.6, 0, 0.35], elbowL: [-0.5, 0, 0], shoulderR: [-2.6, 0, -0.35], elbowR: [-0.5, 0, 0], hipL: [-1.0, 0, 0.12], kneeL: [1.5, 0, 0], hipR: [-0.6, 0, -0.12], kneeR: [1.3, 0, 0] },
  pound: { torso: [0.8, 0, 0], head: [-0.5, 0, 0], shoulderL: [-0.9, 0, 0.1], elbowL: [-0.1, 0, 0], shoulderR: [-0.9, 0, -0.1], elbowR: [-0.1, 0, 0], hipL: [-1.3, 0, 0.25], kneeL: [1.6, 0, 0], hipR: [-1.3, 0, -0.25], kneeR: [1.6, 0, 0], footL: [-0.3, 0, 0], footR: [-0.3, 0, 0], hipsY: -1.1 },
  flung: { torso: [-0.3, 0, 0], head: [0.3, 0, 0], shoulderL: [-0.8, 0, 1.6], elbowL: [-0.4, 0, 0], shoulderR: [-0.8, 0, -1.6], elbowR: [-0.4, 0, 0], hipL: [-0.9, 0, 0.2], kneeL: [0.4, 0, 0], hipR: [-0.5, 0, -0.2], kneeR: [0.6, 0, 0] },
  lying: { shoulderL: [-0.1, 0, 1.1], elbowL: [-0.2, 0, 0], shoulderR: [-0.1, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.35, 0] },
  // ending
  pointCam: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.12] },
  swordRest: { shoulderR: [-0.6, 0, -0.35], elbowR: [-1.0, 0, 0], shoulderL: [0, 0, 0.18], elbowL: [-0.3, 0, 0], torso: [0, 0.08, 0] },
  presentL: { shoulderL: [-0.75, 0, 0.75], elbowL: [-0.5, 0, 0], head: [0.05, 0.35, 0], torso: [0, 0.2, 0], shoulderR: [0.05, 0, -0.12] },
  presentR: { shoulderR: [-0.75, 0, -0.75], elbowR: [-0.5, 0, 0], head: [0.05, -0.35, 0], torso: [0, -0.2, 0], shoulderL: [0.05, 0, 0.12] },
};
// clips: [t0, t1, pose, fadeIn, fadeOut] layered over the ready pose, later ones win
const slashAt = (h) => [[h - 0.34, h - 0.06, 'wind', 0.2, 0.05], [h - 0.02, h + 0.34, 'slash', 0.07, 0.3]];
const bashAt = (h) => [[h - 0.42, h - 0.08, 'bashWind', 0.22, 0.05], [h - 0.02, h + 0.36, 'bash', 0.08, 0.3]];
const hurtAt = (h, d = 0.32) => [[h, h + d, 'hurt', 0.07, 0.35]];
const SPY_CLIPS = [
  ...[1.24, 11.42, 17.85, 37.7].flatMap(slashAt), [4.75, 5.95, 'cast', 0.25, 0.3], [13.35, 14.5, 'skySword', 0.3, 0.3], [19.75, 20.4, 'cast', 0.2, 0.25],
  ...[3.62, 8.25, 9.4, 12.28, 16.3, 17.0, 18.66, 29.0, 35.8, 36.5].flatMap((h) => hurtAt(h)), [24.3, 25.0, 'flung', 0.1, 0.15], [25.0, 25.45, 'kneel', 0.12, 0.3],
  [25.5, 26.35, 'callUp', 0.3, 0.05], [26.42, 27.0, 'hurl', 0.08, 0.4], [30.15, 30.95, 'howl', 0.3, 0.3], [31.2, 32.3, 'stare', 0.3, 0.3], [32.75, 34.15, 'cast', 0.25, 0.3],
  [38.5, 38.95, 'hurt', 0.07, 0.2], [39.0, 41.45, 'kneel', 0.25, 0.4], [41.75, 43.25, 'skySword', 0.4, 0.12], [43.36, 43.58, 'wind', 0.1, 0.05], [43.6, 45.2, 'slash', 0.07, 0.6], [T.win - 0.15, 60, 'victorySword', 0.3, 0.3],
];
P.victorySword = { torso: [-0.1, -0.1, 0], head: [-0.25, 0.1, 0], shoulderR: [-1.95, 0, -0.35], elbowR: [-0.05, 0, 0], shoulderL: [-0.2, 0, 2.5], elbowL: [-0.35, 0, 0] };
const RED_CLIPS = [
  ...[3.62, 12.28, 18.66, 29.0, 38.5].flatMap(bashAt), ...[1.24, 6.9, 11.42, 15.5, 17.85, 20.72, 35.0, 37.7].flatMap((h) => hurtAt(h, 0.2)), [5.1, 5.95, 'hurt', 0.08, 0.3], [14.36, 15.0, 'hurt', 0.05, 0.4], [20.03, 20.45, 'hurt', 0.08, 0.2],
  [7.75, 8.85, 'beam', 0.25, 0.3], [15.95, 16.6, 'beam', 0.2, 0.25], [35.4, 36.05, 'beam', 0.2, 0.25],
  [T.kneel, 22.05, 'kneelR', 0.25, 0.15], [22.1, T.ultR, 'power', 0.15, 0.08], [T.ultR, 24.12, 'leap', 0.15, 0.1], [24.16, 25.4, 'pound', 0.1, 0.4], [T.boom, 27.45, 'flung', 0.08, 0.1], [27.4, 28.05, 'lying', 0.15, 0.3],
  [33.05, 34.35, 'block', 0.2, 0.35], [43.6, T.ko, 'hurt', 0.06, 0.1], [T.ko, T.land, 'flung', 0.1, 0.1], [T.land - 0.05, 60, 'lying', 0.15, 0.2],
];
P.stare = { ...P.ready, head: [0.1, -0.12, 0], torso: [0.2, -0.3, 0], shoulderR: [-0.75, 0, -0.7], elbowR: [-0.9, 0, 0], shoulderL: [-0.6, 0, 0.8], elbowL: [-1.0, 0, 0], hipsY: -0.3 };
P.kneelR = { ...P.kneel, torso: [0.35, 0.2, 0], shoulderL: [-0.9, 0, 0.1], elbowL: [-0.5, 0, 0], shoulderR: [-0.5, 0, -0.15], elbowR: [-0.9, 0, 0] };
const RUN = { spy: [[0.35, 1.05], [10.88, 11.25], [17.38, 17.6], [27.8, 28.4], [37.18, 37.5]], red: [[3.2, 3.5], [10.88, 11.25], [12.0, 12.2], [28.5, 28.85], [38.1, 38.4]] };
function bodyPose(A, clips, base, t, runs, seed) {
  let p = A.addPose(P[base], A.idle(t + seed, 0.8));
  for (const [t0, t1, name, fi, fo] of clips) { if (t < t0 || t > t1 + fo) continue; p = A.blendPose(p, P[name], smooth((t - t0) / fi) * (1 - smooth((t - t1) / fo))); }
  let rk = 0; for (const [a, b] of runs) rk = Math.max(rk, smooth((t - a) / 0.1) * (1 - smooth((t - b) / 0.12)));
  if (rk > 0) { const w = A.walk(t, { run: true, speed: 2.4 }); for (const j of ['hipL', 'hipR', 'kneeL', 'kneeR']) { const v = p[j] || [0, 0, 0]; p[j] = v.map((x, i) => lerp(x, w[j][i], rk)); } p.hipsY = lerp(p.hipsY || 0, w.hipsY, rk); p.torso = [(p.torso?.[0] || 0) + 0.25 * rk, p.torso?.[1] || 0, 0]; }
  return p;
}

// ---------------- pets: run/dive in, hit, go home
const WOLF_AT = [6.9, 15.5, 20.72, 35.0], EAGLE_AT = [9.4, 17.0, 36.5];

// ---------------- camera cuts: [start, end, mode, options]. az < 0 = from behind สปาย (sees Red's face), az > 0 = from behind Red
const CUTS = [
  [0, 2.35, 'both', { az: [-0.45, -0.2], el: 0.07, pad: [4.6, 2.4] }],
  [2.35, 4.5, 'both', { az: [0.35, 0.15], el: 0.1, pad: 2.7 }],
  [4.5, 6.35, 'both', { az: [-0.98, -0.85], el: 0.2, pad: 2.5 }],
  [6.35, 7.55, 'red', { az: [-0.45, -0.35], el: 0.1, pad: 4.6, lookY: 3.4, dx: -1.2 }],
  [7.55, 8.95, 'both', { az: [0.98, 0.85], el: 0.2, pad: 2.5 }],
  [8.95, 9.8, 'spy', { az: [0.55, 0.5], el: 0.1, pad: 4.4, lookY: 4.6, dx: 0.8 }],
  [9.8, 10.85, 'both', { az: [0.75, 0.6], el: 0.12, pad: 2.4 }],
  [10.85, 13.2, 'both', { az: [-0.3, 0.2], el: 0.05, pad: [4.2, 2.6] }],
  [13.2, 14.22, 'spy', { az: [0.75, 0.6], el: -0.04, pad: 2.9, lookY: 4.8 }],
  [14.22, 15.2, 'red', { az: [-0.35, -0.3], el: 0.06, pad: 5.2, lookY: 5.4 }],
  [15.2, 15.88, 'red', { az: [-0.5, -0.45], el: 0.1, pad: 4.6, lookY: 3.4, dx: -1.2 }],
  [15.88, 16.72, 'both', { az: [0.95, 0.88], el: 0.2, pad: 2.5 }],
  [16.72, 17.32, 'spy', { az: [0.5, 0.45], el: 0.1, pad: 4.4, lookY: 4.6, dx: 0.8 }],
  [17.32, 19.55, 'both', { az: [-0.3, 0.15], el: 0.06, pad: [4.0, 2.6] }],
  [19.55, 20.45, 'both', { az: [-0.95, -0.88], el: 0.2, pad: 2.5 }],
  [20.45, 21.05, 'red', { az: [-0.5, -0.45], el: 0.1, pad: 4.6, lookY: 3.4, dx: -1.2 }],
  [21.05, 22.4, 'red', { az: [-0.65, -0.5], el: 0.02, pad: [3.0, 2.5], lookY: [3.2, 4.0] }],
  [22.4, 24.1, 'jump', {}],
  [24.1, 25.4, 'slam', {}],
  [25.4, 26.42, 'spy', { az: [0.7, 0.6], el: -0.03, pad: 3.6, lookY: 6.0 }],
  [26.42, 28.2, 'both', { az: [-0.7, -0.5], el: 0.12, pad: 2.9 }],
  [28.2, 29.75, 'both', { az: [0.35, 0.25], el: 0.08, pad: 2.9 }],
  [29.75, 32.2, 'spy', { az: [0.72, 0.6], el: 0.0, pad: [3.0, 2.3], lookY: [4.3, 4.7] }],
  [32.2, 33.6, 'both', { az: [-0.7, -0.6], el: 0.09, pad: 2.5 }],
  [33.6, 34.5, 'red', { az: [-0.6, -0.5], el: 0.04, pad: 3.4, lookY: 3.9, dx: -0.5 }],
  [34.5, 35.35, 'red', { az: [-0.45, -0.4], el: 0.1, pad: 4.6, lookY: 3.4, dx: -1.2 }],
  [35.35, 36.2, 'both', { az: [0.95, 0.88], el: 0.2, pad: 2.5 }],
  [36.2, 37.1, 'spy', { az: [0.5, 0.45], el: 0.1, pad: 4.4, lookY: 4.6, dx: 0.8 }],
  [37.1, 39.0, 'both', { az: [-0.25, 0.2], el: 0.05, pad: [4.0, 2.6] }],
  [39.0, 41.55, 'spy', { az: [0.75, 0.62], el: 0.04, pad: [3.2, 2.3], lookY: [3.3, 3.5] }],
  [41.55, 43.35, 'spy', { az: [0.6, 0.4], el: -0.04, pad: 4.6, lookY: 6.2 }],
  [43.35, 44.6, 'both', { az: [-0.35, -0.25], el: 0.06, pad: 3.4 }],
  [44.6, 46.05, 'red', { az: [-0.3, -0.2], el: 0.1, pad: 5.6, lookY: 3.4, dx: 1.6 }],
  [46.05, T.end, 'win', {}],
  [T.end, 99, 'outro', {}],
];

function crackTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(31);
  g.strokeStyle = 'rgba(20,14,10,0.95)'; g.lineCap = 'round';
  for (let i = 0; i < 13; i++) { let x = 256, y = 256, a = (i / 13) * 6.283 + r() * 0.4; g.lineWidth = 10; for (let s = 0; s < 10; s++) { g.beginPath(); g.moveTo(x, y); a += (r() - 0.5) * 0.9; x += Math.cos(a) * (18 + r() * 12); y += Math.sin(a) * (18 + r() * 12); g.lineWidth = Math.max(2, 10 - s); g.lineTo(x, y); g.stroke(); } }
  const gr = g.createRadialGradient(256, 256, 0, 256, 256, 120); gr.addColorStop(0, 'rgba(15,10,8,0.85)'); gr.addColorStop(1, 'rgba(15,10,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

export default {
  duration: DURATION, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, createOhm, lights }) {
    const arena = createArena(scene);
    lights.key.color.set(0xffb27a); lights.key.position.set(-7, 15, 13);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd0a0ff); lights.rim.position.set(9, 11, -14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.fill.color.set(0x6a5a8a);

    // three pillars (and their fires) stand on the camera side of the ring and would block the lens: hide them
    for (const o of scene.children) { const d = Math.hypot(o.position.x, o.position.z); if (o.position.z > 7 && d > 15.5 && d < 19.3 && !o.isLight && !o.isInstancedMesh) o.traverse((c) => { if (c.isMesh || c.isPoints || c.isSprite) c.layers.disableAll(); }); }

    const spy = createViewer({ name: '@สปาย', accent: VIEWER_ACCENTS.yellow }); scene.add(spy.root);
    const red = createRival(); scene.add(red.root);
    spy.root.rotation.order = red.root.rotation.order = 'YXZ'; if (spy.tag) spy.tag.position.y = 8.0;
    const kit = {
      wolfman: F.werewolfKit(spy), sword: F.swordKit(spy, 'R'), wolf: F.wolfKit(spy, { side: -1, pos: [0, 0, 0] }), auraS: F.createAura(scene, spy, { seed: 4 }),
      vamp: F.vampireKit(red), shield: F.shieldKit(red, 'L'), eagle: F.eagleKit(red, { side: 1 }), auraR: F.createAura(scene, red, { seed: 8 }),
    };
    scene.attach(kit.wolf.group); scene.attach(kit.eagle.group);

    const fx = {
      bolts: Array.from({ length: 8 }, (_, i) => F.createBolt(scene, { seed: i + 1 })), water: F.createStream(scene, 'water', { count: 340 }), slash: F.createSlash(scene, { color: 0xfff0a0 }),
      burst: F.createBurst(scene, { count: 160, seed: 3 }), burst2: F.createBurst(scene, { count: 120, seed: 9 }),
      sparks: F.createParticles(scene, 180), blood: F.createParticles(scene, 90), charge: F.createParticles(scene, 140), dust: F.createParticles(scene, 170, { soft: true }), smoke: F.createParticles(scene, 120, { soft: true }),
    };
    const r = rng(77), ph = Array.from({ length: 400 }, () => [r(), r(), r(), r()]);
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x8a6a72, roughness: 0.95 });
    const debris = Array.from({ length: 34 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.3 + r() * 0.55, 0.25 + r() * 0.4, 0.3 + r() * 0.55, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, a: r() * 6.283, v: 4 + r() * 8, up: 7 + r() * 9, spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(-1.6, ARENA_TOP + 0.02, Z); crack.renderOrder = 2; scene.add(crack);
    const mkRing = (c) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 8, 72), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.8), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; };
    const rings = [mkRing(0xffb060), mkRing(0xffe27a), mkRing(0xfff4c0)];
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2a0).multiplyScalar(1.6), transparent: true, opacity: 1, depthWrite: false })); ball.visible = false; scene.add(ball);
    const ballHalo = F.glowSprite(0xffd23a, 1); scene.add(ballHalo);
    const boomLight = new THREE.PointLight(0xffe27a, 0, 40, 1.2); scene.add(boomLight);

    // ending: Ohm (the host) and the "?" newcomer
    const ohm = createOhm(); ohm.root.visible = false; scene.add(ohm.root);
    const ghost = createViewer({ name: '@ชื่อของคุณ', accent: VIEWER_ACCENTS.cyan }); if (ghost.tag) ghost.tag.position.y = 7.3;
    const ghostMat = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.4, metalness: 0.2, emissive: 0x2a1a5a, emissiveIntensity: 0.35 });
    ghost.root.traverse((o) => { if (o.isMesh) o.material = ghostMat; });
    const qc = textCanvas('?', { size: 300, color: '#ffe27a', stroke: '#6a3a00', strokeWidth: 16, shadow: false }), qTex = new THREE.CanvasTexture(qc); qTex.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1 * qc.height / qc.width), new THREE.MeshBasicMaterial({ map: qTex, transparent: true })); q.material.color.setScalar(1.6); q.position.set(0, 0.8, 0.97); ghost.joints.head.add(q);
    ghost.root.position.set(0, ARENA_TOP, Z - 0.6); scene.add(ghost.root);
    const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.32, 0.5, 1.2); spot.position.set(0, 16, Z + 1); spot.target.position.set(0, 0, Z - 0.6); scene.add(spot); scene.add(spot.target);

    // ---------------- HUD
    const hud = createHud(1080, 1920), H = {};
    H.flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 0 });
    const BW = 474, BY = 1752;
    const mkBar = (x0, dir, name, icons, border) => {
      const cx = x0 + dir * BW / 2;
      const back = hud.bar({ x: cx, y: BY, w: BW + 14, h: 56, color: border, z: 1 }), dark = hud.bar({ x: cx, y: BY, w: BW, h: 42, color: 0x120c18, z: 2 });
      const ghostB = hud.bar({ x: cx, y: BY, w: BW, h: 42, color: 0xffffff, z: 3 }), fill = hud.bar({ x: cx, y: BY, w: BW, h: 42, color: 0x3ad66a, z: 4 });
      const nm = hud.add(textCanvas(name, { size: 56, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, pad: 6 }), { y: BY + 70, z: 5 }); nm.mesh.position.x = x0 + dir * nm.canvas.width / 2 - dir * 12;
      const ic = hud.add(textCanvas(icons, { size: 44, stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.62)', pad: 8, radius: 26, shadow: false }), { y: BY - 74, z: 5 }); ic.mesh.position.x = x0 + dir * ic.canvas.width / 2;
      const cache = {}, num = (v) => { if (cache[v]) return cache[v]; const src = textCanvas(String(v), { size: 60, color: v <= 20 ? '#ff6a5a' : '#ffffff', stroke: '#140a00', strokeWidth: 12, pad: 4 }), c = document.createElement('canvas'); c.width = 180; c.height = 110; c.getContext('2d').drawImage(src, 90 - src.width / 2, 55 - src.height / 2); return (cache[v] = c); };
      const n = hud.add(num(196), { x: x0 + dir * (BW - 62), y: BY + 70, z: 5 });
      return { back, dark, ghostB, fill, nm, ic, n, num, x0, dir, cur: 196 };
    };
    H.spy = mkBar(38, 1, 'สปาย', SPY.picks.map((p) => p.slot.icon).join(''), 0xffd23a); H.red = mkBar(1042, -1, 'เรด', RED.picks.map((p) => p.slot.icon).join(''), 0xe0242c); H.BW = BW; H.BY = BY;
    H.rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 46, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 8, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', borderWidth: 4, pad: 12, radius: 26 }), { x: 540, y: 1672, z: 6, opacity: 0 }));
    // floating numbers for every event of the log
    H.nums = EV.map((e) => {
      const heal = e.type === 'heal', big = e.crit || e.mult > 1 || e.kind === 'ult';
      const txt = e.type === 'block' ? 'กันได้!' : heal ? `+${e.amount}` : `-${e.amount}`;
      const main = hud.add(textCanvas(txt, { size: e.type === 'block' ? 170 : heal ? 74 : big ? 165 : 120, color: e.type === 'block' ? '#8fe8ff' : heal ? '#7dffa0' : e.crit ? '#ffd23a' : e.mult > 1 ? '#fff08a' : '#ffffff', stroke: e.type === 'block' ? '#06304a' : heal ? '#06301a' : big ? '#8a0a0a' : '#140a00', strokeWidth: heal ? 12 : big || e.type === 'block' ? 24 : 18 }), { z: 7, opacity: 0 });
      const words = [e.crit ? 'คริติคอล!' : '', e.mult > 1 ? `แพ้ทาง ×${e.mult}` : ''].filter(Boolean).join('  ');
      const sub = words ? hud.add(textCanvas(words, { size: 74, color: e.crit ? '#ffffff' : '#ffe27a', stroke: '#8a0a0a', strokeWidth: 16 }), { z: 7, opacity: 0 }) : null;
      return { e, main, sub };
    });
    const big = (s, o, at) => hud.add(textCanvas(s, o), { x: 540, z: 8, opacity: 0, ...at });
    H.ultR = big('💥 กระโดดทุบพื้น!', { size: 104, color: '#ff8a5a', stroke: '#2a0500', strokeWidth: 20 }, { y: 1500 });
    H.ultS = big('💣 ระเบิดพลัง!', { size: 124, color: '#ffe14a', stroke: '#3a1400', strokeWidth: 22 }, { y: 560 });
    H.rage = big('คลั่ง!', { size: 180, color: '#ff4a3a', stroke: '#1a0000', strokeWidth: 26 }, { y: 1470 });
    H.nine = big('9', { size: 420, color: '#ff5a4a', stroke: '#ffffff', strokeWidth: 26 }, { x: 225, y: 1290 });
    H.nineSub = big('เลือดเหลือ', { size: 74, color: '#ffffff', stroke: '#3a0000', strokeWidth: 14 }, { x: 235, y: 1540 });
    H.ko = big('K.O.', { size: 300, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 34 }, { y: 1380 });
    H.win = big('สปายชนะ!', { size: 180, color: '#ffd84a', stroke: '#5a1a00', strokeWidth: 24 }, { y: 1500 });
    H.winSub = big('🏆 คนดูล้มเรดได้!', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 14 }, { y: 1350 });
    H.cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12 }, { y: 1700 });
    H.cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12 }, { y: 1590 });
    H.cta2 = big('อยากมาอยู่ในนี้?', { size: 104, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14 }, { y: 1690 });
    H.btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56 }, { y: 360 });
    H.btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12 }, { y: 232 });
    H.subs = createSubs(hud, subCues('fight'));
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, spy, red, ohm, ghost, q, spot, kit, fx, ph, debris, crack, rings, ball, ballHalo, boomLight, H, col: new THREE.Color(), lights, stage };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, spy, red, ohm, kit, fx, ph, col, H, lights } = S;
    const prog = (a, b, e) => A.progress(t, a, b, e), v = (x, y, z) => new THREE.Vector3(x, y, z);
    arena.update(t);
    const outro = t >= T.end;

    // ================= light: the arena dims while lightning gathers, flashes when it strikes =================
    const dim = Math.max(prog(13.25, 13.9) * (1 - prog(14.36, 14.7)), prog(25.5, 26.0) * (1 - prog(26.75, 27.1)) * 0.8, prog(41.6, 42.4) * (1 - prog(44.4, 45.2)));
    const flashAt = (t0, d = 0.28) => (t >= t0 && t < t0 + d ? 1 - (t - t0) / d : 0);
    const strike = Math.max(flashAt(14.36, 0.4), flashAt(26.75, 0.5), flashAt(43.65, 0.45), flashAt(5.15) * 0.4, flashAt(20.05) * 0.4, flashAt(33.75) * 0.25, t > 42 && t < 43.4 ? Math.max(0, Math.sin(t * 23) * Math.sin(t * 7.3)) * 0.35 : 0);
    lights.key.intensity = 2.7 * (1 - dim * 0.72) + strike * 2.5; lights.rim.intensity = 2.1 * (1 - dim * 0.4); lights.hemi.intensity = 1.1 * (1 - dim * 0.55) + strike * 1.2; lights.fill.intensity = 0.6;
    S.stage.renderer.toneMappingExposure = 1.1 * (1 - dim * 0.22);

    // ================= bodies =================
    const sx = kx(t, SX), rx = kx(t, RX), sy = spyY(t), ry = redY(t), lieR = redLie(t), lieS = spyLie(t);
    if (!outro) {
      spy.root.position.set(sx, ARENA_TOP + sy, Z); const face = t > T.win - 0.2 ? smooth((t - T.win + 0.2) / 0.5) : 0;
      spy.root.rotation.set(-lieS, lerp(Math.PI / 2 - 0.32, 0.25, face), 0);
      red.root.visible = true; red.root.position.set(rx, ARENA_TOP + ry + lieR * 0.62, Z); red.root.rotation.set(-lieR * Math.PI / 2, -Math.PI / 2 + 0.32, 0);
      let ps = bodyPose(A, SPY_CLIPS, 'ready', t, RUN.spy, 0), pr = bodyPose(A, RED_CLIPS, 'guard', t, RUN.red, 1.3);
      // electrocuted: Red shakes while the lightning runs through his water
      const shock = Math.max(t > 5.05 && t < 6.05 ? 1 : 0, t > 14.36 && t < 15.05 ? 1 : 0, t > 20.0 && t < 20.5 ? 1 : 0, t > 26.75 && t < 27.6 ? 0.7 : 0, t > 43.62 && t < 45.5 ? 1 : 0);
      if (shock) { const j = Math.sin(t * 97) * 0.13 * shock, j2 = Math.sin(t * 121 + 1) * 0.15 * shock; pr = A.addPose(pr, { shoulderL: [j, 0, j2], shoulderR: [j2, 0, j], head: [j * 0.7, j2, 0], torso: [j2 * 0.4, 0, j * 0.4] }); }
      if (t > 41.75 && t < 43.4) ps = A.addPose(ps, { torso: [Math.sin(t * 70) * 0.02, 0, 0], shoulderR: [Math.sin(t * 83) * 0.03, 0, 0] });
      if (t > 39.1 && t < 41.4) ps = A.addPose(ps, { torso: [Math.sin(t * 6.5) * 0.05, 0, 0] });                       // panting
      if (t > T.win) ps = A.addPose(ps, { hipsY: Math.abs(Math.sin((t - T.win) * 5)) * 0.3 * (1 - prog(47.8, 48.4)) });
      spy.setPose(ps); red.setPose(pr);
      spy.setExpression(t < 3.6 ? 'determined' : t < 4.5 ? 'surprised' : t < 7.7 ? 'smirk' : t < 10.8 ? 'scared' : t < 13.2 ? 'determined' : t < 15.9 ? 'angry' : t < 19.5 ? 'surprised' : t < 22.4 ? 'determined' : t < 25.4 ? 'scared' : t < 29 ? 'angry' : t < 30.2 ? 'sad' : t < 33.7 ? 'angry' : t < 35.3 ? 'surprised' : t < 39 ? 'scared' : t < 41.6 ? 'sad' : t < 46 ? 'angry' : 'happy', A.isBlinking(t));
      red.setExpression(t < 1.2 ? 'smirk' : t < 3 ? 'surprised' : t < 5 ? 'smirk' : t < 7.5 ? 'scared' : t < 13.8 ? 'smirk' : t < 15.9 ? 'scared' : t < 19.9 ? 'happy' : t < 22.1 ? 'sad' : t < 26.5 ? 'angry' : t < 28 ? 'surprised' : t < 33.7 ? 'angry' : t < 34.7 ? 'happy' : t < 37.5 ? 'angry' : t < 41.5 ? 'smirk' : t < T.ko ? 'scared' : 'sad', t > T.land ? true : A.isBlinking(t, 2));
    }
    const rage = t > T.rage ? smooth((t - T.rage) / 0.3) * (outro ? 0 : 1 - prog(T.win - 0.5, T.win)) : 0;
    kit.wolfman.set(1, t, { rage });
    const lit = Math.max(prog(13.4, 13.9) * (1 - prog(14.6, 15.2)), prog(25.6, 26.2) * (1 - prog(26.7, 27)), prog(32.7, 33) * (1 - prog(34.1, 34.5)) * 0.6, prog(41.8, 42.6) * (1 - prog(45, 45.6)), rage * 0.25);
    kit.sword.set(outro ? 1 - prog(T.you - 0.6, T.you - 0.3) : 1, { charge: lit });
    const vel = Math.abs(kx(t + 0.03, RX) - kx(t - 0.03, RX)) / 0.06;
    kit.vamp.set(1, t, { wind: outro ? 0 : Math.min(1.1, vel * 0.05 + (t > T.ultR && t < T.slam ? 0.9 : 0)) * (1 - lieR), batsK: Math.max(prog(7.9, 8.4) * (1 - prog(10.4, 10.9)), prog(21.6, 22.2) * (1 - prog(24, 24.3))) });
    kit.shield.set(outro ? 0 : 1, { hit: Math.max(flashAt(33.75, 0.5), t > 33.0 && t < 34.15 ? 0.5 + 0.3 * Math.sin(t * 60) : 0, ...[3.62, 12.28, 18.66, 29.0, 38.5].map((h) => flashAt(h, 0.22) * 0.8)) });
    const castK = Math.max(prog(4.6, 4.95) * (1 - prog(5.9, 6.2)), lit);
    kit.auraS.update(t, { lightning: outro ? 0.4 : 0.55 + castK * 0.6 + rage * 0.25 });
    const beamK = Math.max(prog(7.6, 7.85) * (1 - prog(8.8, 9.1)), prog(15.9, 16.05) * (1 - prog(16.55, 16.75)), prog(35.35, 35.5) * (1 - prog(36.0, 36.2)));
    kit.auraR.update(t, { water: outro ? 0 : (0.55 + beamK * 0.5) * (1 - lieR) });

    // ================= pets =================
    const wg = kit.wolf.group, eg = kit.eagle.group;
    { // wolf: waits behind สปาย, sprints in, bites, jumps back
      const homeX = outro ? 4.4 : clampX(sx - 2.3), home = v(homeX, 0, Z - 2.6); let p = home, y = 0, run = 0, turn = 0;
      for (const h of WOLF_AT) if (t > h - 0.6 && t < h + 1.0) {
        const from = v(kx(h - 0.6, SX) - 2.3, 0, Z - 2.6), to = v(kx(h, RX) - 1.9, 0, Z + 0.5);
        if (t < h) { const k = (t - h + 0.6) / 0.6; p = from.lerp(to, k * k * (3 - 2 * k)); y = k > 0.6 ? Math.sin(Math.PI * 0.5 * (k - 0.6) / 0.4) * 2.3 : 0; run = 1; }
        else { const k = clamp01((t - h - 0.18) / 0.8); p = to.lerp(home, smooth(k)); y = 2.3 * (1 - clamp01((t - h) / 0.3)) + Math.sin(Math.PI * k) * 0.8; turn = 0; run = k > 0 && k < 1 ? 1 : 0; }
      }
      kit.wolf.set(1, t, { run, howl: Math.max(prog(30.7, 31) * (1 - prog(31.8, 32.1)), prog(T.win + 0.3, T.win + 0.6) * (1 - prog(47.8, 48.1))) });
      wg.position.set(p.x, ARENA_TOP + y, p.z); wg.rotation.set(y > 0.3 ? -0.3 : 0, outro ? -0.2 : Math.PI / 2 - 0.25 + turn, 0);
    }
    { // eagle: circles above Red, dives on สปาย, climbs back
      kit.eagle.set(outro ? 0 : 1, t, { dive: Math.max(...EAGLE_AT.map((h) => smooth((t - h + 0.5) / 0.15) * (1 - smooth((t - h - 0.02) / 0.15)))) });
      const home = (tt) => v(kx(tt, RX) * 0.6 + 2.6 + Math.sin(tt * 0.9) * 0.8, ARENA_TOP + 9.6 + Math.sin(tt * 2.2) * 0.3 + 6 * smooth((tt - 21) / 0.6) * (1 - smooth((tt - 28) / 0.8)), Z - 1.8 - 6 * smooth((tt - 21) / 0.6) * (1 - smooth((tt - 28) / 0.8)) + Math.cos(tt * 0.9) * 0.6);
      let p = home(t), yaw = -Math.PI / 2 + 0.4;
      for (const h of EAGLE_AT) if (t > h - 0.55 && t < h + 1.1) {
        const to = v(kx(h, SX) + 1.0, ARENA_TOP + 5.6, Z + 0.4);
        if (t < h) { const k = (t - h + 0.55) / 0.55; p = home(h - 0.55).lerp(to, k * k); }
        else { const k = (t - h) / 1.1, over = v(to.x - 4, 11, Z - 3); const a = to.clone().lerp(over, clamp01(k * 2)), b = over.clone().lerp(home(t), clamp01(k * 2 - 1)); p = k < 0.5 ? a : b; yaw = k < 0.4 ? yaw : lerp(yaw, yaw + 6.283, smooth((k - 0.4) / 0.6)); }
      }
      if (t > T.ko) { p.y += (t - T.ko) * 14; p.x += (t - T.ko) * 2; }
      eg.position.copy(p); eg.rotation.y = yaw;
    }

    // ================= effects =================
    const chestR = v(rx, ARENA_TOP + ry + lerp(3.4, 1.0, lieR), Z), chestS = v(sx, ARENA_TOP + sy + (t > 39 && t < 41.5 ? 2.6 : 3.6), Z);
    spy.root.updateMatrixWorld(true); red.root.updateMatrixWorld(true);
    const palmS = F.handOf(spy, 'L').localToWorld(v(0, -0.6, 0)), palmR = F.handOf(red, 'R').localToWorld(v(0, -0.6, 0)), shieldP = F.handOf(red, 'L').localToWorld(v(0, -0.95, 0)), tip = kit.sword.tipWorld(v(0, 0, 0));
    const fr = Math.floor(t * 16), zr = rng(fr * 31 + 5); zr(); zr();
    const B = fx.bolts.map(() => null), on = (a, b) => t >= a && t < b, fl = 0.75 + 0.25 * Math.sin(t * 77);
    const around = (i, c, s = 1) => { const p = () => v(c.x + (zr() - 0.5) * 3.2 * s, Math.max(ARENA_TOP + 0.1, c.y + (zr() - 0.5) * 5 * s), c.z + (zr() - 0.2) * 1.6 * s); B[i] = [p(), p(), 0.8, 0.35]; };
    if (on(5.0, 5.95)) { B[0] = [palmS, chestR, fl, 0.9]; B[1] = [palmS, v(chestR.x, chestR.y - 1.4, chestR.z), fl * 0.7, 0.5]; around(2, chestR); around(3, chestR); }
    if (on(13.7, 14.36)) { B[0] = [v(tip.x - 2, 21, tip.z - 6), tip, fl, 0.7]; around(1, tip, 0.5); }
    if (on(14.3, 15.0)) { const k = 1 - prog(14.75, 15.0); for (let i = 0; i < 3; i++) B[i] = [v(rx + (i - 1) * 4, 24, Z - 5), i ? v(rx + (i === 1 ? 0.6 : -0.7), ARENA_TOP + 0.1, Z) : chestR, k * fl, i ? 0.8 : 1.9]; around(3, chestR); around(4, chestR); around(5, chestR); }
    if (on(19.95, 20.42)) { B[0] = [palmS, chestR, fl, 0.9]; around(1, chestR); around(2, chestR); }
    if (on(26.75, 27.7)) { const k = 1 - prog(27.2, 27.7), c = v(BX, ARENA_TOP + 3, Z); for (let i = 0; i < 6; i++) { const a = zr() * 6.283; B[i] = [c, v(c.x + Math.cos(a) * 9, ARENA_TOP + zr() * 10, c.z + Math.sin(a) * 5), k, 0.9]; } around(6, chestR); }
    if (on(33.0, 34.12)) { B[0] = [palmS, shieldP, fl, 1.1]; B[1] = [palmS, shieldP, fl * 0.7, 0.6]; for (let i = 2; i < 6; i++) { const a = -0.4 + zr() * 3.0; B[i] = [shieldP, v(shieldP.x - 1 - zr() * 2.5, Math.max(ARENA_TOP, shieldP.y + Math.sin(a) * 4.5), shieldP.z + (zr() - 0.3) * 4), fl * prog(33.3, 33.6), 0.4]; } }
    if (on(42.0, 43.36)) { const k = prog(42.0, 42.3); B[0] = [v(tip.x - 3, 24, tip.z - 7), tip, k * fl, 1.0]; B[1] = [v(tip.x + 4, 24, tip.z - 6), tip, k * (Math.sin(t * 31) > -0.2 ? 1 : 0), 0.8]; around(2, tip, 0.5); around(3, chestS, 0.9); }
    if (on(43.6, 45.3)) { const k = 1 - prog(44.9, 45.3); if (t < 44.5) for (let i = 0; i < 3; i++) B[i] = [v(rx + (i - 1) * 5, 24, Z - 5 - i), i ? v(rx + (i === 1 ? 0.8 : -0.8), ARENA_TOP + 0.1, Z) : chestR, k, i ? 1.0 : 2.4]; if (t < 44.3) B[3] = [tip, chestR, 1, 1.0]; for (let i = 4; i < 8; i++) around(i, chestR, k); }
    if (rage > 0.5 && on(30.7, 32.1)) { around(0, chestS, 1.1); around(1, chestS, 1.1); }
    B.forEach((b, i) => (b ? fx.bolts[i].update(t, b[0], b[1], b[2], { w: b[3] }) : fx.bolts[i].hide()));

    // water beam (three times)
    { const bk = beamK, wt = t < 12 ? [7.72, 8.2] : t < 25 ? [15.95, 16.25] : [35.42, 35.75]; fx.water.update(t, palmR, chestS, bk, { scale: 1.35, head: clamp01((t - wt[0]) / (wt[1] - wt[0])) }); }
    // sword trail
    { const h = [1.24, 11.42, 17.85, 37.7, 43.65].find((x) => t >= x - 0.06 && t < x + 0.3); fx.slash.update(t, h == null ? null : h - 0.06, v(sx + 0.6, ARENA_TOP + sy + 3.6, Z + 1.3), [0, -0.25, 0], { scale: 1.25, dur: 0.3 }); }
    // sparks at the latest hit
    { const e = EV.filter((x) => x.type !== 'heal' && x.t <= t && t < x.t + 0.5).pop();
      for (let i = 0; i < fx.sparks.count; i++) {
        if (!e) { fx.sparks.hide(i); continue; }
        const a = t - e.t, [p0, p1, p2] = ph[i], an = p0 * 6.283, sp = 3 + p1 * 7, c = e.type === 'block' ? shieldP : e.to === 'red' ? chestR : chestS, k = 1 - a / 0.5;
        col.set(e.type === 'block' ? 0xa0e8ff : e.kind === 'power' && e.to === 'spy' ? 0x6ac8ff : e.kind === 'power' || e.kind === 'ult' ? 0xffe27a : e.crit ? 0xffb030 : 0xfff0d0);
        const el = (p2 - 0.35) * 2.2; fx.sparks.set(i, c.x + Math.cos(an) * sp * a, Math.max(ARENA_TOP, c.y + el * sp * a - a * a * 6), c.z + 0.6 + Math.sin(an) * sp * a * 0.7, 0.34 * k * (e.crit ? 1.4 : 1), k, col);
      } fx.sparks.commit(); }
    // lifesteal: red drops fly from สปาย to Red
    { const e = EV.filter((x) => x.type === 'heal' && x.t - 0.3 <= t && t < x.t + 0.75).pop(), n = fx.blood.count;
      for (let i = 0; i < n; i++) {
        if (!e) { fx.blood.hide(i); continue; }
        const [p0, p1, p2] = ph[i], u = clamp01((t - e.t + 0.3 - p0 * 0.35) / 0.65); if (u <= 0 || u >= 1) { fx.blood.hide(i); continue; }
        const s = smooth(u), sw = Math.sin(u * Math.PI); col.set(p2 < 0.3 ? 0xff8a8a : 0xff1a2a);
        fx.blood.set(i, lerp(chestS.x, chestR.x, s) + (p1 - 0.5) * 1.2 * sw, lerp(chestS.y, chestR.y, s) + sw * (1.2 + p2 * 1.6), Z + 0.4 + (p0 - 0.5) * 2 * sw, 0.42 * (0.5 + sw * 0.5), 1, col);
      } fx.blood.commit(); }
    // energy sucked in while charging (red before his jump, yellow for สปาย)
    { const c = on(21.4, 22.4) ? [21.4, 22.4, chestR, 0xff3a3a] : on(25.55, 26.4) ? [25.55, 26.4, v(sx, ARENA_TOP + 9.0, Z), 0xffe27a] : on(41.8, 43.4) ? [41.8, 43.4, tip, 0xfff0a0] : null;
      for (let i = 0; i < fx.charge.count; i++) { if (!c) { fx.charge.hide(i); continue; } const [p0, p1, p2] = ph[i], u = (t * 1.6 + p0) % 1, rr = (1 - u) * (3.5 + p1 * 3), a = p1 * 6.283 + u * 2.5, b = (p2 - 0.4) * 2.4; col.set(c[3]); fx.charge.set(i, c[2].x + Math.cos(a) * rr, Math.max(ARENA_TOP, c[2].y + b * rr * 0.7), c[2].z + Math.sin(a) * rr, 0.3 * (0.4 + u), Math.sin(Math.PI * u) * smooth((t - c[0]) / 0.3), col); } fx.charge.commit(); }
    // สปาย's bomb: grows over his head, flies, explodes
    { const grow = prog(25.6, 26.35), fly = clamp01((t - T.throwB) / (T.boom - T.throwB)), ex = t - T.boom; const show = t > 25.6 && ex < 0.7;
      S.ball.visible = S.ballHalo.visible = show;
      if (show) {
        const p = v(lerp(-7.15, BX, fly), ARENA_TOP + lerp(9.0, 3.0, fly * fly), Z), s = ex > 0 ? 1.3 + eout(clamp01(ex / 0.5)) * 5.2 : grow * (1.25 + Math.sin(t * 40) * 0.08);
        S.ball.position.copy(p); S.ball.scale.setScalar(Math.max(1e-3, s)); S.ball.material.opacity = ex > 0 ? Math.pow(1 - clamp01(ex / 0.7), 2) * 0.85 : 0.95;
        S.ballHalo.position.copy(p); S.ballHalo.scale.setScalar(s * (ex > 0 ? 3 : 4.2)); S.ballHalo.material.opacity = ex > 0 ? 1 - clamp01(ex / 0.7) : 0.9;
      }
      S.boomLight.position.set(t < 25.5 ? -1.6 : BX, 6, Z + 4); S.boomLight.intensity = flashAt(T.boom, 0.7) * 160 + flashAt(T.slam, 0.3) * 60; }
    // ground pound: crack, rocks, shock rings, dust
    { const sa = t - T.slam; S.crack.material.opacity = sa > 0 && !outro ? Math.min(1, sa * 10) : 0;
      S.debris.forEach(({ m, a, v: vv, up, spin }) => { const o = sa > 0 && sa < 1.5; m.visible = o; if (!o) return; m.position.set(-1.6 + Math.cos(a) * vv * sa, ARENA_TOP + 0.15 + Math.max(0, up * sa - 13 * sa * sa), Z + Math.sin(a) * vv * sa); m.rotation.set(spin[0] * sa, spin[1] * sa, spin[2] * sa); m.scale.setScalar(1 - prog(25.4, 25.8)); });
      const ringAt = [[T.slam, -1.6, 8, 0.8], [T.boom, BX, 8.5, 0.7], [43.65, 4.2, 7, 0.7]];
      S.rings.forEach((m, i) => { const [t0, x, size, d] = ringAt[i], k = (t - t0) / d; m.visible = k > 0 && k < 1; if (!m.visible) return; const s = 0.5 + eout(k) * size; m.position.set(x, ARENA_TOP + 0.3, Z); m.scale.set(s, s, 1.5); m.material.opacity = (1 - k) * 0.9; });
      const D = [[T.slam, -1.6, 1], [T.boom, BX, 1], [27.45, 7.5, 0.5], [T.land, 8.0, 0.6]].filter(([x]) => t >= x && t < x + 2.2).pop();
      for (let i = 0; i < fx.dust.count; i++) { if (!D) { fx.dust.hide(i); continue; } const a = t - D[0], [p0, p1, p2] = ph[i], an = p0 * 6.283, d = (1 - Math.exp(-a * 2.6)) * (3 + p1 * 7) * D[2]; col.set(0xa58a90); fx.dust.set(i, D[1] + Math.cos(an) * d, ARENA_TOP + 0.3 + p2 * 2.2 * (1 - Math.exp(-a * 3)) * D[2], Z + Math.sin(an) * d * 0.8, (0.8 + a * 1.1) * D[2] ** 0.3, 0.38 * (1 - a / 2.2), col); }
      fx.dust.commit();
      for (let i = 0; i < fx.smoke.count; i++) { // smoke after the bomb and from the KO'd Red
        const bomb = t > T.boom && t < 29.2, end = t > 44.6 && !outro; if (!bomb && !end) { fx.smoke.hide(i); continue; }
        const [p0, p1, p2] = ph[i + 60];
        if (bomb) { const a = t - T.boom, an = p0 * 6.283, d = (1 - Math.exp(-a * 1.8)) * (1.5 + p1 * 6); col.setRGB(0.32, 0.28, 0.33); fx.smoke.set(i, BX + 0.8 + Math.cos(an) * d, ARENA_TOP + 0.6 + Math.pow(p2, 1.6) * 6.5 * (1 - p1 * 0.75) * (1 - Math.exp(-a * 1.5)) + a * 0.5, Z - 0.8 + Math.sin(an) * d * 0.6, 1.0 + ph[i][3] * 1.6 + a * 1.1, 0.17 * Math.min(1, a * 3) * (1 - prog(28.1, 29.2)), col); }
        else { const age = (t * 0.55 + p0) % 1; col.setRGB(0.3, 0.3, 0.33); fx.smoke.set(i, rx + (p1 - 0.5) * 3, chestR.y + age * 3.6, Z + (p2 - 0.5) * 1.6, 0.5 + age * 1.5, 0.4 * (1 - age) * Math.min(1, (t - 44.6) * 2), col); }
      } fx.smoke.commit(); }
    // big bursts
    { const L = [[14.36, 'red', 0xffe27a, 1.2], [T.slam, 'mid', 0xffa050, 1.3], [T.boom, 'boom', 0xffe27a, 1.7], [T.block, 'red', 0x8fe0ff, 0.55], [43.65, 'red', 0xffe27a, 1.6]].filter(([x]) => t >= x).pop(); const c = L && (L[1] === 'red' ? v(kx(L[0], RX), ARENA_TOP, Z) : v(L[1] === 'boom' ? BX : -1.6, ARENA_TOP, Z)); fx.burst.update(t, L ? L[0] : null, c || chestR, L ? L[2] : 0xffffff, L ? L[3] : 1);
      const M = [[T.ultR, v(5, ARENA_TOP, Z), 0xff5a3a, 1], [T.rage, v(-6.3, ARENA_TOP, Z), 0xff3a2a, 1.1], [T.win, v(0.2, ARENA_TOP, Z), 0xffe27a, 1.2]].filter(([x]) => t >= x).pop(); fx.burst2.update(t, M ? M[0] : null, M ? M[1] : chestR, M ? M[2] : 0xffffff, M ? M[3] : 1); }

    // ================= ending =================
    ohm.root.visible = outro; S.ghost.root.visible = false; S.spot.intensity = 0;
    if (outro) {
      const apart = prog(T.you - 0.45, T.you + 0.15), gk = prog(T.you, T.you + 0.55, A.ease.linear), step = Math.sin(Math.PI * apart);
      red.root.visible = false;
      ohm.root.position.set(lerp(-1.75, -3.25, apart), ARENA_TOP, Z + 1.2); ohm.root.rotation.y = lerp(0.12, 0.28, apart);
      spy.root.position.set(lerp(1.75, 3.25, apart), ARENA_TOP, Z + 1.2); spy.root.rotation.set(0, lerp(-0.12, -0.28, apart), 0);
      const hopIn = Math.max(0, 1 - (t - T.end) / 0.35);
      const walk = A.walk(t, { speed: 1.8, amount: step * 0.8 });
      let po = A.poseAt([[T.end, 'relaxed'], [T.end + 0.35, P.pointCam], [50.9, P.pointCam], [51.3, 'relaxed'], [T.you, 'relaxed'], [T.you + 0.4, P.presentL], [53.3, P.presentL], [53.7, P.pointCam]], t);
      let ps = A.poseAt([[T.end, P.victorySword], [T.end + 0.6, P.swordRest], [T.you, P.swordRest], [T.you + 0.4, { ...P.presentR, shoulderR: [-0.9, 0, -0.5] }], [54.2, { ...P.presentR, shoulderR: [-0.9, 0, -0.5] }], [54.7, { shoulderL: [-0.3, 0, 2.3], elbowL: [-0.7, 0, 0], shoulderR: [0.05, 0, -0.12], head: [0, 0.05, 0] }]], t);
      const addW = (p) => A.addPose(A.addPose(p, A.idle(t)), { hipL: walk.hipL, hipR: walk.hipR, kneeL: walk.kneeL, kneeR: walk.kneeR, hipsY: hopIn * 0.4 });
      ohm.setPose(addW(po)); spy.setPose(addW(ps)); ohm.setExpression('happy', A.isBlinking(t)); spy.setExpression('happy', A.isBlinking(t, 1));
      wg.position.set(lerp(4.6, 5.4, apart), ARENA_TOP, Z - 1.8); wg.rotation.set(0, -0.35, 0);
      S.ghost.root.visible = gk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(gk))); S.ghost.root.position.y = ARENA_TOP + Math.max(0, Math.sin(Math.PI * gk)) * 0.8;
      S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = gk * 120;
      spy.root.updateMatrixWorld(true);
    }

    // ================= camera =================
    const cut = CUTS.find(([a, b]) => t >= a && t < b), [c0, c1, mode, o] = cut, k = clamp01((t - c0) / Math.max(0.01, Math.min(c1, DURATION) - c0));
    const val = (x) => (Array.isArray(x) ? lerp(x[0], x[1], smooth(k)) : x), fov = 46, th = Math.tan((fov / 2) * Math.PI / 180) * (9 / 16);
    let pos, look, f = fov;
    if (mode === 'both' || mode === 'spy' || mode === 'red') {
      // average over a short window so the framing glides instead of snapping with every knock-back
      let mx = 0, sep = 0; const N = 6; for (let i = 0; i < N; i++) { const tt = Math.max(c0, Math.min(c1, t + (i - 2) * 0.12)), a = kx(tt, SX), b = kx(tt, RX); mx += (a + b) / 2 / N; sep += Math.abs(b - a) / N; }
      const az = val(o.az), pad = val(o.pad), half = mode === 'both' ? (sep / 2) * Math.cos(az) + pad : pad, d = Math.min(half / th, 18), fv = Math.min(68, 2 * Math.atan(half / d / (9 / 16)) * 180 / Math.PI); f = fv;
      const follow = (K) => { let s = 0; for (let i = 0; i < N; i++) s += kx(Math.max(c0, Math.min(c1, t + (i - 2) * 0.12)), K) / N; return s; };
      const cx = (mode === 'both' ? mx : follow(mode === 'spy' ? SX : RX)) + (o.dx || 0), ly = ARENA_TOP + (o.lookY != null ? val(o.lookY) : 3.7);
      look = [cx, ly, Z]; pos = [cx + Math.sin(az) * Math.cos(o.el) * d, Math.max(0.9, ly + Math.sin(o.el) * d), Z + Math.cos(az) * Math.cos(o.el) * d];
    } else if (mode === 'jump') { // low behind สปาย: Red goes up, hangs, comes down at us
      pos = [-9.6, 1.6, Z + 9.5]; const ly = lerp(3.6, ARENA_TOP + ry + 2, smooth((t - 22.4) / 0.4)); look = [lerp(2, rx, 0.75), ly + 1.4 * smooth((t - 22.6) / 0.5), Z]; f = 58;
    } else if (mode === 'slam') { pos = [1.5 + k * 1.5, 11.5 - k * 1.5, Z + 17.5]; look = [-3.2, 2.2, Z]; f = 48;
    } else if (mode === 'win') { const a = lerp(0.75, -0.35, eout(k)); pos = [0.2 + Math.sin(a) * 14, 2.0 + k * 0.8, Z + Math.cos(a) * 14]; look = [0.2, 5.8, Z]; f = 48;
    } else { const p2 = smooth((t - T.you + 0.4) / 0.8); pos = [0.4, 4.6 + p2 * 0.4, Z + lerp(16.5, 21.5, p2) - k * 0.8]; look = [0, lerp(5.0, 5.1, p2), Z]; f = 46; }
    const shakeAt = (t0, amp, d = 0.45) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    let sh = 0; for (const e of EV) if (e.type !== 'heal') sh += shakeAt(e.t, e.kind === 'ult' ? 0.6 : e.kind === 'power' && e.to === 'red' ? 0.28 : e.crit ? 0.26 : 0.12);
    sh += shakeAt(T.land, 0.35) + shakeAt(27.45, 0.25) + (t > 42 && t < 43.4 ? 0.05 : 0) + (t > 21.9 && t < 22.4 ? 0.07 : 0) + (t > 30.6 && t < 31.6 ? 0.06 : 0) + (t > 43.65 && t < 44.5 ? 0.12 : 0);
    camera.position.set(pos[0] + Math.sin(t * 61) * sh, pos[1] + Math.cos(t * 53) * sh, pos[2] + Math.sin(t * 47) * sh * 0.5);
    camera.fov = f; camera.updateProjectionMatrix(); camera.lookAt(...look); camera.rotation.z += Math.sin(t * 1.3) * 0.003; camera.updateMatrixWorld(true);

    if (spy.tag) { const close = (mode === 'spy' && val(o.pad) < 3.7) || (t > 22.35 && t < 24.2) || (t > 25.4 && t < 26.42) || (t > 44.9 && t < T.end); spy.tag.visible = !close; spy.tag.position.y = outro ? 7.9 : 8.0; }

    // ================= HUD =================
    const barsOn = t < T.win - 0.1 ? 1 : 0;
    H.flash.set({ opacity: Math.max(flashAt(14.36, 0.16) * 0.55, flashAt(26.75, 0.22) * 0.8, flashAt(43.65, 0.2) * 0.75, flashAt(T.slam, 0.1) * 0.4, flashAt(T.block, 0.1) * 0.12) });
    for (const who of ['spy', 'red']) {
      const b = H[who], hp = hpAt(who, t), e = EV.filter((x) => x.t <= t && x.to === who).pop(), before = e ? hpAt(who, e.t - 1e-4) : hp;
      const shown = e ? lerp(before, hp, eout(clamp01((t - e.t) / 0.18))) : hp;
      // white "just lost" part catches up slowly
      let lag = MAX[who]; { const h = EV.filter((x) => x.t <= t && x.to === who && x.type === 'hit').pop(); lag = h ? lerp(hpAt(who, h.t - 1e-4), hp, smooth((t - h.t - 0.35) / 0.4)) : hp; }
      const fr1 = shown / MAX[who], fr2 = Math.max(fr1, lag / MAX[who]), jig = e && e.type === 'hit' && t - e.t < 0.25 ? Math.sin(t * 90) * 8 * (1 - (t - e.t) / 0.25) : 0;
      b.fill.set({ x: b.x0 + b.dir * H.BW * fr1 / 2 + jig, sx: fr1, opacity: barsOn }); b.fill.mesh.material.color.set(fr1 > 0.5 ? 0x35d05f : fr1 > 0.3 ? 0xffa51f : 0xff2a2a); if (fr1 <= 0.3) b.fill.mesh.material.color.multiplyScalar(1 + 0.35 * Math.sin(t * 12));
      b.ghostB.set({ x: b.x0 + b.dir * H.BW * fr2 / 2 + jig, sx: fr2, opacity: barsOn }); b.dark.set({ opacity: barsOn * 0.92 }); b.back.set({ opacity: barsOn });
      if (b.cur !== hp) { b.n.replace(b.num(hp)); b.cur = hp; }
      b.n.set({ scale: 1 + (e && e.type === 'hit' ? 0.5 * (1 - clamp01((t - e.t) / 0.3)) : 0), opacity: barsOn }); b.nm.set({ opacity: barsOn }); b.ic.set({ opacity: barsOn });
    }
    H.rounds.forEach((h, i) => { const a = ROUND_AT[i], b = ROUND_AT[i + 1] ?? T.ko; h.set({ scale: t >= a && t < b ? Math.max(0.01, popScale(t, a, { dur: 0.3 })) : 0, opacity: t >= a && t < b ? 1 : 0 }); });
    const toScreen = (p) => { const n = p.project(camera); return [clampPx((n.x + 1) / 2 * 1080), (n.y + 1) / 2 * 1920]; };
    for (const { e, main, sub } of H.nums) {
      const a = t - e.t, life = e.type === 'heal' ? 0.85 : e.crit || e.mult > 1 || e.type === 'block' ? 1.15 : 0.9;
      if (a < 0 || a > life) { main.set({ opacity: 0 }); if (sub) sub.set({ opacity: 0 }); continue; }
      const who = e.to === 'spy', [x, y] = toScreen(v(who ? sx : rx, ARENA_TOP + (who ? 9.5 + sy : 7.4 + ry * (1 - lieR)), Z)), up = eout(clamp01(a / life)) * 70, fade = 1 - smooth((a - life + 0.2) / 0.2);
      const xx = e.type === 'heal' ? clampPx(x + 120) : x, yy = Math.min(e.type === 'heal' ? 1330 : 1400, Math.max(700, y - (e.type === 'heal' ? 130 : 0))) + up;
      main.set({ x: xx, y: yy, scale: popScale(t, e.t, { dur: 0.2 }) * (1 + 0.6 * (1 - clamp01(a / 0.12))), opacity: fade, rot: who ? 0.05 : -0.05 });
      if (sub) sub.set({ x: clampPx(x, 240), y: yy + 122, scale: popScale(t, e.t + 0.08, { dur: 0.2 }), opacity: fade, rot: who ? 0.05 : -0.05 });
    }
    const show = (h, t0, t1, ext = {}) => h.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t >= t0 && t < t1 + 0.25 ? 1 : 0, ...ext });
    show(H.ultR, 22.45, 24.05, { rot: -0.04 }); show(H.ultS, 25.75, 26.6, { rot: 0.04 }); show(H.rage, T.rage + 0.05, 31.9, { rot: Math.sin(t * 40) * 0.015 - 0.05 });
    show(H.nineSub, 40.75, 41.4); show(H.nine, 40.88, 41.4, { rot: Math.sin(t * 30) * 0.02 });
    show(H.ko, 44.95, 45.8, { rot: -0.08 }); show(H.win, T.win, T.end - 0.3, { rot: -0.04 }); show(H.winSub, T.win + 0.4, T.end - 0.3);
    show(H.cta1, T.end + 0.25, T.you - 0.25); show(H.cta1b, T.end + 0.6, T.you - 0.25);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.tagline), opacity: 1 });
    H.subs(t);
  },
};
function clampX(x) { return Math.max(-9.5, x); }
function clampPx(x, m = 190) { return Math.max(m, Math.min(1080 - m, x)); }
