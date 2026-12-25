// Spin Battle EP3: the wheel round, split screen (top = Red, bottom = the viewer "ดีม").
// Results come from the one real roll in episodes/2026-12-25_spin_battle_ep3/roll.json (weighted wheels v2).
// The moment a wheel stops, that fighter transforms on the spot. On the last wheel BOTH had no rare yet: both spin the guaranteed face.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createWheel, spinAngle, stopAngleWeighted } from '../../lib/wheel.js';
import { WHEELS_V2 } from '../../lib/gacha.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as G from '../../lib/forms_more.js';

// ---------------- story beats: slot = index in WHEELS_V2[w].slots (from roll.json); land = where inside the slice it stops
const ROUNDS = [
  { w: 0, red: { slot: 3, land: -0.4 }, ohm: { slot: 1, land: 0.5 } },    // Red: skeleton  | viewer: goblin
  { w: 1, red: { slot: 3, land: 0.3 },  ohm: { slot: 6, land: -0.4 } },   // Red: earth     | viewer: poison
  { w: 2, red: { slot: 4, land: 0.4 },  ohm: { slot: 2, land: -0.3 } },   // Red: bow       | viewer: sword
  { w: 3, red: { slot: 4, land: -0.4 }, ohm: { slot: 0, land: 0.6 } },    // Red: wolf      | viewer: chicken (joke)
  { w: 4, red: { slot: 8, land: 0.2 },  ohm: { slot: 8, land: -0.3 } },   // both: METEOR (rare 4%, both guaranteed)
];
// Timed to the narration (vo_cues.js): Red stops on the reveal word of "Red got X", the viewer on the word after "...".
const ROUND_START = [6.5, 11.9, 19.85, 24.9, 31.7];
const STOPS_R = [8.97, 14.05, 22.23, 27.44, 37.78];
const STOPS_V = [10.8, 15.65, 23.93, 30.62, 39.85];
const RELEASE = 0.6;                                          // wheel let go (after the arm swipe)
const PITY_SPIN = 36.05, PITY = 35.43;                        // both last wheels wait, "GUARANTEED x2!" stamp, then spin
const RELEASE_V = (k) => (k === 4 ? PITY_SPIN + 0.15 : ROUND_START[k] + RELEASE);
const RELEASE_R = (k) => (k === 4 ? PITY_SPIN : ROUND_START[k] + RELEASE);
const STOP_RED = (k) => STOPS_R[k];
const STOP_OHM = (k) => STOPS_V[k];                           // "ohm" slot of the EP1 template = the viewer here
const MERGE = 41.1;                                          // split -> one full frame again
const FIGHT_T = 42.0;                                        // "FIGHT!"
const DURATION = 43.0;
const SPLIT_IN = [4.2, 4.6];

const O = new THREE.Vector3(0, ARENA_TOP, 9), R = new THREE.Vector3(0, ARENA_TOP, -9);
const TIER = { C: { text: '#ffffff', border: 'rgba(255,255,255,0.5)' }, U: { text: '#8dff9a', border: '#4fd06a' }, R: { text: '#d9b0ff', border: '#b36bff' }, L: { text: '#ffd84a', border: '#ffc94a' } };
const slotOf = (k, who) => WHEELS_V2[ROUNDS[k].w].slots[ROUNDS[k][who].slot];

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
  meteorL: { shoulderL: [-1.25, 0, -0.45], elbowL: [-0.35, 0, 0], shoulderR: [0.1, 0, -0.35], elbowR: [-0.2, 0, 0], head: [0.1, 0.1, 0] },
  cower: { shoulderL: [-0.5, 0, 0.5], elbowL: [-1.4, 0, 0], shoulderR: [-1.7, 0, -0.5], elbowR: [-0.5, 0, 0], head: [-0.05, 0.2, 0], torso: [0.1, -0.2, 0] },
  swordUp: { shoulderR: [-2.7, 0, -0.25], elbowR: [-0.15, 0, 0], shoulderL: [-0.3, 0, 0.5], elbowL: [-0.9, 0, 0], head: [-0.2, 0, 0], torso: [-0.06, 0, 0] },
  aim: { shoulderR: [-1.5, 0, -0.55], elbowR: [0, 0, 0], shoulderL: [-1.35, 0, 0.1], elbowL: [-2.0, 0, 0], torso: [0, 0.2, 0], head: [0, -0.45, 0] },
  hammerUp: { shoulderR: [-2.95, 0, -0.2], elbowR: [-0.1, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0], shoulderL: [-0.3, 0, 0.5] },
  hammerRest: { shoulderR: [-0.25, 0, -0.2], elbowR: [-0.2, 0, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0], torso: [0, -0.1, 0] },
  taunt: { shoulderR: [-1.5, 0, -0.1], elbowR: [-0.05, 0, 0], head: [0, -0.1, 0], torso: [0, -0.15, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0] },
};

function buildPoseTracks() {
  // viewer (wheel on their left), Red (wheel on his right)
  const ohm = [[0, 'wave'], [2.2, 'wave'], [2.7, 'fightReady'], [4.1, 'fightReady'], [4.5, 'relaxed']];
  const red = [[0, 'armsCrossed'], [2.6, 'armsCrossed'], [3.3, P.taunt], [4.1, P.taunt], [4.5, 'relaxed']];
  const after = { ohm: [P.shrug, 'victory', P.swordUp, P.shrug, P.bombHold], red: [P.taunt, 'victory', P.aim, 'victory', P.meteorL] };
  const rest = { ohm: ['sad', P.cower, 'fightReady', 'relaxed', P.bombHold], red: ['armsCrossed', 'armsCrossed', 'fightReady', 'armsCrossed', P.meteorL] };
  ROUNDS.forEach((_, k) => {
    const T = ROUND_START[k], TV = RELEASE_V(k) - RELEASE, TR = RELEASE_R(k) - RELEASE;
    const prevO = k ? rest.ohm[k - 1] : 'relaxed', prevR = k ? rest.red[k - 1] : 'relaxed';
    ohm.push([TV + 0.05, prevO]);
    ohm.push([TV + 0.3, P.reachL], [TV + 0.48, P.reachL], [TV + RELEASE + 0.05, P.swipeL], [TV + 1.0, 'relaxed']);
    red.push([TR + 0.05, prevR], [TR + 0.3, P.reachR], [TR + 0.48, P.reachR], [TR + RELEASE + 0.05, P.swipeR], [TR + 1.0, 'relaxed']);
    const so = STOP_OHM(k), sr = STOP_RED(k);
    ohm.push([so - 0.05, ohm[ohm.length - 1][1]], [so + 0.25, after.ohm[k]], [so + 0.75, after.ohm[k]], [so + 1.0, rest.ohm[k]]);
    red.push([sr - 0.05, red[red.length - 1][1]], [sr + 0.25, after.red[k]], [sr + 0.8, after.red[k]], [sr + 1.15, rest.red[k]]);
  });
  ohm.push([MERGE + 0.2, 'fightReady']); red.push([MERGE + 0.2, 'fightReady']);
  const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
  return { ohm: clean(ohm), red: clean(red) };
}

function exprAt(t, who) {
  const V = STOPS_V, Rr = STOPS_R;
  if (who === 'ohm') {
    if (t < 2.4) return 'happy';
    if (t < Rr[0]) return 'determined';
    if (t < V[0]) return 'surprised';                                // Red is a skeleton?!
    if (t < V[1]) return t < V[0] + 1.0 ? 'sad' : 'determined';
    if (t < V[2]) return t < 17.1 ? 'happy' : t < 19.6 ? 'scared' : 'determined';   // poison! ...but bones have no blood
    if (t < V[3]) return t > Rr[3] ? 'scared' : 'smirk';             // a sword / a WOLF
    if (t < PITY) return t < V[3] + 1.2 ? 'surprised' : 'serious';   // a chicken
    if (t < Rr[4]) return 'determined';
    if (t < V[4]) return 'surprised';
    return t < MERGE ? 'happy' : 'determined';
  }
  if (t < Rr[0]) return 'smirk';
  if (t < Rr[1]) return 'happy';
  if (t < Rr[2]) return t > 17.2 && t < 19.8 ? 'happy' : 'smirk';    // laughs at the poison
  if (t < V[3]) return 'smirk';
  if (t < V[3] + 1.3) return 'happy';                                // laughs at the chicken
  if (t < V[4]) return t > Rr[4] ? 'happy' : 'determined';
  return t < MERGE ? 'surprised' : 'smirk';
}

export default {
  duration: DURATION,
  mood: 'sunset',
  bloom: 0.5,
  setup({ scene, stage, createOhm, lib, lights }) {
    const arena = createArena(scene);
    O.x = arena.land.pathAt(O.z) * 0; R.x = 0;
    // light: warm key lights Ohm's face (he faces -z), cool-magenta key lights Red's (he faces +z)
    lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-9, 15, -12);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 1.9; lights.rim.position.set(10, 11, 14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.0;
    lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.55;
    stage.renderer.toneMappingExposure = 1.1;

    const ohm = createViewer({ name: '@ดีม', accent: VIEWER_ACCENTS.purple }); ohm.root.position.copy(O); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const red = createRival(); red.root.position.copy(R); scene.add(red.root);

    // cameras (one per half) and where each wheel goes (beside its fighter, facing that camera)
    const camO = new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600);
    const camR = new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600);
    const wO = createWheel({ radius: 2.15, standHeight: 3.55, weighted: true, faces: [...WHEELS_V2, { ...WHEELS_V2[4], rareOnly: true }] });
    const wR = createWheel({ radius: 2.15, standHeight: 3.55, weighted: true, faces: [...WHEELS_V2, { ...WHEELS_V2[4], rareOnly: true }] });
    wO.root.position.set(O.x - 4.6, ARENA_TOP, O.z - 0.8); scene.add(wO.root);
    wR.root.position.set(R.x - 4.6, ARENA_TOP, R.z + 0.8); scene.add(wR.root);
    const camOBase = { pos: [O.x - 0.9, 4.6, O.z - 15.2], look: [O.x - 2.3, 3.35, O.z - 0.4], fov: 44 };
    const camRBase = { pos: [R.x - 3.7, 4.6, R.z + 15.2], look: [R.x - 2.3, 3.35, R.z + 0.4], fov: 44 };
    wO.root.rotation.y = Math.atan2(camOBase.pos[0] - wO.root.position.x, camOBase.pos[2] - wO.root.position.z);
    wR.root.rotation.y = Math.atan2(camRBase.pos[0] - wR.root.position.x, camRBase.pos[2] - wR.root.position.z);

    // spin angles for every round (each round starts where the last one stopped)
    const spins = { ohm: [], red: [] };
    for (const who of ['ohm', 'red']) {
      let a = 0;
      ROUNDS.forEach((rd, k) => { const a1 = stopAngleWeighted(a, WHEELS_V2[rd.w].slots, rd[who].slot, { turns: who === 'ohm' ? 5 : 4, land: rd[who].land }); spins[who].push([a, a1]); a = a1; });
    }

    // transformation kits
    const kit = {
      ohm: { race: G.goblinKit(ohm), weapon: G.swordKit(ohm, 'R'), pet: G.chickenKit(ohm, { pos: [1.7, 0, 2.7], size: 0.95 }), aura: F.createAura(scene, ohm, { seed: 4 }), burst: F.createBurst(scene, { seed: 3 }) },
      red: { race: G.skeletonKit(red), weapon: G.bowKit(red, 'R'), pet: F.wolfKit(red, { side: -1, pos: [-1.5, 0, 2.6], size: 0.95 }), rocks: G.rockAura(scene, red), burst: F.createBurst(scene, { seed: 5 }) },
    };
    kit.ohm.pet.group.rotation.y = -0.35;
    // both ultimates are rare: a purple pillar of light on Red, and a small meteor burning above each fighter's hands
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 26, 32, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa35cff).multiplyScalar(0.9), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    pillar.position.set(R.x, ARENA_TOP + 13, R.z); scene.add(pillar);
    const gold = F.createParticles(scene, 160), goldPh = (() => { const r = lib.rng(41); return Array.from({ length: 160 }, () => [r(), r(), r()]); })();
    const goldLight = new THREE.PointLight(0xa35cff, 0, 22, 1.3); goldLight.position.set(R.x, 5, R.z + 3); scene.add(goldLight);
    const mets = { ohm: G.createMeteor(scene, { count: 110, seed: 9 }), red: G.createMeteor(scene, { count: 110, seed: 12 }) }, DOWN = new THREE.Vector3(0.25, -0.95, 0).normalize();

    // HUD
    const hud = createHud(1080, 1920);
    const band = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0.95, z: 0 });
    const line = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1 });
    const vs = hud.add(textCanvas('VS', { size: 92, color: '#ffffff', stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { x: 540, y: 960, z: 3 });
    const banners = ROUNDS.map((rd, k) => hud.add(textCanvas(`วงที่ ${k + 1}/5 · ${WHEELS_V2[rd.w].title}`, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 4, opacity: 0 }));
    const tagR = hud.add(textCanvas('เรด', { size: 54, color: '#fff', stroke: '#3a0000', strokeWidth: 8, bg: '#b3202a', border: '#ffffff', pad: 18, radius: 22, borderWidth: 4 }), { x: 110, y: 1030, z: 2 });
    const labelCanvas = (s) => textCanvas(`${s.icon} ${s.label}${s.label === 'ก็อบลิน' || s.label === 'ไก่' ? '?' : '!'}`, { size: 92, color: TIER[s.tier].text, stroke: '#140a00', strokeWidth: 14 });
    const chipCanvas = (s) => textCanvas(`${s.icon} ${s.label}`, { size: 38, color: '#ffffff', stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.72)', border: TIER[s.tier].border, borderWidth: 4, pad: 14, radius: 22, shadow: false });
    const results = { ohm: [], red: [] };
    ROUNDS.forEach((_, k) => {
      for (const who of ['ohm', 'red']) {
        const s = slotOf(k, who);
        results[who].push({ label: hud.add(labelCanvas(s), { z: 6, opacity: 0 }), chip: hud.add(chipCanvas(s), { z: 5, opacity: 0 }) });
      }
    });
    const title = hud.add(textCanvas('ดีม', { size: 170, color: '#c9a0ff', stroke: '#14042c', strokeWidth: 18 }), { x: 540, y: 1600, z: 6, opacity: 0 });
    const sub = hud.add(textCanvas('VS  เรด', { size: 122, color: '#ff6a5a', stroke: '#1c0404', strokeWidth: 18 }), { x: 540, y: 1430, z: 6, opacity: 0 });
    const guest = hud.add(textCanvas('คนดูขอมาสู้!', { size: 110, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 16 }), { x: 540, y: 1560, z: 6, opacity: 0 });
    const pity = hud.add(textCanvas('การันตีทั้งคู่! แรร์ขึ้นไป', { size: 80, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, bg: '#5b1fb8', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 8, opacity: 0 });
    const legend = hud.add(textCanvas('แรร์ทั้งคู่!', { size: 74, color: '#ffd84a', stroke: '#1a0a00', strokeWidth: 10, bg: '#4b1a9a', border: '#ffc94a', pad: 22, radius: 26 }), { x: 540, y: 960, z: 8, opacity: 0 });
    const fight = hud.add(textCanvas('สู้!', { size: 230, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 26 }), { x: 540, y: 1640, z: 7, opacity: 0 });

    const vTop = { camera: camR, rect: [0, 0.5, 1, 0.5] }, vBot = { camera: camO, rect: [0, 0, 1, 0.5] };
    setViews(stage, [vTop, vBot, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { tagBase: ohm.tag.scale.clone(), col: new THREE.Color(), arena, ohm, red, camO, camR, wO, wR, camOBase, camRBase, spins, kit, pillar, gold, goldPh, goldLight, mets, DOWN, vTop, vBot, tracks: buildPoseTracks(),
      hud: { band, line, vs, banners, tagR, pity, results, title, sub, guest, legend, fight, subs: createSubs(hud, subCues(CUES.wheel_split)) } };
  },

  update(t, { camera, actions: A, lib }, S) {
    const { arena, ohm, red, camO, camR, wO, wR, kit, vTop, vBot, hud } = S;
    arena.update(t);

    // ---- which round are we in?
    let k = -1; for (let i = 0; i < ROUNDS.length; i++) if (t >= ROUND_START[i]) k = i;
    const split = t >= SPLIT_IN[0] && t < MERGE;

    ohm.tag.scale.copy(S.tagBase).multiplyScalar(split ? 1 : 0.62);                        // name tag must fit the full-frame view

    // ---- wheels: pop in, flip to the next face each round, spin, glow on the winner
    for (const [who, w, stopAt] of [['ohm', wO, STOP_OHM], ['red', wR, STOP_RED]]) {
      const kk = Math.max(0, k), T = ROUND_START[kk], go = who === 'ohm' ? RELEASE_V(kk) : RELEASE_R(kk), [a0, a1] = S.spins[who][kk];
      const tStop = stopAt(kk);
      const ang = spinAngle(t, go, tStop, a0, a1), ang2 = spinAngle(t + 1 / 60, go, tStop, a0, a1);
      const show = t < MERGE - 0.3 ? popScale(t, SPLIT_IN[1] - 0.05, { dur: 0.45 }) : 1 - A.progress(t, MERGE - 0.3, MERGE);
      const flipK = kk > 0 ? A.progress(t, T, T + 0.45, A.ease.inOut) : 1;
      const win = t >= tStop ? Math.max(0, 1 - Math.max(0, t - tStop - 1.1) / 0.4) : 0;
      w.update(t, { angle: ang, speed: Math.abs(ang2 - ang) * 60, winner: ROUNDS[kk][who].slot, win: Math.min(1, win), face: t >= PITY ? 5 : ROUNDS[kk].w, flipK, show });
    }

    // ---- transformations (k01 = how far each part has appeared)
    const appear = (t0, dur = 0.42) => A.clamp01((t - t0) / dur);
    const o = kit.ohm, r = kit.red;
    r.race.set(appear(STOP_RED(0)), t, { clack: (t > STOP_RED(0) && t < STOP_RED(0) + 1.2) || (t > 17.3 && t < 19.6) || (t > STOP_OHM(3) && t < STOP_OHM(3) + 1) ? 1 : 0 });
    o.race.set(appear(STOP_OHM(0)), t);
    o.weapon.set(appear(STOP_OHM(2)));
    r.weapon.set(appear(STOP_RED(2)), { draw: A.progress(t, STOP_RED(2) + 0.2, STOP_RED(2) + 0.6) * (1 - A.progress(t, STOP_RED(2) + 0.85, STOP_RED(2) + 1.0)), nocked: t > STOP_RED(2) + 0.15 && t < STOP_RED(2) + 1.0 });
    const hopF = Math.max(0, Math.sin((t - STOP_OHM(3)) * 6.5)) * (t > STOP_OHM(3) && t < STOP_OHM(3) + 1.45 ? 1 : 0);
    o.pet.set(appear(STOP_OHM(3)), t, { flap: hopF, peck: t > 32.4 && t < 35 ? Math.max(0, Math.sin((t - 32.4) * 9)) : 0 });
    o.pet.group.position.y = hopF * 0.7;
    r.pet.set(appear(STOP_RED(3)), t, { howl: 0.6 * A.progress(t, STOP_RED(3) + 0.2, STOP_RED(3) + 0.5) * (1 - A.progress(t, STOP_RED(3) + 1.0, STOP_RED(3) + 1.3)) });
    o.aura.update(t, { poison: appear(STOP_OHM(1), 0.3) });
    r.rocks.update(t, appear(STOP_RED(1), 0.4));
    // rare: purple pillar + sparks around Red, fading down to a faint shimmer
    const gk = A.progress(t, STOP_RED(4), STOP_RED(4) + 0.2) * (1 - 0.94 * A.progress(t, STOP_RED(4) + 1.6, STOP_RED(4) + 3.0)) * (1 - A.progress(t, 39, 40));
    S.pillar.visible = gk > 0.01; S.pillar.material.opacity = gk * (0.17 + 0.04 * Math.sin(t * 23)); S.pillar.scale.set(0.6 + gk * 0.5, 1, 0.6 + gk * 0.5); S.goldLight.intensity = gk * 7;
    S.goldPh.forEach(([p0, p1, p2], i) => {
      if (gk < 0.01) { S.gold.hide(i); return; }
      const age = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.6 + p1 * 1.6;
      S.col.set(i % 3 ? 0xa35cff : 0xf0e0ff); S.gold.set(i, red.root.position.x + Math.cos(a) * rr, ARENA_TOP + age * 9, red.root.position.z + Math.sin(a) * rr, 0.34 * (1 - age * 0.6), gk * Math.sin(Math.PI * age), S.col);
    });
    S.gold.commit();
    // small burning meteors above the raised hands
    for (const [who, f, stop, dir] of [['ohm', ohm, STOP_OHM(4), -1], ['red', red, STOP_RED(4), 1]]) {
      const bk = A.ease.back(A.clamp01((t - stop) / 0.4)) * (1 - A.progress(t, MERGE - 0.35, MERGE - 0.1));
      S.mets[who].set(bk > 0.02, new THREE.Vector3(f.root.position.x, ARENA_TOP + 3.75 + Math.sin(t * 5) * 0.12, f.root.position.z + dir * (who === 'red' ? 1.9 : 2.7)), S.DOWN, Math.max(0.01, bk * 0.6), t);
      S.mets[who].group.children[0].rotation.y = t * 3;
    }

    // flashes: most recent event per fighter
    const evO = ROUNDS.map((_, i) => [STOP_OHM(i), [0x6fe04a, 0x8aff2a, 0xbcd4ff, 0xffe9c0, 0xff7a2a][i]]).concat([[PITY, 0xc9a0ff]]).filter(([e]) => e <= t).sort((a, b) => a[0] - b[0]).pop();
    const evR = ROUNDS.map((_, i) => [STOP_RED(i), [0xf6efd8, 0xc08a4a, 0xffd08a, 0xb8c4d8, 0xff7a2a][i]]).filter(([e]) => e <= t).pop();
    o.burst.update(t, evO ? evO[0] : null, ohm.root.position, evO ? evO[1] : 0xffffff);
    r.burst.update(t, evR ? evR[0] : null, red.root.position, evR ? evR[1] : 0xffffff, red.root.scale.x);

    // ---- bodies: pose tracks + idle breathing, a hop on each transformation
    const hop = (t0) => (t > t0 && t < t0 + 0.35 ? Math.sin(Math.PI * (t - t0) / 0.35) * 0.35 : 0);
    const hopO = ROUNDS.reduce((s, _, i) => s + hop(STOP_OHM(i)), 0), hopR = ROUNDS.reduce((s, _, i) => s + hop(STOP_RED(i)), 0);
    ohm.setPose(A.addPose(A.addPose(A.poseAt(S.tracks.ohm, t), A.idle(t)), { hipsY: hopO, torso: [0, 0, t > 17.1 && t < 19.5 ? Math.sin(t * 40) * 0.02 : 0] }));
    red.setPose(A.addPose(A.addPose(A.poseAt(S.tracks.red, t), A.idle(t + 1.3)), { hipsY: hopR }));
    ohm.setExpression(exprAt(t, 'ohm'), A.isBlinking(t, 0));
    red.setExpression(exprAt(t, 'red'), A.isBlinking(t, 2));

    // ---- cameras
    const shake = (t0, amp = 0.18) => (t > t0 && t < t0 + 0.5 ? amp * (1 - (t - t0) / 0.5) : 0);
    // each half: slow drift, and a push toward the fighter when their wheel stops
    const half = (cam, base, stopAt, sideSign, scaleK = 1) => {
      let push = 0, sh = 0;
      for (let i = 0; i < ROUNDS.length; i++) {
        const s0 = stopAt(i);
        push = Math.max(push, A.progress(t, s0, s0 + 0.35, A.ease.out) * (1 - A.progress(t, s0 + 1.2, s0 + 1.9)));
        sh += shake(s0, stopAt === STOP_RED && i === 4 ? 0.4 : 0.18);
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
    const redScaleK = 1;
    half(camO, S.camOBase, STOP_OHM, 1);
    half(camR, S.camRBase, STOP_RED, 1, redScaleK);
    // during the swap, both halves follow the orbs a little (look toward the other fighter)
    // intro / ending: one full-frame camera over Ohm's shoulder toward Red
    if (!split) {
      const intro = t < SPLIT_IN[0];
      const a = intro ? { pos: [-5.5, 12.5, O.z + 17], look: [1.9, 2.6, -4], fov: 43 } : { pos: [-9.5, 17, O.z + 24], look: [1.5, 2.6, -5], fov: 42 };
      const b = intro ? { pos: [-4.6, 11.2, O.z + 14.5], look: [1.8, 2.9, -4], fov: 41 } : { pos: [-8.0, 15, O.z + 20.5], look: [1.5, 3.0, -5], fov: 39 };
      const p = intro ? A.progress(t, 0, SPLIT_IN[0], A.ease.linear) : A.progress(t, MERGE, DURATION, A.ease.out);
      camO.position.set(A.lerp(a.pos[0], b.pos[0], p), A.lerp(a.pos[1], b.pos[1], p), A.lerp(a.pos[2], b.pos[2], p));
      camO.fov = A.lerp(a.fov, b.fov, p); camO.updateProjectionMatrix();
      camO.lookAt(A.lerp(a.look[0], b.look[0], p), A.lerp(a.look[1], b.look[1], p), A.lerp(a.look[2], b.look[2], p));
      const sh = intro ? 0 : shake(FIGHT_T, 0.25);
      camO.position.x += Math.sin(t * 61) * sh; camO.position.y += Math.cos(t * 53) * sh;
    }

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
    // intro titles: "a viewer wants in" -> names
    H.guest.set({ scale: popScale(t, 0.25, { tOut: 2.2 }), opacity: t < 2.5 ? 1 : 0, rot: -0.04 });
    H.title.set({ scale: popScale(t, 2.55, { tOut: 3.95 }), opacity: t < 4.15 ? 1 : 0 });
    H.sub.set({ scale: popScale(t, 3.2, { tOut: 3.95 }), opacity: t < 4.15 ? 1 : 0 });
    H.pity.set({ scale: inSplit ? popScale(t, PITY, { tOut: STOP_RED(4) - 0.3 }) * (1 + 0.04 * Math.sin(t * 14)) : 0, opacity: 1, rot: -0.04 });
    H.legend.set({ scale: inSplit ? popScale(t, STOP_OHM(4) + 0.3, { tOut: MERGE - 0.25 }) : 0, opacity: 1, rot: 0.04 });
    // round banners replace the VS badge for a moment
    let bannerOn = 0;
    H.banners.forEach((b, i) => { const T = ROUND_START[i]; const s = popScale(t, T, { tOut: T + 1.25 }); bannerOn = Math.max(bannerOn, s); b.set({ scale: inSplit ? s : 0, opacity: inSplit ? 1 : 0 }); });
    if (t > PITY && t < STOP_RED(4) || t > STOP_OHM(4) + 0.3) bannerOn = 1;
    H.vs.set({ scale: inSplit ? popScale(t, SPLIT_IN[1], { dur: 0.4 }) * (1 - Math.min(1, bannerOn)) : 0, opacity: inSplit ? 1 : 0 });
    H.tagR.set({ scale: inSplit ? popScale(t, SPLIT_IN[1] + 0.1) : 0, opacity: inSplit ? 1 : 0 });
    // results: big label pops over the half, then flies into the build list at the outer edge of that half
    for (const who of ['ohm', 'red']) {
      const stopAt = who === 'ohm' ? STOP_OHM : STOP_RED;
      H.results[who].forEach(({ label, chip }, i) => {
        const s0 = stopAt(i), hold = who === 'red' && i === 4 ? 2.6 : i === 4 ? 0.95 : 1.0, fly = A.progress(t, s0 + hold, s0 + hold + 0.35, A.ease.inOut);
        const from = who === 'ohm' ? [540, 370] : [540, 1290];
        const to = who === 'ohm' ? [120 + i * 210, 62] : [120 + i * 210, 1858];
        const on = inSplit && t >= s0;
        label.set({ x: A.lerp(from[0], to[0], fly), y: A.lerp(from[1], to[1], fly), scale: (on ? popScale(t, s0, { dur: 0.3 }) : 0) * A.lerp(1, 0.35, fly), opacity: on && fly < 1 ? 1 : 0, rot: Math.sin(t * 9) * 0.02 * (1 - fly) });
        const chipW = chip.canvas.width; const fit = Math.min(1, 200 / chipW);
        chip.set({ x: to[0], y: to[1], scale: on && fly >= 1 ? fit : 0, opacity: on && fly >= 1 ? 1 : 0 });
      });
    }
    H.fight.set({ scale: popScale(t, FIGHT_T, { dur: 0.4 }), opacity: t > FIGHT_T - 0.1 ? 1 : 0, rot: -0.06 });
    H.subs(t);
  },
};
