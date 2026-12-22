// Spin Battle EP2, part 2: the fight (18 rounds, straight from the battle log) + result + ending with Ohm.
// Nabil: vampire (drains blood), wind, bat, eagle, CHAIR.  Red: slime (regrows), TIME STOP, giant hammer, cat, power blast.
// Screen direction is fixed: camera stays on the +x side, Nabil (+z) on the left, Red (-z) on the right.
// Attack poses, pets, projectiles, HP bars and numbers are all driven by EV / HP in beats.js (= the log).
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP as Y0 } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { CUES, F as B, EV, HP, MAXHP, ROUNDS } from './beats.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as G from '../../lib/forms2.js';
import * as K3 from '../../lib/forms3.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), lin = (x) => x, out = (x) => 1 - Math.pow(1 - x, 3), inn = (x) => x * x;
// keys: [t, value(s), easing?]
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b, e] = keys[i + 1]; if (t <= t1) { const k = (e || io)((t - t0) / Math.max(1e-6, t1 - t0)); return a.map((v, j) => v + (b[j] - v) * k); } }
  return keys[keys.length - 1][1];
}
// ---------------- where each fighter stands [x, y, z] (lunges, knock-backs and dodges are added per hit)
const NK = [[0, [0, 0, 5.4]], [0.75, [0, 0, 5.4]], [1.3, [0, 0, 2.1], lin], [21.6, [0, 0, 2.1]], [22.15, [0, 7.4, 4.2], out], [B.land, [0, 0, 4.0], inn], [23.05, [0, 0, 4.0]], [23.3, [0, 0, 2.1]], [B.chairUp - 0.15, [0, 0, 2.1]], [B.chairUp + 0.4, [0, 0, 5.0]], [26.5, [0, 0, 5.0]], [26.51, [0, 0, 2.9]], [30.05, [0, 0, 2.9]], [30.3, [0, 0, 2.1], lin], [33.0, [0, 0, 2.1]], [34.5, [0, 0, 4.6]], [B.win - 0.3, [0, 0, 4.6]], [B.win - 0.29, [0, 0, 1.6]], [B.outro - 0.01, [0, 0, 1.6]], [B.outro, [-1.2, 0, 4.3]], [B.end, [-1.2, 0, 4.3]]];
const RK = [[0, [0, 0, -5.4]], [0.95, [0, 0, -5.4]], [1.35, [0, 0, -2.1]], [4.2, [0, 0, -2.1]], [4.6, [0, 0, -4.4]], [5.85, [0, 0, -4.4]], [6.25, [0, 0, -2.0]], [18.65, [0, 0, -2.1]], [19.0, [0, 0, -5.2]], [23.3, [0, 0, -5.2]], [23.8, [0, 0, -2.1], lin], [24.4, [0, 0, -2.1]], [24.9, [0, 0, -4.0]], [B.chair, [0, 0, -4.0]], [B.chair + 0.45, [0, 0, -6.0], out], [29.54, [0, 0, -6.0]], [29.55, [0, 0, -3.1]], [30.0, [0, 0, -3.1]], [30.4, [0, 0, -2.1], lin], [33.0, [0, 0, -2.6]], [B.wind18, [0, 0, -3.4]], [36.6, [0, 3.0, -3.6], out], [37.0, [0, 3.2, -3.6]], [37.45, [0, 0, -3.6], inn], [B.ko, [0, 0, -3.6]], [B.ko + 0.5, [0, 4.4, -6.4], out], [B.koLand, [0, 0, -9.0], inn], [B.sit - 0.01, [0, 0, -9.0]], [B.sit, [0, 0, -3.5]], [B.outro - 0.01, [0, 0, -3.5]], [B.outro, [-1.2, 0, -4.3]], [B.end, [-1.2, 0, -4.3]]];

const P = {
  hamReady: { torso: [0.05, 0.4, 0], head: [0, -0.35, 0], shoulderL: [-0.75, 0, 0.45], elbowL: [-1.5, 0, 0], shoulderR: [-1.1, 0, -0.1], elbowR: [-1.2, 0, 0], hipR: [-0.3, 0, -0.12], kneeR: [0.35, 0, 0], hipL: [0.3, 0, 0.12], kneeL: [0.2, 0, 0], hipsY: -0.15 },
  hamBack: { torso: [-0.25, 0.2, 0], head: [0, -0.15, 0], shoulderL: [-3.3, 0, 0.1], elbowL: [-0.5, 0, 0], shoulderR: [-2.9, 0, 0.2], elbowR: [-0.6, 0, 0], hipR: [-0.45, 0, -0.1], kneeR: [0.4, 0, 0], hipL: [0.25, 0, 0.1] },
  hamHit: { torso: [0.6, -0.1, 0], head: [-0.4, 0, 0], shoulderL: [-1.5, 0, 0], elbowL: [0, 0, 0], shoulderR: [-1.2, 0, 0.2], elbowR: [-0.3, 0, 0], hipR: [-0.8, 0, -0.1], kneeR: [0.8, 0, 0], hipL: [0.45, 0, 0.1], hipsY: -0.4 },
  timeCast: { torso: [-0.1, 0, 0], head: [-0.1, 0, 0], shoulderR: [-2.95, 0, -0.3], elbowR: [0, 0, 0], shoulderL: [-0.3, 0, 0.5], elbowL: [-0.4, 0, 0], hipL: [0.1, 0, 0.12], hipR: [-0.15, 0, -0.12] },
  fall: { shoulderL: [-0.6, 0, 1.9], shoulderR: [-0.6, 0, -1.9], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], hipL: [-1.1, 0, 0.2], hipR: [-0.7, 0, -0.2], kneeL: [0.3, 0, 0], kneeR: [0.5, 0, 0], head: [0.3, 0, 0] },
  leap: { torso: [0.25, 0, 0], head: [0.2, 0, 0], shoulderL: [-1.0, 0, 1.4], elbowL: [-0.4, 0, 0], shoulderR: [-1.0, 0, -1.4], elbowR: [-0.4, 0, 0], hipL: [-1.3, 0, 0.15], kneeL: [1.6, 0, 0], hipR: [-0.7, 0, -0.15], kneeR: [1.5, 0, 0] },
  dizzy: { torso: [0.12, 0, 0.12], head: [0.12, 0, 0.12], shoulderL: [0.1, 0, 0.45], elbowL: [-0.3, 0, 0], shoulderR: [0.1, 0, -0.45], elbowR: [-0.3, 0, 0], hipL: [-0.2, 0, 0.15], kneeL: [0.4, 0, 0], hipR: [0.05, 0, -0.15], kneeR: [0.2, 0, 0], hipsY: -0.12 },
  batReady: { torso: [0.08, -0.5, 0], head: [-0.05, 0.45, 0], shoulderR: [-0.35, 0, -0.45], elbowR: [-1.75, 0, 0], shoulderL: [-1.1, 0, 0.1], elbowL: [-1.2, 0, 0], hipL: [-0.3, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.15 },
  batBack: { torso: [-0.05, -0.95, 0], head: [0, 0.8, 0], shoulderR: [-2.4, 0, -0.7], elbowR: [-1.0, 0, 0], shoulderL: [-1.4, 0, 0.1], elbowL: [-0.9, 0, 0], hipL: [-0.5, 0, 0.1], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.1], hipsY: -0.15 },
  batHit: { torso: [0.3, 0.75, 0], head: [-0.1, -0.5, 0], shoulderR: [-1.35, 0, 0.25], elbowR: [0, 0, 0], shoulderL: [-0.7, 0, 0.5], elbowL: [-1, 0, 0], hipL: [-0.65, 0, 0.1], kneeL: [0.7, 0, 0], hipR: [0.5, 0, -0.1], hipsY: -0.3 },
  castBack: { torso: [-0.15, 0, 0], head: [-0.05, 0, 0], shoulderL: [-0.4, 0, 0.7], elbowL: [-1.8, 0, 0], shoulderR: [-0.4, 0, -0.7], elbowR: [-1.8, 0, 0], hipL: [0.2, 0, 0.1], hipR: [-0.35, 0, -0.1], kneeR: [0.5, 0, 0], hipsY: -0.15 },
  castFwd: { torso: [0.25, 0, 0], head: [-0.2, 0, 0], shoulderL: [-1.55, 0, -0.12], elbowL: [0, 0, 0], shoulderR: [-1.55, 0, 0.12], elbowR: [0, 0, 0], hipL: [0.45, 0, 0.1], hipR: [-0.6, 0, -0.1], kneeR: [0.6, 0, 0], hipsY: -0.25 },
  overhead: { torso: [-0.18, 0, 0], head: [-0.4, 0, 0], shoulderL: [-2.95, 0, 0.1], elbowL: [-0.1, 0, 0], shoulderR: [-2.95, 0, -0.1], elbowR: [-0.1, 0, 0], hipL: [-0.15, 0, 0.15], hipR: [0.1, 0, -0.15] },
  hurt: { torso: [-0.4, 0.2, 0], head: [-0.35, 0, 0], shoulderL: [-0.9, 0, 0.9], elbowL: [-0.6, 0, 0], shoulderR: [-0.9, 0, -0.9], elbowR: [-0.6, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.3, 0, 0], hipR: [0.15, 0, -0.1] },
  cover: { torso: [0.35, 0, 0], head: [0.4, 0, 0], shoulderL: [-2.5, -0.5, 0.2], elbowL: [-1.6, 0, 0], shoulderR: [-2.5, 0.5, -0.2], elbowR: [-1.6, 0, 0], hipL: [-0.4, 0, 0.1], kneeL: [0.6, 0, 0], hipR: [-0.2, 0, -0.1], kneeR: [0.4, 0, 0], hipsY: -0.25 },
  lean: { torso: [-0.65, 0.3, 0.15], head: [0.25, 0, 0], shoulderL: [0.2, 0, 0.9], shoulderR: [0.2, 0, -0.9], hipL: [-0.3, 0, 0.1], kneeL: [0.3, 0, 0], hipR: [-0.1, 0, -0.1], kneeR: [0.5, 0, 0], hipsY: -0.2 },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.2], hipR: [0, 0, -0.2], head: [0.1, 0.3, 0] },
  getUp: { torso: [0.55, 0, 0], head: [0.3, 0, 0], shoulderL: [0.5, 0, 0.5], shoulderR: [0.5, 0, -0.5], hipL: [-0.4, 0, 0.1], hipR: [-0.1, 0, -0.1], kneeL: [0.7, 0, 0] },
  pant: { torso: [0.5, 0, 0], head: [-0.15, 0, 0], shoulderL: [-0.75, 0, 0.1], elbowL: [-0.2, 0, 0], shoulderR: [-0.6, 0, -0.25], elbowR: [-0.2, 0, 0], hipL: [-0.55, 0, 0.12], kneeL: [0.8, 0, 0], hipR: [-0.35, 0, -0.12], kneeR: [0.75, 0, 0], hipsY: -0.35 },
  fly: { torso: [-0.3, 0, 0], head: [0.3, 0, 0], shoulderL: [-1.7, 0, 0.6], shoulderR: [-1.7, 0, -0.6], hipL: [-1.0, 0, 0.1], hipR: [-0.7, 0, -0.1], kneeL: [0.3, 0, 0], kneeR: [0.3, 0, 0] },
  kneel: { torso: [0.45, 0, 0], head: [-0.4, 0, 0], hipL: [-1.35, 0, 0.12], kneeL: [1.35, 0, 0], hipR: [0.15, 0, -0.1], kneeR: [1.4, 0, 0], shoulderR: [-0.75, 0, -0.15], elbowR: [-0.1, 0, 0], shoulderL: [0.6, 0, 0.6], hipsY: -1.0 },
  sit: { hipL: [-1.5, 0, 0.18], hipR: [-1.5, 0, -0.18], kneeL: [0.35, 0, 0], kneeR: [0.2, 0, 0], shoulderL: [-0.4, 0, 0.25], elbowL: [-0.7, 0, 0], shoulderR: [-0.35, 0, -0.2], elbowR: [-1.0, 0, 0], torso: [0.1, 0, 0], head: [0.25, 0, 0], hipsY: -1.95 },
  sitThumb: { hipL: [-1.5, 0, 0.18], hipR: [-1.5, 0, -0.18], kneeL: [0.35, 0, 0], kneeR: [0.2, 0, 0], shoulderL: [-1.75, 0, 0.35], elbowL: [-0.6, 0, 0], shoulderR: [0.35, 0, -0.3], torso: [-0.05, 0, 0], head: [-0.15, 0, 0], hipsY: -1.95 },
  lookUp: { head: [-0.55, 0, 0], torso: [-0.12, 0, 0], shoulderR: [-1.3, 0, -0.5], elbowR: [-1.9, 0, 0], shoulderL: [0.05, 0, 0.15] },
  present: { shoulderR: [-1.0, 0, -0.75], elbowR: [-0.7, 0, 0], shoulderL: [-1.0, 0, 0.75], elbowL: [-0.7, 0, 0], head: [-0.03, 0, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
};
const R0 = P.batReady, R1 = P.hamReady;
const tidy = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, a) => i === 0 || e[0] > a[i - 1][0] + 1e-3);
// base poses between hits (big moments); the hit poses are laid over these
const NT = tidy([[0, R0], [21.55, R0], [21.75, P.leap], [B.land - 0.05, P.leap], [B.land + 0.08, P.kneel], [23.1, P.kneel], [23.25, R0], [B.chairUp, R0], [B.chairUp + 0.25, P.overhead], [B.chairThrow - 0.16, P.overhead], [B.chairThrow + 0.02, P.castFwd, inn], [26.1, P.castFwd], [26.5, R0], [34.5, R0], [B.windUp + 0.2, P.castBack], [35.72, P.castBack], [35.85, P.castFwd], [36.9, P.castFwd], [37.2, P.point], [B.ko + 0.5, P.point], [B.win - 0.3, 'fightReady'], [B.win, 'victory'], [B.outro - 0.01, 'victory'], [B.outro, 'wave'], [47.4, 'wave'], [47.8, 'armsCrossed'], [B.you, 'armsCrossed'], [B.you + 0.4, 'victory'], [B.end, 'victory']]);
const RT = tidy([[0, R1], [2.5, R1], [2.85, P.timeCast], [4.1, P.timeCast], [4.4, R1], [18.75, R1], [19.1, P.overhead], [B.bombThrow - 0.05, P.overhead], [B.bombThrow + 0.1, P.castFwd], [22.0, P.castFwd], [22.4, R1], [B.chairUp, R1], [25.0, P.cover], [B.chair, P.cover], [B.chair + 0.08, P.hurt], [26.5, P.hurt], [26.9, P.dizzy], [29.25, P.dizzy], [29.4, P.overhead], [29.5, R1], [33.0, R1], [33.25, P.pant], [35.6, P.pant], [35.95, P.cover], [B.wind18, P.cover], [B.wind18 + 0.15, P.fall], [37.4, P.fall], [37.6, P.dizzy], [B.ko, P.dizzy], [B.ko + 0.1, P.fall], [B.koLand, P.fall], [B.koLand + 0.2, P.lying], [B.sit - 0.01, P.lying], [B.sit, P.sit], [B.outro - 0.01, P.sit], [B.outro, P.dizzy], [48.6, P.dizzy], [49.2, 'armsCrossed'], [B.end, 'armsCrossed']]);
const HITP = { bat: [P.batBack, P.batHit], wind: [P.castBack, P.castFwd], hammer: [P.hamBack, P.hamHit], bolt: [P.castBack, P.castFwd] };
// per fighter: own swings (start 0.34 s before the hit), hits taken and dodges
const ACT = { nabil: [{ s: 3.3, t: 3.66, a: 'bat' }], red: [] };
for (const e of EV) {
  if (HITP[e.kind]) ACT[e.who].push({ s: e.t - 0.36 - (e.kind === 'bolt' || e.kind === 'wind' ? 0.2 : 0), t: e.t - (e.kind === 'bolt' || e.kind === 'wind' ? 0.2 : 0), a: e.kind });
  if (['chair', 'bomb'].includes(e.kind) || e.t === B.wind18 || e.t === B.ko) continue;                  // big moments are in the base tracks
  ACT[e.to].push({ s: e.t, t: e.t, a: e.dodged ? 'dodge' : 'hurt', big: e.kind === 'hammer' || e.kind === 'bat' });
}
for (const w of ['nabil', 'red']) ACT[w] = ACT[w].filter((x) => !(w === 'nabil' && x.s > B.freeze && x.s < B.resume)).sort((a, b) => a.s - b.s);
function hitPose(A, who, t, base) {
  let e = null; for (const x of ACT[who]) if (t >= x.s) e = x; if (!e) return [base, 0, 0];
  const u = t - e.t, dir = who === 'nabil' ? -1 : 1, k = (a, b, f = io) => f(A.clamp01((u - a) / (b - a)));
  if (HITP[e.a]) { const [bk, hit] = HITP[e.a]; if (u > 0.36) return [base, 0, 0]; const lunge = (['bat', 'hammer'].includes(e.a) ? 0.75 : 0.25) * k(-0.14, 0, inn) * (1 - k(0.1, 0.36)); return [u < -0.14 ? A.blendPose(base, bk, k(-0.36, -0.14, out)) : u < 0.1 ? A.blendPose(bk, hit, k(-0.14, 0, inn)) : A.blendPose(hit, base, k(0.1, 0.36)), lunge * dir, 0]; }
  if (u > 0.46) return [base, 0, 0];
  const w = k(0, 0.07, out) * (1 - k(0.2, 0.46)); return e.a === 'dodge' ? [A.blendPose(base, P.lean, w), 0, -1.7 * k(0, 0.09, out) * (1 - k(0.24, 0.46))] : [A.blendPose(base, P.hurt, w), -dir * (e.big ? 0.6 : 0.3) * w, 0];
}
// average a few samples in a short window: no pops when one hit pose cuts into the next
function smoothPose(A, who, t, track) {
  const N = 4; let pose = null, z = 0, x = 0;
  for (let i = 0; i < N; i++) { const tt = t + 0.012 - i * 0.02, [p, dz, dx] = hitPose(A, who, tt, A.poseAt(track, tt)); pose = pose ? A.blendPose(pose, p, 1 / (i + 1)) : p; z += dz / N; x += dx / N; }
  return [pose, z, x];
}
const val = (t, list) => { let v = list[0][1]; for (const [a, b] of list) if (t >= a) v = b; return v; };
const NX = [[0, 'determined'], [B.bat1, 'angry'], [2.2, 'happy'], [3.0, 'surprised'], [B.resume, 'angry'], [B.dodge4 + 0.1, 'surprised'], [8.8, 'smirk'], [10.0, 'determined'], [11.2, 'smirk'], [11.7, 'angry'], [14.6, 'scared'], [15.0, 'angry'], [19.3, 'scared'], [22.0, 'smirk'], [23.2, 'angry'], [B.chairUp, 'determined'], [25.4, 'angry'], [26.2, 'happy'], [29.7, 'angry'], [33.0, 'determined'], [B.windUp, 'angry'], [37.0, 'determined'], [B.ko + 0.2, 'happy']];
const RX = [[0, 'angry'], [B.bat1, 'surprised'], [2.5, 'smirk'], [3.6, 'happy'], [6.2, 'angry'], [6.7, 'happy'], [B.resume, 'surprised'], [8.4, 'smirk'], [8.9, 'surprised'], [9.4, 'angry'], [14.0, 'angry'], [18.2, 'sad'], [18.9, 'angry'], [21.5, 'smirk'], [22.4, 'surprised'], [23.4, 'angry'], [24.9, 'scared'], [B.chair, 'surprised'], [27.0, 'sad'], [29.4, 'angry'], [33.0, 'sad'], [35.3, 'scared'], [B.wind18, 'surprised'], [37.4, 'sad'], [B.ko - 0.35, 'scared'], [B.koLand, 'sad'], [48.8, 'smirk']];
const N_EYES_SHUT = (t) => t > B.koLand && t < B.sit;
// a subtitle always clears before the next one appears
const noOverlap = (l) => l.map((c, i) => (l[i + 1] ? { ...c, d: Math.min(c.d, l[i + 1].t - c.t - 0.32) } : c));
const lastOf = (t, f) => { let r = null; for (const e of EV) if (e.t <= t && f(e)) r = e; return r; };
const near = (t, kind, a, b) => EV.find((e) => e.kind === kind && t >= e.t - a && t < e.t + b);

export default {
  duration: B.end, mood: 'sunset', bloom: 0.45,
  setup({ scene, stage, createOhm, lights }) {
    const arena = createArena(scene);
    // the camera lives on the +x side for the whole shot: take away the pillars standing in its way (never in view)
    for (const o of [...scene.children]) if (o.position.x > 8 && Math.abs(Math.hypot(o.position.x, o.position.z) - (arena.radius + 3.4)) < 0.2) scene.remove(o);
    lights.key.color.set(0xffc08a); lights.key.intensity = 2.7; lights.key.position.set(13, 15, 3);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd6b0ff); lights.rim.intensity = 1.7; lights.rim.position.set(-10, 9, -6);
    lights.hemi.color.set(0xb0b0ff); lights.hemi.groundColor.set(0x4a3a30); lights.hemi.intensity = 1.15; lights.fill.color.set(0x7a6a8a); lights.fill.intensity = 0.7; stage.renderer.toneMappingExposure = 1.1;
    const nabil = createViewer({ name: '@นาบิ้ล' }); scene.add(nabil.root); const red = createRival(); scene.add(red.root); const ohm = createOhm(); scene.add(ohm.root);
    const face = new THREE.PointLight(0xfff0e0, 5, 12, 1.4); scene.add(face);
    const kit = { vamp: K3.vampireKit(nabil), bat: G.batKit(nabil, 'R'), eagle: K3.eagleKit(scene), swN: K3.createSwirl(scene, { seed: 4 }), tor: K3.createTornado(scene), drain: K3.createDrain(scene),
      slime: K3.slimeKit(red), ham: F.hammerKit(red, 'L'), cat: K3.catKit(scene), bomb: G.bombCharm(scene), swR: K3.createSwirl(scene, { seed: 8, color: 0xa060ff, color2: 0xffd56a }), clock: K3.createClock(scene, { radius: 5.2 }), bolt: K3.createBolt(scene),
      blast: G.createBlast(scene), burst: F.createBurst(scene, { seed: 5 }), burst2: F.createBurst(scene, { seed: 12, count: 90 }) };
    const chair = K3.chairMesh(1.1); scene.add(chair);
    const r = rng(77), dust = F.createParticles(scene, 90, { soft: true }), dph = Array.from({ length: 90 }, () => [r(), r(), r()]);
    const stars = new THREE.Group(); scene.add(stars); for (let i = 0; i < 5; i++) { const s = F.glowSprite(0xffe14a, 0.9); const a = i / 5 * 6.283; s.position.set(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5); stars.add(s); }

    // ---------------- HUD: HP bars, numbers, titles
    const hud = createHud(1080, 1920), H = { pop: [], num: { nabil: [], red: [] } }, yB = 1716;
    const side = { nabil: { x0: 48, dir: 1, c: 0x23c8f0, cx: 283 }, red: { x0: 1032, dir: -1, c: 0xff3a3a, cx: 797 } }, BW = 470;
    H.freeze = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0x5a30ff, opacity: 0, z: 0 });
    H.bars = {}; for (const w of ['nabil', 'red']) { const s = side[w]; H.bars[w] = { bg: hud.bar({ x: s.cx, y: yB, w: BW + 14, h: 62, color: 0xffffff, z: 1 }), in: hud.bar({ x: s.cx, y: yB, w: BW, h: 48, color: 0x1a1020, z: 2 }), lag: hud.bar({ x: s.cx, y: yB, w: BW, h: 48, color: 0xffe9a0, z: 3 }), hp: hud.bar({ x: s.cx, y: yB, w: BW, h: 48, color: s.c, z: 4 }) }; }
    H.nN = hud.add(textCanvas('🧛 นาบิ้ล', { size: 54, stroke: '#04222c', strokeWidth: 12 }), { x: 190, y: yB + 72, z: 5 }); H.nR = hud.add(textCanvas('🟢 เรด', { size: 54, stroke: '#3a0000', strokeWidth: 12 }), { x: 915, y: yB + 72, z: 5 });
    H.vs = hud.add(textCanvas('VS', { size: 46, stroke: '#b3202a', strokeWidth: 10, bg: '#14101f', border: '#ffc94a', pad: 10, radius: 34, borderWidth: 5 }), { x: 540, y: yB, z: 6 });
    H.rounds = ROUNDS.map(([n, t0], i) => ({ t0, t1: ROUNDS[i + 1]?.[1] ?? B.win - 0.2, it: hud.add(textCanvas(`รอบ ${n}`, { size: 46, color: '#ffe27a', stroke: null, strokeWidth: 0, bg: 'rgba(20,12,40,0.85)', border: '#ffc94a', borderWidth: 4, pad: 12, radius: 22, shadow: false }), { x: 540, y: yB - 84, z: 5, opacity: 0 }) }));
    for (const w of ['nabil', 'red']) { const vals = [[-1, MAXHP[w]], ...HP.filter((h) => h.who === w).map((h) => [h.t, h.hp])]; vals.forEach(([t0, v], i) => H.num[w].push({ t0, t1: vals[i + 1]?.[0] ?? 1e9, it: hud.add(textCanvas(`${v}/${MAXHP[w]}`, { size: 36, stroke: '#0a0610', strokeWidth: 9, shadow: false }), { x: side[w].cx, y: yB, z: 7, opacity: 0 }) })); }
    HP.forEach((h, i) => { const heal = h.d > 0; if (heal && h.t > 13.6 && h.t < B.chair) return; if (heal && h.t > B.chair + 0.5) return; const bigD = h.d <= -20; H.pop.push({ ...h, i, heal, it: hud.add(textCanvas(heal ? `+${h.d}` : `${h.d}${h.crit ? '!!' : ''}`, { size: heal ? 64 : bigD ? 130 : 88, color: heal ? (h.why === 'regen' ? '#8dff9a' : '#ff8aa0') : bigD ? '#ff5a3a' : '#ffe27a', stroke: '#200400', strokeWidth: bigD ? 20 : 13 }), { z: 7, opacity: 0 }) }); });
    const big = (s, o, p) => hud.add(textCanvas(s, { stroke: '#140a00', strokeWidth: 20, ...o }), { z: 8, opacity: 0, x: 540, y: 1470, ...p });
    H.stop = big('⏳ หยุดเวลา!', { size: 140, color: '#ffe27a', stroke: '#2a0a5a', strokeWidth: 24 }); H.go = big('เวลาเดินต่อ!', { size: 96, color: '#ffffff', stroke: '#2a0a5a' });
    H.d1 = big('เรดหลบ!', { size: 120, color: '#8dffb0' }); H.d2 = big('นาบิ้ลหลบ!', { size: 120, color: '#7fe9ff' }); H.d3 = big('หลบได้!', { size: 170, color: '#7fe9ff' });
    H.ult = big('💣 ระเบิดพลัง!', { size: 136, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 24 }); H.chair = big('🪑 ปาเก้าอี้!', { size: 140, color: '#ffe27a' }); H.crit = big('คริติคอล!', { size: 150, color: '#ff5a3a' });
    H.one = big('เหลือ 1!', { size: 190, color: '#ff5a3a', stroke: '#200000', strokeWidth: 26 }); H.ko = big('K.O.', { size: 260, color: '#ff4a3a', stroke: '#1a0004', strokeWidth: 34 });
    H.win = big('นาบิ้ลชนะ!', { size: 176, color: '#7fe9ff', stroke: '#04222c', strokeWidth: 26 }, { y: 1530 }); H.gag = big('แพ้เก้าอี้! 🪑', { size: 120, color: '#ffe27a' }, { y: 1600 });
    H.c1 = big('ตอนหน้าอยากให้โอมสุ่มได้อะไร?', { size: 60, strokeWidth: 12 }, { y: 1660 }); H.c1b = big('💬 คอมเมนต์มาเลย!', { size: 74, color: '#8fe8ff', strokeWidth: 12 }, { y: 1550 });
    H.c2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', strokeWidth: 14 }, { y: 1640 }); H.btn = big('＋ ติดตามไว้เลย!', { size: 78, stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56 }, { y: 430 }); H.b2 = big('เดี๋ยวผมทำให้!', { size: 64, strokeWidth: 12 }, { y: 300 });
    H.white = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xfff0d0, opacity: 0, z: 9 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, nabil, red, ohm, kit, chair, face, dust, dph, stars, H, side, BW, yB, subs: createSubs(hud, noOverlap(CUES.fight)), col: new THREE.Color() };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, nabil, red, ohm, kit, H, col, chair } = S, pr = (a, b, e) => A.progress(t, a, b, e);
    const outro = t >= B.outro, sitting = t >= B.sit && !outro, frozen = t >= B.freeze && t < B.resume;
    const tw = t < B.freeze ? t : frozen ? B.freeze : t - (B.resume - B.freeze);      // world time: stands still during the time stop
    const tn = frozen ? B.freeze : t;                                                    // Nabil's own time
    arena.update(tw);
    const ev = lastOf(t, (e) => !e.dodged);

    // ================= Nabil
    const np = kf(t, NK), nr = nabil.root; let [pn, dzn, dxn] = smoothPose(A, 'nabil', tn, NT);
    if (t > B.resume && t < B.resume + 0.16) pn = A.blendPose(smoothPose(A, 'nabil', B.freeze, NT)[0], pn, pr(B.resume, B.resume + 0.16));
    if ((t > 0.75 && t < 1.12) || (t > 30.05 && t < 30.2)) pn = Object.assign(A.walk(t, { run: true, speed: 2.0 }), { shoulderR: [-2.2, 0, -0.5], elbowR: [-0.9, 0, 0] });
    if (frozen) { const h = lastOf(t, (e) => e.to === 'nabil' && e.t > B.freeze), a = h ? t - h.t : 9; if (a < 0.35) { dzn += Math.sin(t * 90) * 0.09 * (1 - a / 0.35); dxn += Math.cos(t * 80) * 0.07 * (1 - a / 0.35); } dzn += 0.25 * pr(B.bolt2, B.bolt2 + 0.1) + 0.45 * pr(B.ham3, B.ham3 + 0.1); } else if (t < 8.3 && t > B.resume) dzn += 0.7 * (1 - pr(B.resume, 8.05));
    nr.position.set(np[0] + dxn, Y0 + np[1], np[2] + dzn);
    const yawWin = pr(B.win - 0.25, B.win - 0.05); nr.rotation.set(0, outro ? PI / 2 : PI - 0.5 - yawWin * (PI / 2 - 0.5), t > 21.6 && t < B.land ? Math.sin((t - 21.6) / 1.35 * PI) * 0.25 : 0);
    if (t > B.win && t < B.sit) nr.position.y += Math.abs(Math.sin((t - B.win) * 7)) * 0.5;
    if (outro && t < 47.6) pn = A.addPose(pn, { elbowR: [0, 0, Math.sin(t * 13) * 0.35] });
    nabil.setPose(frozen ? pn : A.addPose(pn, A.idle(t, 0.7)));
    kit.vamp.set(1, tn, { wind: t > 21.6 && t < B.land ? 1 : t > B.windUp && t < 37 ? 0.8 : (t > 0.75 && t < 1.4) ? 0.7 : 0.1 }); nabil.setExpression(val(t, NX), !frozen && A.isBlinking(t));
    const holdChair = t > B.chairUp && t < B.chairThrow; kit.bat.set(holdChair || (t > B.windUp && t < B.win - 0.3) || t > 26.2 && t < 29.9 ? 0 : 1); nabil.tag.visible = outro;
    nr.updateMatrixWorld(true); const nHead = nabil.joints.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.7, 0)), nTor = nabil.joints.torso.getWorldPosition(V(0, 0, 0)).add(V(0, 1.1, 0));
    S.face.position.set(nHead.x + 3.4, nHead.y + 0.5, nHead.z - (yawWin > 0.5 || outro ? 0 : 2.2));

    // ================= Red
    const rp = kf(t, RK), rr = red.root; let [pR, dzr, dxr] = smoothPose(A, 'red', t, RT); let rRot = 0, ry = rp[1], rz = rp[2] + dzr, yaw = 0.5;
    if (t > 30.0 && t < 30.25) pR = Object.assign(A.walk(t, { run: true, speed: 2.0 }), { shoulderL: [-2.4, 0, 0.3], elbowL: [-0.6, 0, 0] });
    if (t > B.wind18 && t < 37.45) yaw += pr(B.wind18, 37.45, lin) * PI * 6;                          // spun by the tornado
    if (t >= B.ko && t < B.sit) { rRot = -PI / 2 * pr(B.ko, B.ko + 0.45, out) - PI * 2 * pr(B.ko + 0.1, B.koLand, lin) * (t < B.koLand ? 1 : 0); const h = 2.8; ry += 0.68 * pr(B.ko, B.koLand) + (h - h * Math.cos(rRot)) * (1 - pr(B.ko, B.koLand, inn)); rz += -h * Math.sin(rRot); yaw = 0.5 * (1 - pr(B.ko, B.ko + 0.3)); const a = t - B.koLand; if (a > 0 && a < 0.35) ry += Math.sin(PI * a / 0.35) * 0.5; }
    if (outro) yaw = PI / 2; else if (sitting) yaw = PI / 2 + 0.1;
    if ((t > 26.4 && t < 29.3) || (t > 37.5 && t < B.ko)) pR = A.addPose(pR, { torso: [0, Math.sin(t * 5) * 0.15, Math.sin(t * 4.2) * 0.1], head: [0, 0, Math.cos(t * 4.2) * 0.12] });
    if (t > 33.2 && t < 35.7) pR = A.addPose(pR, { torso: [Math.sin(t * 7) * 0.07, 0, 0], head: [-Math.sin(t * 7) * 0.05, 0, 0] });
    rr.position.set(rp[0] + dxr, Y0 + ry, rz); rr.rotation.set(rRot, yaw, 0);
    const hR = lastOf(t, (e) => e.to === 'red' && !e.dodged), ja = hR ? t - hR.t : 9, jl = Math.sin(t * 5) * 0.012 + Math.sin(ja * 26) * 0.1 * Math.exp(-ja * 5); rr.scale.set(1 - jl * 0.6, 1 + jl, 1 - jl * 0.6);   // jelly
    red.setPose(A.addPose(pR, A.idle(t + 1.3, 0.7))); red.setExpression(val(t, RX), N_EYES_SHUT(t) || A.isBlinking(t, 2));
    kit.slime.set(1, t, { ground: ry < 0.3 && rRot === 0 }); kit.ham.set((t > 18.75 && t < 22.6) || (t > B.chair && t < 29.6) || t > 35.7 ? 0 : 1);
    rr.updateMatrixWorld(true); const rHead = red.joints.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.7, 0)), rTor = red.joints.torso.getWorldPosition(V(0, 0, 0)).add(V(0, 1.1, 0));

    // ================= Ohm walks in for the ending
    ohm.root.visible = outro;
    if (outro) {
      const w = pr(B.outro, B.outro + 1.0, out); ohm.root.position.set(-5 + w * 7.2, Y0, 0); ohm.root.rotation.y = PI / 2;
      let po = A.poseAt([[B.outro, 'relaxed'], [46.9, 'relaxed'], [47.3, P.present], [B.you - 0.2, P.present], [B.you + 0.3, P.point], [B.follow + 0.6, P.point], [B.follow + 1.1, 'victory']], t);
      if (w < 0.98) po = A.blendPose(A.walk(t, { speed: 1.6 }), po, pr(B.outro + 0.7, B.outro + 1.0));
      ohm.setPose(A.addPose(po, A.idle(t))); ohm.setExpression('happy', A.isBlinking(t, 1));
    }

    // ================= eagle (dives from above) and cat (leaps at the face)
    const eg = kit.eagle.group, eh = V(-2.6, Y0 + 7.0 + Math.sin(tn * 2.2) * 0.3, 4.4 + Math.sin(tn * 1.1) * 0.5); let look = V(0, Y0 + 4, -6), dive = 0;
    if (outro) { eh.set(-0.6, Y0 + 7.6 + Math.sin(t * 2.2) * 0.2, 5.6); look.set(20, 6, 3); } else if (t > B.chairUp && t < 26.45) eh.set(-5, 5.5, 9); else if (t > B.win - 0.3) { eh.set(-1.8, Y0 + 7.8 + Math.sin(t * 2.2) * 0.2, 3.6); look.set(20, 5, 2); }
    const de = !frozen && near(t, 'eagle', 0.4, 0.55), tgt = rHead.clone().add(V(0.4, 0.6, 0.9)); if (de?.dodged) tgt.add(V(1.6, 0.4, 0));
    if (t >= B.diveUp && t < B.ko + 0.6) { const top = V(0, 15, 7.5); if (t < 38.15) { const k = pr(B.diveUp, 38.0); eh.lerp(top, k); look.set(0, 20 - k * 16, -3); } else { const k = t < B.ko ? inn(pr(38.15, B.ko, lin)) : 1; eh.copy(top).lerp(tgt, k); look.copy(tgt).add(V(0, -0.3, -1.5)); dive = 1; if (t > B.ko) { const b = pr(B.ko, B.ko + 0.6); eh.copy(tgt.set(0, 5.4, -3)).lerp(V(-2.2, Y0 + 8.5, 1.5), b); dive = 1 - b; } } }
    else if (de) { const k = t < de.t ? inn(pr(de.t - 0.4, de.t, lin)) : 1 - pr(de.t, de.t + 0.55); eh.lerp(tgt, k); dive = t < de.t ? 1 : k; look.copy(t < de.t ? tgt.clone().add(V(0, -0.5, -1)) : V(0, eh.y + 1, 10)); }
    eg.position.copy(eh); eg.lookAt(look); kit.eagle.set(1, tn, { dive });
    const cg = kit.cat.group; let cp = V(-3.0, Y0, -3.4), cs = {}, cy = 0.7; if (outro) { cp.set(4.2, Y0, -2.0); cy = PI / 2; } else if (t > B.sit) { cp.set(1.6, Y0, -6.3); cy = PI / 2 - 0.3; } else if (t > B.win - 0.3) cp.set(-3, Y0, -8);
    const ce = near(t, 'cat', 0.34, 0.5); if (ce) { const k = t < ce.t - 0.02 ? pr(ce.t - 0.34, ce.t - 0.02, lin) : t < ce.t + 0.16 ? 1 : 1 - pr(ce.t + 0.16, ce.t + 0.5, lin); const at = nHead.clone().add(V(0.35, -1.6, -1.5)); cp.lerp(at, k); cp.y += Math.sin(PI * k) * 1.4; cs = { leap: k > 0.1 ? 1 : 0, scratch: k > 0.9 ? 1 : 0 }; cy = 0.35; }
    cg.position.copy(cp); cg.rotation.set(0, cy, 0); kit.cat.set(1, t, cs);

    // ================= projectiles: time orb, wind, the big tornado, the bomb, the chair
    const be = near(t, 'bolt', 0.6, 0), hold = F.handOf(red, 'L').getWorldPosition(V(0, 0, 0)).lerp(F.handOf(red, 'R').getWorldPosition(V(0, 0, 0)), 0.5).add(V(0, 0, 0.9));
    if (be) { const g = pr(be.t - 0.6, be.t - 0.22, out), k = pr(be.t - 0.2, be.t, lin); kit.bolt.set(0.3 + g * 0.9, t, hold.lerp(nTor, k)); } else kit.bolt.set(0, t, hold);
    const we = near(t, 'wind', 0.42, 0.35), hN = nTor.clone().add(V(0, -2.6, -1.6));
    if (t > B.windUp && t < 37.6) { const g = pr(B.windUp + 0.2, 35.7, out), k = pr(35.75, B.wind18, inn), size = A.lerp(0.35 + g * 0.6, 1.5, k); const p = V(0, Y0, nr.position.z - 2.4).lerp(V(0, Y0, -3.6), k); kit.tor.update(t, g * (1 - pr(37.0, 37.5)), p, size); }
    else if (we) { const k = pr(we.t - 0.22, we.t, lin), op = pr(we.t - 0.42, we.t - 0.2) * (1 - pr(we.t + 0.12, we.t + 0.35)); kit.tor.update(t, op, V(0, Y0, A.lerp(nr.position.z - 1.6, rr.position.z, k)), 0.85); } else kit.tor.update(t, 0, hN);
    kit.swN.update(tn, outro ? 0 : t > B.windUp && t < 36 || t > 21.6 && t < B.land ? 1.3 : 0.55, nr.position); kit.swR.update(t, outro || t > B.wind18 ? 0 : t > 2.5 && t < B.resume ? 1.4 : 0.5, rr.position);
    const cU = pr(B.bombUp, B.bombThrow, inn), bT = pr(B.bombThrow, B.boom, lin), over = V(0, rHead.y + 3.2 + cU * 1.2, rr.position.z); if (t >= B.bombThrow) { over.lerp(V(0, Y0 + 2.6, 2.4), bT); over.y += Math.sin(PI * bT) * 1.5; }
    kit.bomb.set(t > B.bombUp && t < B.boom ? 1 : 0, t, over, 0.7 + cU * 2.6);
    const cc = V(0, 0, 0); chair.visible = (t > B.chairUp && t < 30.2) || sitting; chair.scale.setScalar(1.1);
    const onHead = rHead.clone().add(V(0, 1.75, 0));
    if (holdChair) { const g = pr(B.chairUp, B.chairUp + 0.35, out); cc.copy(nHead).add(V(0, 3.0 - (1 - g) * 5, -(1 - g) * 1.6)); chair.scale.setScalar(1.1 * Math.max(0.01, g)); chair.rotation.set(0.2 + Math.sin(t * 22) * 0.04, PI - 0.4, 0); }
    else if (t < B.chair) { const k = pr(B.chairThrow, B.chair, lin); cc.copy(nHead).add(V(0, 3.0, 0)).lerp(rHead.clone().add(V(0, 0.2, 0.9)), k); cc.y += Math.sin(PI * k) * 1.2; chair.rotation.set(-k * 15, PI - 0.4, k * 2); }
    else if (t < 26.95) { const k = pr(B.chair, 26.95, lin); cc.copy(rHead).add(V(0, 0.2, 0.9)).lerp(onHead, k); cc.y += Math.sin(PI * k) * 3.4; chair.rotation.set((1 - k) * 12.566, 0.9, (1 - k) * 2); }
    else if (t < 29.35 || sitting) { cc.copy(onHead); const w = Math.sin(t * 4.2) * 0.08; cc.z += w * 1.5; chair.rotation.set(w, sitting ? PI / 2 + 0.3 : 0.9, w); }
    else { const k = pr(29.35, 30.2, lin); cc.copy(onHead).add(V(-k * 9, Math.sin(PI * k) * 2.5 - k * 4, -k * 4)); chair.rotation.set(k * 8, 1, k * 9); }
    chair.position.copy(cc);

    // ================= time stop: big clock in the sky, hands spin then lock
    const cAng = t < B.freeze ? (t - B.clock) * 16 : (B.freeze - B.clock) * 16 + Math.max(0, t - B.resume) * 22, cIn = pr(B.clock, B.clock + 0.4, lin), cOut = pr(B.resume, B.resume + 0.5); kit.clock.set(cIn * (1 + cOut * 0.35), cAng, V(-7.5, 7.6, 0), 1 - cOut);

    // ================= impacts, blood drain, dust, stars
    kit.blast.update(t, t >= B.boom && t < 25 ? B.boom : null, V(0, Y0 + 2.4, 2.4), 6.4);
    const bc = { bat: 0xfff0b0, wind: 0xbffcff, eagle: 0xffe0a0, hammer: 0xff8a5a, bolt: 0xa060ff, cat: 0xffc080, chair: 0xffe14a };
    if (ev) { const v = ev.to === 'red' ? rr.position : nr.position; kit.burst.update(t, ev.t, V(v.x + 0.4, Y0 + Math.max(0, v.y - Y0) - 0.2, v.z), bc[ev.kind] || 0xffffff, ev.kind === 'chair' || ev.t === B.ko ? 0.95 : 0.5, ev.kind === 'chair' || ev.t === B.ko ? 0.4 : 0.22); } else kit.burst.update(t, null, V(0, 0, 0));
    const b2 = t >= B.win ? [B.win, 0x7fe9ff, 1.1] : t >= B.resume ? [B.resume, 0xffd56a, 1.2] : t >= B.freeze ? [B.freeze, 0xa060ff, 1.6] : [null, 0, 1]; kit.burst2.update(t, b2[0], t >= B.win ? nr.position : V(0, Y0, t >= B.resume ? 1 : -2), b2[1], b2[2]);
    const dr = HP.filter((h) => h.why === 'drain' && h.t <= t && h.t < B.ko).pop(); kit.drain.update(t, dr ? dr.t : null, rTor, nTor);
    const dEv = [[B.ham3, V(0, Y0, 2.4)], [B.land, V(0, Y0, 4)], [B.koLand, V(0, Y0, -9)]].filter(([a]) => a <= t).pop();
    for (let i = 0; i < 90; i++) { const a = dEv ? t - dEv[0] : 9; if (a > 1.8) { S.dust.hide(i); continue; } const [p0, p1, p2] = S.dph[i], d = (1 - Math.exp(-a * 2.4)) * (1.8 + p1 * 3.4); col.set(0xa89888); S.dust.set(i, dEv[1].x + Math.cos(p0 * 6.28) * d, Y0 + 0.3 + p2 * 1.4 * (1 - Math.exp(-a * 3)), dEv[1].z + Math.sin(p0 * 6.28) * d, 0.7 + a * 0.8, 0.36 * (1 - a / 1.8), col); } S.dust.commit();
    const dz = (t > 26.4 && t < 29.3) || (t > 37.5 && t < B.ko) || (t > B.koLand && t < 48.4); S.stars.visible = dz; if (dz) { S.stars.position.copy(rHead).add(V(0, rRot ? 1.2 : 0.9, 0)); S.stars.rotation.y = t * 4; }

    // ================= camera (always on the +x side)
    const L = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)); let c;
    const cut = (a, b, A0, B0, e = out) => { const k = pr(a, b, e); return { p: L(A0[0], B0[0], k), l: L(A0[1], B0[1], k), f: A.lerp(A0[2], B0[2], k) }; };
    const mont = [[[12.5, 2.2, 4.5], 0.2], [[13.5, 6.2, -3.5], -0.2], [[12, 2.8, -3.2], 0], [[13.5, 3.8, 3], 0], [[12.5, 2.0, 0], 0.2], [[13.5, 5.4, 4], 0]];
    const cr = ROUNDS.filter(([, a]) => a <= t).pop() || ROUNDS[0], mt = () => { const [p, z] = mont[cr[0] % 6], k = t - cr[1]; return { p: [p[0] - k * 0.9, p[1], p[2]], l: [0, 3.9, z], f: 52 }; };
    if (t < 2.2) c = cut(0, 2.0, [[17, 4.4, 8], [0, 3.7, -0.2], 56], [[14.5, 3.4, 3], [0, 3.8, 0], 50]);
    else if (t < 3.4) c = cut(2.2, 3.4, [[10, 3.0, 1.6], [0, 4.6, -2.0], 50], [[9, 2.8, 0.8], [0, 5.0, -2.0], 50]);
    else if (t < 4.4) c = cut(3.4, 4.4, [[17, 4.2, 0.6], [0, 5.2, 0], 58], [[15.5, 4.0, 0.3], [0, 5.0, 0], 56]);
    else if (t < 5.95) c = cut(4.4, 5.95, [[15.5, 4.2, 5], [0, 3.9, -1.3], 54], [[14.5, 4.0, 3.4], [0, 3.9, -0.6], 52]);
    else if (t < 7.6) c = cut(5.95, 7.3, [[13, 3.0, 1.6], [0, 4.2, 0], 52], [[11.8, 3.0, 2.0], [0, 4.0, 0.7], 50]);
    else if (t < 9.35) c = cut(7.6, 9.35, [[14.5, 3.6, -2], [0, 4.4, 0.2], 54], [[14.5, 4.2, 0], [0, 4.4, -0.2], 53]);
    else if (t < 10.65) c = cut(9.35, 10.65, [[13.5, 3.2, 2.6], [0, 3.8, 0.4], 50], [[13, 3.6, 1.4], [0, 3.9, 0.6], 50]);
    else if (t < 13.75) { const a = A.lerp(0.36, -0.3, pr(10.65, 13.75, io)); c = { p: [Math.cos(a) * 14, 3.8 + Math.sin(t) * 0.3, Math.sin(a) * 14], l: [0, 4.0, 0], f: 50 }; }
    else if (t < 18.05) c = mt();
    else if (t < 18.75) c = cut(18.05, 18.75, [[13.5, 4, 2], [0, 4, 0], 50], [[13, 4, 1], [0, 4, -0.8], 50]);
    else if (t < B.bombThrow - 0.05) c = cut(18.75, 21.4, [[12, 2.0, -0.6], [0, 5.2, -5.0], 54], [[10.8, 1.6, -1.6], [0, 6.6, -5.2], 58]);
    else if (t < 23.05) c = cut(B.bombThrow - 0.05, 22.8, [[19, 5.0, 1], [0, 6.6, 0], 62], [[18.5, 4.6, 1.8], [0, 6.6, 1.6], 62]);
    else if (t < 24.2) c = cut(23.05, 24.2, [[14, 3.4, -2.5], [0, 3.9, 0], 52], [[13, 3.2, -1.5], [0, 3.9, 0], 50]);
    else if (t < B.chairThrow - 0.08) c = cut(24.2, 25.5, [[11, 2.4, 1.6], [0, 5.0, 4.6], 56], [[10, 2.0, 2.6], [0, 5.8, 5.0], 56]);
    else if (t < 26.45) c = cut(B.chairThrow - 0.08, 26.2, [[16, 4.2, 1.5], [0, 4.8, 0.4], 58], [[14.5, 4.0, -1.5], [0, 4.6, -4.4], 52]);
    else if (t < 29.55) c = cut(26.45, 29.4, [[12, 4.0, -3.4], [0, 5.4, -6], 52], [[10.4, 4.0, -4.8], [0, 5.5, -6], 50]);
    else if (t < 30.22) c = cut(29.55, 30.2, [[18, 4.6, 2.5], [0, 3.9, -0.3], 54], [[17, 4.2, 1], [0, 3.9, 0], 52]);
    else if (t < 33.0) c = mt();
    else if (t < 34.6) c = cut(33.0, 34.6, [[12.5, 3.6, 0.2], [0, 4.5, -2.4], 48], [[10.8, 3.4, -0.8], [0, 4.6, -2.6], 46]);
    else if (t < 35.75) c = cut(34.6, 35.75, [[12.5, 2.4, 0.6], [0, 4.2, 3.6], 54], [[12, 2.0, 0.2], [0, 4.2, 2.8], 56]);
    else if (t < 37.25) c = cut(35.75, 37.2, [[16, 3.6, 1], [0, 4.4, -0.6], 54], [[13.5, 3.4, -1.6], [0, 5.0, -3.4], 54]);
    else if (t < 38.15) c = cut(37.25, 38.1, [[15, 1.4, 2], [0, 6.5, 4.4], 56], [[15, 1.2, 1.6], [0, 10.5, 6], 60]);
    else if (t < B.win - 0.3) c = cut(B.ko - 0.1, 40.0, [[16.5, 4.0, -0.6], [0, 5.0, -2.4], 56], [[15.5, 3.8, -6], [0, 3.4, -8.6], 52]);
    else if (t < B.sit) c = cut(B.win - 0.3, B.sit, [[13, 2.4, 3.4], [0, 4.8, 1.6], 54], [[12, 2.6, 1.6], [0, 5.0, 1.6], 52]);
    else if (t < B.outro) c = cut(B.sit, B.outro, [[13, 4.4, -2.4], [0, 3.8, -3.7], 52], [[11, 4.0, -3.4], [0, 3.8, -3.7], 50]);
    else c = cut(B.outro, B.end, [[26, 5.0, 0], [0, 4.4, 0], 48], [[24, 4.8, 0], [0, 4.4, 0], 48], io);
    let sh = 0; for (const e of EV) { const a = t - e.t, d = e.kind === 'hammer' || e.kind === 'chair' || e.dmg >= 20 ? 0.45 : 0.3; if (!e.dodged && a > 0 && a < d) sh += (e.kind === 'chair' ? 0.55 : e.kind === 'hammer' || e.dmg >= 20 ? 0.32 : 0.12) * (1 - a / d); }
    for (const [t0, amp, d] of [[B.freeze, 0.3, 0.4], [B.boom, 0.75, 1.1], [B.ko, 0.6, 0.8], [B.koLand, 0.35, 0.4], [B.land, 0.2, 0.3], [26.95, 0.15, 0.25]]) if (t > t0 && t < t0 + d) sh += amp * (1 - (t - t0) / d); if (t > B.bombUp && t < B.bombThrow) sh += cU * 0.09;
    camera.position.set(c.p[0], c.p[1] + Math.cos(t * 53) * sh, c.p[2] + Math.sin(t * 61) * sh); camera.fov = c.f; camera.updateProjectionMatrix(); camera.lookAt(...c.l); camera.rotation.z += Math.sin(t * 1.3) * 0.004;

    // ================= HUD
    const hudOn = (t < B.win - 0.25 ? 1 : 0) * pr(0, 0.3);
    for (const w of ['nabil', 'red']) {
      const s = S.side[w], hs = HP.filter((h) => h.who === w && h.t <= t), last = hs[hs.length - 1], prev = hs.length > 1 ? hs[hs.length - 2].hp : MAXHP[w], cur = last ? last.hp : MAXHP[w], hit = last && last.d < 0;
      let lag = cur; for (const h of hs) if (h.d < 0 && t - h.t < 0.7) lag = Math.max(lag, A.lerp(h.hp - h.d, h.hp, pr(h.t + 0.25, h.t + 0.7)));
      const q = last ? A.lerp(prev, cur, pr(last.t, last.t + 0.1)) / MAXHP[w] : 1, lg = Math.min(1, lag / MAXHP[w]), b = H.bars[w], lh = hs.filter((h) => h.d < 0).pop(), j = lh && t - lh.t < 0.25 ? Math.sin(t * 90) * 7 : 0;
      const put = (bar, k) => bar.set({ x: s.x0 + s.dir * S.BW * k / 2 + j, sx: Math.max(0.001, k), opacity: hudOn * (k > 0.002 ? 1 : 0) });
      b.bg.set({ x: s.cx + j, opacity: hudOn }); b.in.set({ x: s.cx + j, opacity: hudOn }); put(b.lag, Math.max(lg, q)); put(b.hp, q); b.hp.mesh.material.color.set(q < 0.25 && Math.sin(t * 14) > 0 ? 0xffffff : s.c);
      for (const n of H.num[w]) n.it.set({ x: s.cx + j, opacity: t >= n.t0 && t < n.t1 ? hudOn : 0 });
    }
    H.nN.set({ opacity: hudOn }); H.nR.set({ opacity: hudOn }); H.vs.set({ opacity: hudOn });
    for (const r of H.rounds) r.it.set({ opacity: t >= r.t0 && t < r.t1 ? hudOn : 0, scale: 1 + 0.35 * Math.max(0, 1 - (t - r.t0) / 0.15) });
    camera.updateMatrixWorld(true);
    for (const d of H.pop) { const a = t - d.t, dur = d.heal ? 0.75 : 0.8; if (a < 0 || a > dur) { d.it.set({ opacity: 0 }); continue; } const v = (d.who === 'red' ? rr.position : nr.position).clone(); v.y = Y0 + (d.heal ? 2.6 : 4.8); v.z += (d.who === 'red' ? -1 : 1) * (d.heal ? 1.3 : 0.4); v.project(camera); d.it.set({ x: Math.max(150, Math.min(930, (v.x + 1) * 540 + (d.heal ? 0 : d.i % 2 ? 80 : -50))), y: Math.max(420, Math.min(1480, (v.y + 1) * 960 + (d.heal ? 0 : 110) + a * 150)), scale: popScale(t, d.t, { dur: 0.2, tOut: d.t + dur - 0.22 }), opacity: 1 }); }
    const T = (it, a, b, o = {}) => it.set({ scale: popScale(t, a, { tOut: b, dur: 0.3 }) * (o.k || 1), opacity: t >= a && t < b + 0.25 ? 1 : 0, rot: o.rot || 0 });
    T(H.stop, B.freeze - 0.05, 4.25, { rot: -0.03, k: 1 + Math.sin(t * 20) * 0.015 }); T(H.go, B.resume, 7.88); T(H.d1, B.dodge4 + 0.05, 8.65, { rot: 0.05 }); T(H.d2, B.dodge4b + 0.03, 10.15, { rot: -0.05 }); T(H.ult, 20.15, 21.2, { rot: -0.04, k: 1 + Math.sin(t * 30) * 0.02 }); T(H.d3, 22.25, 22.95, { rot: -0.05 });
    T(H.chair, B.chairThrow - 0.05, B.chair - 0.12, { rot: 0.04 }); T(H.crit, B.chair + 0.7, 27.5, { rot: -0.06 }); T(H.one, 36.25, 37.15, { k: 1 + Math.sin(t * 26) * 0.03 }); T(H.ko, B.ko + 0.45, 40.05, { rot: -0.05 }); T(H.win, B.win + 0.02, B.sit - 0.25, { rot: -0.03 }); T(H.gag, 44.3, B.outro - 0.25, { rot: 0.03 });
    T(H.c1, B.comment + 0.1, B.you - 0.25); T(H.c1b, B.comment + 1.6, B.you - 0.25); T(H.c2, B.you, 99); T(H.btn, B.follow, 99, { k: 1 + Math.max(0, Math.sin((t - B.follow) * 6)) * 0.05 }); T(H.b2, B.follow + 0.95, 99);
    const fw = (t0, d, m) => (t >= t0 && t < t0 + d ? m * (1 - (t - t0) / d) : 0); H.white.set({ opacity: fw(B.freeze, 0.2, 0.6) + fw(B.resume, 0.18, 0.5) + fw(B.boom, 0.26, 0.8) + fw(B.chair, 0.12, 0.35) + fw(B.ko, 0.2, 0.45) });
    H.freeze.set({ opacity: 0.2 * pr(B.freeze, B.freeze + 0.15) * (1 - pr(B.resume, B.resume + 0.2)) });
    S.subs(t);
  },
};
