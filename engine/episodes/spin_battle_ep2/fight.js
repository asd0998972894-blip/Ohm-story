// Spin Battle EP2, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, heal and slip below is the real log in episodes/2026-12-17_spin_battle_ep2/roll.json (seed eb724c27...), only timed here.
// Red (z < 0, left on screen): vampire + poison + banana + dog.  Viewer (z > 0, right): human + water + banana + frog.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 56.4;
export const T = {
  poison1: 6.35, crit: 17.5, slap: 20.9, peel1: 23.75, peel1Land: 24.3, slip1: 26.0, fall1: 27.2, up1: 27.8,
  charge: 30.5, throwB: 31.6, boom: 31.9, reveal: 34.0, peel2: 35.85, peel2Land: 36.35, slip2: 37.3, fall2: 38.0,
  two: 40.25, ko: 42.25, koFall: 43.0, win: 43.9, card: 45.2, unused: 47.2, end: 48.85, you: 51.95, follow: 53.3, make: 54.35,
};
const MAX = { red: 196, you: 170 };
const ROUND_AT = [0.2, 5.6, 14.3, 16.0, 22.45, 27.95, 35.05, 38.4];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [2.95, 'you', -9, 'weapon'], [3.1, 'red', 2, 'heal'], [3.75, 'red', -5, 'weapon'],
  [6.75, 'you', -12, 'poison'], [6.95, 'red', 2, 'heal'], [10.1, 'you', -10, 'pet'], [11.1, 'red', 2, 'heal'], [13.0, 'red', -13, 'water'], [13.75, 'red', -3, 'pet'], [14.15, 'you', -9, 'tick'],
  [14.8, 'you', -6, 'weapon'], [14.95, 'red', 1, 'heal'], [15.3, 'red', -5, 'weapon'], [15.7, 'you', -9, 'tick'],
  [16.4, 'you', -15, 'poison'], [16.6, 'red', 3, 'heal'], [17.0, 'you', -10, 'pet'], [17.15, 'red', 2, 'heal'], [17.5, 'red', -21, 'crit'], [20.9, 'red', -3, 'pet'], [22.2, 'you', -9, 'tick'],
  [23.0, 'you', -8, 'weapon'], [23.25, 'red', 2, 'heal'], [27.75, 'you', -9, 'tick'],
  [28.5, 'you', -14, 'poison'], [28.75, 'red', 3, 'heal'], [29.1, 'you', -10, 'pet'], [29.4, 'red', 2, 'heal'], [31.9, 'red', -32, 'ult'], [35.0, 'you', -9, 'tick'],
  [35.4, 'you', -7, 'weapon'], [35.6, 'red', 1, 'heal'], [38.25, 'you', -9, 'tick'],
  [38.9, 'you', -13, 'poison'], [39.15, 'red', 3, 'heal'], [42.25, 'you', -11, 'pet'], [42.6, 'red', 2, 'heal'],
];
const PEEL1 = 2.2, PEEL2 = 1.5;

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -9], [0.3, -9], [2.3, -2.0], [5.55, -2.0], [6.0, -6], [13.0, -6], [13.35, -6.8], [14.35, -6.8], [14.7, -1.8], [15.85, -1.8], [16.15, -6], [17.5, -6], [18.3, -9.6], [19.2, -9.6], [20.2, -6], [22.5, -6], [22.9, 2.6], [23.35, 2.6], [23.75, -1.8], [27.85, -1.8], [28.15, -5], [31.9, -5], [32.4, -6.8], [35.1, -6.8], [35.32, 1.5], [35.7, 1.5], [36.0, -3], [60, -3]];
const YOU_Z = [[0, 9], [0.3, 9], [2.3, 2.0], [5.55, 2.0], [6.0, 6], [14.35, 6], [14.7, 1.8], [15.85, 1.8], [16.15, 6], [24.9, 6], [T.slip1, PEEL1 + 0.3]];
const RUN_R = [[0.3, 2.3], [14.35, 14.72], [19.2, 20.2], [22.5, 22.9], [35.1, 35.34]], RUN_Y = [[0.3, 2.3], [14.35, 14.72], [24.9, T.slip1], [36.45, T.slip2]];
const HOPS_R = [[5.55, 6.0, 1.4], [15.85, 16.15, 1.0], [23.35, 23.75, 1.6], [27.85, 28.15, 1.0], [35.7, 36.0, 1.3]], HOPS_Y = [[5.55, 6.0, 1.4], [15.85, 16.15, 1.0]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  wind: { shoulderR: [-2.7, 0, -0.4], elbowR: [-0.45, 0, 0], torso: [-0.12, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strike: { shoulderR: [-0.85, 0, 0.25], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.3, 0, -0.2], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [0.2, 0, -0.35], ...legsWide },
  hold: { shoulderR: [-1.25, 0, -0.1], elbowR: [-0.45, 0, 0], head: [0.25, 0.18, 0], shoulderL: [0.05, 0, 0.12], torso: [0, 0.1, 0] },
  drain: { shoulderL: [-0.9, 0, 0.7], shoulderR: [-0.9, 0, -0.7], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.35, 0, 0], torso: [-0.1, 0, 0] },
  sick: { torso: [0.42, 0, 0], head: [0.2, 0, 0], shoulderL: [-0.75, -0.5, 0.1], elbowL: [-1.35, 0, 0], shoulderR: [-0.75, 0.5, -0.1], elbowR: [-1.35, 0, 0], hipL: [-0.2, 0, 0.08], kneeL: [0.35, 0, 0], hipR: [-0.2, 0, -0.08], kneeR: [0.35, 0, 0], hipsY: -0.1 },
  hopLeg: { hipL: [-1.5, 0, 0.1], kneeL: [1.5, 0, 0], shoulderL: [-1.0, -0.2, 0.1], elbowL: [-0.6, 0, 0], shoulderR: [-1.0, 0.2, -0.1], elbowR: [-0.6, 0, 0], torso: [0.2, 0, 0], head: [0.25, 0, 0] },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.35 },
  toss: { shoulderR: [-2.8, 0, -0.25], elbowR: [-0.2, 0, 0], torso: [-0.1, -0.25, 0], head: [-0.1, 0, 0] },
  tossE: { shoulderR: [-1.2, 0, 0], elbowR: [0, 0, 0], torso: [0.2, 0.2, 0], head: [0, -0.1, 0] },
  shrug: { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.1, 0, 0.12] },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  guard: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], ...legsWide },
  slip: { hipL: [-1.5, 0, 0.2], hipR: [-1.0, 0, -0.2], kneeL: [0.2, 0, 0], kneeR: [0.5, 0, 0], shoulderL: [-0.6, 0, 2.2], shoulderR: [-0.6, 0, -2.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [0.4, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  bitten: { shoulderL: [-2.4, 0, 0.6], shoulderR: [-2.4, 0, -0.6], hipL: [-0.7, 0, 0.3], hipR: [-0.4, 0, -0.3], kneeL: [0.6, 0, 0], kneeR: [0.6, 0, 0], head: [-0.4, 0, 0], torso: [-0.2, 0, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
const TR = [[0, 'fightReady'], [2.45, 'fightReady'], [2.75, P.wind], [2.95, P.strike], [3.25, P.strike], [3.55, 'fightReady'], [4.4, 'fightReady'], [4.7, P.hold], [5.4, P.hold], [5.6, 'fightReady'], [6.0, 'fightReady'], [6.2, P.castW], [6.35, P.castW], [6.45, P.cast], [6.95, P.cast], [7.3, 'armsCrossed'], [10.6, 'armsCrossed'], [10.9, P.drain], [12.0, P.drain], [12.3, 'fightReady'],
  [14.55, P.wind], [14.72, P.wind], [14.8, P.strike], [15.0, P.strike], [15.3, 'fightReady'], [15.95, 'fightReady'], [16.1, P.castW], [16.2, P.cast], [16.6, P.cast], [16.9, 'fightReady'], [17.48, 'fightReady'], [17.62, P.blown], [18.6, P.blown], [19.2, 'crouch'], [19.6, 'fightReady'], [21.2, 'fightReady'], [21.5, 'relaxed'], [22.4, 'relaxed'],
  [22.7, P.wind], [22.88, P.wind], [23.0, P.strike], [23.3, P.strike], [23.6, P.toss], [23.9, P.tossE], [24.5, 'armsCrossed'], [27.8, 'armsCrossed'], [28.1, P.castW], [28.25, P.cast], [28.75, P.cast], [29.1, 'armsCrossed'], [30.6, 'armsCrossed'], [31.2, 'alert'], [31.75, P.guard], [33.1, P.guard], [33.7, 'armsCrossed'], [34.95, 'armsCrossed'],
  [35.15, P.wind], [35.3, P.wind], [35.4, P.strike], [35.62, P.strike], [35.78, P.toss], [36.0, P.tossE], [36.4, 'armsCrossed'], [38.45, 'armsCrossed'], [38.6, P.castW], [38.72, P.cast], [39.2, P.cast], [39.6, 'armsCrossed'], [43.6, 'armsCrossed'], [43.95, 'victory'], [45.0, 'victory'], [45.5, 'armsCrossed'], [60, 'armsCrossed']];
const TY = [[0, 'fightReady'], [3.35, 'fightReady'], [3.55, P.wind], [3.75, P.strike], [4.05, P.strike], [4.4, 'fightReady'], [4.7, P.hold], [5.4, P.hold], [5.6, 'fightReady'], [6.7, 'alert'], [7.1, P.sick], [9.9, P.sick], [10.2, P.hopLeg], [11.4, P.hopLeg], [11.9, 'fightReady'], [12.2, P.castW], [12.48, P.castW], [12.58, P.cast], [13.3, P.cast], [13.7, 'fightReady'], [14.95, 'fightReady'], [15.12, P.wind], [15.3, P.strike], [15.55, P.strike], [15.8, 'fightReady'],
  [17.05, 'fightReady'], [17.2, P.castW], [17.36, P.castW], [17.44, P.cast], [18.4, P.cast], [18.9, 'victory'], [20.3, 'victory'], [20.7, 'alert'], [21.2, 'alert'], [21.5, P.shrug], [22.5, P.shrug], [22.8, 'alert'], [23.6, 'fightReady'], [24.9, 'fightReady'], [T.slip1, 'fightReady'], [T.slip1 + 0.45, P.slip], [T.fall1, P.lying], [T.up1, P.lying], [28.2, 'crouch'], [29.0, 'crouch'], [29.5, P.sick], [30.35, P.sick], [30.75, P.charge], [31.48, P.charge], [31.66, P.hurl], [32.1, P.hurl], [32.7, 'fightReady'], [33.9, 'alert'], [34.2, 'shocked'], [35.2, 'shocked'], [35.8, 'fightReady'],
  [T.slip2, 'fightReady'], [T.slip2 + 0.2, P.slip], [T.fall2, P.lying], [38.3, P.lying], [38.7, 'sitGround'], [T.ko, 'sitGround'], [T.ko + 0.15, P.bitten], [T.koFall, P.lying], [60, P.lying]];

const HITCOL = { weapon: 0xffe14a, poison: 0x8aff2a, pet: 0xffb060, water: 0x4ab8ff, crit: 0x7ad8ff, ult: 0x7ad8ff, tick: 0x8aff2a };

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
    draw({ hp, trail, max, poisoned, low, used }) {
      const k = [hp.toFixed(1), trail.toFixed(1), poisoned, low > 0.5, used].join(); if (k === key) return; key = k;
      g.clearRect(0, 0, 500, 190);
      g.fillStyle = 'rgba(10,8,20,0.74)'; roundRect(g, 4, 4, 492, 182, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = low > 0.5 ? '#ff4a3a' : color; g.stroke();
      g.textBaseline = 'middle'; g.font = `bold 38px ${THAI_FONT}`; g.fillStyle = '#ffffff'; g.textAlign = flip ? 'right' : 'left'; g.fillText(name, flip ? 474 : 26, 38);
      g.textAlign = flip ? 'left' : 'right'; g.fillStyle = low > 0.5 ? '#ff8a7a' : '#ffffff'; g.font = `bold 40px ${THAI_FONT}`; g.fillText(`${Math.round(hp)}`, flip ? 26 : 474, 38);
      if (poisoned) { g.font = `34px ${THAI_FONT}`; g.textAlign = 'left'; g.fillText('☠️', 26 + 92, 37); }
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
    const you = createViewer({ name: '@art ful got you' }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      vamp: F.vampireKit(red), banR: F.bananaKit(red, 'R'), dog: F.dogKit(red, { pos: [-2.4, 0, -1] }), auraR: F.createAura(scene, red, { seed: 8 }),
      banY: F.bananaKit(you, 'R'), frog: F.frogKit(you, { pos: [2.4, 0, -1.9], size: 0.95 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.dog.group); scene.attach(kit.frog.group);                                    // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), drain: F.createParticles(scene, 120, { soft: true }), splash: F.createParticles(scene, 170), bub: F.createParticles(scene, 60), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 130), pull: F.createParticles(scene, 150) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const peels = [F.bananaPeel(), F.bananaPeel()]; peels.forEach((p) => scene.add(p));
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const debris = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -5); crack.renderOrder = 2; scene.add(crack);
    // the water bomb and its explosion shell
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7ad8ff).multiplyScalar(1.3) })), F.glowSprite(0x2a9aff, 3.2)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0x4ab8ff, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ac8ff).multiplyScalar(1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
    const goldLight = new THREE.PointLight(0xffc83a, 0, 18, 1.3); scene.add(goldLight);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🧛', '☠️', '🍌', '🐶', '🌟'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'art ful got you', color: '#22d3ff', icons: ['🧑', '💧', '🍌', '🐸', '💣'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 120], poison: ['#b6ff5a', 124], pet: ['#ffd08a', 120], water: ['#8fe0ff', 128], crit: ['#ffe14a', 150], ult: ['#9ae6ff', 200], tick: ['#9aff4a', 88], heal: ['#ff9aa6', 64] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => {
      const [color, size] = style[kind], small = kind === 'pet' && who === 'red';
      return { t, who, kind, i, item: hud.add(textCanvas(kind === 'heal' ? `🩸+${amt}` : kind === 'tick' ? `☠️ ${amt}` : `${amt}`, { size: small ? 84 : size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const crit = big('คริติคอล!', { size: 170, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 });
    const ultT = big('💣 ระเบิดพลัง!', { size: 140, color: '#9ae6ff', stroke: '#04203a', strokeWidth: 22, y: 470 });
    const poisonT = big('☠️ ติดพิษ!', { size: 120, color: '#b6ff5a', stroke: '#10240a', strokeWidth: 20, y: 470 });
    const slipT = [0, 1].map((i) => big(i ? 'ลื่นอีก!!' : 'ลื่น!', { size: i ? 190 : 170, color: '#ffe14a', stroke: '#5a2a00', strokeWidth: 24, y: 480 }));
    const two = big('HP 2', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 });
    const card = big('🌟 ร่างที่สอง', { size: 100, color: '#ffd84a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 30, radius: 34, y: 520 });
    const unused = big('ยังไม่ได้ใช้!', { size: 104, color: '#ffffff', stroke: '#3a0000', strokeWidth: 16, bg: '#c8262a', border: '#ffffff', pad: 22, radius: 24, y: 370 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, peels, debris, crack, bomb, bombLight, shell, wave, goldLight, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, crit, ultT, poisonT, slipT, two, ko, winT, card, unused, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'tick' ? 0.35 : kind === 'crit' || kind === 'ult' ? 0.5 : Math.abs(amt) < 4 ? 0.7 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');

    // ================= Red =================
    let rz = kn(t, RED_Z) - kR * 0.5;
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP + hopY(HOPS_R), ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : t > T.win - 0.3 ? -0.5 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: t < 19 || t > 20.5, speed: 2.1 }), running(RUN_R));
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.35 * kR, 0.25 * kR, 0], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'smirk' : t < 2.3 ? 'angry' : t < 4.5 ? 'determined' : t < 5.6 ? 'surprised' : t < 12.6 ? (t > 10.6 ? 'happy' : 'smirk') : t < 14 ? 'surprised' : t < 17.4 ? 'angry' : t < 19.6 ? 'scared' : t < 20.85 ? 'angry' : t < 21.2 ? 'surprised' : t < 22.4 ? 'neutral' : t < 26 ? 'smirk' : t < 28 ? 'happy' : t < 31.0 ? 'smirk' : t < 33.5 ? 'surprised' : t < T.slip2 ? 'smirk' : t < 38.4 ? 'happy' : t < T.win - 0.1 ? 'smirk' : t < 45.4 ? 'happy' : 'smirk', A.isBlinking(t, 2));
    const speedR = running(RUN_R);
    kit.vamp.set(1, t, { lift: Math.min(1, speedR * 0.9 + kR * 0.8 + win(10.7, 12.1, 0.3) * 0.7 + win(17.5, 18.8, 0.2) + win(T.boom, 33.2, 0.2) + win(T.win, 48.8, 0.4) * 0.55 + 0.05) });
    kit.banR.set(t > T.peel1 && t < 24.6 ? 0.75 : 1);
    kit.auraR.update(t, { poison: ending ? 0.25 : 0.45 + 0.55 * Math.max(win(6.1, 7.0), win(16.05, 16.7), win(28.05, 28.9), win(38.55, 39.3)) });

    // ================= the viewer =================
    // slips spin the body around its middle: centre (cy, cz), th = lean backwards (0 = standing, PI/2 = flat on the back, head toward +z)
    const HALF = 3.1, FLAT = 0.68;
    let yy = hopY(HOPS_Y), yz = kn(t, YOU_Z), th = 0;
    const lie = (t0, t1, z0, turns, peak) => {
      const k = prog(t0, t1, lin), s = k * k * (3 - 2 * k); th = s * (Math.PI / 2 + turns * Math.PI * 2);
      const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * peak, cz = z0 + s * 2.4;
      yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th);
    };
    const standUp = (t0, t1, z0, z1) => { const k = prog(t0, t1); th = Math.PI / 2 * (1 - k); const cy = A.lerp(FLAT, HALF, k), cz = A.lerp(z0 + 2.4, z1, k); yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); };
    if (t >= T.slip1 && t < T.up1) lie(T.slip1, T.fall1, PEEL1 + 0.3, 0, 1.6);
    else if (t >= T.up1 && t < T.slip2) { standUp(T.up1, 28.25, PEEL1 + 0.3, 5); yz -= t > 28.25 ? 0 : 0; if (t > 28.25) { yy = 0; yz = 5; th = 0; } if (t > 36.45) yz = A.lerp(5, PEEL2 + 0.3, prog(36.45, T.slip2, (x) => x * x)); }
    else if (t >= T.slip2 && t < 38.35) lie(T.slip2, T.fall2, PEEL2 + 0.3, 1, 2.6);
    else if (t >= 38.35 && t < T.ko) { standUp(38.35, 38.75, PEEL2 + 0.3, 4.2); }
    else if (t >= T.ko) { const k = prog(T.ko, T.koFall, lin); th = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.4, cz = 4.2 + k * 1.8; yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    const up = prog(T.charge, 31.2) * (1 - prog(32.0, 32.6, (x) => x * x)); yy += up * (2.6 + Math.sin(t * 5) * 0.12);
    const bounce = [T.fall1, T.fall2, T.koFall].reduce((s, f) => s + (t > f && t < f + 0.3 ? Math.sin(Math.PI * (t - f) / 0.3) * 0.35 : 0), 0);
    if (ending) { yy = 0; yz = 9.8; th = 0; }
    const standing = th < 0.05;
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + yy + bounce, yz + (standing ? kY * 0.5 : 0)); you.root.rotation.set(th, Math.PI, 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y));
    if (ending) pY = P.rubHead;
    const shiver = (t > 7.0 && t < 9.9 ? 0.03 : 0) + (t > 38.9 && t < T.ko ? 0.045 : 0) + (t > 29.4 && t < 30.4 ? 0.03 : 0);
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver, -0.15 * kY] });
    if (t > 10.2 && t < 11.4) pY.hipsY = (pY.hipsY || 0) + Math.abs(Math.sin((t - 10.2) * 9)) * 0.45;       // hopping on one leg
    you.setPose(pY);
    you.setExpression(ending ? 'sad' : t < 2.9 ? 'determined' : t < 4.5 ? 'angry' : t < 5.6 ? 'thinking' : t < 6.7 ? 'surprised' : t < 11.8 ? (t > 10.1 ? 'scared' : 'sad') : t < 14.1 ? 'determined' : t < 17.1 ? 'angry' : t < 18.6 ? 'angry' : t < 21 ? 'happy' : t < 22.9 ? 'neutral' : t < 24.6 ? 'angry' : t < T.slip1 ? 'determined' : t < T.up1 ? 'surprised' : t < 30.4 ? 'sad' : t < 32.6 ? 'angry' : t < 34.0 ? 'happy' : t < 35.8 ? 'scared' : t < T.slip2 ? 'angry' : t < 38.4 ? 'surprised' : t < T.koFall ? 'scared' : 'sad', t > T.koFall && !ending ? true : A.isBlinking(t));
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    kit.banY.set(1);
    you.tag.visible = standing && !ending && (t < 2.3 || (t > 5.6 && t < 7.0) || (t > 12.1 && t < 14.35)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.55);
    kit.auraY.update(t, { water: ending ? 0.2 : !standing || t > T.koFall ? 0 : 0.4 + 0.6 * Math.max(win(12.2, 13.4), win(17.1, 18.5), win(30.5, 32)) });

    // ================= pets =================
    const near = yz - 2.3, dogHome = [-2.3, rz - 1.0], bites = [[9.65, 10.1, 11.0], [16.6, 17.0, 17.6], [28.7, 29.1, 29.9]];
    let dx = dogHome[0], dz = dogHome[1], dy = 0, run = running(RUN_R), howl = 0;
    for (const [a, b, c] of bites) if (t > a && t < c) { const k = t < b ? prog(a, b, (x) => x * x * 0.4 + x * 0.6) : 1 - prog(b + 0.25, c); dx = A.lerp(dogHome[0], -0.7, k); dz = A.lerp(dogHome[1], near, k); dy = t > b - 0.22 && t < b + 0.2 ? Math.sin(Math.PI * (t - b + 0.22) / 0.42) * 1.3 : 0; run = 1; }
    if (t > 40.7 && !ending) {                                                                      // the last bite: trots over, waits, SNAP
      const zEnd = 0.6, k = prog(40.7, 41.8, lin); dx = A.lerp(dogHome[0], -0.5, k); dz = A.lerp(dogHome[1], zEnd, k); run = k < 1 ? 0.7 : 0;
      const l = prog(T.ko - 0.16, T.ko, (x) => x) * (1 - prog(T.ko + 0.3, T.ko + 0.7)); dz += l * 1.3; dy = Math.sin(Math.PI * Math.min(1, l)) * 0.8 + l * 0.5;
      if (t > T.win) { howl = win(T.win + 0.1, T.win + 1.4, 0.3); dy += Math.abs(Math.sin((t - T.win) * 6)) * 0.35; }
    }
    if (ending) { dx = 1.7; dz = 5.0; dy = 0; run = 0; }
    kit.dog.group.position.set(dx, ARENA_TOP + dy, dz); kit.dog.group.rotation.set(0, ending ? Math.PI : t > T.win ? -0.7 * prog(T.win, T.win + 0.4) : 0, 0); kit.dog.set(1, t, { run, howl });
    // frog: sits behind its owner; hop + tongue slap at 13.75 (long shot) and 20.9 (in the face)
    let fz = (t > T.slip1 ? 6.8 : yz + 1.9), fx0 = -2.3, fy = 0, hop = 0, tongue = 0, pitch = 0;
    const slap = (tt, w = 0.16) => Math.max(0, 1 - Math.abs(t - tt) / w);
    const leap = (a, b, n) => { const u = prog(a, b, lin); return [u, Math.abs(Math.sin(Math.PI * u * n)) * (u > 0 && u < 1 ? 1 : 0)]; };
    if (t > 13.3 && t < 14.4) { const [u, h] = leap(13.3, 13.6, 1); fz = A.lerp(yz + 1.9, yz - 3, u * (1 - prog(14.0, 14.35))); fx0 = A.lerp(-2.3, -1.2, u); hop = h; tongue = 7.6 * slap(13.75, 0.2); pitch = -0.12; }
    if (t > 19.4 && t < 22.5) { const back = prog(21.7, 22.4), [u, h] = leap(19.5, 20.5, 3); fz = A.lerp(7.9, -1.6, u * (1 - back)); fx0 = A.lerp(-2.3, 0, u * (1 - back)); hop = Math.max(h, back > 0 && back < 1 ? Math.abs(Math.sin(back * Math.PI * 3)) : 0); pitch = -0.82 * prog(20.45, 20.7) * (1 - prog(21.2, 21.5)); tongue = 5.0 * slap(T.slap, 0.2); }
    if (ending) { fx0 = -3.0; fz = 5.0; }
    kit.frog.set(1, t, { hop, tongue }); kit.frog.body.rotation.x = pitch;
    kit.frog.group.position.set(fx0, ARENA_TOP + hop * 1.0, fz); kit.frog.group.rotation.set(0, Math.PI, 0);

    // ================= attack streams (poison / water), blood drain =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = new V3(0, ARENA_TOP + 3.6, rz + 0.5), chY = new V3(0, you.root.position.y + (standing ? 3.4 : 1.6), t > 38.3 ? 4.0 : yz - 0.5);
    const POI = [0xe6ff9a, 0x7de02a, 0x9a3cff], WAT = [0xf0fcff, 0x5ad0ff, 0x1a6aff];
    const streams = [[6.4, 6.98, hR, chY, POI, 1], [12.58, 13.35, hY, chR, WAT, 1.1], [16.18, 16.62, hR, chY, POI, 1], [17.42, 18.35, hY, chR, WAT, 1.9], [28.25, 28.75, hR, chY, POI, 1], [38.7, 39.15, hR, chY, POI, 1]];
    const st = streams.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u) * sc; col.set(cols[p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + wob, A.lerp(from.y, to.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u) * sc, A.lerp(from.z, to.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * 0.6), sc > 1.5 ? 0.42 : 0.62, col);
    }
    fx.stream.commit();
    const dk = Math.max(win(10.7, 12.0, 0.25), win(23.1, 23.6), win(28.8, 29.35), win(39.05, 39.6), win(42.5, 43.2));
    for (let i = 0; i < fx.drain.count; i++) {
      if (dk < 0.01) { fx.drain.hide(i); continue; }
      const [p0, p1, p2] = ph.drain[i], u = (t * 1.1 + p0) % 1, sw = Math.sin(u * 9 + p1 * 6.28 + t * 3) * (0.9 * Math.sin(Math.PI * u) + 0.15);
      col.set(p2 < 0.3 ? 0xff9aa0 : p2 < 0.75 ? 0xff2a3a : 0xa00818);
      fx.drain.set(i, sw, A.lerp(chY.y, chR.y + 0.4, u) + Math.sin(Math.PI * u) * 0.9 + Math.cos(u * 9 + p1 * 6.28) * 0.5, A.lerp(chY.z, chR.z, u), 0.3 + p1 * 0.3, dk * 0.95 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), col);
    }
    fx.drain.commit();
    // splash at each hit
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && ev[3] === 'tick' ? 0.35 : ev && (ev[3] === 'crit' || ev[3] === 'ult') ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // poison bubbles on the viewer until the KO
    const pk = ending ? 0 : prog(6.8, 7.1) * (1 - prog(T.koFall, T.koFall + 0.6));
    for (let i = 0; i < fx.bub.count; i++) {
      if (pk < 0.01) { fx.bub.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.bub[i], u = (t * (0.5 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t;
      col.set(p3 < 0.7 ? 0x86e02a : 0xa04aff);
      fx.bub.set(i, Math.cos(a) * (1.1 + p1 * 0.7), you.root.position.y * 0 + ARENA_TOP + Math.max(0, yy) * (standing ? 1 : 0) + 0.4 + u * (standing ? 6.4 : 3), (standing ? yz : yz + (t > 38.3 ? 0.5 : 2)) + Math.sin(a) * (1.1 + p1 * 0.6), 0.2 + p3 * 0.24, pk * 0.75 * Math.sin(Math.PI * u), col);
    }
    fx.bub.commit();

    // ================= the ultimate: water bomb =================
    const grow = prog(T.charge + 0.1, 31.45, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, you.root.position.y + 9.2, you.root.position.z - 0.4);
    S.bomb.visible = t > T.charge + 0.1 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 3.1 * (1 + Math.sin(t * 24) * 0.04)));
    S.bomb.position.lerpVectors(top, new V3(0, ARENA_TOP + 3, -5), fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 26 : boom ? 120 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(T.charge, T.throwB, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? 0x5ad0ff : 0xffffff); fx.pull.set(i, S.bomb.position.x + Math.cos(a) * rr, S.bomb.position.y + y, S.bomb.position.z + Math.sin(a) * rr, 0.3, k * u, col);
    }
    fx.pull.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, ARENA_TOP + 3, -5); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, -5); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.crack.material.opacity = ba > 0 && !ending ? Math.min(1, ba * 8) : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, -5 + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    // smoke hides Red, then parts for the reveal
    const smk = prog(T.boom + 0.05, T.boom + 0.5) * (1 - prog(T.reveal - 0.15, T.reveal + 0.9));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.4, T.reveal + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, 33, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.66, 0.74, 0.86); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, -6 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    // dust: falls, landings after the crit
    const dusts = [[17.55, 0, -8], [T.fall1, 0, 4.5], [T.fall2, 0, 4], [T.koFall, 0, 5.5]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= banana peels =================
    const tossFrom = F.handOf(red, 'R').getWorldPosition(new V3());
    S.peels.forEach((peel, i) => {
      const [t0, tl, ts, z] = i ? [T.peel2, T.peel2Land, T.slip2, PEEL2] : [T.peel1, T.peel1Land, T.slip1, PEEL1];
      peel.visible = t >= t0 && t < ts + 1.2 && !ending; if (!peel.visible) return;
      if (t < tl) { const k = (t - t0) / (tl - t0); peel.position.set(A.lerp(tossFrom.x, 0, k), A.lerp(tossFrom.y, ARENA_TOP + 0.12, k) + Math.sin(Math.PI * k) * 2.4, A.lerp(tossFrom.z, z, k)); peel.rotation.set(k * 9, k * 4, 0); }
      else if (t < ts) { peel.position.set(0, ARENA_TOP + 0.12, z); peel.rotation.set(0, 0.6, 0); }
      else { const k = prog(ts, ts + 1.0, A.ease.out); peel.position.set(k * -1.2, ARENA_TOP + 0.12 + Math.sin(Math.PI * k) * 1.6, z - k * 4.2); peel.rotation.set(k * 6, 0.6 + k * 8, 0); }
    });

    // ================= bursts, KO stars, gold shimmer (the unused second form) =================
    const bA = [[2.95, 'you', 0x6a4e10, 0.45], [3.75, 'red', 0x6a4e10, 0.45], [14.8, 'you', 0x6a4e10, 0.4], [15.3, 'red', 0x6a4e10, 0.4], [17.5, 'red', 0x7ad8ff, 1.1], [23.0, 'you', 0x6a4e10, 0.45], [T.boom, 'red', 0x7ad8ff, 2.2], [35.4, 'you', 0x6a4e10, 0.5], [T.ko, 'you', 0xffb060, 1.2], [T.win, 'red', 0xff3a3a, 1.1]].filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, bA && bA[1] === 'red' ? new V3(0, ARENA_TOP, rz) : new V3(0, ARENA_TOP, t > 38 ? 3.4 : yz), bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    const bB = [[6.75, 0x3f7a14, 0.6], [10.1, 0x7a5020, 0.5], [16.4, 0x3f7a14, 0.6], [17.0, 0x7a5020, 0.4], [28.5, 0x3f7a14, 0.6], [29.1, 0x7a5020, 0.5], [38.9, 0x3f7a14, 0.6]].filter(([b]) => b <= t).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, new V3(0, ARENA_TOP, yz), bB ? bB[1] : 0xffffff, bB ? bB[2] : 1);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, yz + 5.4 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });
    const gk = win(T.card + 0.1, T.end - 0.1, 0.4) * (0.75 + 0.25 * Math.sin(t * 7));
    S.goldLight.position.set(-2.5, 5, rz + 1.5); S.goldLight.intensity = gk * 5;
    for (let i = 0; i < fx.gold.count; i++) {
      if (gk < 0.01) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.7 + p1 * 1.3;
      col.set(i % 3 ? 0xffc83a : 0xfff4c0); fx.gold.set(i, Math.cos(a) * rr, ARENA_TOP + u * 8, rz + Math.sin(a) * rr, 0.36 * (1 - u * 0.6), gk * Math.sin(Math.PI * u), col);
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
    if (t < 2.3) cam = move(0, 2.3, { pos: [-5.0, 8.6, 20.5], look: [0.5, 3, 0], fov: 50 }, { pos: [-11.8, 4.0, 5.6], look: [0, 3.4, 0], fov: 55 }, inOut);
    else if (t < 5.6) cam = move(2.3, 5.6, { pos: [-13, 3.0, 1.2], look: [0, 3.7, 0], fov: 57 }, { pos: [-11.8, 3.6, -0.4], look: [0, 3.8, 0], fov: 56 });
    else if (t < 7.0) cam = move(5.6, 7.0, { pos: [-5.0, 6.8, 15], look: [0.8, 3.4, -4], fov: 48 }, { pos: [-5.4, 5.8, 13.6], look: [0.8, 3.5, -3], fov: 46 });
    else if (t < 9.6) cam = move(7.0, 9.6, { pos: [-5.0, 4.6, -4.6], look: [0, 3.9, 6], fov: 44 }, { pos: [-3.8, 4.4, -3.2], look: [0, 4.2, 6], fov: 41 });
    else if (t < 10.65) cam = move(9.6, 10.6, { pos: [-11, 2.6, 1.8], look: [-0.4, 3.0, 4.6], fov: 52 }, { pos: [-10.4, 2.8, 2.8], look: [0, 3.4, 4.8], fov: 50 });
    else if (t < 12.1) cam = move(10.65, 12.1, { pos: [-6.4, 4.2, 2.6], look: [0, 4.2, -5.0], fov: 48 }, { pos: [-5.4, 3.8, 1.6], look: [0, 4.4, -5.6], fov: 45 });
    else if (t < 14.35) cam = move(12.1, 14.35, { pos: [-6.4, 8.4, 19], look: [0, 3, -0.5], fov: 47 }, { pos: [-6.4, 7.2, 17], look: [0, 2.8, -1.2], fov: 46 });
    else if (t < 16.0) cam = move(14.35, 16.0, { pos: [-13, 2.2, -1.2], look: [0, 3.7, 0], fov: 56 }, { pos: [-12, 2.6, 0.8], look: [0, 3.7, 0], fov: 55 });
    else if (t < 17.2) cam = move(16.0, 17.2, { pos: [-6.6, 8.6, -13.4], look: [0.2, 3.0, 3], fov: 46 }, { pos: [-6.6, 7.6, -12], look: [0, 3.0, 3.4], fov: 45 });
    else if (t < 19.4) cam = move(17.2, 19.4, { pos: [-9.5, 4.8, 12], look: [0, 3.4, -3], fov: 50 }, { pos: [-8.6, 3.8, 7.4], look: [0, 3.3, -6.6], fov: 48 }, A.ease.out);
    else if (t < 21.35) cam = move(19.4, 21.35, { pos: [-13, 2.8, -1.8], look: [0, 3.4, -3.4], fov: 57 }, { pos: [-12.4, 3.0, -2.6], look: [0, 3.5, -3.9], fov: 56 });
    else if (t < 22.45) cam = move(21.35, 22.45, { pos: [-4.2, 4.6, 2.2], look: [0, 4.3, -6], fov: 44 }, { pos: [-3.0, 4.7, 0.6], look: [0, 4.6, -6], fov: 40 });
    else if (t < 23.65) cam = move(22.45, 23.65, { pos: [-13, 3.2, 4.8], look: [0, 3.7, 3.9], fov: 56 }, { pos: [-12.6, 3.0, 4.0], look: [0, 3.5, 3.6], fov: 56 });
    else if (t < 24.55) cam = move(23.65, 24.55, { pos: [-11.5, 2.6, 2.0], look: [0, 3.0, 1.6], fov: 56 }, { pos: [-7.4, 2.0, 2.2], look: [0, 1.3, 2.2], fov: 50 }, inOut);
    else if (t < 27.9) cam = move(24.55, 27.9, { pos: [-12.8, 1.7, 2.6], look: [0, 3.5, 3.8], fov: 58 }, { pos: [-12.0, 2.4, 3.4], look: [0, 2.9, 5.0], fov: 57 });
    else if (t < 30.35) cam = move(27.9, 30.35, { pos: [-9.2, 3.2, -4.6], look: [0, 3.2, 4.6], fov: 48 }, { pos: [-6.0, 3.8, -3.2], look: [0, 4.0, 5], fov: 45 });
    else if (t < 31.6) cam = move(30.35, 31.6, { pos: [-6.5, 1.4, -5.0], look: [0, 6.0, 4.8], fov: 52 }, { pos: [-7.5, 1.0, -6.4], look: [0, 8.2, 4.8], fov: 56 });
    else if (t < 33.2) cam = move(31.6, 33.2, { pos: [-6.6, 10.5, 19], look: [0, 4.4, -2], fov: 50 }, { pos: [-6.4, 8.6, 17], look: [0, 3.2, -4], fov: 46 }, A.ease.out);
    else if (t < 35.05) cam = move(33.2, 35.05, { pos: [-3.4, 3.0, 4.4], look: [0, 4.0, -6.6], fov: 47 }, { pos: [-2.6, 3.4, 2.4], look: [0, 4.4, -6.8], fov: 43 });
    else if (t < 36.4) cam = move(35.05, 36.4, { pos: [-13, 2.6, 2.8], look: [0, 3.7, 3.2], fov: 57 }, { pos: [-12, 2.2, 2.0], look: [0, 2.8, 2.6], fov: 57 });
    else if (t < 38.4) cam = move(36.4, 38.4, { pos: [-11.6, 1.5, -2.6], look: [0, 3.9, 3.6], fov: 57 }, { pos: [-11.4, 2.0, -1.0], look: [0, 3.0, 4.4], fov: 55 });
    else if (t < 40.95) cam = move(38.4, 40.95, { pos: [-8.6, 4.8, -5.8], look: [0, 2.5, 3.4], fov: 47 }, { pos: [-5.0, 4.4, -3.6], look: [0, 2.7, 4.2], fov: 42 }, inOut);
    else if (t < T.win - 0.1) cam = move(40.95, T.win - 0.1, { pos: [-11.6, 2.4, -1.0], look: [0, 2.6, 2.6], fov: 50 }, { pos: [-11.0, 3.2, 1.4], look: [0, 2.6, 4.4], fov: 52 }, A.ease.out);
    else if (!ending) { const a = prog(T.win - 0.1, T.end, lin); cam = { pos: [-6.4 + a * 1.6, 2.0 + a * 0.8, 7.2 - a * 0.6], look: [0, 4.9, -3], fov: 50 }; }
    else cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && kind !== 'tick' && kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.2, -amt * 0.012), 0.4) : 0), 0) + shakeAt(T.boom, 0.6, 1.0) + shakeAt(T.fall1, 0.2) + shakeAt(T.fall2, 0.3) + shakeAt(T.koFall, 0.2) + win(T.charge, T.throwB, 0.5) * 0.05;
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
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, poisoned: false, low: 0, used: false }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, poisoned: t > 6.8, low: hp.you < 45 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.throwB }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'heal' ? 0.9 : n.kind === 'tick' ? 0.72 : n.kind === 'ult' || n.kind === 'crit' ? 1.6 : 1.0;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (n.who === 'you' && !standing ? 3.4 : 5.6), n.who === 'red' ? rz : (t > 38.3 ? 4 : yz)).project(camera);
      const side = n.who === 'red' ? -1 : 1, off = n.kind === 'heal' ? -40 : 70;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * off)), y = Math.min(1340, Math.max(480, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      // poison tick during a close-up of the other fighter: show it under the poisoned fighter's own HP bar
      const behind = n.kind === 'tick' && ((t >= 21.35 && t < 22.45) || (t >= 33.2 && t < 35.05));
      if (behind) { n.item.set({ x: 950, y: 1560, scale: 0.8 * popScale(t, n.t, { dur: 0.12 }), opacity: 1, rot: -0.04 }); continue; }
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    H.flash.set({ opacity: Math.max(0, 0.4 * (1 - (t - T.crit) / 0.14) * (t >= T.crit ? 1 : 0), 0.9 * (1 - (t - T.boom) / 0.3) * (t >= T.boom ? 1 : 0), 0.6 * (1 - (t - T.ko) / 0.16) * (t >= T.ko ? 1 : 0)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(H.poisonT, 7.05, 8.9, { rot: -0.05 }); pop(H.crit, T.crit, 18.9, { rot: -0.06 }); pop(H.ultT, 31.45, 32.7, { rot: 0.04 });
    pop(H.slipT[0], T.slip1 + 0.85, 27.7, { rot: -0.08 }); pop(H.slipT[1], T.slip2 + 0.12, 38.3, { rot: 0.08 });
    pop(H.two, T.two, 41.0); H.two.set({ scale: H.two.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.1, 43.6, { rot: -0.06 });
    pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.card, T.card + 0.35, T.end - 0.3); pop(H.unused, T.unused, T.end - 0.3, { rot: -0.06 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
