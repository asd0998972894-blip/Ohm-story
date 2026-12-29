// SS1 R1M4: the wheel round, split screen (top = นาย, bottom = อิคคิว). `phu` / `bb` are the top and bottom halves (names kept from match 1).
// Results come from the one real roll in episodes/2026-12-29_spin_battle_viewers8/R1M4/roll.json (wheels v3).
import * as THREE from 'three';
import { nightArena } from '../../lib/skills/show.js';
import { createPair, farEmbers, darkAura, boltAura, CSS } from './fighters.js';
import { createWheel, spinAngle, stopAngleWeighted } from '../../lib/wheel.js';
import { WHEELS_V3 } from '../../lib/gacha.js';
import { ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { CUES, LEN, subCues } from './vo_cues.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import { PETS } from '../../lib/skills/kits.js';
import { createFx } from '../../lib/skills/fx.js';

// ---------------- story beats: slot = index in WHEELS_V3[w].slots (from roll.json); land = where inside the slice it stops
const ROUNDS = [
  { w: 0, phu: { slot: 1, land: 0.2 },  bb: { slot: 2, land: -0.4 } },   // goblin      | golem
  { w: 1, phu: { slot: 8, land: -0.3 }, bb: { slot: 4, land: 0.3 } },    // dark (rare) | lightning
  { w: 2, phu: { slot: 4, land: 0.3 },  bb: { slot: 4, land: -0.3 } },   // giant hammer for both (+ golem = secret skill for อิคคิว)
  { w: 3, phu: { slot: 6, land: 0.4 },  bb: { slot: 2, land: -0.2 } },   // bear        | scorpion
  { w: 4, phu: { slot: 0, land: -0.3 }, bb: { slot: 7, land: 0.2 } },    // rapid fists | power blast (อิคคิว had no rare yet: that last wheel is rare+)
];
// Timed to the narration (vo_cues.js): every wheel stops on the word that names the result.
const ROUND_START = [2.3, 7.95, 14.6, 23.9, 29.9];
const STOPS_P = [4.86, 10.55, 17.03, 26.6, 33.45];
const STOPS_B = [6.85, 13.5, 20.05, 28.5, 37.7];
const RELEASE = 0.6;                                          // wheel let go (after the arm swipe)
const PITY_SPIN = 34.6, PITY = 35.88;                         // อิคคิว's last wheel waits, then spins; "GUARANTEED!" stamp (bottom half only)
const SECRET = 22.49;                                         // "secret skill unlocked"
const RELEASE_V = (k, who) => (k === 4 && who === 'bb' ? PITY_SPIN : ROUND_START[k] + RELEASE);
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
  const after = { bb: [P.flex, P.chargeUp, P.hammerUp, 'victory', P.chargeUp], phu: [P.shrug, P.chargeUp, P.hammerUp, 'victory', P.flex] };
  const rest = { bb: [P.flexLow, 'relaxed', P.hammerRest, P.hammerRest, 'fightReady'], phu: ['armsCrossed', 'relaxed', P.hammerRest, P.hammerRest, 'fightReady'] };
  ROUNDS.forEach((_, k) => {
    const TV = RELEASE_V(k, 'bb') - RELEASE, TP = RELEASE_V(k, 'phu') - RELEASE;
    const prevO = k ? rest.bb[k - 1] : 'relaxed', prevR = k ? rest.phu[k - 1] : 'relaxed';
    bb.push([TV + 0.05, prevO]);
    bb.push([TV + 0.3, P.reachL], [TV + 0.48, P.reachL], [TV + RELEASE + 0.05, P.swipeL], [TV + 1.0, k >= 3 ? P.hammerRest : 'relaxed']);
    phu.push([TP + 0.05, prevR], [TP + 0.3, P.reachR], [TP + 0.48, P.reachR], [TP + RELEASE + 0.05, P.swipeR], [TP + 1.0, k >= 3 ? P.hammerRest : 'relaxed']);
    const so = STOP_B(k), sr = STOP_P(k);
    bb.push([so - 0.05, bb[bb.length - 1][1]], [so + 0.25, after.bb[k]], [so + 0.75, after.bb[k]], [so + 1.0, rest.bb[k]]);
    phu.push([sr - 0.05, phu[phu.length - 1][1]], [sr + 0.25, after.phu[k]], [sr + 0.8, after.phu[k]], [sr + 1.15, rest.phu[k]]);
    if (k === 2) { bb.push([SECRET - 0.15, P.hammerRest], [SECRET + 0.12, P.hammerUp], [SECRET + 0.75, P.hammerUp], [SECRET + 1.0, P.hammerRest]); phu.push([SECRET - 0.05, P.hammerRest], [SECRET + 0.2, 'shocked'], [SECRET + 0.9, 'shocked'], [SECRET + 1.2, P.hammerRest]); }
  });
  const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
  return { bb: clean(bb), phu: clean(phu) };
}

function exprAt(t, who) {
  const p = STOPS_P, b = STOPS_B, T = ROUND_START;
  const L = who === 'phu' ? [[p[0], 'determined'], [b[0], 'surprised'], [T[1] + 0.3, 'scared'], [p[1], 'determined'], [b[1], 'happy'], [T[2] + 0.4, 'smirk'], [p[2], 'determined'], [b[2], 'happy'], [SECRET, 'surprised'], [T[3] + 0.5, 'scared'], [p[3], 'determined'], [b[3], 'happy'], [p[4], 'determined'], [PITY, 'smirk'], [b[4], 'serious'], [99, 'surprised']]
    : [[p[0], 'determined'], [b[0], 'smirk'], [T[1] + 0.4, 'happy'], [p[1], 'determined'], [b[1], 'surprised'], [T[2] + 0.4, 'happy'], [b[2], 'determined'], [SECRET - 0.2, 'happy'], [T[3] + 0.4, 'angry'], [b[3], 'determined'], [T[4] + 0.6, 'smirk'], [PITY, 'serious'], [b[4], 'surprised'], [99, 'happy']];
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
      phu: { race: pair.race[0], weapon: pair.weapon[0], pet: PETS.bear(petAt(phu)), aura: pair.aura[0], burst: F.createBurst(scene, { seed: 5 }) },
      bb: { race: pair.race[1], weapon: pair.weapon[1], pet: PETS.scorpion(petAt(bb)), aura: pair.aura[1], burst: F.createBurst(scene, { seed: 3 }) },
    };
    const fx = createFx(scene, { N: 700, NS: 90 });
    // HUD
    const hud = createHud(1080, 1920);
    const band = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0.95, z: 0 });
    const line = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1 });
    const vs = hud.add(textCanvas('VS', { size: 92, color: '#ffffff', stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { x: 540, y: 960, z: 3 });
    const banners = ROUNDS.map((rd, k) => hud.add(textCanvas(`วงที่ ${k + 1}/5 · ${WHEELS_V3[rd.w].title}`, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 4, opacity: 0 }));
    const nameTag = (s, col, y) => hud.add(textCanvas(s, { size: 60, color: '#fff', stroke: '#101018', strokeWidth: 8, bg: 'rgba(12,10,24,0.92)', border: col, pad: 18, radius: 22, borderWidth: 6 }), { x: 0, y, z: 2 });
    const tagP = nameTag('นาย', CSS[0], 1036), tagB = nameTag('อิคคิว', CSS[1], 884); [tagP, tagB].forEach((o) => o.set({ x: 22 + o.canvas.width / 2 }));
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
    const pity = hud.add(textCanvas('การันตี! แรร์ขึ้นไป', { size: 84, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, bg: '#5b1fb8', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 330, z: 7, opacity: 0 });
    const stamp = (s, y, bg, col = '#ffd84a', size = 74) => hud.add(textCanvas(s, { size, color: col, stroke: '#1a0a00', strokeWidth: 10, bg, border: '#ffc94a', pad: 22, radius: 26 }), { x: 540, y, z: 7, opacity: 0 });
    const secret = stamp('🔓 สกิลลับ: ทุบนรกแตก!', 330, '#8a1210', '#ffe27a', 78);
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 8 });

    const vTop = { camera: camR, rect: [0, 0.5, 1, 0.5] }, vBot = { camera: camO, rect: [0, 0, 1, 0.5] };
    setViews(stage, [vTop, vBot, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { col: new THREE.Color(), arena, bb, phu, camO, camR, wO, wR, camOBase, camRBase, spins, kit, fx, vTop, vBot, tracks: buildPoseTracks(),
      hud: { band, line, vs, banners, tagP, tagB, pity, results, secret, flash, subs: createSubs(hud, subCues(CUES.wheel)) } };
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
      w.update(t, { angle: ang, speed: Math.abs(ang2 - ang) * 60, winner: ROUNDS[kk][who].slot, win: Math.min(1, win), face: who === 'bb' && t >= PITY ? 5 : ROUNDS[kk].w, flipK, show });
    }

    // ---- transformations (k01 = how far each part has appeared)
    const appear = (t0, dur = 0.42) => A.clamp01((t - t0) / dur);
    const o = kit.bb, r = kit.phu;
    r.race.set(appear(STOP_P(0)), t, { club: 1 - appear(STOP_P(2) - 0.35, 0.3) }); o.race.set(appear(STOP_B(0)), t, {});   // the goblin's little club makes room for the hammer
    r.weapon.set(appear(STOP_P(2)), t); o.weapon.set(appear(STOP_B(2)), t);
    const jump = Math.max(0, Math.sin((t - STOP_P(3)) * 7)) * (t > STOP_P(3) && t < STOP_P(3) + 1.35 ? 1 : 0), dance = Math.max(0, Math.sin((t - STOP_B(3)) * 7)) * (t > STOP_B(3) && t < STOP_B(3) + 1.35 ? 1 : 0);
    r.pet.set(appear(STOP_P(3)), t, { x: 2.7, y: 0, z: 1.2, ry: -Math.PI / 2 - 0.2, scale: 0.72, rear: 0.7 * jump, howl: 0.5 * jump });
    o.pet.set(appear(STOP_B(3)), t, { x: -2.7, y: dance * 0.4, z: 1.7, ry: -Math.PI / 2 + 0.3, scale: 0.62, sting: 0.35 * dance, run: dance > 0 });
    r.aura.update(t, {}); o.aura.update(t, {});
    // darkness around นาย, lightning around อิคคิว; red fire for the secret skill; the last two wheels
    S.fx.begin(t);
    const dkA = appear(STOP_P(1), 0.3), ltA = appear(STOP_B(1), 0.3), big = (q) => A.progress(t, q - 0.05, q + 0.15) * (1 - A.progress(t, q + 1.3, q + 2.0));
    darkAura(S.fx, R.x, ARENA_TOP, R.z, t, dkA * (0.55 + 0.45 * big(STOP_P(1)))); boltAura(S.fx, O.x, ARENA_TOP, O.z - 0.6, t, ltA * (0.4 + 0.6 * big(STOP_B(1))));
    S.fx.burst(t - STOP_P(1), R.x, 4, R.z + 1.2, { n: 120, col: 0x9a3aff, col2: 0xe8c8ff, sp: 13, life: 1, size: 0.4 }); S.fx.ring(t - STOP_P(1), R.x, 4, R.z + 1.2, { col: 0xb06aff, r: 6, dur: 0.6, ry: 0 }); S.fx.circle(R.x, ARENA_TOP + 0.06, R.z, 2.8, 0x8a2aff, 0.9 * big(STOP_P(1)));
    for (let i = 0; i < 3; i++) { const q = STOP_B(1) + i * 0.14, a = t - q; if (a > 0 && a < 0.22) { S.fx.bolt([O.x + (i - 1) * 1.6, 13, O.z - 0.5], [O.x + (i - 1) * 0.7, ARENA_TOP, O.z - 0.8], { col: 0xfff27a, w: 0.3, seed: i * 7 + Math.floor(t * 20), k: 1 - a / 0.22 }); S.fx.light(O.x, 5, O.z - 3, 0xffe24a, 7 * (1 - a / 0.22)); } }
    const sk = A.progress(t, SECRET - 0.05, SECRET + 0.15) * (1 - A.progress(t, SECRET + 1.0, SECRET + 1.6)); S.fx.swirl(O.x, ARENA_TOP, O.z, { r: 1.9, h: 7, n: 130, col: 0xff3a1a, col2: 0xffb040, size: 0.5, k: sk }); S.fx.light(O.x, 4, O.z - 5, 0xff4a20, 14 * sk);
    const fk = big(STOP_P(4)), pk = A.progress(t, STOP_B(4) - 0.05, STOP_B(4) + 0.15);
    S.fx.swirl(R.x, ARENA_TOP, R.z, { r: 1.9, h: 7, n: 130, col: 0x3aff8a, col2: 0xf0ffe0, speed: 9, size: 0.42, k: fk }); S.fx.light(R.x, 4, R.z + 3, 0x7affb0, 8 * fk);
    S.fx.swirl(O.x, ARENA_TOP, O.z, { r: 1.9, h: 7, n: 130, col: 0xff8a1a, col2: 0xfff0c0, speed: 9, size: 0.42, k: pk }); S.fx.light(O.x, 4, O.z - 5, 0xff9a2a, 10 * pk);
    for (const [who, at, x, z] of [['phu', STOP_P(4), R.x, R.z + 1], ['bb', STOP_B(4), O.x, O.z - 1]]) { S.fx.burst(t - at, x, 4, z, { n: 90, col: who === 'bb' ? 0xff9a2a : 0x5aff9a, col2: 0xffffff, sp: 14, life: 0.9, size: 0.4 }); S.fx.ring(t - at, x, ARENA_TOP + 0.2, z, { col: 0xffffff, r: 6, flat: true, dur: 0.6 }); }
    S.fx.end();
    // flashes: most recent event per fighter
    const evO = ROUNDS.map((_, i) => [STOP_B(i), [0xffb060, 0xfff27a, 0xffd0a0, 0x9aff4a, 0xffa030][i]]).concat([[PITY, 0xffc94a], [SECRET, 0xff3a1a]]).filter(([e]) => e <= t).sort((a, b) => a[0] - b[0]).pop();
    const evR = ROUNDS.map((_, i) => [STOP_P(i), [0x7aff6a, 0x9a4aff, 0xffd0a0, 0xffb060, 0x5aff9a][i]]).filter(([e]) => e <= t).sort((a, b) => a[0] - b[0]).pop();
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
    H.pity.set({ scale: inSplit ? popScale(t, PITY, { tOut: STOP_B(4) - 0.35 }) * (1 + 0.04 * Math.sin(t * 14)) : 0, opacity: 1, rot: -0.04 });
    // round banners replace the VS badge for a moment
    let bannerOn = 0;
    H.banners.forEach((b, i) => { const T = ROUND_START[i]; const s = popScale(t, T, { tOut: T + 1.25 }); bannerOn = Math.max(bannerOn, s); b.set({ scale: inSplit ? s : 0, opacity: inSplit ? 1 : 0 }); });
    H.vs.set({ scale: inSplit ? popScale(t, SPLIT_IN[1], { dur: 0.4 }) * (1 - Math.min(1, bannerOn)) : 0, opacity: inSplit ? 1 : 0 });
    H.tagP.set({ scale: popScale(t, SPLIT_IN[1] + 0.1), opacity: 1 }); H.tagB.set({ scale: popScale(t, SPLIT_IN[1] + 0.2), opacity: 1 });
    H.secret.set({ scale: Math.min(1, 1000 / H.secret.canvas.width) * popScale(t, SECRET, { tOut: SECRET + 1.05 }) * (1 + 0.03 * Math.sin(t * 16)), opacity: 1, rot: -0.03 });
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
