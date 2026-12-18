// Word City (เมืองที่พูดได้วันละ 100 คำ): shared set, crowd, word counters and mouth zippers for all 6 shots.
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import { createTownsperson, walkerLanes, standingLife, TOWN_SHIRTS, TOWN_PANTS, TOWN_SKINS, TOWN_HAIR } from '../../lib/townsfolk.js';

export const W = T.WORLD;           // 3
// Layout in world units (street along z). Road |x| < 10.8, sidewalks 10.8..31.8 each side.
// +x sidewalk: action strip x 12..19 (Ohm, stall, benches); walker lanes x = 22, 26; standers on grass x > 33.
export const LAYOUT = { curbX: 10.8, laneX: 5.4, stallX: 14.2, stallZ: -10, benchX: 16, benchZ: 4, bench2Z: 16 };

export function buildSet(scene, stage, lights, { mode = 'day', seed = 4, stall = true, benches = true } = {}) {
  T.toonLighting(stage, lights, mode);
  const S = T.street(scene, { mode, seed, sidewalk: 7, carsParked: 8, keepClear: [-40, 40] });
  const out = { S };
  if (stall) out.stall = T.stall(scene, { x: LAYOUT.stallX, z: LAYOUT.stallZ, ry: Math.PI / 2, scale: W, stripe: 0xe8574a });
  if (benches) {
    out.bench1 = T.bench(scene, { x: LAYOUT.benchX, z: LAYOUT.benchZ, ry: -Math.PI / 2, scale: W * 1.15 });
    out.bench2 = T.bench(scene, { x: LAYOUT.benchX, z: LAYOUT.bench2Z, ry: -Math.PI / 2, scale: W * 1.15, color: 0x8a5a32 });
  }
  return out;
}

// ---- floating word counter (sprite: always faces the camera) ----
const COLORS = { normal: ['#7ff7ff', '#0b3a52'], low: ['#ff5a5a', '#4a0b0b'], zero: ['#b8b8c0', '#2a2a32'], gold: ['#ffe27a', '#5a3a00'] };
export function wordCounter(parent, { n = 100, y = 7, size = 1.1, style } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  sp.scale.set(size * 2, size, 1); sp.position.y = y; sp.renderOrder = 10; parent.add(sp);
  let cur = null, curStyle = null;
  function set(v, st) {
    v = Math.max(0, Math.round(v));
    st = st || style || (v === 0 ? 'zero' : v <= 5 ? 'low' : 'normal');
    if (v === cur && st === curStyle) return;
    cur = v; curStyle = st;
    const [fg, bg] = COLORS[st];
    g.clearRect(0, 0, 256, 128);
    g.fillStyle = bg + 'dd'; g.beginPath(); g.roundRect(8, 14, 240, 100, 46); g.fill();
    g.lineWidth = 8; g.strokeStyle = fg; g.stroke();
    g.font = 'bold 76px "Loma", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = fg; g.shadowBlur = 18; g.fillStyle = fg; g.fillText(String(v), 128, 68); g.shadowBlur = 0;
    tex.needsUpdate = true;
  }
  set(n);
  return { sprite: sp, set, get value() { return cur; }, pop(k) { sp.scale.set(size * 2 * k, size * k, 1); } };
}

// ---- glowing zipper over a mouth (head-local; face front at z = 0.75, mouth at y ≈ 0.3) ----
export function mouthZip(head, { y = 0.3, z = 0.765, w = 0.62 } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ffd84a'; g.shadowColor = '#ffb000'; g.shadowBlur = 10;
  g.fillRect(10, 26, 236, 12);
  for (let x = 16; x < 240; x += 16) { g.fillRect(x, 16, 8, 32); }
  g.fillStyle = '#c0c4cc'; g.fillRect(200, 6, 30, 52);                       // pull tab
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: tex, transparent: true, emissive: 0xffc400, emissiveMap: tex, emissiveIntensity: 1.4, depthWrite: false }));
  m.position.set(0, y, z); m.visible = false; head.add(m);
  return { mesh: m, set(k) { m.visible = k > 0.01; m.scale.set(Math.max(0.01, k), 1, 1); } };
}

// ---- random-but-deterministic townsperson ----
export function townie(k, extra = {}) {
  const pick = (arr, s) => arr[(k * 7 + s) % arr.length];
  return createTownsperson({ shirt: pick(TOWN_SHIRTS, 1), pants: pick(TOWN_PANTS, 3), skin: pick(TOWN_SKINS, 2), hair: pick(TOWN_HAIR, 5),
    hairStyle: ['short', 'long', 'short', 'bun', 'bald', 'short'][k % 6], ...extra });
}

// ---- crowd for the street (rule 9): lanes on both sidewalks + a few standers on the grass ----
export function crowd(scene, { seed = 1, counters = true, density = 1, skip = [] } = {}) {
  const lanes0 = [
    { x: 22, dir: -1, speed: 3.4, count: Math.round(3 * density), phase: 10, gap: 85 },
    { x: 26.5, dir: 1, speed: 4.3, count: Math.round(2 * density), phase: 60, gap: 120 },
    { x: -17, dir: 1, speed: 3.9, count: Math.round(3 * density), phase: 30, gap: 80 },
    { x: -22, dir: -1, speed: 2.8, count: Math.round(2 * density), phase: 5, gap: 110 },
    { x: -27, dir: 1, speed: 3.1, count: Math.round(2 * density), phase: 90, gap: 115 },
  ];
  const lanes = lanes0.filter((l) => !skip.includes(l.x));
  const ctrs = [];
  const make = (k) => { const p = townie(k + seed * 13); if (counters) ctrs.push({ c: wordCounter(p.root, { n: 20 + ((k * 37) % 79), y: p.height + 1.1, size: 1.0 }) }); return p; };
  const L = walkerLanes(scene, { lanes, zMin: -240, zMax: 240, seed, make });
  const standers = [
    { x: 35, z: -30, ry: -1.3, kind: 'chat' }, { x: 37.5, z: -27, ry: -2.4, kind: 'chat' },
    { x: 34, z: 30, ry: -1.6, kind: 'look' }, { x: -35, z: -12, ry: 1.2, kind: 'phone' },
    { x: -36, z: 26, ry: 2.0, kind: 'chat' }, { x: -33.5, z: 29, ry: 0.9, kind: 'chat' },
  ].map((s, i) => {
    const p = townie(40 + i + seed); p.root.position.set(s.x, 0, s.z); p.root.rotation.y = s.ry; scene.add(p.root);
    if (counters) { const base = 15 + ((i * 53) % 80); ctrs.push({ c: wordCounter(p.root, { n: base, y: p.height + 1.1, size: 1.0 }), base, talker: s.kind === 'chat' }); }
    return { ...s, p };
  });
  function update(t) {
    L.update(t);
    standers.forEach((s, i) => standingLife(s.p, t, { kind: s.kind, seed: i * 1.3 }));
    for (const { c, base, talker } of ctrs) if (talker) c.set(Math.max(1, base - Math.floor(t * 1.2)));
  }
  return { update, walkers: L.walkers, standers };
}

// ---- traffic: a few cars on the road lanes, looping ----
export function traffic(scene, S, { cars = 3, seed = 7, clear = null } = {}) {
  const list = [];
  for (let i = 0; i < cars; i++) {
    const dir = i % 2 ? -1 : 1;
    const c = T.car(S.root, { x: dir * 1.8, z: 0, ry: dir > 0 ? 0 : Math.PI, mode: 'day', seed: seed + i, type: ['sedan', 'hatch', 'taxi', 'van'][i % 4] });
    list.push({ c, dir, speed: 9 + i * 2, off: i * 70 });
  }
  return {
    update(t) {
      for (const L of list) {
        let z = (L.off + L.dir * L.speed * t) % 300; if (z < 0) z += 300; z -= 150;
        L.c.group.position.z = z; L.c.update(t, { speed: L.speed });
        L.c.group.visible = !(clear && clear(z * W));
      }
    },
  };
}

// talking Ohm mouth: alternates open/closed while speaking
export const ohmTalk = (t, rate = 7) => (Math.sin(t * rate * Math.PI) + Math.sin(t * rate * 0.53 * Math.PI) * 0.6 > 0.2 ? 'surprised' : 'happy');

// camera with hard cuts: cuts = [[t0, t1, fromView, toView, easing?], ...]; each view = { pos, look, fov }
import { cameraAt } from '../../lib/stage.js';
export function cutCam(camera, cuts, t) {
  let c = cuts[0];
  for (const k of cuts) if (t >= k[0]) c = k;
  cameraAt(camera, [[c[0], c[2]], [c[1], c[3], c[4]]], Math.min(t, c[1]));
}

// sign board held in a hand (canvas text), returns group to attach to a hand
export function signBoard(text, { w = 2.6, h = 1.5, bg = '#fff7e0', fg = '#2a1a10' } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 300; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 300); g.lineWidth = 14; g.strokeStyle = '#a86a3a'; g.strokeRect(7, 7, 498, 286);
  g.fillStyle = fg; g.font = 'bold 92px "Loma", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 156);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const grp = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), [0, 0, 0, 0, 0, 0].map((_, i) => i === 4 ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }) : new THREE.MeshStandardMaterial({ color: 0xa86a3a })));
  board.castShadow = true; board.position.y = h / 2 + 0.9; grp.add(board);
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), new THREE.MeshStandardMaterial({ color: 0x8a5a32 })); stick.position.y = 0.45; grp.add(stick);
  return grp;
}

// ---- Ohm with his own counter + zipper ----
export function makeOhm(scene, createOhm, { x = 0, z = 0, ry = 0, n = 100 } = {}) {
  const ohm = createOhm(); ohm.root.position.set(x, 0, z); ohm.root.rotation.y = ry; scene.add(ohm.root);
  const counter = wordCounter(ohm.root, { n, y: ohm.height + 1.3, size: 1.25 });
  const zip = mouthZip(ohm.joints.head, { y: 0.3, z: 0.765, w: 0.55 });
  return { ohm, counter, zip };
}
// sitting on a bench (seatY = bench seat height in world units)
export const sitPose = (seatY) => ({ hipL: [-1.5, 0, 0.08], hipR: [-1.5, 0, -0.08], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], torso: [0.05, 0, 0], hipsY: seatY + 0.35 - 2.45 });
export const HAND_ON_MOUTH = { shoulderR: [-1.5, 0.7, 0.3], elbowR: [-1.9, 0, 0] };
export const BOTH_HANDS_MOUTH = { shoulderR: [-1.5, 0.75, 0.3], elbowR: [-1.9, 0, 0], shoulderL: [-1.4, -0.75, -0.3], elbowL: [-1.9, 0, 0] };

// simple blocky pigeons that hop and peck (deterministic)
export function pigeons(scene, { center = [13.5, 16], count = 5, seed = 2 } = {}) {
  const list = [];
  const body = new THREE.MeshStandardMaterial({ color: 0x8a8f9a, roughness: 0.8 }), head = new THREE.MeshStandardMaterial({ color: 0x5a6a7a, roughness: 0.7 }), beak = new THREE.MeshStandardMaterial({ color: 0xe8a23a });
  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.8), body); b.position.y = 0.35; b.castShadow = true; g.add(b);
    const hg = new THREE.Group(); hg.position.set(0, 0.6, 0.35); g.add(hg);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), head); hg.add(h);
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.18), beak); k.position.set(0, -0.03, 0.22); hg.add(k);
    const a = (i / count) * Math.PI * 2 + seed;
    g.position.set(center[0] + Math.cos(a) * 1.6, 0.18, center[1] + Math.sin(a) * 2.2); g.rotation.y = a + 2; scene.add(g);
    list.push({ g, hg, base: g.position.clone(), ph: i * 1.7 });
  }
  return { update(t) { for (const p of list) { const s = (t * 1.3 + p.ph) % 2.4; p.hg.rotation.x = s < 0.5 ? Math.sin(s / 0.5 * Math.PI) * 0.9 : 0; p.g.position.y = 0.18 + (s > 1.4 && s < 1.7 ? Math.sin((s - 1.4) / 0.3 * Math.PI) * 0.25 : 0); } } };
}

// glowing ring burst (shout / magic). Returns { group, update(k) } k: 0..1 life
export function ringBurst(scene, { color = 0xffe27a, count = 3 } = {}) {
  const g = new THREE.Group(); scene.add(g); const rings = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 40), new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false }));
    g.add(m); rings.push(m);
  }
  return { group: g, update(k) { rings.forEach((r, i) => { const kk = k * 1.6 - i * 0.25; r.visible = kk > 0 && kk < 1; r.scale.setScalar(0.5 + Math.max(0, kk) * 5); r.position.z = Math.max(0, kk) * 6; r.material.opacity = 1 - Math.max(0, kk); }); } };
}
