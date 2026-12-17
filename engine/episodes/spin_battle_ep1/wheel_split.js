// Spin Battle EP1: the wheel round, split screen (top = Red, bottom = Ohm).
// Both spin the same wheel at the same time, 5 rounds: race / power / weapon / pet / luck.
// The moment a wheel stops, that fighter transforms on the spot (flash + parts pop in).
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createWheel, spinAngle, stopAngle, BATTLE_WHEELS } from '../../lib/wheel.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { CUES } from './vo_cues.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

// ---------------- story beats (the results of each wheel) ----------------
// slot = index in BATTLE_WHEELS[w].slots ; land = where inside the slot it stops (near ±0.8 = "almost missed it")
const ROUNDS = [
  { w: 0, red: { slot: 2, land: -0.2 }, ohm: { slot: 6, land: 0.8 } },    // Red: robot      | Ohm: DRAGON (rare)
  { w: 1, red: { slot: 1, land: 0.3 },  ohm: { slot: 0, land: -0.7 } },   // Red: water      | Ohm: fire  (water beats fire...)
  { w: 2, red: { slot: 1, land: 0.1 },  ohm: { slot: 7, land: 0.55 } },   // Red: big hammer | Ohm: banana (joke)
  { w: 3, red: { slot: 0, land: -0.4 }, ohm: { slot: 5, land: -0.8 } },   // Red: wolf       | Ohm: PHOENIX (rare)
  { w: 4, red: { slot: 1, land: 0.35 }, ohm: { slot: 3, land: 0.75 } },   // Red: grows big  | Ohm: SWAP POWERS (rare)
];
// Timed to the narration (audio/vo_proc, sped up x1.12): each round = "round N, <wheel>!" -> Red stops on
// "Red got X" -> Ohm stops on the reveal word after the "..." pause of Ohm's line.
const ROUND_START = [3.0, 8.3, 15.2, 20.8, 26.2];
const RED_OFF = [2.0, 2.0, 2.0, 2.0, 2.4];
const OHM_OFF = [4.24, 3.25, 4.79, 4.37, 4.83];
const RELEASE = 0.6;                                          // wheel let go (after the arm swipe)
const STOP_RED = (k) => ROUND_START[k] + RED_OFF[k];
const STOP_OHM = (k) => ROUND_START[k] + OHM_OFF[k];
const MERGE = ROUND_START[4] + 6.5;                            // split -> one full frame again ("now Ohm has water...")
const FIGHT_T = ROUND_START[4] + 9.45;                         // "FIGHT!"
const DURATION = FIGHT_T + 1.4;
const SPLIT_IN = [2.55, 2.95];

const O = new THREE.Vector3(0, ARENA_TOP, 9), R = new THREE.Vector3(0, ARENA_TOP, -9);
const slotOf = (k, who) => BATTLE_WHEELS[ROUNDS[k].w].slots[ROUNDS[k][who].slot];

// ---------------- poses ----------------
const P = {
  reachL: { torso: [0, 0.45, 0], head: [0, 0.35, 0], shoulderL: [-1.5, 0, 0.75], elbowL: [-0.25, 0, 0], shoulderR: [0, 0, -0.1] },
  swipeL: { torso: [0.05, -0.15, 0], head: [0, 0.3, 0], shoulderL: [0.35, 0, 0.35], elbowL: [-0.1, 0, 0], shoulderR: [-0.2, 0, -0.15] },
  reachR: { torso: [0, -0.45, 0], head: [0, -0.35, 0], shoulderR: [-1.5, 0, -0.75], elbowR: [-0.25, 0, 0], shoulderL: [0, 0, 0.1] },
  swipeR: { torso: [0.05, 0.15, 0], head: [0, -0.3, 0], shoulderR: [0.35, 0, -0.35], elbowR: [-0.1, 0, 0], shoulderL: [-0.2, 0, 0.15] },
  handsUp: { shoulderL: [-1.35, 0, 0.25], elbowL: [-0.7, 0, 0], shoulderR: [-1.35, 0, -0.25], elbowR: [-0.7, 0, 0], head: [0.3, 0, 0], torso: [0.05, 0, 0] },
  holdOut: { shoulderR: [-1.25, 0, -0.1], elbowR: [-0.45, 0, 0], head: [0.22, 0.15, 0], shoulderL: [0.05, 0, 0.12], torso: [0, 0.1, 0] },
  birdArm: { shoulderL: [-0.35, 0, 1.55], elbowL: [-0.2, 0, 0], head: [-0.45, 0.55, 0], torso: [-0.05, 0.25, 0], shoulderR: [0, 0, -0.1] },
  hammerUp: { shoulderR: [-2.95, 0, -0.2], elbowR: [-0.1, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0], shoulderL: [-0.3, 0, 0.5] },
  hammerRest: { shoulderR: [-0.25, 0, -0.2], elbowR: [-0.2, 0, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0], torso: [0, -0.1, 0] },
  taunt: { shoulderR: [-1.5, 0, -0.1], elbowR: [-0.05, 0, 0], head: [0, -0.1, 0], torso: [0, -0.15, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0] },
};

function buildPoseTracks() {
  // Ohm (wheel on his left), Red (wheel on his right)
  const ohm = [[0, 'alert'], [1.6, 'fightReady'], [2.6, 'relaxed']];
  const red = [[0, 'armsCrossed'], [1.0, 'taunt'], [2.2, 'taunt'], [2.6, 'relaxed']];
  const after = { ohm: ['victory', 'handsUp', 'holdOut', 'birdArm', 'alert'], red: ['victory', 'taunt', 'hammerUp', 'armsCrossed', 'victory'] };
  const rest = { ohm: ['fightReady', 'shocked', 'holdOut', 'birdArm', 'fightReady'], red: ['armsCrossed', 'taunt', 'hammerRest', 'armsCrossed', 'shocked'] };
  ROUNDS.forEach((_, k) => {
    const T = ROUND_START[k];
    const prevO = k ? rest.ohm[k - 1] : 'relaxed', prevR = k ? rest.red[k - 1] : 'relaxed';
    ohm.push([T + 0.05, prevO], [T + 0.3, P.reachL], [T + 0.48, P.reachL], [T + RELEASE + 0.05, P.swipeL], [T + 1.0, prevO === 'holdOut' || prevO === 'birdArm' ? prevO : 'relaxed']);
    red.push([T + 0.05, prevR], [T + 0.3, P.reachR], [T + 0.48, P.reachR], [T + RELEASE + 0.05, P.swipeR], [T + 1.0, prevR === 'hammerRest' ? 'hammerRest' : 'relaxed']);
    const so = STOP_OHM(k), sr = STOP_RED(k);
    ohm.push([so - 0.05, ohm[ohm.length - 1][1]], [so + 0.25, after.ohm[k] in P ? P[after.ohm[k]] : after.ohm[k]], [so + 0.75, after.ohm[k] in P ? P[after.ohm[k]] : after.ohm[k]]);
    if (k === 1) ohm.push([so + 1.0, 'shocked']);                  // "...wait, water beats fire"
    else ohm.push([so + 1.0, rest.ohm[k] in P ? P[rest.ohm[k]] : rest.ohm[k]]);
    red.push([sr - 0.05, red[red.length - 1][1]], [sr + 0.25, after.red[k] in P ? P[after.red[k]] : after.red[k]], [sr + 0.8, after.red[k] in P ? P[after.red[k]] : after.red[k]], [sr + 1.15, rest.red[k] in P ? P[rest.red[k]] : rest.red[k]]);
  });
  ohm.push([MERGE + 0.2, 'fightReady']); red.push([MERGE + 0.2, 'fightReady']);
  // poseAt needs increasing times: sort and drop duplicates
  const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
  return { ohm: clean(ohm), red: clean(red) };
}

function exprAt(t, who) {
  if (who === 'ohm') {
    if (t < STOP_OHM(0)) return t < 2.6 ? 'serious' : 'determined';
    if (t < STOP_OHM(0) + 0.6) return 'surprised';
    if (t < STOP_OHM(1)) return 'determined';
    if (t < STOP_OHM(1) + 0.9) return 'happy';
    if (t < STOP_OHM(2)) return 'scared';
    if (t < STOP_OHM(3)) return 'sad';                              // ...a banana?
    if (t < STOP_OHM(4)) return 'happy';                            // phoenix!
    if (t < STOP_OHM(4) + 1.2) return 'surprised';
    return 'determined';
  }
  if (t < STOP_RED(0)) return 'smirk';
  if (t < STOP_RED(2) + 1) return t > STOP_OHM(1) - 0.2 && t < STOP_OHM(1) + 1.6 ? 'happy' : 'smirk';
  if (t < STOP_OHM(2) + 0.2) return 'happy';
  if (t < STOP_OHM(2) + 1.2) return 'happy';                        // laughs at the banana
  if (t < STOP_OHM(3)) return 'smirk';
  if (t < STOP_RED(4)) return 'angry';                              // phoenix annoys him
  if (t < STOP_OHM(4) + 1.1) return 'happy';                        // grows big, laughs
  return 'surprised';                                               // powers swapped!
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

    const ohm = createOhm(); ohm.root.position.copy(O); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const red = createRival({ style: 'ep1' }); red.root.position.copy(R); scene.add(red.root);

    // cameras (one per half) and where each wheel goes (beside its fighter, facing that camera)
    const camO = new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600);
    const camR = new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600);
    const wO = createWheel({ radius: 2.15, standHeight: 3.55 }), wR = createWheel({ radius: 2.15, standHeight: 3.55 });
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
      ROUNDS.forEach((rd, k) => { const a1 = stopAngle(a, rd[who].slot, { turns: who === 'ohm' ? 5 : 4, land: rd[who].land }); spins[who].push([a, a1]); a = a1; });
    }

    // transformation kits
    const kit = {
      ohm: { race: F.dragonKit(ohm), weapon: F.bananaKit(ohm, 'R'), pet: F.phoenixKit(scene, ohm, { side: 1 }), aura: F.createAura(scene, ohm, { seed: 4 }), burst: F.createBurst(scene, { seed: 3 }) },
      red: { race: F.robotKit(red), weapon: F.hammerKit(red, 'R'), pet: F.wolfKit(red, { side: -1, pos: [-1.3, 0, 2.8] }), aura: F.createAura(scene, red, { seed: 8 }), burst: F.createBurst(scene, { seed: 5 }) },
    };
    const orbFire = F.createOrb(scene, 0xff7a2a), orbWater = F.createOrb(scene, 0x3aa8ff);

    // HUD
    const hud = createHud(1080, 1920);
    const band = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0.95, z: 0 });
    const line = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1 });
    const vs = hud.add(textCanvas('VS', { size: 92, color: '#ffffff', stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { x: 540, y: 960, z: 3 });
    const banners = ROUNDS.map((rd, k) => hud.add(textCanvas(`วงที่ ${k + 1}/5 · ${BATTLE_WHEELS[rd.w].title}`, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 4, opacity: 0 }));
    const tagR = hud.add(textCanvas('เรด', { size: 54, color: '#fff', stroke: '#3a0000', strokeWidth: 8, bg: '#b3202a', border: '#ffffff', pad: 18, radius: 22, borderWidth: 4 }), { x: 110, y: 1030, z: 2 });
    const tagO = hud.add(textCanvas('โอม', { size: 54, color: '#fff', stroke: '#14101f', strokeWidth: 8, bg: '#2c2a3a', border: '#d6d3de', pad: 18, radius: 22, borderWidth: 4 }), { x: 110, y: 890, z: 2 });
    const labelCanvas = (s) => textCanvas(`${s.icon} ${s.label}!`, { size: 92, color: s.rare ? '#ffd84a' : s.joke ? '#8fe8ff' : '#ffffff', stroke: '#140a00', strokeWidth: 14 });
    const chipCanvas = (s) => textCanvas(`${s.icon} ${s.label}`, { size: 38, color: s.rare ? '#ffe27a' : '#ffffff', stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.72)', border: s.rare ? '#ffc94a' : 'rgba(255,255,255,0.5)', borderWidth: 4, pad: 14, radius: 22, shadow: false });
    const results = { ohm: [], red: [] };
    ROUNDS.forEach((_, k) => {
      for (const who of ['ohm', 'red']) {
        const s = slotOf(k, who);
        results[who].push({ label: hud.add(labelCanvas(s), { z: 6, opacity: 0 }), chip: hud.add(chipCanvas(s), { z: 5, opacity: 0 }) });
      }
    });
    const title = hud.add(textCanvas('โอม  VS  เรด', { size: 130, color: '#ffffff', stroke: '#140a00', strokeWidth: 18 }), { x: 540, y: 1560, z: 6, opacity: 0 });
    const sub = hud.add(textCanvas('สุ่ม 5 วง แล้วสู้!', { size: 72, color: '#ffe27a', stroke: '#140a00', strokeWidth: 12 }), { x: 540, y: 1420, z: 6, opacity: 0 });
    const fight = hud.add(textCanvas('สู้!', { size: 230, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 26 }), { x: 540, y: 1640, z: 7, opacity: 0 });

    const vTop = { camera: camR, rect: [0, 0.5, 1, 0.5] }, vBot = { camera: camO, rect: [0, 0, 1, 0.5] };
    setViews(stage, [vTop, vBot, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, ohm, red, camO, camR, wO, wR, camOBase, camRBase, spins, kit, orbFire, orbWater, vTop, vBot, tracks: buildPoseTracks(),
      hud: { band, line, vs, banners, tagR, tagO, results, title, sub, fight, subs: createSubs(hud, CUES.wheel_split) } };
  },

  update(t, { camera, actions: A, lib }, S) {
    const { arena, ohm, red, camO, camR, wO, wR, kit, vTop, vBot, hud } = S;
    arena.update(t);

    // ---- which round are we in?
    let k = -1; for (let i = 0; i < ROUNDS.length; i++) if (t >= ROUND_START[i]) k = i;
    const split = t >= SPLIT_IN[0] && t < MERGE;

    // ---- wheels: pop in, flip to the next face each round, spin, glow on the winner
    for (const [who, w, stopAt] of [['ohm', wO, STOP_OHM], ['red', wR, STOP_RED]]) {
      const kk = Math.max(0, k), T = ROUND_START[kk], [a0, a1] = S.spins[who][kk];
      const tStop = stopAt(kk);
      const ang = spinAngle(t, T + RELEASE, tStop, a0, a1), ang2 = spinAngle(t + 1 / 60, T + RELEASE, tStop, a0, a1);
      const show = t < MERGE - 0.3 ? popScale(t, SPLIT_IN[1] - 0.05, { dur: 0.45 }) : 1 - A.progress(t, MERGE - 0.3, MERGE);
      const flipK = kk > 0 ? A.progress(t, T, T + 0.45, A.ease.inOut) : 1;
      const win = t >= tStop ? Math.max(0, 1 - Math.max(0, t - tStop - 1.1) / 0.4) : 0;
      w.update(t, { angle: ang, speed: Math.abs(ang2 - ang) * 60, winner: ROUNDS[kk][who].slot, win: Math.min(1, win), face: ROUNDS[kk].w, flipK, show });
    }

    // ---- transformations (k01 = how far each part has appeared)
    const appear = (t0, dur = 0.42) => A.clamp01((t - t0) / dur);
    const o = kit.ohm, r = kit.red;
    o.race.set(appear(STOP_OHM(0)), t);
    r.race.set(appear(STOP_RED(0)), t);
    o.weapon.set(appear(STOP_OHM(2)));
    r.weapon.set(appear(STOP_RED(2)));
    o.pet.set(A.progress(t, STOP_OHM(3) - 0.1, STOP_OHM(3) + 0.9, A.ease.linear), t);
    r.pet.set(appear(STOP_RED(3)), t, { howl: A.progress(t, STOP_RED(3) + 0.2, STOP_RED(3) + 0.5) * (1 - A.progress(t, STOP_RED(3) + 1.3, STOP_RED(3) + 1.7)) });
    const grow = A.ease.back(A.clamp01((t - STOP_RED(4)) / 0.6));
    red.root.scale.setScalar(1 + 0.3 * (t > STOP_RED(4) ? grow : 0));
    // powers, then the swap: orbs cross over, auras change hands
    const sw0 = STOP_OHM(4) + 0.15, sw1 = sw0 + 1.0;
    const fireOut = 1 - A.progress(t, STOP_OHM(4), STOP_OHM(4) + 0.3), arrive = A.progress(t, sw1, sw1 + 0.25);
    o.aura.update(t, { fire: appear(STOP_OHM(1), 0.3) * fireOut, water: arrive });
    r.aura.update(t, { water: appear(STOP_RED(1), 0.3) * fireOut, fire: arrive });
    const hO = F.handOf(ohm, 'L').getWorldPosition(new THREE.Vector3()), hR = F.handOf(red, 'R').getWorldPosition(new THREE.Vector3());
    const sp = A.clamp01((t - sw0) / (sw1 - sw0));
    S.orbFire.set(t > sw0 && t < sw1 ? sp : 0, hO, hR, 6); S.orbWater.set(t > sw0 && t < sw1 ? sp : 0, hR, hO, 6);

    // flashes: most recent event per fighter
    const evO = [...ROUNDS.map((_, i) => [STOP_OHM(i), [0xb36bff, 0xff7a2a, 0xffe14a, 0xffa030, 0xffffff][i]]), [sw1, 0x3aa8ff]].filter(([e]) => e <= t).pop();
    const evR = [...ROUNDS.map((_, i) => [STOP_RED(i), [0x3ae0ff, 0x3aa8ff, 0xff3a3a, 0x9ad0ff, 0xff4a4a][i]]), [sw1, 0xff7a2a]].filter(([e]) => e <= t).pop();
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
        sh += shake(s0);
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
    const redScaleK = red.root.scale.x;
    half(camO, S.camOBase, STOP_OHM, 1);
    half(camR, S.camRBase, STOP_RED, 1, redScaleK);
    // during the swap, both halves follow the orbs a little (look toward the other fighter)
    // intro / ending: one full-frame camera over Ohm's shoulder toward Red
    if (!split) {
      const intro = t < SPLIT_IN[0];
      const a = intro ? { pos: [-5.5, 12.5, O.z + 17], look: [1.2, 2.6, -4], fov: 40 } : { pos: [-9.5, 17, O.z + 24], look: [0.6, 2.6, -5], fov: 40 };
      const b = intro ? { pos: [-4.6, 11.2, O.z + 14.5], look: [1.1, 2.9, -4], fov: 38 } : { pos: [-8.0, 15, O.z + 20.5], look: [0.5, 3.0, -5], fov: 37 };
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
    // intro title
    H.title.set({ scale: popScale(t, 0.35, { tOut: 2.2 }), opacity: t < 2.45 ? 1 : 0 });
    H.sub.set({ scale: popScale(t, 0.85, { tOut: 2.2 }), opacity: t < 2.45 ? 1 : 0 });
    // round banners replace the VS badge for a moment
    let bannerOn = 0;
    H.banners.forEach((b, i) => { const T = ROUND_START[i]; const s = popScale(t, T, { tOut: T + 1.25 }); bannerOn = Math.max(bannerOn, s); b.set({ scale: inSplit ? s : 0, opacity: inSplit ? 1 : 0 }); });
    H.vs.set({ scale: inSplit ? popScale(t, SPLIT_IN[1], { dur: 0.4 }) * (1 - Math.min(1, bannerOn)) : 0, opacity: inSplit ? 1 : 0 });
    H.tagR.set({ scale: inSplit ? popScale(t, SPLIT_IN[1] + 0.1) : 0, opacity: inSplit ? 1 : 0 });
    H.tagO.set({ scale: inSplit ? popScale(t, SPLIT_IN[1] + 0.15) : 0, opacity: inSplit ? 1 : 0 });
    // results: big label pops over the half, then flies into the build list at the outer edge of that half
    for (const who of ['ohm', 'red']) {
      const stopAt = who === 'ohm' ? STOP_OHM : STOP_RED;
      H.results[who].forEach(({ label, chip }, i) => {
        const s0 = stopAt(i), fly = A.progress(t, s0 + 1.0, s0 + 1.35, A.ease.inOut);
        const from = who === 'ohm' ? [540, 760] : [540, 1690];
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
