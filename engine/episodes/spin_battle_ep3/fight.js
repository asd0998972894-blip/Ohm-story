// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit and heal below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 3b091edd...), only timed here
// (check: node episodes/2026-12-25_spin_battle_ep3/check_log.mjs).
// Red (z < 0, left on screen): slime + earth + bat + dog + meteor.  Viewer (z > 0, right): human + fire + sword + frog + meteor.
// Unlike EP2, moves are not keyed by hand: ACTS says who does what when, and poses, dashes, pets and effects are built from it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 65.9;
export const T = {
  callY: 31.0, fallY: 34.1, boomY: 35.15, callR: 39.0, fallR: 42.15, boomR: 42.95, eleven: 46.9, ko: 52.6, koFall: 53.35, win: 53.9,
  card: 55.9, end: 58.3, you: 61.4, follow: 62.75, make: 63.85,
};
const MAX = { red: 230, you: 200 };
const ROUND_AT = [0.2, 7.3, 13.0, 14.9, 17.55, 20.2, 24.1, 25.85, 30.2, 34.1, 41.2, 47.9];
// [time, who gets it, amount (negative = damage), kind, critical] in the exact order of the log
export const EVENTS = [
  [2.2, 'red', -11, 'weapon'], [3.75, 'you', -10, 'weapon'], [5.85, 'red', 8, 'heal'],
  [8.75, 'red', -18, 'power'], [10.0, 'red', -5, 'pet'], [11.25, 'you', -13, 'power'], [12.1, 'you', -6, 'pet'], [12.75, 'red', 8, 'heal'],
  [13.6, 'red', -11, 'weapon'], [14.35, 'you', -10, 'weapon'], [14.65, 'red', 8, 'heal'],
  [15.4, 'red', -21, 'power'], [15.95, 'red', -4, 'pet'], [16.65, 'you', -12, 'power'], [17.15, 'you', -6, 'pet'], [17.4, 'red', 8, 'heal'],
  [18.25, 'red', -19, 'weapon', 1], [19.65, 'you', -11, 'weapon'], [19.95, 'red', 8, 'heal'],
  [20.75, 'red', -18, 'power'], [21.25, 'red', -5, 'pet'], [22.65, 'you', -19, 'power', 1], [23.55, 'you', -11, 'pet', 1], [23.95, 'red', 8, 'heal'],
  [24.65, 'red', -13, 'weapon'], [25.35, 'you', -8, 'weapon'], [25.65, 'red', 8, 'heal'],
  [27.15, 'red', -38, 'power', 1], [28.2, 'red', -5, 'pet'], [28.95, 'you', -14, 'power'], [29.55, 'you', -7, 'pet'], [29.9, 'red', 8, 'heal'],
  [33.4, 'you', -8, 'weapon'], [33.75, 'red', 8, 'heal'],
  [35.15, 'red', -41, 'ult'], [37.35, 'red', -19, 'power'], [37.95, 'red', -4, 'pet'], [40.95, 'red', 8, 'heal'],
  [41.75, 'red', -10, 'weapon'], [42.95, 'you', -43, 'ult'], [45.25, 'you', -11, 'weapon'], [45.6, 'red', 8, 'heal'],
  [49.5, 'red', -33, 'power', 1], [50.3, 'red', -5, 'pet'], [52.6, 'you', -13, 'power'],
];
const OTHER = { red: 'you', you: 'red' }, HOME = { red: -5.5, you: 5.5 }, SGN = { red: -1, you: 1 }, REACH = 3.6;
// who attacks, taken from the same table: [time, attacker, kind, critical]
const ACTS = EVENTS.filter((e) => e[2] < 0).map(([t, who, , kind, crit]) => [t, OTHER[who], kind, !!crit]);
const acts = (who, kind) => ACTS.filter((a) => a[1] === who && a[2] === kind);
const DOWN = { red: [[T.boomY, 35.75, 36.45, 37.0]], you: [[T.boomR, 43.55, 44.2, 44.75], [T.ko, T.koFall, 999, 999]] };   // knocked flat: [hit, on the floor, starts getting up, up]

const lin = (x) => x;

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  wind: { shoulderR: [-2.7, 0, -0.4], elbowR: [-0.45, 0, 0], torso: [-0.12, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strike: { shoulderR: [-0.85, 0, 0.25], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  windSide: { shoulderR: [-1.2, 0, -1.5], elbowR: [-0.7, 0, 0], torso: [0, -0.75, 0], head: [0, 0.55, 0], shoulderL: [-0.9, 0, -0.2], elbowL: [-0.9, 0, 0], ...legsWide },
  swingSide: { shoulderR: [-1.35, 0, 0.65], elbowR: [-0.05, 0, 0], torso: [0.12, 0.75, 0], head: [0, -0.5, 0], shoulderL: [-0.7, 0, 0.5], elbowL: [-0.4, 0, 0], ...legsWide },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.3, 0, -0.2], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [0.2, 0, -0.35], ...legsWide },
  pull: { torso: [0.45, 0, 0], head: [-0.25, 0, 0], shoulderL: [-0.7, 0, 0.25], shoulderR: [-0.7, 0, -0.25], hipL: [-0.7, 0, 0.1], kneeL: [1.0, 0, 0], hipR: [-0.7, 0, -0.1], kneeR: [1.0, 0, 0], hipsY: -0.45 },
  lift: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.25, 0, 0], torso: [-0.15, 0, 0], ...legsWide },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], ...legsWide },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.35 },
  call: { shoulderL: [-2.6, 0, 0.75], shoulderR: [-2.6, 0, -0.75], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.45, 0, 0], torso: [-0.18, 0, 0], ...legsWide },
  flex: { shoulderL: [-0.5, 0, 1.35], elbowL: [-1.9, 0, 0], shoulderR: [-0.5, 0, -1.35], elbowR: [-1.9, 0, 0], head: [-0.15, 0, 0.06], torso: [-0.06, 0, 0] },
  guard: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [-0.3, 0, 0], ...legsWide },
  fly: { shoulderL: [-2.4, 0, 0.6], shoulderR: [-2.4, 0, -0.6], hipL: [-0.7, 0, 0.3], hipR: [-0.4, 0, -0.3], kneeL: [0.6, 0, 0], kneeR: [0.6, 0, 0], head: [-0.4, 0, 0], torso: [-0.2, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  tired: { torso: [0.5, 0, 0], head: [-0.15, 0, 0], shoulderL: [-0.55, 0, 0.1], elbowL: [-0.3, 0, 0], shoulderR: [-0.55, 0, -0.1], elbowR: [-0.3, 0, 0], hipL: [-0.45, 0, 0.1], kneeL: [0.6, 0, 0], hipR: [-0.45, 0, -0.1], kneeR: [0.6, 0, 0], hipsY: -0.15 },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
// extra moments that are not attacks: [from, to, pose]
const MOMENTS = {
  red: [[4.75, 7.1, P.flex], [T.callY + 0.6, 32.6, 'lookUp'], [T.fallY, T.boomY - 0.05, P.guard], [T.callR, 40.7, P.call], [T.fallR + 0.05, 42.8, 'armsCrossed'], [43.6, 44.5, 'armsCrossed'], [46.0, 48.6, 'armsCrossed'], [T.win, 54.9, 'victory'], [55.3, 70, 'armsCrossed']],
  you: [[5.2, 7.0, 'alert'], [T.callY, 32.75, P.call], [T.fallY, 35.0, P.point], [35.4, 36.7, 'victory'], [38.8, 40.8, 'lookUp'], [T.fallR + 0.05, T.boomR - 0.05, P.guard], [45.8, 48.3, P.tired], [51.0, 52.45, P.guard]],
};
function poseTrack(who) {
  const segs = [];                                                                  // each: list of keys, first and last = 'fightReady'
  for (const [t, a, kind, crit] of ACTS) {
    if (a === who && kind === 'weapon') { const [w, s] = who === 'red' ? [P.windSide, P.swingSide] : [P.wind, P.strike]; segs.push([[t - 0.4, w], [t - 0.1, w], [t + 0.02, s], [t + 0.24, s]]); }
    if (a === who && kind === 'power' && who === 'you') segs.push([[t - 0.55, P.castW], [t - 0.36, P.castW], [t - 0.26, P.cast], [t + (crit ? 0.6 : 0.3), P.cast]]);
    if (a === who && kind === 'power' && who === 'red') { const g = t === T.ko ? 0.9 : crit ? 0.45 : 0; segs.push([[t - 0.95 - g, P.pull], [t - 0.62, P.lift], [t - 0.4, P.lift], [t - 0.22, P.hurl], [t + 0.05, P.hurl]]); }
    if (a !== who && crit) segs.push([[t + 0.1, P.blown], [t + 0.5, P.blown]]);
  }
  for (const [a, b, p] of MOMENTS[who]) segs.push([[a, p], [b, p]]);
  for (const [a, b, c, d] of DOWN[who]) segs.push([[a + 0.12, P.fly], [b, P.lying], [Math.min(c, 70), P.lying], [Math.min(d, 71), 'crouch']]);
  segs.sort((x, y) => x[0][0] - y[0][0]);
  const out = [[0, 'fightReady']];
  segs.forEach((s) => {
    const last = out[out.length - 1][0], a = s[0][0], gap = a - last;
    if (gap > 0.55) out.push([last + 0.25, 'fightReady'], [a - 0.22, 'fightReady']);
    for (const k of s) if (k[0] > out[out.length - 1][0] + 0.02) out.push(k);
  });
  out.push([out[out.length - 1][0] + 0.3, 'fightReady']);
  return out;
}
const TRACK = { red: poseTrack('red'), you: poseTrack('you') };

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
    const you = createViewer({ name: '@ธัญชนก', accent: 'yellow' }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      slime: F.slimeKit(red), bat: F.batKit(red, 'R'), dog: F.dogKit(red, { pos: [-2.4, 0, -1] }), auraR: F.createAura(scene, red, { seed: 8 }), stones: F.stonesKit(scene, red),
      sword: F.swordKit(you, 'R'), frog: F.frogKit(you, { pos: [2.4, 0, -1.9], size: 0.95 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }), meteor: F.createMeteor(scene, { size: 2.3, trail: 300 }),
    };
    scene.attach(kit.dog.group); scene.attach(kit.frog.group);                                    // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 420), splash: F.createParticles(scene, 180), heal: F.createParticles(scene, 90), smoke: F.createParticles(scene, 220, { soft: true }), dust: F.createParticles(scene, 120, { soft: true }), pull: F.createParticles(scene, 160) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));
    // the thrown rock and the pieces it breaks into
    const boulder = F.rock(1, 3, 0x8f6d4c); scene.add(boulder);
    const chips = Array.from({ length: 14 }, (_, i) => { const m = F.rock(0.16 + r() * 0.24, i + 1, i % 2 ? 0x9a7450 : 0x75583c); scene.add(m); return { m, v: [(r() - 0.5) * 8, 2 + r() * 6, (r() - 0.5) * 8], spin: [r() * 12, r() * 12, 0] }; });
    // a bright swipe behind the sword / bat (seen from the side camera)
    const slash = new THREE.Mesh(new THREE.RingGeometry(2.75, 3.3, 48, 1, 0, 1.7), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(slash);
    // meteor impacts: shell, shock ring, cracks, debris
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const debris = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crackTex = crackTexture(), cracks = ['red', 'you'].map((w) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 9.5), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, opacity: 0 })); c.rotation.x = -Math.PI / 2; c.rotation.z = w === 'red' ? 0 : 2; c.position.set(0, ARENA_TOP + 0.02, HOME[w]); c.renderOrder = 2; scene.add(c); return c; });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a2a).multiplyScalar(1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
    const boomLight = new THREE.PointLight(0xff8a30, 0, 40, 1.2); scene.add(boomLight);
    const faceLight = new THREE.PointLight(0xffd8b8, 0, 9, 1.4); scene.add(faceLight);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🟢', '🪨', '🏏', '🐶', '☄️'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'ธัญชนก', color: '#ffd21a', icons: ['🧑', '🔥', '🗡️', '🐸', '☄️'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const nums = EVENTS.map(([t, who, amt, kind, crit]) => {
      const big = crit || kind === 'ult', size = kind === 'heal' ? 84 : kind === 'ult' ? 220 : crit ? 170 : kind === 'pet' ? 96 : 126;
      const color = kind === 'heal' ? '#8dff9a' : big ? '#ffe14a' : kind === 'pet' ? '#ffd08a' : kind === 'power' ? (who === 'red' ? '#ffb05a' : '#f0d0a0') : '#ffffff';
      return { t, who, kind, big, item: hud.add(textCanvas(kind === 'heal' ? `💚+${amt}` : `${amt}`, { size, color, stroke: kind === 'heal' ? '#06240c' : '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const critOpt = { size: 170, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 };
    const callouts = [                                                                            // [item, in, out, tilt]
      [big('สไลม์ฟื้นเลือดเอง!', { size: 100, color: '#8dff9a', stroke: '#06240c', strokeWidth: 18, y: 470 }), 5.85, 7.1, -0.04],
      [big('🔥 แพ้ไฟ! ×1.3', { size: 124, color: '#ffb05a', stroke: '#3a0a00', strokeWidth: 20, y: 470 }), 8.8, 10.0, -0.05],
      [big('คริติคอล!', critOpt), 18.27, 19.15, -0.06], [big('คริติคอลคืน!', { ...critOpt, size: 140 }), 22.67, 23.9, 0.05], [big('คริติคอล!', critOpt), 27.17, 28.2, -0.06],
      [big('☄️ เรียกอุกกาบาต!', { size: 112, color: '#ffc24a', stroke: '#4a0a00', strokeWidth: 20, y: 470 }), 31.72, 33.0, 0.04],
      [big('ตูม!!', { size: 240, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 30, y: 500 }), T.boomY, 36.6, -0.06],
      [big('☄️ เรดก็มี!', { size: 140, color: '#ffc24a', stroke: '#4a0a00', strokeWidth: 22, y: 470 }), 39.73, 41.0, -0.04],
      [big('ตูม!!', { size: 240, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 30, y: 500 }), T.boomR, 44.3, 0.06],
      [big('HP 11', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 }), T.eleven, 47.75, 0],
      [big('คริติคอล!', critOpt), 49.52, 50.5, -0.06],
      [big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 }), T.ko + 0.1, 53.7, -0.06],
      [big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 }), T.win, T.end - 0.3, -0.04],
      [big('เรดเหลือ 38 / 230', { size: 104, color: '#ffffff', stroke: '#3a0000', strokeWidth: 16, bg: '#c8262a', border: '#ffffff', pad: 24, radius: 26, y: 450 }), T.card + 0.2, T.end - 0.3, 0.04],
      [big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 }), T.end + 0.2, T.you - 0.2, 0],
      [big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 }), T.end + 1.95, T.you - 0.2, 0],
      [big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 }), T.you, 99, 0],
      [big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 }), T.make, 99, 0],
    ];
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, lights, red, you, ohm, tagBase, kit, fx, ph, boulder, chips, slash, debris, cracks, shell, wave, boomLight, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, callouts, btn, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col, lights } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const ending = t >= T.end, body = { red, you }, z = {}, y = {}, th = {}, run = {}, kick = {};

    // the sky goes dark and red while a meteor is on its way
    const dread = Math.max(win(T.callY, T.boomY + 0.3, 0.6), win(T.callR, T.boomR + 0.3, 0.6));
    lights.key.intensity = 2.6 - dread * 1.7; lights.hemi.intensity = 1.1 - dread * 0.5; lights.rim.color.set(0xd0a0ff).lerp(col.set(0xff5a1a), dread); lights.rim.intensity = 2.1 + dread * 1.8;

    // ================= bodies: dashes, knock-back, falls (all from ACTS / DOWN) =================
    const HALF = 3.1, FLAT = 0.68;
    for (const who of ['red', 'you']) {
      const s = SGN[who], home = HOME[who]; let zz = home + s * 3.5 * (1 - prog(0.3, 1.45)), yy = 0, rr = win(0.3, 1.45, 0.1);
      for (const [ta] of acts(who, 'weapon')) {
        const go = prog(ta - 0.5, ta - 0.12, (x) => x * (1.6 - 0.6 * x)), back = prog(ta + 0.27, ta + 0.68, lin), k = go * (1 - A.ease.inOut(back));
        zz = A.lerp(zz, HOME[OTHER[who]] + s * REACH, k); if (back > 0 && back < 1) yy = Math.sin(Math.PI * back) * 1.3; rr = Math.max(rr, go > 0 && go < 1 ? 1 : 0);
      }
      kick[who] = EVENTS.reduce((q, [te, w, amt, kind]) => q + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'pet' ? 0.6 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
      for (const [te, w, amt, , crit] of EVENTS) if (w === who && crit && amt < 0) zz += s * 2.6 * prog(te, te + 0.4, A.ease.out) * (1 - prog(te + 0.75, te + 1.3));   // criticals push back
      zz += s * kick[who] * 0.5;
      let ang = 0;
      for (const [a, b, c, d] of DOWN[who]) {
        if (t < a || t > d) continue;
        const z0 = home, flat = z0 + s * 2.2;
        if (t < c) { const k = prog(a, b, lin); ang = Math.PI / 2 * k * k * (3 - 2 * k); const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.2, cz = A.lerp(z0, flat, k); yy = cy - HALF * Math.cos(ang); zz = cz - s * HALF * Math.sin(ang); }
        else { const k = prog(c, d); ang = Math.PI / 2 * (1 - k); const cy = A.lerp(FLAT, HALF, k), cz = A.lerp(flat, z0, k); yy = cy - HALF * Math.cos(ang); zz = cz - s * HALF * Math.sin(ang); }
        if (t > b && t < b + 0.3) yy += Math.sin(Math.PI * (t - b) / 0.3) * 0.35;
      }
      z[who] = zz; y[who] = yy; th[who] = ang; run[who] = rr;
    }
    const standing = { red: th.red < 0.05, you: th.you < 0.05 };
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP + (ending ? 0 : y.red), ending ? 9.8 : z.red); red.root.rotation.set(ending ? 0 : -th.red, ending ? Math.PI : t > T.win - 0.3 ? -0.5 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + (ending ? 0 : y.you), ending ? 9.8 : z.you); you.root.rotation.set(ending ? 0 : th.you, Math.PI, 0);
    you.root.visible = t < T.you + 0.12; if (!you.root.visible) you.root.position.y = -30;
    const shiver = { red: 0, you: (t > 45.8 && t < 48.2 ? 0.035 : 0) };
    for (const who of ['red', 'you']) {
      let p = A.blendPose(A.poseAt(TRACK[who], t), A.walk(t + (who === 'you' ? 0.2 : 0), { run: true, speed: 2.1 }), Math.min(1, run[who]) * (acts(who, 'weapon').some(([ta]) => t > ta - 0.5 && t < ta) ? 0.45 : 1));
      if (ending) p = who === 'you' ? P.rubHead : A.POSES.armsCrossed;
      const m = who === 'red' ? 1 : -1, kk = kick[who];
      if (standing[who] || ending) p = A.addPose(p, A.idle(t + (who === 'red' ? 1.3 : 0), 0.7));
      body[who].setPose(A.addPose(p, { torso: [-0.35 * kk, 0.25 * m * kk, Math.sin(t * 55) * shiver[who]], head: [-0.4 * kk, 0, 0.15 * m * kk] }));
    }
    const hurt = (who) => EVENTS.some(([te, w, amt]) => w === who && amt < 0 && t >= te && t < te + 0.45);
    red.setExpression(ending ? 'smirk' : t > T.win - 0.1 ? (t < 55 ? 'happy' : 'smirk') : t > T.fallY && t < T.boomY + 0.1 ? 'scared' : t > T.boomY && t < 37 ? 'sad' : hurt('red') ? 'surprised' : t > 4.5 && t < 7.1 ? 'smirk' : t > T.callR && t < 44.6 ? 'smirk' : t > 45.6 && t < 48.9 ? 'smirk' : 'angry', A.isBlinking(t, 2));
    you.setExpression(ending ? 'sad' : t > T.ko ? 'sad' : t > T.fallR && t < T.boomR + 0.1 ? 'scared' : t > T.boomR && t < 44.8 ? 'sad' : hurt('you') ? 'surprised' : t > 4.9 && t < 7.2 ? 'surprised' : t > 35.2 && t < 36.8 ? 'happy' : t > 38.9 && t < 41 ? 'scared' : t > 45.7 && t < 48 ? 'sad' : t > 50.9 ? 'scared' : 'angry', t > T.koFall && !ending ? true : A.isBlinking(t));
    S.faceLight.position.set(-2.4, ARENA_TOP + 5.2, z.you - 3.4); S.faceLight.intensity = ending ? 0 : 9 * (1 - dread * 0.6);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    you.tag.visible = standing.you && !ending && (t < 1.4 || (t > 7.3 && t < 9.7) || (t > 20.2 && t < 21.3)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.6);

    // ---- what they rolled
    kit.slime.set(1, t, { wobble: Math.min(1, kick.red + win(5.7, 7.0, 0.3) * 0.35), ground: standing.red && y.red < 0.3 });
    kit.bat.set(1); kit.sword.set(1);
    const casting = (who) => ACTS.reduce((m, [ta, a, kind]) => Math.max(m, a === who && kind === 'power' ? win(ta - 0.7, ta + 0.6) : 0), 0);
    kit.auraY.update(t, { fire: ending ? 0.2 : standing.you ? Math.max(0.3 + 0.5 * casting('you'), win(48.1, 50.1, 0.4)) : 0 });
    kit.auraR.update(t, { earth: ending ? 0.2 : standing.red ? 0.35 + 0.6 * casting('red') : 0 });
    kit.stones.set(ending || !standing.red ? 0 : 1, t);

    // ================= pets =================
    let dx = -2.5, dz = HOME.red - 0.6, dy = 0, dr = run.red > 0.5 && t < 2 ? 1 : 0, howl = 0;
    if (t < 1.45) dz = z.red - 0.6;
    for (const [tb] of acts('red', 'pet')) if (t > tb - 0.5 && t < tb + 0.75) { const k = t < tb ? prog(tb - 0.5, tb, (x) => x * x * 0.4 + x * 0.6) : 1 - prog(tb + 0.2, tb + 0.75); dx = A.lerp(-2.5, -0.7, k); dz = A.lerp(HOME.red - 0.6, HOME.you - 2.3, k); dy = t > tb - 0.22 && t < tb + 0.2 ? Math.sin(Math.PI * (t - tb + 0.22) / 0.42) * 1.6 : 0; dr = 1; }
    if (t > T.win && !ending) { howl = win(T.win + 0.1, T.win + 1.4, 0.3); dy = Math.abs(Math.sin((t - T.win) * 6)) * 0.35; }
    if (ending) { dx = 1.7; dz = 5.0; }
    kit.dog.group.position.set(dx, ARENA_TOP + dy, dz); kit.dog.group.rotation.set(0, ending ? Math.PI : t > T.win ? -0.7 * prog(T.win, T.win + 0.4) : 0, 0); kit.dog.set(1, t, { run: dr, howl });
    let fz = HOME.you + 0.7 + (t < 1.45 ? z.you - HOME.you : 0), fx0 = -2.5, hop = t < 1.45 ? Math.abs(Math.sin(t * 9)) : 0, tongue = 0, pitch = 0;
    for (const [tb] of acts('you', 'pet')) if (t > tb - 0.5 && t < tb + 0.8) { const k = t < tb ? prog(tb - 0.5, tb - 0.12) : 1 - prog(tb + 0.25, tb + 0.8); fz = A.lerp(HOME.you + 0.7, -0.8, k); fx0 = A.lerp(-2.5, -0.7, k); hop = k > 0 && k < 1 ? Math.sin(Math.PI * k) : 0; pitch = -0.42 * k; tongue = 4.6 * Math.max(0, 1 - Math.abs(t - tb) / 0.18); }
    if (t > 51.15) fx0 = 2.8;                                                                     // off camera: step out of the way of the K.O.
    if (ending) { fx0 = -3.0; fz = 5.0; }
    kit.frog.set(1, t, { hop, tongue }); kit.frog.body.rotation.x = pitch;
    kit.frog.group.position.set(fx0, ARENA_TOP + hop * 1.3, fz); kit.frog.group.rotation.set(0, Math.PI, 0);

    // ================= fire stream (viewer) =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hY = F.handOf(you, 'L').getWorldPosition(new V3()), ch = { red: new V3(0, ARENA_TOP + (standing.red ? 3.5 : 1.2), z.red + 0.4), you: new V3(0, ARENA_TOP + (standing.you ? 3.5 : 1.2), (standing.you ? z.you : HOME.you + 2) - 0.4) };
    const st = acts('you', 'power').map(([ta, , , c]) => [ta - 0.3, ta + (c ? 0.6 : 0.3), c ? 1.9 : 1.15]).find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.28 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.3 * (0.3 + u) * sc; col.set(u < 0.2 || p2 < 0.15 ? 0xfff0b0 : p2 < 0.6 ? 0xffa020 : 0xff3a10);
      fx.stream.set(i, A.lerp(hY.x, ch.red.x, u) + wob, A.lerp(hY.y, ch.red.y, u) + Math.sin(Math.PI * u) * 0.5 + Math.cos(t * 17 + p2 * 30) * 0.32 * (0.3 + u) * sc, A.lerp(hY.z, ch.red.z, u), (0.5 + p1 * 0.7) * sc * (0.5 + u * 0.8), sc > 1.5 ? 0.42 : 0.6, col);
    }
    fx.stream.commit();

    // ================= the thrown rock (Red): rises out of the floor, flies, breaks =================
    const th0 = acts('red', 'power').find(([ta, , , c]) => t > ta - (ta === T.ko ? 1.9 : c ? 1.4 : 0.95) && t < ta + 1.1);
    S.boulder.visible = false; S.chips.forEach(({ m }) => { m.visible = false; });
    if (th0 && !ending) {
      const [ta, , , c] = th0, sz = ta === T.ko ? 1.9 : c ? 1.5 : 0.95, lead = ta === T.ko ? 1.8 : c ? 1.3 : 0.9, over = new V3(0, ARENA_TOP + 6.6 + sz, HOME.red + 0.4);
      if (t < ta) {
        const up = prog(ta - lead, ta - 0.5), f = prog(ta - 0.3, ta, lin), low = new V3(-0.4, ARENA_TOP - sz, HOME.red + 2.2);
        S.boulder.visible = true; S.boulder.scale.setScalar(sz * Math.min(1, 0.4 + up)); S.boulder.position.lerpVectors(low, over, up).lerp(ch.you, f); S.boulder.position.y += Math.sin(Math.PI * f) * 0.8; S.boulder.rotation.set(t * 1.5 + f * 7, t, 0);
      } else S.chips.forEach(({ m, v, spin }, i) => { const a = t - ta; m.visible = a < 1.0 && (c || ta === T.ko || i < 9); m.position.set(ch.you.x + v[0] * a * 0.6, Math.max(ARENA_TOP + 0.1, ARENA_TOP + 3.4 + v[1] * a - 11 * a * a), HOME.you - 0.6 + v[2] * a * 0.6); m.scale.setScalar(sz * (1 - prog(ta + 0.7, ta + 1.0))+1e-3); m.rotation.set(spin[0] * a, spin[1] * a, 0); });
    }

    // ================= hit sparks, slashes, bursts, heals =================
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev && !ending ? t - ev[0] : 9, sn = ev && (ev[4] || ev[3] === 'ult') ? 1.8 : ev && ev[3] === 'pet' ? 0.6 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn * 0.6) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ch[ev[1]], a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(ev[3] === 'power' ? (ev[1] === 'red' ? 0xff8a2a : 0xe0b070) : ev[1] === 'red' ? 0x6af07a : 0xffe14a); if (i % 4 === 0) col.set(0xffffff);   // a hit slime splashes green
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.36 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    const sl = ACTS.find(([ta, , kind]) => kind === 'weapon' && t > ta - 0.08 && t < ta + 0.22);
    S.slash.visible = !!sl; if (sl) { const k = (t - sl[0] + 0.08) / 0.3, me = sl[1], s = SGN[me]; S.slash.position.set(-0.7, ARENA_TOP + 3.4, z[me] - s * 0.6); S.slash.rotation.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0); S.slash.rotateZ(2.4 - k * 2.8); S.slash.scale.setScalar(sl[3] ? 1.35 : 1); S.slash.material.color.set(sl[3] ? 0xffd84a : me === 'you' ? 0xbfe4ff : 0xffcf90); S.slash.material.opacity = 0.55 * Math.sin(Math.PI * Math.min(1, k)); }
    const bA = ACTS.filter(([ta, , kind]) => kind !== 'ult' && ta <= t).pop();
    if (bA && !ending) { const tg = OTHER[bA[1]], c = bA[2] === 'power' ? (bA[1] === 'you' ? 0xb04a10 : 0x7a5a30) : 0x6a4e10; kit.burstA.update(t, bA[0], new V3(0, ARENA_TOP, z[tg]), c, bA[0] === T.ko ? 1.3 : bA[3] ? 1.1 : bA[2] === 'pet' ? 0.35 : 0.5); } else kit.burstA.update(t, null, red.root.position);
    kit.burstB.update(t, t >= T.win && !ending ? T.win : null, red.root.position, 0xff3a3a, 1.1);
    const hl = EVENTS.filter(([te, , , kind]) => kind === 'heal' && te - 0.15 <= t).pop(), ha = hl && !ending ? t - hl[0] + 0.15 : 9, hd = hl && hl[0] === 5.85 ? 1.7 : 0.8;
    for (let i = 0; i < fx.heal.count; i++) {
      if (ha > hd) { fx.heal.hide(i); continue; }
      const [p0, p1, p2] = ph.heal[i], u = (ha / hd * 1.3 + p0) % 1, a = p1 * 6.28 + u * 3; col.set(i % 3 ? 0x5aff7a : 0xe0ffe0);
      fx.heal.set(i, Math.cos(a) * (1.5 + p2 * 0.5), ARENA_TOP + u * 6.4, z.red + Math.sin(a) * (1.5 + p2 * 0.5), 0.3 + p2 * 0.25, Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, ha / hd)), col);
    }
    fx.heal.commit();

    // ================= meteors =================
    const M = t < 37 ? { call: T.callY, fall: T.fallY, boom: T.boomY, to: 'red', by: 'you' } : { call: T.callR, fall: T.fallR, boom: T.boomR, to: 'you', by: 'red' }, sd = SGN[M.by];
    {
      const target = new V3(0, ARENA_TOP + 2.2, HOME[M.to]), far = new V3(11, 46, -sd * 40), hi = new V3(3.5, 40, sd * 34), lo = new V3(2.5, 25, sd * 25), on = t > M.call + 0.35 && t < M.boom;
      const pos = new V3(), from = new V3(); let sc = 1;
      if (t < M.fall) { const k = prog(M.call + 0.35, M.fall, lin); pos.lerpVectors(hi, lo, k); from.copy(hi).add(new V3(5, 22, sd * 12)); sc = 0.5 + 1.1 * k; }
      else { const k = prog(M.fall, M.boom, (x) => Math.pow(x, 1.7)); pos.lerpVectors(far, target, k); from.copy(far).multiplyScalar(1.4); sc = 1.25; }
      kit.meteor.set(on ? Math.min(1, (t - M.call - 0.35) / 0.3) : 0, t, pos, from, sc);
    }
    for (let i = 0; i < fx.pull.count; i++) {                                                     // sparks rise from the caster's hands
      const k = win(M.call, M.call + 1.7, 0.3); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 0.9 + p0) % 1, a = p1 * 6.28 + u * 4, rr = 0.6 + u * 1.6 * p2;
      col.set(i % 3 ? 0xff8a20 : 0xfff0b0); fx.pull.set(i, Math.cos(a) * rr, ARENA_TOP + 5.5 + u * 12, z[M.by] + Math.sin(a) * rr, 0.4 * (1 - u * 0.5), k * (1 - u), col);
    }
    fx.pull.commit();
    const ba = t - M.boom, bz = HOME[M.to], boom = ba > 0 && ba < 1.4, bs = A.ease.out(A.clamp01(ba / 0.8));
    S.boomLight.position.set(-2.5, 4, bz); S.boomLight.intensity = boom ? 130 * Math.exp(-ba * 4) : 0;
    S.shell.visible = S.wave.visible = boom; S.shell.position.set(0, ARENA_TOP + 1.5, bz); S.shell.scale.setScalar(1 + bs * 6.5); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.7));
    S.wave.position.set(0, ARENA_TOP + 0.12, bz); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.cracks[0].material.opacity = t > T.boomY && !ending ? 1 : 0; S.cracks[1].material.opacity = t > T.boomR && !ending ? 1 : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + Math.max(0, v[1] * ba - 9.8 * ba * ba), bz + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    const smk = ba > 0 ? prog(M.boom + 0.05, M.boom + 0.4) * (1 - prog(M.boom + 0.75, M.boom + 1.7)) : 0;
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], rad = (0.8 + p0 * 5.5) * (0.5 + 0.7 * bs), a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.42, 0.33, 0.3); if (i % 5 === 0) col.setRGB(0.95, 0.45, 0.15); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * p2 * 6 * (0.4 + ba * 0.5), bz + Math.sin(a) * rad, 1.8 + p3 * 1.6, smk * 0.2, col);
    }
    fx.smoke.commit();
    const dusts = [[35.75, HOME.red - 2], [43.55, HOME.you + 2], [T.koFall, HOME.you + 2], ...ACTS.filter((a) => a[3]).map(([ta, a]) => [ta + 0.1, HOME[OTHER[a]]])].filter(([d]) => d <= t).sort((a, b) => a[0] - b[0]).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts && !ending ? t - dusts[0] : 9; if (a > 1.5) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[1] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.5), col);
    }
    fx.dust.commit();
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, HOME.you + 4.8 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const C = (pos, look, fov) => ({ pos, look, fov });
    const side = (zc, d = 0.8, h = 2.8) => [C([-13, h, zc - d], [0, 3.6, zc], 55), C([-12, h + 0.4, zc + d], [0, 3.6, zc], 53)];
    const overYou = [C([-5.2, 6.8, 15.4], [0.8, 3.4, -4], 48), C([-5.6, 5.6, 13.6], [0.8, 3.5, -4], 45)], overRed = [C([-6.4, 7.0, -15.4], [0.6, 3.2, 4], 48), C([-6.4, 5.8, -13.6], [0.4, 3.3, 4], 45)];
    const closeRed = [C([-6.6, 3.8, 4.6], [0, 4.9, -5.6], 47), C([-5.8, 4.4, 3.2], [0, 5.1, -5.6], 45)], closeYou = [C([-6.6, 4.6, -4.6], [0, 4.6, 5.6], 47), C([-5.8, 4.4, -3.2], [0, 4.8, 5.6], 45)];
    const SHOTS = [
      [0, 1.4, C([-5.0, 8.6, 20.5], [0.5, 3, 0], 50), C([-9.5, 5.2, 13], [0, 3.4, 0], 54)], [1.4, 2.72, ...side(-3.7)], [2.72, 4.4, ...side(3.7)], [4.4, 7.3, ...closeRed],
      [7.3, 9.55, ...overYou], [9.55, 10.4, ...side(-3.4, 0.5)], [10.4, 11.6, ...overRed], [11.6, 13.0, ...side(4.2, 0.6)],
      [13.0, 13.95, ...side(-3.7, 0.5)], [13.95, 14.85, ...side(3.7, 0.5)], [14.85, 16.2, ...overYou], [16.2, 17.55, ...overRed],
      [17.55, 19.1, C([-12, 1.6, -2.2], [0, 3.8, -4.4], 55), C([-10.6, 2.0, -3.6], [0, 3.6, -5.6], 54)], [19.1, 20.2, ...side(3.7, 0.5)],
      [20.2, 21.4, ...overYou], [21.4, 23.05, C([-6.2, 3.4, -15.8], [0.6, 5.2, 2], 50), C([-6.0, 4.0, -13.4], [0.4, 3.8, 5], 46)], [23.05, 24.1, ...side(5.0, 0.5)],
      [24.1, 25.0, ...side(-3.7, 0.5)], [25.0, 25.85, ...side(3.7, 0.5)], [25.85, 27.75, C([-5.6, 2.6, 14.8], [0.6, 3.9, -3], 50), C([-5.8, 3.4, 12.2], [0.4, 3.6, -6], 46)], [27.75, 28.6, ...side(-3.4, 0.4)], [28.6, 30.2, ...overRed],
      [30.2, 32.95, C([-4.6, 2.6, -4.6], [0, 5.0, 5.5], 52), C([-5.0, 1.0, -6.0], [0.2, 10.4, 6], 60)], [32.95, 34.1, ...side(3.7, 0.5)],
      [34.1, 35.12, C([-6.4, 2.2, 11.8], [1.6, 11, -8], 60), C([-6.2, 3.0, 12.6], [0.6, 5.5, -6], 56)], [35.12, 36.75, C([-6.6, 8.6, 17.5], [0, 4.0, -4], 50), C([-6.2, 6.8, 14.6], [0, 3.0, -5], 46)], [36.75, 38.2, ...overYou],
      [38.2, 41.2, C([-4.6, 2.6, 4.6], [0, 5.0, -5.5], 52), C([-5.0, 1.0, 6.0], [0.2, 10.4, -6], 60)], [41.2, 42.12, ...side(-3.7, 0.5)],
      [42.12, 42.92, C([-6.4, 2.2, -11.8], [1.6, 11, 8], 60), C([-6.2, 3.0, -12.6], [0.6, 5.5, 6], 56)], [42.92, 44.7, C([-6.6, 8.6, -17.5], [0, 4.0, 4], 50), C([-6.2, 6.4, -14.2], [0, 2.8, 5.5], 45)], [44.7, 45.7, ...side(3.7, 0.5)],
      [45.7, 47.9, ...closeYou], [47.9, 49.15, C([-6.4, 2.0, -4.2], [0, 4.8, 5.6], 48), C([-5.6, 2.4, -3.0], [0, 5.0, 5.6], 46)], [49.15, 49.95, C([-5.6, 2.6, 14.8], [0.6, 3.9, -3], 50), C([-5.8, 3.4, 12.6], [0.4, 3.6, -6], 46)], [49.95, 50.75, ...side(-3.6, 0.4)],
      [50.75, 52.28, C([-6.6, 1.8, 3.0], [0, 4.8, -5.2], 54), C([-6.0, 1.6, 2.2], [0, 5.6, -5.2], 54)], [52.28, 53.8, C([-13, 3.0, 4.6], [0, 3.6, 5.2], 55), C([-12.2, 4.4, 7.6], [0, 2.9, 8.2], 56)],
      [53.8, T.end, C([-6.0, 2.0, 3.6], [0, 4.7, -5.4], 50), C([-4.4, 2.8, 3.0], [0, 4.9, -5.4], 48)], [T.end, DURATION, C([-0.9, 5.6, -10.2], [-0.9, 4.3, 8], 58), C([-0.9, 5.6, -8.9], [-0.9, 4.3, 8], 58)],
    ];
    const sh0 = SHOTS.find((s) => t < s[1]) || SHOTS[SHOTS.length - 1], ck = A.progress(t, sh0[0], sh0[1], lin), mix = (a, b) => a.map((v, i) => A.lerp(v, b[i], ck));
    const cam = { pos: mix(sh0[2].pos, sh0[3].pos), look: mix(sh0[2].look, sh0[3].look), fov: A.lerp(sh0[2].fov, sh0[3].fov, ck) };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const shk = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.28, -amt * 0.012), 0.4) : 0), 0) + shakeAt(T.boomY, 0.65, 1.0) + shakeAt(T.boomR, 0.65, 1.0) + shakeAt(T.koFall, 0.2) + (dread > 0.9 ? 0.05 : 0);
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * shk, cam.pos[1] + Math.cos(t * 53) * shk, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { ...MAX }, tr = { ...MAX };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, Math.min(MAX[who], hp[who] + amt)); tr[who] = Math.max(next, amt < 0 ? A.lerp(hp[who], next, prog(te + 0.3, te + 0.75)) : tr[who]);
      hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1);
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: hp.red < 50 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.callR }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kick.red * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: hp.you < 50 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.callY }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kick.you * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'heal' ? 0.8 : n.big ? 1.4 : 0.95;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (standing[n.who] ? 5.4 : 3), standing[n.who] ? z[n.who] : HOME[n.who]).project(camera);
      const s = n.who === 'red' ? -1 : 1, off = n.kind === 'heal' ? 230 : 70, seen = v.z < 1 && Math.abs(v.x) < 1.25;
      // hits the camera is not looking at show up under that fighter's own HP bar
      if (!seen) { n.item.set({ x: n.who === 'red' ? 200 : 880, y: 1555, scale: 0.75 * popScale(t, n.t, { dur: 0.15 }), opacity: 1, rot: 0 }); continue; }
      const x = Math.min(880, Math.max(200, (v.x * 0.5 + 0.5) * 1080 + s * off)), yy = Math.min(1310, Math.max(640, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 120;
      n.item.set({ x, y: yy, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: s * -0.08 });
    }
    const fl = (t0, amp, d) => (t >= t0 ? Math.max(0, amp * (1 - (t - t0) / d)) : 0);
    H.flash.set({ opacity: Math.max(fl(T.boomY, 0.9, 0.3), fl(T.boomR, 0.9, 0.3), fl(T.ko, 0.4, 0.14), ...ACTS.filter((a) => a[3]).map((a) => fl(a[0], 0.22, 0.12))) });
    for (const [it, a, b, rot] of H.callouts) it.set({ scale: popScale(t, a, { tOut: b }), opacity: t >= a && t < b + 0.3 ? 1 : 0, rot });
    H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 });
    H.subs(t);
  },
};
