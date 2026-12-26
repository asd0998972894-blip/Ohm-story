// Spin Battle "Tee vs Red", part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// It plays the REAL battle log hit by hit: ./beats.js (ACTS) lists it in order and says when; check_log.mjs compares it with roll.json.
// Red (z < 0, left on screen): vampire + wind + shield + wolf.  Tee (z > 0, right): werewolf + poison + sword + frog + power bomb.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as FW from '../../lib/forms_wolf_wind.js';
import { ACTS, ROUND_AT, MAX, T } from './beats.js';
import { M, P as P0 } from './poses.js';
// shield arm hanging low, so the shield never hides Red's face in close shots
const low = { shoulderR: [0.1, 0, -0.42], elbowR: [-0.35, 0, 0] };
Object.assign(M.drain, low); Object.assign(M.howl, { shoulderL: [0.55, 0, 0.75], elbowL: [-0.05, 0, 0] });
const SICK = { ...M.sick, shoulderL: [-0.25, 0, 0.35], elbowL: [-0.4, 0, 0] }; const GUARD_LOW = { ...M.guard, ...low };

const HEAL_DELAY = 0.35;
// HP events in log order: [time, who, amount, kind, act]
export const EVENTS = ACTS.flatMap((a) => (a.res ? [] : [[a.h, a.by === 'red' ? 'you' : 'red', -a.dmg, a.crit ? 'crit' : a.k === 'power' ? (a.by === 'red' ? 'wind' : 'poison') : a.k, a], ...(a.heal ? [[a.h + HEAL_DELAY, 'red', a.heal, 'heal', a]] : [])]));
const of = (by, k, f = () => true) => ACTS.filter((a) => a.by === by && a.k === k && f(a)).map((a) => a.h);
const WIND = of('red', 'power'), BITE = of('red', 'pet'), BASH = of('red', 'weapon'), POISON = of('you', 'power'), TONGUE = of('you', 'pet'), SLASH = of('you', 'weapon');
const BLOCK = ACTS.filter((a) => a.res === 'block').map((a) => a.h), DODGE = ACTS.filter((a) => a.res === 'dodge').map((a) => a.h), SLASH_HIT = SLASH.filter((h) => !BLOCK.includes(h));

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
// ---- close exchanges: both run in, trade blows, hop back home. [run-in start, run-in end, leave]
const HOME = 6, NEAR = 2.3, MELEE = [[0.3, 1.8, 4.75], [12.7, 13.2, 14.95], [20.6, 20.95, 22.4], [30.55, 31.0, 32.55], [39.4, 39.72, 41.75]];
const RED_Z = [[0, -9]], YOU_Z = [[0, 9]], RUN = [], HOPS = [];
MELEE.forEach(([a, b, out], i) => {
  const from = i ? HOME : 9;
  RED_Z.push([a, -from], [b, -NEAR]); YOU_Z.push([a, from], [b, NEAR]);
  for (const h of [...BASH, ...SLASH].filter((h) => h > a && h < out).sort((x, y) => x - y)) {
    if (BASH.includes(h)) RED_Z.push([h - 0.25, -NEAR], [h - 0.03, -1.0], [h + 0.22, -1.0], [h + 0.42, -NEAR]);
    else YOU_Z.push([h - 0.2, NEAR], [h - 0.02, 1.9], [h + 0.22, 1.9], [h + 0.4, NEAR]);
  }
  RED_Z.push([out, -NEAR], [out + 0.45, -HOME]); YOU_Z.push([out, NEAR], [out + 0.45, HOME]); RUN.push([a, b]); HOPS.push([out, out + 0.45, 1.4]);
});
for (const h of WIND) if (h < T.ko) YOU_Z.push([h, HOME], [h + 0.45, HOME + 1.5], [h + 1.15, HOME + 1.5], [h + 1.6, HOME]);
RED_Z.push([T.boom, -HOME], [T.boom + 0.45, -HOME - 1.1], [T.reveal, -HOME - 1.1], [T.reveal + 0.7, -HOME]);
YOU_Z.push([T.ko, HOME]);
const tidy = (k) => { k.sort((x, y) => x[0] - y[0]); for (let i = 1; i < k.length; i++) if (k[i][0] <= k[i - 1][0]) k[i][0] = k[i - 1][0] + 0.01; return k; };
tidy(RED_Z); tidy(YOU_Z);

// ---- pose clips layered over the ready pose, later ones win: [t0, t1, pose, fadeIn, fadeOut]
const hurt = (h, d = 0.3) => [h, h + d, M.hurt, 0.07, 0.35];
const RED_CLIPS = [
  ...BASH.flatMap((h) => [[h - 0.42, h - 0.08, M.bashWind, 0.2, 0.05], [h - 0.02, h + 0.34, M.bash, 0.08, 0.28]]),
  ...WIND.filter((h) => h < T.ko).map((h) => [h - 0.8, h + 0.2, M.beam, 0.22, 0.3]), [T.giant - 0.2, T.giant + 0.7, M.power, 0.25, 0.1], [T.giant + 0.72, T.ko + 0.4, M.beam, 0.12, 0.4],
  ...BLOCK.map((h) => [h - 0.32, h + 0.4, M.block, 0.18, 0.3]), ...DODGE.map((h) => [h - 0.32, h + 0.3, P0.dodge, 0.15, 0.3]),
  ...SLASH_HIT.map((h) => hurt(h)), ...POISON.filter((h) => !DODGE.includes(h)).map((h) => hurt(h, 0.4)), [8.55, 9.8, M.drain, 0.25, 0.3], [16.9, 17.9, { ...M.sick, ...low }, 0.25, 0.3],
  [T.charge + 0.5, T.boom + 0.6, M.guardUp, 0.3, 0.4], [44.7, 45.6, M.sick, 0.25, 0.2],
].sort((a, b) => a[0] - b[0]);
const YOU_CLIPS = [
  ...SLASH.flatMap((h) => [[h - 0.36, h - 0.06, M.wind, 0.18, 0.05], [h - 0.02, h + 0.34, M.slash, 0.07, 0.28]]),
  ...POISON.map((h) => [h - 0.85, h + 0.12, M.cast, 0.22, 0.28]), ...BASH.map((h) => hurt(h, 0.35)), ...BITE.map((h) => hurt(h, 0.4)),
  ...WIND.filter((h) => h < T.ko).map((h) => [h, h + 0.6, P0.spun, 0.1, 0.3]), [25.05, 25.75, SICK, 0.2, 0.3],
  [T.charge + 0.1, T.throwB, M.callUp, 0.3, 0.05], [T.throwB + 0.05, T.boom + 0.2, M.hurl, 0.08, 0.4], [35.1, 36.1, M.kneel, 0.25, 0.2], [T.rage - 0.15, T.rage + 0.6, M.howl, 0.25, 0.25], [T.rage + 0.7, 38.0, M.stare, 0.2, 0.2],
  [41.95, 42.45, SICK, 0.2, 0.2], [44.9, 46.4, M.kneel, 0.3, 0.2], [46.5, 47.2, M.stare, 0.2, 0.1],
].sort((a, b) => a[0] - b[0]);
const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function layer(A, base, clips, t) { let p = base; for (const [a, b, q, fi, fo] of clips) if (t > a && t < b + fo) p = A.blendPose(p, q, sm((t - a) / fi) * (1 - sm((t - b) / fo))); return p; }

const HITCOL = { weapon: 0xffe14a, poison: 0x8aff2a, pet: 0xffb060, wind: 0xb0fff0, crit: 0xffe14a, ult: 0xb6ff5a };
const last = (list, t) => { let v = null; for (const h of list) if (h <= t) v = h; return v; };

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
  duration: T.DURATION,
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
    const you = createViewer({ name: '@Tee' }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      vamp: F.vampireKit(red), shield: FW.shieldKit(red, 'R'), wolf: F.wolfKit(red, { pos: [-2.4, 0, -1], fur: 0x4c4f5c, belly: 0x8a8d9a, eyes: 0xff4a3a, size: 0.95 }), wind: FW.createSwirl(scene, { seed: 8, count: 220, color: 0x8affe8 }), tornado: FW.createTornado(scene),
      were: FW.werewolfKit(you, { fur: 0x6c86ad, furDark: 0x3f5376 }), sword: FW.swordKit(you, 'L', { glow: 0x22d3ff }), frog: F.frogKit(you, { pos: [2.4, 0, -1.9], size: 0.95 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.wolf.group); scene.attach(kit.frog.group);                                   // pets run around on their own
    const chair = FW.chairMesh(1); chair.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(chair);
    const rageLight = new THREE.PointLight(0xff3a1a, 0, 16, 1.3); scene.add(rageLight);

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), drain: F.createParticles(scene, 120, { soft: true }), splash: F.createParticles(scene, 170), bub: F.createParticles(scene, 60), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 130), pull: F.createParticles(scene, 150) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const debris = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -5); crack.renderOrder = 2; scene.add(crack);
    // the water bomb and its explosion shell
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa8ff4a).multiplyScalar(1.25) })), F.glowSprite(0x6ad81a, 3.2)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0x8aff3a, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8aff3a).multiplyScalar(1.0), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xdcffb0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🧛', '🌪️', '🛡️', '🐺', '🪑'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'Tee', color: '#22d3ff', icons: ['🐺', '☠️', '🗡️', '🐸', '💣'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 120], poison: ['#b6ff5a', 128], pet: ['#ffd08a', 116], wind: ['#b0fff0', 132], crit: ['#ffe14a', 150], ult: ['#c8ff7a', 200], heal: ['#ff9aa6', 64] };
    const nums = EVENTS.map(([t, who, amt, kind, a], i) => {
      const [color, size0] = style[kind], size = kind === 'pet' && who === 'red' ? 88 : size0;
      return { t, who, kind, i, item: hud.add(textCanvas(kind === 'heal' ? `🩸+${amt}` : `${amt}${a.x ? ' ×1.5' : ''}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const pill = { stroke: '#140a00', strokeWidth: 10, pad: 22, radius: 28 };
    // [text, from, to, style]: short titles over the action
    const pops = [
      ['โบนัสคนดู: Tee ตีแรงขึ้น 14%', 0.3, 4.6, { size: 56, color: '#0a1a20', stroke: null, strokeWidth: 0, bg: '#22d3ff', border: '#ffffff', pad: 20, radius: 26, y: 1425, rot: 0 }],
      ...ACTS.filter((a) => a.crit).map((a) => ['คริติคอล!', a.h, a.h + 1.15, { size: 165, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 }]),
      ...BLOCK.map((h) => ['🛡️ กันได้!', h, h + (h < 10 ? 0.75 : 0.5), { size: 130, color: '#ffffff', stroke: '#3a0a0a', strokeWidth: 20, y: 480 }]),
      ['🌪️ ลมชนะพิษ ×1.5', 6.25, 7.45, { size: 92, color: '#d8fff6', bg: 'rgba(10,52,48,0.94)', border: '#8affe0', ...pill, y: 440 }],
      ...DODGE.map((h) => ['เรดหลบได้!', h - 0.05, h + 0.75, { size: 130, color: '#ffffff', stroke: '#3a0a0a', strokeWidth: 20, y: 480 }]),
      ['☠️ ติดพิษ!', 16.25, 17.2, { size: 125, color: '#b6ff5a', stroke: '#10240a', strokeWidth: 20, y: 480 }],
      ['🌪️ พิษหายเกลี้ยง!', 18.5, 19.55, { size: 104, color: '#d8fff6', stroke: '#06302a', strokeWidth: 18, y: 480 }],
      ['💣 ระเบิดพลัง!', T.throwB - 0.05, T.boom + 0.9, { size: 140, color: '#c8ff7a', stroke: '#12300a', strokeWidth: 22, y: 470 }],
      ['HP 31', 34.75, 35.55, { size: 190, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 26, y: 480 }],
      ['🐺 คลั่ง! ตีแรง ×1.5', T.rage, 37.85, { size: 104, color: '#ff8a5a', stroke: '#3a0400', strokeWidth: 20, y: 480 }],
    ].map(([s, a, b, o], i) => ({ a, b, rot: o.rot ?? (i % 2 ? 0.05 : -0.05), item: big(s, o) }));
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 });
    const card = big('🪑 ปาเก้าอี้', { size: 100, color: '#ffd84a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 30, radius: 34, y: 520 });
    const unused = big('ยังไม่ได้ปาเลย!', { size: 104, color: '#ffffff', stroke: '#3a0000', strokeWidth: 16, bg: '#c8262a', border: '#ffffff', pad: 22, radius: 24, y: 370 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, chair, rageLight, fx, ph, debris, crack, bomb, bombLight, shell, wave, goldLight, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, pops, ko, winT, card, unused, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'crit' || kind === 'ult' ? 1.2 : Math.abs(amt) < 8 ? 0.6 : 0.9) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red') + BLOCK.reduce((s, h) => s + (t >= h && t < h + 0.6 ? 0.35 * Math.exp(-(t - h) * 7) : 0), 0), kY = kick('you');
    const run = running(RUN), hopZ = hopY(HOPS);

    // ================= Red =================
    const rz = kn(t, RED_Z) - kR * 0.45, side = DODGE.reduce((s, h) => s + win(h - 0.35, h + 0.65, 0.28), 0);
    red.root.position.set(ending ? 2.6 : side * 2.5, ARENA_TOP + hopZ + side * 0.25, ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : t > T.win - 0.3 ? -0.5 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    const CROSS = { ...A.POSES.armsCrossed, ...low };
    let pR = t > T.win - 0.25 ? A.poseAt([[T.win - 0.25, M.guard], [T.win + 0.05, 'victory'], [T.card, 'victory'], [T.card + 0.45, M.shrug], [T.unused - 0.2, M.shrug], [T.unused + 0.2, CROSS], [80, CROSS]], t) : layer(A, t > 28.4 && t < 30.6 ? A.poseAt([[28.4, M.guard], [28.7, GUARD_LOW], [30.3, GUARD_LOW], [30.55, M.guard]], t) : A.blendPose(M.guard, GUARD_LOW, win(16.9, 18.6, 0.3)), RED_CLIPS, t);
    pR = A.blendPose(pR, A.walk(t, { run: true, speed: 2.1 }), run);
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.3 * kR, 0.2 * kR, 0], head: [-0.35 * kR, 0, 0.12 * kR] });
    red.setPose(pR);
    const redHurt = EVENTS.some(([te, w, amt]) => w === 'red' && amt < -5 && t > te && t < te + 0.6);
    red.setExpression(ending ? 'smirk' : redHurt ? 'surprised' : t < 4 ? 'angry' : t < 5 ? 'smirk' : t > 8.4 && t < 10 ? 'happy' : t > 16.6 && t < 17.5 ? 'sad' : t > 18.4 && t < 20 ? 'happy' : t > 26.4 && t < 28.6 ? 'scared' : t > 28.6 && t < 30.6 ? 'smirk' : t > 36.5 && t < 38.4 ? 'surprised' : t > 42.2 && t < 45.6 ? 'angry' : t > T.win - 0.1 && t < T.card ? 'happy' : t > T.card && t < T.unused ? 'surprised' : 'smirk', A.isBlinking(t, 2));
    kit.vamp.set(1, t, { lift: Math.min(1, run * 0.9 + kR * 0.8 + win(8.55, 9.9, 0.3) * 0.7 + WIND.reduce((s, h) => s + win(h - 0.8, h + 0.5, 0.2) * 0.7, 0) + win(T.boom, 28.8, 0.2) + side * 0.6 + win(T.win, T.end - 0.3, 0.4) * 0.5 + 0.05) });
    kit.shield.set(1, { hit: Math.max(0, ...BLOCK.map((h) => (t >= h && t < h + 0.35 ? 1 - (t - h) / 0.35 : 0)), ...BASH.map((h) => (t >= h && t < h + 0.2 ? 0.5 * (1 - (t - h) / 0.2) : 0))) });
    const blowOff = Math.max(win(18.0, 19.1, 0.2), win(39.35, 39.75, 0.12) * 0.7, win(T.giant - 0.1, T.ko, 0.3));
    kit.wind.update(t, ending ? 0.25 : Math.min(1, 0.22 + blowOff + WIND.reduce((s, h) => s + win(h - 0.85, h + 0.1, 0.2) * 0.8, 0)), red.root.position, { radius: 1.9 + blowOff * 0.8, height: 6.8, speed: 1 + blowOff * 0.6 });

    // ================= the viewer =================
    // the last tornado carries Tee up, spins them and drops them flat on the back: th = lean backwards (PI/2 = lying)
    const HALF = 3.1, FLAT = 0.68, KZ = 7.4;
    let yy = hopZ, yz = kn(t, YOU_Z), th = 0, ry = 0;
    for (const h of WIND) if (h < T.ko && t > h && t < h + 0.7) { const k = (t - h) / 0.7; yy += Math.sin(Math.PI * k) * 1.9; ry = Math.PI * 2 * sm(k); }
    if (t >= T.ko) {
      const up = prog(T.ko, T.ko + 0.6, A.ease.out), dn = prog(T.ko + 0.6, T.koFall, (x) => x * x); th = Math.PI / 2 * sm(dn); ry = Math.PI * 4 * sm((t - T.ko) / (T.koFall - T.ko));
      const cy = A.lerp(HALF + up * 3.2, FLAT, dn), cz = HOME + (KZ - HOME) * sm((t - T.ko) / (T.koFall - T.ko)); yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th);
      yy += t > T.koFall && t < T.koFall + 0.3 ? Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35 : 0;
    }
    const up = prog(T.charge, 26.7) * (1 - prog(27.8, 28.4, (x) => x * x)); yy += up * (2.6 + Math.sin(t * 5) * 0.12);
    if (ending) { yy = 0; yz = 9.8; th = 0; ry = 0; }
    const standing = th < 0.05, rage = ending ? 0 : prog(T.rage, T.rage + 0.4) * (1 - prog(T.koFall - 0.3, T.koFall));
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + yy, yz + (standing ? kY * 0.45 : 0)); you.root.rotation.set(th, Math.PI + ry, 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = t >= T.ko ? A.blendPose(P0.spun, P0.lying, prog(T.koFall - 0.25, T.koFall)) : layer(A, M.ready, YOU_CLIPS, t);
    pY = A.blendPose(pY, A.walk(t + 0.2, { run: true, speed: 2.1 }), run);
    if (ending) pY = M.rubHead;
    const shiver = win(35.0, 36.4) * 0.035 + rage * 0.012 + win(44.9, 46.5) * 0.045;
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.3 * kY, -0.2 * kY, Math.sin(t * 55) * shiver], head: [-0.35 * kY, Math.sin(t * 47) * shiver, -0.12 * kY] });
    you.setPose(pY);
    const youHurt = EVENTS.some(([te, w, amt]) => w === 'you' && amt < 0 && t > te - 0.05 && t < te + 0.7);
    you.setExpression(ending ? 'sad' : t > T.ko ? (t < T.koFall ? 'scared' : 'sad') : youHurt ? 'scared' : t > 4.1 && t < 5 ? 'surprised' : t > 10.7 && t < 11.3 ? 'surprised' : t > 16.3 && t < 17.8 ? 'happy' : t > 17.8 && t < 19.4 ? 'surprised' : t > 25 && t < 26 ? 'sad' : t > 27.6 && t < 28.7 ? 'happy' : t > 29.4 && t < 30.5 ? 'surprised' : t > 35 && t < 36.4 ? 'sad' : t > 45.8 ? 'scared' : rage > 0.3 ? 'angry' : 'determined', t > T.koFall && !ending ? true : A.isBlinking(t));
    kit.were.set(1, t, { rage }); kit.sword.set(1, { charge: Math.min(1, SLASH.reduce((s, h) => s + win(h - 0.35, h + 0.3, 0.12), 0) + rage * 0.1) });
    S.rageLight.position.set(-1.5, you.root.position.y + 4, you.root.position.z - 1.6); S.rageLight.intensity = rage * (7 + Math.sin(t * 14) * 2);
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    you.tag.visible = standing && !ending && t < 1.9; you.tag.scale.copy(S.tagBase).multiplyScalar(0.55);
    kit.auraY.update(t, { poison: ending ? 0.2 : !standing || t > T.ko ? 0 : Math.min(1, 0.3 + POISON.reduce((s, h) => s + win(h - 0.9, h + 0.3) * 0.7, 0) + win(T.charge, T.boom) * 0.7 + rage * 0.25) });

    // ================= pets =================
    const near = yz - 2.3, dogHome = [-2.6, rz - 1.6];
    let dx = dogHome[0], dz = dogHome[1], dy = 0, wrun = run, howl = 0;
    for (const b of BITE) { const a = b - 0.5, c = b + 0.85; if (t > a && t < c) { const k = t < b ? prog(a, b, (x) => x * x * 0.4 + x * 0.6) : 1 - prog(b + 0.22, c); dx = A.lerp(dogHome[0], -0.8, k); dz = A.lerp(dogHome[1], near, k); dy = t > b - 0.22 && t < b + 0.2 ? Math.sin(Math.PI * (t - b + 0.22) / 0.42) * 1.5 : 0; wrun = 1; } }
    if (t > T.win && !ending) howl = win(T.win + 0.1, T.win + 1.5, 0.3);
    if (ending) { dx = 1.7; dz = 5.0; dy = 0; wrun = 0; }
    kit.wolf.group.position.set(dx, ARENA_TOP + dy, dz); kit.wolf.group.rotation.set(0, ending ? Math.PI : t > T.win ? -0.7 * prog(T.win, T.win + 0.4) : 0, 0); kit.wolf.set(1, t, { run: wrun, howl });
    // frog: waits behind its owner; hops forward and slaps with its tongue (long shot)
    let fz = t >= T.ko ? HOME + 5.2 : A.lerp(yz, HOME, 0.6) + 1.9, fx0 = -2.5, hop = run ? Math.abs(Math.sin(t * 9)) * run * 0.6 : 0, tongue = 0;
    const fHome = fz;
    for (const h of TONGUE) if (t > h - 0.5 && t < h + 0.75) { const u = prog(h - 0.5, h - 0.15, lin), back = prog(h + 0.3, h + 0.75, lin), k = u * (1 - back); fz = A.lerp(fHome, 1.9, k); fx0 = A.lerp(-2.5, -1.2, k); hop = Math.max(Math.sin(Math.PI * u), Math.sin(Math.PI * back)); tongue = 6.4 * Math.max(0, 1 - Math.abs(t - h) / 0.18); }
    if (ending) { fx0 = -3.0; fz = 5.0; hop = 0; }
    kit.frog.set(1, t, { hop, tongue }); kit.frog.body.rotation.x = tongue ? -0.12 : 0;
    kit.frog.group.position.set(fx0, ARENA_TOP + hop * 1.0, fz); kit.frog.group.rotation.set(0, Math.PI, 0);

    // ================= attack streams (poison / water), blood drain =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hY = F.handOf(you, 'R').getWorldPosition(new V3());
    const chR = new V3(0, ARENA_TOP + 3.6, rz + 0.5), chY = new V3(0, you.root.position.y + (standing ? 3.4 : 1.6), t > T.ko ? you.root.position.z + 1.5 : yz - 0.5);
    const POI = [0xe6ff9a, 0x7de02a, 0x9a3cff], lane = new V3(0, ARENA_TOP + 3.6, -HOME + 0.5), miss = new V3(-0.4, ARENA_TOP + 2.6, -HOME - 7);
    const streams = POISON.map((h) => [h - 0.42, h + 0.28, hY, DODGE.includes(h) ? miss : lane, POI, h > T.rage ? 1.6 : 1.1]);
    const st = streams.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u) * sc; col.set(cols[p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + wob, A.lerp(from.y, to.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u) * sc, A.lerp(from.z, to.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * 0.6), sc > 1.5 ? 0.42 : 0.62, col);
    }
    fx.stream.commit();
    const dk = ending ? 0 : Math.max(win(8.5, 9.8, 0.25), ...ACTS.filter((a) => a.heal).map((a) => win(a.h + 0.15, a.h + 0.85) * 0.8));
    for (let i = 0; i < fx.drain.count; i++) {
      if (dk < 0.01) { fx.drain.hide(i); continue; }
      const [p0, p1, p2] = ph.drain[i], u = (t * 1.1 + p0) % 1, sw = Math.sin(u * 9 + p1 * 6.28 + t * 3) * (0.9 * Math.sin(Math.PI * u) + 0.15);
      col.set(p2 < 0.3 ? 0xff9aa0 : p2 < 0.75 ? 0xff2a3a : 0xa00818);
      fx.drain.set(i, sw, A.lerp(chY.y, chR.y + 0.4, u) + Math.sin(Math.PI * u) * 0.9 + Math.cos(u * 9 + p1 * 6.28) * 0.5, A.lerp(chY.z, chR.z, u), 0.3 + p1 * 0.3, dk * 0.95 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), col);
    }
    fx.drain.commit();
    // splash at each hit
    const sparks = [...EVENTS, ...BLOCK.map((h) => [h, 'red', -1, 'weapon'])].sort((x, y) => x[0] - y[0]), ev = sparks.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && (ev[3] === 'crit' || ev[3] === 'ult') ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // poison bubbles cling to Red, then his own wind blows them away (that is why he never loses HP to poison)
    const PW = [[16.2, 18.1, 18.95], [38.6, 39.3, 39.7], [43.5, T.giant - 0.1, T.giant + 0.6]], pw = PW.find(([a, , c]) => t > a && t < c);
    for (let i = 0; i < fx.bub.count; i++) {
      if (!pw || ending) { fx.bub.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.bub[i], u = (t * (0.5 + p1 * 0.4) + p0) % 1, off = prog(pw[1], pw[2], lin), a = p2 * 6.28 + t + off * 7, rr = 1.2 + p1 * 0.7 + off * off * 6, pk = prog(pw[0], pw[0] + 0.3) * (1 - off * off);
      col.set(p3 < 0.7 ? 0x86e02a : 0xa04aff);
      fx.bub.set(i, Math.cos(a) * rr, ARENA_TOP + 0.4 + u * 6.4 + off * 3, rz + Math.sin(a) * rr, 0.26 + p3 * 0.3, pk * 0.85 * Math.sin(Math.PI * u), col);
    }
    fx.bub.commit();

    // ================= Red's wind: a tornado crosses the ring and lifts Tee =================
    const wh = WIND.find((h) => t > (h === T.ko ? T.giant : h - 0.8) && t < h + (h === T.ko ? 1.0 : 0.75)), wBig = wh === T.ko;
    if (wh && !ending) {
      const s0 = wBig ? T.giant : wh - 0.8, go = wBig ? 46.7 : wh - 0.5, k = prog(go, wh, (x) => x * x * 0.5 + x * 0.5), end = wh + (wBig ? 1.0 : 0.75);
      kit.tornado.update(t, prog(s0, s0 + (wBig ? 0.8 : 0.35)) * (1 - prog(end - 0.35, end)), new V3(-0.2, ARENA_TOP, A.lerp(-HOME + 2.2, t > wh ? yz : HOME, k)), wBig ? 1.75 : 1.15);
    } else kit.tornado.update(t, 0, new V3());

    // ================= the ultimate: water bomb =================
    const grow = prog(T.charge + 0.1, T.throwB - 0.1, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, you.root.position.y + 9.2, you.root.position.z - 0.4);
    S.bomb.visible = t > T.charge + 0.1 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 3.1 * (1 + Math.sin(t * 24) * 0.04)));
    S.bomb.position.lerpVectors(top, new V3(0, ARENA_TOP + 3, -5), fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 26 : boom ? 120 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(T.charge, T.throwB, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? 0x9aff3a : 0xffffff); fx.pull.set(i, S.bomb.position.x + Math.cos(a) * rr, S.bomb.position.y + y, S.bomb.position.z + Math.sin(a) * rr, 0.3, k * u, col);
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
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.4, T.reveal + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, T.boom + 1.1, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.66, 0.8, 0.62); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, -6 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    // dust: falls, landings after the crit
    const dusts = [...MELEE.map(([, b]) => [b, 0, 0]), ...WIND.filter((h) => h < T.ko).map((h) => [h + 0.68, 0, HOME + 1.5]), [T.koFall, 0, 7]].sort((x, y) => x[0] - y[0]).filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= bursts, KO stars, the unused chair =================
    const bA = [...EVENTS.filter(([, w, amt]) => w === 'red' && amt < -5).map(([h, w, , k]) => [h, k === 'poison' ? 0x3f7a14 : k === 'ult' ? 0x8aff3a : 0x6a4e10, k === 'ult' ? 2.2 : 0.5]), ...BLOCK.map((h) => [h, 0x8a7a5a, 0.6]), [T.win, 0xff3a3a, 1.1]].sort((x, y) => x[0] - y[0]).filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, new V3(0, ARENA_TOP, rz), bA ? bA[1] : 0xffffff, bA ? bA[2] : 1);
    const bB = [...EVENTS.filter(([, w]) => w === 'you').map(([h, , , k]) => [h, k === 'wind' ? 0x2a7a6a : k === 'pet' ? 0x7a5020 : 0x6a4e10, k === 'crit' ? 1.0 : 0.55]), [T.rage, 0xff3a1a, 1.4]].sort((x, y) => x[0] - y[0]).filter(([b]) => b <= t).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, new V3(0, ARENA_TOP, t > T.ko ? HOME : yz), bB ? bB[1] : 0xffffff, bB ? bB[2] : 1);
    const chk = prog(T.card + 0.35, T.card + 0.75, lin) * (ending ? 0 : 1), cb = Math.max(0, Math.sin((t - T.card) * 5.2)) * 0.5 * (1 - prog(T.unused, T.unused + 0.3));
    S.chair.visible = chk > 0.01; S.chair.scale.setScalar(Math.max(1e-3, A.ease.back(chk)) * 1.35); S.chair.position.set(-3.1, ARENA_TOP + 1.85 + cb, rz + 1.2); S.chair.rotation.set(0, -0.5 + Math.sin(t * 2.2) * 0.3, cb * 0.15);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, you.root.position.z + 5.4 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });
    const gold = win(T.card + 0.3, T.end - 0.1, 0.4) * (0.75 + 0.25 * Math.sin(t * 7)), gk = Math.max(gold, rage * 0.8), atR = rage > 0.01;                // red embers around Tee while enraged
    S.goldLight.position.set(-2.5, 5, rz + 1.5); S.goldLight.intensity = gold * 5;
    for (let i = 0; i < fx.gold.count; i++) {
      if (gk < 0.01) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.7 + p1 * 1.3;
      col.set(atR ? (i % 3 ? 0xff3a1a : 0xffa04a) : i % 3 ? 0xffc83a : 0xfff4c0); fx.gold.set(i, (atR ? 0 : -3.1) + Math.cos(a) * rr, (atR ? you.root.position.y : ARENA_TOP) + u * (atR ? 8 : 5), (atR ? yz : rz + 1.2) + Math.sin(a) * rr, 0.36 * (1 - u * 0.6), gk * Math.sin(Math.PI * u), col);
    }
    fx.gold.commit();

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P0.pointCam], [T.you - 0.2, P0.pointCam], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P0.pointCam]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)), move = (t0, t1, a, b, e = lin) => { const k = prog(t0, t1, e); return { pos: c3(a.pos, b.pos, k), look: c3(a.look, b.look, k), fov: A.lerp(a.fov, b.fov, k) }; };
    let cam;
    // (stone pillars stand at radius 17.4: wide shots look in between them, side shots stay inside the ring)
    const V = {
      side: (a, b) => move(a, b, { pos: [-15.4, 2.6, -1.8], look: [0, 3.9, 0], fov: 60 }, { pos: [-14.6, 3.2, 1.2], look: [0, 3.9, 0], fov: 57 }),
      side2: (a, b) => move(a, b, { pos: [-15.2, 3.8, 2.8], look: [0, 3.8, 0.2], fov: 59 }, { pos: [-14.6, 2.6, -0.6], look: [0, 3.9, 0], fov: 57 }),
      overRed: (a, b) => move(a, b, { pos: [-7.0, 8.6, -14.0], look: [0.2, 3.2, 2.6], fov: 48 }, { pos: [-6.8, 7.4, -12.2], look: [0, 3.4, 3.4], fov: 46 }),
      bite: (a, b) => move(a, b, { pos: [-13.4, 2.8, 1.6], look: [-0.4, 3.5, 4.2], fov: 56 }, { pos: [-12.8, 2.8, 2.8], look: [0, 3.7, 4.8], fov: 54 }),
      overYou: (a, b) => move(a, b, { pos: [-6.6, 8.4, 18.6], look: [0, 3, -0.8], fov: 47 }, { pos: [-6.4, 7.0, 16.6], look: [0, 3, -1.8], fov: 46 }),
      red: (a, b) => move(a, b, { pos: [-3.6, 4.6, 5.2], look: [-0.2, 4.0, -6], fov: 45 }, { pos: [-2.6, 4.2, 3.6], look: [-0.1, 4.2, -6], fov: 43 }),
      you: (a, b) => move(a, b, { pos: [-5.6, 4.4, -3.4], look: [0, 3.8, 6], fov: 46 }, { pos: [-4.4, 4.3, -2.2], look: [0, 4.0, 6], fov: 43 }),
      low: (a, b) => move(a, b, { pos: [-6.5, 1.4, -5.0], look: [0, 6.0, 5.6], fov: 52 }, { pos: [-7.5, 1.0, -6.4], look: [0, 8.2, 5.6], fov: 56 }),
      boom: (a, b) => move(a, b, { pos: [-6.6, 10.5, 19], look: [0, 4.4, -2], fov: 50 }, { pos: [-6.4, 8.6, 17], look: [0, 3.2, -4], fov: 46 }, A.ease.out),
      rage: (a, b) => move(a, b, { pos: [-4.4, 2.2, -1.6], look: [0, 4.4, 6], fov: 50 }, { pos: [-2.2, 3.4, -1.6], look: [0, 4.6, 6], fov: 45 }, inOut),
      giant: (a, b) => move(a, b, { pos: [-7.4, 9.2, -15], look: [0.4, 4.6, 1.6], fov: 52 }, { pos: [-7.0, 7.6, -13.2], look: [0, 5.0, 3], fov: 52 }),
      fall: (a, b) => move(a, b, { pos: [-13.6, 3.0, 2.6], look: [0, 5.8, 5.6], fov: 60 }, { pos: [-12.4, 3.0, 4.6], look: [0, 3.2, 7.4], fov: 56 }, inOut),
    };
    const CUTS = [[1.85, 5.0, 'side'], [5.0, 7.45, 'overRed'], [7.45, 8.7, 'bite'], [8.7, 9.95, 'red'], [9.95, 12.15, 'overYou'], [12.15, 15.1, 'side2'], [15.1, 17.35, 'overYou'], [17.35, 18.75, 'red'], [18.75, 19.95, 'overRed'], [19.95, 20.6, 'bite'],
      [20.6, 22.55, 'side'], [22.55, 24.3, 'overRed'], [24.3, 25.05, 'bite'], [25.05, 25.95, 'you'], [25.95, T.throwB, 'low'], [T.throwB, 28.85, 'boom'], [28.85, 30.6, 'red'], [30.6, 32.65, 'side2'], [32.65, 34.25, 'overRed'], [34.25, 35.05, 'bite'], [35.05, 36.35, 'you'], [36.35, 37.95, 'rage'],
      [37.95, 39.45, 'overYou'], [39.45, 42.1, 'side'], [42.1, 42.95, 'you'], [42.95, 44.75, 'overYou'], [44.75, 45.7, 'you'], [45.7, 47.4, 'giant'], [47.4, T.win - 0.1, 'fall']];
    const cc = CUTS.find(([a, b]) => t >= a && t < b);
    if (t < 1.85) cam = move(0, 1.85, { pos: [-5.0, 8.6, 20.5], look: [0.5, 3, 0], fov: 50 }, { pos: [-11.8, 4.0, 5.6], look: [0, 3.4, 0], fov: 55 }, inOut);
    else if (cc) { cam = V[cc[2]](cc[0], cc[1]); if (cc[2] === 'bite') { const d = yz - HOME + 0.7; cam.pos[2] += d; cam.look[2] += d; } }
    else if (!ending) { const a = prog(T.win - 0.1, T.end, lin); cam = { pos: [-6.4 + a * 1.6, 2.0 + a * 0.8, 7.2 - a * 0.6], look: [-0.6, 4.0, -4], fov: 50 }; }
    else cam = { pos: [1.9, 5.4, -8.4 + prog(T.end, T.DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && kind !== 'tick' && kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.2, -amt * 0.012), 0.4) : 0), 0) + shakeAt(T.boom, 0.6, 1.0) + BLOCK.reduce((s, h) => s + shakeAt(h, 0.12, 0.3), 0) + shakeAt(T.koFall, 0.3) + win(T.rage, T.rage + 0.9, 0.2) * 0.06 + win(T.giant, T.ko, 0.5) * 0.05 + win(T.charge, T.throwB, 0.5) * 0.05;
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
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, poisoned: !!pw, low: 0, used: false }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, poisoned: false, low: hp.you < 69 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.throwB }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'heal' ? 0.9 : n.kind === 'wind' && t < T.ko ? 0.8 : n.kind === 'ult' || n.kind === 'crit' ? 1.6 : 1.0;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (n.who === 'you' && !standing ? 3.4 : 5.6), n.who === 'red' ? rz : yz).project(camera);
      const side = n.who === 'red' ? -1 : 1, off = n.kind === 'heal' ? -40 : 70;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * off)), y = Math.min(1340, Math.max(480, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    const fl = (t0, k, d) => (t >= t0 && t < t0 + d ? k * (1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(fl(T.boom, 0.9, 0.3), fl(T.ko, 0.55, 0.16), ...ACTS.filter((a) => a.crit).map((a) => fl(a.h, 0.28, 0.12))) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    for (const p of H.pops) pop(p.item, p.a, p.b, { rot: p.rot });
    pop(H.ko, T.ko + 0.7, T.win - 0.3, { rot: -0.06 });
        pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.card, T.card + 0.35, T.end - 0.3); pop(H.unused, T.unused, T.end - 0.3, { rot: -0.06 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
