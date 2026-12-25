// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json; times live in beats.js.
// Red (z < 0, left on screen): robot + water + giant hammer + frog.  Viewer "ชีวา" (z > 0, right): robot + lightning + spear + frog.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { T, EVENTS, MAX, ROUND_AT } from './beats.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = T.dur, YELLOW = VIEWER_ACCENTS.yellow;
const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
// where they stand: close (2.9 from the middle) to trade weapon hits, far (6.5) to use powers
const RED_Z = [[0, -9], [0.3, -9], [2.3, -2.9], [5.55, -2.9], [6.0, -6.5], [17.5, -6.5], [17.9, -2.9], [20.5, -2.9], [20.9, -6.5], [25.4, -6.5], [25.8, -2.9], [26.5, -2.9], [27.05, -7], [T.ko, -7]];
const YOU_Z = [[0, 9], [0.3, 9], [2.3, 2.9], [5.55, 2.9], [6.0, 6.5], [17.5, 6.5], [17.9, 2.9], [20.5, 2.9], [20.9, 6.5], [25.4, 6.5], [25.8, 2.9], [26.5, 2.9], [27.05, 6], [T.boomR, 6], [T.boomR + 0.5, 8.2], [33.5, 8.2], [33.95, 6.5], [60, 6.5]];
const RUNS = [[0.3, 2.3], [17.5, 17.92], [25.4, 25.82]], HOPS = [[5.55, 6.0, 1.4], [20.5, 20.9, 1.2], [26.5, 27.05, 1.5]];
// weapon swings: [hit time, who]; the angle track of each weapon (deg: 90 = upright, 0 = straight at the enemy)
const SPEARS = [T.spear1, T.spear2, T.spear3], HAMS = [T.ham1, T.ham2];
const aimKeys = (hits, rest, wind, hit) => { const k = [[0, rest]]; for (const h of hits) k.push([h - 0.55, rest], [h - 0.22, wind], [h, hit], [h + 0.3, hit], [h + 0.75, rest]); return k; };
const AIM_Y = [...aimKeys(SPEARS, 82, 4, 0), [T.chargeY, 82], [T.chargeY + 0.3, 95], [60, 95]], AIM_R = [...aimKeys(HAMS, 88, 150, 2), [T.throwR, 88], [60, 88]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  ready: { torso: [0.1, 0.25, 0], head: [-0.05, -0.2, 0], shoulderR: [-0.65, 0, -0.3], elbowR: [-1.05, 0, 0], shoulderL: [-0.8, 0, 0.35], elbowL: [-1.5, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.18 },
  stabW: { shoulderR: [0.55, 0, -0.25], elbowR: [-1.7, 0, 0], torso: [0.05, -0.55, 0], head: [0, 0.45, 0], shoulderL: [-1.2, 0, 0.2], elbowL: [-0.4, 0, 0], hipL: [-0.3, 0, 0.06], hipR: [0.4, 0, -0.06], kneeR: [0.3, 0, 0], hipsY: -0.2 },
  stab: { shoulderR: [-1.55, 0, 0.12], elbowR: [-0.02, 0, 0], torso: [0.3, 0.45, 0], head: [-0.25, -0.35, 0], shoulderL: [0.6, 0, 0.45], hipL: [-0.85, 0, 0.06], kneeL: [0.85, 0, 0], hipR: [0.6, 0, -0.06], kneeR: [0.1, 0, 0], hipsY: -0.35 },
  slamW: { shoulderR: [-2.8, 0, -0.3], elbowR: [-0.5, 0, 0], shoulderL: [-2.5, 0, 0.1], elbowL: [-0.8, 0, 0], torso: [-0.2, -0.15, 0], head: [0.05, 0, 0], hipR: [0.3, 0, -0.05] },
  slam: { shoulderR: [-1.15, 0, 0.1], elbowR: [0, 0, 0], shoulderL: [-1.15, -0.2, 0], elbowL: [-0.2, 0, 0], torso: [0.4, 0.1, 0], head: [-0.3, 0, 0], hipL: [-0.75, 0, 0.06], kneeL: [0.8, 0, 0], hipR: [0.45, 0, -0.06], hipsY: -0.3 },
  clash: { shoulderR: [-1.35, 0, 0.15], elbowR: [-0.5, 0, 0], shoulderL: [-1.35, 0, -0.15], elbowL: [-0.5, 0, 0], torso: [0.3, 0, 0], head: [-0.2, 0, 0], ...legsWide },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.5, 0, -0.3], elbowR: [-0.9, 0, 0], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [-0.3, 0, -0.45], elbowR: [-1.0, 0, 0], ...legsWide },
  skyW: { shoulderL: [-3.0, 0, 0.1], elbowL: [0, 0, 0], torso: [-0.15, -0.1, 0], head: [-0.35, 0, 0], shoulderR: [-0.5, 0, -0.4], elbowR: [-0.9, 0, 0], ...legsWide },
  jolt: { shoulderL: [-0.4, 0, 1.25], elbowL: [-0.7, 0, 0], shoulderR: [-0.4, 0, -1.25], elbowR: [-0.7, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [-0.1, 0, 0.25], hipR: [-0.1, 0, -0.25], kneeL: [0.25, 0, 0], kneeR: [0.25, 0, 0], hipsY: -0.12 },
  weary: { torso: [0.4, 0, 0], head: [0.05, 0, 0], shoulderL: [-0.75, 0.1, 0.1], elbowL: [-0.5, 0, 0], shoulderR: [-0.8, 0, -0.2], elbowR: [-0.6, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.55, 0, 0], hipR: [-0.1, 0, -0.12], kneeR: [0.45, 0, 0], hipsY: -0.18 },
  look: { torso: [0.12, 0, 0], head: [0.5, 0.35, 0], shoulderR: [-0.55, 0, -0.3], elbowR: [-1.0, 0, 0], shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5] },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  guard: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.3, 0.4, 0], elbowR: [-1.1, 0, 0], torso: [0.3, 0, 0], head: [0.25, 0, 0], ...legsWide, hipsY: -0.2 },
  blown: { shoulderL: [-1.5, 0, 1.0], shoulderR: [-1.5, 0, -1.0], hipL: [-0.9, 0, 0.25], hipR: [-0.6, 0, -0.25], kneeL: [0.4, 0, 0], kneeR: [0.5, 0, 0], head: [0.3, 0, 0], torso: [0.2, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  cheer: { shoulderR: [-2.9, 0, -0.25], elbowR: [-0.1, 0, 0], shoulderL: [-0.3, 0, 2.3], elbowL: [-0.4, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0] },
  proud: { shoulderR: [-0.6, 0, -0.35], elbowR: [-1.0, 0, 0], shoulderL: [0.25, 0, 0.75], elbowL: [-1.7, 0, -0.3], head: [-0.08, 0.15, 0], torso: [-0.05, 0.1, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
};
// build each fighter's pose track from its moves
const moves = (list) => { const k = [[0, P.ready]]; for (const m of list.sort((a, b) => a[0][0] - b[0][0])) k.push(...m); return k.filter((e, i) => i === 0 || e[0] > k[i - 1][0] + 1e-3).concat([[60, k[k.length - 1][1]]]); };
const stab = (h) => [[h - 0.5, P.ready], [h - 0.2, P.stabW], [h - 0.12, P.stabW], [h, P.stab], [h + 0.3, P.stab], [h + 0.65, P.ready]];
const slam = (h) => [[h - 0.55, P.ready], [h - 0.22, P.slamW], [h - 0.14, P.slamW], [h, P.slam], [h + 0.3, P.slam], [h + 0.7, P.ready]];
const cast = (a, b) => [[a - 0.5, P.ready], [a - 0.2, P.castW], [a - 0.08, P.castW], [a + 0.05, P.cast], [b, P.cast], [b + 0.35, P.ready]];
const jolt = (a, b, to = P.ready) => [[a, P.ready], [a + 0.08, P.jolt], [b, P.jolt], [b + 0.35, to]];
const TR = moves([slam(T.ham1), slam(T.ham2), [[17.6, P.ready], [17.75, P.clash]], [[19.85, P.ready], [20.0, P.clash], [20.45, P.clash]], jolt(T.zap1, 9.3, P.weary), [[10.6, P.weary], [11.0, P.ready]], cast(T.water1, 12.6), [[15.9, P.ready], [16.2, P.look], [17.2, P.look]], jolt(T.zap2, 22.6), cast(T.water2, 24.6),
  [[26.95, P.weary], [27.5, P.weary], [T.chargeR, P.charge], [T.throwR - 0.12, P.charge], [T.throwR + 0.06, P.hurl], [30.9, P.hurl], [31.4, P.ready], [32.6, P.ready], [33.0, 'shocked'], [33.8, 'shocked'], [34.2, P.ready]], jolt(T.zap3, 36.0), cast(T.water3, 37.3),
  [[37.75, P.ready], [38.1, P.weary], [40.3, P.weary], [40.8, 'shocked'], [42.3, 'shocked'], [42.6, P.guard], [T.ko, P.guard], [T.ko + 0.12, P.blown], [T.koFall - 0.1, P.blown], [T.koFall + 0.1, P.lying]]]);
const TY = moves([stab(T.spear1), stab(T.spear2), stab(T.spear3), [[17.0, P.ready], [17.75, P.clash], [17.85, P.clash]], [[19.85, P.ready], [20.0, P.clash], [20.45, P.clash]], cast(T.bolt1, 7.7), jolt(T.wet1, 13.5, P.weary), [[14.6, P.weary], [14.9, P.ready], [15.9, P.ready], [16.2, P.look], [17.0, P.look]], cast(T.bolt2, 22.0), jolt(T.wet2, 24.75),
  [[28.2, P.ready], [28.8, 'alert'], [30.4, 'alert'], [30.7, P.guard], [33.2, P.guard], [33.6, P.ready], [33.9, P.ready], [34.2, P.skyW], [T.bolt3 - 0.05, P.skyW], [T.bolt3 + 0.1, P.cast], [35.6, P.cast], [36.0, P.ready]], jolt(T.wet3, 37.75, P.weary), [[39.5, P.weary], [T.chargeY, P.ready], [T.chargeY + 0.45, P.charge], [T.throwY - 0.12, P.charge], [T.throwY + 0.08, P.hurl], [43.2, P.hurl], [43.8, P.ready], [T.win, P.ready], [T.win + 0.3, P.cheer], [46.2, P.cheer], [46.7, P.proud]]]);
const inWin = (t, list) => list.some(([a, b]) => t > a && t < b);
const SHOCK_R = [[T.zap1, 9.5], [T.zap2, 22.8], [T.zap3, 36.1], [T.ko, 45.2]], SHOCK_Y = [[T.wet1, 13.6], [T.wet2, 24.9], [T.boomR, 31.9], [T.wet3, 37.9]];
const HITCOL = { weapon: 0xffe14a, pet: 0xffb060, water: 0x4ab8ff, bolt: 0xffe24a, ultR: 0x7ad8ff, ultY: 0xffe24a };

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
    const you = createViewer({ name: '@ชีวา', accent: YELLOW }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      botR: F.robotKit(red), ham: F.hammerKit(red, 'R'), frogR: F.frogKit(red, { size: 0.95, skin: 0xe0503a, belly: 0xffe9d0 }), auraR: F.createAura(scene, red, { seed: 8 }),
      botY: F.robotKit(you, { glow: 0xffb81a, visor: 0xc06a00 }), spear: F.spearKit(you, 'R', { gem: YELLOW }), frogY: F.frogKit(you, { size: 0.95 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
      bolt: F.createBolt(scene, { strands: 4, segments: 12, width: 0.2, spread: 0.06, seed: 6 }), sky: F.createBolt(scene, { strands: 4, segments: 14, width: 0.36, spread: 0.045, seed: 3 }),
      shockR: F.createShock(scene, { arcs: 6, seed: 33 }), shockY: F.createShock(scene, { arcs: 5, seed: 61, color: 0x9ae6ff }), idleArc: F.createShock(scene, { arcs: 2, seed: 87 }), ballArc: F.createShock(scene, { arcs: 5, seed: 45 }),
    };
    scene.attach(kit.frogR.group); scene.attach(kit.frogY.group);                                 // the frogs hop around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), splash: F.createParticles(scene, 170), smoke: F.createParticles(scene, 200, { soft: true }), fume: F.createParticles(scene, 60, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 130), pull: F.createParticles(scene, 150) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const debris = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const cracks = [6.5, -7].map((z) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 })); c.rotation.x = -Math.PI / 2; c.position.set(0, ARENA_TOP + 0.02, z); c.renderOrder = 2; scene.add(c); return c; });
    // the two power bombs share one ball, light, shell and shockwave (recoloured)
    const ballMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), ballGlow = F.glowSprite(0x2a9aff, 3.2);
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), ballMat), ballGlow); scene.add(bomb);
    const bombLight = new THREE.PointLight(0x4ab8ff, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
    const faceLight = new THREE.PointLight(0xffd8b8, 0, 9, 1.4); scene.add(faceLight);
    const stars = [0, 1, 2, 3].map(() => { const s = F.glowSprite(0xffd84a, 0.8); scene.add(s); return s; });

    // the "?" newcomer for the ending
    const ghost = createRival({ style: 'ep1' });
    const ghostMat = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.4, metalness: 0.2, emissive: 0x2a1a5a, emissiveIntensity: 0.35 });
    ghost.root.traverse((o) => { if (o.isMesh) o.material = ghostMat; });
    const qc = textCanvas('?', { size: 300, color: '#ffe27a', stroke: '#6a3a00', strokeWidth: 16, shadow: false }), qTex = new THREE.CanvasTexture(qc); qTex.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1 * qc.height / qc.width), new THREE.MeshBasicMaterial({ map: qTex, transparent: true }));
    q.material.color.setScalar(1.6); q.position.set(0, 0.8, 0.77); ghost.joints.head.add(q);
    ghost.root.position.set(2.6, ARENA_TOP, 9.8); ghost.root.rotation.y = Math.PI; scene.add(ghost.root);
    const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.35, 0.5, 1.2); spot.position.set(2.6, 16, 9.8); spot.target.position.set(2.6, 0, 9.8); scene.add(spot, spot.target);


    // ---- HUD
    const hud = createHud(1080, 1920);
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 1 });
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🤖', '💧', '🔨', '🐸', '💣'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'ชีวา', color: '#ffd23a', icons: ['🤖', '⚡', '🔱', '🐸', '💣'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 130], pet: ['#ffd08a', 96], water: ['#8fe0ff', 150], bolt: ['#ffe14a', 180], ultR: ['#9ae6ff', 210], ultY: ['#ffe14a', 230] };
    const nums = EVENTS.map(([t, who, amt, kind]) => { const [color, size] = style[kind]; return { t, who, kind, item: hud.add(textCanvas(`${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) }; });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const zapT = big('⚡ ไฟช็อต ×2.25!', { size: 108, color: '#ffe14a', stroke: '#3a1a00', strokeWidth: 20, y: 480 });
    const wetT = big('💧 ช็อตเหมือนกัน!', { size: 110, color: '#9ae6ff', stroke: '#04203a', strokeWidth: 20, y: 480 });
    const half = big('เรดเหลือไม่ถึงครึ่ง!', { size: 100, color: '#ffffff', stroke: '#7a0a0a', strokeWidth: 18, y: 480 });
    const frogT = big('🐸 = 🐸', { size: 130, color: '#ffffff', stroke: '#10240a', strokeWidth: 18, y: 480 });
    const third = big('⚡ เปรี้ยง!!', { size: 160, color: '#ffe14a', stroke: '#3a1a00', strokeWidth: 24, y: 480 });
    const ultR = big('💣 ระเบิดพลังน้ำ!', { size: 122, color: '#9ae6ff', stroke: '#04203a', strokeWidth: 22, y: 470 });
    const ultY = big('💣 ระเบิดพลังสายฟ้า!', { size: 90, color: '#ffe14a', stroke: '#3a1a00', strokeWidth: 20, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('ชีวาชนะ!', { size: 180, color: '#ffe14a', stroke: '#2a1600', strokeWidth: 26, y: 1490 });
    const card = big('🤖=🤖  🐸=🐸  💣=💣', { size: 74, color: '#ffffff', stroke: '#1a0a00', strokeWidth: 12, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 30, radius: 34, y: 530 });
    const card2 = big('⚡ ชนะ 💧', { size: 124, color: '#ffe14a', stroke: '#3a1a00', strokeWidth: 18, y: 380 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, debris, cracks, bomb, ballMat, ballGlow, bombLight, shell, wave, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, zapT, wetT, half, frogT, third, ultR, ultY, ko, winT, card, card2, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = RUNS.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = HOPS.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && t >= te && t < te + 0.6 ? (kind === 'pet' ? 0.5 : kind === 'weapon' ? 1 : 0.6) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you'), buzz = (list) => (inWin(t, list) ? 1 : 0), bzR = t < T.ko ? buzz(SHOCK_R) : 0, bzY = buzz(SHOCK_Y);
    const lunge = (hits) => hits.reduce((s, h) => s + win(h - 0.16, h + 0.55, 0.15), 0);

    // ================= Red (the KO throws him back: th = lean backwards around his middle) =================
    const HALF = 3.1, FLAT = 0.68;
    const rz = kn(t, RED_Z) - kR * 0.45 + lunge(HAMS) * 0.7 + bzR * 0.05 * Math.sin(t * 71);
    let ry = hopY, rzz = rz, th = 0;
    const upR = prog(T.chargeR, T.chargeR + 0.8) * (1 - prog(30.7, 31.3, (x) => x * x)); ry += upR * (2.6 + Math.sin(t * 5) * 0.12);
    if (t >= T.ko) {
      const k = prog(T.ko, T.koFall, lin); th = Math.PI / 2 * k * (2 - k);
      const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 4.2, cz = -7 - k * 2.6; ry = cy - HALF * Math.cos(th); rzz = cz + HALF * Math.sin(th);
      if (t > T.koFall && t < T.koFall + 0.3) ry += Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35;
    }
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP + (ending ? 0 : ry), ending ? 9.8 : rzz); red.root.rotation.set(ending ? 0 : -th, ending ? Math.PI : 0, 0);
    red.root.visible = t < T.you + 0.12; if (!red.root.visible) red.root.position.y = -30;
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.1 }), running * 0.85);
    if (ending) pR = 'sad' in A.POSES ? A.POSES.sad : {};
    pR = A.addPose(th > 0.05 && !ending ? pR : A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.35 * kR, 0.25 * kR, Math.sin(t * 60) * 0.07 * bzR], head: [-0.4 * kR, Math.sin(t * 53) * 0.14 * bzR, 0.15 * kR], shoulderL: [0, 0, Math.sin(t * 67) * 0.12 * bzR], shoulderR: [0, 0, Math.sin(t * 59) * 0.12 * bzR] });
    red.setPose(pR);
    red.setExpression(ending ? 'sad' : bzR ? 'scared' : t < 2.6 ? 'angry' : t < 6.4 ? 'determined' : t < 7.1 ? 'surprised' : t < 11 ? 'sad' : t < 13.6 ? 'smirk' : t < 17.4 ? (t > 15.9 ? 'surprised' : 'smirk') : t < 20.5 ? 'angry' : t < 23.6 ? 'sad' : t < 26 ? 'angry' : t < 27.6 ? 'sad' : t < 31 ? 'angry' : t < 32.7 ? 'smirk' : t < 34.4 ? 'surprised' : t < 38 ? 'angry' : t < 40.4 ? 'sad' : 'scared', t > T.koFall && !ending ? true : A.isBlinking(t, 2));
    kit.botR.set(1, t); kit.ham.set(ending ? 0 : t > T.ko ? 1 - prog(T.ko, T.ko + 0.35) : upR > 0.01 || t > 27.6 && t < 31.2 ? 1 : 1);
    F.aimWeapon(red, kit.ham.group, t > 19.8 && t < 20.5 ? A.lerp(88, 60, win(19.8, 20.5, 0.2)) : kn(t, AIM_R, (x) => x * x * (3 - 2 * x)), 10 * (1 - lunge(HAMS)));
    kit.auraR.update(t, { water: ending || t > T.ko ? 0 : 0.45 + 0.55 * Math.max(win(T.water1 - 0.4, 12.7), win(T.water2 - 0.4, 24.7), win(T.chargeR, 31), win(T.water3 - 0.4, 37.4)) });

    // ================= the viewer =================
    const upY = prog(T.chargeY, T.chargeY + 0.8) * (1 - prog(43.0, 43.6, (x) => x * x));
    const yy = hopY + upY * (2.6 + Math.sin(t * 5) * 0.12), yz = kn(t, YOU_Z) + kY * 0.45 - lunge(SPEARS) * 0.75 + bzY * 0.05 * Math.sin(t * 73), jump = t > T.win && !ending && t < T.win + 1.5 ? Math.abs(Math.sin((t - T.win) * 5.2)) * 0.7 : 0;
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + (ending ? Math.abs(Math.sin(t * 4)) * 0.12 : yy + jump), ending ? 9.8 : yz);
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running * 0.85);
    if (ending) pY = t > T.follow ? P.cheer : P.proud;
    pY = A.addPose(A.addPose(pY, A.idle(t, 0.7)), { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 57) * 0.07 * bzY], head: [-0.4 * kY, Math.sin(t * 49) * 0.14 * bzY, -0.15 * kY], shoulderL: [0, 0, Math.sin(t * 63) * 0.12 * bzY], shoulderR: [0, 0, Math.sin(t * 71) * 0.12 * bzY] });
    you.setPose(pY);
    you.setExpression(ending ? 'happy' : bzY ? 'scared' : t < 5.8 ? (t > 2.6 && t < 3.6 ? 'angry' : 'determined') : t < 7.9 ? 'angry' : t < 11.6 ? 'smirk' : t < 15 ? 'sad' : t < 17.3 ? 'surprised' : t < 22.1 ? 'angry' : t < 24 ? 'happy' : t < 27.6 ? 'determined' : t < 30.8 ? 'scared' : t < 33.6 ? 'determined' : t < 36.6 ? 'angry' : t < 39.7 ? 'sad' : t < 43.5 ? 'angry' : 'happy', A.isBlinking(t));
    kit.botY.set(1, t); kit.spear.set(1); F.aimWeapon(you, kit.spear.group, ending ? 85 : t > 19.8 && t < 20.5 ? A.lerp(82, 55, win(19.8, 20.5, 0.2)) : kn(t, AIM_Y, (x) => x * x * (3 - 2 * x)), 9 * (1 - lunge(SPEARS)));
    S.faceLight.position.set(-2.2, ARENA_TOP + yy + 5.6, yz - 3.6); S.faceLight.intensity = 9 * A.clamp01((Math.abs(yz - rz) - 5) / 3); if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    you.tag.visible = !ending && t < 2.3; you.tag.scale.copy(S.tagBase).multiplyScalar(0.6);
    kit.auraY.update(t, { lightning: ending ? 0.35 : 0.5 + 0.5 * Math.max(win(T.bolt1 - 0.5, 7.9), win(T.bolt2 - 0.4, 22.1), win(T.bolt3 - 0.6, 35.8), win(T.chargeY, 43.2)) });

    // ================= frogs: each sits by its owner, leaps over for its one little slap, and at 16-17 s they slap each other =================
    const frog = (k, me, foe, side, slaps, home) => {
      let x = home, z = me - side * -1.2, hop = 0, tongue = 0, yaw = side > 0 ? 0 : Math.PI;                 // side +1: Red's (faces +z), -1: the viewer's
      z = me - side * 1.2;
      for (const s of slaps) if (t > s - 0.75 && t < s + 0.75) {
        const u = prog(s - 0.7, s - 0.18, lin) * (1 - prog(s + 0.3, s + 0.75, lin)); x = A.lerp(home, -0.9, u); z = A.lerp(z, foe - side * 3.7, u); hop = u > 0 && u < 1 ? Math.abs(Math.sin(Math.PI * u * 2)) : 0; tongue = 2.6 * Math.max(0, 1 - Math.abs(t - s) / 0.16);
      }
      if (t > 15.75 && t < 17.5) { const u = prog(15.75, 16.0, lin), at = side > 0 ? T.duel1 : T.duel2; x = -4.6; z = -side * 2.0; hop = u < 1 ? Math.sin(Math.PI * u) : 0; tongue = 2.5 * Math.max(0, 1 - Math.abs(t - at) / 0.15); const got = side > 0 ? T.duel2 : T.duel1; if (t > got && t < got + 0.35) hop = 0.6 * Math.sin(Math.PI * (t - got) / 0.35); }
      if (running) hop = Math.abs(Math.sin(t * 12)) * 0.8;
      if (t > T.win && side < 0) hop = Math.abs(Math.sin((t - T.win) * 6)) * 0.8;
      if (ending) { x = side > 0 ? 1.5 : -2.9; z = 5.0; hop = 0; yaw = Math.PI; }
      k.set(ending && side > 0 && t > T.you ? 0 : 1, t, { hop, tongue }); k.group.position.set(x, ARENA_TOP + hop, z); k.group.rotation.set(0, yaw, 0); k.body.rotation.x = -0.35 * Math.min(1, tongue) * (t > 15.7 && t < 17.5 ? 0 : 1);
    };
    frog(kit.frogR, t > T.ko ? -7 : rz, yz, 1, [T.frogR1, T.frogR2, T.frogR3], -2.5); frog(kit.frogY, yz, rz, -1, [T.frogY1, T.frogY2, T.frogY3], -2.5);

    // ================= water streams and lightning =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = new V3(0, t > T.koFall ? 1.4 : ARENA_TOP + 3.6 + (t > T.ko ? ry : 0), t > T.ko ? A.lerp(-7, -9.4, prog(T.ko, T.koFall)) : rz + 0.5), chY = new V3(0, ARENA_TOP + 3.5, yz - 0.5);
    const WAT = [0xf0fcff, 0x5ad0ff, 0x1a6aff], st = [[T.water1, 12.6], [T.water2, 24.6], [T.water3, 37.3]].find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1, sc = 1.3;
      if (u > (t - a) / 0.32 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u) * sc; col.set(WAT[p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(hR.x, chY.x, u) + wob, A.lerp(hR.y, chY.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u) * sc, A.lerp(hR.z, chY.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * 0.6), 0.55, col);
    }
    fx.stream.commit();
    const bw = [[T.bolt1, T.zap1, 7.75], [T.bolt2, T.zap2, 22.0], [T.bolt3, T.zap3, 35.6]].find(([a, , b]) => t > a && t < b);
    const reach = bw ? A.clamp01((t - bw[0]) / (bw[1] - bw[0] - 0.12)) : 0; kit.bolt.set(t, hY, hY.clone().lerp(chR, reach), bw ? 1 - 0.6 * A.clamp01((t - bw[1] - 0.2) / (bw[2] - bw[1] - 0.2)) : 0);
    const sky = win(T.zap3 - 0.04, T.zap3 + 0.5, 0.03) || win(T.ko - 0.02, T.ko + 0.75, 0.03) || win(34.2, 34.65, 0.03), skyOnYou = t < T.bolt3 && t > 34;
    kit.sky.set(t, skyOnYou ? new V3(-2, 34, yz + 5) : new V3(-3, 34, chR.z - 4), skyOnYou ? hY : new V3(0, ARENA_TOP + 3.4, chR.z), sky);
    const shockK = (list) => { const w = list.find(([a, b]) => t > a && t < b); return w ? 0.7 - 0.4 * (t - w[0]) / (w[1] - w[0]) : 0; };
    kit.shockR.set(t, new V3(0, ARENA_TOP + (t > T.ko ? Math.max(0, chR.y - 3.5) : ry), t > T.koFall ? chR.z : chR.z - 0.5), ending ? 0 : shockK(SHOCK_R), t > T.koFall ? 1.6 : 5.4);
    kit.shockY.set(t, new V3(0, ARENA_TOP + yy, yz), ending ? 0 : shockK(SHOCK_Y)); kit.idleArc.set(t, you.root.position, bzY ? 0 : 0.45);
    // splash of sparks / drops at each hit
    const ev = EVENTS.filter(([te]) => te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = !ev ? 0 : ev[3] === 'pet' ? 0.35 : ev[3] === 'weapon' ? 1 : 1.8;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // dark fumes after a short circuit
    const fm = [[T.zap1 + 0.6, 10.6, 'r'], [T.wet1 + 0.6, 14.4, 'y'], [T.zap3 + 0.6, 38, 'r'], [T.ko + 0.8, T.end, 'r']].find(([a, b]) => t > a && t < b);
    for (let i = 0; i < fx.fume.count; i++) {
      if (!fm) { fx.fume.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.fume[i], u = (t * (0.4 + p1 * 0.3) + p0) % 1, k = win(fm[0], fm[1], 0.4), c = fm[2] === 'r' ? new V3(0, t > T.ko ? 1 : 4.5, chR.z) : new V3(0, 4.5, yz);
      col.setRGB(0.2, 0.18, 0.22); fx.fume.set(i, c.x + (p2 - 0.5) * 1.8 + Math.sin(t + p3 * 6) * 0.3, c.y + u * 4, c.z + (p3 - 0.5) * 1.4, 0.5 + u * 1.2, 0.3 * k * Math.sin(Math.PI * u), col);
    }
    fx.fume.commit();

    // ================= the ultimates: Red's water bomb, then the viewer's lightning bomb =================
    const mine = t > 38, U = mine ? { c: T.chargeY, th: T.throwY, b: T.ko, z: -7, f: you, core: 0xfff07a, halo: 0xffb81a, sh: 0xffd84a } : { c: T.chargeR, th: T.throwR, b: T.boomR, z: 6.5, f: red, core: 0x7ad8ff, halo: 0x2a9aff, sh: 0x5ac8ff };
    const grow = prog(U.c + 0.15, U.th - 0.2, A.ease.out), fly = prog(U.th, U.b, (x) => x * x), top = new V3(0, U.f.root.position.y + 9.2, U.f.root.position.z);
    S.ballMat.color.set(U.core).multiplyScalar(1.3); S.ballGlow.material.color.set(U.halo); S.bombLight.color.set(U.sh); S.shell.material.color.set(U.sh); S.wave.material.color.set(U.core);
    S.bomb.visible = t > U.c + 0.15 && t < U.b; S.bomb.scale.setScalar(Math.max(1e-3, grow * 3.1 * (1 + Math.sin(t * 24) * 0.04)));
    S.bomb.position.lerpVectors(top, new V3(0, ARENA_TOP + 3, U.z), fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    kit.ballArc.set(t, S.bomb.position.clone().add(new V3(0, -2.2, 0)), mine && S.bomb.visible ? grow : 0, 4.4);
    const ba = t - U.b, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 26 : boom ? 120 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(U.c, U.th, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? U.sh : 0xffffff); fx.pull.set(i, S.bomb.position.x + Math.cos(a) * rr, S.bomb.position.y + y, S.bomb.position.z + Math.sin(a) * rr, 0.3, k * u, col);
    }
    fx.pull.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, ARENA_TOP + 3, U.z); S.shell.scale.setScalar(1 + bs * (mine ? 8.5 : 7)); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, U.z); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.cracks[0].material.opacity = t > T.boomR && !ending ? Math.min(1, (t - T.boomR) * 8) : 0; S.cracks[1].material.opacity = t > T.ko && !ending ? Math.min(1, (t - T.ko) * 8) : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, U.z + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    // mist hides the viewer after Red's bomb, then parts for the reveal
    const smk = prog(T.boomR + 0.05, T.boomR + 0.5) * (1 - prog(T.reveal - 0.15, T.reveal + 0.8));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.4, T.reveal + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boomR, 32, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.66, 0.74, 0.86); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, 7.6 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    // dust: jumps back, the hammer blows, the fall
    const dusts = [[6.0, -6.5], [T.ham1, 3.2], [T.ham2, 3.2], [20.9, 6.5], [27.05, -7], [T.koFall, -9.5]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[1] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= bursts, KO stars, winner's gold =================
    const bA = EVENTS.filter(([te, , , k]) => te <= t && k !== 'pet').pop(), bs2 = { weapon: 0.45, bolt: 0.45, water: 0.6, ultR: 2.2, ultY: 2.4 };
    kit.burstA.update(t, bA && !ending ? bA[0] : null, new V3(0, ARENA_TOP, bA && bA[1] === 'red' ? (t > T.ko ? -7 : rz) : yz), bA ? (bA[3] === 'weapon' ? 0x6a4e10 : HITCOL[bA[3]]) : 0xffffff, bA ? bs2[bA[3]] : 1);
    const bB = [[T.duel1, 0x7a5020, 0.3, 0], [20.0, 0xffc86a, 0.5, 0], [T.win, 0xffd23a, 1.1, 6.5]].filter(([b]) => b <= t).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, new V3(bB && bB[0] === T.duel1 ? -4.6 : 0, ARENA_TOP, bB ? bB[3] : 0), bB ? bB[1] : 0xffffff, bB ? bB[2] : 1);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, -12 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });
    const gk = win(T.win + 0.1, T.end - 0.05, 0.3);
    for (let i = 0; i < fx.gold.count; i++) {
      if (gk < 0.01) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.7 + p1 * 1.8;
      col.set(i % 3 ? 0xffc83a : 0xfff4c0); fx.gold.set(i, Math.cos(a) * rr, ARENA_TOP + u * 8, yz + Math.sin(a) * rr, 0.36 * (1 - u * 0.6), gk * 0.8 * Math.sin(Math.PI * u), col);
    }
    fx.gold.commit();

    // ================= ending: Ohm asks, the "?" newcomer takes Red's place =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k));
    const SHOTS = [                                                              // [end, from {pos, look, fov}, to {..}, easing]
      [2.3, [-5.0, 8.6, 20.5], [0.5, 3, 0], 50, [-12.4, 4.0, 5.6], [0, 3.4, 0], 56, inOut],
      [5.6, [-13.6, 3.0, 1.2], [0, 3.6, 0], 59, [-12.8, 3.6, -0.4], [0, 3.7, 0], 58],
      [6.72, [-5.4, 3.6, 0.6], [0, 4.0, 6.4], 50, [-4.4, 4.0, 1.2], [0, 4.2, 6.4], 47],
      [7.75, [-6.4, 7.6, 18], [0, 3, -1.5], 48, [-5.8, 6.6, 16.4], [0, 3.2, -2], 45, A.ease.out],
      [9.95, [-5.8, 3.8, 0.4], [0, 3.7, -6.5], 48, [-4.2, 4.2, -0.8], [0, 4.0, -6.5], 45],
      [11.1, [-10.5, 2.8, -0.6], [-0.2, 2.8, -4.8], 54, [-10, 3.0, -1.4], [0, 3.1, -5.2], 52],
      [12.3, [-6.6, 8.2, -17.5], [0, 3, 1.5], 48, [-6.0, 7.2, -16], [0, 3.2, 2], 45],
      [13.95, [-5.6, 3.8, 0], [0, 3.8, 6.5], 48, [-4.4, 4.2, 0.8], [0, 4.1, 6.5], 45],
      [15.75, [-10.5, 2.8, 0.8], [-0.2, 2.8, 4.8], 54, [-10, 3.0, 1.4], [0, 3.1, 5.2], 52],
      [17.5, [-12.6, 2.2, 0.5], [-4.6, 1.7, 0], 46, [-11.8, 2.0, -0.2], [-4.6, 1.6, 0], 43],
      [20.5, [-13.6, 2.3, -1.2], [0, 3.6, 0], 59, [-12.4, 2.8, 0.8], [0, 3.6, 0], 57],
      [21.0, [-5.4, 3.4, 0.4], [0, 4.0, 6.4], 50, [-4.8, 3.8, 0.8], [0, 4.2, 6.4], 48],
      [22.2, [-9.4, 4.4, 9], [0, 3.6, -3], 52, [-8.6, 3.8, 5.4], [0, 3.6, -5.6], 49, A.ease.out],
      [23.85, [-6.8, 3.2, 0.2], [0, 3.2, -6.2], 51, [-6.0, 3.6, -0.4], [0, 3.6, -6.2], 49],
      [25.4, [-6.4, 7.6, -17.2], [0, 3, 2], 47, [-5.8, 6.4, -15.6], [0, 3.2, 3], 44],
      [26.5, [-13.6, 2.6, 1.0], [0, 3.6, 0], 59, [-12.8, 3.0, 0.2], [0, 3.6, -0.6], 58],
      [27.85, [-5.8, 2.6, -0.6], [0, 3.8, -6.9], 50, [-4.6, 3.0, -1.4], [0, 4.0, -7], 47],
      [30.25, [-6.5, 1.4, 4.0], [0, 6.0, -6.6], 53, [-7.5, 1.0, 5.4], [0, 8.2, -6.6], 57],
      [31.9, [-6.6, 10.5, -19.4], [0, 4.4, 2], 50, [-6.4, 8.6, -17.4], [0, 3.2, 5], 46, A.ease.out],
      [33.75, [-4.4, 2.8, -1.6], [0, 4.0, 8.2], 48, [-3.4, 3.2, 0.2], [0, 4.3, 8.2], 45],
      [34.72, [-6.2, 1.6, 0.4], [0, 4.8, 6.4], 56, [-5.6, 1.4, 0], [0, 5.2, 6.4], 58],
      [36.0, [-9.8, 3.4, 8.4], [0, 4.4, -3.4], 54, [-8.8, 3.0, 4.6], [0, 4.0, -5.8], 51, A.ease.out],
      [36.72, [-10.5, 2.8, -0.8], [-0.2, 2.8, -4.8], 54, [-10, 3.0, -1.2], [0, 3.0, -5.2], 53],
      [37.35, [-6.4, 7.6, -17.2], [0, 3, 2], 47, [-6.0, 6.8, -16.2], [0, 3.2, 2.6], 45],
      [39.6, [-8.6, 3.2, 1.6], [0, 3.4, 5.8], 52, [-4.4, 3.8, 0.8], [0, 4.0, 6.5], 46, inOut],
      [42.4, [-6.5, 1.4, -4.0], [0, 6.0, 6.2], 53, [-7.5, 1.0, -5.4], [0, 8.2, 6.2], 57],
      [T.win - 0.05, [-6.6, 10.5, 19.4], [0, 4.4, -3], 50, [-6.2, 8.2, 16.4], [0, 3.6, -6], 47, A.ease.out],
      [T.end, [-6.2, 2.0, -2.6], [0, 4.7, 6.5], 52, [-4.4, 2.8, -1.8], [0, 4.9, 6.5], 49],
      [99, [-0.9, 5.4, -8.4], [-0.9, 4.3, 8], 58, [-0.9, 5.4, -6.9], [-0.9, 4.3, 8], 58],
    ];
    // close-ups: step back from the fighter and aim higher, so the head stays clear of the HP bars
    const back = (row, f, up) => { for (const [p, l] of [[1, 2], [4, 5]]) { row[p] = row[p].map((v, i) => row[l][i] + (v - row[l][i]) * f); row[l] = [row[l][0], row[l][1] + up, row[l][2]]; } };
    for (const row of SHOTS) if ([6.72, 9.95, 13.95, 21.0, 23.85, 27.85, 33.75, 39.6].includes(row[0])) back(row, 1.45, 0.6);
    const si = SHOTS.findIndex((s) => t < s[0]), sh0 = si ? SHOTS[si - 1][0] : 0, s = SHOTS[si], k = A.progress(t, sh0, Math.min(s[0], DURATION), s[7] || lin);
    const cam = { pos: c3(s[1], s[4], k), look: c3(s[2], s[5], k), fov: A.lerp(s[3], s[6], k) };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const AMP = { weapon: 0.22, pet: 0.06, water: 0.18, bolt: 0.36, ultR: 0.6, ultY: 0.75 };
    const sh = EVENTS.reduce((q, [te, , , kind]) => q + shakeAt(te, AMP[kind], kind.startsWith('ult') ? 1.0 : 0.45), 0) + shakeAt(20.0, 0.15) + shakeAt(T.koFall, 0.25) + (win(T.chargeR, T.throwR, 0.5) + win(T.chargeY, T.throwY, 0.5)) * 0.05;
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { ...MAX }, tr = { ...MAX };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, hp[who] + amt); tr[who] = A.lerp(hp[who], next, prog(te + 0.3, te + 0.75)); hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1), low = (v) => (v < 100 && v > 0 && Math.sin(t * 9) > 0 ? 1 : 0);
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: low(hp.red), used: t > T.throwR }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: low(hp.you), used: t > T.throwY }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind.startsWith('ult') ? 1.5 : n.kind === 'pet' ? 0.8 : 1.1;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + 5.4, n.who === 'red' ? (t > T.ko ? -7 : rz) : yz).project(camera);
      const side = n.who === 'red' ? -1 : 1, x = Math.min(880, Math.max(200, (v.x * 0.5 + 0.5) * 1080 + side * 90)), y = Math.min(n.kind === 'ultY' ? 880 : 1300, Math.max(640, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 110;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    const fl = (t0, a, d) => (t >= t0 ? a * (1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(0, fl(T.zap1, 0.35, 0.12), fl(T.zap2, 0.3, 0.12), fl(T.zap3, 0.4, 0.15), fl(T.boomR, 0.85, 0.3), fl(T.ko, 0.95, 0.35)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(H.zapT, 8.6, 9.85, { rot: -0.05 }); pop(H.wetT, 12.75, 13.85, { rot: 0.04 }); pop(H.frogT, 16.2, 17.35, { rot: -0.03 }); pop(H.half, 22.3, 23.6, { rot: -0.03 });
    pop(H.ultR, 30.2, 31.6, { rot: 0.04 }); pop(H.third, 35.1, 36.1, { rot: -0.06 }); pop(H.ultY, 41.9, 42.9, { rot: -0.03 }); pop(H.ko, T.ko + 0.35, T.win - 0.15, { rot: -0.06 });
    pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.card, T.card + 0.15, T.end - 0.3); pop(H.card2, T.card2, T.end - 0.3, { rot: -0.05 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
