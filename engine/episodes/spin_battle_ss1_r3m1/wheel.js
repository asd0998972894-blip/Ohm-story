// SS1 R3M1: the wheel round, split screen (top = เอวา, bottom = พีช). `phu` / `bb` are the top and bottom halves (names kept from match 1).
// Results come from the one real roll in episodes/2026-12-29_spin_battle_viewers8/R3M1/roll.json (wheels v3).
import * as THREE from 'three';
import { nightArena } from '../../lib/skills/show.js';
import { createPair, farEmbers, cat, chain, sparks, CSS } from './fighters.js';
import { createWheel, spinAngle, stopAngleWeighted } from '../../lib/wheel.js';
import { WHEELS_V3 } from '../../lib/gacha.js';
import { ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { CUES, LEN, subCues } from './vo_cues.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import { createFx } from '../../lib/skills/fx.js';

// ---------------- story beats: slot = index in WHEELS_V3[w].slots (from roll.json); land = where inside the slice it stops
const ROUNDS = [
  { w: 0, phu: { slot: 4, land: 0.2 },  bb: { slot: 4, land: -0.3 } },   // robot for both
  { w: 1, phu: { slot: 1, land: -0.3 }, bb: { slot: 0, land: 0.3 } },    // water       | fire
  { w: 2, phu: { slot: 1, land: 0.3 },  bb: { slot: 2, land: -0.3 } },   // shield      | hook on a chain
  { w: 3, phu: { slot: 0, land: 0.4 },  bb: { slot: 0, land: -0.2 } },   // a cat each
  { w: 4, phu: { slot: 7, land: -0.3 }, bb: { slot: 7, land: 0.2 } },    // power blast (rare) for both: no rare yet, so both last wheels are rare+ only
];
// Timed to the narration (vo_cues.js): every wheel stops on the word that names the result.
const ROUND_START = [2.3, 8.55, 18.05, 23.45, 29.75];
const STOPS_P = [4.75, 11.17, 20.53, 26.16, 36.0];
const STOPS_B = [7.66, 13.02, 22.28, 28.85, 39.2];
const PITY_SPIN = 33.4, PITY = 34.25;                         // both last wheels wait, then spin; "GUARANTEED!" stamp
const BEATS = 15.4, BEATS2 = 16.45;                           // "water beats fire", "robots are afraid of water"
const RELEASE = 0.6;                                          // wheel let go (after the arm swipe)
const RELEASE_V = (k) => (k === 4 ? PITY_SPIN : ROUND_START[k] + RELEASE);
const STOP_P = (k) => STOPS_P[k];
const STOP_B = (k) => STOPS_B[k];
const DURATION = LEN.wheel, MERGE = DURATION + 1;             // stays split until the cut to the fight
const SPLIT_IN = [-1, -0.5];                                 // already split at the cut

const O = new THREE.Vector3(0, ARENA_TOP, 9), R = new THREE.Vector3(0, ARENA_TOP, -9);
const TIER = { C: { text: '#ffffff', border: 'rgba(255,255,255,0.5)' }, U: { text: '#8dff9a', border: '#4fd06a' }, R: { text: '#d9b0ff', border: '#b36bff' }, L: { text: '#ffd84a', border: '#ffc94a' } };
const slotOf = (k, who) => WHEELS_V3[ROUNDS[k].w].slots[ROUNDS[k][who].slot];

// ---------------- poses ----------------
const P = {
  reachL: { torso: [0, 0.45, 0], head: [0, 0.35, 0], shoulderL: [-1.5, 0, 0.75], elbowL: [-0.25, 0, 0], shoulderR: [0, 0, -0.1] },
  swipeL: { torso: [0.05, -0.15, 0], head: [0, 0.3, 0], shoulderL: [0.35, 0, 0.35], elbowL: [-0.1, 0, 0], shoulderR: [-0.2, 0, -0.15] },
  reachR: { torso: [0, -0.45, 0], head: [0, -0.35, 0], shoulderR: [-1.5, 0, -0.75], elbowR: [-0.25, 0, 0], shoulderL: [0, 0, 0.1] },
  swipeR: { torso: [0.05, 0.15, 0], head: [0, -0.3, 0], shoulderR: [0.35, 0, -0.35], elbowR: [-0.1, 0, 0], shoulderL: [-0.2, 0, 0.15] },
  shrug: { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.1, 0, 0.12] },
  bombHold: { shoulderL: [-1.25, 0, -0.12], elbowL: [-0.35, 0, 0], shoulderR: [-1.25, 0, 0.12], elbowR: [-0.35, 0, 0], head: [0.12, 0, 0] },
  handsUp: { shoulderL: [-1.35, 0, 0.25], elbowL: [-0.7, 0, 0], shoulderR: [-1.35, 0, -0.25], elbowR: [-0.7, 0, 0], head: [0.3, 0, 0], torso: [0.05, 0, 0] },
  holdOut: { shoulderR: [-1.25, 0, -0.1], elbowR: [-0.45, 0, 0], head: [0.22, 0.15, 0], shoulderL: [0.05, 0, 0.12], torso: [0, 0.1, 0] },
  birdArm: { shoulderL: [-0.35, 0, 1.55], elbowL: [-0.2, 0, 0], head: [-0.45, 0.55, 0], torso: [-0.05, 0.25, 0], shoulderR: [0, 0, -0.1] },
  flex: { shoulderL: [-0.2, 0, 1.45], elbowL: [-2.0, 0, 0], shoulderR: [-0.2, 0, -1.45], elbowR: [-2.0, 0, 0], head: [-0.15, 0, 0], torso: [-0.1, 0, 0] },
  flexLow: { shoulderL: [-0.5, 0, 0.6], elbowL: [-1.2, 0, 0], shoulderR: [-0.5, 0, -0.6], elbowR: [-1.2, 0, 0] },
  swordUp: { shoulderR: [-2.6, 0, -0.35], elbowR: [-0.15, 0, 0], head: [-0.25, -0.1, 0], torso: [-0.08, -0.1, 0], shoulderL: [-0.3, 0, 0.5], elbowL: [-0.8, 0, 0] },
  swordRest: { shoulderR: [-0.75, 0, -0.25], elbowR: [-0.5, 0, 0], shoulderL: [0.05, 0, 0.15], torso: [0, -0.1, 0] },
  chargeUp: { shoulderL: [-0.9, 0, 0.5], elbowL: [-1.9, 0, 0], shoulderR: [-0.9, 0, -0.5], elbowR: [-1.9, 0, 0], torso: [0.2, 0, 0], head: [-0.1, 0, 0], hipsY: -0.12 },
  bowUp: { shoulderL: [-1.75, 0, 0.55], elbowL: [-0.1, 0, 0], head: [-0.15, 0.3, 0], torso: [-0.05, 0.2, 0], shoulderR: [-0.3, 0, -0.5], elbowR: [-0.8, 0, 0] },
  bowRest: { shoulderL: [-0.35, 0, 0.3], elbowL: [-0.35, 0, 0], shoulderR: [0, 0, -0.15], torso: [0, 0.1, 0] },
  shieldShow: { shoulderL: [-1.45, 0, 0.15], elbowL: [-0.75, 0, 0], head: [0.15, 0.15, 0], torso: [0, -0.1, 0], shoulderR: [0, 0, -0.15] },
  shieldRest: { shoulderL: [-0.6, 0, 0.35], elbowL: [-0.9, 0, 0], shoulderR: [0, 0, -0.15], torso: [0, 0.1, 0] },
  hammerUp: { shoulderR: [-2.95, 0, -0.2], elbowR: [-0.1, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0], shoulderL: [-0.3, 0, 0.5] },
  hammerRest: { shoulderR: [-0.25, 0, -0.2], elbowR: [-0.2, 0, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0], torso: [0, -0.1, 0] },
  taunt: { shoulderR: [-1.5, 0, -0.1], elbowR: [-0.05, 0, 0], head: [0, -0.1, 0], torso: [0, -0.15, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0] },
};

function buildPoseTracks() {
  // bottom fighter: wheel on their left; top fighter: wheel on their right
  const bb = [[0, 'fightReady'], [1.2, 'fightReady'], [1.7, 'relaxed']];
  const phu = [[0, 'armsCrossed'], [1.3, 'armsCrossed'], [1.8, 'relaxed']];
  const after = { bb: [P.flex, P.chargeUp, P.swordUp, P.shrug, P.flex], phu: [P.flex, P.chargeUp, P.shieldShow, P.shrug, P.flex] };
  const rest = { bb: [P.flexLow, 'relaxed', P.swordRest, P.swordRest, 'fightReady'], phu: ['armsCrossed', 'relaxed', P.shieldRest, P.shieldRest, 'fightReady'] };
  ROUNDS.forEach((_, k) => {
    const TV = RELEASE_V(k, 'bb') - RELEASE, TP = RELEASE_V(k, 'phu') - RELEASE;
    const prevO = k ? rest.bb[k - 1] : 'relaxed', prevR = k ? rest.phu[k - 1] : 'relaxed';
    bb.push([TV + 0.05, prevO]);
    bb.push([TV + 0.3, P.reachL], [TV + 0.48, P.reachL], [TV + RELEASE + 0.05, P.swipeL], [TV + 1.0, k >= 3 ? P.swordRest : 'relaxed']);
    phu.push([TP + 0.05, prevR], [TP + 0.3, P.reachR], [TP + 0.48, P.reachR], [TP + RELEASE + 0.05, P.swipeR], [TP + 1.0, k >= 3 ? P.shieldRest : 'relaxed']);
    const so = STOP_B(k), sr = STOP_P(k);
    bb.push([so - 0.05, bb[bb.length - 1][1]], [so + 0.25, after.bb[k]], [so + 0.75, after.bb[k]], [so + 1.0, rest.bb[k]]);
    phu.push([sr - 0.05, phu[phu.length - 1][1]], [sr + 0.25, after.phu[k]], [sr + 0.8, after.phu[k]], [sr + 1.15, rest.phu[k]]);
  });
  const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
  return { bb: clean(bb), phu: clean(phu) };
}

function exprAt(t, who) {
  const p = STOPS_P, b = STOPS_B, T = ROUND_START;
  const L = who === 'phu' ? [[p[0], 'determined'], [b[0], 'happy'], [T[1], 'surprised'], [p[1], 'determined'], [b[1], 'happy'], [T[2], 'smirk'], [p[2], 'determined'], [T[3], 'surprised'], [p[3], 'determined'], [b[3], 'happy'], [T[4] + 2.2, 'smirk'], [p[4], 'determined'], [b[4], 'happy'], [99, 'surprised']]
    : [[p[0], 'determined'], [b[0], 'surprised'], [T[1], 'smirk'], [b[1], 'determined'], [BEATS - 0.6, 'happy'], [T[2] + 0.4, 'scared'], [b[2], 'determined'], [b[2] + 1.0, 'happy'], [T[3] + 0.4, 'smirk'], [b[3], 'determined'], [T[4] + 0.4, 'happy'], [p[4], 'determined'], [b[4], 'surprised'], [99, 'smirk']];
  return L.find(([e]) => t < e)[1];
}

export default {
  duration: DURATION,
  mood: 'sunset',
  bloom: 0.4,
  setup({ scene, stage, lib, lights }) {
    const arena = nightArena(scene, lights); farEmbers(scene);
    // light: the warm key lights the bottom fighter's face (facing -z), the warm rim lights the top fighter's (facing +z)
    lights.key.color.set(0xffb27a); lights.key.intensity = 3.2; lights.key.position.set(-9, 15, -12);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xffd0c0); lights.rim.intensity = 3.0; lights.rim.position.set(10, 11, 14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.5;
    lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.55;
    stage.renderer.toneMappingExposure = 1.1;

    const pair = createPair(scene), [phu, bb] = pair.men;
    phu.root.position.copy(R); bb.root.position.copy(O); bb.root.rotation.y = Math.PI;

    // cameras (one per half) and where each wheel goes (beside its fighter, facing that camera)
    const camO = new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600);
    const camR = new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600);
    const wO = createWheel({ radius: 2.15, standHeight: 3.55, weighted: true, faces: [...WHEELS_V3, { ...WHEELS_V3[4], rareOnly: true }] });
    const wR = createWheel({ radius: 2.15, standHeight: 3.55, weighted: true, faces: [...WHEELS_V3, { ...WHEELS_V3[4], rareOnly: true }] });
    wO.root.position.set(O.x - 4.6, ARENA_TOP, O.z - 0.8); scene.add(wO.root);
    wR.root.position.set(R.x - 4.6, ARENA_TOP, R.z + 0.8); scene.add(wR.root);
    const camOBase = { pos: [O.x - 0.9, 4.6, O.z - 15.2], look: [O.x - 2.3, 3.35, O.z - 0.4], fov: 44 };
    const camRBase = { pos: [R.x - 3.7, 4.6, R.z + 15.2], look: [R.x - 2.3, 3.35, R.z + 0.4], fov: 44 };
    wO.root.rotation.y = Math.atan2(camOBase.pos[0] - wO.root.position.x, camOBase.pos[2] - wO.root.position.z);
    wR.root.rotation.y = Math.atan2(camRBase.pos[0] - wR.root.position.x, camRBase.pos[2] - wR.root.position.z);

    // spin angles for every round (each round starts where the last one stopped)
    const spins = { bb: [], phu: [] };
    for (const who of ['bb', 'phu']) {
      let a = 0;
      ROUNDS.forEach((rd, k) => { const a1 = stopAngleWeighted(a, WHEELS_V3[rd.w].slots, rd[who].slot, { turns: who === 'bb' ? 5 : 4, land: rd[who].land }); spins[who].push([a, a1]); a = a1; });
    }

    // transformation kits
    const petAt = (m) => { const g = new THREE.Group(); g.position.copy(m.root.position); g.rotation.y = m.root.rotation.y; scene.add(g); return g; };
    const kit = {
      phu: { race: pair.race[0], weapon: pair.weapon[0], pet: cat(petAt(phu), 0), aura: pair.aura[0], burst: F.createBurst(scene, { seed: 5 }) },
      bb: { race: pair.race[1], weapon: pair.weapon[1], pet: cat(petAt(bb), 1), aura: pair.aura[1], burst: F.createBurst(scene, { seed: 3 }) },
    };
    const fx = createFx(scene, { N: 1100, NS: 110 });
    // HUD
    const hud = createHud(1080, 1920);
    const band = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0.95, z: 0 });
    const line = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1 });
    const vs = hud.add(textCanvas('VS', { size: 92, color: '#ffffff', stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { x: 540, y: 960, z: 3 });
    const banners = ROUNDS.map((rd, k) => hud.add(textCanvas(`วงที่ ${k + 1}/5 · ${WHEELS_V3[rd.w].title}`, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 4, opacity: 0 }));
    const nameTag = (s, col, y) => hud.add(textCanvas(s, { size: 60, color: '#fff', stroke: '#101018', strokeWidth: 8, bg: 'rgba(12,10,24,0.92)', border: col, pad: 18, radius: 22, borderWidth: 6 }), { x: 0, y, z: 2 });
    const tagP = nameTag('เอวา', CSS[0], 1036), tagB = nameTag('พีช', CSS[1], 884); [tagP, tagB].forEach((o) => o.set({ x: 22 + o.canvas.width / 2 }));
    const ic = (s) => (s.icon === '🌑' ? '🌘' : s.icon);   // the new moon cannot be seen on a dark label
    const labelCanvas = (s) => textCanvas(`${ic(s)} ${s.label}!`, { size: 92, color: TIER[s.tier].text, stroke: '#140a00', strokeWidth: 14 });
    const chipCanvas = (s) => textCanvas(`${ic(s)} ${s.label}`, { size: 38, color: '#ffffff', stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.72)', border: TIER[s.tier].border, borderWidth: 4, pad: 14, radius: 22, shadow: false });
    const results = { bb: [], phu: [] };
    ROUNDS.forEach((_, k) => {
      for (const who of ['bb', 'phu']) {
        const s = slotOf(k, who);
        results[who].push({ label: hud.add(labelCanvas(s), { z: 6, opacity: 0 }), chip: hud.add(chipCanvas(s), { z: 5, opacity: 0 }) });
      }
    });
    const pity = hud.add(textCanvas('การันตี! แรร์ขึ้นไป', { size: 84, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, bg: '#5b1fb8', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 7, opacity: 0 });
    const stamp = (s, y, bg, col = '#ffd84a', size = 74) => hud.add(textCanvas(s, { size, color: col, stroke: '#1a0a00', strokeWidth: 10, bg, border: '#ffc94a', pad: 22, radius: 26 }), { x: 540, y, z: 7, opacity: 0 });
    const beats = stamp('💧 น้ำชนะไฟ!', 1290, '#0c4a9a', '#ffffff', 88), beats2 = stamp('🤖 กลัวน้ำด้วย!', 330, '#8a1050', '#ffffff', 88);
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 8 });

    const vTop = { camera: camR, rect: [0, 0.5, 1, 0.5] }, vBot = { camera: camO, rect: [0, 0, 1, 0.5] };
    setViews(stage, [vTop, vBot, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { col: new THREE.Color(), arena, bb, phu, camO, camR, wO, wR, camOBase, camRBase, spins, kit, fx, vTop, vBot, tracks: buildPoseTracks(),
      hud: { band, line, vs, banners, tagP, tagB, results, pity, beats, beats2, flash, subs: createSubs(hud, subCues(CUES.wheel)) } };
  },

  update(t, { camera, actions: A, lib }, S) {
    const { arena, bb, phu, camO, camR, wO, wR, kit, vTop, vBot, hud } = S;
    arena.update(t);

    // ---- which round are we in?
    let k = -1; for (let i = 0; i < ROUNDS.length; i++) if (t >= ROUND_START[i]) k = i;
    const split = t >= SPLIT_IN[0] && t < MERGE;

    bb.tag.visible = phu.tag.visible = false;                                              // names are on the HUD here

    // ---- wheels: pop in, flip to the next face each round, spin, glow on the winner
    for (const [who, w, stopAt] of [['bb', wO, STOP_B], ['phu', wR, STOP_P]]) {
      const kk = Math.max(0, k), T = ROUND_START[kk], go = RELEASE_V(kk, who), [a0, a1] = S.spins[who][kk];
      const tStop = stopAt(kk);
      const ang = spinAngle(t, go, tStop, a0, a1), ang2 = spinAngle(t + 1 / 60, go, tStop, a0, a1);
      const show = t < MERGE - 0.3 ? popScale(t, SPLIT_IN[1] - 0.05, { dur: 0.45 }) : 1 - A.progress(t, MERGE - 0.3, MERGE);
      const flipK = kk > 0 ? A.progress(t, T, T + 0.45, A.ease.inOut) : 1;
      const win = t >= tStop ? Math.max(0, 1 - Math.max(0, t - tStop - 1.1) / 0.4) : 0;
      w.update(t, { angle: ang, speed: Math.abs(ang2 - ang) * 60, winner: ROUNDS[kk][who].slot, win: Math.min(1, win), face: t >= PITY ? 5 : ROUNDS[kk].w, flipK, show });
    }

    // ---- transformations (k01 = how far each part has appeared)
    const appear = (t0, dur = 0.42) => A.clamp01((t - t0) / dur);
    const o = kit.bb, r = kit.phu;
    r.race.set(appear(STOP_P(0)), t, { wind: 0.5 }); o.race.set(appear(STOP_B(0)), t, { wind: 0.5 });
    r.weapon.set(appear(STOP_P(2)), t); o.weapon.set(appear(STOP_B(2)), t);
    const jump = Math.max(0, Math.sin((t - STOP_P(3)) * 7)) * (t > STOP_P(3) && t < STOP_P(3) + 1.35 ? 1 : 0), dance = Math.max(0, Math.sin((t - STOP_B(3)) * 7)) * (t > STOP_B(3) && t < STOP_B(3) + 1.35 ? 1 : 0);
    r.pet.set(appear(STOP_P(3)), t, { x: 2.7, y: jump * 0.7, z: 1.2, ry: -Math.PI / 2 - 0.2, scale: 1.0, run: jump > 0 ? 1 : 0 });
    o.pet.set(appear(STOP_B(3)), t, { x: -2.35, y: dance * 0.7, z: 1.7, ry: -Math.PI / 2 + 0.3, scale: 1.0, run: dance > 0 ? 1 : 0 });
    r.aura.update(t, { water: appear(STOP_P(1), 0.3) * 0.8 }); o.aura.update(t, { fire: appear(STOP_B(1), 0.3) * 0.8 });
    // sparks on the new robots, water around เอวา, fire around พีช, then the golden power blast each
    S.fx.begin(t); const fx = S.fx;
    for (const [q, C, d, c] of [[STOP_P(0), R, 1, 0xffc83a], [STOP_B(0), O, -1, 0xff5aa8]]) { const a = t - q; if (a > 0 && a < 0.9) sparks(fx, C.x, 4 + ARENA_TOP, C.z + (d > 0 ? 0.8 : -2.4), 1 - a / 0.9, t); fx.burst(a, C.x, 4, C.z + d * 1.2, { n: 110, col: c, col2: 0xffffff, sp: 13, life: 0.9, size: 0.34, grav: 8 }); fx.ring(a, C.x, 4, C.z + d * 1.2, { col: c, r: 6, dur: 0.6, ry: 0 }); }
    { const a = t - BEATS2; if (a > 0 && a < 1.4) sparks(fx, O.x, 3.6 + ARENA_TOP, O.z - 2.4, 1 - a / 1.4, t); }
    const waA = appear(STOP_P(1), 0.3), fiA = appear(STOP_B(1), 0.3), big = (q, d = 1.3) => A.progress(t, q - 0.05, q + 0.15) * (1 - A.progress(t, q + d, q + d + 0.7)), bw = Math.max(big(STOP_P(1)), big(BEATS)), bf = big(STOP_B(1)) * (1 - 0.5 * A.progress(t, BEATS, BEATS + 0.3));
    for (let q = 0; q < 26; q++) { const an = q * 2.4 + t * 2.4, u = (q / 26 + t * 0.16) % 1, z = (0.13 + 0.3 * bw) * waA * Math.sin(u * Math.PI) * (0.6 + 0.6 * fx.rand(q, 2)); if (z > 0.02) fx.put('blob', R.x + Math.cos(an) * (1.6 + 0.8 * bw), ARENA_TOP + 0.3 + u * 6.4, R.z + Math.sin(an) * 1.4, z, z, z, 0, 0, 0, q % 4 ? 0x2a94ea : 0xeafcff); }
    fx.swirl(R.x, ARENA_TOP, R.z, { r: 2.0, h: 6.5, n: 90, col: 0x3aa8ff, col2: 0xe8fbff, size: 0.36, speed: 4, k: waA * (0.2 + 0.8 * bw) }); fx.light(R.x, 4, R.z + 3, 0x3aa8ff, 3 * waA + 7 * bw);
    fx.swirl(O.x, ARENA_TOP, O.z, { r: 2.0, h: 6.8, n: 130, col: 0xff4a08, col2: 0xffc040, size: 0.5, speed: 5, k: fiA * (0.15 + 0.85 * bf) }); fx.light(O.x, 4, O.z - 5, 0xff6a20, 3 * fiA + 9 * bf);
    for (const [q, C, d, c1] of [[STOP_P(1), R, 1, 0x3aa8ff], [STOP_B(1), O, -1, 0xff5a10], [STOP_P(4), R, 1, 0xffb020], [STOP_B(4), O, -1, 0xffb020]]) { fx.burst(t - q, C.x, 4, C.z + d * 1.2, { n: 110, col: c1, col2: 0xffffff, sp: 13, life: 1, size: 0.4, grav: 8 }); fx.ring(t - q, C.x, 4, C.z + d * 1.2, { col: c1, r: 6, dur: 0.6, ry: 0 }); }
    for (const [q, C, d] of [[STOP_P(4), R, 1], [STOP_B(4), O, -1]]) { const k = appear(q, 0.5), dk = big(q, 1.5), a = t - q; if (k <= 0) continue;
      fx.circle(C.x, ARENA_TOP + 0.06, C.z, 2.7, 0xffb020, 0.9 * k); fx.light(C.x, 6.5, C.z + d * 3, 0xffc040, 4 * k + 9 * dk); fx.dome(C.x, 3.8 + ARENA_TOP, C.z, 3.2 + 0.12 * Math.sin(t * 14), 0xffa020, 1.1 * dk, 0.06); if (a < 0.7) fx.dome(C.x, 3.8 + ARENA_TOP, C.z, 1 + 11 * a, 0xffe08a, 1.3 * (1 - a / 0.7), 0.05);
      fx.swirl(C.x, ARENA_TOP, C.z, { r: 1.9, h: 7.5, n: 130, col: 0xffa020, col2: 0xfff4c0, speed: 9, size: 0.42, k: 0.3 * k + 0.7 * dk }); fx.pull(C.x, 4 + ARENA_TOP, C.z + d * 0.5, { r: 4, n: 50, col: 0xffe08a, k: dk }); }
    // พีช's chain and hook: swung overhead when it is won, then it hangs from the hand
    { const k = appear(STOP_B(2)), a = t - STOP_B(2); if (k > 0) { bb.root.updateMatrixWorld(true); const v = F.handOf(bb, 'R').localToWorld(new THREE.Vector3(0, -0.6, 0)), h = [v.x, v.y, v.z], sw = A.progress(t, STOP_B(2) + 0.75, STOP_B(2) + 1.1), q = a * 15, up = [h[0] + Math.cos(q) * 1.9 * k, h[1] + 0.7 + Math.sin(q) * 0.7, h[2] - 0.3], down = [h[0] + 0.25 + Math.sin(t * 2) * 0.12, Math.max(ARENA_TOP + 0.7, h[1] - 2.0), h[2] - 0.3]; chain(fx, h, up.map((x, i) => A.lerp(x, down[i], sw)), t); if (sw < 1) fx.glow(...up, 1.6, 0x9ac8ff, 0.6 * (1 - sw)); } }
    fx.end();
    // flashes: most recent event per fighter
    const evO = ROUNDS.map((_, i) => [STOP_B(i), [0xff5aa8, 0xff5a10, 0x9ac8ff, 0xffffff, 0xffb020][i]]).filter(([e]) => e <= t).sort((a, b) => a[0] - b[0]).pop();
    const evR = ROUNDS.map((_, i) => [STOP_P(i), [0xffd84a, 0x4ac8ff, 0x6ab0ff, 0xffffff, 0xffb020][i]]).filter(([e]) => e <= t).sort((a, b) => a[0] - b[0]).pop();
    o.burst.update(t, evO ? evO[0] : null, bb.root.position, evO ? evO[1] : 0xffffff);
    r.burst.update(t, evR ? evR[0] : null, phu.root.position, evR ? evR[1] : 0xffffff, phu.root.scale.x);

    // ---- bodies: pose tracks + idle breathing, a hop on each transformation
    const hop = (t0) => (t > t0 && t < t0 + 0.35 ? Math.sin(Math.PI * (t - t0) / 0.35) * 0.35 : 0);
    const hopO = ROUNDS.reduce((s, _, i) => s + hop(STOP_B(i)), 0), hopR = ROUNDS.reduce((s, _, i) => s + hop(STOP_P(i)), 0);
    bb.setPose(A.addPose(A.addPose(A.poseAt(S.tracks.bb, t), A.idle(t)), { hipsY: hopO }));
    phu.setPose(A.addPose(A.addPose(A.poseAt(S.tracks.phu, t), A.idle(t + 1.3)), { hipsY: hopR }));
    bb.setExpression(exprAt(t, 'bb'), A.isBlinking(t, 0));
    phu.setExpression(exprAt(t, 'phu'), A.isBlinking(t, 2));

    // ---- cameras
    const shake = (t0, amp = 0.18) => (t > t0 && t < t0 + 0.5 ? amp * (1 - (t - t0) / 0.5) : 0);
    // each half: slow drift, and a push toward the fighter when their wheel stops
    const half = (cam, base, stopAt, sideSign, scaleK = 1) => {
      let push = 0, sh = 0;
      for (let i = 0; i < ROUNDS.length; i++) {
        const s0 = stopAt(i);
        push = Math.max(push, A.progress(t, s0, s0 + 0.35, A.ease.out) * (1 - A.progress(t, s0 + 1.2, s0 + 1.9)));
        sh += shake(s0, i === 4 ? 0.4 : 0.18);
      }
      const drift = Math.sin(t * 0.35) * 0.6;
      const dz = (base.pos[2] > base.look[2] ? -1 : 1), grow = (scaleK - 1) / 0.3;
      const pos = [base.pos[0] + drift + push * sideSign * 1.0, base.pos[1] + push * 0.25 + grow * 0.6, base.pos[2] + dz * push * 2.6];
      const look = [base.look[0] + push * sideSign * 1.2, base.look[1] + grow * 1.4 + push * 0.7, base.look[2]];
      cam.position.set(pos[0] + Math.sin(t * 61) * sh, pos[1] + Math.cos(t * 53) * sh, pos[2]);
      cam.fov = base.fov - push * 4 + grow * 11; cam.updateProjectionMatrix();
      cam.lookAt(...look);
      cam.rotation.z += Math.sin(t * 1.3) * 0.003;
    };
    // (the split stays on until the cut)
    half(camO, S.camOBase, STOP_B, 1);
    half(camR, S.camRBase, STOP_P, 1);
    // ---- split-screen layout: full frame -> halves slide in -> full frame
    const sIn = A.progress(t, SPLIT_IN[0], SPLIT_IN[1], A.ease.inOut);
    if (t < MERGE) {
      vTop.visible = t >= SPLIT_IN[0];
      vTop.rect = [0, A.lerp(1, 0.5, sIn), 1, 0.5];
      vBot.rect = [0, 0, 1, A.lerp(1, 0.5, sIn)];
    } else { vTop.visible = false; vBot.rect = [0, 0, 1, 1]; }

    // ---- HUD
    const H = hud, inSplit = t >= SPLIT_IN[1] - 0.05 && t < MERGE;
    const splitShow = inSplit ? 1 : 0;
    H.band.set({ opacity: 0.95 * splitShow, sx: A.lerp(0.01, 1, sIn) });
    H.line.set({ opacity: splitShow, sx: A.lerp(0.01, 1, sIn) });
    // round banners replace the VS badge for a moment
    let bannerOn = 0;
    H.banners.forEach((b, i) => { const T = ROUND_START[i]; const s = popScale(t, T, { tOut: T + 1.25 }); bannerOn = Math.max(bannerOn, s); b.set({ scale: inSplit ? s : 0, opacity: inSplit ? 1 : 0 }); });
    bannerOn = Math.max(bannerOn, popScale(t, PITY - 0.05, { tOut: PITY + 1.5 }));
    const pop = (it, a, b) => it.set({ scale: popScale(t, a, { dur: 0.3, tOut: b }), opacity: t >= a && t < b + 0.3 ? 1 : 0 }); pop(H.pity, PITY - 0.05, PITY + 1.5); pop(H.beats, BEATS, BEATS + 1.5); pop(H.beats2, BEATS2, BEATS2 + 1.3);
    H.vs.set({ scale: inSplit ? popScale(t, SPLIT_IN[1], { dur: 0.4 }) * (1 - Math.min(1, bannerOn)) : 0, opacity: inSplit ? 1 : 0 });
    H.tagP.set({ scale: popScale(t, SPLIT_IN[1] + 0.1), opacity: 1 }); H.tagB.set({ scale: popScale(t, SPLIT_IN[1] + 0.2), opacity: 1 });
    H.flash.set({ opacity: 0.9 * A.progress(t, DURATION - 0.2, DURATION) });
    // results: big label pops over the half, then flies into the build list at the outer edge of that half
    for (const who of ['bb', 'phu']) {
      const stopAt = who === 'bb' ? STOP_B : STOP_P;
      H.results[who].forEach(({ label, chip }, i) => {
        const s0 = stopAt(i), hold = i === 4 ? 1.9 : 1.0, fly = A.progress(t, s0 + hold, s0 + hold + 0.35, A.ease.inOut);
        const from = who === 'bb' ? [540, 370] : [540, 1290];
        const to = who === 'bb' ? [120 + i * 210, 62] : [120 + i * 210, 1858];
        const on = inSplit && t >= s0;
        label.set({ x: A.lerp(from[0], to[0], fly), y: A.lerp(from[1], to[1], fly), scale: (on ? popScale(t, s0, { dur: 0.3 }) : 0) * A.lerp(1, 0.35, fly), opacity: on && fly < 1 ? 1 : 0, rot: Math.sin(t * 9) * 0.02 * (1 - fly) });
        const chipW = chip.canvas.width; const fit = Math.min(1, 200 / chipW);
        chip.set({ x: to[0], y: to[1], scale: on && fly >= 1 ? fit : 0, opacity: on && fly >= 1 ? 1 : 0 });
      });
    }
    H.subs(t);
  },
};
