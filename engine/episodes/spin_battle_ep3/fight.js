// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, heal and dodge below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 9f80c2a4...), only timed here.
// Red (z < 0, left on screen): werewolf + darkness + giant hammer + eagle.  Viewer "วิน" (z > 0, right): goblin + fire + giant hammer + unicorn.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 50;
export const T = { dodge: 10.7, heal1: 13.3, heal2: 19.7, charge: 22.2, throwP: 24.35, crit: 30.6, nine: 33.4, ko: 35.6, koFall: 36.4, win: 36.9, card: 38.2, who: 40.75, end: 42.5, you: 45.6, follow: 46.95, make: 48.0 };
const MAX = { red: 230, you: 170 };
const ROUND_AT = [0.2, 5.3, 12.0, 15.35, 17.6, 19.0, 21.9, 28.95];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [2.55, 'red', -16, 'weapon'], [4.1, 'you', -20, 'weapon'],
  [6.2, 'red', -17, 'fire'], [7.45, 'you', -21, 'dark'], [8.3, 'red', 6, 'heal'],
  [12.5, 'red', -15, 'weapon'], [13.7, 'you', 18, 'heal'], [15.0, 'you', -19, 'weapon'],
  [15.75, 'red', -15, 'fire'], [16.5, 'you', -21, 'dark'], [16.75, 'red', 6, 'heal'], [17.2, 'you', -11, 'pet'],
  [17.95, 'red', -16, 'weapon'], [18.6, 'you', -21, 'weapon'],
  [19.4, 'red', -16, 'fire'], [20.0, 'you', 18, 'heal'], [20.7, 'you', -23, 'dark'], [20.95, 'red', 7, 'heal'], [21.4, 'you', -12, 'pet'],
  [24.5, 'red', -9, 'ult'], [25.1, 'red', -9, 'ult'], [25.75, 'red', -8, 'ult'], [28.5, 'you', -20, 'weapon'],
  [29.35, 'red', -13, 'fire'], [30.6, 'you', -29, 'crit'], [31.2, 'red', 9, 'heal'], [35.6, 'you', -13, 'pet'],
];
const DODGE = 10.7;   // round 2: the eagle dives and misses (no number in the log)

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -9], [0.3, -9], [2.1, -2.4], [5.25, -2.4], [5.65, -6.5], [14.45, -6.5], [14.82, 1.2], [15.25, 1.2], [15.55, -6], [28.05, -6], [28.35, 0.7], [28.75, 0.7], [29.05, -6], [60, -6]];
const YOU_Z = [[0, 9], [0.3, 9], [2.1, 2.4], [5.25, 2.4], [5.65, 6], [12.0, 6], [12.35, -1.7], [12.75, -1.7], [13.05, 6], [17.6, 6], [17.83, -1.2], [18.7, -1.2], [19.0, 6], [23.75, 6], [24.25, -2.6], [26.1, -2.6], [26.5, 5.5], [60, 5.5]];
const RUN_R = [[0.3, 2.1], [14.45, 14.82], [28.05, 28.35]], RUN_Y = [[0.3, 2.1], [12.0, 12.35], [17.6, 17.83], [23.75, 24.25]];
const HOPS_R = [[5.25, 5.65, 1.4], [15.25, 15.55, 1.2], [28.75, 29.05, 1.2]], HOPS_Y = [[5.25, 5.65, 1.4], [12.75, 13.05, 1.4], [18.7, 19.0, 1.4], [26.1, 26.5, 1.6]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  wind: { shoulderR: [-3.0, 0, -0.35], elbowR: [-0.35, 0, 0], torso: [-0.18, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  carry: { shoulderR: [-0.9, 0, -0.15], elbowR: [-2.5, 0, 0], shoulderL: [-0.5, 0, 0.25], elbowL: [-1.0, 0, 0], hipL: [-0.25, 0, 0.1], hipR: [0.25, 0, -0.1], kneeL: [0.25, 0, 0], hipsY: -0.08 },
  strike: { shoulderR: [-1.7, 0, 0.2], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.9, 0, -0.15], elbowR: [-2.5, 0, 0], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [-0.9, 0, -0.15], elbowR: [-2.5, 0, 0], ...legsWide },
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
const duck = { ...P.carry, torso: [0.6, 0, 0], head: [-0.2, 0, 0.1], hipL: [-1.3, 0, 0.15], kneeL: [1.8, 0, 0], hipR: [-1.3, 0, -0.15], kneeR: [1.8, 0, 0], footL: [-0.5, 0, 0], footR: [-0.5, 0, 0], hipsY: -1.15 };
const weak = { ...P.sick, hipL: [-1.4, 0, 0.12], kneeL: [1.7, 0, 0], hipR: [0.05, 0, -0.1], kneeR: [1.55, 0, 0], footR: [0.9, 0, 0], hipsY: -1.0, torso: [0.22, 0, 0], head: [-0.22, 0, 0] };   // down on one knee
const cheerR = { ...P.carry, shoulderL: [-0.2, 0, 2.6], elbowL: [-0.3, 0, 0], head: [-0.25, 0, 0], torso: [-0.1, 0, 0] };
const pointR = { ...P.carry, shoulderL: [-1.5, 0, 0.05], elbowL: [-0.05, 0, 0], torso: [0, 0.12, 0] };
const swing = (h) => [[h - 0.28, P.wind], [h - 0.1, P.wind], [h, P.strike], [h + 0.25, P.strike], [h + 0.5, P.carry]];
const cast = (h) => [[h - 0.42, P.carry], [h - 0.28, P.castW], [h - 0.18, P.castW], [h - 0.08, P.cast], [h + 0.35, P.cast], [h + 0.6, P.carry]];
const TR = [[0, P.carry], ...swing(4.1), ...cast(7.45), [8.15, P.drain], [9.3, P.drain], [9.6, P.carry], [9.9, pointR], [11.0, pointR], [11.4, P.carry], ...swing(15.0), ...cast(16.5), [18.3, P.carry], [18.5, P.wind], [18.6, P.strike], [18.8, P.strike], [19.1, P.carry], ...cast(20.7),
  [24.2, P.carry], [24.4, P.guard], [25.95, P.guard], [26.5, P.carry], [26.95, P.carry], [27.15, cheerR], [27.8, cheerR], ...swing(28.5).slice(1), ...cast(30.6), [34.2, P.carry], [34.45, pointR], [35.5, pointR], [36.7, P.carry], [T.win, cheerR], [38.6, cheerR], [39.0, 'armsCrossed'], [40.6, 'armsCrossed'], [40.95, pointR], [60, pointR]];
const TY = [[0, P.carry], ...swing(2.55), ...cast(6.2), [10.35, P.carry], [10.6, duck], [11.0, duck], [11.25, P.carry], ...swing(12.5), [13.3, P.carry], [13.6, P.drain], [14.4, P.drain], [14.7, P.carry], ...cast(15.75), [17.55, P.carry], [17.75, P.wind], [17.85, P.wind], [17.95, P.strike], [18.2, P.strike], [18.5, P.carry], ...cast(19.4), [21.5, P.carry], [21.7, P.sick], [22.1, P.sick], [22.45, P.charge], [23.4, P.charge], [23.7, 'fightReady'], [26.2, 'fightReady'], [26.6, P.carry], ...cast(29.35),
  [30.55, P.carry], [30.72, P.blown], [31.2, P.blown], [31.6, weak], [T.ko, weak], [T.ko + 0.15, P.bitten], [T.koFall, P.lying], [60, P.lying]];

const HITCOL = { weapon: 0xffe14a, fire: 0xff8a2a, dark: 0x9a4aff, pet: 0xffb060, crit: 0xb060ff, ult: 0xffa03a };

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
    const you = createViewer({ name: '@วิน', accent: VIEWER_ACCENTS.green }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      wolf: F.werewolfKit(red), hamR: F.hammerKit(red, 'R'), eagle: F.eagleKit(red), auraR: F.createAura(scene, red, { seed: 8 }),
      gob: F.goblinKit(you), hamY: F.hammerKit(you, 'R'), uni: F.unicornKit(you, { size: 1.0 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.eagle.group); scene.attach(kit.uni.group);                                    // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), drain: F.createParticles(scene, 120, { soft: true }), splash: F.createParticles(scene, 170), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 130), feather: F.createParticles(scene, 40, { soft: true }) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    // speed streaks of the rapid punches
    const fists = Array.from({ length: 7 }, () => { const s = F.glowSprite(0xff9a3a, 1); scene.add(s); return s; });
    const healLight = new THREE.PointLight(0xffb0e8, 0, 16, 1.3); scene.add(healLight);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🐺', '🌑', '🔨', '🦅', '💥'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'วิน', color: '#39ff88', icons: ['👺', '🔥', '🔨', '🦄', '👊'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 128], fire: ['#ffb04a', 128], dark: ['#d0a0ff', 128], pet: ['#ffd08a', 120], crit: ['#ffe14a', 170], ult: ['#ffd84a', 190], heal: ['#ff9ad8', 84] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => {
      const [color, size] = kind === 'heal' && who === 'red' ? ['#d0a0ff', 72] : style[kind];
      return { t, who, kind, i, item: hud.add(textCanvas(kind === 'heal' ? `${who === 'red' ? '🩸' : '💖'}+${amt}` : `${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const crit = big('คริติคอล!', { size: 170, color: '#e0b0ff', stroke: '#2a0050', strokeWidth: 24, y: 480 });
    const ultT = big('👊 หมัดรัว!', { size: 170, color: '#ffd84a', stroke: '#5a1a00', strokeWidth: 24, y: 470 });
    const drainT = big('🌑 ดูดเลือด!', { size: 120, color: '#d9b0ff', stroke: '#1c0036', strokeWidth: 20, y: 470 });
    const dodgeT = big('หลบ!', { size: 180, color: '#8dffb0', stroke: '#04200c', strokeWidth: 24, y: 480 });
    const healT = big('🦄 ฮีล!', { size: 140, color: '#ffb0e0', stroke: '#3a0030', strokeWidth: 22, y: 470 });
    const left = big('เหลือ 128!', { size: 140, color: '#ff8a7a', stroke: '#2a0404', strokeWidth: 22, y: 470 });
    const two = big('HP 9', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 });
    const card = big('ชนะคนดู 2 คนติด!', { size: 96, color: '#ffd84a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 28, radius: 34, y: 480 });
    const who = big('ใครจะล้มเรดได้?', { size: 104, color: '#ffffff', stroke: '#3a0000', strokeWidth: 16, bg: '#c8262a', border: '#ffffff', pad: 22, radius: 24, y: 320 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, fists, healLight, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, crit, ultT, drainT, dodgeT, healT, left, two, ko, winT, card, who, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'crit' ? 1.3 : kind === 'ult' ? 0.6 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');

    // ================= Red =================
    let rz = kn(t, RED_Z) - kR * 0.5;
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP + hopY(HOPS_R), ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : t > T.win - 0.3 ? -0.5 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.1 }), running(RUN_R) * 0.85);
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.35 * kR, 0.25 * kR, 0], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'smirk' : t < 2.5 ? 'angry' : t < 3.4 ? 'surprised' : t < 5.3 ? 'angry' : t < 6.8 ? 'surprised' : t < 7.9 ? 'angry' : t < 10.8 ? 'happy' : t < 12.4 ? 'surprised' : t < 16.6 ? 'angry' : t < 17.9 ? 'smirk' : t < 21 ? 'angry' : t < 23.4 ? 'smirk' : t < 26.4 ? 'scared' : t < 28 ? 'smirk' : t < 31 ? 'angry' : t < 35.5 ? 'smirk' : t < 38.6 ? 'happy' : 'smirk', A.isBlinking(t, 2));
    kit.wolf.set(1, t, { wag: t > 8 && t < 9.6 || t > T.win ? 2 : 1 });
    kit.hamR.set(t > 38.7 && t < 40.9 || ending ? 0 : 1);
    kit.auraR.update(t, { dark: ending ? 0.25 : 0.4 + 0.6 * Math.max(win(7.0, 7.9), win(16.1, 16.9), win(20.3, 21.1), win(29.6, 31)) });

    // ================= the viewer =================
    // slips spin the body around its middle: centre (cy, cz), th = lean backwards (0 = standing, PI/2 = flat on the back, head toward +z)
    const HALF = 2.75, FLAT = 0.6;
    let yy = hopY(HOPS_Y), yz = kn(t, YOU_Z), th = 0;
    if (t >= T.ko) { const k = prog(T.ko, T.koFall, lin); th = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.4, cz = 5.5 + k * 1.8; yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    const bounce = [T.koFall].reduce((s, f) => s + (t > f && t < f + 0.3 ? Math.sin(Math.PI * (t - f) / 0.3) * 0.35 : 0), 0);
    if (ending) { yy = 0; yz = 9.8; th = 0; }
    const standing = th < 0.05;
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + yy + bounce, yz + (standing ? kY * 0.5 : 0)); you.root.rotation.set(th, Math.PI, 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y) * 0.85);
    // rapid punches: both fists hammer away, with a big one on each counted hit
    const fl = win(24.3, 25.95, 0.1), jb = Math.sin(t * 38) * 0.5 + 0.5, big = [24.5, 25.1, 25.75].reduce((s, h) => s + Math.exp(-Math.pow((t - h) / 0.07, 2)), 0);
    if (fl > 0) pY = A.blendPose(pY, { ...legsWide, shoulderL: [-1.5 * Math.max(jb, big) - 0.2, 0, 0.05], elbowL: [-2.0 * (1 - Math.max(jb, big)), 0, 0], shoulderR: [-1.5 * (1 - jb) - 0.2, 0, -0.05], elbowR: [-2.0 * jb, 0, 0], torso: [0.2, (jb - 0.5) * 0.8, 0], head: [-0.1, 0, 0] }, fl);
    if (ending) pY = P.rubHead;
    const shiver = t > 31.6 && t < T.ko ? 0.04 : t > 21.6 && t < 22.1 ? 0.03 : 0;
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver, -0.15 * kY] });
    you.setPose(pY);
    you.setExpression(ending ? 'sad' : t < 3.8 ? 'determined' : t < 5.3 ? 'surprised' : t < 7.3 ? 'angry' : t < 9.8 ? 'sad' : t < 10.9 ? 'surprised' : t < 11.9 ? 'happy' : t < 13.2 ? 'angry' : t < 14.8 ? 'happy' : t < 15.4 ? 'surprised' : t < 16.4 ? 'angry' : t < 17.5 ? 'sad' : t < 18.5 ? 'angry' : t < 19.1 ? 'surprised' : t < 19.7 ? 'angry' : t < 20.5 ? 'happy' : t < 22.1 ? 'sad' : t < 26.2 ? 'angry' : t < 26.9 ? 'happy' : t < 28.4 ? 'scared' : t < 30.4 ? 'angry' : t < 31.6 ? 'surprised' : t < 34.8 ? 'sad' : t < T.koFall ? 'scared' : 'sad', t > T.koFall && !ending ? true : A.isBlinking(t));
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (t > 31.5 && t < T.ko) { S.faceLight.position.set(-2.4, 4.2, yz - 3.4); S.faceLight.intensity = 20; }
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    you.root.scale.setScalar(kit.gob.set(1, t));
    kit.hamY.set(ending ? 0 : t > 23.2 && t < 26.4 ? 1 - prog(23.2, 23.6, lin) : t >= 26.4 ? (1 - prog(30.6, 31.0, lin)) * prog(26.4, 26.7, lin) : 1);
    you.tag.visible = standing && !ending && (t < 2.1 || (t > 5.4 && t < 6.9)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.6);
    kit.auraY.update(t, { fire: ending ? 0.2 : !standing || t > 31.6 ? 0 : 0.4 + 0.6 * Math.max(win(5.8, 6.9), win(15.4, 16.2), win(19.0, 19.8), win(22.2, 26), win(29, 29.8)) });

    // ================= pets =================
    // eagle: circles above Red, dives at the viewer. [start, contact, back home]
    const home = new V3(4.4 + Math.sin(t * 0.9) * 0.6, 8.2 + Math.sin(t * 1.3) * 0.3, rz - 0.6), dives = [[9.75, DODGE, 11.9], [16.75, 17.2, 17.9], [20.95, 21.4, 22.1], [34.5, T.ko, 36.7]];
    let e = home.clone(), tuck = 0, claws = 0, epitch = 0, eyaw = 0;
    for (const [a, b, c] of dives) if (t > a && t < c) {
      const miss = b === DODGE, last = b === T.ko, tgt = new V3(0, miss ? 5.5 : last ? 4.6 : 5.6, last ? 5.0 : yz - 0.4), over = new V3(1.5, 8.8, tgt.z + 5);
      if (t < b) { const k = prog(a, b, (x) => x * x * x * 0.7 + x * 0.3), hi = new V3(home.x * 0.6, 9.6, home.z + 1); const k1 = Math.min(1, k * 2.4), k2 = Math.max(0, (k - 0.25) / 0.75); e = home.clone().lerp(hi, k1).lerp(tgt, k2 * k2); tuck = Math.min(1, k2 * 2) * 0.85; claws = k2; epitch = 0.75 * Math.sin(Math.PI * Math.min(1, k2 * 0.8)); }
      else { const m = b + (c - b) * 0.45; if (t < m) { const k = prog(b, m, A.ease.out); e = tgt.clone().lerp(over, k); tuck = 0.5 * (1 - k); epitch = -0.5 * (1 - k); eyaw = Math.PI * 0.6 * k * k; } else { const k = prog(m, c); e = over.clone().lerp(home, k); eyaw = Math.PI * (k < 0.8 ? 1 : 1 - (k - 0.8) * 5); } }
    }
    if (t > T.win && !ending) { const a = (t - T.win) * 1.5; e.set(Math.cos(a) * 2.2, 8.0, rz - 3.5 + Math.sin(a) * 2.2); e.lerp(home, 1 - prog(T.win, T.win + 0.8)); eyaw = -a; }
    if (ending) { e.set(1.2, 8.3, 11.0); eyaw = Math.PI; }
    kit.eagle.group.position.copy(e); kit.eagle.group.rotation.set(0, eyaw, 0); kit.eagle.set(1, t, { flap: 8, tuck, claws, pitch: epitch });
    // unicorn: stays behind its owner, rears up and heals
    const hk = Math.max(win(T.heal1 - 0.1, 14.5, 0.25), win(T.heal2, 20.45, 0.15));
    kit.uni.group.position.set(ending ? -7.2 : -2.5, ARENA_TOP, ending ? 11.5 : 8.6); kit.uni.group.rotation.set(0, Math.PI - (ending ? 0 : 0.25), 0); kit.uni.set(1, t, { rear: hk * 0.9, glow: hk });

    // ================= attack streams (poison / water), blood drain =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = new V3(0, ARENA_TOP + 3.6, rz + 0.5), chY = new V3(0, you.root.position.y + (standing ? (t > 31.4 ? 2.4 : 3.0) : 1.4), t > T.ko ? 5.5 : yz - 0.5);
    const DRK = [0xd9a8ff, 0x8a2aff, 0x4a10b0], FIR = [0xfff2b0, 0xffa020, 0xff3a10];
    const streams = [[6.05, 6.7, hY, chR, FIR, 1.35], [7.3, 7.9, hR, chY, DRK, 1.35], [15.62, 16.05, hY, chR, FIR, 1.25], [16.37, 16.8, hR, chY, DRK, 1.25], [19.27, 19.7, hY, chR, FIR, 1.25], [20.57, 21.0, hR, chY, DRK, 1.25], [29.22, 29.6, hY, chR, FIR, 1.2], [30.45, 31.1, hR, chY, DRK, 2.0]];
    const st = streams.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u) * sc; col.set(cols[p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + wob, A.lerp(from.y, to.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u) * sc, A.lerp(from.z, to.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * 0.6), sc > 1.5 ? 0.42 : 0.62, col);
    }
    fx.stream.commit();
    const dk = Math.max(win(7.95, 9.4, 0.25), win(16.7, 17.15), win(20.85, 21.3), win(31.0, 31.6));
    for (let i = 0; i < fx.drain.count; i++) {
      if (dk < 0.01) { fx.drain.hide(i); continue; }
      const [p0, p1, p2] = ph.drain[i], u = (t * 1.1 + p0) % 1, sw = Math.sin(u * 9 + p1 * 6.28 + t * 3) * (0.9 * Math.sin(Math.PI * u) + 0.15);
      col.set(p2 < 0.3 ? 0xff9aa0 : p2 < 0.75 ? 0xff2a3a : 0xa00818);
      fx.drain.set(i, sw, A.lerp(chY.y, chR.y + 0.4, u) + Math.sin(Math.PI * u) * 0.9 + Math.cos(u * 9 + p1 * 6.28) * 0.5, A.lerp(chY.z, chR.z, u), 0.3 + p1 * 0.3, dk * 0.95 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), col);
    }
    fx.drain.commit();
    // splash at each hit
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && ev[3] === 'crit' ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // healing: rainbow sparkles fly from the horn to the viewer and swirl up around him
    const horn = kit.uni.hornTip(new V3()), HC = [0xff8ad0, 0xffe08a, 0x8affc0, 0x9ad0ff, 0xffffff];
    S.healLight.position.set(-1.5, 4.5, yz - 1.5); S.healLight.intensity = hk * 9;
    for (let i = 0; i < fx.gold.count; i++) {
      if (hk < 0.01 || ending) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.8 + p1 * 0.4) + p0) % 1; col.set(HC[i % 5]);
      if (i % 2) fx.gold.set(i, A.lerp(horn.x, 0, u) + Math.sin(u * 8 + p2 * 6) * 0.35, A.lerp(horn.y, 4, u) + Math.sin(Math.PI * u) * 1.4, A.lerp(horn.z, yz, u), 0.34, hk * Math.sin(Math.PI * u), col);
      else { const a = p2 * 6.28 + t * 4; fx.gold.set(i, Math.cos(a) * 1.5, ARENA_TOP + u * 6.5, yz + Math.sin(a) * 1.5, 0.32, hk * Math.sin(Math.PI * u), col); }
    }
    fx.gold.commit();
    // eagle feathers at each contact
    const fe = [DODGE, 17.2, 21.4, T.ko].filter((x) => x <= t).pop(), fa = fe ? t - fe : 9;
    for (let i = 0; i < fx.feather.count; i++) {
      if (fa > 1.3 || ending) { fx.feather.hide(i); continue; }
      const [p0, p1, p2] = ph.feather[i], a = p0 * 6.28, d = (1 - Math.exp(-fa * 4)) * (1 + p1 * 2); col.set(i % 3 ? 0x7a5230 : 0xfaf4e6);
      fx.feather.set(i, Math.cos(a) * d + Math.sin(t * 5 + p2 * 6) * 0.2, 5.2 + p2 * 1.4 - fa * 1.8, (fe === T.ko ? 5 : yz) + Math.sin(a) * d, 0.24, 0.9 * (1 - fa / 1.3), col);
    }
    fx.feather.commit();
    // glowing fists of the rapid punches
    S.fists.forEach((s, i) => { const u = (t * 7 + i / 7) % 1; s.visible = fl > 0.05; s.position.set(((i * 37) % 5 - 2) * 0.32, 3.2 + ((i * 53) % 7) * 0.26, A.lerp(yz - 1.2, rz + 1.1, u)); s.scale.setScalar((0.7 + u * 0.7) * fl); s.material.opacity = 0.75 * Math.sin(Math.PI * u); });

    // dust: falls, landings after the crit
    const dusts = [[5.65, 0, 6], [13.05, 0, 6], [15.55, 0, -6], [26.5, 0, 5.5], [31.5, 0, 5.5], [T.koFall, 0, 7]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= bursts, KO stars =================
    const bA = EVENTS.filter(([b, , amt]) => amt < 0 && b <= t).pop(), BC = { weapon: 0x8a6420, fire: 0xb04a10, dark: 0x5a20b0, pet: 0x7a5020, crit: 0x8a3aff, ult: 0xb06a14 };
    kit.burstA.update(t, bA && !ending ? bA[0] : null, new V3(0, ARENA_TOP, bA && bA[1] === 'red' ? rz : t > T.ko ? 5 : yz), bA ? BC[bA[3]] : 0xffffff, !bA ? 1 : bA[3] === 'crit' ? 1.5 : bA[0] === T.ko ? 1.3 : 0.6);
    kit.burstB.update(t, t >= T.win && !ending ? T.win : null, new V3(0, ARENA_TOP, rz), 0xff3a3a, 1.1);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, yz + 5.4 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });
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
    const side = (z, z2 = z) => [{ pos: [-13, 3.0, z + 1.0], look: [0, 3.6, z], fov: 64 }, { pos: [-12, 3.3, z2 - 0.4], look: [0, 3.7, z2], fov: 64 }];
    const overY = [{ pos: [-6.4, 8.2, 18.6], look: [0, 3, -0.6], fov: 47 }, { pos: [-6.4, 7.2, 17.2], look: [0, 3, -1.4], fov: 46 }], overR = [{ pos: [-6.6, 8.6, -13.4], look: [0.2, 3.2, 3], fov: 47 }, { pos: [-6.6, 7.6, -12.2], look: [0, 3.3, 3.6], fov: 46 }];
    const cuts = [
      [0, 2.1, { pos: [-5.0, 8.6, 20.5], look: [0.5, 3, 0], fov: 50 }, { pos: [-11.8, 4.0, 5.6], look: [0, 3.4, 0], fov: 55 }, inOut],
      [2.1, 5.3, ...side(0)], [5.3, 6.95, ...overY], [6.95, 7.9, ...overR],
      [7.9, 9.6, { pos: [-6.4, 4.2, 2.6], look: [0, 4.2, -5.6], fov: 48 }, { pos: [-5.0, 3.8, 1.2], look: [0, 4.5, -6.2], fov: 45 }],
      [9.6, 10.35, { pos: [-7.6, 6.6, 15.5], look: [0.4, 5.2, -2], fov: 54 }, { pos: [-7.6, 6.0, 15], look: [0.2, 5.2, 0], fov: 54 }],
      [10.35, 12.0, { pos: [-12.6, 2.4, 3.6], look: [0, 4.6, 5.0], fov: 56 }, { pos: [-11.6, 2.4, 5.0], look: [0, 4.6, 5.6], fov: 55 }],
      [12.0, 13.0, ...side(-3.6)],
      [13.0, 14.5, { pos: [-5.6, 4.0, -3.4], look: [-1.1, 3.9, 6.6], fov: 48 }, { pos: [-4.6, 4.0, -2.2], look: [-1.0, 4.1, 6.6], fov: 47 }],
      [14.5, 15.45, ...side(3.4)], [15.45, 16.2, ...overY], [16.2, 17.6, ...overR], [17.6, 19.05, ...side(-3.4)], [19.05, 19.7, ...overY],
      [19.7, 20.4, { pos: [-5.6, 4.0, -3.4], look: [-1.1, 3.9, 6.6], fov: 48 }, { pos: [-4.9, 4.0, -2.6], look: [-1.0, 4.1, 6.6], fov: 47 }],
      [20.4, 21.85, ...overR],
      [21.85, 23.75, { pos: [-5.6, 1.7, -3.0], look: [0, 4.2, 5.5], fov: 52 }, { pos: [-3.8, 1.8, -0.6], look: [0, 4.6, 5.8], fov: 52 }],
      [23.75, 26.2, { pos: [-12.6, 3.0, -3.2], look: [0, 3.6, -4.0], fov: 62 }, { pos: [-10.8, 3.4, -5.2], look: [0, 3.8, -4.3], fov: 60 }],
      [26.2, 28.0, { pos: [-3.6, 2.4, 2.4], look: [0, 4.3, -6.4], fov: 50 }, { pos: [-2.6, 2.6, 0.8], look: [0, 4.6, -6.4], fov: 47 }],
      [28.0, 28.95, ...side(3.0)], [28.95, 29.65, ...overY],
      [29.65, 31.6, { pos: [-9.6, 4.4, -9.6], look: [0, 3.8, 0.4], fov: 55 }, { pos: [-8.0, 4.0, -6.4], look: [0, 3.2, 3.4], fov: 52 }],
      [31.6, 34.15, { pos: [-6.4, 3.4, -4.4], look: [0, 3.0, 5.4], fov: 52 }, { pos: [-4.8, 3.2, -2.6], look: [0, 3.2, 5.4], fov: 50 }, inOut],
      [34.15, 35.2, { pos: [-7.4, 6.2, 15.5], look: [0.4, 4.8, -2], fov: 54 }, { pos: [-7.4, 5.8, 15], look: [0.2, 4.8, 0], fov: 54 }],
      [35.2, 36.8, { pos: [-12.4, 2.4, 3.0], look: [0, 3.8, 4.8], fov: 56 }, { pos: [-11.4, 3.0, 5.0], look: [0, 3.0, 5.8], fov: 54 }, A.ease.out],
      [36.8, 40.6, { pos: [-5.6, 1.9, 5.0], look: [0, 5.2, -6], fov: 54 }, { pos: [-3.4, 2.6, 4.2], look: [0, 5.0, -6], fov: 51 }],
      [40.6, T.end, { pos: [-3.4, 3.6, 2.6], look: [0, 4.9, -6], fov: 52 }, { pos: [-2.8, 4.0, 1.4], look: [0, 5.0, -6], fov: 49 }],
    ];
    const cu = cuts.find(([a, b]) => t >= a && t < b);
    if (cu) cam = move(...cu);
    else cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 ? shakeAt(te, 0.05 + Math.min(0.2, -amt * 0.012), 0.4) : 0), 0) + shakeAt(T.crit, 0.35, 0.7) + shakeAt(T.koFall, 0.25) + win(T.charge, 23.75, 0.5) * 0.05;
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
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, poisoned: false, low: hp.you < 45 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > 23.5 }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'crit' ? 1.6 : n.kind === 'ult' ? 0.62 : 0.95;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (n.who === 'you' && !standing ? 3.4 : 5.6), n.who === 'red' ? rz : (t > T.ko ? 5 : yz)).project(camera);
      if (cu && cu[0] > n.t && (v.z > 1 || Math.abs(v.x) > 0.95)) { n.item.set({ opacity: 0 }); continue; }   // their fighter left the frame
      const side = n.who === 'red' ? -1 : 1, off = n.kind === 'heal' ? -40 : 70;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * off)), y = Math.min(1340, Math.max(480, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    H.flash.set({ opacity: Math.max(0, 0.28 * (1 - (t - T.crit) / 0.16) * (t >= T.crit ? 1 : 0), 0.35 * (1 - (t - T.ko) / 0.16) * (t >= T.ko ? 1 : 0)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(H.drainT, 7.95, 9.35, { rot: -0.05 }); pop(H.dodgeT, 10.85, 11.75, { rot: -0.08 }); pop(H.healT, 13.35, 14.3, { rot: 0.05 });
    pop(H.ultT, 23.5, 24.2, { rot: 0.04 }); pop(H.left, 26.97, 27.9, { rot: -0.04 }); pop(H.crit, T.crit, 31.45, { rot: -0.06 });
    pop(H.two, T.nine, 34.1); H.two.set({ scale: H.two.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.1, 36.6, { rot: -0.06 });
    pop(H.winT, T.win, 40.3, { rot: -0.04 }); pop(H.card, T.card, T.end - 0.3); pop(H.who, T.who, T.end - 0.3, { rot: -0.05 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
