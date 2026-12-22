// Scene 2 (0:06-0:46): the five wheels. Split screen: เรด above, แมน below (same layout as EP1), 10-slot wheels with the real odds.
// The stop position of every wheel is the saved random number of the real roll (seed below), nothing is picked by hand.
import * as THREE from 'three';
import * as A from '../../lib/actions.js';
import * as F from '../../lib/forms.js';
import * as F2 from '../../lib/forms_v2.js';
import * as X from '../../lib/battle_fx.js';
import * as TW from '../../lib/toonworld.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';
import { spinAngle } from '../../lib/wheel.js';
import { createWheelV2, landingAngle, stopAngleV2, PITY_FACE } from '../../lib/wheel_v2.js';
import { WHEELS_V2, TIERS, rollFighters, rngFromSeed } from '../../lib/gacha.js';
import { createCast, setLight, setCam, PO, mixPose, env, kf, two, V, TOP } from './cast.js';
import { SUBS, LEN, WHEEL, T0, T1, REV, REV2 } from './timeline.js';

const { clamp01, lerp, ease } = A;
export const SEED = '9e01e3692542397623687876967538c4';
const ROLL = rollFighters(['แมน', 'เรด'], rngFromSeed(SEED)), PICK = { man: ROLL[0].picks, red: ROLL[1].picks };
const W = WHEEL, STOP = { man: W.stopMan, red: W.stopRed }, Z = 9, WX = -5.7, ORDER = ['C', 'U', 'R', 'L'];
const spinStart = (who, k) => (who === 'man' && k === 4 ? W.manRelease5 : W.start[k] + W.release);
const SPINS = Object.fromEntries(['man', 'red'].map((who) => { let a = 0; return [who, PICK[who].map((p, k) => { const land = landingAngle(WHEELS_V2[k], p.r, p.pity), a1 = stopAngleV2(a, land, who === 'man' ? (k === 4 ? 4 : 5) : 4), s = [a, a1]; a = a1; return s; })]; }));
const seen = (t, t0, d = 0.42) => clamp01((t - t0) / d);
const near = (t, t0, a, b, c, d) => env(t, t0 + a, t0 + b, t0 + c, t0 + d);

// ---------------------------------------------------------------- acting
const P = {
  reachL: { torso: [0, 0.4, 0], head: [0, 0.3, 0], shoulderL: [-1.5, 0, 0.75], elbowL: [-0.25, 0, 0], shoulderR: [0, 0, -0.12] }, swipeL: { torso: [0.06, -0.15, 0], head: [0, 0.3, 0], shoulderL: [0.4, 0, 0.35], elbowL: [-0.1, 0, 0], shoulderR: [-0.2, 0, -0.15] },
  reachR: { torso: [0, -0.4, 0], head: [0, -0.3, 0], shoulderR: [-1.5, 0, -0.75], elbowR: [-0.25, 0, 0], shoulderL: [0, 0, 0.12] }, swipeR: { torso: [0.06, 0.15, 0], head: [0, -0.3, 0], shoulderR: [0.4, 0, -0.35], elbowR: [-0.1, 0, 0], shoulderL: [-0.2, 0, 0.15] },
  hands: { shoulderL: [-1.3, 0, 0.3], elbowL: [-0.85, 0, 0], shoulderR: [-1.3, 0, -0.3], elbowR: [-0.85, 0, 0], head: [0.26, 0, 0], torso: [0.05, 0, 0] },
  flex: { shoulderL: [-0.3, 0, 1.4], elbowL: [-1.9, 0, 0], shoulderR: [-0.3, 0, -1.4], elbowR: [-1.9, 0, 0], head: [-0.12, 0, 0], torso: [-0.1, 0, 0], hipL: [0, 0, 0.14], hipR: [0, 0, -0.14], hipsY: -0.05 },
  fire: { shoulderL: [-1.15, 0, 0.55], elbowL: [-0.75, 0, 0], shoulderR: [-1.15, 0, -0.55], elbowR: [-0.75, 0, 0], head: [0.05, 0, 0], torso: [-0.05, 0, 0] },
  laugh: { shoulderL: [-0.75, -0.45, 0.15], elbowL: [-1.75, 0, 0], shoulderR: [-0.75, 0.45, -0.15], elbowR: [-1.75, 0, 0], head: [-0.35, 0, 0], torso: [-0.2, 0, 0] },
  point: { shoulderR: [-1.45, 0, -0.35], elbowR: [-0.05, 0, 0], head: [0, -0.2, 0], torso: [0, -0.1, 0], shoulderL: [-0.75, -0.45, 0.15], elbowL: [-1.75, 0, 0] },
  read: { head: [0.06, -0.55, 0], torso: [0.12, -0.3, 0], shoulderL: [-0.3, 0, 0.3], elbowL: [-1.1, 0, 0], shoulderR: [-0.3, 0, -0.4], elbowR: [-1.1, 0, 0] },
  shrug: { shoulderL: [-0.5, 0, 0.75], elbowL: [-1.3, 0, 0], shoulderR: [-0.5, 0, -0.75], elbowR: [-1.3, 0, 0], head: [0.02, 0.35, 0.1], torso: [0, 0.1, 0] },
  win: { shoulderL: [-0.2, 0, 2.6], elbowL: [-0.3, 0, 0], shoulderR: [-0.2, 0, -2.6], elbowR: [-0.3, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0] },
};
const RELAX = A.POSES.relaxed;
const spinPose = (t, base, side) => { let p = base; for (let k = 0; k < 5; k++) { const who = side === 'L' ? 'man' : 'red', s0 = spinStart(who, k); if (t > s0 - 0.6 && t < s0 + 0.5) { p = mixPose(p, P[`reach${side}`], env(t, s0 - 0.45, s0 - 0.2, s0 - 0.06, s0 + 0.02)); p = mixPose(p, P[`swipe${side}`], env(t, s0 - 0.07, s0 + 0.03, s0 + 0.16, s0 + 0.45)); } } return p; };

const spark = [REV('r2c') - 0.62, REV('r2c') - 0.08], catIn = W.stopMan[3] - 0.05, zoom = [T0('r4d') - 0.1, W.start[4] - 0.35], yawn = REV('r4d');
const cards = [T0('r5c') - 0.1, T0('r5d') - 0.12], gold = W.stopMan[4], glow = gold + 0.34;   // glow = the camera leaves the wheel, light bursts behind แมน

function act(t, S) {
  const { M, R, K, G } = S, sm = STOP.man, sr = STOP.red;
  Object.assign(M, { x: 0, z: Z, ry: Math.PI, tag: 0, slime: seen(t, sm[0], 0.5), puddle: seen(t, sm[0], 0.8), earth: seen(t, sm[1], 0.6), bow: seen(t, sm[2], 0.4), pose: RELAX, expr: 'determined' });
  Object.assign(R, { x: 0, z: -Z, demon: seen(t, sr[0], 0.55), smoke: 0.8, fire: seen(t, sr[1], 0.4), bat: seen(t, sr[2], 0.35), pose: A.POSES.armsCrossed, expr: 'smirk' });
  M.hits.push(...sm.slice(0, 4).map((x, i) => [x, i ? 0.22 : 0.32]), [spark[1], -0.3], [gold, 0.45]);
  // เรด
  if (R.bat > 0) R.pose = { ...PO.batGuard, torso: [0, -0.1, 0], head: [0, 0.05, 0], hipL: undefined, kneeL: undefined, hipR: undefined, kneeR: undefined, hipsY: 0 };
  for (const k of ['hipL', 'kneeL', 'hipR', 'kneeR']) if (R.pose[k] === undefined) delete R.pose[k];
  R.pose = mixPose(R.pose, P.flex, near(t, sr[0], 0, 0.25, 1.1, 1.5)); R.rage = near(t, sr[0], 0, 0.2, 0.9, 1.6); R.pose = mixPose(R.pose, P.fire, near(t, sr[1], 0, 0.25, 1.3, 1.7));
  const flick = env(t, spark[0] - 0.3, spark[0] - 0.05, spark[0] + 0.12, spark[0] + 0.35); R.pose = mixPose(R.pose, P.point, flick);
  const laugh = env(t, spark[1] + 0.05, spark[1] + 0.3, T1('r2c') + 0.1, T1('r2c') + 0.4); R.pose = A.addPose(mixPose(R.pose, P.laugh, laugh), { torso: [Math.sin(t * 26) * 0.05 * laugh, 0, 0], hipsY: Math.abs(Math.sin(t * 13)) * 0.12 * laugh }); if (laugh > 0.2) R.expr = 'happy';
  const sw = t - sr[2] - 0.12; R.swing = env(sw, 0, 0.15, 0.55, 0.8); R.u = clamp01((sw - 0.18) / 0.26); if (R.swing > 0) { R.pose = mixPose(R.pose, { ...PO.batGuard, torso: [0.1, -0.75 + R.u * 1.5, 0], head: [-0.05, 0.6 - R.u * 1.2, 0] }, R.swing); R.expr = 'angry'; } R.swoosh = env(sw, 0.16, 0.22, 0.4, 0.55);
  if (t > sr[3] + 0.1 && t < sr[3] + 1) { R.expr = 'surprised'; R.add = { head: [0, 0.5 * near(t, sr[3], 0.1, 0.25, 0.7, 0.95), 0] }; }
  if (t > T0('r4c') + 1.2 && t < W.start[4]) R.expr = 'happy';
  if (t > sr[4]) { R.expr = 'surprised'; R.pose = mixPose(mixPose(R.pose, P.read, near(t, sr[4], 0, 0.2, 0.9, 1.2)), P.shrug, near(t, sr[4], 0.95, 1.25, 1.9, 2.3)); if (t > T1('r5b') + 0.3) R.expr = 'smirk'; }
  if (t > T0('r5c') + 0.2 && t < T0('r5d')) R.expr = 'happy';
  if (t > T0('r5d') + 0.15) R.expr = 'surprised'; if (t > T0('r5d') + 0.9) R.expr = 'smirk'; if (t > gold + 0.12) { R.expr = 'scared'; R.pose = mixPose(R.pose, A.POSES.shocked, env(t, gold + 0.1, gold + 0.3, 99, 100)); R.hang = 1; }
  // the frog arrives with a big hop and lands on เรด's shoulder
  const g = t - sr[3] + 0.12; G.k = seen(t, sr[3] - 0.2, 0.2); if (g < 0.5) { const p = clamp01(g / 0.5); G.at = [lerp(6.2, 1.5, p), lerp(0, 4.9, p) + Math.sin(Math.PI * p) * 2.6, lerp(-6.2, -9.1, p)]; G.ry = -1.2 * (1 - p); G.hop = 1; } G.croak = Math.max(near(t, sr[3], 0.45, 0.55, 0.7, 0.8), near(t, sr[3], 0.95, 1.05, 1.2, 1.3), near(t, sr[4], 0.6, 0.7, 0.85, 0.95));
  // แมน
  if (t < sm[0]) M.expr = t < sr[0] ? 'determined' : 'surprised';
  else if (t < W.start[1]) { M.expr = 'surprised'; M.pose = mixPose(RELAX, P.hands, near(t, sm[0], 0.15, 0.4, 1.5, 1.9)); M.add = { head: [0, Math.sin((t - sm[0]) * 5) * 0.28 * near(t, sm[0], 0.4, 0.6, 1.4, 1.7), 0] }; }
  M.pose = mixPose(M.pose, P.hands, near(t, sm[1], 0, 0.25, 0.8, 1.05)); if (t > sm[1] && t < spark[1]) M.expr = 'happy';
  if (t > spark[1] && t < W.start[2] + 0.2) { M.expr = 'scared'; M.jitter = 0.06 * (1 - seen(t, T1('r2c') - 0.3, 0.6)); M.pose = mixPose(M.pose, PO.shield, near(t, spark[1], 0, 0.1, 0.55, 0.9)); M.pose = mixPose(M.pose, P.hands, near(t, spark[1], 0.6, 0.95, 1.3, 1.6)); }
  const bow = near(t, sm[2], 0.05, 0.35, 1.25, 1.6); M.aim = bow; M.nocked = bow > 0.4 && t < sm[2] + 1.2; M.pull = seen(t, sm[2] + 0.3, 0.35) * (t < sm[2] + 1.2 ? 1 : 0); M.dir = V(-0.62, 0.1, -0.72).normalize(); M.pose = mixPose(M.pose, PO.bowAim, bow); M.ry = Math.PI - 0.55 * bow; if (t > sm[2] && t < W.start[3] + 0.8) M.expr = 'smirk';
  if (t > sm[3] && t < W.start[4]) { M.expr = t < zoom[0] ? 'surprised' : 'neutral'; M.add = { head: [0.34 * near(t, sm[3], 0.1, 0.35, 3.2, 3.6), 0.42 * near(t, sm[3], 0.1, 0.35, 3.2, 3.6), 0] }; }
  if (t > cards[0]) { const k = env(t, cards[0], cards[0] + 0.5, T0('r5d'), T0('r5d') + 0.2); M.pose = mixPose(M.pose, A.POSES.sad, k); if (t < T0('r5d')) M.expr = 'sad'; }
  if (t > T0('r5d')) { M.expr = 'surprised'; if (t > T0('r5d') + 0.8) M.expr = 'determined'; if (t > gold) { M.expr = t < glow + 0.12 ? 'surprised' : 'happy'; M.pose = mixPose(M.pose, P.win, env(t, glow, glow + 0.25, 99, 100)); } }
  M.pose = spinPose(t, M.pose, 'L'); R.pose = spinPose(t, R.pose, 'R');
  const hop = (t0) => (t > t0 && t < t0 + 0.35 ? Math.sin((Math.PI * (t - t0)) / 0.35) * 0.4 : 0); M.y = sm.reduce((a, x) => a + hop(x), 0); R.y = sr.slice(0, 4).reduce((a, x) => a + hop(x), 0);
  // the cat strolls in, sits down and washes; nothing impresses it
  const c = clamp01((t - catIn + 0.5) / 0.95); K.k = t > catIn - 0.5 ? 1 : 0; K.at = [lerp(5.6, -2.35, c), 0, lerp(6.4, 7.5, c * c)]; K.ry = c < 1 ? -Math.PI / 2 : lerp(-Math.PI / 2, -Math.PI, ease.inOut(clamp01((t - catIn - 0.45) / 0.3))); const y = env(t, yawn - 0.1, yawn + 0.2, yawn + 0.75, yawn + 1.0);
  K.set = c < 1 ? { run: 1 } : { sit: seen(t, catIn + 0.45, 0.3), lick: Math.max(env(t, catIn + 0.8, catIn + 0.95, yawn - 0.45, yawn - 0.3), t > yawn + 1.4 && t < gold ? near(t, yawn, 1.5, 1.7, 7, 7.2) : 0), yawn: y, look: [y * -0.1, 0, 0], alert: t > gold ? 1 : 0 }; K.scale = 1.1;
}

export default {
  duration: LEN.s2, mood: 'sunset', bloom: 0.45,
  setup(ctx) {
    const { scene, stage, lights } = ctx, cast = createCast(ctx, { light: 'split', seed: 11 }), { fx } = cast;
    const wheels = {}; for (const [who, s] of [['man', 1], ['red', -1]]) { const w = createWheelV2({ radius: 2.75, standHeight: 3.95 }); w.root.position.set(WX, TOP, s * (Z - 0.7)); w.root.rotation.y = s > 0 ? Math.PI - 0.16 : 0.16; scene.add(w.root); wheels[who] = w; }
    const cams = { man: new THREE.PerspectiveCamera(40, 1.125, 0.1, 600), red: new THREE.PerspectiveCamera(40, 1.125, 0.1, 600) };
    const burst = { man: F.createBurst(scene, { seed: 3 }), red: F.createBurst(scene, { seed: 5 }) };
    const beam = TW.energyBeam(scene, { from: [0, 0, 13], to: [0, 60, 13], color: 0xffb020, width: 1.5 }); beam.group.traverse((o) => { if (o.isSprite) o.visible = false; if (o.isMesh) o.material.color.multiplyScalar(0.3); });
    const halo = F.glowSprite(0xffc850, 1); scene.add(halo);
    // effects at fixed times
    const m = V(0, TOP + 3.4, Z), feet = V(0, TOP + 0.3, Z), s1 = spark[1];
    fx.drops.add({ t: STOP.man[0], n: 16, at: m, speed: 5, up: 7, size: [0.12, 0.34], life: 1.6 }); fx.stones.add({ t: STOP.man[1], n: 12, at: feet, speed: 3, up: 7, size: [0.12, 0.36], life: 1.6 });
    fx.puffs.add({ t: s1, dur: 0.7, n: 46, at: m, r: 0.9, spread: 2.4, v: [0, 5, 0], life: 1.3, size: [0.8, 2.6], color: 0xb4c2b8, alpha: 0.2 }); fx.sparks.add({ t: s1, n: 40, at: m, spread: 8, v: [0, 3, 0], life: 0.7, size: [0.36, 0.05], color: 0xffc060, color2: 0xff4a10, alpha: 0.9 });
    fx.sparks.add({ t: glow - 0.05, dur: 0.8, n: 90, at: V(0, TOP + 1, Z + 1.4), r: 2, spread: 7, v: [0, 9, 0], life: 1.4, size: [0.34, 0.05], color: 0xffe9a0, color2: 0xffb020, alpha: 0.9 });
    for (const x of STOP.red.slice(0, 4)) fx.puffs.add({ t: x, n: 16, at: V(0, TOP + 0.3, -Z), flat: true, spread: 5, life: 0.9, size: [0.8, 2.2], color: 0x8a6a7a, alpha: 0.3 });
    for (const x of STOP.man) fx.puffs.add({ t: x, n: 16, at: feet, flat: true, spread: 5, life: 0.9, size: [0.8, 2.2], color: 0x8a9a7a, alpha: 0.3 });
    const rings = X.createShockRings(scene, [...STOP.red.map((x) => ({ t: x, at: V(0, TOP + 0.05, -Z), r: 6, color: 0xff5a4a })), ...STOP.man.map((x, k) => ({ t: x, at: V(0, TOP + 0.05, Z), r: k === 4 ? 12 : 6, dur: k === 4 ? 0.8 : 0.5, color: k === 4 ? 0xffd860 : 0x39ff88 })), { t: glow, at: V(0, TOP + 0.06, Z), r: 9, dur: 0.8, color: 0xffd860 }, { t: W.fight, at: V(0, TOP + 0.05, 0), r: 12, dur: 0.7 }]);
    cast.mute(); scene.traverse((o) => { if (o.isPointLight && !o.userData.pool) o.visible = false; });

    // ---- overlay
    const hud = createHud(1080, 1920), tc = textCanvas;
    const band = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0, z: 0 }), line = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1, opacity: 0 });
    const vs = hud.add(tc('VS', { size: 92, stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { x: 540, y: 960, z: 3 });
    const banners = WHEELS_V2.map((w, k) => hud.add(tc(`วงที่ ${k + 1}/5 · ${w.title}`, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 4, opacity: 0 }));
    const tag = { red: hud.add(tc('เรด', { size: 54, stroke: '#3a0000', strokeWidth: 8, bg: '#b3202a', border: '#ffffff', pad: 18, radius: 22, borderWidth: 4 }), { z: 2, opacity: 0 }), man: hud.add(tc('แมน', { size: 54, stroke: '#03240f', strokeWidth: 8, bg: '#12924a', border: '#ffffff', pad: 18, radius: 22, borderWidth: 4 }), { z: 2, opacity: 0 }) };
    const res = {}; for (const who of ['man', 'red']) res[who] = PICK[who].map((p) => {
      const s = p.slot, T = TIERS[s.tier], legend = s.tier === 'L';
      return { label: hud.add(tc(`${s.icon} ${s.label}!`, { size: legend ? 122 : 92, color: legend ? '#ffe14a' : s.tier === 'R' ? '#e6c8ff' : '#ffffff', stroke: legend ? '#7a3a00' : s.tier === 'R' ? '#4a1a86' : '#140a00', strokeWidth: legend ? 20 : 14 }), { z: 6, opacity: 0 }),
        tier: hud.add(tc(legend ? 'ระดับตำนาน' : T.name, { size: legend ? 62 : 46, stroke: '#140a00', strokeWidth: 8, bg: T.color, border: '#ffffff', borderWidth: 4, pad: 14, radius: 22 }), { z: 6, opacity: 0 }),
        chip: hud.add(tc(`${s.icon} ${s.label}`, { size: 38, color: legend ? '#ffe27a' : s.tier === 'R' ? '#e6c8ff' : '#ffffff', stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.78)', border: T.color, borderWidth: 5, pad: 14, radius: 22, shadow: false }), { z: 5, opacity: 0 }) };
    });
    const stamp = hud.add(tc('การันตี!', { size: 170, color: '#ffe14a', stroke: '#8a0f14', strokeWidth: 24, bg: 'rgba(140,14,22,0.92)', border: '#ffe14a', borderWidth: 12, pad: 34, radius: 34 }), { z: 7, opacity: 0 }), onlyRare = hud.add(tc('เหลือแค่ แรร์ กับ ตำนาน', { size: 50, color: '#ffe27a', stroke: '#140a00', strokeWidth: 9, bg: 'rgba(10,8,20,0.82)', border: '#ffc94a', borderWidth: 4, pad: 16, radius: 22 }), { z: 6, opacity: 0 });
    const noRare = hud.add(tc('ยังไม่มีแรร์เลย', { size: 78, color: '#ff9a8a', stroke: '#2a0508', strokeWidth: 14 }), { z: 7, opacity: 0 }), fight = hud.add(tc('สู้!', { size: 320, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 34 }), { x: 540, y: 1430, z: 7, opacity: 0 });
    // the spark that jumps over the line from เรด's half into แมน's half
    const sc = document.createElement('canvas'); sc.width = sc.height = 256; { const g = sc.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 126); r.addColorStop(0, '#fff6d0'); r.addColorStop(0.25, '#ffc040'); r.addColorStop(0.55, 'rgba(255,90,16,0.85)'); r.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); } const ember = Array.from({ length: 9 }, () => hud.add(sc, { z: 5, opacity: 0 }));
    const dark = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0x05030c, opacity: 0, z: 0 }), speed = X.createSpeedLines(hud);
    const views = { red: { camera: cams.red, rect: [0, 0.5, 1, 0.5] }, man: { camera: cams.man, rect: [0, 0, 1, 0.5] } }; setViews(stage, [views.red, views.man, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { cast, wheels, cams, burst, beam, halo, rings, views, lights, stage, hud: { band, line, vs, banners, tag, res, stamp, onlyRare, noRare, fight, ember, dark, speed, subs: createSubs(hud, SUBS.s2) } };
  },

  update(t, ctx, st) {
    const { cast, wheels, cams, burst, beam, halo, rings, views, hud: H, stage, lights } = st, { fx, pool } = cast, merged = t >= W.merge, S = cast.fresh();
    setLight(lights, stage, merged ? 'fight' : 'split'); const drama = env(t, W.start[4], W.start[4] + 0.4, gold, gold + 0.15); stage.renderer.toneMappingExposure = 1.1 - 0.3 * drama;
    act(t, S); const { M, R, K } = S;
    if (merged) { const g = ease.out(clamp01((t - W.merge) / 0.4)); Object.assign(M, { z: 7.2 - g * 1.2, ry: Math.PI, pose: PO.guard, expr: 'determined', y: 0, aim: 0, nocked: false }); Object.assign(R, { z: -7.2 + g * 1.2, pose: PO.batGuard, expr: 'angry', y: 0, hang: 0, fire: 0.5, rage: seen(t, W.fight, 0.3) }); K.at = [-2.7, 0, 5.4]; K.ry = 2.6; K.set = { sit: 1, alert: 1 }; for (const s of [M, R]) s.add = { hipsY: Math.abs(Math.sin(t * 5.2 + s.z)) * 0.08 }; }
    cast.place(t, S, t); cast.fxUpdate(t); rings.update(t); pool.off();

    // ---- wheels
    let round = 0; for (let k = 0; k < 5; k++) if (t >= W.start[k]) round = k;
    for (const who of ['man', 'red']) {
      const k = round, [a0, a1] = SPINS[who][k], s0 = spinStart(who, k), s1 = STOP[who][k], ang = spinAngle(t, s0, s1, a0, a1), next = spinAngle(t + 1 / 60, s0, s1, a0, a1), pity = who === 'man' && k === 4 && t >= T0('r5d');
      const flipK = pity ? ease.inOut(clamp01((t - T0('r5d')) / 0.45)) : k ? ease.inOut(clamp01((t - W.start[k]) / 0.45)) : 1;
      wheels[who].update(t, { face: pity ? PITY_FACE : k, angle: ang, speed: Math.abs(next - ang) * 60, winner: PICK[who][k].index, win: t >= s1 ? 1 - clamp01((t - s1 - 1.2) / 0.4) : 0, flipK, show: merged ? 0 : popScale(t, 0.05, { dur: 0.45 }), dim: who === 'man' && k === 4 && t < T0('r5d') ? 0.6 : 0 });
    }
    for (const who of ['man', 'red']) { const k = STOP[who].filter((x) => x <= t).length - 1; burst[who].update(t, k >= 0 ? STOP[who][k] : null, V(0, TOP, who === 'man' ? Z : -Z), { man: [0x39ff88, 0xc8a060, 0xb8ffd0, 0xffa040, 0xffd040], red: [0xff3a4a, 0xff7a2a, 0xffb060, 0x6ae04a, 0xff9a7a] }[who][Math.max(0, k)], who === 'man' && k === 4 ? 1.3 : 0.9); }
    if (merged) for (const b of [burst.man, burst.red]) b.update(t, null, V());
    const ga = t - glow, gk = merged ? 0 : clamp01(ga / 0.15); beam.update(t, { grow: ga > 0 && !merged ? 1 : 0, width: Math.max(0.001, ease.out(gk)) }); halo.visible = ga > 0 && !merged; halo.position.set(0, 5, Z + 2.6); halo.scale.setScalar(13 * ease.out(gk) + Math.sin(t * 9) * 0.5); halo.material.opacity = 0.32;
    if (ga > 0 && !merged) pool.set(0, V(0, 7, Z + 2.4), 0xffc040, 34, 20); else if (!merged) pool.set(0, V(0.8, 5.4, Z - 5), 0xffe6d6, 13, 13);
    if (!merged) pool.set(1, V(0.4, 4.9, -Z + 4.2), R.fire > 0.5 ? 0xffa468 : 0xffe2d0, 13 + 3 * R.fire * Math.sin(t * 31) * 0.4, 13);      // soft light on both faces, warmer on เรด once his hands burn
    fx.swoosh.set(R.u, V(R.x, TOP + 3.95, R.z), R.ry, 4.9, merged ? 0 : R.swoosh ?? 0, {});

    // ---- cameras: focus 0 = fighter + wheel, 1 = fighter, -1 = wheel
    const div = 960 + 384 * env(t, zoom[0], zoom[0] + 0.45, zoom[1], zoom[1] + 0.4), catK = env(t, zoom[0], zoom[0] + 0.5, zoom[1], zoom[1] + 0.4), hM = div / 1920;
    const focus = (who) => { let f = 0; for (let k = 0; k < 5; k++) { const s = STOP[who][k]; f += near(t, s, 0, 0.3, 1.15, 1.7) - 0.35 * near(t, s, -0.7, -0.25, -0.05, 0.1); } return f; };
    const half = (who) => {
      const s = who === 'man' ? 1 : -1; let f = focus(who); const last = who === 'man' ? env(t, T0('r5d') - 0.05, T0('r5d') + 0.25, glow - 0.08, glow + 0.12) : 0, push = who === 'man' ? ease.inOut(clamp01((t - gold + 1.3) / 1.2)) * (1 - clamp01((t - glow + 0.08) / 0.2)) : 0; if (last > 0) f = -last; if (who === 'man' && t > gold) f = lerp(-last, 0.75, ease.inOut(clamp01((t - glow + 0.08) / 0.24)));
      const fp = Math.max(0, f), fn = Math.max(0, -f), dr = Math.sin(t * 0.4 + s) * 0.35;
      let look = V(-2.75 + 2.1 * fp - 2.9 * fn, 4.25 + 0.25 * fp + 0.35 * fn + push * 1.6, s * (Z - 0.4)), pos = V((s > 0 ? -1.2 : -4.3) + dr + 1.2 * fp - 2.4 * fn, 4.9 + 0.3 * fp, s * (Z - 12.8 + 1.2 * fp)), halfW = 6.35 - 1.5 * fp - 2.3 * fn - push * 1.0;
      if (who === 'man' && catK > 0) { look.lerp(V(-2.35, 1.95, 7.5), catK); pos.lerp(V(0.5 + 0.5 * clamp01((t - zoom[0]) / 3), 1.6, lerp(0.3, 1.2, clamp01((t - zoom[0]) / 2.6))), catK); halfW = lerp(halfW, 1.85, catK); }
      const asp = 1080 / (who === 'man' ? div : 1920 - div), D = look.distanceTo(pos), fov = 2 * Math.atan(halfW / asp / D) * (180 / Math.PI); let sh = 0; for (const x of STOP[who]) if (t > x) sh += 0.16 * Math.max(0, 1 - (t - x) / 0.4); if (who === 'man') { sh += 0.25 * Math.max(0, 1 - Math.abs(t - T0('r5d') - 0.12) / 0.3) * (t > T0('r5d') + 0.1 ? 1 : 0) + 0.03 * push; if (t > spark[1]) sh += 0.14 * Math.max(0, 1 - (t - spark[1]) / 0.4); }
      setCam(cams[who], [pos.toArray(), look.toArray(), fov], 0, t, { shake: sh });
    };
    if (!merged) { half('man'); half('red'); } else { const q = clamp01((t - W.merge) / (LEN.s2 - W.merge)); setCam(cams.man, two([8.2, 4.2, 12.8], [9.4, 3.4, 10.6], { fill: 0.55, y: 4.4, a: [0, 6], b: [0, -6], max: 72 })(t, { b: {}, M, R }, q), q, t, { shake: 0.3 * Math.max(0, 1 - (t - W.fight) / 0.5) * (t > W.fight ? 1 : 0), punch: 0.08 * (t > W.fight ? 1 - ease.out(clamp01((t - W.fight) / 0.5)) : 0) }); }

    // ---- layout + overlay
    const sIn = ease.inOut(clamp01((t - W.splitIn[0]) / (W.splitIn[1] - W.splitIn[0]))), top = merged ? 1 : lerp(1, hM, sIn), on = merged ? 0 : 1;
    views.red.visible = !merged; views.red.rect = [0, merged ? 1 : lerp(1, hM, sIn), 1, Math.max(0.02, 1 - hM)]; views.man.rect = [0, 0, 1, merged ? 1 : top];
    H.band.set({ y: div, opacity: 0.95 * on, sx: Math.max(0.01, sIn) }); H.line.set({ y: div, opacity: on, sx: Math.max(0.01, sIn) }); H.dark.set({ opacity: 0.22 * drama * on });
    let ban = 0; H.banners.forEach((b, k) => { const s = popScale(t, W.start[k] + (k ? 0 : 0.12), { tOut: W.start[k] + 1.5 }); ban = Math.max(ban, s); b.set({ y: div, scale: s * (k === 4 ? 1.15 : 1), opacity: on }); });
    H.vs.set({ y: div, scale: popScale(t, 0.45, { dur: 0.4 }) * (1 - Math.min(1, ban)) * (1 - 0.45 * catK), opacity: on });
    H.tag.red.set({ x: 110, y: div + 72, scale: popScale(t, 0.3), opacity: on }); H.tag.man.set({ x: 110, y: div - 72, scale: popScale(t, 0.36), opacity: on });
    // results: label pops, then flies to the list at the edge of that half
    const cardK = env(t, cards[0], cards[0] + 0.35, cards[1], cards[1] + 0.25);
    for (const who of ['man', 'red']) H.res[who].forEach(({ label, tier, chip }, k) => {
      const s0 = STOP[who][k], hold = k === 4 && who === 'man' ? 9 : who === 'man' && k === 1 ? 0.75 : 1.0, fly = ease.inOut(clamp01((t - s0 - hold) / 0.35)), vis = on && t >= s0 ? 1 : 0, home = who === 'man' ? [120 + k * 210, 62] : [120 + k * 210, 1858], legend = who === 'man' && k === 4;
      const from = who === 'man' ? [540, legend ? 470 : 405] : [600, 1235], pos = [lerp(from[0], home[0], fly), lerp(from[1], home[1], fly)], fit = Math.min(1, 200 / chip.canvas.width), lfit = Math.min(1, 980 / label.canvas.width);
      label.set({ x: pos[0], y: pos[1], scale: vis * popScale(t, s0, { dur: 0.3 }) * lerp(1, 0.35, fly) * lfit, opacity: fly < 1 ? vis : 0, rot: Math.sin(t * 9) * 0.02 * (1 - fly) }); tier.set({ x: pos[0], y: pos[1] - (legend ? 132 : 98) * (1 - fly), scale: vis * popScale(t, s0 + 0.12, { dur: 0.28 }) * (1 - fly), opacity: fly < 0.9 ? vis : 0 });
      let cx = home[0], cy = home[1], cs = fit; if (who === 'man' && k < 4) { const kk = clamp01(cardK * 1.6 - k * 0.15); cx = lerp(cx, 150 + k * 260, ease.inOut(kk)); cy = lerp(cy, 420, ease.inOut(kk)); cs = lerp(fit, Math.min(1.25, 246 / chip.canvas.width), ease.inOut(kk)); if (cardK > 0.05 && cardK < 1.01 && t < cards[1]) { const tp = cards[0] + 0.45 + k * 0.27; tier.set({ x: cx, y: cy - 82, scale: 0.95 * popScale(t, tp, { dur: 0.2, tOut: cards[1], outDur: 0.1 }), opacity: t > tp ? on : 0 }); } }
      chip.set({ x: cx, y: cy, scale: fly >= 1 ? cs : 0, opacity: fly >= 1 ? on : 0 });
    });
    H.noRare.set({ x: 540, y: 560, scale: popScale(t, cards[0] + 0.5, { tOut: cards[1], outDur: 0.12 }), opacity: on, rot: Math.sin(t * 5) * 0.015 });
    const p0 = T0('r5d'), slam = clamp01((t - p0) / 0.12), up = ease.inOut(clamp01((t - W.manRelease5 + 0.05) / 0.35)); H.stamp.set({ x: lerp(540, 800, up), y: lerp(500, 850, up), scale: t < p0 ? 0 : (t < gold - 0.1 ? lerp(2.6, 1, ease.in(slam)) : popScale(t, p0, { tOut: gold - 0.1, outDur: 0.12 })) * lerp(1, 0.42, up), opacity: t < p0 ? 0 : on * Math.min(1, slam * 2), rot: lerp(-0.12, 0.04, up) }); H.onlyRare.set({ x: 540, y: 330, scale: popScale(t, p0 + 0.5, { tOut: gold - 0.4 }) * 1.05, opacity: on });
    H.ember.forEach((e, i) => { const q = clamp01((t - spark[0] - i * 0.02) / (spark[1] - spark[0])), live = t > spark[0] + i * 0.02 && t < spark[1] + i * 0.02; e.set({ x: lerp(690, 330, q), y: lerp(1500, 470, q) + Math.sin(Math.PI * q) * 190, scale: live ? (i ? 0.62 - i * 0.055 : 0.85) * (0.9 + Math.sin(t * 50 + i) * 0.1) : 0, opacity: live ? 0.95 - i * 0.09 : 0 }); });
    let fl = 0, col = 0xffffff; for (const [t0, k, d, c] of [[gold, 0.3, 0.14, 0xffe9a0], [glow, 0.45, 0.18, 0xffe9a0], [W.merge, 0.42, 0.14], [W.fight, 0.35, 0.12], [p0 + 0.1, 0.3, 0.1]]) { const a = t - t0; if (a >= 0 && a < d) { fl = k * (1 - a / d); if (c) col = c; } } H.speed.set(t, merged ? 0.75 * env(t, W.fight - 0.02, W.fight + 0.05, W.fight + 0.5, W.fight + 0.8) : 0, fl, col);
    H.fight.set({ scale: popScale(t, W.fight, { dur: 0.32 }), opacity: t > W.fight ? 1 : 0, rot: -0.07 + Math.sin(t * 40) * 0.02 * Math.max(0, 1 - (t - W.fight) * 2) }); H.subs(t);
  },
};
