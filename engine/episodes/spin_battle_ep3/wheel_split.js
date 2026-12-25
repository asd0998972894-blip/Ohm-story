// Spin Battle EP3: the wheel round, split screen (top = Red, bottom = the viewer "อังซีน").
// Results come from the one real roll in episodes/2026-12-25_spin_battle_ep3/roll.json (weighted wheels v2).
// Same show as EP1: the moment a wheel stops, that fighter transforms on the spot.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createWheel, spinAngle, stopAngleWeighted } from '../../lib/wheel.js';
import { WHEELS_V2 } from '../../lib/gacha.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

// ---------------- story beats: slot = index in WHEELS_V2[w].slots (from roll.json); land = where inside the slice it stops
const ROUNDS = [
  { w: 0, red: { slot: 0, land: -0.4 }, ohm: { slot: 0, land: 0.6 } },    // both: human (joke)
  { w: 1, red: { slot: 0, land: 0.3 },  ohm: { slot: 3, land: -0.5 } },   // Red: fire               | viewer: earth
  { w: 2, red: { slot: 4, land: 0.5 },  ohm: { slot: 5, land: -0.3 } },   // Red: bow (good)         | viewer: giant hammer (good)
  { w: 3, red: { slot: 5, land: -0.4 }, ohm: { slot: 4, land: 0.5 } },    // Red: eagle (good)       | viewer: wolf (good)
  { w: 4, red: { slot: 7, land: 0.1 },  ohm: { slot: 7, land: -0.3 } },   // both: power bomb (rare; pity spin for both)
];
// Timed to the narration (vo_cues.js): Red stops on the reveal word of "Red got X", the viewer on the word after "...".
const ROUND_START = [6.55, 12.4, 17.05, 21.85, 27.3];
const STOPS_R = [8.91, 14.74, 19.21, 24.34, 33.15];
const STOPS_V = [11.13, 16.29, 20.87, 26.27, 35.32];
const RELEASE = 0.6;                                          // wheel let go (after the arm swipe)
const PITY = 31.14, PITY_SPIN = 31.6;                         // nobody has a rare yet: "GUARANTEED!", then both spin rare-only wheels
const RELEASE_T = (k) => (k === 4 ? PITY_SPIN : ROUND_START[k] + RELEASE);
const STOP_RED = (k) => STOPS_R[k];
const STOP_OHM = (k) => STOPS_V[k];                           // "ohm" slot of the EP1 template = the viewer here
const BONUS = 37.5, BONUS14 = 38.44;                          // open viewer bonus: +14% hit damage
const MERGE = 39.95;                                          // split -> one full frame again
const FIGHT_T = 40.75;                                        // "FIGHT!"
const DURATION = 41.8;
const SPLIT_IN = [4.3, 4.7];

const O = new THREE.Vector3(0, ARENA_TOP, 9), R = new THREE.Vector3(0, ARENA_TOP, -9);
const TIER = { C: { text: '#ffffff', border: 'rgba(255,255,255,0.5)' }, U: { text: '#8dff9a', border: '#4fd06a' }, R: { text: '#d9b0ff', border: '#b36bff' }, L: { text: '#ffd84a', border: '#ffc94a' } };
const slotOf = (k, who) => WHEELS_V2[ROUNDS[k].w].slots[ROUNDS[k][who].slot];

// ---------------- poses ----------------
const P = {
  reachL: { torso: [0, 0.45, 0], head: [0, 0.35, 0], shoulderL: [-1.5, 0, 0.75], elbowL: [-0.25, 0, 0], shoulderR: [0, 0, -0.1] },
  swipeL: { torso: [0.05, -0.15, 0], head: [0, 0.3, 0], shoulderL: [0.35, 0, 0.35], elbowL: [-0.1, 0, 0], shoulderR: [-0.2, 0, -0.15] },
  reachR: { torso: [0, -0.45, 0], head: [0, -0.35, 0], shoulderR: [-1.5, 0, -0.75], elbowR: [-0.25, 0, 0], shoulderL: [0, 0, 0.1] },
  swipeR: { torso: [0.05, 0.15, 0], head: [0, -0.3, 0], shoulderR: [0.35, 0, -0.35], elbowR: [-0.1, 0, 0], shoulderL: [-0.2, 0, 0.15] },
  think: { shoulderL: [-1.2, -0.3, 0.2], elbowL: [-2.0, 0, 0], head: [0.05, -0.25, -0.08], shoulderR: [0, 0, -0.08] },
  bowUp: { shoulderR: [-1.5, 0, -0.35], elbowR: [-0.05, 0, 0], torso: [0, 0.2, 0], head: [0, -0.25, 0], shoulderL: [-0.3, 0, 0.35], elbowL: [-1.2, 0, 0] },
  bowRest: { shoulderR: [-0.75, 0, -0.25], elbowR: [-0.45, 0, 0], shoulderL: [-0.5, 0, 0.35], elbowL: [-1.3, 0, 0], head: [0.05, -0.1, 0] },
  flex: { shoulderL: [-0.2, 0, 1.55], elbowL: [-2.1, 0, 0.2], shoulderR: [-0.2, 0, -1.55], elbowR: [-2.1, 0, -0.2], head: [-0.12, 0, 0], torso: [-0.05, 0, 0] },
  shrug: { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.1, 0, 0.12] },
  bombHold: { shoulderL: [-1.25, 0, -0.12], elbowL: [-0.35, 0, 0], shoulderR: [-1.25, 0, 0.12], elbowR: [-0.35, 0, 0], head: [0.12, 0, 0] },
  handsUp: { shoulderL: [-1.35, 0, 0.25], elbowL: [-0.7, 0, 0], shoulderR: [-1.35, 0, -0.25], elbowR: [-0.7, 0, 0], head: [0.3, 0, 0], torso: [0.05, 0, 0] },
  holdOut: { shoulderR: [-1.25, 0, -0.1], elbowR: [-0.45, 0, 0], head: [0.22, 0.15, 0], shoulderL: [0.05, 0, 0.12], torso: [0, 0.1, 0] },
  birdArm: { shoulderL: [-0.35, 0, 1.55], elbowL: [-0.2, 0, 0], head: [-0.45, 0.55, 0], torso: [-0.05, 0.25, 0], shoulderR: [0, 0, -0.1] },
  hammerUp: { shoulderR: [-0.2, -0.7, -0.6], elbowR: [-2.4, 0, 0], head: [-0.1, 0.25, 0], torso: [-0.06, 0, 0], shoulderL: [-0.2, 0, 2.3], elbowL: [-0.3, 0, 0] },
  rockHold: { shoulderL: [-1.3, 0, -0.1], elbowL: [-0.35, 0, 0], shoulderR: [-0.25, 0, -0.25], elbowR: [-0.2, 0, 0], head: [0.1, 0.1, 0] },
  hammerRest: { shoulderR: [-0.25, 0, -0.2], elbowR: [-0.2, 0, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0], torso: [0, -0.1, 0] },
  taunt: { shoulderR: [-1.5, 0, -0.1], elbowR: [-0.05, 0, 0], head: [0, -0.1, 0], torso: [0, -0.15, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0] },
};

function buildPoseTracks() {
  // viewer (wheel on their left), Red (wheel on his right)
  const ohm = [[0, 'wave'], [2.2, 'wave'], [2.7, 'fightReady'], [4.6, 'fightReady'], [5.0, 'relaxed']];
  const red = [[0, 'armsCrossed'], [2.6, 'armsCrossed'], [3.6, P.taunt], [4.6, P.taunt], [5.0, 'relaxed']];
  const after = { ohm: [P.shrug, 'victory', P.hammerUp, P.hammerUp, P.rockHold], red: [P.shrug, P.taunt, P.bowUp, 'victory', P.bombHold] };
  const rest = { ohm: ['relaxed', 'fightReady', P.hammerRest, P.hammerRest, P.rockHold], red: ['armsCrossed', P.taunt, P.bowRest, P.bowRest, P.bombHold] };
  ROUNDS.forEach((_, k) => {
    const T = ROUND_START[k], TV = RELEASE_T(k) - RELEASE;
    const prevO = k ? rest.ohm[k - 1] : 'relaxed', prevR = k ? rest.red[k - 1] : 'relaxed';
    if (k === 4) { ohm.push([T + 0.4, prevO], [T + 0.8, P.think], [PITY - 0.15, P.think], [PITY + 0.02, 'alert']); red.push([T + 0.5, prevR], [T + 0.9, P.think], [PITY - 0.1, P.think], [PITY + 0.05, 'alert']); }
    else { ohm.push([TV + 0.05, prevO]); red.push([TV + 0.05, prevR]); }
    ohm.push([TV + 0.3, P.reachL], [TV + 0.48, P.reachL], [TV + RELEASE + 0.05, P.swipeL], [TV + 1.0, k === 3 ? P.hammerRest : 'relaxed']);
    red.push([TV + 0.3, P.reachR], [TV + 0.48, P.reachR], [TV + RELEASE + 0.05, P.swipeR], [TV + 1.0, 'relaxed']);
    const so = STOP_OHM(k), sr = STOP_RED(k);
    ohm.push([so - 0.05, ohm[ohm.length - 1][1]], [so + 0.25, after.ohm[k]], [so + 0.75, after.ohm[k]], [so + 1.0, rest.ohm[k]]);
    red.push([sr - 0.05, red[red.length - 1][1]], [sr + 0.25, after.red[k]], [sr + 0.8, after.red[k]], [sr + 1.15, rest.red[k]]);
  });
  ohm.push([BONUS - 0.1, P.rockHold], [BONUS + 0.3, P.flex], [MERGE - 0.4, P.flex]); red.push([BONUS + 0.2, P.bombHold], [BONUS + 0.6, 'shocked'], [MERGE - 0.4, 'shocked']);
  ohm.push([MERGE + 0.2, 'fightReady']); red.push([MERGE + 0.2, 'fightReady']);
  const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
  return { ohm: clean(ohm), red: clean(red) };
}

function exprAt(t, who) {
  const V = STOPS_V, Rr = STOPS_R;
  if (who === 'ohm') {
    if (t < 2.4) return 'happy';
    if (t < Rr[0]) return 'determined';
    if (t < V[0]) return 'happy';                                    // Red is just a human
    if (t < V[1]) return t < V[0] + 1.2 ? 'surprised' : 'determined'; // ...so am I
    if (t < ROUND_START[4]) return 'happy';                          // earth, hammer, wolf
    if (t < PITY) return 'thinking';
    if (t < V[4]) return t < PITY + 0.5 ? 'surprised' : 'determined';
    return t < MERGE ? 'happy' : 'determined';
  }
  if (t < Rr[0]) return 'smirk';
  if (t < Rr[1]) return t < Rr[0] + 1.6 ? 'surprised' : t < V[0] + 1.3 ? 'happy' : 'smirk';   // a human? ...you too
  if (t < V[2]) return 'smirk';
  if (t < V[2] + 1.1) return 'scared';                               // THAT hammer
  if (t < ROUND_START[4]) return t < V[3] ? 'happy' : 'surprised';
  if (t < PITY) return 'neutral';
  if (t < Rr[4]) return 'determined';
  if (t < V[4]) return 'happy';
  if (t < BONUS + 0.2) return 'surprised';
  return t < MERGE ? 'angry' : 'smirk';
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

    const ohm = createViewer({ name: '@อังซีน' }); ohm.root.position.copy(O); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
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
      ohm: { weapon: F.hammerKit(ohm, 'R'), pet: F.wolfKit(ohm, { side: 1, pos: [1.75, 0, 2.7], size: 0.95 }), aura: F.createAura(scene, ohm, { seed: 4 }), rocks: F.rockRing(scene, ohm), burst: F.createBurst(scene, { seed: 3 }) },
      red: { weapon: F.bowKit(red, 'R'), pet: F.eagleKit(scene, { size: 1.05 }), aura: F.createAura(scene, red, { seed: 8 }), burst: F.createBurst(scene, { seed: 5 }) },
    };
    kit.ohm.pet.group.rotation.y = -0.25;
    // both ultimates: a fireball above Red's hands, a cracked boulder above the viewer's
    const ball = F.fireball({ radius: 0.62 }), fireball = ball.group; scene.add(fireball); fireball.traverse((o) => o.layers.set(1)); camR.layers.enable(1);   // only Red's camera sees it: it floats right in front of the viewer's camera
    const rock = new THREE.Group(); rock.add(F.boulder({ radius: 0.8 }), F.glowSprite(0xff9a30, 2.6)); scene.add(rock);
    // viewer bonus: cyan pillar + rising sparks
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 26, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x22d3ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    pillar.position.set(O.x, ARENA_TOP + 13, O.z); scene.add(pillar);
    const spark = F.createParticles(scene, 140), sparkPh = (() => { const r = lib.rng(41); return Array.from({ length: 140 }, () => [r(), r(), r()]); })();

    // HUD
    const hud = createHud(1080, 1920);
    const band = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0.95, z: 0 });
    const line = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1 });
    const vs = hud.add(textCanvas('VS', { size: 92, color: '#ffffff', stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { x: 540, y: 960, z: 3 });
    const banners = ROUNDS.map((rd, k) => hud.add(textCanvas(`วงที่ ${k + 1}/5 · ${WHEELS_V2[rd.w].title}`, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 4, opacity: 0 }));
    const tagR = hud.add(textCanvas('เรด', { size: 54, color: '#fff', stroke: '#3a0000', strokeWidth: 8, bg: '#b3202a', border: '#ffffff', pad: 18, radius: 22, borderWidth: 4 }), { x: 110, y: 1030, z: 2 });
    const labelCanvas = (s) => textCanvas(`${s.icon} ${s.label}${s.label === 'มนุษย์' ? '?' : '!'}`, { size: 92, color: TIER[s.tier].text, stroke: '#140a00', strokeWidth: 14 });
    const chipCanvas = (s) => textCanvas(`${s.icon} ${s.label}`, { size: 38, color: '#ffffff', stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.72)', border: TIER[s.tier].border, borderWidth: 4, pad: 14, radius: 22, shadow: false });
    const results = { ohm: [], red: [] };
    ROUNDS.forEach((_, k) => {
      for (const who of ['ohm', 'red']) {
        const s = slotOf(k, who);
        results[who].push({ label: hud.add(labelCanvas(s), { z: 6, opacity: 0 }), chip: hud.add(chipCanvas(s), { z: 5, opacity: 0 }) });
      }
    });
    const title = hud.add(textCanvas('อังซีน', { size: 170, color: '#8fe8ff', stroke: '#04141c', strokeWidth: 18 }), { x: 540, y: 1600, z: 6, opacity: 0 });
    const sub = hud.add(textCanvas('VS  เรด', { size: 122, color: '#ff6a5a', stroke: '#1c0404', strokeWidth: 18 }), { x: 540, y: 1430, z: 6, opacity: 0 });
    const guest = hud.add(textCanvas('คนดูขอมาสู้!', { size: 110, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 16 }), { x: 540, y: 1560, z: 6, opacity: 0 });
    const pity = hud.add(textCanvas('การันตีแรร์ทั้งคู่!', { size: 92, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, bg: '#5b1fb8', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 7, opacity: 0 });
    const bonus = hud.add(textCanvas('⚔️ โบนัสคนดู', { size: 84, color: '#8fe8ff', stroke: '#04141c', strokeWidth: 14, bg: 'rgba(6,20,34,0.94)', border: '#22d3ff', pad: 24, radius: 28 }), { x: 540, y: 800, z: 7, opacity: 0 });
    const bonus14 = hud.add(textCanvas('ตีแรงขึ้น 14%', { size: 116, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 18 }), { x: 540, y: 370, z: 7, opacity: 0 });
    const fight = hud.add(textCanvas('สู้!', { size: 230, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 26 }), { x: 540, y: 1640, z: 7, opacity: 0 });

    const vTop = { camera: camR, rect: [0, 0.5, 1, 0.5] }, vBot = { camera: camO, rect: [0, 0, 1, 0.5] };
    setViews(stage, [vTop, vBot, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { tagBase: ohm.tag.scale.clone(), col: new THREE.Color(), arena, ohm, red, camO, camR, wO, wR, camOBase, camRBase, spins, kit, pillar, spark, sparkPh, ball, fireball, rock, vTop, vBot, tracks: buildPoseTracks(),
      hud: { band, line, vs, banners, tagR, pity, results, title, sub, guest, bonus, bonus14, fight, subs: createSubs(hud, subCues(CUES.wheel_split)) } };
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
      const kk = Math.max(0, k), T = ROUND_START[kk], go = RELEASE_T(kk), [a0, a1] = S.spins[who][kk];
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
    o.weapon.set(appear(STOP_OHM(2)));
    r.weapon.set(appear(STOP_RED(2)), { draw: 0.75 * A.progress(t, STOP_RED(2) + 0.25, STOP_RED(2) + 0.7) * (1 - A.progress(t, STOP_RED(2) + 1.1, STOP_RED(2) + 1.2, (x) => x)), arrow: t > STOP_RED(2) + 0.2 && t < STOP_RED(2) + 2.2 });
    o.pet.set(appear(STOP_OHM(3)), t, { howl: A.progress(t, STOP_OHM(3) + 0.2, STOP_OHM(3) + 0.5) * (1 - A.progress(t, STOP_OHM(3) + 1.1, STOP_OHM(3) + 1.4)) });
    // the eagle swoops in from the sky and hovers beside Red
    const ek = A.progress(t, STOP_RED(3) - 0.25, STOP_RED(3) + 0.45, A.ease.out), eg = r.pet.group;
    eg.position.set(red.root.position.x + 3.1 + (1 - ek) * 6, ARENA_TOP + 6.0 + (1 - ek) * 7 + Math.sin(t * 2.2) * 0.2, red.root.position.z + 0.9 - (1 - ek) * 3); eg.rotation.set((1 - ek) * 0.6 - ek * 0.45, -0.35, Math.sin(t * 1.4) * 0.08);
    r.pet.set(t > STOP_RED(3) - 0.25 ? 1 : 0, t, { flap: 0.35 + 0.65 * ek, tuck: (1 - ek) * 0.8 });
    o.aura.update(t, { earth: appear(STOP_OHM(1), 0.3) }); o.rocks.set(appear(STOP_OHM(1), 0.5), t);
    r.aura.update(t, { fire: appear(STOP_RED(1), 0.3) });
    // ultimates swell above the raised hands when the last wheels stop
    const away = 1 - A.progress(t, MERGE - 0.35, MERGE - 0.1), fk = A.ease.back(A.clamp01((t - STOP_RED(4)) / 0.4)) * away, bk = A.ease.back(A.clamp01((t - STOP_OHM(4)) / 0.4)) * away * (1 - A.progress(t, BONUS - 0.1, BONUS + 0.2));
    S.ball.spin(t); S.fireball.visible = fk > 0.01; S.fireball.scale.setScalar(Math.max(1e-3, fk * (1 + Math.sin(t * 18) * 0.07))); S.fireball.position.set(red.root.position.x, ARENA_TOP + 4.0 + Math.sin(t * 5) * 0.1, red.root.position.z + 2.5);
    S.rock.visible = bk > 0.01; S.rock.scale.setScalar(Math.max(1e-3, bk)); S.rock.position.set(ohm.root.position.x, ARENA_TOP + 4.0 + Math.sin(t * 5 + 1) * 0.1, ohm.root.position.z - 2.5); S.rock.rotation.set(t * 0.7, t * 1.1, 0);
    // viewer bonus glow
    const gk = A.progress(t, BONUS, BONUS + 0.2) * (1 - A.progress(t, MERGE - 0.4, MERGE - 0.05));
    S.pillar.visible = gk > 0.01; S.pillar.material.opacity = gk * (0.13 + 0.03 * Math.sin(t * 23)); S.pillar.scale.set(0.6 + gk * 0.5, 1, 0.6 + gk * 0.5);
    S.sparkPh.forEach(([p0, p1, p2], i) => {
      if (gk < 0.01) { S.spark.hide(i); return; }
      const age = (t * (0.5 + p1 * 0.5) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.6 + p1 * 1.4;
      S.col.set(i % 3 ? 0x22d3ff : 0xe8fcff); S.spark.set(i, ohm.root.position.x + Math.cos(a) * rr, ARENA_TOP + age * 8, ohm.root.position.z + Math.sin(a) * rr, 0.34 * (1 - age * 0.6), gk * Math.sin(Math.PI * age), S.col);
    });
    S.spark.commit();

    // flashes: most recent event per fighter
    const evO = ROUNDS.map((_, i) => [STOP_OHM(i), [0xbfc6d8, 0xd08a30, 0xffe14a, 0x9ab8e0, 0xffa040][i]]).concat([[PITY, 0xffc94a], [BONUS14, 0x22d3ff]]).filter(([e]) => e <= t).sort((a, b) => a[0] - b[0]).pop();
    const evR = ROUNDS.map((_, i) => [STOP_RED(i), [0xbfc6d8, 0xff6a1a, 0xffe14a, 0xffe0b0, 0xff6a1a][i]]).concat([[PITY, 0xffc94a]]).filter(([e]) => e <= t).sort((a, b) => a[0] - b[0]).pop();
    o.burst.update(t, evO ? evO[0] : null, ohm.root.position, evO ? evO[1] : 0xffffff);
    r.burst.update(t, evR ? evR[0] : null, red.root.position, evR ? evR[1] : 0xffffff, red.root.scale.x);

    // ---- bodies: pose tracks + idle breathing, a hop on each transformation
    const hop = (t0) => (t > t0 && t < t0 + 0.35 ? Math.sin(Math.PI * (t - t0) / 0.35) * 0.35 : 0);
    const hopO = ROUNDS.reduce((s, _, i) => s + hop(STOP_OHM(i)), 0), hopR = ROUNDS.reduce((s, _, i) => s + hop(STOP_RED(i)), 0);
    ohm.setPose(A.addPose(A.addPose(A.poseAt(S.tracks.ohm, t), A.idle(t)), { hipsY: hopO }));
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
        sh += shake(s0, i === 4 ? 0.3 : 0.18);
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
    H.title.set({ scale: popScale(t, 2.5, { tOut: 4.15 }), opacity: t < 4.4 ? 1 : 0 });
    H.sub.set({ scale: popScale(t, 3.32, { tOut: 4.15 }), opacity: t < 4.4 ? 1 : 0 });
    H.pity.set({ scale: inSplit ? popScale(t, PITY, { tOut: PITY + 1.5 }) * (1 + 0.04 * Math.sin(t * 14)) : 0, opacity: 1, rot: -0.04 });
    H.bonus.set({ scale: inSplit ? popScale(t, BONUS, { tOut: MERGE - 0.25 }) : 0, opacity: 1, rot: 0.03 });
    H.bonus14.set({ scale: inSplit ? popScale(t, BONUS14, { tOut: MERGE - 0.25 }) * (1 + 0.04 * Math.sin(t * 14)) : 0, opacity: 1, rot: -0.04 });
    // round banners replace the VS badge for a moment
    let bannerOn = 0;
    H.banners.forEach((b, i) => { const T = ROUND_START[i]; const s = popScale(t, T, { tOut: T + 1.25 }); bannerOn = Math.max(bannerOn, s); b.set({ scale: inSplit ? s : 0, opacity: inSplit ? 1 : 0 }); });
    H.vs.set({ scale: inSplit ? popScale(t, SPLIT_IN[1], { dur: 0.4 }) * (1 - Math.min(1, bannerOn)) * (t > PITY && t < PITY + 1.7 ? 0 : 1) : 0, opacity: inSplit ? 1 : 0 });
    H.tagR.set({ scale: inSplit ? popScale(t, SPLIT_IN[1] + 0.1) : 0, opacity: inSplit ? 1 : 0 });
    // results: big label pops over the half, then flies into the build list at the outer edge of that half
    for (const who of ['ohm', 'red']) {
      const stopAt = who === 'ohm' ? STOP_OHM : STOP_RED;
      H.results[who].forEach(({ label, chip }, i) => {
        const s0 = stopAt(i), hold = 1.0, fly = A.progress(t, s0 + hold, s0 + hold + 0.35, A.ease.inOut);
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
