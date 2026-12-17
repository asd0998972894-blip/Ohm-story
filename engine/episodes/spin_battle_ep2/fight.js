// Spin Battle EP2, shot 3 (61 s): the fight, played from the battle log in roll.json (15 rounds), with HP bars.
// Both keep the forms they won on the wheels: Kao = goblin + poison + spear + phoenix (+ shout), Red = slime + earth + banana
// + chicken (+ meteor). Every hit and HP number below comes from the log, in order; only the timing is staged
// to the narration (vo_cues.js). Kao stands at +z facing -z, Red at -z facing +z (same as EP1 / the wheel shot).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, createHpBar } from '../../lib/hud.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import { CUES, SHOT_LENGTH } from './vo_cues.js';
import { KAO_AT, RED_AT, KAO_COLOR, GOBLIN_SCALE, MAX_HP, arenaLights, buildCast, merge, track, kf, stepAt } from './common.js';

const DURATION = SHOT_LENGTH.fight;
const cue = Object.fromEntries(CUES.fight.map((c) => [c.id, c]));
const at = (id) => cue[id].t + (cue[id].rv || 0);
const HOME_K = 4.6, HOME_R = -4.6;           // z where each stands during the exchanges (they start at ±9)

// ---------------- the fight, beat by beat (who/what/damage/HP after, from roll.json)
// kinds: spear, banana, poison (Kao's poison cloud), fire (phoenix), rock (Red's earth), peck (chicken), tick (poison damage),
//        regen (slime heals), dodge, slip, shout, call (meteor called), meteor, revive, ko
const B = [
  // round 1
  { t: at('f1'), k: 'spear', dmg: 13, red: 183 },
  { t: 2.55, k: 'banana', miss: true }, { t: 2.8, k: 'dodge' },
  { t: 3.7, k: 'regen', red: 190 },
  // round 2
  { t: 4.75, k: 'poison', dmg: 8, red: 182 }, { t: at('f3'), k: 'fire', dmg: 11, red: 171 },
  { t: at('f4'), k: 'rock', dmg: 20, crit: true, kao: 125 }, { t: 8.95, k: 'peck', dmg: 5, kao: 120 },
  { t: 9.5, k: 'tick', dmg: 9, red: 162 }, { t: at('f5'), k: 'regen', red: 169 },
  // round 3 (fast, no narration)
  { t: 12.0, k: 'spear', dmg: 14, red: 155 }, { t: 12.85, k: 'banana', dmg: 6, kao: 114, peel: true },
  { t: 13.7, k: 'tick', dmg: 9, red: 146 }, { t: 14.3, k: 'regen', red: 153 },
  // round 4: Kao slips on the peel and loses his turn
  { t: at('f6'), k: 'slip' },
  { t: 18.2, k: 'rock', miss: true }, { t: 19.3, k: 'peck', dmg: 6, kao: 108 },
  { t: 20.0, k: 'tick', dmg: 9, red: 144 }, { t: 20.5, k: 'regen', red: 151 },
  // round 5: again
  { t: 21.25, k: 'spear', dmg: 15, red: 136 }, { t: 21.85, k: 'banana', dmg: 9, crit: true, kao: 99, peel: true },
  { t: 22.35, k: 'slip' }, { t: 22.95, k: 'regen', red: 143 },
  // round 6 (Kao still down)
  { t: 23.6, k: 'rock', dmg: 15, kao: 84 }, { t: 24.35, k: 'peck', dmg: 6, kao: 78 }, { t: 24.95, k: 'regen', red: 150 },
  // round 7
  { t: 25.75, k: 'spear', dmg: 14, red: 136 }, { t: 26.4, k: 'banana', dmg: 6, kao: 72 }, { t: 26.95, k: 'regen', red: 143 },
  // round 8
  { t: 27.6, k: 'poison', dmg: 9, red: 134 }, { t: 28.2, k: 'fire', dmg: 13, red: 121 },
  { t: 28.8, k: 'rock', dmg: 12, kao: 60 }, { t: 29.35, k: 'peck', dmg: 6, kao: 54 },
  { t: 29.75, k: 'tick', dmg: 9, red: 112 }, { t: 30.1, k: 'regen', red: 119 },
  // round 9: the shout
  { t: 30.55, k: 'shout' }, { t: 32.75, k: 'banana', dmg: 3, kao: 51, weak: true },
  { t: 33.5, k: 'tick', dmg: 9, red: 110 }, { t: 33.95, k: 'regen', red: 117 },
  // round 10
  { t: 35.25, k: 'poison', dmg: 8, red: 109 }, { t: at('f12'), k: 'fire', dmg: 11, red: 98 },
  { t: 37.1, k: 'rock', dmg: 12, kao: 39 }, { t: 37.6, k: 'peck', dmg: 4, kao: 35 },
  { t: 38.0, k: 'tick', dmg: 9, red: 89 }, { t: 38.3, k: 'regen', red: 96 },
  // round 11
  { t: 38.7, k: 'spear', dmg: 16, red: 80 }, { t: 39.3, k: 'banana', dmg: 6, kao: 29 },
  { t: 39.7, k: 'tick', dmg: 9, red: 71 }, { t: 40.0, k: 'regen', red: 78 },
  // round 12: Red calls the meteor
  { t: 40.45, k: 'poison', dmg: 8, red: 70 }, { t: 41.0, k: 'fire', dmg: 15, red: 55 },
  { t: 41.6, k: 'call' },
  { t: 43.1, k: 'tick', dmg: 9, red: 46 }, { t: 43.45, k: 'regen', red: 53 },
  // round 13: one more stab, then the meteor lands; the phoenix brings Kao back
  { t: 44.95, k: 'spear', dmg: 12, red: 41 },
  { t: cue.f16.t, k: 'meteor', dmg: 44, kao: 0 },
  { t: cue.f19.t + 0.1, k: 'revive', kao: 44 },
  { t: 51.95, k: 'banana', dmg: 5, kao: 39 }, { t: 52.3, k: 'tick', dmg: 9, red: 32, quick: true }, { t: 52.55, k: 'regen', red: 39, quick: true },
  // round 14
  { t: at('f20'), k: 'poison', dmg: 18, crit: true, red: 21 }, { t: 53.85, k: 'fire', dmg: 11, red: 10 },
  { t: 55.25, k: 'rock', dmg: 13, kao: 26 }, { t: 55.85, k: 'peck', dmg: 6, kao: 20 },
  { t: 56.25, k: 'tick', dmg: 9, red: 1 }, { t: 56.6, k: 'regen', red: 8 },
  // round 15: the last stab
  { t: cue.f23.t + 0.05, k: 'spear', dmg: 14, red: 0, final: true },
  { t: cue.f23.t + 0.1, k: 'ko' },
];
const ev = (k) => B.filter((b) => b.k === k);
const POISONED = [[4.75, 20.5], [27.6, 56.6]];                   // Red is visibly poisoned (log: poisoned / poison ticks)
const SCARED = [30.9, 34.0];                                     // log: scared for 2 turns
const T = { call: 41.6, meteorIn: cue.f14.t, meteorHit: cue.f16.t, down: cue.f16.t + 0.9, revive: cue.f19.t + 0.1, up: cue.f19.t + 1.2, jump: cue.f22.t + 0.1, ko: cue.f23.t + 0.05, win: cue.f23.t + 1.0 };
const SLIPS = ev('slip').map((b) => b.t);
// for the audio build (episodes/.../audio/build_audio.py reads these)
export const TIMING = () => ({ B, T, SLIPS, SCARED, DOWN });
const DOWN = [[SLIPS[0], 19.9], [SLIPS[1], 25.2], [T.meteorHit + 0.15, T.up]];   // Kao on the ground

// HP over time
const hpAt = (who, t) => { let hp = MAX_HP[who]; for (const b of B) if (b.t <= t && b[who] != null) hp = b[who]; return hp; };

// ---------------- poses
const PZ = {
  spearGuard: { shoulderR: [-1.0, 0, -0.15], elbowR: [-0.55, 0, 0] },
  thrust: { torso: [0.3, 0, 0], head: [-0.25, 0, 0], shoulderR: [-1.6, 0, -0.05], elbowR: [0, 0, 0], shoulderL: [0.4, 0, 0.3], hipL: [-0.7, 0, 0.05], kneeL: [0.6, 0, 0], hipR: [0.45, 0, -0.05], hipsY: -0.35 },
  cast: { shoulderL: [-1.5, 0, 0.15], elbowL: [0, 0, 0], torso: [0.12, 0, 0], head: [0, 0, 0] },
  hit: { torso: [-0.35, 0, 0], head: [-0.35, 0, 0], shoulderL: [0.1, 0, 0.9], shoulderR: [0.1, 0, -0.9], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], hipsY: -0.1 },
  slip: { hipL: [-1.5, 0, 0.2], hipR: [-1.0, 0, -0.2], kneeL: [0.2, 0, 0], kneeR: [0.5, 0, 0], shoulderL: [-0.6, 0, 2.2], shoulderR: [-0.6, 0, -2.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [0.4, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  jump: { hipL: [-1.2, 0, 0.1], kneeL: [1.6, 0, 0], hipR: [-0.6, 0, -0.1], kneeR: [1.0, 0, 0], shoulderR: [-2.8, 0, -0.2], elbowR: [-0.2, 0, 0], shoulderL: [-0.8, 0, 0.9], torso: [-0.15, 0, 0], head: [0.2, 0, 0], hipsY: 0.2 },
  dive: { shoulderR: [-1.9, 0, -0.05], elbowR: [0, 0, 0], torso: [0.45, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0], kneeL: [0.9, 0, 0], hipR: [0.4, 0, 0], kneeR: [1.1, 0, 0] },
  windup: { shoulderR: [-2.9, 0, -0.35], elbowR: [-0.4, 0, 0], torso: [-0.15, 0.3, 0], shoulderL: [-0.6, 0, 0.5] },
  swing: { shoulderR: [-1.0, 0, 0.45], elbowR: [-0.2, 0, 0], torso: [0.25, -0.4, 0], shoulderL: [-0.3, 0, 0.4], hipL: [-0.4, 0, 0.1], kneeL: [0.4, 0, 0] },
  lift: { shoulderL: [-2.9, 0, 0.35], elbowL: [-0.2, 0, 0], shoulderR: [-2.9, 0, -0.35], elbowR: [-0.2, 0, 0], head: [-0.25, 0, 0], torso: [-0.1, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.2], elbowL: [0, 0, 0], shoulderR: [-1.3, 0, -0.2], elbowR: [0, 0, 0], torso: [0.35, 0, 0], head: [-0.2, 0, 0], hipL: [-0.5, 0, 0.1], kneeL: [0.5, 0, 0] },
  cower: { torso: [0.3, 0, 0], head: [0.35, 0, 0], shoulderL: [-1.9, 0, 0.5], elbowL: [-2.0, 0, 0], shoulderR: [-1.9, 0, -0.5], elbowR: [-2.0, 0, 0], hipL: [-0.5, 0, 0.15], kneeL: [0.8, 0, 0], hipR: [-0.5, 0, -0.15], kneeR: [0.8, 0, 0], hipsY: -0.45 },
  sitKO: { hipL: [-1.55, 0, 0.3], hipR: [-1.55, 0, -0.3], kneeL: [0.3, 0, 0], kneeR: [0.3, 0, 0], shoulderL: [0.5, 0, 0.5], shoulderR: [0.5, 0, -0.5], head: [0.35, 0.3, 0.15], torso: [0.2, 0, 0], hipsY: -1.85 },
};

function buildTracks() {
  const kGuard = merge('fightReady', PZ.spearGuard);
  const rGuard = merge('fightReady', 'bananaRest');
  const kao = [[0, kGuard]], red = [[0, rGuard]];
  for (const b of B) {
    const t = b.t;
    if (b.k === 'spear' && !b.final) kao.push([t - 0.4, kGuard], [t - 0.06, PZ.thrust], [t + 0.3, PZ.thrust], [t + 0.7, kGuard]);
    if (b.k === 'poison') kao.push([t - 0.35, kGuard], [t - 0.05, merge(kGuard, PZ.cast)], [t + 0.5, merge(kGuard, PZ.cast)], [t + 0.8, kGuard]);
    if (b.k === 'fire') kao.push([t - 0.4, kGuard], [t - 0.1, merge(kGuard, { shoulderL: [-1.2, 0, 0.6], head: [-0.1, 0.2, 0] })], [t + 0.5, kGuard]);
    if (b.k === 'banana') red.push([t - 0.55, rGuard], [t - 0.2, merge(rGuard, PZ.windup)], [t + 0.02, merge(rGuard, PZ.swing)], [t + 0.35, merge(rGuard, PZ.swing)], [t + 0.75, rGuard]);
    if (b.k === 'rock') red.push([t - 1.0, rGuard], [t - 0.7, PZ.lift], [t - 0.45, PZ.lift], [t - 0.3, PZ.hurl], [t + 0.2, PZ.hurl], [t + 0.6, rGuard]);
    if ((b.k === 'rock' || b.k === 'banana' || b.k === 'peck') && !b.miss && b.kao > 0 && !inDown(t)) kao.push([t - 0.02, kGuard], [t + 0.1, PZ.hit], [t + 0.45, kGuard]);
    if ((b.k === 'spear' || b.k === 'fire' || b.k === 'poison') && !b.final) red.push([t - 0.02, rGuard], [t + 0.1, merge(PZ.hit, 'bananaRest')], [t + 0.45, rGuard]);
    if (b.k === 'dodge') kao.push([t - 0.05, kGuard], [t + 0.1, merge(PZ.jump, PZ.spearGuard)], [t + 0.5, kGuard]);
  }
  // falls (slips + meteor): pose handled in update (root rotation); here just the body shape
  for (const [d0, d1] of DOWN) kao.push([d0 - 0.02, kGuard], [d0 + 0.35, PZ.slip], [d0 + 0.9, PZ.lying], [d1 - 0.6, PZ.lying], [d1, kGuard]);
  // shout
  kao.push([30.5, kGuard], [30.75, merge('shout', PZ.spearGuard)], [31.9, merge('shout', PZ.spearGuard)], [32.3, kGuard]);
  red.push([30.9, rGuard], [31.15, merge(PZ.cower, 'bananaRest')], [32.45, merge(PZ.cower, 'bananaRest')], [32.6, merge(rGuard, PZ.windup)], [32.75, merge(PZ.cower, PZ.swing)], [33.2, merge(PZ.cower, 'bananaRest')], [34.0, rGuard]);
  // meteor call: looks up, both arms up
  red.push([40.3, rGuard], [40.8, merge('lookUp', 'bananaRest')], [41.4, merge('lookUp', 'bananaRest')], [41.7, merge('victory', { head: [-0.45, 0, 0] })], [43.0, merge('victory', { head: [-0.45, 0, 0] })], [43.4, rGuard]);
  // revive: Kao rises with arms out, then spear up
  kao.push([T.up + 0.1, merge('victory')], [T.up + 0.7, merge(kGuard)]);
  // final: jump high and dive with the spear
  kao.push([T.jump - 0.1, kGuard], [T.jump + 0.25, PZ.jump], [T.ko - 0.3, PZ.jump], [T.ko - 0.05, PZ.dive], [T.ko + 0.5, PZ.dive], [T.win, merge('victory', PZ.spearGuard, { shoulderR: [-2.9, 0, -0.25], elbowR: [-0.1, 0, 0] })]);
  red.push([T.ko - 0.02, rGuard], [T.ko + 0.2, merge(PZ.hit)], [T.ko + 0.8, PZ.sitKO]);
  return { kao: track(kao), red: track(red) };
}
function inDown(t) { return DOWN.some(([a, b]) => t >= a && t <= b); }

const KAO_EXPR = [[0, 'determined'], [2.6, 'surprised'], [3.1, 'smirk'], [8.2, 'scared'], [9.2, 'angry'], [SLIPS[0], 'surprised'], [SLIPS[0] + 1.5, 'sad'], [19.9, 'angry'],
  [SLIPS[1] - 0.05, 'surprised'], [SLIPS[1] + 1.0, 'sad'], [25.2, 'determined'], [28.8, 'scared'], [30.4, 'angry'], [32.4, 'happy'], [34.0, 'determined'],
  [T.call, 'scared'], [44.6, 'determined'], [T.meteorHit, 'scared'], [T.down, 'sad'], [T.revive + 0.3, 'surprised'], [T.up, 'determined'], [T.jump, 'angry'], [T.win, 'happy']];
const RED_EXPR = [[0, 'smirk'], [1.7, 'angry'], [3.7, 'smirk'], [4.75, 'scared'], [6.0, 'angry'], [8.2, 'happy'], [9.6, 'smirk'], [12.0, 'angry'], [12.9, 'smirk'],
  [SLIPS[0], 'happy'], [21.3, 'angry'], [21.9, 'happy'], [25.8, 'angry'], [27.6, 'scared'], [28.8, 'smirk'], [30.9, 'scared'], [34.0, 'serious'], [35.3, 'scared'],
  [37.1, 'smirk'], [38.7, 'angry'], [40.4, 'determined'], [41.6, 'smirk'], [T.meteorHit, 'happy'], [T.revive, 'surprised'], [52.0, 'angry'], [53.1, 'scared'], [55.2, 'angry'],
  [T.jump, 'scared'], [T.ko, 'surprised'], [T.ko + 0.9, 'sad']];

// banana peel (from EP1)
function peelMesh() {
  const g = new THREE.Group();
  const yel = new THREE.MeshStandardMaterial({ color: 0xf4cf34, roughness: 0.55 }), inner = new THREE.MeshStandardMaterial({ color: 0xfff4c0, roughness: 0.7 }), brown = new THREE.MeshStandardMaterial({ color: 0x4a3014 });
  const rb = (w, h, d, m) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) / 2.5), m); x.castShadow = true; return x; };
  g.add(rb(0.5, 0.35, 0.5, yel));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4, flap = new THREE.Group(); flap.rotation.y = a; g.add(flap);
    const f = rb(0.32, 0.08, 0.9, yel); f.position.set(0, 0.0, 0.55); f.rotation.x = -0.12; flap.add(f);
    const fi = rb(0.24, 0.02, 0.8, inner); fi.position.set(0, 0.05, 0.55); fi.rotation.x = -0.12; flap.add(fi);
  }
  const stem = rb(0.14, 0.3, 0.14, brown); stem.position.y = 0.3; g.add(stem);
  g.scale.setScalar(1.3); return g;
}
function boulder(seed, size) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), new THREE.MeshStandardMaterial({ color: 0xa47a52, roughness: 0.92, flatShading: true }));
  const p = m.geometry.attributes.position, r = rng(seed); for (let i = 0; i < p.count; i++) { const f = 0.8 + r() * 0.35; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); }
  m.geometry.computeVertexNormals(); m.castShadow = true; return m;
}

export default {
  duration: DURATION, mood: 'sunset', bloom: 0.55,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene);
    arenaLights(lights, stage);
    const cast = buildCast(scene, { phoenixScale: 1.3 });
    const { kao, red, kit } = cast;
    kao.root.scale.setScalar(GOBLIN_SCALE);
    // everything they won is already on (they arrive from the wheel shot transformed)
    const fx = {
      rock: boulder(7, 1.0), peel: peelMesh(), puff: F.createParticles(scene, 140, { soft: true }), fire: F.createParticles(scene, 170), heal: F.createParticles(scene, 60),
      hitK: F.createBurst(scene, { seed: 21, count: 90 }), hitR: F.createBurst(scene, { seed: 22, count: 90 }), big: F.createBurst(scene, { seed: 23, count: 160 }),
      meteor: F.createMeteor(scene, { size: 2.6 }), revive: F.createParticles(scene, 200), splat: F.createParticles(scene, 120, { soft: true }),
      dust: F.createParticles(scene, 160, { soft: true }),
      skyRed: new THREE.PointLight(0xff3020, 0, 80, 1.0),
    };
    scene.add(fx.rock, fx.peel); fx.rock.visible = fx.peel.visible = false;
    fx.skyRed.position.set(0, 18, -12); scene.add(fx.skyRed);
    const crater = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), new THREE.MeshBasicMaterial({ color: 0x140c08, transparent: true, opacity: 0, depthWrite: false }));
    crater.rotation.x = -Math.PI / 2; crater.position.set(KAO_AT.x, ARENA_TOP + 0.02, HOME_K); scene.add(crater); fx.crater = crater;

    const camera = stage.camera;
    const hud = createHud(1080, 1920);
    const hpK = createHpBar(hud, { x: 280, y: 1760, w: 440, name: '@ก้าว', color: KAO_COLOR, max: MAX_HP.kao, align: 'left' });
    const hpR = createHpBar(hud, { x: 800, y: 1760, w: 440, name: 'เรด', color: 0xff4a4a, max: MAX_HP.red, align: 'right' });
    const roundCanvas = (n) => textCanvas(`รอบ ${n}`, { size: 44, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 8, bg: 'rgba(20,12,40,0.85)', border: '#ffc94a', pad: 12, radius: 20, borderWidth: 4 });
    const roundTag = hud.add(roundCanvas(1), { x: 540, y: 1660, z: 6 });
    // floating numbers: one per damaging / healing beat (placed over the target each frame)
    const nums = B.filter((b) => b.dmg || b.k === 'regen' || b.k === 'revive').map((b) => {
      const heal = b.k === 'regen' || b.k === 'revive';
      const txt = b.k === 'revive' ? `+${b.kao}` : heal ? '+7' : `-${b.dmg}`;
      const col = heal ? '#7dff8a' : b.k === 'tick' || b.k === 'poison' ? '#d38cff' : b.crit ? '#ffd84a' : '#ffffff';
      return { b, heal, item: hud.add(textCanvas(txt, { size: b.crit || b.k === 'meteor' ? 120 : b.quick ? 64 : 84, color: col, stroke: '#1a0606', strokeWidth: 12 }), { z: 8, opacity: 0 }),
        crit: b.crit ? hud.add(textCanvas('คริติคอล!', { size: 66, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 11 }), { z: 8, opacity: 0 }) : null };
    });
    const tags = {
      dodge: hud.add(textCanvas('หลบ!', { size: 96, color: '#8fe8ff', stroke: '#002a36', strokeWidth: 13 }), { z: 8, opacity: 0 }),
      slip: hud.add(textCanvas('ลื่น! เสียเทิร์น', { size: 80, color: '#ffe14a', stroke: '#3a2400', strokeWidth: 12 }), { z: 8, opacity: 0 }),
      miss: hud.add(textCanvas('พลาด!', { size: 80, color: '#ffffff', stroke: '#222', strokeWidth: 11 }), { z: 8, opacity: 0 }),
      scared: hud.add(textCanvas('😱 กลัว! ตีเบาลง', { size: 70, color: '#ffffff', stroke: '#1a0606', strokeWidth: 11 }), { z: 8, opacity: 0 }),
      boom: hud.add(textCanvas('ตูม!!', { size: 220, color: '#ffb020', stroke: '#5a0a00', strokeWidth: 26 }), { x: 540, y: 1250, z: 9, opacity: 0 }),
      revive: hud.add(textCanvas('🐦‍🔥 ชุบชีวิต!', { size: 110, color: '#ffe27a', stroke: '#5a1a00', strokeWidth: 16 }), { x: 540, y: 1380, z: 9, opacity: 0 }),
      ko: hud.add(textCanvas('K.O.!', { size: 260, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 28 }), { x: 540, y: 1300, z: 9, opacity: 0 }),
    };
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 12 });
    setViews(stage, [{ camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, ...cast, fx, tracks: buildTracks(), hud: { hpK, hpR, roundTag, roundCanvas, round: 1, nums, tags, flash, subs: createSubs(hud, CUES.fight) } };
  },

  update(t, { camera, actions: A, lib }, S) {
    const { arena, kao, red, kit, fx, hud: H } = S;
    arena.update(t);
    const last = (k, tt = t) => B.filter((b) => b.k === k && b.t <= tt).pop();
    const since = (b) => (b ? t - b.t : 99);

    // ---------------- positions
    // walk in from the wheel spots, then exchanges around the home spots
    let kz = kf(t, [[0, [KAO_AT.z]], [0.25, [KAO_AT.z]], [1.1, [HOME_K]]])[0];
    let rz = kf(t, [[0, [RED_AT.z]], [0.3, [RED_AT.z]], [1.3, [HOME_R]]])[0];
    let ky = 0, kRotX = 0, ry = 0;
    for (const b of ev('spear')) if (!b.final && t > b.t - 0.45 && t < b.t + 0.85) kz = A.lerp(kz, 0.9, b.t - 0.45 < t && t < b.t ? A.ease.out(A.clamp01((t - b.t + 0.45) / 0.4)) : 1 - A.ease.inOut(A.clamp01((t - b.t - 0.3) / 0.55)));
    for (const b of ev('banana')) if (t > b.t - 0.6 && t < b.t + 0.9) rz = A.lerp(rz, b.weak ? -1.2 : 0.4, t < b.t ? A.ease.out(A.clamp01((t - b.t + 0.6) / 0.5)) : 1 - A.ease.inOut(A.clamp01((t - b.t - 0.3) / 0.6)));
    for (const b of ev('dodge')) if (t > b.t && t < b.t + 0.55) { const k = (t - b.t) / 0.55; ky += Math.sin(Math.PI * k) * 2.4; kz += Math.sin(Math.PI * k) * 1.4; }
    // hits push the target back a bit
    for (const b of B) {
      const a = t - b.t; if (a < 0 || a > 0.5) continue;
      const push = Math.sin(Math.PI * a / 0.5) * (b.crit ? 0.9 : 0.5);
      if (b.kao != null && b.kao > 0 && !b.miss && ['rock', 'banana', 'peck'].includes(b.k)) kz += push;
      if (b.red != null && ['spear', 'fire', 'poison'].includes(b.k)) rz -= push;
    }
    // falls: slip (feet fly up, onto his back) and the meteor knock-down; Kao faces -z so he falls toward +z
    for (const [d0, d1] of DOWN) {
      if (t < d0 || t > d1) continue;
      const fall = A.clamp01((t - d0) / 0.75), rise = A.clamp01((t - (d1 - 0.55)) / 0.55);
      const k = A.ease.out(fall) * (1 - A.ease.inOut(rise));
      kRotX = Math.PI / 2 * k; ky += Math.sin(Math.PI * Math.min(1, (t - d0) / 0.75)) * 1.4 * (1 - rise) + k * 0.6 * GOBLIN_SCALE;
    }
    // final jump: up and over, landing in front of Red
    if (t > T.jump) { const k = A.clamp01((t - T.jump) / (T.ko - T.jump)); ky += Math.sin(Math.PI * Math.min(1, k * 0.92)) * 7; kz = A.lerp(HOME_K, -1.4, A.ease.inOut(k)); }
    // revive: floats up a little inside the fire
    if (t > T.revive && t < T.up + 0.3) ky += Math.sin(Math.PI * A.clamp01((t - T.revive) / (T.up + 0.3 - T.revive))) * 1.2;
    // Red: KO -> sits; hops when he heals
    for (const b of ev('regen')) if (t > b.t && t < b.t + 0.3) ry += Math.sin(Math.PI * (t - b.t) / 0.3) * 0.25;
    kao.root.position.set(KAO_AT.x, ARENA_TOP + ky, kz);
    kao.root.rotation.set(kRotX, Math.PI, 0);
    if (kao.tag) kao.tag.visible = false;   // the HP bar shows the name
    red.root.position.set(RED_AT.x, ARENA_TOP + ry, rz);
    // poses
    const scared = t > SCARED[0] && t < SCARED[1];
    const shiver = scared ? { torso: [0, 0, Math.sin(t * 45) * 0.05], head: [0, Math.sin(t * 38) * 0.06, 0] } : {};
    kao.setPose(A.addPose(A.poseAt(S.tracks.kao, t), inDown(t) ? {} : A.idle(t, 0.8)));
    red.setPose(A.addPose(A.addPose(A.poseAt(S.tracks.red, t), A.idle(t + 1.3, 0.8)), shiver));
    kao.setExpression(stepAt(t, KAO_EXPR), A.isBlinking(t, 1));
    red.setExpression(stepAt(t, RED_EXPR), A.isBlinking(t, 2));

    // ---------------- their kits (all on)
    const kk = kit.kao, kr = kit.red;
    kk.race.set(1, t);
    const lastSpear = last('spear'); kk.weapon.set(1, t, { shine: since(lastSpear) < 0.4 ? 1 - since(lastSpear) / 0.4 : 0 });
    // slime: squish on every hit and heal; bursts at the KO
    const lastHitR = B.filter((b) => b.t <= t && (b.red != null)).pop();
    const ko = t >= T.ko;
    kr.race.set(ko ? Math.max(0, 1 - (t - T.ko) / 0.25) : 1, t, { squish: Math.max(0, 1 - since(lastHitR) / 0.6) });
    kr.rocks.set(ko ? 0 : 1, t);
    kr.weapon.set(ko ? 0 : 1);
    // auras: Kao's poison on his hands; Red's earth + the poison he caught
    const poisoned = POISONED.some(([a, b]) => t >= a && t <= b) && !ko;
    kk.aura.update(t, { poison: inDown(t) ? 0.2 : 0.6 });
    kr.aura.update(t, ko ? {} : { earth: 0.45, poison: poisoned ? 0.6 : 0 });

    // chicken: runs to Kao, pecks, runs back (it lives in Red's local frame: +z = toward Kao)
    let cz = 2.6, peck = 0, run = 0, flap = 0;
    for (const b of ev('peck')) {
      const a = t - b.t; if (a < -0.7 || a > 0.9) continue;
      const reach = (kz - rz) - 1.6;
      if (a < 0) { cz = A.lerp(2.6, reach, A.ease.inOut((a + 0.7) / 0.7)); run = 1; }
      else if (a < 0.35) { cz = reach; peck = Math.max(0, Math.sin(a * 30)); flap = 1; }
      else { cz = A.lerp(reach, 2.6, A.ease.inOut((a - 0.35) / 0.55)); run = 1; }
    }
    kr.pet.group.position.z = cz; kr.pet.group.position.x = -1.5;
    kr.pet.group.rotation.y = run && cz < 2.4 && t > 0 && B.some((b) => b.k === 'peck' && t - b.t > 0.35 && t - b.t < 0.9) ? Math.PI : 0;
    kr.pet.set(ko ? Math.max(0, 1 - (t - T.ko - 0.6) / 0.3) : 1, t, { peck, run, flap, hop: 0 });

    // phoenix: hovers by Kao; dives forward when it breathes fire; circles over him before the revive
    const ph = kk.pet;
    ph.set(1, t);
    if (t > T.down && t < T.revive + 0.8) {          // circles above the fallen Kao (in Kao's local frame)
      const a = (t - T.down) * 2.4; ph.group.position.set(Math.cos(a) * 3.2, 8.5 + Math.sin(t * 3) * 0.3, Math.sin(a) * 3.2 - 3);
      ph.bird.rotation.set(0.2, -a + Math.PI, 0.5);
    }

    // ---------------- projectiles and effects
    const KAO = new THREE.Vector3(0, 3.0, kz), RED = new THREE.Vector3(0, 3.2, rz);
    // rocks: from Red's raised hands in an arc to Kao (a miss flies past and bounces)
    const rb = B.filter((b) => b.k === 'rock' && t > b.t - 0.45 && t < b.t + 0.6).pop();
    fx.rock.visible = !!rb;
    if (rb) {
      const k = A.clamp01((t - (rb.t - 0.45)) / 0.45);
      const to = rb.miss ? new THREE.Vector3(2.5, 0.8, kz + 4) : KAO;
      fx.rock.position.copy(new THREE.Vector3(0, 8.5, rz)).lerp(to, k); fx.rock.position.y += Math.sin(Math.PI * k) * 2.5;
      fx.rock.rotation.set(t * 9, t * 6, 0); fx.rock.scale.setScalar(rb.crit ? 1.35 : 1);
      if (t > rb.t) fx.rock.visible = rb.miss;
    }
    // banana peel: thrown on the banana hits that set up a slip, lies by Kao's feet until he slips, then flies away
    const peelB = B.filter((b) => b.peel && b.t <= t).pop();
    fx.peel.visible = false;
    if (peelB) {
      const slipT = SLIPS.find((s) => s > peelB.t), spot = new THREE.Vector3(0.4, ARENA_TOP + 0.1, HOME_K - 0.6);
      if (t < peelB.t + 0.6) { const k = (t - peelB.t) / 0.6; fx.peel.visible = true; fx.peel.position.copy(new THREE.Vector3(0.3, 4.5, rz + 1.5)).lerp(spot, k); fx.peel.position.y += Math.sin(Math.PI * k) * 2; fx.peel.rotation.set(k * 9, k * 5, 0); }
      else if (t < slipT) { fx.peel.visible = true; fx.peel.position.copy(spot); fx.peel.rotation.set(0, 0.6, 0); }
      else if (t < slipT + 0.9) { const k = A.ease.out((t - slipT) / 0.9); fx.peel.visible = true; fx.peel.position.set(spot.x, spot.y + Math.sin(Math.PI * k) * 1.5, spot.z - k * 3.5); fx.peel.rotation.set(0, 0.6 + k * 8, 0); }
    }
    // poison cloud: from Kao's left hand to Red, then clings to him
    const pb = B.filter((b) => b.k === 'poison' && t > b.t - 0.45 && t < b.t + 0.9).pop();
    const c = new THREE.Color(), p = new THREE.Vector3();
    for (let i = 0; i < 140; i++) {
      if (!pb) { fx.puff.hide(i); continue; }
      const a = A.clamp01((t - (pb.t - 0.45)) / 0.45), ph2 = (i * 0.618) % 1, spread = (i % 7) / 7 - 0.5;
      p.copy(KAO).lerp(RED, A.ease.out(Math.min(1, a * (0.7 + ph2 * 0.5))));
      p.x += spread * 1.6 * (0.4 + a); p.y += Math.sin(i * 1.7 + t * 4) * 0.6 * (0.3 + a); p.z += ((i * 13) % 5 / 5 - 0.5) * 1.2;
      const fade = t > pb.t ? 1 - (t - pb.t) / 0.9 : 1;
      c.set(ph2 < 0.5 ? 0x9cff3a : 0xa040ff);
      fx.puff.set(i, p.x, p.y, p.z, (0.6 + ph2 * 0.9) * (pb.crit ? 1.4 : 1), 0.55 * fade, c);
    }
    fx.puff.commit();
    // phoenix fire: a stream from the bird to Red
    const fb = B.filter((b) => b.k === 'fire' && t > b.t - 0.5 && t < b.t + 0.35).pop();
    ph.bird.updateMatrixWorld(true);
    const beak = ph.bird.localToWorld(new THREE.Vector3(0, 0.45, 0.8));
    for (let i = 0; i < 170; i++) {
      const ph3 = (i * 0.61803) % 1, age = (t * 2.6 + ph3) % 1, born = t - age / 2.6;
      if (!fb || born < fb.t - 0.5 || born > fb.t + 0.05) { fx.fire.hide(i); continue; }
      p.copy(beak).lerp(RED, age); p.y += Math.sin(age * Math.PI) * 1.0 + ((i * 7) % 11 / 11 - 0.5) * 0.7 * age; p.x += ((i * 13) % 7 / 7 - 0.5) * 0.9 * age;
      c.set(age < 0.25 ? 0xfff0a0 : age < 0.6 ? 0xff8a20 : 0xff3a10);
      fx.fire.set(i, p.x, p.y, p.z, 0.55 + age * 1.4, (1 - age * 0.6) * 0.95, c);
    }
    fx.fire.commit();
    // heal sparkles on Red (+7), green rising
    const hb = last('regen');
    for (let i = 0; i < 60; i++) {
      const a = since(hb); if (a > 1.0 || ko) { fx.heal.hide(i); continue; }
      const ang = i * 2.4, rr = 1.6 + (i % 5) * 0.15; c.set(i % 3 ? 0x7dff8a : 0xe8ffe0);
      fx.heal.set(i, Math.cos(ang) * rr, ARENA_TOP + 0.5 + a * 4 + (i % 9) * 0.3, rz + Math.sin(ang) * rr, 0.35, (1 - a) * 0.9, c);
    }
    fx.heal.commit();
    // hit flashes
    const lastOnK = B.filter((b) => b.t <= t && b.kao != null && !b.miss && b.k !== 'revive').pop();
    const lastOnR = B.filter((b) => b.t <= t && b.red != null && b.k !== 'regen').pop();
    const colOf = (b) => ({ spear: 0x8fe8ff, fire: 0xff7a20, poison: 0xb050ff, tick: 0xb050ff, rock: 0xd0904a, banana: 0xffe14a, peck: 0xffffff, meteor: 0xff5a1a }[b?.k] || 0xffffff);
    fx.hitK.update(t, lastOnK && lastOnK.k !== 'meteor' ? lastOnK.t : null, new THREE.Vector3(0, ARENA_TOP, kz), colOf(lastOnK), 0.6);
    fx.hitR.update(t, lastOnR ? lastOnR.t : null, new THREE.Vector3(0, ARENA_TOP, rz), colOf(lastOnR), lastOnR?.final ? 1.3 : 0.6);
    // shout
    kao.joints.head.updateMatrixWorld(true);
    kk.shout.update(t, 30.75, 31.9, kao.joints.head.localToWorld(new THREE.Vector3(0, 0.3, 0.9)), new THREE.Vector3(0, 0.02, -1), { reach: 9 });
    // meteor: the sky goes red at the call, the rock comes in slowly and lands on Kao
    const skyK = A.progress(t, T.call, T.call + 0.8) * (1 - A.progress(t, T.meteorHit + 0.3, T.meteorHit + 1.5));
    fx.skyRed.intensity = skyK * (35 + Math.sin(t * 9) * 6);
    fx.meteor.update(t, T.meteorIn, T.meteorHit, new THREE.Vector3(-14, 34, -30), new THREE.Vector3(0, ARENA_TOP, HOME_K));
    fx.big.update(t, t >= T.meteorHit ? T.meteorHit : t >= T.revive ? null : null, new THREE.Vector3(0, ARENA_TOP, HOME_K), 0xff6a20, 2.2);
    if (t >= T.revive) fx.big.update(t, T.revive, new THREE.Vector3(0, ARENA_TOP, HOME_K), 0xffb020, 1.6);
    if (t >= T.ko + 0.05 && t < T.ko + 1.25) fx.big.update(t, T.ko, new THREE.Vector3(0, ARENA_TOP, rz), 0x7dff8a, 1.6);
    fx.crater.material.opacity = t > T.meteorHit ? 0.75 * (1 - A.progress(t, T.up, T.up + 2)) : 0;
    // dust after the impact
    for (let i = 0; i < 160; i++) {
      const a = t - T.meteorHit; if (a < 0 || a > 3.2) { fx.dust.hide(i); continue; }
      const ang = i * 2.39996, sp = 0.5 + (i % 10) / 10, d = (1 - Math.exp(-a * 1.6)) * 9 * sp;
      c.set(i % 2 ? 0x8a6a58 : 0x6a5248);
      fx.dust.set(i, Math.cos(ang) * d, ARENA_TOP + 0.6 + (i % 7) * 0.4 + a * 0.6, HOME_K + Math.sin(ang) * d, 2.2 + a, 0.7 * (1 - a / 3.2), c);
    }
    fx.dust.commit();
    // revive: a fire spiral wraps Kao
    for (let i = 0; i < 200; i++) {
      const a = t - T.revive; if (a < 0 || a > 2.2) { fx.revive.hide(i); continue; }
      const u = (i / 200 + a * 0.8) % 1, ang = u * 22 + a * 7, rr = 2.0 * (1 - u * 0.5);
      c.set(u < 0.3 ? 0xfff0a0 : 0xff8a20);
      fx.revive.set(i, Math.cos(ang) * rr, ARENA_TOP + u * 7, kz + Math.sin(ang) * rr, 0.6 * (1 - u) + 0.25, Math.sin(Math.PI * Math.min(1, a / 2.2)) * 0.95, c);
    }
    fx.revive.commit();
    // KO: the slime bursts into jelly drops
    for (let i = 0; i < 120; i++) {
      const a = t - T.ko; if (a < 0 || a > 2.5) { fx.splat.hide(i); continue; }
      const ang = i * 2.39996, up = 0.5 + (i % 9) / 9, sp = 3 + (i % 5);
      const x = Math.cos(ang) * sp * Math.min(a, 1.0), z = rz + Math.sin(ang) * sp * Math.min(a, 1.0);
      const y = Math.max(ARENA_TOP + 0.1, ARENA_TOP + 3 + up * 6 * a - 9.8 * a * a * 0.8);
      c.set(i % 3 ? 0x5cff7a : 0xb8ffc8);
      fx.splat.set(i, x, y, z, 0.5 + (i % 4) * 0.15, 0.85 * (1 - Math.max(0, a - 1.8) / 0.7), c);
    }
    fx.splat.commit();

    // ---------------- camera
    // default: three-quarter view of both (Kao lower-left, Red upper-right); punches in on key beats
    // every camera stays off to the +x side of the fight line (no one walks through it; the phoenix is on the -x side)
    const wide = { pos: [13, 8, 15], look: [0, 3.4, -0.5], fov: 44 };
    const wide2 = { pos: [12.5, 5.5, 10.5], look: [0, 3.6, -0.5], fov: 44 };
    const onRed = { pos: [9, 5.4, HOME_R + 7], look: [0, 3.6, HOME_R], fov: 46 };
    const onKao = { pos: [9, 5.0, HOME_K - 7], look: [0, 3.2, HOME_K], fov: 46 };
    const low = { pos: [4.5, 6.5, HOME_K - 10], look: [0, 1.4, HOME_K + 1.8], fov: 44 };           // slip, low
    const skyCam = { pos: [9, 2.2, 13], look: [-4, 13, -14], fov: 52 };                     // looking up for the meteor
    const topCam = { pos: [4, 16, HOME_K + 6], look: [0, 0.5, HOME_K + 1.5], fov: 48 };     // down on the fallen Kao
    const reviveCam = { pos: [8, 6.0, HOME_K - 6], look: [0, 4.0, HOME_K], fov: 44 };
    const koCam = { pos: [12, 5, 7], look: [0, 3.8, -2], fov: 46 };
    const CAM = [
      [0, { pos: [9.5, 9, 18], look: [0, 3.4, 0], fov: 46 }], [1.2, wide], [3.6, wide],
      [5.2, wide2], [6.9, wide2], [6.95, onRed], [7.6, onRed], [7.65, onKao], [9.2, onKao], [9.25, onRed], [11.3, onRed], [11.8, wide], [15.6, wide],
      [16.2, low], [18.4, low], [19.2, wide], [21.9, wide], [22.3, low], [23.2, low], [23.8, wide2], [27.3, wide2], [28.4, wide], [30.3, wide],
      [30.35, onKao], [31.9, onKao], [31.95, wide], [39.9, wide], [40.6, onRed], [41.8, onRed], [42.4, skyCam], [44.3, skyCam],
      [44.8, wide], [45.5, wide], [46.6, topCam], [49.0, topCam], [49.8, reviveCam], [52.2, reviveCam], [52.8, wide2], [54.6, wide2], [55.2, wide], [56.9, wide],
      [57.6, koCam], [59.0, koCam], [DURATION, { pos: [13, 5.4, 8], look: [0, 3.8, -2], fov: 44 }],
    ];
    lib.cameraAt(camera, CAM, t);
    // shakes on the big hits
    let sh = 0;
    for (const b of B) { const a = t - b.t; if (a > 0 && a < 0.45 && (b.crit || b.k === 'rock' || b.k === 'spear')) sh += (b.crit ? 0.22 : 0.1) * (1 - a / 0.45); }
    if (t > T.meteorHit && t < T.meteorHit + 1.2) sh += 0.6 * (1 - (t - T.meteorHit) / 1.2);
    if (t > T.ko && t < T.ko + 0.6) sh += 0.35 * (1 - (t - T.ko) / 0.6);
    camera.position.x += Math.sin(t * 61) * sh; camera.position.y += Math.cos(t * 53) * sh;

    // ---------------- HUD
    const hpOf = (who, tt) => hpAt(who, tt);
    H.hpK.set(hpOf('kao', t), t, { hpLag: hpOf('kao', t - 0.45), flash: t > T.revive && t < T.revive + 0.5 ? 1 - (t - T.revive) / 0.5 : 0 });
    H.hpR.set(hpOf('red', t), t, { hpLag: hpOf('red', t - 0.45) });
    // round counter (from the log: rounds start at the first beat of each round)
    const ROUND_T = [0, 4.75, 12.0, at('f6'), 21.25, 23.6, 25.75, 27.6, 30.55, 35.25, 38.7, 40.45, 44.95, at('f20'), cue.f22.t];
    let rn = 1; ROUND_T.forEach((rt, i) => { if (t >= rt) rn = i + 1; });
    if (rn !== H.round) { H.round = rn; H.roundTag.replace(H.roundCanvas(rn)); }
    const lastRoundT = ROUND_T[rn - 1];
    H.roundTag.set({ x: 540, y: 1660, scale: 1 + 0.25 * Math.max(0, 1 - (t - lastRoundT) / 0.25), opacity: t < T.win ? 1 : 1 - A.clamp01((t - T.win) / 0.4) });
    // floating numbers over the target (projected from 3D)
    const proj = (v) => { const q = v.clone().project(camera); return [(q.x + 1) / 2 * 1080, (q.y + 1) / 2 * 1920, q.z < 1]; };
    const headK = new THREE.Vector3(0.6, ARENA_TOP + ky + 6.2, kz), headR = new THREE.Vector3(-0.6, ARENA_TOP + 6.6, rz);
    for (const n of H.nums) {
      const a = t - n.b.t, life = n.b.quick ? 0.5 : 1.1;
      const onKao = n.b.kao != null, [x, y, vis] = proj(onKao ? headK : headR);
      const show = a >= 0 && a < life && vis;
      n.item.set({ x: Math.min(980, Math.max(100, x)), y: Math.min(1560, y + 40 + a * 120), scale: show ? popScale(t, n.b.t, { dur: 0.22 }) : 0, opacity: show ? 1 - Math.max(0, a - life * 0.7) / (life * 0.3) : 0 });
      if (n.crit) n.crit.set({ x: Math.min(900, Math.max(180, x)), y: Math.min(1640, y + 160 + a * 120), scale: show ? popScale(t, n.b.t + 0.05, { dur: 0.25 }) : 0, opacity: show ? 1 : 0, rot: -0.08 });
    }
    const tagAt = (item, t0, v, life = 1.1, dy = 200) => { const [x, y] = proj(v); const a = t - t0; const on = t0 != null && a >= 0 && a < life; item.set({ x: Math.min(1080 - item.canvas.width / 2 - 30, Math.max(item.canvas.width / 2 + 30, x)), y: Math.min(1600, y + dy), scale: on ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: on ? 1 - Math.max(0, a - life + 0.25) / 0.25 : 0 }); };
    const ld = last('dodge'); tagAt(H.tags.dodge, ld ? ld.t : null, headK);
    const ls = SLIPS.filter((s) => s <= t).pop(); tagAt(H.tags.slip, ls ?? null, headK, 1.4, 60);
    const lm = B.filter((b) => b.miss && b.t <= t).pop(); tagAt(H.tags.miss, lm ? lm.t + 0.05 : null, lm?.k === 'banana' ? headK : headK, 0.9, 320);
    tagAt(H.tags.scared, SCARED[0] + 0.25, headR, 2.2, 120);
    H.tags.boom.set({ scale: popScale(t, T.meteorHit, { dur: 0.25, tOut: T.meteorHit + 1.0 }), opacity: 1, rot: -0.05 });
    H.tags.revive.set({ scale: popScale(t, T.revive + 0.15, { dur: 0.3, tOut: T.revive + 1.7 }) * Math.min(1, 980 / H.tags.revive.canvas.width), opacity: 1 });
    H.tags.ko.set({ scale: popScale(t, T.ko + 0.05, { dur: 0.3 }), opacity: 1, rot: -0.06 });
    H.flash.set({ opacity: Math.max(t > T.meteorHit ? 0.9 * (1 - A.clamp01((t - T.meteorHit) / 0.35)) : 0, t > T.ko ? 0.7 * (1 - A.clamp01((t - T.ko) / 0.3)) : 0, t > T.revive ? 0.5 * (1 - A.clamp01((t - T.revive) / 0.4)) : 0) });
    H.subs(t);
  },
};
