// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, heal, dodge and slip below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed fd1d2340...), only timed here.
// Red (z < 0, left on screen): werewolf + darkness + bat + dog.  พิ้งกี้ (z > 0, right): goblin + fire + banana + phoenix.  Both: shadow clones.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import { POSES } from '../../lib/actions.js';
import * as F from '../../lib/forms.js';

const DURATION = 67.4;
export const T = { slip1: 13.15, fall1: 14.0, up1: 14.6, slip2: 19.35, fall2: 20.1, up2: 20.5, low: 26.3, cloneY: 29.55, cloneR: 33.2, cloneYend: 34.0, cloneRend: 35.75, rage: 36.75,
  down: 38.5, downFall: 39.3, revive: 43.15, stand: 43.9, ten: 50.5, charge: 51.4, ko: 54.45, koFall: 55.3, win: 55.9, end: 59.8, you: 62.9, follow: 64.25, make: 65.3 };
const MAX = { red: 230, you: 170 };
const ROUND_AT = [0.2, 5.45, 10.75, 15.0, 17.8, 20.75, 22.75, 24.4, 28.3, 31.1, 34.1, 35.75, 44.2, 45.75, 47.75, 48.95];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [1.95, 'red', -5, 'weapon'], [5.05, 'you', -12, 'bat'],
  [6.15, 'red', -17, 'fire'], [6.75, 'red', -11, 'phx'], [8.75, 'you', -23, 'dark'], [9.6, 'red', 7, 'heal'], [10.3, 'you', -11, 'dog'],
  [11.3, 'red', -4, 'weapon'],
  [15.4, 'red', -16, 'fire'], [15.85, 'red', -8, 'phx'], [16.6, 'you', -21, 'dark'], [16.85, 'red', 6, 'heal'], [17.35, 'you', -16, 'dogcrit'],
  [18.15, 'red', -5, 'weapon'],
  [21.1, 'red', -15, 'fire'], [21.5, 'red', -11, 'phx'], [22.55, 'you', -12, 'dog'],
  [23.1, 'red', -9, 'weaponcrit'],
  [24.75, 'red', -15, 'fire'], [25.15, 'red', -10, 'phx'], [25.75, 'you', -19, 'dark'], [25.95, 'red', 6, 'heal'], [26.35, 'you', -12, 'dog'],
  [31.6, 'red', -24, 'firecrit'], [32.15, 'red', -12, 'phx'],
  [34.55, 'red', -6, 'weapon'], [35.35, 'you', -12, 'bat'],
  [36.05, 'red', -15, 'fire'], [36.45, 'red', -11, 'phx'], [37.65, 'you', -25, 'dark'], [37.9, 'red', 8, 'heal'], [T.down, 'you', -21, 'dogcrit'], [T.revive, 'you', 51, 'revive'],
  [44.55, 'red', -4, 'weapon'],
  [46.0, 'red', -16, 'fire'], [46.4, 'red', -9, 'phx'], [46.95, 'you', -24, 'dark'], [47.15, 'red', 7, 'heal'],
  [48.05, 'red', -4, 'weapon'], [48.75, 'you', -18, 'bat'],
  [49.85, 'red', -16, 'fire'], [T.ten, 'red', -11, 'phx'], [T.ko, 'you', -24, 'dark'],
];
// attacks that did not land: [time, who dodged, attack kind]
export const DODGES = [[21.95, 'you', 'dark'], [23.95, 'you', 'bat'], [30.6, 'you', 'bat'], [45.2, 'you', 'bat'], [47.5, 'you', 'dog']];
const is = (kind, base) => kind.startsWith(base), crit = (kind) => kind.endsWith('crit');
// one list of attacks: { t, by, kind, hit }
const ATT = [...EVENTS.filter(([, , a]) => a < 0).map(([t, w, , kind]) => ({ t, by: w === 'red' ? 'you' : 'red', kind, hit: true })), ...DODGES.map(([t, , kind]) => ({ t, by: 'red', kind, hit: false }))].sort((a, b) => a.t - b.t);
const melee = (by) => ATT.filter((a) => a.by === by && (is(a.kind, 'weapon') || is(a.kind, 'bat')));
const casts = (by) => ATT.filter((a) => a.by === by && (is(a.kind, 'fire') || is(a.kind, 'dark')));
const HOME = 5, REACH = 2.5, PEELS = [{ t: 11.6, land: 12.15, slip: T.slip1, z: -1.7 }, { t: 18.4, land: 18.85, slip: T.slip2, z: -1.7 }];
const lin = (x) => x, clamp = (x) => Math.max(0, Math.min(1, x)), mix = (a, b, k) => a + (b - a) * k, io = (x) => x * x * (3 - 2 * x);

// ---- where each fighter stands: home, dash in for a melee hit, hop back
function stand(who, t) {
  const s = who === 'red' ? -1 : 1; let z = s * HOME, y = 0, run = 0;
  const other = melee(who === 'red' ? 'you' : 'red');
  for (const m of melee(who)) {
    // two melee attacks back to back: the first one hops home faster and the answer starts later, so the bodies never pass through each other
    const answered = other.some((o) => o.t > m.t && o.t - m.t < 0.75), answers = other.some((o) => o.t < m.t && m.t - o.t < 0.75);
    const early = m.t < 2 ? 1.5 : answers ? 0.26 : 0.42, a = m.t - 0.08 - early, b = m.t - 0.08, c = m.t + (answered ? 0.08 : 0.25), d = m.t + (answered ? 0.36 : 0.62), tgt = -s * (HOME - REACH);
    if (t > a && t < b) { const k = (t - a) / early; z = mix(s * HOME, tgt, early > 1 ? io(k) : k); run = Math.min(1, k * 8, (1 - k) * 8 + 0.2); } else if (t >= b && t <= c) z = tgt;
    else if (t > c && t < d) { const k = (t - c) / (d - c); z = mix(tgt, s * HOME, io(k)); y = Math.sin(Math.PI * k) * 1.5; }
  }
  return { z, y, run };
}

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  wind: { shoulderR: [-2.7, 0, -0.4], elbowR: [-0.45, 0, 0], torso: [-0.12, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strike: { shoulderR: [-0.85, 0, 0.25], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.3, 0, -0.2], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [0.2, 0, -0.35], ...legsWide },
  hold: { shoulderR: [-1.25, 0, -0.1], elbowR: [-0.45, 0, 0], head: [0.25, 0.18, 0], shoulderL: [0.05, 0, 0.12], torso: [0, 0.1, 0] },
  drain: { shoulderL: [-0.9, 0, 0.7], shoulderR: [-0.9, 0, -0.7], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.35, 0, 0], torso: [-0.1, 0, 0] },
  tired: { torso: [0.5, 0, 0], head: [0.05, 0, 0], shoulderL: [-0.75, -0.25, 0.1], elbowL: [-0.5, 0, 0], shoulderR: [-0.75, 0.25, -0.1], elbowR: [-0.5, 0, 0], hipL: [-0.5, 0, 0.1], kneeL: [0.7, 0, 0], hipR: [-0.5, 0, -0.1], kneeR: [0.7, 0, 0], hipsY: -0.25 },
  toss: { shoulderR: [-2.8, 0, -0.25], elbowR: [-0.2, 0, 0], torso: [-0.1, -0.25, 0], head: [-0.1, 0, 0] },
  tossE: { shoulderR: [-1.2, 0, 0], elbowR: [0, 0, 0], torso: [0.2, 0.2, 0], head: [0, -0.1, 0] },
  sign: { shoulderL: [-1.35, -0.6, 0], elbowL: [-1.0, 0, 0], shoulderR: [-1.35, 0.6, 0], elbowR: [-1.0, 0, 0], head: [0.1, 0, 0], ...legsWide },
  roar: { shoulderL: [-0.7, 0, 1.2], elbowL: [-1.0, 0, 0], shoulderR: [-0.7, 0, -1.2], elbowR: [-1.0, 0, 0], torso: [-0.25, 0, 0], head: [-0.45, 0, 0], ...legsWide },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], ...legsWide },
  slip: { hipL: [-1.5, 0, 0.2], hipR: [-1.0, 0, -0.2], kneeL: [0.2, 0, 0], kneeR: [0.5, 0, 0], shoulderL: [-0.6, 0, 2.2], shoulderR: [-0.6, 0, -2.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [0.4, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  lean: { torso: [-0.3, 0, 0.35], head: [0.1, 0, -0.25], shoulderL: [-0.4, 0, 1.0], shoulderR: [-0.4, 0, -0.6], hipL: [0, 0, 0.35], kneeL: [0.4, 0, 0], hipR: [0, 0, -0.1] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
// special poses between the attacks: [from, to, pose]
const HOLDS = {
  red: [[2.6, 3.9, 'armsCrossed'], [6.95, 7.9, 'alert'], [9.1, 10.1, P.drain], [T.slip1, T.fall1, P.slip], [T.fall1, T.up1, P.lying], [T.slip2, T.fall2, P.slip], [T.fall2, T.up2, P.lying], [26.9, 28.6, 'armsCrossed'], [T.cloneR - 0.6, T.cloneR + 0.5, P.sign], [T.rage, 37.2, P.roar], [39.4, 42.3, 'armsCrossed'], [42.9, 44.2, 'shocked'], [T.ten + 0.35, 53.5, P.tired], [T.win, 57.0, 'victory'], [57.6, 59.8, P.tired]],
  you: [[0, 0.35, 'fightReady'], [2.7, 4.5, P.hold], [10.55, 10.9, 'alert'], [11.45, 11.6, P.toss], [11.7, 12.0, P.tossE], [13.3, 14.6, 'victory'], [18.28, 18.4, P.toss], [18.5, 18.75, P.tossE], [19.5, 20.6, 'victory'], [26.6, 28.3, P.tired], [T.cloneY - 0.8, T.cloneY + 0.4, P.sign], [32.8, 33.9, 'shocked'], [T.down, T.downFall, P.slip], [T.downFall, T.revive - 0.1, P.lying], [T.revive + 0.05, T.stand - 0.1, P.drain], [T.stand + 0.05, 44.05, 'victory'], [T.ten + 0.3, 51.3, P.tired], [51.6, 54.25, P.charge], [T.ko + 0.05, T.koFall, P.slip], [T.koFall, 60, P.lying]],
};
function buildTrack(who) {
  const keys = [];                                                       // [from, to, pose] blocks; gaps blend through "fightReady"
  for (const m of melee(who)) keys.push([m.t - 0.22, m.t - 0.1, P.wind], [m.t, m.t + 0.22, P.strike]);
  for (const c of casts(who)) keys.push([c.t - 0.42, c.t - 0.32, P.castW], [c.t - 0.22, c.t + 0.28, P.cast]);
  if (who === 'you') for (const [t] of DODGES) keys.push([t - 0.05, t + 0.25, P.lean]);
  keys.push(...HOLDS[who]); keys.sort((a, b) => a[0] - b[0]);
  const tr = [[-1, 'fightReady']]; let end = -0.9;
  for (const [a, b, p] of keys) {
    if (a <= end) continue;
    if (a - end > 0.5) tr.push([end + 0.22, 'fightReady'], [a - 0.2, 'fightReady']);
    tr.push([a, p], [Math.max(b, a + 0.01), p]); end = Math.max(b, a + 0.01);
  }
  tr.push([end + 0.3, end > 59 ? P.lying : who === 'red' ? P.tired : 'fightReady']); return tr;
}
const TRACK = { red: buildTrack('red'), you: buildTrack('you') };
// falls: slip / knocked out. z0 = feet when it starts, dir = where the feet fly to
const FALLS = { red: [{ a: T.slip1, b: T.fall1, up: T.up1, z: -1.7, turns: 0, peak: 1.8 }, { a: T.slip2, b: T.fall2, up: T.up2, z: -1.7, turns: 1, peak: 2.7 }], you: [{ a: T.down, b: T.downFall, up: T.revive + 0.1, upDur: 0.75, z: HOME, turns: 0, peak: 1.6, slide: -1.6 }, { a: T.ko, b: T.koFall, up: 999, z: HOME, turns: 0, peak: 2.6, slide: -2.2 }] };
const HALF = 3.0, FLAT = 0.68;

const HITCOL = { weapon: 0xffe14a, bat: 0xffd9a0, fire: 0xff8a2a, phx: 0xffb030, dark: 0xa04aff, dog: 0xffb060 };
const colOf = (kind) => HITCOL[Object.keys(HITCOL).find((k) => kind.startsWith(k))] || 0xffffff;

// ---- HP panel: name, bar with a pale "just lost" trail, number, the 5 things they rolled
function hpPanel(hud, { x, y, name, color, icons, flip }) {
  const c = document.createElement('canvas'); c.width = 500; c.height = 190; const g = c.getContext('2d');
  const item = hud.add(c, { x, y, z: 4, opacity: 0 }); let key = '';
  return { item, draw({ hp, trail, max, low, used }) {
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
    icons.forEach((ic, i) => { const ix = flip ? 474 - 26 - i * 68 : 26 + 26 + i * 68; g.globalAlpha = i === 4 && !used ? 0.38 : 1; g.fillText(ic, ix, 150); g.globalAlpha = 1; });
    item.mesh.material.map.needsUpdate = true;
  } };
}

// ---- camera cuts: [until, shot, z focus]. Always from the -x side, so Red stays left and the viewer right (matches the HP bars)
const sh = (p0, l0, f0, p1, l1, f1) => ({ p0, l0, f0, p1: p1 || p0, l1: l1 || l0, f1: f1 || f0 });
const SHOT = {
  open: () => sh([-5.4, 8.6, 20.5], [0.5, 3, 0], 50, [-9.6, 4.6, 9], [0, 3.3, -2.2], 52),
  side: (z) => sh([-12.8, 3.2, z - 0.9], [0, 3.6, z], 56, [-11.9, 2.7, z + 0.7], [0, 3.6, z], 55),
  low: (z) => sh([-12.4, 1.6, z - 1.4], [0, 3.4, z], 58, [-11.6, 2.4, z], [0, 2.9, z + 0.6], 56),
  overY: () => sh([-6.2, 7.6, 17.4], [0, 3.1, -0.8], 47, [-5.9, 6.7, 16], [0, 3.0, -1.4], 45),
  overR: () => sh([-6.2, 7.6, -14.6], [0, 3.1, 1.4], 47, [-5.9, 6.7, -13.4], [0, 3.0, 2], 45),
  faceY: (z = 5) => sh([-5.2, 4.6, z - 9], [0, 3.9, z], 46, [-3.9, 4.4, z - 7.6], [0, 4.0, z], 42),
  faceR: (z = -5) => sh([-5.2, 4.4, z + 9], [0, 4.0, z], 46, [-3.9, 4.2, z + 7.6], [0, 4.2, z], 42),
  upY: () => sh([-6.4, 1.5, -3.6], [0, 5.2, 5], 52, [-7.0, 1.2, -4.6], [0, 6.0, 5], 56),
  down: () => sh([-8.6, 5.4, -2.2], [0, 1.9, 4.6], 46, [-6.2, 4.8, -0.6], [0, 1.6, 4.8], 40),
  rise: () => sh([-7.6, 2.0, -3.6], [0, 3.6, 5], 50, [-9.0, 2.4, -5.2], [0, 4.4, 5], 54),
};
const CUTS = [[1.35, 'open'], [2.75, 'side', -3.7], [4.45, 'faceY'], [5.45, 'side', 3.7], [7.05, 'overY'], [9.05, 'overR'], [10.0, 'faceR'], [10.75, 'faceY'], [11.45, 'side', -3.7], [12.3, 'overY'], [14.95, 'low', -1.2], [16.05, 'overY'], [17.8, 'overR'], [18.35, 'side', -3.7], [20.75, 'low', -1.2], [21.65, 'overY'], [22.75, 'overR'], [23.5, 'side', -3.7], [24.4, 'side', 3.7], [25.35, 'overY'], [26.55, 'overR'], [28.35, 'faceY'], [30.1, 'upY'], [31.1, 'side', 3.7], [32.5, 'overY'], [34.1, 'faceR'], [34.9, 'side', -3.7], [35.75, 'side', 3.7], [36.6, 'overY'], [37.35, 'faceR'], [38.25, 'overR'], [39.35, 'side', 4.4], [42.3, 'down'], [44.2, 'rise'], [44.9, 'side', -3.7], [45.7, 'side', 3.7], [46.65, 'overY'], [47.75, 'overR'], [48.4, 'side', -3.7], [49.3, 'side', 3.7], [50.45, 'overY'], [51.45, 'faceR'], [53.3, 'upY'], [54.1, 'faceR'], [55.75, 'overR'], [T.end, 'faceR']];

export default {
  duration: DURATION, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, createOhm, lights }) {
    const arena = createArena(scene);
    lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-14, 15, -5);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 2.1; lights.rim.position.set(10, 11, 14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.1;
    lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.65;
    stage.renderer.toneMappingExposure = 1.1;

    const red = createRival(); scene.add(red.root);
    const mkYou = (name) => createViewer({ name, accent: VIEWER_ACCENTS.pink, hair: 0x3a2016 });
    const you = mkYou('@พิ้งกี้'); you.root.rotation.y = Math.PI; you.root.scale.setScalar(0.88); scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const nest = new THREE.Group(); nest.rotation.y = Math.PI; scene.add(nest);                       // the phoenix flies on its own
    const kit = {
      wolf: F.werewolfKit(red), bat: F.batKit(red, 'R'), dog: F.dogKit(red, { pos: [-2.4, 0, -1] }), auraR: F.createAura(scene, red, { seed: 8 }),
      gob: F.goblinKit(you), ban: F.bananaKit(you, 'R'), phx: F.phoenixKit(scene, { root: nest }, { side: 1 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.dog.group);
    const clones = { you: [], red: [] };
    for (const s of [-1, 1]) {
      const a = mkYou(null); F.goblinKit(a).set(1, 0); F.bananaKit(a, 'R').set(1); a.setExpression('angry'); a.root.rotation.y = Math.PI; scene.add(a.root); clones.you.push({ f: a, s, g: F.ghostify(a, VIEWER_ACCENTS.pink) });
      const b = createRival(); F.werewolfKit(b).set(1, 0); F.batKit(b, 'R').set(1); b.setExpression('smirk'); scene.add(b.root); clones.red.push({ f: b, s, g: F.ghostify(b, 0x9a3cff) });
    }
    const r = rng(77), mk = (n, o) => ({ p: F.createParticles(scene, n, o), ph: Array.from({ length: n }, () => [r(), r(), r(), r()]) });
    const fx = { stream: mk(340), murk: mk(120, { soft: true }), breath: mk(150), drain: mk(110), splash: mk(170), dust: mk(110, { soft: true }), ring: mk(220), pull: mk(150) };
    const peels = PEELS.map(() => { const p = F.bananaPeel(); scene.add(p); return p; });
    const orb = new THREE.Group(); orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa040).multiplyScalar(1.5) })), F.glowSprite(0xff6a1a, 3.4)); scene.add(orb);
    const orbLight = new THREE.PointLight(0xff8a30, 0, 26, 1.2); scene.add(orbLight);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 24, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xff9a30, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(pillar);
    const faceLight = new THREE.PointLight(0xffd8b8, 0, 9, 1.4); scene.add(faceLight);
    const stars = [0, 1, 2, 3].map(() => { const s = F.glowSprite(0xffd84a, 0.8); scene.add(s); return s; });

    // the "?" newcomer for the ending
    const ghost = createRival({ style: 'ep1' }), ghostMat = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.4, metalness: 0.2, emissive: 0x2a1a5a, emissiveIntensity: 0.35 });
    ghost.root.traverse((o) => { if (o.isMesh) o.material = ghostMat; });
    const qc = textCanvas('?', { size: 300, color: '#ffe27a', stroke: '#6a3a00', strokeWidth: 16, shadow: false }), qTex = new THREE.CanvasTexture(qc); qTex.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1 * qc.height / qc.width), new THREE.MeshBasicMaterial({ map: qTex, transparent: true }));
    q.material.color.setScalar(1.6); q.position.set(0, 0.8, 0.77); ghost.joints.head.add(q);
    ghost.root.position.set(-4.2, ARENA_TOP, 8.6); ghost.root.rotation.y = Math.PI; scene.add(ghost.root);
    const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.35, 0.5, 1.2); spot.position.set(-4.2, 16, 8.6); spot.target.position.set(-4.2, 0, 8.6); scene.add(spot, spot.target);

    // ---- HUD
    const hud = createHud(1080, 1920);
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 1 }), dim = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0x05020c, opacity: 0, z: 0 });
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🐺', '🌑', '🏏', '🐶', '👥'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'พิ้งกี้', color: '#ff4fa3', icons: ['👺', '🔥', '🍌', '🐦‍🔥', '👥'], flip: true });
    const bonus = hud.add(textCanvas('🎁 โบนัสคนดู ตีแรง +14%', { size: 40, color: '#ffffff', stroke: '#2a0418', strokeWidth: 6, bg: 'rgba(150,20,90,0.9)', border: '#ffd0e8', borderWidth: 4, pad: 14, radius: 20 }), { x: 790, y: 1560, z: 4, opacity: 0 });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1838, z: 5, opacity: 0 }));
    const css = (kind) => (kind === 'heal' ? ['#d9a0ff', 66] : kind === 'revive' ? ['#ffe27a', 150] : ['#' + new THREE.Color(colOf(kind)).lerp(new THREE.Color(0xffffff), 0.35).getHexString(), crit(kind) ? 156 : 116]);
    const nums = EVENTS.map(([t, who, amt, kind]) => { const [color, size] = css(kind); return { t, who, kind, item: hud.add(textCanvas(kind === 'heal' ? `🌑+${amt}` : amt > 0 ? `+${amt}` : `${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) }; });
    for (const [t] of DODGES) nums.push({ t, who: 'you', kind: 'dodge', item: hud.add(textCanvas('หลบ!', { size: 110, color: '#9affc0', stroke: '#06240f', strokeWidth: 14 }), { z: 6, opacity: 0 }) });
    const big = [];                                                      // [item, from, to, rotation]
    const B = (s, t0, t1, y, color, stroke, size, rot = 0, o = {}) => big.push([hud.add(textCanvas(s, { size, color, stroke, strokeWidth: size / 7, ...o }), { x: 540, y, z: 7, opacity: 0 }), t0, t1, rot]);
    B('แค่ 5!', 4.05, 4.9, 480, '#ffe14a', '#5a2a00', 170, -0.06);
    B('ลื่น!', T.slip1 + 0.3, 14.7, 480, '#ffe14a', '#5a2a00', 190, -0.08); B('ลื่นอีก!!', T.slip2 + 0.15, 20.55, 480, '#ffe14a', '#5a2a00', 190, 0.08);
    B('คริติคอล!', 17.35, 17.95, 480, '#ffb060', '#4a1400', 160, 0.05); B('คริติคอล!', 23.1, 23.7, 480, '#ffe14a', '#7a1a00', 160, -0.05); B('คริติคอล!', 31.6, 32.3, 480, '#ff9a3a', '#5a1000', 170, -0.05);
    B('👥 แยกร่าง!', T.cloneY, 30.35, 470, '#ff9ad0', '#3a0420', 160, 0.04); B('👥 แยกร่างบ้าง!', T.cloneR, 34.0, 470, '#c89aff', '#1c0440', 132, -0.04);
    B('คลั่ง!!', T.rage, 37.5, 480, '#ff4a3a', '#2a0000', 210, -0.05); B('HP 0', 39.7, 41.3, 480, '#ff5a4a', '#2a0404', 200);
    B('🔥 ชุบชีวิต!', T.revive, 44.15, 470, '#ffd24a', '#6a1a00', 158, 0.04); B('เรดเหลือ 10!', T.ten + 0.25, 51.9, 480, '#ff5a4a', '#2a0404', 158, -0.04);
    B('K.O.!', T.ko + 0.1, 55.65, 760, '#ffd84a', '#7a0a0a', 280, -0.06); B('เรดชนะ!', T.win, 59.5, 640, '#ff6a5a', '#2a0404', 180, -0.04); B('ขาดอีกแค่ 10!', 58.4, 59.5, 420, '#ffffff', '#3a0000', 100, 0.04, { strokeWidth: 14, bg: '#c81e78', border: '#ffffff', pad: 22, radius: 24 });
    const one = (s, y, o) => hud.add(textCanvas(s, o), { x: 540, y, z: 7, opacity: 0 });
    const cta1 = one('ตอนหน้าอยากให้โอมได้อะไร?', 1700, { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12 }), cta1b = one('💬 คอมเมนต์มาเลย!', 1590, { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12 });
    const cta2 = one('อยากมาอยู่ในนี้?', 1700, { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14 });
    const btn = one('＋ ติดตามไว้เลย!', 330, { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56 }), btn2 = one('เดี๋ยวผมทำให้!', 205, { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, red, you, ohm, nest, tagBase, kit, clones, fx, peels, orb, orbLight, pillar, faceLight, stars, ghost, q, spot, col: new THREE.Color(), hud: { flash, dim, hpR, hpY, bonus, rounds, nums, big, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, col, nest } = S, V3 = THREE.Vector3, D = { red, you };
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const ending = t >= T.end;
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (crit(kind) ? 1.3 : amt > -7 ? 0.6 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kk = { red: kick('red'), you: kick('you') };

    // ================= bodies =================
    const body = {};
    for (const who of ['red', 'you']) {
      const f = D[who], s = who === 'red' ? 1 : -1, b = stand(who, t); let { z, y } = b, x = 0, th = 0, run = b.run;
      if (who === 'red') for (const p of PEELS) if (t > p.slip - 0.5 && t < p.slip) { z = mix(-HOME, p.z, (t - p.slip + 0.5) / 0.5); run = 1; }
      const fall = FALLS[who].find((q) => t >= q.a && t < q.up + (q.upDur || 0.45));
      if (fall) {
        const slide = fall.slide ?? 2.2, set = (cy, cz) => { y = cy - HALF * Math.cos(th); z = cz + s * HALF * Math.sin(th); };
        if (t < fall.up) { const k = prog(fall.a, fall.b, lin); th = k * k * (3 - 2 * k) * (Math.PI / 2 + fall.turns * Math.PI * 2); set(mix(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * fall.peak, fall.z + s * k * slide); }
        else { const k = prog(fall.up, fall.up + (fall.upDur || 0.45)); th = Math.PI / 2 * (1 - k); set(mix(FLAT, HALF, k) + Math.sin(Math.PI * k) * (who === 'you' ? 2.2 : 1), mix(fall.z + s * slide, -s * HOME, k)); }
        if (t > fall.b && t < fall.b + 0.3) y += Math.sin(Math.PI * (t - fall.b) / 0.3) * 0.35;
      }
      if (who === 'you') for (const [td] of DODGES) { const k = win(td - 0.14, td + 0.42, 0.18); x += k * 2.3; y += Math.sin(Math.PI * k) * 0.3; }
      const standing = th < 0.05;
      if (standing) z -= s * kk[who] * 0.5;
      if (ending) { x = who === 'red' ? 2.6 : -4.4; y = 0; z = 9.8; th = 0; }
      f.root.position.set(x, ARENA_TOP + y, z); f.root.rotation.set(-s * th, ending || who === 'you' ? Math.PI : t > T.win - 0.3 ? -0.45 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
      let p = A.blendPose(A.poseAt(TRACK[who], t), A.walk(t, { run: true, speed: 2.2 }), run);
      if (ending) p = who === 'you' ? P.rubHead : POSES.armsCrossed;
      const calm = standing || ending, shiver = who === 'you' && t > 26.4 && t < 28.3 ? 0.03 : who === 'red' && t > T.ten + 0.3 && t < 53.5 ? 0.03 : 0;
      p = A.addPose(calm ? A.addPose(p, A.idle(t + (who === 'red' ? 1.3 : 0), t > T.ten && !ending ? 2 : 0.7)) : p, { torso: [-0.35 * kk[who], s * 0.25 * kk[who], Math.sin(t * 55) * shiver], head: [-0.4 * kk[who], 0, s * 0.15 * kk[who]] });
      f.setPose(p); body[who] = { x, y, z, th, standing, pose: p };
    }
    you.root.visible = t < T.you + 0.12; if (!you.root.visible) you.root.position.y = -30;
    const rz = body.red.z, yz = body.you.z, standing = body.you.standing, last = (list) => list.filter(([a]) => a <= t).pop()?.[1];
    const lost = (who) => EVENTS.some(([te, w, a]) => w === who && a < 0 && t >= te && t < te + 0.4), near = (who, d = 0.45) => ATT.some((a) => a.by === who && t > a.t - d && t < a.t + 0.3);
    kit.gob.set(1, t); const rage = ending ? 0 : prog(36.5, 36.9) * (1 - 0.6 * prog(T.win, T.win + 0.5)); kit.wolf.set(1, t, { rage });
    red.setExpression(ending ? 'smirk' : lost('red') ? 'surprised' : near('red') ? 'angry' : last([[0, 'determined'], [2.4, 'happy'], [5.5, 'smirk'], [12.4, 'angry'], [T.slip1, 'scared'], [T.up1, 'angry'], [T.slip2, 'scared'], [T.up2, 'angry'], [26.4, 'smirk'], [T.cloneY, 'surprised'], [32.5, 'smirk'], [35.8, 'angry'], [39, 'smirk'], [42.8, 'scared'], [44.2, 'angry'], [T.ten, 'scared'], [53.4, 'angry'], [T.win, 'happy']]), A.isBlinking(t, 2));
    you.setExpression(ending ? 'sad' : lost('you') ? 'scared' : near('you') ? 'angry' : last([[0, 'determined'], [2.7, 'thinking'], [4.4, 'surprised'], [5.5, 'determined'], [10.9, 'smirk'], [12.8, 'happy'], [14.8, 'determined'], [19.3, 'happy'], [20.6, 'determined'], [23.9, 'happy'], [24.4, 'determined'], [26.4, 'sad'], [28.4, 'angry'], [32.5, 'surprised'], [34.2, 'determined'], [T.down, 'scared'], [T.downFall, 'sad'], [T.revive, 'surprised'], [T.stand, 'happy'], [44.3, 'angry'], [T.ten, 'happy'], [51.5, 'angry'], [T.ko, 'scared'], [T.koFall, 'sad']]), !ending && ((t > T.downFall && t < T.revive) || t > T.koFall) ? true : A.isBlinking(t));
    kit.bat.set(1); kit.ban.set(PEELS.some((p) => t > p.t && t < p.t + 0.9) ? 0.75 : 1);
    const castK = (who) => casts(who).reduce((m, c) => Math.max(m, win(c.t - 0.45, c.t + 0.3)), 0);
    kit.auraR.update(t, { dark: ending ? 0.25 : 0.4 + 0.6 * Math.max(castK('red'), rage * 0.6) }); kit.auraY.update(t, { fire: ending ? 0.2 : !standing ? 0 : 0.35 + 0.65 * Math.max(castK('you'), win(T.stand - 0.2, 46), win(51.5, 54.3)) });
    you.tag.visible = standing && !ending && t < 1.3; you.tag.scale.copy(S.tagBase).multiplyScalar(0.6);
    S.faceLight.position.set(-2.4, ARENA_TOP + (standing ? 5.6 : 3.4), yz - 3.4); S.faceLight.intensity = 12; if (ending) S.faceLight.position.set(-2.2, 6.2, 3.2);

    // ================= shadow clones: copy their owner's moves a moment later =================
    for (const [who, a, b] of [['you', T.cloneY, T.cloneYend], ['red', T.cloneR, T.cloneRend]]) for (const c of S.clones[who]) {
      const popped = who === 'you' && c.s < 0 ? 30.7 : b, k = prog(a, a + 0.3, lin) * (1 - prog(popped - 0.05, popped + 0.15, lin)), out = A.ease.out(A.clamp01((t - a) / 0.4)), d = stand(who, t - 0.05);
      c.g.set(k, t + c.s, who === 'you' ? 0.88 : 1); if (k <= 0.01) continue;
      // the bat hits the front clone in round 9: it bursts instead of its owner
      c.f.root.position.set(c.s * 2.4 * out + (who === 'you' ? body.you.x * 0.6 : 0), ARENA_TOP + d.y, d.z + (who === 'you' ? 1 : -1) * (c.s > 0 ? 1.4 : 0.9) * out); c.f.setPose(A.addPose(A.poseAt(TRACK[who], t - 0.07), A.idle(t + c.s)));
    }

    // ================= pets =================
    const dogA = ATT.filter((a) => is(a.kind, 'dog')); let dx = -2.3, dz = Math.min(rz, -3) - 1, dy = 0, run = 0, howl = 0;
    for (const { t: h } of dogA) if (t > h - 0.6 && t < h + 0.85) { const i = t < h, k = i ? prog(h - 0.6, h, (x) => x * (0.5 + 0.5 * x)) : 1 - prog(h + 0.22, h + 0.85); dx = mix(-2.3, -0.7, k); dz = mix(-HOME - 1, HOME - 2.2, k); dy = t > h - 0.22 && t < h + 0.22 ? Math.sin(Math.PI * (t - h + 0.22) / 0.44) * 1.5 : 0; run = 1; }
    if (t > T.win && !ending) { howl = win(T.win + 0.1, T.win + 1.6, 0.3); dy = Math.abs(Math.sin((t - T.win) * 6)) * 0.35; }
    if (ending) { dx = 1.7; dz = 5.0; dy = 0; }
    kit.dog.group.position.set(dx, ARENA_TOP + dy, dz); kit.dog.group.rotation.set(0, ending ? Math.PI : t > T.win ? -0.7 : 0, 0); kit.dog.set(1, t, { run, howl });
    // phoenix: hovers behind its owner; swoops at Red and breathes fire; dives into the fallen goblin to bring them back
    kit.phx.set(1, t); let bx = 2.0, by = 7.2, bz = 7.4, face = 0, tilt = 0; if (t > 1.3) by = 7.6;
    const phxA = ATT.filter((a) => is(a.kind, 'phx'));
    for (const { t: h } of phxA) { const k = t < h ? prog(h - 0.5, h - 0.08) : 1 - prog(h + 0.22, h + 0.85); if (t > h - 0.5 && t < h + 0.85) { bx = mix(2, -0.6, k); by = mix(7.6, 6.0, k); bz = mix(7.4, -0.6, k); tilt = 0.35 * k; } }
    if (t > T.down && t < T.revive + 1.2) { const c = prog(T.down + 0.4, T.down + 1.6), dive = prog(T.revive - 0.75, T.revive, (x) => x * x), back = prog(T.revive + 0.25, T.revive + 1.2), a = (t - T.down) * 1.5, cx = Math.cos(a) * 2.4, cz = 5 + Math.sin(a) * 2.0; bx = mix(mix(2, cx, c), 0, dive); by = mix(mix(7.6, 6.8, c), 1.4, dive); bz = mix(mix(7.4, cz, c), 5.6, dive); face = -a * c * (1 - dive); bx = mix(bx, 2, back); by = mix(by, 7.6, back); bz = mix(bz, 7.4, back); tilt = dive * (1 - back); }
    if (t > T.koFall && !ending) { by = 5.2; bx = 1.6; bz = 6.6; }
    if (ending) { bx = -3.3; by = 8.4; bz = 10.4; }
    const pg = kit.phx.group.position; nest.position.set(bx + pg.x, by - pg.y + Math.sin(t * 2.4) * 0.25, bz + pg.z); kit.phx.bird.rotation.set(0.15 + tilt, face - (tilt ? 0 : 0.35), Math.sin(t * 1.3) * 0.1);

    // ================= streams: fire from พิ้งกี้, darkness from Red =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const chR = new V3(0, ARENA_TOP + (body.red.standing ? 3.6 : 1.5), rz + 0.5), chY = new V3(body.you.x * 0, ARENA_TOP + (standing ? 3.1 : 1.3), yz - 0.5), hand = (f) => F.handOf(f, 'L').getWorldPosition(new V3());
    const FIRE = [0xfff0b0, 0xffa020, 0xff3a10], DARK = [0xe6b8ff, 0x9a3cff, 0x3a0aa0], live = casts('you').concat(casts('red')).find((c) => t > c.t - 0.28 && t < c.t + 0.4);
    const from = live && hand(D[live.by]), to = live && (live.by === 'you' ? chR : live.hit ? chY : new V3(0, 3.2, 11)), sc = live ? (crit(live.kind) || live.t === T.ko ? 1.8 : 1.1) : 1;
    for (const [sys, dark] of [[fx.stream, false], [fx.murk, true]]) {
      sys.ph.forEach(([p0, p1, p2], i) => {
        const u = (t * 2.7 + p0) % 1; if (!live || (dark && live.by === 'you') || u > (t - live.t + 0.28) / 0.28 || u < (t - live.t - 0.28) / 0.12) { sys.p.hide(i); return; }
        const src = crit(live.kind) && i % 3 ? new V3(from.x + (i % 3 === 1 ? 2.4 : -2.4), from.y, from.z + 1) : from, wob = Math.sin(t * 20 + p1 * 30) * 0.3 * (0.4 + u) * sc;   // round 10: the clones throw fire too
        if (dark) col.set(0x0c0418); else col.set((live.by === 'you' ? FIRE : DARK)[p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
        sys.p.set(i, mix(src.x, to.x, u) + wob, mix(src.y, to.y, u) + Math.sin(Math.PI * u) * 0.5 + Math.cos(t * 17 + p2 * 30) * 0.3 * (0.4 + u) * sc, mix(src.z, to.z, u), (dark ? 0.9 : 0.45 + p1 * 0.5) * sc * (0.6 + u * 0.6), dark ? 0.55 : 0.6, col);
      }); sys.p.commit();
    }
    const ba = phxA.find((a) => t > a.t - 0.15 && t < a.t + 0.3);
    fx.breath.ph.forEach(([p0, p1, p2], i) => { const u = (t * 3 + p0) % 1; if (!ba) { fx.breath.p.hide(i); return; } col.set(FIRE[p2 < 0.3 ? 0 : p2 < 0.7 ? 1 : 2]); const w = u * 0.9; fx.breath.p.set(i, mix(bx, 0, u) + (p1 - 0.5) * w, mix(by + 0.3, chR.y, u) + (p2 - 0.5) * w, mix(bz - 1.6, rz, u), 0.35 + u * 0.7, 0.65 * (1 - u * 0.4), col); }); fx.breath.p.commit();
    // life drained from พิ้งกี้ to Red
    const dk = EVENTS.filter(([, , , k]) => k === 'heal').reduce((m, [h]) => Math.max(m, win(h - 0.35, h + 0.45, 0.15)), 0);
    fx.drain.ph.forEach(([p0, p1, p2], i) => { if (dk < 0.01) { fx.drain.p.hide(i); return; } const u = (t * 1.5 + p0) % 1, sw = Math.sin(u * 9 + p1 * 6.28 + t * 3) * (0.9 * Math.sin(Math.PI * u) + 0.15); col.set(DARK[p2 < 0.4 ? 0 : 1]); fx.drain.p.set(i, sw, mix(chY.y, chR.y + 0.4, u) + Math.sin(Math.PI * u) * 0.9, mix(chY.z, chR.z, u), 0.3 + p1 * 0.3, dk * 0.9 * Math.sin(Math.PI * Math.min(1, u + 0.05)), col); }); fx.drain.p.commit();
    // sparks at each hit
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && (crit(ev[3]) || ev[0] === T.ko) ? 1.8 : 0.9;
    fx.splash.ph.forEach(([p0, p1, p2], i) => { if (sa > 0.75 || ending) { fx.splash.p.hide(i); return; } const c = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, d = (1 - Math.exp(-sa * 5)) * (3 + p2 * 6) * Math.sqrt(sn) * 0.55; col.set(i % 4 ? colOf(ev[3]) : 0xffffff); fx.splash.p.set(i, c.x + Math.cos(a) * d, c.y + Math.sin(el) * d - sa * sa * 5, c.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col); }); fx.splash.p.commit();
    const du = [[T.fall1, 0], [T.fall2, 0], [T.downFall, 6], [T.koFall, 7]].filter(([d]) => d <= t).pop(), da = du ? t - du[0] : 9;
    fx.dust.ph.forEach(([p0, p1, p2], i) => { if (da > 1.6) { fx.dust.p.hide(i); return; } const a = p0 * 6.28, d = (1 - Math.exp(-da * 2.6)) * (1.8 + p1 * 3.4); col.set(0xb09a94); fx.dust.p.set(i, Math.cos(a) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-da * 3)), du[1] + Math.sin(a) * d, 0.5 + da * 0.7, 0.32 * (1 - da / 1.6), col); }); fx.dust.p.commit();

    // ================= revive: a column of phoenix fire. final charge: a fire orb that never gets thrown =================
    const rk = win(T.revive - 0.1, T.revive + 1.1, 0.2); S.pillar.visible = rk > 0.01; S.pillar.position.set(0, ARENA_TOP + 12, 5.2); S.pillar.scale.set(0.6 + rk * 0.5, 1, 0.6 + rk * 0.5); S.pillar.material.opacity = rk * (0.24 + 0.05 * Math.sin(t * 23));
    fx.ring.ph.forEach(([p0, p1, p2], i) => { if (rk < 0.01) { fx.ring.p.hide(i); return; } const u = (t * (0.8 + p1) + p0) % 1, a = p2 * 6.28 + t * 4, rr = 1.3 + p1 * 1.6; col.set(FIRE[i % 3]); fx.ring.p.set(i, Math.cos(a) * rr, ARENA_TOP + u * 9, 5.2 + Math.sin(a) * rr, 0.7 * (1 - u * 0.6), rk * Math.sin(Math.PI * u), col); }); fx.ring.p.commit();
    const ok = prog(T.charge + 0.2, 53.6) * (1 - prog(T.ko, T.ko + 0.2, lin)); S.orb.visible = ok > 0.01; S.orb.scale.setScalar(Math.max(1e-3, ok * 2.0 * (1 + Math.sin(t * 24) * 0.05))); S.orb.position.set(0, ARENA_TOP + 7.6, 4.8);
    S.orbLight.position.set(-2, S.orb.visible ? 7 : 4, 3.4); S.orbLight.intensity = Math.max(ok * 18, rk * 40);
    fx.pull.ph.forEach(([p0, p1, p2], i) => { const k = win(T.charge + 0.1, T.ko - 0.05, 0.2); if (k < 0.01) { fx.pull.p.hide(i); return; } const u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 5 * (1 - u) + 0.6; col.set(FIRE[i % 3]); fx.pull.p.set(i, Math.cos(a) * rr, S.orb.position.y + (p2 - 0.6) * 7 * (1 - u), 4.8 + Math.sin(a) * rr, 0.32, k * u, col); }); fx.pull.p.commit();

    // ================= banana peels =================
    const hr = F.handOf(you, 'R').getWorldPosition(new V3());
    S.peels.forEach((peel, i) => {
      const { t: a, land, slip, z } = PEELS[i]; peel.visible = t >= a && t < slip + 1.2 && !ending; if (!peel.visible) return;
      if (t < land) { const k = (t - a) / (land - a); peel.position.set(mix(hr.x, 0, k), mix(hr.y, ARENA_TOP + 0.12, k) + Math.sin(Math.PI * k) * 2.4, mix(hr.z, z, k)); peel.rotation.set(-k * 9, k * 4, 0); }
      else if (t < slip) { peel.position.set(0, ARENA_TOP + 0.12, z); peel.rotation.set(0, 0.6, 0); }
      else { const k = prog(slip, slip + 1, A.ease.out); peel.position.set(k * -1.2, ARENA_TOP + 0.12 + Math.sin(Math.PI * k) * 1.8, z - k * 4); peel.rotation.set(-k * 6, 0.6 + k * 8, 0); }
    });

    // ================= bursts, KO stars =================
    const extra = [[T.cloneY, 'you', 0xff4fa3, 1], [T.cloneR, 'red', 0x8a3cff, 1.2], [30.7, 'clone', 0xff4fa3, 0.7], [T.cloneYend, 'you', 0xff4fa3, 0.4], [T.cloneRend, 'red', 0x8a3cff, 0.4], [T.rage, 'red', 0xff2a1a, 1], [T.revive, 'you', 0xff9a30, 1.7], [T.win, 'red', 0xff3a3a, 1]];
    const all = EVENTS.filter(([, , a]) => a < 0).map(([te, w, a, kind]) => [te, w, colOf(kind), te === T.ko ? 1.7 : crit(kind) ? 0.95 : is(kind, 'weapon') ? 0.35 : 0.55]).concat(extra).sort((a, b) => a[0] - b[0]).filter(([b]) => b <= t);
    [all.at(-1), all.at(-2)].forEach((b, i) => { const n = all.length - i, tgt = n % 2 ? kit.burstA : kit.burstB; tgt.update(t, b && !ending ? b[0] : null, b && b[1] === 'clone' ? new V3(-2.4, ARENA_TOP, 5.9) : new V3(0, ARENA_TOP, b && b[1] === 'red' ? rz : yz), b ? new THREE.Color(b[2]).multiplyScalar(0.55).getHex() : 0xffffff, b ? b[3] : 1); });
    const starK = ending ? 0 : Math.max(win(T.downFall, T.revive - 0.3, 0.3), prog(T.koFall, T.koFall + 0.3)); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = starK > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.2 + Math.sin(a * 2) * 0.15, yz + 4.6 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * starK); });

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) { ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8))); ohm.setExpression('happy', A.isBlinking(t, 1)); }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera =================
    let cam;
    if (ending) cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    else { const i = CUTS.findIndex(([u]) => t < u), [u, name, z] = CUTS[i], a = i ? CUTS[i - 1][0] : 0, k = prog(a, u, name === 'open' ? io : A.ease.out), s = SHOT[name](z), m = (p, q) => p.map((v, j) => mix(v, q[j], k)); cam = { pos: m(s.p0, s.p1), look: m(s.l0, s.l1), fov: mix(s.f0, s.f1, k) }; }
    const quake = (t0, amp, d = 0.4) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const q = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 ? quake(te, 0.05 + Math.min(0.24, -amt * 0.01) + (crit(kind) ? 0.1 : 0)) : 0), 0) + [T.fall1, T.fall2, T.downFall, T.koFall].reduce((s, f) => s + quake(f, 0.25), 0) + quake(T.ko, 0.35, 0.8) + quake(T.revive, 0.35, 0.8) + win(T.rage, 37.4, 0.3) * 0.08;
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * q, cam.pos[1] + Math.cos(t * 53) * q, cam.pos[2]); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { ...MAX }, tr = { ...MAX };
    for (const [te, who, amt] of EVENTS) { if (te > t) break; const next = Math.max(0, Math.min(MAX[who], hp[who] + amt)); tr[who] = Math.max(next, amt < 0 ? mix(hp[who], next, prog(te + 0.3, te + 0.75)) : tr[who]); hp[who] = mix(hp[who], next, prog(te, te + (amt > 20 ? 0.6 : 0.12), lin)); }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1), blink = Math.sin(t * 9) > 0 ? 1 : 0;
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: hp.red < 60 ? blink : 0, used: t > T.cloneR }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kk.red * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: hp.you < 45 ? blink : 0, used: t > T.cloneY }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kk.you * 9, scale: barOn, opacity: 1 });
    H.bonus.set({ scale: popScale(t, 0.4, { tOut: 4.4 }), opacity: t < 4.8 ? 1 : 0 });
    H.rounds.forEach((b, i) => { const a = ROUND_AT[i], z = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= a && t < z - 0.02 ? popScale(t, a, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = crit(n.kind) || n.kind === 'revive' ? 1.2 : 0.85; if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (n.who === 'you' && !standing ? 3.4 : 5.4), n.who === 'red' ? rz : yz).project(camera); const s = n.who === 'red' ? -1 : 1;
      const x = Math.min(880, Math.max(200, (v.x * 0.5 + 0.5) * 1080 + s * (n.kind === 'heal' ? -40 : 80))), y = Math.min(1330, Math.max(560, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.2 }), opacity: 1 - A.clamp01((a - life + 0.25) / 0.25), rot: s * -0.08 });
    }
    const fl = (t0, amp, d) => (t >= t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(0, fl(23.1, 0.3, 0.12), fl(31.6, 0.4, 0.14), fl(T.down, 0.5, 0.15), fl(T.revive, 0.8, 0.35), fl(T.ko, 0.7, 0.2)) }); H.dim.set({ opacity: 0.38 * win(T.downFall, T.revive - 0.1, 0.4) });
    for (const [it, a, b, rot] of H.big) it.set({ scale: popScale(t, a, { tOut: b - 0.2, outDur: 0.18 }), opacity: t > a - 0.05 && t < b ? 1 : 0, rot });
    const pop = (it, a, b) => it.set({ scale: popScale(t, a, { tOut: b }), opacity: t < b + 0.3 ? 1 : 0 }); pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
