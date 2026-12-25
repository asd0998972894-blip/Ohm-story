// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed d2df98ee...), only timed here.
// Red (z < 0, left on screen): human + fire + bow + eagle.  Viewer "อังซีน" (z > 0, right): human + earth + giant hammer + wolf.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 53.8;
export const T = {
  crit1: 2.1, crit2: 4.65, crit3: 14.4, crit4: 35.5, chargeR: 22.2, throwR: 24.55, boomR: 24.9, reveal: 27.0, hp25: 31.95,
  chargeY: 36.9, throwY: 39.2, boomY: 39.55, koFall: 40.55, ko: 40.3, win: 41.6, first: 43.35, end: 46.2, you: 49.3, follow: 50.65, make: 51.7,
};
const MAX = { red: 200, you: 200 };
const ROUND_AT = [0.2, 5.9, 10.95, 13.0, 17.0, 20.6, 29.8, 33.45];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [2.1, 'you', -16, 'crit'], [4.65, 'red', -32, 'crit'],
  [6.75, 'you', -11, 'fire'], [7.85, 'you', -6, 'pet'], [9.4, 'red', -15, 'earth'], [10.4, 'red', -10, 'pet'],
  [11.6, 'you', -8, 'weapon'], [12.35, 'red', -18, 'weapon'],
  [14.4, 'you', -21, 'crit'], [15.2, 'you', -6, 'pet'], [15.95, 'red', -18, 'earth'], [16.6, 'red', -10, 'pet'],
  [18.1, 'you', -8, 'weapon'], [19.85, 'red', -22, 'weapon'],
  [24.9, 'you', -29, 'ult'], [28.7, 'red', -16, 'earth'], [29.4, 'red', -13, 'pet'],
  [30.4, 'you', -10, 'weapon'], [31.7, 'red', -21, 'weapon'],
  [34.3, 'you', -12, 'fire'], [35.5, 'you', -11, 'crit'], [39.55, 'red', -34, 'ult'],
];
const ARROWS = [[1.85, 2.1], [11.35, 11.6], [17.85, 18.1], [30.15, 30.4]];                       // [release, hit]
const HAMMERS = [4.65, 12.35, 19.85, 31.7];
const FIRES = [[6.4, 7.0, 1.1], [14.05, 14.95, 1.9], [33.95, 34.65, 1.2]];
const ROCKS = [[9.0, 9.4], [15.55, 15.95], [28.3, 28.7]];                                         // [throw, hit]
const DIVES = [[7.0, 7.85, 8.7], [14.5, 15.2, 16.0], [34.75, 35.5, 36.3]];                        // eagle: [leaves, hits, back]
const BITES = [[9.55, 10.4, 11.2], [15.9, 16.6, 17.3], [28.6, 29.4, 30.1]];                       // wolf

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -7.5], [0.9, -6], [4.65, -6], [5.15, -9.2], [5.6, -9.2], [6.15, -6], [12.35, -6], [12.65, -7.8], [13.0, -7.8], [13.4, -6], [19.85, -6], [20.2, -8.6], [21.0, -8.6], [21.8, -6], [31.7, -6], [32.15, -9.2], [33.2, -9.2], [33.8, -6.5], [60, -6.5]];
const NEAR = -1.5;                                                                                // where the hammer lands from
const YOU_Z = [[0, 8], [0.9, 6], [3.05, 6], [4.55, NEAR], [5.05, NEAR], [5.65, 6], [11.65, 6], [12.27, NEAR], [12.65, NEAR], [13.15, 6], [18.5, 6], [19.75, NEAR], [20.15, NEAR], [20.75, 6], [24.9, 6], [25.4, 8.2], [28.0, 8.2], [28.25, 6.5], [30.6, 6.5], [31.6, NEAR], [32.05, NEAR], [32.65, 6], [60, 6]];
const RUN_R = [[0, 0.9], [5.6, 6.15], [21.0, 21.8], [33.2, 33.8]], RUN_Y = [[0, 0.9], [3.05, 4.2], [11.65, 12.0], [18.5, 19.4], [30.6, 31.25]];
const HOPS_Y = [[4.05, 4.65, 2.4], [5.05, 5.65, 1.8], [11.9, 12.35, 1.8], [12.65, 13.15, 1.6], [19.25, 19.85, 2.6], [20.15, 20.75, 1.6], [31.1, 31.7, 2.8], [32.05, 32.65, 1.6]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  bowRest: { shoulderR: [-0.75, 0, -0.25], elbowR: [-0.45, 0, 0], shoulderL: [-0.6, 0, 0.35], elbowL: [-1.5, 0, 0], torso: [0.08, 0.15, 0], head: [-0.05, -0.12, 0], hipL: [-0.2, 0, 0.1], kneeL: [0.25, 0, 0], hipR: [0.15, 0, -0.1], kneeR: [0.1, 0, 0] },
  aim: { shoulderR: [-1.5, 0, 0.02], elbowR: [-0.03, 0, 0], shoulderL: [-1.42, -0.95, 0], elbowL: [-0.5, 0, 0], torso: [0, 0.1, 0], head: [0, -0.1, 0], ...legsWide },
  draw: { shoulderR: [-1.5, 0, 0.02], elbowR: [-0.03, 0, 0], shoulderL: [-1.35, -0.55, 0.1], elbowL: [-1.55, 0, 0], torso: [-0.05, 0.3, 0], head: [0, -0.28, 0], ...legsWide },
  loose: { shoulderR: [-1.5, 0, 0.02], elbowR: [-0.03, 0, 0], shoulderL: [-0.9, 0, 1.0], elbowL: [-0.7, 0, 0], torso: [0, 0.3, 0], head: [0, -0.28, 0], ...legsWide },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.3, 0, -0.2], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [0.2, 0, -0.35], ...legsWide },
  carry: { shoulderR: [-0.35, 0, -0.45], elbowR: [-2.3, 0, 0], shoulderL: [-0.7, 0, 0.35], elbowL: [-1.4, 0, 0], torso: [0.1, -0.2, 0], head: [-0.05, 0.18, 0], hipL: [-0.2, 0, 0.1], kneeL: [0.25, 0, 0], hipR: [0.15, 0, -0.1], kneeR: [0.1, 0, 0] },
  smashW: { shoulderR: [-3.0, 0, -0.1], elbowR: [-0.5, 0, 0], shoulderL: [-2.7, 0, 0.15], elbowL: [-0.5, 0, 0], torso: [-0.25, 0, 0], head: [0.15, 0, 0], hipL: [-0.9, 0, 0.05], kneeL: [1.2, 0, 0], hipR: [0.1, 0, -0.05], kneeR: [0.9, 0, 0] },
  smash: { shoulderR: [-1.35, 0, 0.2], elbowR: [0, 0, 0], shoulderL: [-1.2, -0.3, 0], elbowL: [-0.2, 0, 0], torso: [0.35, 0.1, 0], head: [-0.25, 0, 0], ...legsWide },
  smashEnd: { shoulderR: [-0.75, 0, 0.15], elbowR: [0, 0, 0], shoulderL: [-0.6, -0.3, 0], elbowL: [-0.3, 0, 0], torso: [0.45, 0.1, 0], head: [-0.3, 0, 0], ...legsWide },
  lift: { shoulderL: [-2.9, 0, 0.1], elbowL: [-0.1, 0, 0], shoulderR: [-0.35, 0, -0.45], elbowR: [-2.2, 0, 0], torso: [-0.12, 0, 0], head: [-0.15, 0, 0], ...legsWide },
  hurl1: { shoulderL: [-1.2, 0, -0.05], elbowL: [0, 0, 0], shoulderR: [0.2, 0, -0.5], elbowR: [-1.6, 0, 0], torso: [0.35, 0.2, 0], head: [-0.25, 0, 0], ...legsWide },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  guard: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], ...legsWide },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.35 },
  hurt: { torso: [0.42, 0, 0], head: [0.05, 0, 0], shoulderL: [-0.75, -0.5, 0.1], elbowL: [-1.35, 0, 0], shoulderR: [-0.5, 0, -0.2], elbowR: [-0.5, 0, 0], hipL: [-0.35, 0, 0.08], kneeL: [0.6, 0, 0], hipR: [-0.35, 0, -0.08], kneeR: [0.6, 0, 0], hipsY: -0.2 },
  pecked: { shoulderL: [-2.3, 0, 0.5], elbowL: [-1.2, 0, 0], shoulderR: [-2.3, 0, -0.5], elbowR: [-1.0, 0, 0], head: [0.4, 0, 0], torso: [0.25, 0, 0], ...legsWide },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  flail: { shoulderL: [-2.4, 0, 0.6], shoulderR: [-2.4, 0, -0.6], hipL: [-0.7, 0, 0.3], hipR: [-0.4, 0, -0.3], kneeL: [0.6, 0, 0], kneeR: [0.6, 0, 0], head: [-0.4, 0, 0], torso: [-0.2, 0, 0] },
  champ: { shoulderR: [-0.3, 0, -0.6], elbowR: [-2.3, 0, 0], shoulderL: [-0.2, 0, 2.6], elbowL: [-0.3, 0, 0], head: [-0.15, 0, 0], torso: [-0.05, 0, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
const track = (list) => list.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
const TR = track([[0, P.bowRest], [0.85, P.bowRest], [1.1, P.aim], [1.55, P.draw], [1.85, P.draw], [1.9, P.loose], [2.3, P.loose], [2.7, P.bowRest], [4.3, P.bowRest], [4.6, P.guard],
  ...HAMMERS.flatMap((h) => [[h + 0.02, P.guard], [h + 0.12, P.blown], [h + 0.55, P.blown], [h + 0.85, P.hurt]]), [5.6, P.hurt], [6.0, P.bowRest],
  ...FIRES.flatMap(([a, b]) => [[a - 0.45, P.bowRest], [a - 0.2, P.castW], [a - 0.08, P.castW], [a + 0.04, P.cast], [b, P.cast], [b + 0.35, P.bowRest]]),
  ...BITES.flatMap(([, b]) => [[b - 0.05, P.bowRest], [b + 0.1, P.flail], [b + 0.35, P.flail], [b + 0.55, P.bowRest]]),
  [11.0, P.aim], [11.2, P.draw], [11.35, P.draw], [11.4, P.loose], [11.7, P.loose], [12.1, 'alert'], [13.2, P.hurt], [13.5, P.bowRest],
  [17.2, P.bowRest], [17.4, P.aim], [17.7, P.draw], [17.85, P.draw], [17.9, P.loose], [18.3, P.loose], [18.7, P.bowRest], [19.3, 'alert'], [21.6, P.hurt], [22.15, P.hurt], [22.6, P.charge], [24.4, P.charge], [24.62, P.hurl], [25.1, P.hurl], [25.7, P.bowRest], [26.9, 'armsCrossed'], [27.3, 'shocked'], [28.5, 'shocked'],
  [29.85, P.aim], [30.02, P.draw], [30.15, P.draw], [30.2, P.loose], [30.6, P.loose], [31.0, 'alert'], [33.2, P.hurt], [35.4, P.bowRest], [36.7, P.bowRest], [37.2, P.hurt], [38.4, P.hurt], [38.8, 'shocked'], [39.35, 'shocked'], [39.5, P.guard], [39.56, P.guard], [39.7, P.flail], [T.koFall, P.lying], [60, P.lying]]);
const TY = track([[0, P.carry], [T.crit1, P.carry], [2.2, P.blown], [2.5, P.blown], [2.85, P.carry],
  ...HAMMERS.flatMap((h) => [[h - 0.65, P.carry], [h - 0.38, P.smashW], [h - 0.12, P.smashW], [h, P.smash], [h + 0.12, P.smashEnd], [h + 0.4, P.smashEnd], [h + 0.75, P.carry]]),
  ...ROCKS.flatMap(([a]) => [[a - 0.55, P.carry], [a - 0.3, P.lift], [a - 0.06, P.lift], [a + 0.06, P.hurl1], [a + 0.35, P.hurl1], [a + 0.65, P.carry]]),
  ...DIVES.flatMap(([, b]) => [[b - 0.15, P.carry], [b, P.pecked], [b + 0.35, P.pecked], [b + 0.55, P.carry]]),
  [6.6, P.carry], [6.75, P.guard], [7.2, P.guard], [7.45, P.carry], [14.25, 'alert'], [14.42, P.blown], [14.85, P.blown], [24.2, P.carry], [24.6, P.guard], [27.0, P.guard], [27.45, P.guard], [27.9, P.carry],
  [34.2, P.carry], [34.32, P.guard], [34.8, P.guard], [35.1, P.carry], [36.6, P.hurt], [36.95, P.hurt], [37.4, P.charge], [39.05, P.charge], [39.27, P.hurl], [39.8, P.hurl], [40.4, P.carry], [T.win - 0.1, P.carry], [T.win + 0.2, P.champ], [60, P.champ]]);

const HITCOL = { weapon: 0xffe14a, fire: 0xff8a2a, pet: 0xffd0a0, earth: 0xd89a50, crit: 0xffd84a, ult: 0xffa040 };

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
function hpPanel(hud, { x, y, name, color, icons, flip, badge }) {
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
      if (badge) { g.font = `bold 26px ${THAI_FONT}`; g.textAlign = 'center'; g.fillStyle = '#8fe8ff'; g.fillText(badge, 205, 40); }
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
    const you = createViewer({ name: '@อังซีน' }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      bow: F.bowKit(red, 'R'), eagle: F.eagleKit(scene, { size: 1.0 }), auraR: F.createAura(scene, red, { seed: 8 }),
      ham: F.hammerKit(you, 'R'), wolf: F.wolfKit(you, { pos: [2.4, 0, -1.9] }), auraY: F.createAura(scene, you, { seed: 4 }), rocks: F.rockRing(scene, you),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.wolf.group);                                                                 // the wolf runs around on its own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 380), trail: F.createParticles(scene, 90), splash: F.createParticles(scene, 170), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), pull: F.createParticles(scene, 150), fire: F.createParticles(scene, 160), conf: F.createParticles(scene, 150, { soft: true }) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const arrow = F.arrowMesh(); arrow.scale.setScalar(1.2); scene.add(arrow);
    const rock = F.boulder({ radius: 0.75, seed: 7 }); scene.add(rock);
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x7d5f4c, roughness: 0.95 });
    const debris = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.6, 0.3 + r() * 0.45, 0.35 + r() * 0.6, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crackTex = crackTexture();
    const cracks = [6, -6.5].map((z) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, opacity: 0 })); c.rotation.x = -Math.PI / 2; c.position.set(0, ARENA_TOP + 0.02, z); c.renderOrder = 2; scene.add(c); return c; });
    // the two ultimates (same move, different element) and the explosion shell
    const ball = F.fireball({ radius: 0.6 }); scene.add(ball.group);
    const big = new THREE.Group(); big.add(F.boulder({ radius: 0.62, seed: 21 }), F.glowSprite(0xff9a30, 2.4)); scene.add(big);
    const bombLight = new THREE.PointLight(0xff8a30, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🧑', '🔥', '🏹', '🦅', '💣'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'อังซีน', color: '#22d3ff', icons: ['🧑', '🪨', '🔨', '🐺', '💣'], flip: true, badge: 'โบนัสตีแรง +14%' });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 128], fire: ['#ffb05a', 128], pet: ['#ffd08a', 112], earth: ['#ffd9a0', 128], crit: ['#ffe14a', 160], ult: ['#ffc060', 200] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => { const [color, size] = style[kind]; return { t, who, kind, i, item: hud.add(textCanvas(`${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) }; });
    const bigT = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const crits = [T.crit1, T.crit2, T.crit3, T.crit4].map((t) => ({ t, item: bigT('คริติคอล!', { size: 160, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 }) }));
    const ultR = bigT('💣 ระเบิดพลังไฟ!', { size: 120, color: '#ffb04a', stroke: '#4a0c00', strokeWidth: 22, y: 470 });
    const ultY = bigT('💣 ระเบิดพลังดิน!', { size: 120, color: '#ffdca0', stroke: '#3a1c04', strokeWidth: 22, y: 470 });
    const alive = bigT('ยังไม่ล้ม!', { size: 150, color: '#8fe8ff', stroke: '#04141c', strokeWidth: 24, y: 470 });
    const hp25 = bigT('HP 25', { size: 200, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const ko = bigT('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = bigT('อังซีนชนะ!', { size: 170, color: '#8fe8ff', stroke: '#04141c', strokeWidth: 26, y: 1510 });
    const first = bigT('👑 คนดูคนแรกที่ล้มเรด', { size: 74, color: '#ffe27a', stroke: '#1a0a00', strokeWidth: 12, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 26, radius: 34, y: 400 });
    const cta1 = bigT('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = bigT('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = bigT('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = bigT('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = bigT('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, arrow, rock, debris, cracks, ball, big, bombLight, shell, wave, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, crits, ultR, ultY, alive, hp25, ko, winT, first, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && t >= te && t < te + 0.6 && kind !== 'ult' ? (Math.abs(amt) < 8 ? 0.7 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');
    const HALF = 3.1, FLAT = 0.68;

    // ================= Red =================
    let rz = kn(t, RED_Z) - kR * 0.5, ry = 0, rth = 0;
    const upR = prog(T.chargeR, 22.9) * (1 - prog(24.95, 25.5, (x) => x * x)); ry += upR * (2.6 + Math.sin(t * 5) * 0.12);
    if (t >= T.boomY && !ending) {                                                                 // KO: blown backwards onto his back (head toward -z)
      const k = prog(T.boomY, T.koFall, lin); rth = Math.PI / 2 * k * (2 - k); const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 3.0, cz = -6.5 - k * 3.6;
      ry = cy - HALF * Math.cos(rth); rz = cz + HALF * Math.sin(rth);
      if (t > T.koFall && t < T.koFall + 0.3) ry += Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35;
    }
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP + ry * (ending ? 0 : 1), ending ? 9.8 : rz); red.root.rotation.set(ending ? 0 : -rth, ending ? Math.PI : 0, 0);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.1 }), running(RUN_R) * 0.85);
    if (ending) pR = P.rubHead;
    const tired = t > 32.2 && t < T.boomY ? 1 : 0;
    pR = A.addPose(rth < 0.05 ? A.addPose(pR, A.idle(t * (1 + tired * 0.8) + 1.3, 0.7 + tired * 0.8)) : pR, { torso: [-0.35 * kR, 0.25 * kR, 0], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'sad' : t < 1.9 ? 'determined' : t < 3.2 ? 'smirk' : t < 5.9 ? 'scared' : t < 7.2 ? 'angry' : t < 8.9 ? 'smirk' : t < 10.95 ? 'surprised' : t < 11.8 ? 'determined' : t < 13.4 ? 'scared' : t < 15.6 ? 'angry' : t < 17 ? 'surprised' : t < 18.8 ? 'smirk' : t < 22.1 ? 'scared' : t < 25.3 ? 'angry' : t < T.reveal ? 'smirk' : t < 29.8 ? 'surprised' : t < 30.6 ? 'determined' : t < 33.4 ? 'scared' : t < 36.7 ? 'angry' : t < T.koFall ? 'scared' : 'sad', t > T.koFall && !ending ? true : A.isBlinking(t, 2));
    const drawK = ARROWS.reduce((s, [a]) => s + prog(a - 0.42, a - 0.08) * (t < a ? 1 : 0), 0), nock = ARROWS.some(([a]) => t > a - 0.8 && t < a);
    kit.bow.set(1, { draw: drawK, arrow: nock });
    kit.auraR.update(t, { fire: ending ? 0.25 : rth > 0.05 ? 0 : 0.4 + 0.6 * Math.max(...FIRES.map(([a, b]) => win(a - 0.3, b)), win(T.chargeR, T.boomR)) });

    // ================= the viewer =================
    let yy = hopY(HOPS_Y), yz = kn(t, YOU_Z, inOut);
    const upY = prog(T.chargeY, 37.7) * (1 - prog(39.7, 40.3, (x) => x * x)); yy += upY * (2.6 + Math.sin(t * 5) * 0.12);
    if (ending) { yy = 0; yz = 9.8; }
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + yy + (t > T.win && !ending ? Math.abs(Math.sin((t - T.win) * 5)) * 0.5 * (1 - prog(43.2, 44)) : 0), yz + kY * 0.5); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y) * 0.7);
    pY = A.addPose(A.addPose(pY, A.idle(t, 0.7)), { torso: [-0.35 * kY, -0.25 * kY, 0], head: [-0.4 * kY, 0, -0.15 * kY] });
    you.setPose(pY);
    you.setExpression(ending ? 'happy' : t < 2.1 ? 'determined' : t < 3 ? 'surprised' : t < 5.9 ? 'angry' : t < 8.5 ? 'scared' : t < 11.5 ? 'angry' : t < 13.2 ? 'angry' : t < 15.5 ? 'surprised' : t < 20.6 ? 'angry' : t < 22.3 ? 'determined' : t < 26 ? 'scared' : t < 32.6 ? 'angry' : t < 34.2 ? 'happy' : t < 36.7 ? 'scared' : t < 40.0 ? 'angry' : 'happy', A.isBlinking(t));
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + 5.4, you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    kit.ham.set(1);
    you.tag.visible = !ending && (t < 1.0 || (t > 5.9 && t < 7.0) || (t > 33.5 && t < 34.9) || t > T.win); you.tag.scale.copy(S.tagBase).multiplyScalar(0.62);
    kit.auraY.update(t, { earth: ending ? 0.2 : 0.4 + 0.6 * Math.max(...ROCKS.map(([a, b]) => win(a - 0.5, b)), win(T.chargeY, T.boomY)) });
    kit.rocks.set(t >= T.you ? 0 : 1, t);

    // ================= wolf (runs over, bites Red) and eagle (dives on the viewer) =================
    const wh = [-2.4, yz + 1.2]; let wx = wh[0], wz = wh[1], wy = 0, run = running(RUN_Y), howl = 0;
    for (const [a, b, c] of BITES) if (t > a && t < c) { const k = t < b ? prog(a, b, (x) => x * x * 0.4 + x * 0.6) : 1 - prog(b + 0.25, c); wx = A.lerp(wh[0], -0.9, k); wz = A.lerp(wh[1], rz + 2.5, k); wy = t > b - 0.24 && t < b + 0.2 ? Math.sin(Math.PI * (t - b + 0.24) / 0.44) * 1.6 : 0; run = 1; }
    const back = BITES.some(([, b, c]) => t > b + 0.25 && t < c);
    if (t > T.win && !ending) { wx = -2.6; wz = yz - 0.4; howl = win(T.win + 0.5, T.win + 2.6, 0.4); }
    if (ending) { wx = -3.1; wz = 5.2; run = 0; }
    kit.wolf.group.position.set(wx, ARENA_TOP + wy, wz); kit.wolf.group.rotation.set(0, back ? 0 : Math.PI, 0); kit.wolf.set(t >= T.you ? 0 : 1, t, { run, howl });
    const eh = new V3(-1.9, ARENA_TOP + 7.4 + Math.sin(t * 2.2) * 0.25, Math.min(rz, -5) - 1.0), ep = eh.clone(); let ex = 0, eyaw = 0, tuck = 0, flap = 0.8;
    for (const [a, b, c] of DIVES) if (t > a && t < c) {
      const tgt = new V3(-0.5, ARENA_TOP + 5.7, yz - 2.1);
      if (t < b) { const k = prog(a, b, (x) => x * x * 0.5 + x * 0.5); ep.lerpVectors(eh, tgt, k); ep.y += Math.sin(Math.PI * k) * 2.6; ex = -0.4 + k * 1.1; tuck = Math.sin(Math.PI * Math.min(1, k * 1.15)); flap = 1 - tuck * 0.8; }
      else { const k = prog(b + 0.15, c); ep.lerpVectors(tgt, eh, k); ep.y += Math.sin(Math.PI * k) * 3.0; eyaw = Math.PI * prog(b + 0.1, b + 0.3) * (1 - prog(c - 0.2, c)); flap = 1; }
    }
    if (t > T.boomY && !ending) { const k = prog(T.boomY, T.boomY + 1.4); ep.set(eh.x - k * 1, eh.y + k * 9, eh.z - k * 5); eyaw = Math.PI * k; }   // blown away
    if (ending) { ep.set(3.0, ARENA_TOP + 7.6 + Math.sin(t * 2.2) * 0.2, 9.6); eyaw = Math.PI; }
    kit.eagle.group.position.copy(ep); kit.eagle.group.rotation.set(ex, eyaw, Math.sin(t * 1.4) * 0.06, 'YXZ'); kit.eagle.set(1, t, { flap, tuck });

    // ================= arrows, thrown rocks, fire =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), bowP = F.handOf(red, 'R').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = new V3(0, ARENA_TOP + (rth > 0.05 ? ry + 1 : ry + 3.6), rz + 0.5), chY = new V3(0, you.root.position.y + 3.7, yz - 0.5);
    const ar = ARROWS.find(([a, b]) => t >= a && t < b + 0.35); S.arrow.visible = !!ar;
    if (ar) { const k = Math.min(1, (t - ar[0]) / (ar[1] - ar[0])); S.arrow.position.lerpVectors(bowP, chY, k); S.arrow.position.y += Math.sin(Math.PI * k) * 0.35; S.arrow.lookAt(chY.x, chY.y, chY.z + 4); S.arrow.rotation.z = t * 14 * (k < 1 ? 1 : 0); }
    for (let i = 0; i < fx.trail.count; i++) {                                                     // light streak behind the arrow
      const k = ar ? (t - ar[0]) / (ar[1] - ar[0]) : 2, u = i / fx.trail.count, at = k - u * 0.7; if (!ar || at < 0 || k > 1.5) { fx.trail.hide(i); continue; }
      const kk = Math.min(1, at); col.set(i % 3 ? 0xffc060 : 0xffffff); fx.trail.set(i, A.lerp(bowP.x, chY.x, kk), A.lerp(bowP.y, chY.y, kk) + Math.sin(Math.PI * kk) * 0.35, A.lerp(bowP.z, chY.z, kk), 0.42 * (1 - u), (1 - u) * 0.8 * (k > 1 ? Math.max(0, 1 - (k - 1) * 2) : 1), col);
    }
    fx.trail.commit();
    const rk = ROCKS.find(([a, b]) => t > a - 0.45 && t < b); S.rock.visible = !!rk;
    if (rk) { const g = A.ease.back(A.clamp01((t - rk[0] + 0.45) / 0.3)), k = A.clamp01((t - rk[0]) / (rk[1] - rk[0])); S.rock.scale.setScalar(Math.max(1e-3, g * 1.25)); const from = new V3(hY.x, hY.y + 1.1, hY.z); S.rock.position.lerpVectors(from, chR, k); S.rock.position.y += Math.sin(Math.PI * k) * 1.6; S.rock.rotation.set(t * 8, t * 5, 0); }
    const FI = [0xfff0b0, 0xff9a20, 0xff3a10], st = FIRES.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.3 * (0.3 + u) * sc; col.set(FI[u < 0.25 && p2 < 0.6 ? 0 : p2 < 0.55 ? 1 : 2]);
      fx.stream.set(i, A.lerp(hR.x, chY.x, u) + wob, A.lerp(hR.y, chY.y, u) + Math.sin(Math.PI * u) * 0.5 + Math.cos(t * 17 + p2 * 30) * 0.3 * (0.3 + u) * sc + u * p1 * 0.5, A.lerp(hR.z, chY.z, u), (0.5 + p1 * 0.6) * sc * (0.5 + u * 0.8), sc > 1.5 ? 0.42 : 0.6, col);
    }
    fx.stream.commit();
    // splash at each hit
    const ev = EVENTS.filter(([te]) => te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && (ev[3] === 'crit' || ev[3] === 'ult') ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();

    // ================= the two ultimates =================
    const isY = t > 33, U = isY ? { c: T.chargeY, th: T.throwY, b: T.boomY, f: you, to: -6.5, m: S.big, col: 0xffc070 } : { c: T.chargeR, th: T.throwR, b: T.boomR, f: red, to: 6, m: S.ball.group, col: 0xff8a2a };
    const grow = prog(U.c + 0.1, U.th - 0.25, A.ease.out), fly = prog(U.th, U.b, (x) => x * x), top = new V3(0, U.f.root.position.y + 9.2, U.f.root.position.z + (isY ? -0.4 : 0.4)), hitP = new V3(0, ARENA_TOP + 3, U.to);
    const on = t > U.c + 0.1 && t < U.b; S.big.visible = on && isY; S.ball.group.visible = on && !isY; S.ball.spin(t);
    U.m.scale.setScalar(Math.max(1e-3, grow * (isY ? 3.4 : 3.1) * (1 + Math.sin(t * 24) * 0.03))); U.m.position.lerpVectors(top, hitP, fly); if (isY) U.m.rotation.set(t * 0.9 + fly * 5, t * 0.6, 0);
    const ba = t - U.b, boom = ba > 0 && ba < 1.4;
    S.bombLight.color.set(U.col); S.bombLight.position.copy(U.m.position); S.bombLight.position.x -= 2.5; S.bombLight.intensity = on ? grow * 26 : boom ? 120 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(U.c, U.th, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? U.col : 0xffffff); fx.pull.set(i, U.m.position.x + Math.cos(a) * rr, U.m.position.y + y, U.m.position.z + Math.sin(a) * rr, 0.3, k * u, col);
    }
    fx.pull.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.material.color.set(U.col); S.shell.position.copy(hitP); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, U.to); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.cracks.forEach((c, i) => { const b = t - (i ? T.boomY : T.boomR); c.material.opacity = b > 0 && !ending ? Math.min(1, b * 8) : 0; });
    S.debris.forEach(({ m, v, spin }) => { const o = ba > 0 && ba < 1.9; m.visible = o; if (!o) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, U.to + v[2] * ba * 0.6); m.scale.setScalar(isY ? 1.5 : 1); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    // embers after the fire bomb; smoke hides the viewer, then parts for the reveal
    const fb = t - T.boomR;
    for (let i = 0; i < fx.fire.count; i++) {
      if (fb < 0 || fb > 3) { fx.fire.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.fire[i], u = (fb * (0.5 + p1 * 0.5) + p0) % 1, a = p2 * 6.28 + t * 0.4, rr = 1.5 + p3 * 4;
      col.set(p1 < 0.4 ? 0xffc050 : 0xff5a18); fx.fire.set(i, Math.cos(a) * rr, ARENA_TOP + u * 6, 6 + Math.sin(a) * rr, 0.7 * (1 - u) + 0.1, 0.8 * Math.sin(Math.PI * u) * (1 - fb / 3), col);
    }
    fx.fire.commit();
    const smk = t < 33 ? prog(T.boomR + 0.05, T.boomR + 0.5) * (1 - prog(T.reveal - 0.15, T.reveal + 0.9)) : 0.55 * prog(T.boomY + 0.05, T.boomY + 0.3) * (1 - prog(40.2, 41.2));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], t0 = isY ? T.boomY : T.boomR, open = isY ? prog(t0, t0 + 1.2) * 0.6 : prog(T.reveal - 0.4, T.reveal + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(t0, t0 + 1.1, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.62, 0.52, 0.46); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, (isY ? -6.5 : 7.6) + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    // dust: hammer blows and falls
    const dusts = [...HAMMERS.map((h) => [h + 0.05, 0, -6]), ...ROCKS.map(([, b]) => [b, 0, rz]), [T.koFall, 0, -10]].sort((a, b) => a[0] - b[0]).filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.6) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.6), col);
    }
    fx.dust.commit();
    // confetti for the winner
    const ck = win(T.win, T.end, 0.3), CC = [0x22d3ff, 0xffd84a, 0xff6a9a, 0x8dff9a, 0xffffff];
    for (let i = 0; i < fx.conf.count; i++) {
      if (ck < 0.01) { fx.conf.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.conf[i], u = ((t - T.win) * (0.22 + p1 * 0.16) + p0) % 1; col.set(CC[i % 5]);
      fx.conf.set(i, (p2 - 0.5) * 11 + Math.sin(t * 3 + p3 * 9) * 0.5, ARENA_TOP + 11 * (1 - u), 6 + (p3 - 0.5) * 7, 0.2 + p1 * 0.14, ck * 0.95, col);
    }
    fx.conf.commit();

    // ================= bursts, KO stars =================
    const bA = [[4.65, 'red', 0xffc040, 1.0], [12.35, 'red', 0x8a6020, 0.7], [14.4, 'you', 0xff7a20, 0.8], [19.85, 'red', 0x9a6a20, 0.8], [T.boomR, 'you', 0xff7a2a, 2.0], [31.7, 'red', 0xb07a20, 0.9], [T.boomY, 'red', 0xffb050, 2.2], [T.win, 'you', 0x22d3ff, 1.1]].filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, new V3(0, ARENA_TOP, bA && bA[1] === 'red' ? (bA[0] === T.boomY ? -6.5 : rz) : yz), bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    const bB = [[2.1, 'you', 0x9a7a20, 0.7], [6.75, 'you', 0x8a3a10, 0.6], [7.85, 'you', 0x6a5030, 0.4], [9.4, 'red', 0x7a5020, 0.6], [10.4, 'red', 0x6a5030, 0.4], [11.6, 'you', 0x6a5a20, 0.4], [15.95, 'red', 0x7a5020, 0.6], [18.1, 'you', 0x6a5a20, 0.4], [28.7, 'red', 0x7a5020, 0.6], [30.4, 'you', 0x6a5a20, 0.4], [34.3, 'you', 0x8a3a10, 0.6], [35.5, 'you', 0x9a7a20, 0.7]].filter(([b]) => b <= t).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, new V3(0, ARENA_TOP, bB && bB[1] === 'red' ? rz : yz), bB ? bB[2] : 0xffffff, bB ? bB[3] : 1);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, rz - 5.4 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k));
    // [end time, from [pos, look, fov], to [pos, look, fov], easing]
    const CAMS = [
      [0.95, [[-5.0, 8.6, 20], [0.5, 3, 0], 50], [[-5.4, 7, 17], [0.5, 3, -2], 48]],
      [1.93, [[-4.6, 4.6, 6.5], [0, 3.7, -6], 48], [[-3.6, 4.4, 4.8], [0, 3.9, -6], 45]],
      [2.9, [[-7.0, 4.4, -4.2], [0, 3.8, 5.6], 48], [[-6.2, 4.2, -3.2], [0, 3.9, 6], 46]],
      [4.2, [[-12.6, 2.4, 3.2], [0, 3.6, 3.4], 57], [[-12.4, 2.6, -1.0], [0, 4.2, -1.8], 57]],
      [5.9, [[-12.2, 2.8, -1.8], [0, 3.8, -3.8], 64], [[-12.6, 3.2, -2.4], [0, 3.4, -5.4], 60], A.ease.out],
      [7.0, [[-5.2, 6.8, 16], [0.8, 3.4, -3], 48], [[-5.4, 5.8, 14.6], [0.6, 3.6, -2], 46]],
      [8.4, [[-10.6, 3.4, -4.4], [0, 5.2, 4.0], 56], [[-8.8, 3.6, -3.2], [0, 4.8, 5.0], 52]],
      [9.46, [[-6.2, 6.8, -15.5], [0.3, 3.4, 2], 48], [[-6.0, 6.0, -14.4], [0.2, 3.4, 1], 47]],
      [10.95, [[-12.0, 3.6, 3.6], [0, 3.6, -3.4], 56], [[-11.0, 3.2, 2.0], [0, 3.5, -4.6], 53]],
      [11.62, [[-5.4, 5.6, -14.4], [0.2, 3.6, 3], 47], [[-5.4, 5.4, -14.0], [0.1, 3.6, 3], 45]],
      [13.0, [[-12.8, 2.2, 0.6], [0, 3.9, -1.6], 64], [[-12.6, 2.8, -2.4], [0, 3.6, -4.8], 60], A.ease.out],
      [15.45, [[-10.4, 3.2, -4.4], [0, 4.2, 4.6], 54], [[-8.6, 3.6, -3.2], [0, 4.8, 5.2], 52]],
      [17.0, [[-12.0, 3.6, 3.6], [0, 3.6, -3.4], 56], [[-11.0, 3.2, 2.0], [0, 3.5, -4.6], 53]],
      [18.0, [[-4.4, 4.6, 6.0], [0, 3.8, -6], 47], [[-3.6, 4.4, 5.0], [0, 3.9, -6], 45]],
      [18.45, [[-6.0, 4.4, -1.0], [0, 3.8, 6], 47], [[-5.6, 4.2, -0.6], [0, 3.8, 6], 46]],
      [20.6, [[-12.6, 5.0, 4.0], [0, 3.8, 1.0], 62], [[-12.6, 3.4, -2.8], [0, 3.6, -5.0], 60]],
      [22.2, [[-5.6, 4.4, 3.2], [0, 3.6, -8], 47], [[-4.6, 4.2, 3.0], [0, 3.8, -6.6], 45]],
      [24.5, [[-6.5, 1.4, 4.4], [0, 6.0, -5.6], 53], [[-7.5, 1.0, 6.2], [0, 8.2, -5.6], 57]],
      [26.1, [[-6.6, 10.5, -19], [0, 4.4, 2], 50], [[-6.4, 8.6, -16.5], [0, 3.2, 4], 46], A.ease.out],
      [28.15, [[-3.8, 3.0, -3.4], [0, 4.0, 7.8], 47], [[-2.8, 3.4, -1.0], [0, 4.4, 8.0], 43]],
      [29.8, [[-12.0, 3.6, 3.6], [0, 3.6, -3.4], 56], [[-11.0, 3.2, 2.0], [0, 3.5, -4.6], 53]],
      [30.55, [[-5.4, 5.6, -14.4], [0.2, 3.6, 3], 47], [[-5.4, 5.2, -14.0], [0.1, 3.7, 3], 45]],
      [32.25, [[-12.8, 1.8, 3.2], [0, 3.9, 0.8], 64], [[-12.6, 2.6, -2.8], [0, 3.6, -5.2], 60]],
      [33.45, [[-6.0, 4.4, 1.8], [0, 3.8, -9.2], 47], [[-5.0, 4.2, 0.6], [0, 4.0, -9.2], 45]],
      [34.7, [[-5.2, 6.4, 16], [0.7, 3.5, -3], 48], [[-5.4, 5.6, 14.8], [0.5, 3.6, -2], 46]],
      [36.75, [[-10.6, 3.4, -4.2], [0, 5.2, 4.4], 55], [[-7.4, 3.9, -2.8], [0, 4.6, 5.6], 49]],
      [39.2, [[-6.5, 1.4, -4.4], [0, 6.0, 5.6], 53], [[-7.5, 1.0, -6.2], [0, 8.2, 5.6], 57]],
      [40.45, [[-6.6, 10.5, 19], [0, 4.4, -3], 50], [[-7.4, 7.6, 12], [0, 3.0, -7], 47], A.ease.out],
      [T.win - 0.05, [[-9.6, 5.6, -2.4], [0, 1.6, -10.4], 56], [[-8.8, 6.0, -3.4], [0, 1.5, -10.6], 53]],
      [T.end, [[-5.8, 2.0, -5.4], [-0.6, 5.0, 6], 56], [[-3.6, 2.8, -4.4], [-0.6, 5.1, 6], 54]],
    ];
    let cam;
    if (!ending) { const i = CAMS.findIndex(([e]) => t < e), [e, a, b, es] = CAMS[i], k = prog(i ? CAMS[i - 1][0] : 0, e, es || lin); cam = { pos: c3(a[0], b[0], k), look: c3(a[1], b[1], k), fov: A.lerp(a[2], b[2], k) }; }
    else cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.28, -amt * 0.011), 0.4) : 0), 0) + shakeAt(T.boomR, 0.6, 1.0) + shakeAt(T.boomY, 0.7, 1.0) + shakeAt(T.koFall, 0.2) + (win(T.chargeR, T.throwR, 0.5) + win(T.chargeY, T.throwY, 0.5)) * 0.05;
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, hp[who] + amt); tr[who] = Math.max(next, A.lerp(hp[who], next, prog(te + 0.3, te + 0.75)));
      hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1), blink = Math.sin(t * 9) > 0 ? 1 : 0;
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: hp.red < 50 ? blink : 0, used: t > T.throwR }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: hp.you < 50 ? blink : 0, used: t > T.throwY }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'ult' || n.kind === 'crit' ? 1.3 : 0.95;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + 5.6, n.who === 'red' ? rz : yz).project(camera);
      const side = n.who === 'red' ? -1 : 1, seen = v.z < 1 && Math.abs(v.x) < 1.15;
      const x = seen ? Math.min(880, Math.max(200, (v.x * 0.5 + 0.5) * 1080 + side * 70)) : 540 + side * 270, y = (seen ? Math.min(1240, Math.max(640, (v.y * 0.5 + 0.5) * 1920)) : 1240) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    const fl = (t0, amp, d) => (t >= t0 ? amp * (1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(0, fl(T.crit2, 0.4, 0.14), fl(T.crit3, 0.25, 0.12), fl(T.boomR, 0.9, 0.3), fl(31.7, 0.25, 0.12), fl(T.boomY, 0.95, 0.35)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    H.crits.forEach(({ t: c, item }, i) => pop(item, c + 0.03, c + 0.95, { rot: i % 2 ? 0.06 : -0.06 }));
    pop(H.ultR, 23.6, 24.85, { rot: 0.04 }); pop(H.alive, T.reveal + 0.2, 28.1, { rot: -0.05 }); pop(H.ultY, 38.5, 39.5, { rot: -0.04 });
    pop(H.hp25, T.hp25, 33.3); H.hp25.set({ scale: H.hp25.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko, T.win - 0.2, { rot: -0.06 });
    pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.first, T.first, T.end - 0.3);
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
