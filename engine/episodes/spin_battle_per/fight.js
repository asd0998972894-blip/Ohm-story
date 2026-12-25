// Spin Battle, viewer "per" vs Red, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, heal, dodge and block below is the real log in episodes/2026-12-25_spin_battle_per/roll.json (seed 102ffab1...), only timed here.
// Red (z < 0, left on screen): human + lightning + bow + dog + meteor.  Viewer (z > 0, right): slime + wind + shield + cat + power bomb.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as K from '../../lib/forms_slime_set.js';

const DURATION = 63.7;
export const T = { stun: 16.9, call: 33.1, boom: 35.8, charge: 38.1, throwB: 39.1, bomb: 39.5, reveal: 40.7, low: 48.95, ko: 51.5, koFall: 52.25, win: 52.6, card: 53.85, card2: 55.1, end: 56.3, you: 59.35, follow: 60.75, make: 61.8 };
const MAX = { red: 200, you: 230 };
const ROUND_AT = [0.2, 8.75, 13.5, 15.1, 18.7, 20.1, 22.35, 23.65, 25.25, 26.35, 27.95, 29.1, 31.9, 34.8, 41.8, 44.15, 45.75, 47.0];
// [time, who gets it, amount (negative = damage), kind, 'c' = critical] in the exact order of the log
export const EVENTS = [
  [1.9, 'you', -11, 'arrow'], [4.25, 'red', -6, 'bash'], [7.25, 'you', 8, 'heal'],
  [11.75, 'red', -13, 'wind'], [12.75, 'red', -6, 'cat'], [13.2, 'you', 8, 'heal'],
  [13.9, 'you', -10, 'arrow'], [14.5, 'red', -4, 'bash'], [14.85, 'you', 8, 'heal'],
  [15.9, 'you', -15, 'bolt'], [17.6, 'you', -7, 'dog'], [18.4, 'you', 8, 'heal'],
  [19.0, 'you', -9, 'arrow'], [19.55, 'red', -5, 'bash'], [19.85, 'you', 8, 'heal'],
  [20.9, 'you', -25, 'bolt', 'c'], [21.7, 'red', -11, 'wind'], [22.0, 'red', -6, 'cat'], [22.2, 'you', 8, 'heal'],
  [22.7, 'you', -18, 'arrow', 'c'], [23.2, 'red', -6, 'bash'], [23.45, 'you', 8, 'heal'],
  [23.9, 'you', -17, 'bolt'], [24.2, 'you', -7, 'dog'], [24.6, 'red', -12, 'wind'], [24.9, 'red', -4, 'cat'], [25.1, 'you', 8, 'heal'],
  [25.55, 'you', -20, 'arrow', 'c'], [26.0, 'red', -5, 'bash'], [26.2, 'you', 8, 'heal'],
  [26.6, 'you', -12, 'bolt'], [26.9, 'you', -6, 'dog'], [27.3, 'red', -14, 'wind'], [27.6, 'red', -5, 'cat'], [27.8, 'you', 8, 'heal'],
  [28.25, 'you', -19, 'arrow', 'c'], [28.7, 'red', -4, 'bash'], [28.9, 'you', 8, 'heal'],
  [31.0, 'red', -14, 'wind'], [31.45, 'red', -5, 'cat'], [31.7, 'you', 8, 'heal'],
  [34.2, 'red', -4, 'bash'], [34.6, 'you', 8, 'heal'],
  [35.8, 'you', -44, 'ult'], [37.45, 'you', -16, 'bolt'], [37.8, 'you', -7, 'dog'], [39.5, 'red', -35, 'ult'], [41.5, 'you', 8, 'heal'],
  [43.7, 'red', -6, 'bash'], [44.0, 'you', 8, 'heal'],
  [44.4, 'you', -13, 'bolt'], [45.1, 'red', -12, 'wind'], [45.4, 'red', -5, 'cat'], [45.6, 'you', 8, 'heal'],
  [46.05, 'you', -16, 'arrow', 'c'], [46.55, 'red', -6, 'bash'], [46.8, 'you', 8, 'heal'],
  [47.3, 'you', -13, 'bolt'], [47.65, 'you', -5, 'dog'], [48.6, 'red', -10, 'wind'], [51.5, 'red', -5, 'cat'],
];
// attacks of Red that did nothing: [time, his attack, how the viewer stopped it]
export const MISSES = [
  [9.3, 'bolt', 'dodge'], [10.3, 'dog', 'block'], [21.3, 'dog', 'dodge'], [29.75, 'bolt', 'block'], [30.35, 'dog', 'block'], [43.05, 'arrow', 'block'], [44.7, 'dog', 'block'],
];
// every attack of one kind: [time, null | 'dodge' | 'block']
const all = (kind) => [...EVENTS.filter((e) => e[3] === kind).map((e) => [e[0], null]), ...MISSES.filter((m) => m[1] === kind).map((m) => [m[0], m[2]])].sort((a, b) => a[0] - b[0]);
const ARROWS = all('arrow'), BOLTS = all('bolt'), DOGS = all('dog'), CATS = all('cat'), WINDS = all('wind'), BASHES = all('bash'), HEALS = EVENTS.filter((e) => e[3] === 'heal').map((e) => e[0]);

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
// where they stand: far apart for the big moments, close together for the quick exchanges
const RED_Z = [[0, -9], [0.2, -9], [1.1, -5.5], [18.6, -5.5], [18.95, -3.4], [28.95, -3.4], [29.4, -5.5], [T.bomb, -5.5], [T.bomb + 0.4, -7], [41.3, -7], [41.75, -5.5], [44.0, -5.5], [44.3, -3.4], [46.85, -3.4], [47.2, -5.5], [T.ko, -5.5]];
const YOU_Z = [[0, 9], [0.2, 9], [1.2, 5], [18.6, 5], [18.95, 2.9], [28.95, 2.9], [29.4, 5], [T.boom, 5], [T.boom + 0.35, 6.2], [37.1, 6.2], [37.4, 5], [44.0, 5], [44.3, 2.9], [46.85, 2.9], [47.2, 5], [64, 5]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const SH = { shoulderL: [-0.75, 0, 0.1], elbowL: [-0.75, 0, 0] };                                    // shield held in front of the body
const P = {
  baseR: { torso: [0.08, 0.2, 0], head: [-0.03, -0.18, 0], shoulderR: [-0.7, 0, -0.35], elbowR: [-0.6, 0, 0], shoulderL: [-0.9, 0, 0.3], elbowL: [-1.6, 0, 0], ...legsWide, hipsY: -0.12 },
  baseY: { torso: [0.08, -0.2, 0], head: [-0.03, 0.18, 0], ...SH, shoulderR: [-0.8, 0, -0.35], elbowR: [-1.6, 0, 0], ...legsWide, hipsY: -0.12 },
  aim: { shoulderR: [-1.5, 0, -0.4], elbowR: [0, 0, 0], shoulderL: [-1.35, 0, 0.1], elbowL: [-2.0, 0, 0], torso: [0, 0.4, 0], head: [0, -0.35, 0], ...legsWide },
  boltW: { shoulderL: [-2.9, 0, 0.2], elbowL: [-0.2, 0, 0], torso: [-0.15, -0.3, 0], head: [-0.1, 0.2, 0], shoulderR: [-0.3, 0, -0.5], ...legsWide },
  bolt: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.18, 0.3, 0], head: [0, -0.1, 0], shoulderR: [0.2, 0, -0.5], ...legsWide },
  bashW: { shoulderL: [-0.6, 0.4, 0.5], elbowL: [-1.3, 0, 0], torso: [0.05, 0.4, 0], head: [0, -0.1, 0], shoulderR: [-0.3, 0, -0.4], ...legsWide },
  bash: { shoulderL: [-1.5, 0, 0], elbowL: [-0.05, 0, 0], torso: [0.32, 0.12, 0], head: [-0.2, 0.2, 0], shoulderR: [0.5, 0, -0.4], ...legsWide },
  block: { shoulderL: [-1.35, 0, -0.35], elbowL: [-0.2, 0, 0], torso: [0.22, -0.1, 0], head: [0.1, 0.1, 0], shoulderR: [-1.0, 0, 0.2], elbowR: [-1.2, 0, 0], ...legsWide, hipsY: -0.32 },
  windW: { ...SH, shoulderR: [0.6, 0, -0.55], elbowR: [-0.5, 0, 0], torso: [0, 0.4, 0], head: [0, -0.3, 0], ...legsWide },
  wind: { ...SH, shoulderR: [-1.5, 0, -0.05], elbowR: [0, 0, 0], torso: [0.12, -0.25, 0], head: [0, 0.05, 0], ...legsWide },
  limbo: { shoulderL: [-1.0, 0, 1.4], shoulderR: [-1.0, 0, -1.4], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [0.35, 0, 0], kneeL: [0.7, 0, 0], kneeR: [0.7, 0, 0], hipL: [-0.2, 0, 0.15], hipR: [-0.2, 0, -0.15] },
  zapped: { shoulderL: [-0.6, 0, 1.3], shoulderR: [-0.6, 0, -1.3], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0], head: [-0.35, 0, 0], torso: [-0.2, 0, 0], hipL: [-0.2, 0, 0.25], hipR: [-0.2, 0, -0.25] },
  dizzy: { head: [0.3, 0, 0.2], torso: [0.18, 0, 0.06], shoulderL: [-0.15, 0, 0.2], shoulderR: [-0.15, 0, -0.2], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], kneeL: [0.3, 0, 0], kneeR: [0.3, 0, 0], hipL: [-0.15, 0, 0.1], hipR: [-0.15, 0, -0.1], hipsY: -0.1 },
  proud: { shoulderL: [0.1, 0, 0.18], shoulderR: [-0.3, 0, -0.9], elbowR: [-1.9, 0, 0], torso: [-0.12, 0, 0], head: [-0.15, 0, 0.08] },
  shrug: { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.1, 0, 0.12] },
  shrugY: { shoulderL: [0.1, 0, 0.18], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.1, 0, 0.16] },
  summonL: { shoulderL: [-2.95, 0, 0.15], elbowL: [-0.05, 0, 0], shoulderR: [-0.4, 0, -0.9], elbowR: [-0.3, 0, 0], head: [-0.4, 0, 0], torso: [-0.12, 0, 0], ...legsWide },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.35 },
  kneel: { hipL: [-1.5, 0, 0.1], kneeL: [1.5, 0, 0], hipR: [0.1, 0, -0.1], kneeR: [1.5, 0, 0], torso: [0.4, 0, 0], head: [0.05, 0, 0], shoulderR: [-1.1, 0, -0.1], elbowR: [-0.5, 0, 0], shoulderL: [-0.5, 0, 0.2], elbowL: [-0.6, 0, 0], hipsY: -1.15 },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  guard: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], ...legsWide },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  tired: { torso: [0.42, 0, 0], head: [0.1, 0, 0], shoulderL: [-0.75, 0, 0.1], elbowL: [-0.4, 0, 0], shoulderR: [-0.75, 0, -0.1], elbowR: [-0.4, 0, 0], hipL: [-0.2, 0, 0.08], kneeL: [0.35, 0, 0], hipR: [-0.2, 0, -0.08], kneeR: [0.35, 0, 0], hipsY: -0.1 },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
// acting between the hits: [from, to, pose]
const ACT_R = [[2.6, 3.7, 'armsCrossed'], [6.2, 8.6, 'shocked'], [10.7, 11.5, P.shrug], [16.6, 18.3, 'armsCrossed'], [32.95, 34.0, P.summonL], [34.75, 36.8, 'armsCrossed'], [39.2, 39.5, P.guard], [T.bomb, 39.9, P.blown], [39.9, 41.2, P.kneel], [41.2, 41.8, P.tired], [48.65, T.ko - 0.35, P.tired], [T.ko - 0.35, T.ko, 'shocked']];
const ACT_Y = [[4.75, 5.8, P.shrugY], [6.3, 7.1, P.tired], [7.15, 8.7, P.proud], [T.stun - 0.9, T.stun, P.zapped], [T.stun, 18.35, P.dizzy], [33.3, 33.85, 'lookUp'], [35.2, T.boom, P.block], [T.boom, 36.2, P.blown], [36.2, 37.2, P.kneel], [T.charge - 0.1, T.throwB, P.charge], [T.throwB, T.throwB + 0.4, P.hurl], [40.2, 41.6, P.proud], [49.0, 50.3, P.point], [50.5, 51.4, P.point], [T.win - 0.1, 54.0, 'victory'], [54.0, 55.0, P.shrugY], [55.0, 57, 'victory']];
const HITCOL = { arrow: 0xffe14a, bash: 0xdfe8f4, wind: 0x9affe0, cat: 0xffb060, dog: 0xffb060, bolt: 0xffe14a, ult: 0xff8a2a };

function crackTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(31);
  g.strokeStyle = 'rgba(20,14,10,0.95)'; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    let x = 256, y = 256, a = (i / 12) * Math.PI * 2 + r() * 0.4;
    for (let s = 0; s < 9; s++) { g.lineWidth = Math.max(2, 10 - s); g.beginPath(); g.moveTo(x, y); a += (r() - 0.5) * 0.9; x += Math.cos(a) * (18 + r() * 14); y += Math.sin(a) * (18 + r() * 14); g.lineTo(x, y); g.stroke(); }
  }
  const gr = g.createRadialGradient(256, 256, 0, 256, 256, 130); gr.addColorStop(0, 'rgba(15,10,8,0.85)'); gr.addColorStop(1, 'rgba(15,10,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

// ---- HP panel: name, bar with a pale "just lost" trail, number, the 5 things they rolled. Redrawn on one fixed-size canvas.
function hpPanel(hud, { x, y, name, color, icons, flip }) {
  const c = document.createElement('canvas'); c.width = 500; c.height = 190; const g = c.getContext('2d');
  const item = hud.add(c, { x, y, z: 4, opacity: 0 }); let key = '';
  return {
    item,
    draw({ hp, trail, max, low, used }) {
      const k = [hp.toFixed(1), trail.toFixed(1), low > 0.5, used].join(); if (k === key) return; key = k;
      g.clearRect(0, 0, 500, 190);
      g.fillStyle = 'rgba(10,8,20,0.74)'; roundRect(g, 4, 4, 492, 182, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = low > 0.5 ? '#ff4a3a' : color; g.stroke();
      g.textBaseline = 'middle'; g.font = `bold 38px ${THAI_FONT}`; g.fillStyle = '#ffffff'; g.textAlign = flip ? 'right' : 'left'; g.fillText(name, flip ? 474 : 26, 38);
      g.textAlign = flip ? 'left' : 'right'; g.fillStyle = low > 0.5 ? '#ff8a7a' : '#ffffff'; g.font = `bold 40px ${THAI_FONT}`; g.fillText(`${Math.round(hp)}`, flip ? 26 : 474, 38);
      const bx = 24, bw = 452, by = 66, bh = 42; g.fillStyle = '#2a2436'; roundRect(g, bx, by, bw, bh, 14); g.fill();
      g.save(); roundRect(g, bx, by, bw, bh, 14); g.clip();
      const seg = (v, col) => { const w = bw * Math.max(0, v) / max; g.fillStyle = col; g.fillRect(flip ? bx + bw - w : bx, by, w, bh); };
      seg(trail, '#fff0c0'); const f = hp / max; seg(hp, f > 0.5 ? '#3ecf5a' : f > 0.25 ? '#f0b52a' : '#ee3a2e');
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(bx, by, bw, 14); g.restore();
      g.font = `42px ${THAI_FONT}`; g.textAlign = 'center';
      icons.forEach((ic, i) => { const ix = flip ? 474 - 26 - i * 68 : 26 + 26 + i * 68; const dim = i === 4 && !used; g.globalAlpha = dim ? 0.38 : 1; g.fillText(ic, ix, 150); g.globalAlpha = 1; });
      item.mesh.material.map.needsUpdate = true;
    },
  };
}

export default {
  duration: DURATION,
  mood: 'sunset',
  bloom: 0.5,
  setup({ scene, stage, createOhm, lights }) {
    const arena = createArena(scene);
    lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-14, 15, -5);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 2.1; lights.rim.position.set(10, 11, 14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.1;
    lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.65;
    stage.renderer.toneMappingExposure = 1.1;

    const red = createRival(); scene.add(red.root);
    const you = createViewer({ name: '@เปอร์', accent: VIEWER_ACCENTS.cyan }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      bow: K.bowKit(red, 'R'), dog: F.dogKit(red, { pos: [-2.4, 0, -1], size: 0.8 }), auraR: F.createAura(scene, red, { count: 180, seed: 8 }),
      slime: K.slimeKit(scene, you), shield: K.shieldKit(you, 'L'), cat: K.catKit(scene), auraY: F.createAura(scene, you, { count: 180, seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), bolt: K.createBolt(scene), meteor: K.createMeteor(scene, { count: 260 }),
    };
    scene.attach(kit.dog.group);                                                                     // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { wind: F.createParticles(scene, 380), heal: F.createParticles(scene, 70), splash: F.createParticles(scene, 170), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 130) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const arrow = K.arrowMesh(); arrow.scale.setScalar(1.25); scene.add(arrow);
    const trail = F.glowSprite(0xffe9b0, 1); scene.add(trail);
    // three claw marks where the cat hits, a flat ring where the shield stops something
    const claw = new THREE.Group(); for (let i = -1; i <= 1; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0c0).multiplyScalar(1.5), transparent: true, side: THREE.DoubleSide, depthTest: false })); m.position.x = i * 0.55; m.rotation.z = -0.45; claw.add(m); } claw.renderOrder = 20; scene.add(claw);
    const ward = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.75, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8fd8ff).multiplyScalar(1.5), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(ward);
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9affe0).multiplyScalar(1.3) })), F.glowSprite(0x2ad0a0, 4.2)); scene.add(bomb);
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6a4a38, roughness: 0.95 });
    const debris = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -5); crack.renderOrder = 2; scene.add(crack);
    // the two meteors and their explosion shell
    const bombLight = new THREE.PointLight(0xff8a3a, 0, 36, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a2a).multiplyScalar(1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffd29a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
    const faceLight = new THREE.PointLight(0xffd8b8, 0, 8, 1.4); scene.add(faceLight);
    const stars = [0, 1, 2, 3].map(() => { const s = F.glowSprite(0xffd84a, 0.8); scene.add(s); return s; });

    // the "?" newcomer for the ending
    const ghost = createRival({ style: 'ep1' });
    const ghostMat = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.4, metalness: 0.2, emissive: 0x2a1a5a, emissiveIntensity: 0.35 });
    ghost.root.traverse((o) => { if (o.isMesh) o.material = ghostMat; });
    const qc = textCanvas('?', { size: 300, color: '#ffe27a', stroke: '#6a3a00', strokeWidth: 16, shadow: false }), qTex = new THREE.CanvasTexture(qc); qTex.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1 * qc.height / qc.width), new THREE.MeshBasicMaterial({ map: qTex, transparent: true }));
    q.material.color.setScalar(1.6); q.position.set(0, 0.8, 0.77); ghost.joints.head.add(q);
    ghost.root.position.set(-4.2, ARENA_TOP, 8.6); ghost.root.rotation.y = Math.PI; scene.add(ghost.root);
    const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.35, 0.5, 1.2); spot.position.set(-4.2, 16, 8.6); spot.target.position.set(-4.2, 0, 8.6); scene.add(spot, spot.target);

    // ---- HUD
    const hud = createHud(1080, 1920);
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 1 });
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🧑', '⚡', '🏹', '🐶', '☄️'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'เปอร์', color: '#22d3ff', icons: ['🟢', '🌪️', '🛡️', '🐱', '💣'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { arrow: ['#ffe9a0', 124], bash: ['#e6eefc', 108], wind: ['#a8ffe0', 128], cat: ['#ffc890', 108], dog: ['#ffb27a', 112], bolt: ['#fff07a', 130], ult: ['#ffb040', 220], heal: ['#6dff9a', 104] };
    const nums = EVENTS.map(([t, who, amt, kind, c]) => { const [color, size0] = style[kind], size = c ? 165 : size0; return { t, who, kind, c, item: hud.add(textCanvas(amt > 0 ? `+${amt}` : `${amt}`, { size, color: c ? '#ffe14a' : color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) }; });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const crits = EVENTS.filter((e) => e[4]).map((e) => ({ t: e[0], item: big('คริติคอล!', { size: 150, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 22, y: 450 }) }));
    const stops = MISSES.map(([t, , how]) => ({ t, item: big(how === 'dodge' ? 'หลบได้!' : '🛡️ กันได้!', { size: 150, color: how === 'dodge' ? '#8dffb0' : '#9fe8ff', stroke: '#06203a', strokeWidth: 22, y: 460 }) }));
    const regen = big('🟢 ฟื้นเลือดทุกรอบ!', { size: 104, color: '#8dffb0', stroke: '#04260f', strokeWidth: 18, y: 450 });
    const stun = big('มึน!', { size: 190, color: '#ffe14a', stroke: '#3a2600', strokeWidth: 26, y: 460 });
    const ult1 = big('☄️ อุกกาบาต!', { size: 140, color: '#ffb040', stroke: '#3a0a00', strokeWidth: 22, y: 450 });
    const ult2 = big('💣 ระเบิดพลัง!', { size: 136, color: '#a8ffe0', stroke: '#04281e', strokeWidth: 22, y: 450 });
    const low = big('HP 2', { size: 220, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 460 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เปอร์ชนะ!', { size: 180, color: '#5fe4ff', stroke: '#04141c', strokeWidth: 26, y: 640 });
    const card = big('โดนไป 290 · เลือดเต็ม 230', { size: 68, color: '#ffffff', stroke: '#1a0a00', strokeWidth: 12, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 28, radius: 34, y: 640 });
    const card2 = big('🟢 ฟื้นคืน +131!', { size: 120, color: '#8dffb0', stroke: '#04260f', strokeWidth: 20, y: 470 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, arrow, trail, claw, ward, bomb, debris, crack, bombLight, shell, wave, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, crits, stops, regen, stun, ult1, ult2, low, ko, winT, card, card2, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3, G = ARENA_TOP;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const ending = t >= T.end, sum = (list, f) => list.reduce((s, x) => s + f(x), 0), top = (list, f) => list.reduce((m, x) => Math.max(m, f(x)), 0);
    const step = (list) => list.reduce((e, [t0, x]) => (t >= t0 ? x : e), list[0][1]);
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => sum(EVENTS, ([te, w, amt, kind, c]) => (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'ult' ? 0.4 : c ? 1.3 : amt > -8 ? 0.55 : 0.9) * Math.exp(-(t - te) * 7) : 0));
    const kR = kick('red'), kY = kick('you');
    const rBase = kn(t, RED_Z), yBase = kn(t, YOU_Z);

    // ================= Red =================
    // a KO spins the body around its middle: th = lean backwards (0 = standing, PI/2 = flat on the back)
    const HALF = 3.1, FLAT = 0.68, redUp = t < T.ko || ending;
    let rz = rBase - kR * 0.5, ry = 0, rth = 0;
    if (!redUp) { const k = prog(T.ko, T.koFall, lin); rth = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.0, cz = -5.5 - k * 2.4; ry = cy - HALF * Math.cos(rth) + (t > T.koFall && t < T.koFall + 0.3 ? Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35 : 0); rz = cz + HALF * Math.sin(rth); }
    red.root.position.set(ending ? 2.6 : 0, G + ry, ending ? 9.8 : rz); red.root.rotation.set(-rth, ending ? Math.PI : 0, 0);
    // pose = base stance, then every beat that is active is blended in on top
    const mix = (p, q, k) => (k > 0.001 ? A.blendPose(p, typeof q === 'string' ? A.POSES[q] : q, Math.min(1, k)) : p);
    let pR = mix(P.baseR, A.walk(t, { run: true, speed: 2.1 }), top([[0.2, 1.1], [18.6, 18.95], [44.0, 44.3]], ([a, b]) => win(a, b, 0.08)));
    for (const [a, b, q] of ACT_R) pR = mix(pR, q, win(a, b, Math.min(0.2, (b - a) / 3)));
    for (const [th] of ARROWS) pR = mix(pR, P.aim, prog(th - 0.95, th - 0.7) * (1 - prog(th, th + 0.25)));
    for (const [th] of BOLTS) { pR = mix(pR, P.boltW, win(th - 0.4, th - 0.02, 0.12)); pR = mix(pR, P.bolt, win(th - 0.1, th + 0.4, 0.1)); }
    if (!redUp) pR = mix(P.blown, P.lying, prog(T.ko + 0.1, T.koFall));
    if (ending) pR = P.rubHead;
    pR = A.addPose(redUp ? A.addPose(pR, A.idle(t + 1.3, 0.7)) : pR, { torso: [-0.35 * kR, 0.25 * kR, 0], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'sad' : step([[0, 'determined'], [2.0, 'smirk'], [4.2, 'angry'], [5.0, 'smirk'], [7.2, 'surprised'], [8.7, 'angry'], [9.5, 'surprised'], [11.0, 'angry'], [11.7, 'surprised'], [13.4, 'angry'], [16.0, 'smirk'], [18.6, 'angry'], [21.0, 'happy'], [21.6, 'angry'], [24.0, 'smirk'], [25.0, 'surprised'], [25.6, 'angry'], [29.9, 'surprised'], [31.0, 'angry'], [32.0, 'determined'], [34.2, 'angry'], [34.8, 'smirk'], [36.0, 'happy'], [37.2, 'angry'], [38.4, 'surprised'], [39.2, 'scared'], [40.2, 'angry'], [43.1, 'surprised'], [44.2, 'angry'], [48.7, 'scared'], [T.ko, 'surprised']]), t > T.koFall && !ending ? true : A.isBlinking(t, 2));
    let draw = 0, nocked = false; for (const [th] of ARROWS) if (t > th - 0.95 && t < th + 0.05) { nocked = t < th - 0.2; draw = nocked ? prog(th - 0.75, th - 0.4) : 0; }
    kit.bow.set(redUp && !ending ? 1 : 0, { draw, nocked });
    kit.auraR.update(t, { lightning: ending || !redUp ? 0 : 0.35 + 0.6 * top(BOLTS, ([a]) => win(a - 0.4, a + 0.4)) });

    // ================= the viewer =================
    let yz = yBase, yy = 0, limbo = top(MISSES.filter((m) => m[2] === 'dodge'), ([m]) => prog(m - 0.2, m - 0.03) * (1 - prog(m + 0.3, m + 0.55)));
    for (const [th] of BASHES) {                                                                      // dash in, slam the shield, hop back
      const lead = th < 6 || th > 34 && th < 44 ? 0.5 : 0.3, hit = rBase + 4.3;
      if (t > th - lead && t < th + 0.5) { yz = t < th + 0.12 ? A.lerp(yBase, hit, prog(th - lead, th - 0.05, (x) => x * x)) : A.lerp(hit, yBase, prog(th + 0.12, th + 0.5, A.ease.out)); if (t > th + 0.12) yy = Math.sin(Math.PI * (t - th - 0.12) / 0.38) * 1.3; }
    }
    if (ending) { yy = 0; yz = 9.8; limbo = 0; }
    if (t > T.win - 0.05 && !ending) yy = Math.abs(Math.sin((t - T.win) * 6)) * 0.8 * (1 - prog(53.6, 54.0));
    const jig = (te, a) => { const q = t - te; return q > 0 && q < 1.2 ? a * Math.exp(-3.8 * q) * Math.cos(q * 16) : 0; };   // jelly wobble after every hit and heal
    const wob = Math.max(-0.2, Math.min(0.24, sum(EVENTS, ([te, w, amt]) => (w === 'you' ? jig(te, amt > 0 ? -0.07 : Math.min(0.2, 0.07 - amt * 0.005)) : 0))));
    you.root.scale.set(1 + wob * 0.6, 1 - wob, 1 + wob * 0.6);
    you.root.position.set(ending ? -4.4 : 0, G + yy, yz + kY * 0.5); you.root.rotation.set(limbo * 0.95, Math.PI, 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = mix(P.baseY, A.walk(t + 0.2, { run: true, speed: 2.3 }), Math.max(top([[0.2, 1.2], [18.6, 18.95], [44.0, 44.3]], ([a, b]) => win(a, b, 0.08)), top(BASHES, ([a]) => win(a - 0.35, a - 0.12, 0.06))));
    for (const [a, b, q] of ACT_Y) pY = mix(pY, q, win(a, b, Math.min(0.2, (b - a) / 3)));
    for (const [th] of WINDS) { pY = mix(pY, P.windW, win(th - 0.5, th - 0.2, 0.1)); pY = mix(pY, P.wind, win(th - 0.28, th + 0.3, 0.1)); }
    for (const [th] of BASHES) { pY = mix(pY, P.bashW, win(th - 0.3, th - 0.02, 0.1)); pY = mix(pY, P.bash, win(th - 0.08, th + 0.3, 0.08)); }
    for (const [m, , how] of MISSES) pY = how === 'block' ? mix(pY, P.block, win(m - 0.3, m + 0.45, 0.12)) : mix(pY, P.limbo, limbo * win(m - 0.25, m + 0.6, 0.1));
    if (ending) pY = A.POSES.victory;
    const shock = top(BOLTS.filter((b) => !b[1]), ([a]) => win(a, a + 0.45, 0.08)), sway = win(T.stun, 18.4, 0.2);
    pY = A.addPose(A.addPose(pY, A.idle(t, 0.7)), { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 60) * 0.06 * shock + Math.sin(t * 5) * 0.12 * sway], head: [-0.4 * kY, Math.sin(t * 51) * 0.08 * shock, -0.15 * kY + Math.sin(t * 5 + 1) * 0.2 * sway] });
    you.setPose(pY);
    you.setExpression(ending ? 'happy' : step([[0, 'determined'], [1.7, 'surprised'], [3.4, 'angry'], [4.9, 'sad'], [6.2, 'neutral'], [7.2, 'happy'], [8.8, 'surprised'], [10.0, 'determined'], [10.6, 'happy'], [11.2, 'angry'], [13.0, 'happy'], [13.8, 'surprised'], [14.2, 'angry'], [15.5, 'scared'], [T.stun, 'surprised'], [18.4, 'determined'], [20.7, 'scared'], [21.5, 'angry'], [22.6, 'scared'], [23.0, 'angry'], [23.8, 'surprised'], [24.4, 'angry'], [25.0, 'happy'], [25.5, 'surprised'], [25.9, 'angry'], [26.6, 'surprised'], [27.1, 'angry'], [28.2, 'surprised'], [28.6, 'angry'], [29.3, 'determined'], [30.5, 'happy'], [30.9, 'angry'], [33.0, 'surprised'], [33.8, 'angry'], [34.7, 'scared'], [37.9, 'angry'], [40.2, 'happy'], [40.9, 'surprised'], [42.5, 'determined'], [43.2, 'angry'], [47.2, 'surprised'], [48.0, 'angry'], [49.0, 'surprised'], [49.8, 'determined'], [T.ko, 'happy']]), A.isBlinking(t));
    S.faceLight.position.set(you.root.position.x - 1.8, G + 5.4, yz - 3.0); S.faceLight.intensity = 6;
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    const hands = 1 - win(T.charge - 0.15, T.throwB + 0.6, 0.15);                                      // both hands are needed for the bomb
    kit.slime.set(t < T.you + 0.12 ? 1 : 0, t, { groundY: G }); kit.shield.set(ending ? 0 : hands);
    you.tag.visible = !ending && t < 1.6; you.tag.scale.copy(S.tagBase).multiplyScalar(0.55);
    kit.auraY.update(t, { wind: ending ? 0 : 0.3 + 0.6 * Math.max(top(WINDS, ([a]) => win(a - 0.5, a + 0.3)), win(T.charge, T.throwB)) });

    // ================= pets: each waits beside its owner, sprints over, leaps, and runs home =================
    const HD = [-2.0, rBase - 2.6], HC = [-2.0, yBase + 2.8];
    const raid = (list, home, goal, lead, back) => { let q = { x: home[0], z: home[1], y: 0, run: 0, leap: 0, turn: 0 };
      for (const [th] of list) { const L = lead(th); if (t > th - L && t < th + back) { const out = t < th + 0.1, k = out ? prog(th - L, th, (x) => x * x * 0.4 + x * 0.6) : 1 - prog(th + 0.1, th + back); q = { x: A.lerp(home[0], goal[0], k), z: A.lerp(home[1], goal[1], k), y: t > th - 0.24 && t < th + 0.22 ? Math.sin(Math.PI * (t - th + 0.24) / 0.46) * 1.9 : 0, run: 1, leap: t > th - 0.24 && t < th + 0.2 ? 1 : 0, turn: out ? 0 : 1 }; } } return q; };
    const quick = (th) => ((th > 20 && th < 28) || (th > 44 && th < 46) ? 0.32 : th > 50 ? 0.95 : 0.55);
    const dq = raid(DOGS, HD, [-0.5, yBase - 1.9], quick, 0.55), cq = raid(CATS, HC, [-0.5, rBase + 1.9], quick, 0.55);
    if (t > 0.2 && t < 1.1) { dq.run = 1; }
    if (t >= T.ko - 0.1 && !ending) Object.assign(dq, { x: 3.4, z: -5.4, y: 0, run: 0, leap: 0, turn: 0 });   // out of the way of the fall (moves on the cut)
    if (ending) Object.assign(dq, { x: 4.6, z: 7.6, y: 0, run: 0, turn: 0 });
    kit.dog.group.position.set(dq.x, G + dq.y, dq.z); kit.dog.group.rotation.set(0, ending ? Math.PI : dq.turn ? Math.PI : 0, 0); kit.dog.set(1, t, { run: dq.run, howl: 0 });
    if (t > T.ko + 0.4 && !ending) Object.assign(cq, { x: -2.6, z: 7.4, y: Math.abs(Math.sin((t - T.win) * 6)) * 0.7, leap: 0, turn: 1 });
    if (ending) Object.assign(cq, { x: -2.4, z: 6.0, y: 0, leap: 0 });
    kit.cat.group.position.set(cq.x, G + cq.y + (cq.run && !cq.leap ? Math.abs(Math.sin(t * 16)) * 0.3 : 0), cq.z); kit.cat.group.rotation.set(0, ending ? Math.PI : t > T.ko + 0.4 ? -2.2 : cq.turn ? 0 : Math.PI, 0); kit.cat.set(1, t, { leap: Math.max(cq.leap, cq.run * (0.5 + 0.5 * Math.sin(t * 16))), scratch: cq.leap });
    const cl = CATS.map(([a]) => a).filter((a) => a <= t).pop(), ca = cl ? t - cl : 9; S.claw.visible = ca < 0.35; if (S.claw.visible) { S.claw.position.set(-1.0, G + 3.4, rz + 0.9); S.claw.quaternion.copy(camera.quaternion); S.claw.scale.set(1, Math.min(1, ca / 0.08), 1); S.claw.children.forEach((m) => { m.material.opacity = 1 - ca / 0.35; }); }

    // ================= arrows, lightning, shield ring =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), chR = new V3(0, G + (redUp ? (t > 39.9 && t < 41.2 ? 2.6 : 3.6) : 2), rz + 0.5), chY = new V3(0, G + (t > 36 && t < 37.2 ? 2.6 : 3.4), yz - 0.6);
    const shield = F.handOf(you, 'L').getWorldPosition(new V3());
    S.arrow.visible = S.trail.visible = false;
    for (const [th, how] of ARROWS) {
      if (t < th - 0.2 || t > th + (how ? 0.5 : 0.12)) continue;
      const k = (t - th + 0.2) / 0.2, from = new V3(-0.2, G + 4.1, rz + 2.6), to = how ? shield.clone().add(new V3(0, 0, -1.2)) : chY; S.arrow.visible = true;
      if (k <= 1) { S.trail.visible = true; S.arrow.position.lerpVectors(from, to, k); S.arrow.rotation.set(0, 0, 0); S.trail.position.copy(S.arrow.position); S.trail.position.z -= 0.8; S.trail.scale.setScalar(1.6); }
      else if (how) { const q = t - th; S.arrow.position.set(to.x - q * 5, to.y + q * 7 - q * q * 16, to.z - q * 4); S.arrow.rotation.set(q * 16, 0, q * 9); }           // bounces off the shield
      else S.arrow.position.copy(to).add(new V3(0, 0, -0.6));
    }
    const bo = BOLTS.find(([a]) => t > a - 0.06 && t < a + 0.3); kit.bolt.set(!!bo && Math.sin(t * 70) > -0.75, hR, bo && bo[1] === 'dodge' ? new V3(0.4, G + 5.0, yz + 6) : bo && bo[1] === 'block' ? shield.clone().add(new V3(0, 0, -0.8)) : chY, t);
    const mb = MISSES.filter((m) => m[2] === 'block' && m[0] <= t).pop(), ma = mb ? t - mb[0] : 9; S.ward.visible = ma < 0.5; S.ward.position.copy(shield).add(new V3(0, 0, -1)); S.ward.scale.setScalar(0.8 + ma * 3); S.ward.material.opacity = Math.max(0, 1 - ma / 0.5);

    // ================= wind: a tornado runs from the viewer to Red =================
    const Wn = WINDS.find(([a]) => t > a - 0.35 && t < a + 0.55), wk = Wn ? win(Wn[0] - 0.35, Wn[0] + 0.55, 0.12) : 0, wz = Wn ? A.lerp(yBase - 1.8, rz, A.progress(t, Wn[0] - 0.33, Wn[0] + 0.02, lin)) : 0, ws = Wn && Wn[0] === 48.6 ? 1.25 : 1;
    for (let i = 0; i < fx.wind.count; i++) {
      if (wk < 0.01) { fx.wind.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.wind[i], h = (p0 + t * (0.9 + p1 * 0.6)) % 1, a = p2 * 6.28 + t * (14 - h * 5), rr = (0.4 + h * 1.7) * ws * (0.85 + p3 * 0.35);
      col.set(p1 < 0.35 ? 0xffffff : p1 < 0.75 ? 0x9affe0 : 0x4adcb0); fx.wind.set(i, Math.cos(a) * rr, G + 0.15 + h * 6.4 * ws, wz + Math.sin(a) * rr, 0.26 + p3 * 0.3, wk * 0.6 * Math.sin(Math.PI * Math.min(1, h + 0.1)), col);
    }
    fx.wind.commit();
    // green sparks rise around the slime every time it heals
    const he = HEALS.filter((h) => h <= t).pop(), ha = he ? t - he : 9, hl = he === 7.25 ? 1.3 : 0.6;
    for (let i = 0; i < fx.heal.count; i++) { if (ha > hl || ending) { fx.heal.hide(i); continue; } const [p0, p1, p2] = ph.heal[i], a = p0 * 6.28 + ha * 4, u = Math.min(1, ha / hl); col.set(i % 3 ? 0x5dff9a : 0xe0ffe8); fx.heal.set(i, Math.cos(a) * (1.5 + p1 * 0.7), G + p2 * 3.5 + u * 3, yz + Math.sin(a) * (1.5 + p1 * 0.7), 0.4 * (1 - u * 0.5), Math.sin(Math.PI * Math.min(1, u + 0.15)), col); }
    fx.heal.commit();
    // splash at each hit
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && (ev[4] || ev[3] === 'ult') ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn * 0.7) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), q = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(ev[1] === 'you' && i % 2 ? 0x3cf07a : HITCOL[ev[3]]); if (i % 5 === 0) col.set(0xffffff);                                        // the slime splashes green
      fx.splash.set(i, at.x + Math.cos(a) * q, at.y + Math.sin(el) * q - sa * sa * 5, at.z + Math.sin(a) * q, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();

    // ================= the two ultimates: Red's meteor, the viewer's wind bomb =================
    const m0 = T.call + 0.2, m1 = 35.1, mp0 = new V3(16, 74, 72), mp1 = new V3(5, 30, 30), mp2 = new V3(0, G + 1.4, 5);
    if (t > m0 && t < T.boom) { const k1 = prog(m0, m1, lin), k2 = prog(m1, T.boom, (x) => x * x), pos = t < m1 ? mp0.clone().lerp(mp1, k1) : mp1.clone().lerp(mp2, k2), dir = (t < m1 ? mp1.clone().sub(mp0) : mp2.clone().sub(mp1)).normalize(); kit.meteor.set(true, pos, dir, 2 * (0.4 + 0.6 * prog(m0, m0 + 0.6)), t); }
    else kit.meteor.set(false);
    const bk = A.ease.back(A.clamp01((t - T.charge) / 0.7)); S.bomb.visible = t > T.charge && t < T.bomb;
    if (S.bomb.visible) { const above = new V3(0, G + 7.2, yz - 0.4), k = prog(T.throwB, T.bomb, lin); S.bomb.position.lerpVectors(above, new V3(0, G + 3, rBase), k); S.bomb.position.y += Math.sin(Math.PI * k) * 1.2; S.bomb.scale.setScalar(Math.max(1e-3, bk * (1.25 + Math.sin(t * 22) * 0.07))); }
    const second = t >= T.bomb, bT = second ? T.bomb : T.boom, bz = second ? -5.5 : 5, ba = t - bT, boom = ba > 0 && ba < 1.4;
    S.bombLight.color.set(second ? 0x6affd0 : 0xff8a3a); S.shell.material.color.set(second ? 0x2ae0b0 : 0xff8a2a); S.wave.material.color.set(second ? 0xb0ffe8 : 0xffd29a);
    S.bombLight.position.set(-2, 4, bz); S.bombLight.intensity = boom ? 140 * Math.exp(-ba * 5) : 0;
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, G + 2, bz); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, G + 0.12, bz); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.crack.position.z = bz; S.crack.material.opacity = ba > 0 && !ending ? Math.min(1, ba * 8) : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, G + 0.15 + y, bz + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    // smoke hides whoever was hit, then parts
    const rv = second ? T.reveal : 36.35, smk = prog(bT + 0.05, bT + 0.4) * (1 - prog(rv - 0.15, rv + 0.7));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(rv - 0.4, rv + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(bT, bT + 1, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5), warm = Math.max(0, 1 - ba * 1.3);
      if (second) col.setRGB(0.45, 0.52 + warm * 0.4, 0.5 + warm * 0.3); else col.setRGB(0.5 + warm * 0.5, 0.42 + warm * 0.1, 0.4 - warm * 0.2);
      fx.smoke.set(i, Math.cos(a) * rad, G + 0.4 + p2 * 6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, bz + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.17, col);
    }
    fx.smoke.commit();
    // dust where feet land and where Red falls
    const dz = [...BASHES.map(([a]) => [a + 0.5, yBase]), [T.koFall, -7.6]].filter(([a]) => a <= t).pop(), da = dz ? t - dz[0] : 9;
    for (let i = 0; i < fx.dust.count; i++) {
      if (da > 1.4 || ending) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, q = (1 - Math.exp(-da * 2.6)) * (1.6 + p1 * 3);
      col.set(0xb09a94); fx.dust.set(i, Math.cos(ang) * q, G + 0.25 + p2 * 1.2 * (1 - Math.exp(-da * 3)), dz[1] + Math.sin(ang) * q, 0.5 + da * 0.7, 0.28 * (1 - da / 1.4), col);
    }
    fx.dust.commit();

    // ================= bursts, stars (stunned / KO), sparks around whoever calls an ultimate =================
    const bA = [...EVENTS.filter((e) => e[4]).map((e) => [e[0], yz, 0xffd84a, 0.9]), ...MISSES.filter((m) => m[2] === 'block').map((m) => [m[0], yz - 1, 0x4a90c0, 0.5]), [15.9, yz, 0xffe14a, 0.8], [T.call, rz, 0xff8a2a, 0.8], [T.boom, 5, 0xff7a1a, 2.3], [T.charge, yz, 0x6affd0, 0.8], [T.bomb, -5.5, 0x6affd0, 2.2], [T.ko, rz, 0xffe14a, 1.2], [T.win, yz, 0x22d3ff, 1.1]].filter(([b]) => b <= t).sort((a, b) => a[0] - b[0]).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, new V3(0, G, bA ? bA[1] : 0), bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    const sk = ending ? 0 : Math.max(sway, prog(T.koFall, T.koFall + 0.3)), sHead = t > T.ko ? [G + 1.9, rz - 5.0] : [G + 6.6, yz];
    S.stars.forEach((s, i) => { const a = t * 3.4 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.3, sHead[0] + Math.sin(a * 2) * 0.15, sHead[1] + Math.sin(a) * 1.3); s.scale.setScalar(Math.max(1e-3, 0.9 * sk)); });
    const g1 = win(T.call, 34, 0.3), g2 = win(T.charge, T.bomb, 0.2), gk = Math.max(g1, g2);
    for (let i = 0; i < fx.gold.count; i++) {
      if (gk < 0.01) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.7 + p1 * 1.3;
      col.set(g2 > 0 ? (i % 3 ? 0x5affd0 : 0xffffff) : i % 3 ? 0xff8a2a : 0xffe0a0); fx.gold.set(i, Math.cos(a) * rr, G + u * 8, (g2 > 0 ? yz : rz) + Math.sin(a) * rr, 0.36 * (1 - u * 0.6), gk * Math.sin(Math.PI * u), col);
    }
    fx.gold.commit();

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)), move = (t0, t1, a, b, e = lin) => { const k = prog(t0, t1, e); return { pos: c3(a.pos, b.pos, k), look: c3(a.look, b.look, k), fov: A.lerp(a.fov, b.fov, k) }; };
    let cam;
    // (stone pillars stand at radius 17.4: wide shots look in between them, side shots stay inside the ring)
    const C = (t0, t1, p0, l0, f0, p1, l1, f1, e) => { if (!cam && t < t1) cam = move(t0, t1, { pos: p0, look: l0, fov: f0 }, { pos: p1, look: l1, fov: f1 }, e); };
    C(0, 1.0, [-5, 8.6, 19.5], [0.5, 3, 0], 50, [-6.5, 6, 15.5], [0.3, 3.2, -1.5], 50, inOut);
    C(1.0, 1.68, [-6.4, 3.6, 2.2], [0, 4.0, -5.2], 50, [-5.6, 3.7, 1.4], [0, 4.2, -5.3], 46);
    C(1.68, 3.2, [-9.2, 3.4, -3.0], [0, 3.4, 4.6], 50, [-7.8, 3.6, -2.4], [0, 3.6, 5], 47);
    C(3.2, 4.75, [-13, 3.0, -1.8], [0, 3.6, -2.6], 58, [-11.8, 3.2, -2.4], [0, 3.6, -2.8], 58);
    C(4.75, 5.8, [-8.8, 3.2, -2.2], [0, 3.4, 4.8], 50, [-8.0, 3.4, -1.8], [0, 3.5, 4.9], 49);
    C(5.7, 8.8, [-8.8, 3.2, -2.6], [0, 3.6, 4.9], 50, [-7.2, 3.6, -1.8], [0, 4.1, 5], 49, inOut);
    C(8.8, 9.95, [-13.0, 3.2, 3.4], [0, 3.2, 6.0], 58, [-12.4, 3.2, 3.6], [0, 3.2, 6.0], 57);
    C(9.95, 11.2, [-11.6, 3.0, 1.0], [0, 3.4, 3.8], 55, [-10.6, 3.0, 1.0], [0, 3.4, 4.2], 54);
    C(11.2, 13.5, [-9.0, 6.6, 11.6], [-0.3, 3.2, -2.4], 50, [-9.6, 5.6, 9.6], [-0.3, 3.2, -3.2], 50);
    C(13.5, 15.1, [-9.6, 5.2, 13.2], [0, 3.0, -0.8], 54, [-10.4, 4.6, 11.6], [0, 3.0, -1.2], 54);
    C(15.1, 16.5, [-6.4, 6.0, -13.6], [0, 3.6, 2.4], 48, [-6.0, 5.4, -12.4], [0, 3.6, 3.8], 45);
    C(16.5, 18.6, [-9.0, 3.2, -1.6], [0, 3.8, 4.6], 52, [-7.6, 3.6, -0.6], [0, 4.0, 4.9], 52);
    C(18.6, 20.1, [-13.2, 3.8, 0.6], [0, 3.2, -0.2], 63, [-12.8, 3.4, -0.6], [0, 3.3, -0.2], 63);
    C(20.1, 22.3, [-8.6, 4.8, -9.8], [0, 3.2, 0.8], 58, [-9.8, 4.4, -8.4], [0, 3.2, 0.6], 58);
    C(22.3, 23.6, [-12.6, 2.2, 0.4], [0, 3.5, -0.2], 64, [-12.2, 2.0, -0.4], [0, 3.5, -0.2], 64);
    C(23.6, 25.2, [-9.4, 4.6, 9.4], [0, 3.1, -0.8], 58, [-10.4, 4.2, 8.0], [0, 3.1, -0.6], 58);
    C(25.2, 26.3, [-13.0, 3.6, 0.8], [0, 3.3, -0.2], 63, [-12.4, 3.6, -0.6], [0, 3.3, -0.2], 63);
    C(26.3, 27.9, [-9.0, 6.4, -9.8], [0, 3.0, 0.8], 57, [-10.4, 5.6, -8.4], [0, 3.0, 0.6], 57);
    C(27.9, 29.05, [-12.4, 2.0, -0.6], [0, 3.5, -0.2], 64, [-12.0, 2.2, 0.4], [0, 3.5, -0.2], 64);
    C(29.05, 30.75, [-10.4, 3.0, -0.2], [0, 3.5, 4.3], 54, [-9.0, 3.0, 0.2], [0, 3.5, 4.5], 54);
    C(30.75, 31.9, [-9.0, 6.6, 11.6], [-0.3, 3.2, -2.4], 50, [-9.6, 5.6, 9.6], [-0.3, 3.2, -3.2], 50);
    C(31.9, 33.85, [-6.4, 1.5, 1.8], [0, 5.4, -5.5], 54, [-6.8, 1.2, 2.6], [0, 6.8, -5.5], 57);
    C(33.85, 34.85, [-13, 3.0, -1.6], [0, 3.6, -1.8], 58, [-12, 3.2, -2.0], [0, 3.8, -1.8], 58);
    C(34.85, 36.7, [-6.4, 3.4, -13.6], [0.8, 8.4, 6], 60, [-6.0, 5.0, -10.6], [0, 4.0, 5.0], 52, A.ease.out);
    C(36.7, 38.0, [-10.6, 3.4, -4.4], [0, 3.4, 4.0], 54, [-9.6, 3.4, -4.0], [0, 3.4, 4.4], 52);
    C(38.0, T.throwB, [-6.6, 1.5, -2.8], [0, 5.2, 5], 57, [-7.0, 1.2, -3.4], [0, 5.8, 5], 59);
    C(T.throwB, 40.4, [-9.0, 6.4, 11.8], [-0.2, 4.6, -1.6], 56, [-9.4, 5.2, 8.0], [0, 3.6, -5.0], 52, A.ease.out);
    C(40.4, 41.8, [-9.4, 3.4, 2.6], [0, 3.4, -6.2], 50, [-8.0, 3.6, 1.0], [0, 3.8, -6.6], 50, inOut);
    C(41.8, 42.8, [-6.4, 3.6, 2.2], [0, 4.0, -5.2], 50, [-5.8, 3.7, 1.6], [0, 4.1, -5.3], 47);
    C(42.8, 43.45, [-10.4, 3.0, -0.6], [0, 3.6, 4.2], 54, [-9.8, 3.0, -0.4], [0, 3.6, 4.4], 53);
    C(43.45, 44.2, [-13, 3.2, -1.6], [0, 3.6, -1.6], 60, [-12.6, 3.2, -1.2], [0, 3.6, -1.2], 60);
    C(44.2, 45.75, [-9.4, 4.6, 9.4], [0, 3.1, -0.8], 58, [-10.4, 4.2, 8.0], [0, 3.1, -0.6], 58);
    C(45.75, 47.0, [-12.6, 2.2, 0.4], [0, 3.5, -0.2], 64, [-12.2, 2.0, -0.4], [0, 3.5, -0.2], 64);
    C(47.0, 48.15, [-6.6, 6.0, -13.6], [0, 3.6, 2.4], 48, [-6.2, 5.4, -12.4], [0, 3.6, 3.6], 46);
    C(48.15, 48.95, [-9.0, 6.6, 11.6], [-0.3, 3.2, -2.4], 50, [-9.6, 5.6, 9.6], [-0.3, 3.2, -3.2], 50);
    C(48.95, 50.45, [-8.6, 3.4, 1.8], [0, 3.6, -5.4], 50, [-6.8, 3.6, 0.6], [0, 4.0, -5.6], 50, inOut);
    C(50.45, T.ko - 0.1, [-10, 2.0, cq.z + 0.6], [-0.8, 2.4, cq.z - 1.2], 56, [-10, 2.2, cq.z - 0.4], [-0.6, 2.9, cq.z - 1.6], 57);   // follows the cat
    C(T.ko - 0.1, T.win, [-13.4, 3.0, -2.4], [0, 3.8, -4.4], 58, [-12.4, 3.0, -5.4], [0, 2.6, -8.2], 58, A.ease.out);
    C(T.win, T.end, [-7.2, 2.6, -4.6], [-0.6, 3.5, 5.4], 54, [-6.4, 3.2, -3.8], [-0.7, 3.4, 5.4], 53);
    if (!cam) cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = sum(EVENTS, ([te, , amt, kind, c]) => (amt < 0 && kind !== 'ult' ? shakeAt(te, (c ? 0.12 : 0.03) + Math.min(0.12, -amt * 0.008), 0.35) : 0)) + sum(MISSES, ([m, , how]) => (how === 'block' ? shakeAt(m, 0.1, 0.3) : 0)) + shakeAt(T.boom, 0.75, 1.1) + shakeAt(T.bomb, 0.65, 1.0) + shakeAt(T.koFall, 0.25) + win(34.9, T.boom, 0.3) * 0.1;
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, Math.min(MAX[who], hp[who] + amt)); tr[who] = Math.max(next, amt < 0 ? A.lerp(hp[who], next, prog(te + 0.3, te + 0.75)) : tr[who]);
      hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1);
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: hp.red < 50 && hp.red > 0 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.call }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: 0, used: t > T.charge }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'ult' ? 1.5 : n.kind === 'heal' ? (n.t === 7.25 ? 1.3 : 0.6) : (n.t > 18.6 && n.t < 29) || (n.t > 44 && n.t < 47) ? 0.6 : 0.9;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, G + (n.kind === 'heal' ? 4.4 : 5.6), n.who === 'red' ? rBase : yBase).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.15) { n.item.set({ opacity: 0 }); continue; }                 // the one who was hit is out of this shot
      const side = n.who === 'red' ? -1 : 1, x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * (n.kind === 'heal' ? 190 : 70)));
      const y = Math.min(1340, Math.max(480, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130 - (n.kind === 'dog' || n.kind === 'cat' ? 170 : 0);
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.2 }), opacity: 1 - A.clamp01((a - life + 0.25) / 0.25), rot: side * -0.08 });
    }
    const fl = (t0, o, d) => (t >= t0 ? Math.max(0, o * (1 - (t - t0) / d)) : 0);
    H.flash.set({ opacity: Math.max(top(EVENTS.filter((e) => e[4]), (e) => fl(e[0], 0.16, 0.1)), fl(T.boom, 0.9, 0.35), fl(T.bomb, 0.85, 0.3), fl(T.ko, 0.6, 0.16)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    H.crits.forEach(({ t: c, item }, i) => pop(item, c, Math.min(c + 0.55, ...MISSES.filter((m) => m[0] > c).map((m) => m[0] - 0.12)), { rot: i % 2 ? 0.05 : -0.06 })); H.stops.forEach(({ t: c, item }, i) => pop(item, c + 0.02, c + (c === 29.75 ? 0.35 : 0.6), { rot: i % 2 ? -0.05 : 0.05 }));
    pop(H.regen, 24.35, 25.3, { rot: -0.04 }); pop(H.stun, T.stun, 18.2, { rot: 0.05 }); pop(H.ult1, T.call + 0.05, 34.0, { rot: 0.04 }); pop(H.ult2, 38.95, 39.75, { rot: -0.05 });
    pop(H.low, T.low, 50.35); H.low.set({ scale: H.low.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.1, T.win - 0.15, { rot: -0.06 });
    pop(H.winT, T.win, T.card - 0.2, { rot: -0.04 }); pop(H.card, T.card + 0.05, T.end - 0.3); pop(H.card2, T.card2, T.end - 0.3, { rot: -0.04 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
