// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed b02f279c...), only timed here.
// Red (z < 0, left on screen): human + time stop + sword + chicken + chair.  Viewer "นโม" (z > 0, right): robot + ice + flame sword + eagle.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 57.1;
export const T = {
  stop: 1.2, peck: 7.45, resume: 9.0, flame: 10.05, eagle1: 14.84, crit1: 18.18, crit2: 20.0,
  lift: 25.2, throwC: 26.0, chair: 26.4, wake: 29.7, hp18: 37.77, hp1: 40.7, swoop: 42.5, ko: 43.35, koFall: 44.05,
  win: 44.5, card: 47.1, unused: 47.95, end: 49.5, you: 52.6, follow: 53.95, make: 55.03,
};
const MAX = { red: 200, you: 250 };
const ROUND_AT = [0.2, 4.7, 8.35, 11.0, 15.85, 17.2, 21.95, 24.6, 29.95, 32.2, 34.85, 38.45];
// [time, who gets it, amount, kind] in the exact order of the log
export const EVENTS = [
  [5.05, 'you', -8, 'time'], [7.45, 'you', -2, 'pet'],
  [8.75, 'you', -8, 'weapon'], [10.05, 'red', -18, 'flame'],
  [11.35, 'you', -8, 'time'], [11.8, 'you', -4, 'pet'], [12.55, 'red', -18, 'ice'], [14.84, 'red', -15, 'crit'],
  [16.2, 'you', -9, 'weapon'], [16.7, 'red', -20, 'flame'],
  [18.18, 'you', -18, 'crit'], [18.85, 'you', -3, 'pet'], [20.0, 'red', -25, 'crit'], [21.35, 'red', -9, 'pet'],
  [22.35, 'you', -7, 'weapon'], [22.85, 'red', -17, 'flame'],
  [26.4, 'you', -15, 'ult'],
  [30.6, 'you', -9, 'weapon'], [31.3, 'red', -17, 'flame'],
  [32.5, 'you', -9, 'time'], [32.8, 'you', -3, 'pet'], [33.3, 'red', -18, 'ice'], [34.2, 'red', -9, 'pet'],
  [35.2, 'you', -9, 'weapon'], [35.7, 'red', -16, 'flame'],
  [38.8, 'you', -9, 'time'], [39.15, 'you', -2, 'pet'], [39.95, 'red', -17, 'ice'], [43.35, 'red', -9, 'pet'],
];

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -7.5], [8.35, -7.5], [8.7, -0.7], [10.05, -0.7], [10.5, -6], [14.84, -6], [15.15, -7.6], [15.7, -6], [15.85, -6], [16.15, -2], [16.7, -2], [17.1, -6], [20.0, -6], [20.5, -8.8], [21.3, -8.2], [22.0, -6], [22.3, -2], [22.85, -2], [23.3, -5], [30.2, -5], [30.55, 1.1], [31.3, 1.1], [31.75, -5], [34.85, -5], [35.15, -2], [35.7, -2], [36.15, -5], [60, -5]];
const YOU_Z = [[0, 9], [0.35, 9], [T.stop, 3.2], [T.resume + 1.35, 3.2], [T.resume + 1.8, 6], [15.85, 6], [16.15, 2], [16.75, 2], [17.1, 6], [18.18, 6], [18.45, 7.4], [19.1, 6], [22.0, 6], [22.3, 2], [23.6, 2], [24.1, 5], [34.85, 5], [35.15, 2], [36.0, 2], [36.35, 5], [60, 5]];
const RUN_R = [[8.35, 8.7], [15.85, 16.15], [22.0, 22.3], [30.2, 30.55], [34.85, 35.15]], RUN_Y = [[0.35, T.stop + 9], [15.85, 16.15], [22.0, 22.3], [34.85, 35.15]];
const HOPS_R = [[10.05, 10.5, 1.5], [14.84, 15.15, 0.7], [16.7, 17.1, 1.4], [20.0, 20.5, 1.9], [22.85, 23.3, 1.2], [31.3, 31.75, 1.7], [35.7, 36.15, 1.3]], HOPS_Y = [[10.35, 10.8, 1.3], [16.75, 17.1, 1.2], [23.6, 24.1, 1.2], [36.0, 36.35, 1.1]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  ready: { torso: [0.1, -0.3, 0], head: [-0.05, 0.28, 0], shoulderR: [-0.95, 0, -0.2], elbowR: [-0.65, 0, 0], shoulderL: [-0.9, 0, 0.3], elbowL: [-1.5, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.18 },
  wind: { shoulderR: [-2.6, 0, -0.45], elbowR: [-0.35, 0, 0], torso: [-0.12, -0.4, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strikeR: { shoulderR: [-0.95, 0, 0.1], elbowR: [-0.05, 0, 0], torso: [0.32, -0.15, 0], head: [-0.2, -0.45, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  strike: { shoulderR: [-0.75, 0, 0.35], elbowR: [-0.05, 0, 0], torso: [0.38, 0.5, 0], head: [-0.2, 0.15, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.5, 0, -0.3], elbowR: [-0.5, 0, 0], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [-0.4, 0, -0.45], elbowR: [-0.5, 0, 0], ...legsWide },
  stopTime: { shoulderL: [-1.55, 0, 0.1], elbowL: [0, 0, 0], shoulderR: [-0.6, 0, -0.9], elbowR: [-0.4, 0, 0], torso: [-0.06, 0.12, 0], head: [-0.08, -0.05, 0], ...legsWide },
  laugh: { shoulderL: [-0.9, 0, 0.5], elbowL: [-1.7, 0, 0], shoulderR: [-0.5, 0, -0.4], elbowR: [-0.6, 0, 0], head: [-0.3, 0, 0], torso: [-0.12, 0, 0] },
  shrug: { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.1, 0, 0.12] },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.25 },
  tired: { torso: [0.5, 0, 0], head: [-0.15, 0, 0], shoulderL: [-0.7, 0, 0.1], elbowL: [-0.4, 0, 0], shoulderR: [-0.75, 0, -0.2], elbowR: [-0.3, 0, 0], hipL: [-1.35, 0, 0.12], kneeL: [1.45, 0, 0], hipR: [0.25, 0, -0.1], kneeR: [1.35, 0, 0], hipsY: -1.15 },
  lift: { shoulderL: [-2.9, 0, 0.15], shoulderR: [-2.9, 0, -0.15], elbowL: [-0.1, 0, 0], elbowR: [-0.1, 0, 0], head: [-0.15, 0, 0], torso: [-0.18, 0, 0], ...legsWide },
  hurl: { shoulderL: [-1.2, 0, 0.05], shoulderR: [-1.2, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], ...legsWide },
  dizzy: { shoulderL: [-0.35, 0, 0.55], elbowL: [-0.5, 0, 0], shoulderR: [-0.35, 0, -0.55], elbowR: [-0.5, 0, 0], head: [0.2, 0, 0.1], torso: [0.1, 0, 0], hipL: [-0.15, 0, 0.14], hipR: [-0.1, 0, -0.14], kneeL: [0.25, 0, 0], kneeR: [0.2, 0, 0], hipsY: -0.08 },
  whistle: { shoulderL: [-2.6, 0, 0.25], elbowL: [-0.1, 0, 0], torso: [-0.05, 0.1, 0], head: [-0.15, 0, 0], shoulderR: [-0.7, 0, -0.35], elbowR: [-0.5, 0, 0], ...legsWide },
  shiver: { torso: [0.35, 0, 0], head: [-0.1, 0, 0], shoulderL: [-0.95, -0.55, 0.1], elbowL: [-1.6, 0, 0], shoulderR: [-0.95, 0.45, -0.1], elbowR: [-1.0, 0, 0], hipL: [-0.35, 0, -0.02], kneeL: [0.6, 0, 0], hipR: [-0.35, 0, 0.02], kneeR: [0.6, 0, 0], hipsY: -0.2 },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  triumph: { shoulderR: [-1.9, 0, -0.35], elbowR: [0, 0, 0], shoulderL: [-0.2, 0, 2.5], elbowL: [-0.3, 0, 0], head: [-0.15, 0, 0], torso: [-0.08, 0, 0], hipL: [0, 0, 0.1], hipR: [0, 0, -0.1] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
};
const slash = (th, rest = P.ready, s = P.strike) => [[th - 0.32, P.ready], [th - 0.12, P.wind], [th, s], [th + 0.2, s], [th + 0.5, rest]], slashR = (th) => slash(th, P.ready, P.strikeR);
const cast = (tc, rest = P.ready) => [[tc - 0.45, P.ready], [tc - 0.2, P.castW], [tc - 0.08, P.cast], [tc + 0.35, P.cast], [tc + 0.7, rest]];
const TR = [[0, P.ready], [0.75, P.ready], [T.stop - 0.12, P.castW], [T.stop, P.stopTime], [2.3, P.stopTime], [2.8, 'armsCrossed'], [4.4, 'armsCrossed'], ...cast(4.85, 'relaxed'), [5.9, 'relaxed'], [6.3, P.laugh], [7.4, P.laugh], [7.7, P.shrug], [8.2, P.shrug],
  [8.36, P.ready], [8.6, P.wind], [8.75, P.strikeR], [9.2, P.strikeR], [9.5, P.ready], [10.03, P.ready], [10.15, P.blown], [10.5, P.blown], [10.8, P.ready], ...cast(11.15), [12.5, P.ready], [12.62, P.blown], [13.1, P.shiver], [14.3, P.shiver], [14.8, P.ready], [14.92, P.blown], [15.3, P.blown], [15.7, P.ready],
  ...slashR(16.2), [16.72, P.blown], [17.1, P.ready], ...cast(17.95, P.laugh), [19.5, P.laugh], [19.98, 'alert'], [20.1, P.blown], [20.9, P.blown], [21.3, 'crouch'], [21.7, 'crouch'], [22.0, P.ready], ...slashR(22.35).slice(1, 4), [22.86, P.strikeR], [22.96, P.blown], [23.3, P.tired], [24.8, P.tired],
  [T.lift, 'crouch'], [25.65, P.lift], [T.throwC - 0.05, P.lift], [T.throwC + 0.1, P.hurl], [26.6, P.hurl], [27.1, 'alert'], [27.8, 'alert'], [28.2, P.laugh], [29.6, P.laugh], [30.1, P.ready], ...slashR(30.6), [31.28, P.ready], [31.4, P.blown], [31.8, P.ready], ...cast(32.3).slice(1), [33.25, P.ready], [33.4, P.blown], [33.8, P.shiver], [34.15, P.shiver], [34.3, P.blown], [34.7, P.ready],
  ...slashR(35.2).slice(1, 4), [35.7, P.strikeR], [35.8, P.blown], [36.2, P.tired], [38.1, P.tired], ...cast(38.65), [39.9, P.ready], [40.05, P.blown], [40.5, P.shiver], [42.7, P.shiver], [43.05, 'shocked'], [T.ko, 'shocked'], [T.ko + 0.15, P.blown], [T.koFall, P.lying], [60, P.lying]];
const TY = [[0, P.ready], [T.resume + 0.2, P.ready], [T.resume + 0.55, 'alert'], [T.flame - 0.3, 'alert'], [T.flame - 0.12, P.wind], [T.flame, P.strike], [T.flame + 0.3, P.strike], [10.8, P.ready], ...cast(12.25), [13.4, P.ready], [13.8, P.whistle], [14.9, P.whistle], [15.3, P.ready], ...slash(16.7), [18.1, P.ready], [18.3, P.blown], [18.8, P.blown], [19.2, P.ready], ...cast(19.7), [20.6, P.ready], [20.9, P.whistle], [21.5, P.whistle], [21.9, P.ready],
  ...slash(22.85), [25.3, P.ready], [25.7, 'alert'], [T.chair - 0.05, 'alert'], [T.chair + 0.12, P.blown], [26.9, P.dizzy], [T.wake, P.dizzy], [T.wake + 0.35, P.ready], ...slash(31.3), ...cast(33.0), [33.85, P.whistle], [34.3, P.whistle], [34.7, P.ready], ...slash(35.7), [38.5, P.ready], ...cast(39.65), [41.6, P.ready], [42.0, P.whistle], [T.ko, P.whistle], [T.ko + 0.3, P.ready], [T.win - 0.1, P.ready], [T.win + 0.2, P.triumph], [60, P.triumph]].sort((a, b) => a[0] - b[0]);
TR.sort((a, b) => a[0] - b[0]);

const HITCOL = { weapon: 0xdfe8ff, flame: 0xff8a20, time: 0xb890ff, pet: 0xffe0a0, ice: 0x9ae8ff, crit: 0xffd84a, ult: 0xffb060 };
// the viewer's own clock: it stands still while time is stopped
const frozen = (t) => (t < T.stop ? t : t < T.resume ? T.stop : t - (T.resume - T.stop));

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
    const you = createViewer({ name: '@นโม' }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      swR: F.swordKit(red, 'R'), hen: F.chickenKit(red, { size: 1.05 }), auraR: F.createAura(scene, red, { seed: 8 }),
      robot: F.robotKit(you), swY: F.swordKit(you, 'R', { flame: true, scene }), eagle: F.eagleKit(you, { size: 1.25 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.hen.group); scene.attach(kit.eagle.group);                                   // pets move around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 320), splash: F.createParticles(scene, 190), arc: F.createParticles(scene, 160), dust: F.createParticles(scene, 110, { soft: true }), feather: F.createParticles(scene, 60, { soft: true }) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const clock = F.createClock(8.5); scene.add(clock.group);                                       // opens behind Red
    const orb = F.createClock(2.6); scene.add(orb.group);                                          // the time power he throws
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshBasicMaterial({ color: 0x8a5aff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(dome);
    const timeLight = new THREE.PointLight(0xa070ff, 0, 26, 1.2); scene.add(timeLight);
    const spikes = F.createIceSpikes(scene);
    const shardMat = new THREE.MeshStandardMaterial({ color: 0xc8f2ff, roughness: 0.1, emissive: 0x3a9aff, emissiveIntensity: 0.7, flatShading: true });
    const shards = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.3, 5), shardMat); m.castShadow = true; scene.add(m); return { m, p: [r(), r(), r()] }; });
    const chair = F.createChair(); scene.add(chair);
    const bits = Array.from({ length: 11 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(i % 3 ? 0.2 : 1.0, i % 3 ? 1.1 : 0.18, i % 2 ? 0.2 : 0.4), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xb0702e : 0x7c4a1c, roughness: 0.7 })); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 9, 4 + r() * 6, -r() * 6 + 1], spin: [r() * 11, r() * 11, r() * 11] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -8); crack.renderOrder = 2; scene.add(crack);
    const meteor = F.createMeteor(scene);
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
    const tint = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0x5a3ad0, opacity: 0, z: 0 });
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 1 });
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🧑', '⏳', '🗡️', '🐔', '🪑'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'นโม', color: '#22d3ff', icons: ['🤖', '❄️', '⚔️', '🦅', '☄️'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 120], flame: ['#ffb04a', 136], time: ['#d8b8ff', 120], pet: ['#ffe0a0', 112], ice: ['#a8ecff', 136], crit: ['#ffe14a', 170], ult: ['#ffc07a', 160] };
    const nums = EVENTS.map(([t, who, amt, kind]) => {
      const [color, size0] = style[kind], size = kind === 'pet' && who === 'you' ? 88 : size0;
      return { t, who, kind, item: hud.add(textCanvas(`${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const stopT = big('⏳ หยุดเวลา!', { size: 150, color: '#e6ccff', stroke: '#1c0a4a', strokeWidth: 24, y: 470 });
    const two = big('แค่ 2?', { size: 170, color: '#ffffff', stroke: '#3a1a00', strokeWidth: 24, y: 480 });
    const crit = [0, 1, 2].map((i) => big('คริติคอล!', { size: i === 2 ? 190 : 170, color: i === 1 ? '#ff8a6a' : i === 2 ? '#9aeaff' : '#ffe14a', stroke: i === 2 ? '#04203a' : '#7a1a00', strokeWidth: 24, y: 480 }));
    const ultT = big('🪑 ปาเก้าอี้!', { size: 150, color: '#ffd08a', stroke: '#3a1a04', strokeWidth: 24, y: 470 });
    const dizzyT = big('มึน!', { size: 190, color: '#ffe14a', stroke: '#5a2a00', strokeWidth: 26, y: 480 });
    const hp18 = big('HP 18', { size: 200, color: '#ff8a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const hp1 = big('HP 1', { size: 250, color: '#ff4a3a', stroke: '#2a0404', strokeWidth: 32, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('นโมชนะ!', { size: 180, color: '#8fe8ff', stroke: '#04141c', strokeWidth: 26, y: 1490 });
    const card = big('☄️ อุกกาบาต', { size: 100, color: '#ffb04a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 30, radius: 34, y: 520 });
    const unused = big('ยังไม่ได้ใช้!', { size: 104, color: '#ffffff', stroke: '#3a0000', strokeWidth: 16, bg: '#c8262a', border: '#ffffff', pad: 22, radius: 24, y: 370 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, clock, orb, dome, timeLight, spikes, shards, chair, bits, crack, meteor, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { tint, flash, hpR, hpY, rounds, nums, stopT, two, crit, ultT, dizzyT, hp18, hp1, ko, winT, card, unused, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    const ending = t >= T.end, ty = frozen(t), stopped = t >= T.stop && t < T.resume;
    arena.update(ty);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && t >= te && t < te + 0.6 ? (Math.abs(amt) < 5 ? 0.35 : kind === 'crit' || kind === 'ult' ? 1.1 : 0.9) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');
    const HALF = 3.1, FLAT = 0.68;

    // ================= Red =================
    let rz = kn(t, RED_Z) - kR * 0.45, ry = hopY(HOPS_R), rth = 0;
    if (t >= T.ko) { const k = prog(T.ko, T.koFall, lin); rth = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.2, cz = -5 - k * 2.2; ry = cy - HALF * Math.cos(rth); rz = cz + HALF * Math.sin(rth); if (t > T.koFall && t < T.koFall + 0.3) ry += Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35; }
    if (ending) { ry = 0; rz = 9.8; rth = 0; }
    const upR = rth < 0.05;
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP + ry, rz); red.root.rotation.set(-rth, ending ? Math.PI : 0, 0);
    let pR = A.blendPose(A.poseAt(TR, t), { ...A.walk(t, { run: true, speed: 2.1 }), shoulderR: [-1.0, 0, -0.2], elbowR: [-0.6, 0, 0] }, running(RUN_R));
    if (ending) pR = P.shrug;
    const shR = (t > 13.0 && t < 14.3) || (t > 33.7 && t < 34.2) ? 0.05 : t > 40.4 && t < T.ko ? 0.07 : 0, lgh = win(6.2, 7.5) + win(18.6, 19.6) + win(28.2, 29.6);
    pR = A.addPose(upR ? A.addPose(pR, A.idle(t + 1.3, 0.7)) : pR, { torso: [-0.35 * kR + Math.sin(t * 24) * 0.03 * lgh, 0.25 * kR, Math.sin(t * 55) * shR], head: [-0.4 * kR + Math.sin(t * 24) * 0.05 * lgh, Math.sin(t * 47) * shR, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'sad' : t < T.stop - 0.2 ? 'angry' : t < 4.4 ? 'smirk' : t < 5.3 ? 'angry' : t < 7.5 ? 'happy' : t < 8.3 ? 'surprised' : t < 9.4 ? 'angry' : t < 10.9 ? 'surprised' : t < 12.5 ? 'angry' : t < 14.3 ? 'scared' : t < 15.6 ? 'surprised' : t < 16.7 ? 'angry' : t < 18.1 ? 'determined' : t < 19.6 ? 'happy' : t < 21.6 ? 'scared' : t < 22.8 ? 'angry' : t < 25.0 ? 'sad' : t < 26.6 ? 'angry' : t < 27.9 ? 'surprised' : t < 29.8 ? 'happy' : t < 31.3 ? 'angry' : t < 32 ? 'surprised' : t < 33.3 ? 'angry' : t < 34.8 ? 'scared' : t < 35.7 ? 'angry' : t < 38.3 ? 'sad' : t < 39.9 ? 'determined' : 'scared', t > T.koFall && !ending ? true : A.isBlinking(t, 2));
    const hasChair = t > T.lift + 0.25 && t < T.chair;
    kit.swR.set(t > T.lift && t < 29.8 ? 0 : 1, t);
    kit.auraR.update(t, { time: ending || !upR ? 0 : 0.35 + 0.65 * Math.max(win(0.8, 2.6), win(4.5, 5.3), win(10.9, 11.6), win(17.6, 18.4), win(32.1, 32.7), win(38.4, 39.0)) });

    // ================= the viewer (frozen while time is stopped) =================
    const yz = ending ? 9.8 : kn(t, YOU_Z, t < T.stop ? (x) => x : inOut) + (stopped ? 0 : kY * 0.45), yy = ending ? 0 : hopY(HOPS_Y);
    const wob = win(26.7, T.wake + 0.2, 0.4);
    you.root.position.set(ending ? -4.4 : Math.sin(t * 2.6) * 0.35 * wob, ARENA_TOP + yy, yz); you.root.rotation.set(0, Math.PI + Math.sin(t * 2.1) * 0.3 * wob + (t > T.win - 0.2 && !ending ? 0.45 * prog(T.win - 0.2, T.win + 0.3) : 0), Math.sin(t * 2.6) * 0.1 * wob);
    you.root.visible = t < T.you + 0.12; if (!you.root.visible) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(TY, t), { ...A.walk(ty + 0.12, { run: true, speed: 1.7 }), shoulderR: [-1.5, 0, -0.25], elbowR: [-0.4, 0, 0] }, t < T.resume + 0.5 ? prog(0.35, 0.5) * (1 - prog(T.resume + 0.1, T.resume + 0.5)) : running(RUN_Y.slice(1)));
    if (ending) pY = P.triumph;
    pY = A.addPose(A.addPose(pY, A.idle(ty, 0.7)), stopped ? { torso: [0, 0, Math.sin(t * 60) * 0.03 * kY] } : { torso: [-0.35 * kY, -0.25 * kY, 0], head: [-0.4 * kY, 0, -0.15 * kY + Math.sin(t * 5.2) * 0.22 * wob] });
    you.setPose(pY);
    you.setExpression(ending ? 'happy' : t < T.stop ? 'determined' : t < T.resume ? 'surprised' : t < 14.9 ? 'determined' : t < 15.7 ? 'happy' : t < 18.1 ? 'angry' : t < 19.2 ? 'surprised' : t < 25.6 ? 'determined' : t < 26.9 ? 'surprised' : t < T.wake ? 'scared' : t < 36.2 ? 'angry' : t < T.ko ? 'determined' : 'happy', !stopped && A.isBlinking(t));
    kit.robot.set(1, ty); kit.swY.set(1, ty);
    you.tag.visible = !ending && (t < 2.0 || (t > 11 && t < 13.4) || (t > T.win + 0.2 && t < T.end)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.6);
    kit.auraY.update(ty, { ice: ending ? 0.2 : 0.35 + 0.65 * Math.max(win(11.9, 13), win(19.3, 20.6), win(32.8, 33.6), win(39.3, 40.3)) });
    S.faceLight.position.set(you.root.position.x - 1.8, ARENA_TOP + 5.2, yz - 3.0); S.faceLight.intensity = ending ? 0 : 6 * A.clamp01((Math.abs(yz - rz) - 4) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }

    // ================= chicken: runs in, pecks, runs home =================
    const near = yz - 2.1, home = [-2.2, (t > T.ko ? -5 : kn(t, RED_Z)) - 0.8]; let hx = home[0], hz = home[1], hy = 0, run = running(RUN_R), peck = Math.max(0, Math.sin(t * 5)) * (Math.sin(t * 0.8) > 0.3 ? 0.8 : 0) * (1 - run), flap = 0;
    const pecks = [[5.5, 6.7, 8.2, 7.45], [11.35, 11.75, 12.4, 11.8], [18.35, 18.8, 19.5, 18.85], [32.4, 32.75, 33.4, 32.8], [38.7, 39.1, 39.8, 39.15]];
    for (const [a, b, c, hit] of pecks) if (t > a && t < c) {
      const out = prog(a, b, lin), back = prog(hit + 0.3, c, lin), k = Math.min(out, 1 - back); hx = A.lerp(home[0], -0.75, k); hz = A.lerp(home[1], near, k); run = k > 0.02 && k < 0.98 ? 1 : 0;
      peck = b < hit - 0.2 && t > b && t < hit + 0.1 ? Math.pow(Math.abs(Math.cos((t - hit) * Math.PI / 0.25)), 0.7) : Math.max(0, 1 - Math.abs(t - hit) / 0.13); flap = Math.max(0, 1 - Math.abs(t - hit - 0.15) / 0.35); hy = flap * 0.5;
    }
    if (t > T.ko - 0.4 && !ending) { flap = 1; run = 1; const k = prog(T.ko - 0.3, T.ko + 1.8, lin); hx = -2.2 - Math.sin(k * 7) * 0.9; hz = home[1] + Math.cos(k * 7) * 1.4; hy = Math.abs(Math.sin(t * 9)) * 0.5; }
    if (ending) { hx = 1.6; hz = 5.4; hy = 0; run = 0; }
    kit.hen.set(1, t, { run, peck, flap }); kit.hen.group.position.set(hx, ARENA_TOP + hy, hz); kit.hen.group.rotation.set(0, ending ? Math.PI : pecks.some(([, , c, hit]) => t > hit + 0.3 && t < c) ? Math.PI * 0.94 : 0.15, 0);

    // ================= eagle: circles above its owner, dives on the hits =================
    const eh = new V3(2.6 + Math.sin(ty * 0.9) * 0.4, ARENA_TOP + 7.3 + Math.sin(ty * 1.7) * 0.3, yz + 0.9), ep = eh.clone(); let dive = 0, pitch = 0, yaw = Math.PI;
    const dives = [[14.05, 14.84, 15.75], [20.75, 21.35, 22.0], [33.65, 34.2, 34.8], [T.swoop, T.ko, T.ko + 0.95]];
    for (const [a, h, c] of dives) if (t > a && t < c) {
      const final = h === T.ko, rise = final ? 5.5 : 2.2, target = new V3(0, ARENA_TOP + 4.3, -5.0 + (h < 22 ? -1 : 0) + 0.9);
      if (t < h) { const k = (t - a) / (h - a), u = k < 0.4 ? 0 : Math.pow((k - 0.4) / 0.6, 1.6), top = eh.clone().add(new V3(-2.0, rise, -1.0)); ep.lerpVectors(eh, top, A.ease.out(Math.min(1, k / 0.4))).lerp(target, u); dive = u > 0 ? Math.min(1, u * 4) : 0; pitch = 0.75 * dive - 0.35 * (1 - dive) * Math.sin(Math.min(1, k / 0.4) * Math.PI); }
      else { const k = (t - h) / (c - h), over = target.clone().add(new V3(-0.6, 3.6, -4)); const b = k < 0.45 ? target.clone().lerp(over, k / 0.45) : over.clone().lerp(eh, A.ease.inOut((k - 0.45) / 0.55)); ep.copy(b); pitch = k < 0.45 ? -0.6 : 0; yaw = k < 0.45 ? Math.PI : Math.PI + Math.sin((k - 0.45) / 0.55 * Math.PI) * 2.4; }
    }
    if (t > T.win && !ending) ep.set(1.9 + Math.sin(t) * 0.2, ARENA_TOP + 6.2 + Math.sin(t * 1.7) * 0.25, yz + 0.6);
    if (ending) ep.set(-3.9, ARENA_TOP + 7.4 + Math.sin(t * 1.7) * 0.2, 10.4);
    if (t >= T.you) ep.y += prog(T.you, T.you + 0.5) * 9;
    kit.eagle.group.position.copy(ep); kit.eagle.group.rotation.set(pitch, yaw, 0, 'YXZ'); kit.eagle.set(1, ty, { flap: 1.1, dive });

    // ================= time stop: clock behind Red, dome, violet light =================
    const ck = A.ease.out(prog(0.75, T.stop + 0.15, lin)) * (1 - prog(T.resume - 0.1, T.resume + 0.35));
    S.clock.group.position.set(0, ARENA_TOP + 4.6, -9.6); S.clock.set(t > 4.55 && t < 5.4 ? 0 : ck, t < T.stop ? (t - 0.75) * 12 : t < T.resume ? 5.4 + Math.sin(t * 9) * 0.03 : 5.4 + (t - T.resume) * 20);
    const da = t - T.stop, db = t - T.resume; S.dome.visible = (da > 0 && da < 1.0) || (db > 0 && db < 0.6);
    S.dome.position.set(0, ARENA_TOP + 3, db > 0 ? 3 : -7); S.dome.scale.setScalar(db > 0 ? 1 + A.ease.out(A.clamp01(db / 0.6)) * 9 : 1 + A.ease.out(A.clamp01(da)) * 22); S.dome.material.opacity = db > 0 ? 0.35 * (1 - db / 0.6) : 0.34 * (1 - A.clamp01(da));
    S.timeLight.position.set(-3, ARENA_TOP + 5, stopped ? yz - 3 : -6); S.timeLight.intensity = stopped ? 16 : 0;

    // ================= powers: time orbs (Red), ice shards and frost (viewer) =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3()), chR = new V3(0, ARENA_TOP + (upR ? 3.5 : 1.4), rz + 0.5), chY = new V3(0, ARENA_TOP + 3.4, yz - 0.6);
    const orbs = [[4.72, 5.05], [11.05, 11.35], [17.85, 18.18], [32.2, 32.5], [38.5, 38.8]], ob = orbs.find(([a, b]) => t >= a && t < b);
    if (ob) { const u = (t - ob[0]) / (ob[1] - ob[0]); S.orb.group.position.lerpVectors(hR, chY, u); S.orb.group.position.x -= Math.sin(Math.PI * u) * 0.6; S.orb.group.rotation.set(0, -Math.PI / 2 + 0.7, 0); S.orb.set(1, t * 22); S.orb.group.scale.multiplyScalar(ob[0] === 17.85 ? 1.7 : 1); } else S.orb.set(0);
    const ices = [[12.2, 12.95, 1], [19.62, 20.45, 1.8], [32.95, 33.6, 1], [39.6, 40.3, 1.2]], ic = ices.find(([a, b]) => t > a && t < b + 0.3);
    const TIMEC = [0xfff0b0, 0xb890ff, 0x6a3aff], ICEC = [0xffffff, 0x9ae8ff, 0x4aa8ff], st = ic ? [ic[0], ic[1], hY, chR, ICEC, ic[2]] : ob ? [ob[0], ob[1], hR, chY, TIMEC, 0.9] : null;
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.8 + p0) % 1;
      if (u > (t - a) / 0.28 || u < (t - b) / 0.2) { fx.stream.hide(i); continue; }
      const w = 0.25 + u * 0.75; col.set(cols[p2 < 0.3 ? 0 : p2 < 0.75 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + (p1 - 0.5) * 1.6 * w * sc, A.lerp(from.y, to.y, u) + (p2 - 0.5) * 1.7 * w * sc + Math.sin(t * 16 + p0 * 30) * 0.15, A.lerp(from.z, to.z, u), (0.3 + p1 * 0.4) * sc * (0.6 + u * 0.6), 0.6 / Math.sqrt(sc), col);
    }
    fx.stream.commit();
    S.shards.forEach(({ m, p }, i) => {
      m.visible = false; if (!ic || t > ic[1]) return; const u = ((t - ic[0]) * 3.4 - i * 0.12); const q = u < 0 ? -1 : u % 1; if (q < 0) return;
      m.visible = true; m.position.lerpVectors(hY, chR, q); m.position.x += (p[0] - 0.5) * 1.5; m.position.y += (p[1] - 0.5) * 1.8; m.rotation.set(-Math.PI / 2, 0, 0); m.scale.setScalar((0.8 + p[2] * 0.6) * (ic[2] > 1.5 ? 1.6 : 1));
    });
    const spk = [[12.55, 14.2], [20.0, 20.9], [33.3, 34.1], [39.95, T.ko]].find(([a, b]) => t >= a && t < b + 0.25);
    S.spikes.set(spk ? A.ease.back(A.clamp01((t - spk[0]) / 0.25)) * (1 - prog(spk[1], spk[1] + 0.25)) : 0, new V3(0, ARENA_TOP, spk && spk[0] === 20.0 ? -6 : spk && spk[0] < 15 ? -6 : -5));
    // splash at each hit
    const ev = EVENTS.filter(([te]) => te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && Math.abs(ev[2]) < 5 ? 0.3 : ev && (ev[3] === 'crit' || ev[3] === 'ult') ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // sword arcs: a bright crescent that sweeps from high to low in front of the fighter who strikes
    const sw = EVENTS.filter(([te, , , k]) => (k === 'weapon' || k === 'flame') && t >= te - 0.1 && t < te + 0.28).pop();
    for (let i = 0; i < fx.arc.count; i++) {
      if (!sw) { fx.arc.hide(i); continue; }
      const fl = sw[3] === 'flame', a = t - sw[0] + 0.1, [p0, p1, p2] = ph.arc[i], sweep = A.clamp01(a / 0.16), u = p0 * sweep, an = A.lerp(1.9, -0.5, u), rr = 3.1 + p1 * 0.8, dir = fl ? -1 : 1, bz = fl ? yz : rz, fade = 1 - A.clamp01((a - 0.12) / 0.26);
      col.set(fl ? (p2 < 0.3 ? 0xfff0a0 : p2 < 0.7 ? 0xff9a20 : 0xff3a10) : p2 < 0.5 ? 0xffffff : 0xb8ccff);
      fx.arc.set(i, -0.7 + u * 0.9, ARENA_TOP + 3.0 + Math.sin(an) * rr + (fl ? a * 1.5 * p2 : 0), bz + dir * Math.cos(an) * rr, (fl ? 0.75 : 0.42) * (0.5 + 0.5 * u / Math.max(0.05, sweep)), 0.75 * fade, col);
    }
    fx.arc.commit();
    // dust puffs on landings; feathers when the eagle strikes
    const dusts = [[10.5, -6], [17.1, -6], [20.5, -8.6], [23.3, -5], [T.chair, 5.5], [31.75, -5], [36.15, -5], [T.koFall, -6.5]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.5 || ending) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.0);
      col.set(0xb09a94); fx.dust.set(i, Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[1] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.3 * (1 - a / 1.5), col);
    }
    fx.dust.commit();
    const fe = [[T.eagle1, chR.z], [21.35, -7.5], [34.2, -5], [T.ko, -5]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.feather.count; i++) {
      const a = fe ? t - fe[0] : 9; if (a > 1.6 || ending || i > 34) { fx.feather.hide(i); continue; }
      const [p0, p1, p2] = ph.feather[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 3)) * (1 + p1 * 2.4);
      col.set(i % 3 ? 0x9a5c2a : 0xffffff); fx.feather.set(i, Math.cos(ang) * d + Math.sin(t * 5 + p2 * 9) * 0.2, ARENA_TOP + 4.6 + p2 * 1.8 - a * 1.9, fe[1] + Math.sin(ang) * d, 0.3, 0.9 * (1 - a / 1.6), col);
    }
    fx.feather.commit();

    // ================= the chair =================
    S.chair.visible = hasChair;
    if (hasChair) {
      const up = prog(T.lift + 0.25, 25.65), over = new V3(0, ARENA_TOP + 7.7, -5.1), from = new V3(0.2, ARENA_TOP + 1.4, -3.6);
      if (t < T.throwC) { S.chair.position.lerpVectors(from, over, up); S.chair.rotation.set(-up * 0.5, up * 0.5, 0); }
      else { const u = (t - T.throwC) / (T.chair - T.throwC); S.chair.position.lerpVectors(over, new V3(0, ARENA_TOP + 5.2, 4.4), u); S.chair.position.y += Math.sin(Math.PI * u) * 1.3; S.chair.rotation.set(-0.5 + u * 8, 0.5, u * 2); }
      S.chair.scale.setScalar(1.25 * Math.max(0.01, prog(T.lift + 0.25, T.lift + 0.45)));
    }
    S.bits.forEach(({ m, v, spin }) => { const a = t - T.chair; m.visible = a > 0 && a < 1.7; if (!m.visible) return; m.position.set(v[0] * a * 0.6, Math.max(ARENA_TOP + 0.12, ARENA_TOP + 5 + v[1] * a * 0.5 - 9.8 * a * a), 4.4 + v[2] * a * 0.7); const s = Math.min(a, 1.0); m.rotation.set(spin[0] * s, spin[1] * s, spin[2] * s); });
    S.crack.material.opacity = t > T.crit2 && !ending ? Math.min(1, (t - T.crit2) * 8) : 0;

    // ================= bursts, dizzy / KO stars, the unused meteor =================
    const atR = new V3(0, ARENA_TOP, rz), atY = new V3(0, ARENA_TOP, yz);
    const bA = [[T.stop, atR, 0x7a3aff, 1.0], [T.flame, atR, 0xff6a10, 0.8], [T.eagle1, atR, 0xffc040, 1.0], [16.7, atR, 0xff6a10, 0.6], [T.crit1, atY, 0x9a5aff, 1.1], [T.crit2, atR, 0x6ad0ff, 1.5], [22.85, atR, 0xff6a10, 0.6], [T.chair, atY, 0xffa040, 1.0], [31.3, atR, 0xff6a10, 0.8], [33.3, atR, 0x6ad0ff, 0.5], [35.7, atR, 0xff6a10, 0.7], [39.95, atR, 0x6ad0ff, 0.8], [T.ko, new V3(0, ARENA_TOP, -5), 0xffc040, 1.6], [T.win, atY, 0x3ae0ff, 1.1]].filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, bA ? bA[1] : atR, bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    const bB = [[5.05, 0x6a3aff, 0.5], [8.75, 0x8090c0, 0.5], [11.35, 0x6a3aff, 0.5], [16.2, 0x8090c0, 0.5], [22.35, 0x8090c0, 0.5], [30.6, 0x8090c0, 0.5], [32.5, 0x6a3aff, 0.5], [35.2, 0x8090c0, 0.5], [38.8, 0x6a3aff, 0.5]].filter(([b]) => b <= t).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, atY, bB ? bB[1] : 0xffffff, bB ? bB[2] : 1);
    const sk = ending ? 0 : Math.max(win(26.7, T.wake + 0.1, 0.25), prog(T.koFall, T.koFall + 0.3) * (1 - prog(T.win + 0.3, T.win + 0.5)));
    S.stars.forEach((s, i) => { const a = t * 3.4 + i * Math.PI / 2, on = t > 40; s.visible = sk > 0.01; s.position.set((on ? 0 : you.root.position.x) + Math.cos(a) * 1.35, ARENA_TOP + (on ? 2.3 : 6.7) + Math.sin(a * 2) * 0.15, (on ? rz - 5.6 : yz) + Math.sin(a) * 1.35); s.scale.setScalar(0.6 * sk); });
    const mk = A.ease.out(prog(T.card - 0.25, T.card + 0.25, lin)) * (1 - prog(T.end - 0.15, T.end, lin));
    S.meteor.set(1.25 * mk, t, new V3(-1.9, ARENA_TOP + 8.0 + (1 - prog(T.card - 0.25, T.card + 0.2)) * 5 + Math.sin(t * 2.6) * 0.15, yz + 0.8));

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)), S_ = (p, l, f) => ({ pos: p, look: l, fov: f });
    // [until, start view, end view, easing]
    const CAM = [
      [2.15, S_([-5.6, 6.4, 16.5], [0.4, 3.6, -3], 50), S_([-6.6, 4.6, 12.4], [0.2, 3.8, -2.4], 50)],                 // over the viewer's shoulder: the charge, then the freeze
      [4.55, S_([-7.4, 2.6, -3.4], [0, 3.9, 3.2], 50), S_([-4.2, 3.4, -4.4], [0, 4.0, 3.4], 47)],                       // frozen mid-stride, slow orbit
      [5.4, S_([-6.4, 7.0, -15], [0.2, 3.2, 2], 47), S_([-6.2, 6.2, -13.4], [0.2, 3.2, 2], 46)],                         // behind Red: the time orb
      [8.35, S_([-10.4, 3.0, -1.6], [-0.3, 3.4, 1.9], 50), S_([-9.0, 2.6, -1.4], [-0.3, 3.4, 2.1], 49)],                    // the chicken pecks the robot
      [10.35, S_([-13.6, 3.2, -0.4], [0, 3.8, 0.6], 58), S_([-13.4, 3.0, 1.0], [0, 3.8, -0.3], 58)],                       // slash, time runs again, flame counter
      [11.95, S_([-7.4, 8.0, -14.6], [0, 3.0, 0.5], 48), S_([-7.0, 7.0, -13.4], [0, 3.0, 1.2], 47)],
      [13.6, S_([-6.0, 6.6, 16.6], [0.2, 3.4, -3], 46), S_([-5.4, 5.6, 14.6], [0.2, 3.3, -3.6], 44)],                     // ice
      [14.72, S_([-5.0, 4.4, 17.0], [0.4, 6.4, -2], 54), S_([-4.6, 4.2, 14.5], [0.2, 4.9, -4], 50)],                      // the eagle rises over its owner and dives
      [15.75, S_([-9.6, 2.6, 0.2], [0, 4.0, -6.4], 56), S_([-9.2, 2.6, -0.8], [0, 4.0, -6.8], 54)],                        // eagle dive
      [16.95, S_([-14, 2.6, -1.2], [0, 3.8, -0.4], 57), S_([-13.4, 2.8, 0.4], [0, 3.8, -0.7], 57)],
      [19.2, S_([-6.2, 6.8, -14.4], [0, 3.4, 2.4], 47), S_([-6.0, 5.6, -12.4], [0, 3.6, 4], 45)],                         // Red's critical
      [20.75, S_([-8.0, 5.2, 13.0], [0, 3.4, -4], 48), S_([-7.6, 3.8, 8.6], [0, 3.3, -7.2], 46)],                          // the bigger critical back
      [21.95, S_([-10.6, 3.0, -1.4], [0, 4.8, -5.6], 60), S_([-10.0, 2.6, -3.0], [0, 4.0, -7.2], 56)],
      [23.15, S_([-14, 2.6, 0.8], [0, 3.8, -0.4], 57), S_([-13.4, 2.4, -0.8], [0, 3.8, -0.8], 57)],
      [24.75, S_([-7.4, 3.4, 4.2], [0, 3.8, -5], 46), S_([-6.2, 3.2, 3.4], [0, 3.9, -5], 44)],                          // Red on one knee
      [26.0, S_([-7.6, 1.8, 1.2], [0, 4.4, -5], 56), S_([-6.6, 1.4, 2.0], [0, 5.4, -5], 58)],                             // lifts the chair
      [27.0, S_([-12.0, 4.0, -2.6], [0, 4.4, 1.6], 56), S_([-9.6, 3.6, -1.6], [0, 4.0, 4.6], 50)],
      [29.75, S_([-5.6, 4.2, -5.2], [0, 4.2, 5], 47), S_([-3.8, 4.4, -4.6], [0, 4.3, 5], 46)],                            // dizzy robot
      [31.9, S_([-14, 3.0, 3.4], [0, 3.8, 2.5], 57), S_([-13.4, 2.4, 1.6], [0, 3.8, 1.8], 57)],
      [32.85, S_([-6.6, 7.0, -14], [0, 3.2, 1], 47), S_([-6.4, 6.4, -13], [0, 3.2, 1.6], 46)],
      [34.8, S_([-7.2, 5.6, 12.6], [0.2, 4.2, -2.4], 50), S_([-7.6, 3.8, 6.8], [0, 4.0, -4.6], 52)],
      [36.05, S_([-14, 2.2, 0.6], [0, 3.8, -0.4], 57), S_([-13.4, 2.6, -0.6], [0, 3.8, -0.7], 57)],
      [38.45, S_([-7.6, 3.6, 4.4], [0, 3.8, -5], 46), S_([-6.0, 3.4, 3.4], [0, 4.0, -5], 44)],                           // HP 18
      [39.35, S_([-6.4, 6.6, -13.6], [0, 3.2, 1.6], 47), S_([-6.2, 6.0, -12.6], [0, 3.2, 2], 46)],
      [40.45, S_([-6.0, 5.8, 13.4], [0.2, 3.4, -3], 46), S_([-6.0, 4.6, 9.6], [0, 3.3, -4.4], 44)],
      [42.45, S_([-7.6, 3.6, 4.8], [0, 4.2, -5], 46), S_([-5.8, 3.4, 3.8], [0, 4.3, -5], 44)],                            // HP 1, shivering
      [43.2, S_([-5.2, 3.6, 17.5], [0.4, 7.2, -1], 58), S_([-4.6, 3.6, 14.0], [0.2, 5.2, -4], 52)],
      [T.win - 0.05, S_([-11.2, 2.6, -1.0], [0, 3.8, -6.0], 56), S_([-10.4, 2.4, -2.4], [0, 3.0, -6.8], 54)],   // the last dive
      [T.end, S_([-6.2, 2.2, -4.8], [0, 5.0, 5], 53), S_([-5.0, 2.8, -4.6], [-0.2, 5.4, 5], 54)],                          // winner
    ];
    let cam, c0 = 0;
    if (ending) cam = S_([-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], [-0.9, 4.3, 8], 58);
    else for (const [t1, a, b, e] of CAM) { if (t < t1) { const k = A.progress(t, c0, t1, e || lin); cam = S_(c3(a.pos, b.pos, k), c3(a.look, b.look, k), A.lerp(a.fov, b.fov, k)); break; } c0 = t1; }
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + shakeAt(te, 0.03 + Math.min(0.32, -amt * 0.013) * (kind === 'crit' || kind === 'ult' ? 1.3 : 1), 0.4), 0) + shakeAt(T.stop, 0.25) + shakeAt(T.ko, 0.5, 0.7) + shakeAt(T.koFall, 0.25);
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, hp[who] + amt); tr[who] = Math.max(next, A.lerp(hp[who], next, prog(te + 0.3, te + 0.75))); hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1), low = (v, m) => (v / m < 0.25 && v > 0 && Math.sin(t * 9) > 0 ? 1 : 0);
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, poisoned: false, low: low(hp.red, MAX.red), used: t > T.throwC }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, poisoned: false, low: 0, used: false }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.ko; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'ult' || n.kind === 'crit' ? 1.3 : 0.95;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + 5.6, n.who === 'red' ? rz : yz).project(camera); const side = n.who === 'red' ? -1 : 1;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * 80)), y = Math.min(1340, Math.max(620, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    const fl = (t0, amp, d) => (t >= t0 ? amp * Math.max(0, 1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(fl(T.stop, 0.7, 0.25), fl(T.resume, 0.5, 0.2), fl(T.eagle1, 0.35, 0.14), fl(T.crit1, 0.35, 0.14), fl(T.crit2, 0.55, 0.2), fl(T.chair, 0.4, 0.15), fl(T.ko, 0.45, 0.16)) });
    H.tint.set({ opacity: 0.2 * prog(T.stop, T.stop + 0.3) * (1 - prog(T.resume - 0.05, T.resume + 0.2)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(H.stopT, T.stop + 0.1, 2.9, { rot: -0.05 }); pop(H.two, 7.6, 8.25, { rot: 0.06 }); pop(H.crit[0], T.eagle1, 15.7, { rot: -0.06 }); pop(H.crit[1], T.crit1, 19.1, { rot: 0.06 }); pop(H.crit[2], T.crit2, 21.4, { rot: -0.06 });
    pop(H.ultT, 25.75, 26.9, { rot: 0.04 }); pop(H.dizzyT, 27.1, 29.5, { rot: Math.sin(t * 5) * 0.08 }); pop(H.hp18, T.hp18, 38.4); pop(H.hp1, T.hp1, 42.3); H.hp1.set({ scale: H.hp1.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) });
    pop(H.ko, T.ko + 0.1, 44.35, { rot: -0.06 }); pop(H.winT, T.win, T.card - 0.3, { rot: -0.04 }); pop(H.card, T.card, T.end - 0.3); pop(H.unused, T.unused, T.end - 0.3, { rot: -0.06 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
