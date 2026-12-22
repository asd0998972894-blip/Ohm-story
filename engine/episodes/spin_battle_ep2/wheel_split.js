// Spin Battle EP2, part 1: the wheel round, split screen (top = Red, bottom = the viewer สปาย).
// 5 weighted wheels (rules v2). Where every wheel stops comes from the real roll (./roll.js), nothing is picked here.
// The moment a wheel stops, that fighter transforms on the spot. Wheel 5: Red spins first; สปาย has no rare yet, so
// his wheel flips to the "guarantee" face (rare and legendary slots only) and spins on its own.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { spinAngle } from '../../lib/wheel.js';
import { createWheelV2, stopAngleV2 } from '../../lib/wheel_v2.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import { subCues } from './vo_cues.js';
import { SPY, RED, FACES, WHEELS_V2, TIERS, isRare } from './roll.js';

// ---------------- timing (each stop lands on the reveal word of the narration) ----------------
export const ROUND_START = [4.75, 10.55, 18.55, 25.35, 30.75];
export const STOP_RED = [7.25, 12.92, 21.14, 27.62, 34.12];
export const STOP_SPY = [9.23, 14.48, 22.78, 29.65, 39.29];
export const RELEASE = 0.6;                                    // wheel let go (after the arm swipe)
export const GUARANTEE = 37.0, SPY5_RELEASE = 37.55;           // "การันตี!" -> face flips -> สปาย spins alone
export const MERGE = 40.3, FIGHT_T = 41.0, DURATION = 42.2;
export const SPLIT_IN = [3.55, 3.95];
const CUT_RED = 1.42, CUT_WIDE = 2.5;                          // intro cuts: สปาย -> เรด -> both

const S0 = new THREE.Vector3(0, ARENA_TOP, 9), R0 = new THREE.Vector3(0, ARENA_TOP, -9);
const pickOf = (k, who) => (who === 'spy' ? SPY : RED).picks[k];
const slotOf = (k, who) => pickOf(k, who).slot;
const faceOf = (k, who) => (k === 4 && who === 'spy' ? 5 : k); // face 5 = guarantee wheel
const slotIndex = (k, who) => FACES[faceOf(k, who)].slots.findIndex((s) => s.label === slotOf(k, who).label);

// ---------------- poses ----------------
const P = {
  reachL: { torso: [0, 0.45, 0], head: [0, 0.35, 0], shoulderL: [-1.5, 0, 0.75], elbowL: [-0.25, 0, 0], shoulderR: [0, 0, -0.1] },
  swipeL: { torso: [0.05, -0.15, 0], head: [0, 0.3, 0], shoulderL: [0.35, 0, 0.35], elbowL: [-0.1, 0, 0], shoulderR: [-0.2, 0, -0.15] },
  reachR: { torso: [0, -0.45, 0], head: [0, -0.35, 0], shoulderR: [-1.5, 0, -0.75], elbowR: [-0.25, 0, 0], shoulderL: [0, 0, 0.1] },
  swipeR: { torso: [0.05, 0.15, 0], head: [0, -0.3, 0], shoulderR: [0.35, 0, -0.35], elbowR: [-0.1, 0, 0], shoulderL: [-0.2, 0, 0.15] },
  taunt: { shoulderR: [-1.5, 0, -0.1], elbowR: [-0.05, 0, 0], head: [0, -0.1, 0], torso: [0, -0.15, 0], shoulderL: [-0.2, 0, 0.3], elbowL: [-0.5, 0, 0] },
  point: { shoulderR: [-1.52, 0, 0.05], elbowR: [-0.02, 0, 0], head: [-0.05, 0, 0], torso: [0.03, 0.18, 0], shoulderL: [0.1, 0, 0.25], elbowL: [-0.6, 0, 0] },
  handsUp: { shoulderL: [-1.35, 0, 0.25], elbowL: [-0.7, 0, 0], shoulderR: [-1.35, 0, -0.25], elbowR: [-0.7, 0, 0], head: [0.3, 0, 0], torso: [0.05, 0, 0] },
  howl: { head: [-0.6, 0, 0], torso: [-0.2, 0, 0], shoulderL: [0.35, 0, 0.75], elbowL: [-0.7, 0, 0], shoulderR: [0.35, 0, -0.75], elbowR: [-0.7, 0, 0], hipsY: -0.05 },
  capeOpen: { head: [-0.15, 0, 0], torso: [-0.1, 0, 0], shoulderL: [-0.35, 0, 1.45], elbowL: [-0.25, 0, 0], shoulderR: [-0.35, 0, -1.45], elbowR: [-0.25, 0, 0] },
  shieldLook: { shoulderL: [-0.75, -0.35, 0.15], elbowL: [-1.15, 0, 0], head: [0.3, 0.2, 0], torso: [0.05, 0.1, 0], shoulderR: [0.05, 0, -0.15] },
  shieldGuard: { shoulderL: [-0.55, 0, 0.2], elbowL: [-1.05, 0, 0], shoulderR: [-0.3, 0, -0.3], elbowR: [-0.7, 0, 0], torso: [0.04, -0.1, 0] },
  swordUp: { shoulderR: [-1.5, 0, -0.25], elbowR: [-0.15, 0, 0], head: [-0.25, 0, 0], torso: [-0.05, 0.12, 0], shoulderL: [0.05, 0, 0.3], elbowL: [-0.5, 0, 0] },
  swordRest: { shoulderR: [-0.75, 0, -0.35], elbowR: [-1.0, 0, 0], shoulderL: [0, 0, 0.18], elbowL: [-0.3, 0, 0], torso: [0, -0.08, 0] },
  petLook: { shoulderR: [-0.7, 0, -0.45], elbowR: [-1.0, 0, 0], head: [0.25, -0.5, 0], torso: [0.05, -0.2, 0], shoulderL: [0, 0, 0.15] },
  birdLook: { shoulderL: [-0.5, 0, 0.9], elbowL: [-0.9, 0, 0], head: [-0.4, 0.55, 0], torso: [-0.05, 0.2, 0], shoulderR: [0, 0, -0.12] },
  fistSlam: { shoulderR: [-1.2, 0.25, -0.05], elbowR: [-1.2, 0, 0], shoulderL: [-0.6, 0, 0.2], elbowL: [-1.05, 0, 0], torso: [0.12, 0, 0], head: [-0.1, 0, 0] },
};

function poseTracks() {
  const spy = [[0, 'relaxed'], [0.25, 'relaxed'], [0.55, P.point], [1.3, P.point], [2.5, 'fightReady'], [3.6, 'relaxed']];
  const red = [[0, 'armsCrossed'], [1.7, 'armsCrossed'], [2.0, P.taunt], [3.0, P.taunt], [3.6, 'relaxed']];
  const after = { spy: [P.howl, P.handsUp, P.swordUp, P.petLook, 'victory'], red: [P.capeOpen, P.handsUp, P.shieldLook, P.birdLook, P.fistSlam] };
  const rest = { spy: ['relaxed', 'fightReady', P.swordRest, P.swordRest, P.swordUp], red: ['armsCrossed', 'shocked', P.shieldLook, P.shieldGuard, P.shieldGuard] };
  for (let k = 0; k < 5; k++) {
    const T = ROUND_START[k], pS = k ? rest.spy[k - 1] : 'relaxed', pR = k ? rest.red[k - 1] : 'relaxed';
    const spin = k === 4 ? SPY5_RELEASE : T + RELEASE;
    if (k === 4) spy.push([T + 0.1, pS], [STOP_RED[4] + 0.6, pS], [STOP_RED[4] + 1.2, 'thinking'], [GUARANTEE - 0.05, 'thinking'], [GUARANTEE + 0.2, 'shocked']);
    spy.push([spin - 0.3, k === 4 ? 'shocked' : pS], [spin - 0.1, P.reachL], [spin + 0.08, P.swipeL], [spin + 0.45, k >= 3 ? P.swordRest : 'relaxed']);
    red.push([T + 0.05, pR], [T + 0.3, P.reachR], [T + 0.48, P.reachR], [T + RELEASE + 0.05, P.swipeR], [T + 1.0, k >= 3 ? P.shieldGuard : 'relaxed']);
    const ss = STOP_SPY[k], sr = STOP_RED[k], last = (a) => a[a.length - 1][1];
    spy.push([ss - 0.05, last(spy)], [ss + 0.25, after.spy[k]], [ss + 0.85, after.spy[k]], [ss + 1.15, rest.spy[k]]);
    red.push([sr - 0.05, last(red)], [sr + 0.25, after.red[k]], [sr + 0.95, after.red[k]]);
    if (k === 1) red.push([sr + 1.2, 'relaxed'], [15.7, 'relaxed'], [16.6, 'shocked'], [18.2, 'shocked']);   // "wait... lightning shocks water"
    else red.push([sr + 1.25, rest.red[k]]);
  }
  spy.push([MERGE + 0.25, 'fightReady']); red.push([MERGE + 0.25, 'fightReady']);
  const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
  return { spy: clean(spy), red: clean(red) };
}

function exprSpy(t) {
  if (t < 4.7) return 'determined';
  if (t < STOP_SPY[0]) return t > STOP_RED[0] ? 'surprised' : 'neutral';          // Red got a rare
  if (t < STOP_SPY[1]) return 'happy';
  if (t < 18.4) return 'smirk';
  if (t < STOP_RED[2] + 0.2) return 'determined';
  if (t < 25.3) return 'happy';                                                   // laughs at the shield
  if (t < STOP_SPY[3]) return 'determined';
  if (t < STOP_RED[4] + 0.5) return 'happy';
  if (t < GUARANTEE) return 'sad';
  if (t < STOP_SPY[4]) return 'surprised';
  return t < MERGE ? 'happy' : 'determined';
}
function exprRed(t) {
  if (t < STOP_RED[0]) return 'smirk';
  if (t < STOP_RED[1]) return 'happy';
  if (t < 15.9) return 'smirk';
  if (t < 18.5) return 'scared';                                                  // lightning vs water
  if (t < STOP_RED[2]) return 'angry';
  if (t < 25.3) return 'sad';                                                     // ...a shield?
  if (t < STOP_RED[3]) return 'angry';
  if (t < GUARANTEE) return 'smirk';
  return t < STOP_SPY[4] ? 'surprised' : 'angry';
}

export default {
  duration: DURATION, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene);
    lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-9, 15, -12);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 2.0; lights.rim.position.set(10, 11, 14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.1;
    lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.6;
    stage.renderer.toneMappingExposure = 1.1;

    const spy = createViewer({ name: '@สปาย', accent: VIEWER_ACCENTS.yellow }); spy.root.position.copy(S0); spy.root.rotation.y = Math.PI; scene.add(spy.root);
    const red = createRival(); red.root.position.copy(R0); scene.add(red.root);

    const camS = new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600), camR = new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600);
    const wS = createWheelV2({ faces: FACES, radius: 2.45, standHeight: 3.75 }), wR = createWheelV2({ faces: FACES, radius: 2.45, standHeight: 3.75 });
    wS.root.position.set(S0.x - 4.9, ARENA_TOP, S0.z - 0.8); scene.add(wS.root);
    wR.root.position.set(R0.x - 4.9, ARENA_TOP, R0.z + 0.8); scene.add(wR.root);
    const camSBase = { pos: [S0.x - 0.9, 4.7, S0.z - 15.4], look: [S0.x - 2.45, 4.0, S0.z - 0.4], fov: 44 };
    const camRBase = { pos: [R0.x - 3.9, 4.7, R0.z + 15.4], look: [R0.x - 2.45, 3.6, R0.z + 0.4], fov: 44 };
    wS.root.rotation.y = Math.atan2(camSBase.pos[0] - wS.root.position.x, camSBase.pos[2] - wS.root.position.z);
    wR.root.rotation.y = Math.atan2(camRBase.pos[0] - wR.root.position.x, camRBase.pos[2] - wR.root.position.z);

    // spin angles: every stop is the real random number of the roll
    const spins = { spy: [], red: [] };
    for (const who of ['spy', 'red']) { let a = 0; for (let k = 0; k < 5; k++) { const a1 = stopAngleV2(a, pickOf(k, who).r, { turns: who === 'spy' && k < 4 ? 5 : 4 }); spins[who].push([a, a1]); a = a1; } }

    const kit = {
      spy: { race: F.werewolfKit(spy), weapon: F.swordKit(spy, 'R'), pet: F.wolfKit(spy, { side: -1, pos: [-2.5, 0, 0.6] }), aura: F.createAura(scene, spy, { seed: 4 }), burst: F.createBurst(scene, { seed: 3 }) },
      red: { race: F.vampireKit(red), weapon: F.shieldKit(red, 'L'), pet: F.eagleKit(red, { side: 1 }), aura: F.createAura(scene, red, { seed: 8 }), burst: F.createBurst(scene, { seed: 5 }) },
    };
    const bolts = [0, 1, 2].map((i) => F.createBolt(scene, { seed: i + 1 }));
    const orb = F.glowSprite(0xffe27a, 1); orb.visible = false; scene.add(orb);

    // ---------------- HUD
    const hud = createHud(1080, 1920);
    const band = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0.95, z: 0 });
    const line = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1 });
    const vs = hud.add(textCanvas('VS', { size: 92, color: '#ffffff', stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { x: 540, y: 960, z: 3 });
    const ban = (s, o = {}) => hud.add(textCanvas(s, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30, ...o }), { x: 540, y: 960, z: 4, opacity: 0 });
    const banners = WHEELS_V2.map((w, k) => ban(`วงที่ ${k + 1}/5 · ${w.title}`));
    const pity = ban('การันตี! เหลือแค่แรร์กับตำนาน', { size: 58, color: '#ffffff', stroke: '#2a0050', bg: 'rgba(90,30,180,0.96)' });
    const tag = (s, bg, border, y) => hud.add(textCanvas(s, { size: 54, color: '#fff', stroke: '#14101f', strokeWidth: 8, bg, border, pad: 18, radius: 22, borderWidth: 4 }), { x: 118, y, z: 2 });
    const tagR = tag('เรด', '#b3202a', '#ffffff', 1030), tagS = tag('สปาย', '#2a2410', '#ffd23a', 890);
    const col = (s) => ({ C: '#ffffff', U: '#8dffa8', R: '#d9b0ff', L: '#ffd84a' }[s.tier]);
    const labelCanvas = (s) => textCanvas(`${s.icon} ${s.label}!`, { size: s.label.length > 11 ? 84 : 96, color: col(s), stroke: '#140a00', strokeWidth: 14 });
    const oddsCanvas = (s, pit) => textCanvas(pit ? `${TIERS[s.tier].name} · การันตี` : `${TIERS[s.tier].name} · โอกาส ${s.weight}%`, { size: 44, color: '#ffffff', stroke: null, strokeWidth: 0, bg: TIERS[s.tier].color, border: '#ffffff', borderWidth: 4, pad: 14, radius: 24, shadow: false });
    const chipCanvas = (s) => textCanvas(`${s.icon} ${s.label}`, { size: 38, color: col(s), stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.78)', border: TIERS[s.tier].color, borderWidth: 4, pad: 14, radius: 22, shadow: false });
    const results = {};
    for (const who of ['spy', 'red']) results[who] = [0, 1, 2, 3, 4].map((k) => { const s = slotOf(k, who); return { label: hud.add(labelCanvas(s), { z: 6, opacity: 0 }), odds: hud.add(oddsCanvas(s, k === 4 && who === 'spy'), { z: 6, opacity: 0 }), chip: hud.add(chipCanvas(s), { z: 5, opacity: 0 }) }; });
    const big = (s, o, at) => hud.add(textCanvas(s, { stroke: '#140a00', strokeWidth: 18, ...o }), { z: 6, opacity: 0, ...at });
    const nameS = big('สปาย', { size: 190, color: '#ffd84a' }, { x: 540, y: 520 }), nameR = big('เรด', { size: 200, color: '#ff5a4a', stroke: '#ffffff', strokeWidth: 20 }, { x: 540, y: 520 });
    const cardS = big('คนดูในคอมเมนต์', { size: 62, color: '#ffffff', strokeWidth: 12 }, { x: 540, y: 655 });
    const title = big('สปาย  VS  เรด', { size: 126, color: '#ffffff' }, { x: 540, y: 1590 }), sub = big('สุ่ม 5 วง แล้วสู้!', { size: 76, color: '#ffe27a', strokeWidth: 13 }, { x: 540, y: 1450 });
    const fight = hud.add(textCanvas('สู้!', { size: 230, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 26 }), { x: 540, y: 1640, z: 7, opacity: 0 });

    const vTop = { camera: camR, rect: [0, 0.5, 1, 0.5] }, vBot = { camera: camS, rect: [0, 0, 1, 0.5] };
    setViews(stage, [vTop, vBot, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, spy, red, camS, camR, wS, wR, camSBase, camRBase, spins, kit, bolts, orb, vTop, vBot, tracks: poseTracks(),
      hud: { band, line, vs, banners, pity, tagR, tagS, results, nameS, nameR, cardS, title, sub, fight, subs: createSubs(hud, subCues('wheel_split')) } };
  },

  update(t, { actions: A }, S) {
    const { arena, spy, red, camS, camR, wS, wR, kit, vTop, vBot, hud: H } = S;
    const prog = (a, b, e) => A.progress(t, a, b, e);
    arena.update(t);
    let k = -1; for (let i = 0; i < 5; i++) if (t >= ROUND_START[i]) k = i;

    // ---- wheels
    for (const [who, w, stops] of [['spy', wS, STOP_SPY], ['red', wR, STOP_RED]]) {
      const kk = Math.max(0, k), T = ROUND_START[kk], [a0, a1] = S.spins[who][kk], solo = who === 'spy' && kk === 4;
      const rel = solo ? SPY5_RELEASE : T + RELEASE, tStop = stops[kk];
      const ang = spinAngle(t, rel, tStop, a0, a1), ang2 = spinAngle(t + 1 / 60, rel, tStop, a0, a1);
      const show = t < MERGE - 0.3 ? popScale(t, SPLIT_IN[1] - 0.05, { dur: 0.45 }) : 1 - prog(MERGE - 0.3, MERGE);
      let flipK = kk > 0 ? prog(T, T + 0.45) : 1, face = kk;
      if (solo && t >= GUARANTEE) { flipK = prog(GUARANTEE, GUARANTEE + 0.45); face = 5; }
      const win = t >= tStop ? Math.max(0, 1 - Math.max(0, t - tStop - 1.2) / 0.4) : 0;
      const alarm = solo && t > GUARANTEE && t < tStop ? 1 : 0;
      w.update(t, { angle: ang, speed: Math.abs(ang2 - ang) * 60, winner: t >= tStop ? slotIndex(kk, who) : -1, win: Math.min(1, win), face, flipK, show, alarm });
    }

    // ---- transformations
    const appear = (t0, dur = 0.42) => A.clamp01((t - t0) / dur), s = kit.spy, r = kit.red;
    s.race.set(appear(STOP_SPY[0]), t); r.race.set(appear(STOP_RED[0], 0.5), t, { wind: Math.max(0, 1 - Math.abs(t - STOP_RED[0] - 0.5) / 0.6) * 0.5, batsK: t < STOP_RED[0] ? 0 : prog(STOP_RED[0], STOP_RED[0] + 0.5) * (1 - prog(STOP_RED[0] + 1.6, STOP_RED[0] + 2.2)) });
    s.weapon.set(appear(STOP_SPY[2]), { charge: Math.max(0, 1 - Math.max(0, t - STOP_SPY[2]) / 0.8) * (t > STOP_SPY[2] ? 1 : 0) + prog(STOP_SPY[4], STOP_SPY[4] + 0.3) * 0.6 });
    r.weapon.set(appear(STOP_RED[2]), { hit: t > STOP_RED[2] ? Math.max(0, 1 - (t - STOP_RED[2]) / 0.4) : 0 });
    s.pet.set(appear(STOP_SPY[3]), t, { howl: prog(STOP_SPY[3] + 0.2, STOP_SPY[3] + 0.5) * (1 - prog(STOP_SPY[3] + 1.1, STOP_SPY[3] + 1.4)) });
    r.pet.set(prog(STOP_RED[3] - 0.1, STOP_RED[3] + 0.8, A.ease.linear), t);
    s.aura.update(t, { lightning: appear(STOP_SPY[1], 0.3) * (1 + 0.5 * prog(STOP_SPY[4], STOP_SPY[4] + 0.3)) });
    r.aura.update(t, { water: appear(STOP_RED[1], 0.3) });
    if (spy.tag) { spy.tag.position.y = A.lerp(7.1, 8.0, appear(STOP_SPY[0], 0.3)); spy.tag.visible = t > CUT_RED; }      // close-up: the big name title is enough
    // bolts: one strikes สปาย when he gets lightning; three when he gets the bomb
    const hit = (t0, dur) => (t > t0 && t < t0 + dur ? 1 - (t - t0) / dur * 0.6 : 0);
    const top = S0.clone().setY(5.5);
    S.bolts.forEach((b, i) => {
      const kB = i === 0 ? Math.max(hit(STOP_SPY[1], 0.5), hit(STOP_SPY[4], 0.7)) : hit(STOP_SPY[4], 0.7);
      b.update(t, new THREE.Vector3((i - 1) * 3 - 1, 17, 11 + i), top, kB, { w: 1.1 });
    });
    const ork = t > STOP_SPY[4] ? prog(STOP_SPY[4], STOP_SPY[4] + 0.35, A.ease.back) * (1 - prog(MERGE, MERGE + 0.4)) : 0;
    S.orb.visible = ork > 0.01; if (S.orb.visible) { S.orb.position.set(S0.x, ARENA_TOP + 9.6, S0.z - 0.4); S.orb.scale.setScalar(ork * (3.4 + Math.sin(t * 30) * 0.4)); }

    const evS = STOP_SPY.map((e, i) => [e, [0xb8c4e0, 0xffe04a, 0xffffff, 0x9ad0ff, 0xc07aff][i]]).filter(([e]) => e <= t).pop();
    const evR = STOP_RED.map((e, i) => [e, [0xff2a3a, 0x3aa8ff, 0xffffff, 0xffc060, 0xff7a2a][i]]).filter(([e]) => e <= t).pop();
    s.burst.update(t, evS ? evS[0] : null, spy.root.position, evS ? evS[1] : 0xffffff);
    r.burst.update(t, evR ? evR[0] : null, red.root.position, evR ? evR[1] : 0xffffff);

    // ---- bodies
    const hop = (t0) => (t > t0 && t < t0 + 0.35 ? Math.sin(Math.PI * (t - t0) / 0.35) * 0.35 : 0);
    spy.setPose(A.addPose(A.addPose(A.poseAt(S.tracks.spy, t), A.idle(t)), { hipsY: STOP_SPY.reduce((v, x) => v + hop(x), 0) + hop(0.5) * 0.6 }));
    red.setPose(A.addPose(A.addPose(A.poseAt(S.tracks.red, t), A.idle(t + 1.3)), { hipsY: STOP_RED.reduce((v, x) => v + hop(x), 0) }));
    spy.setExpression(exprSpy(t), A.isBlinking(t, 0)); red.setExpression(exprRed(t), A.isBlinking(t, 2));

    // ---- cameras of the two halves: slow drift + push toward the fighter at each stop
    const shake = (t0, amp = 0.18) => (t > t0 && t < t0 + 0.5 ? amp * (1 - (t - t0) / 0.5) : 0);
    const half = (cam, base, stops) => {
      let push = 0, sh = 0;
      for (const s0 of stops) { push = Math.max(push, prog(s0, s0 + 0.35, A.ease.out) * (1 - prog(s0 + 1.2, s0 + 1.9))); sh += shake(s0); }
      const dz = base.pos[2] > base.look[2] ? -1 : 1;
      cam.position.set(base.pos[0] + Math.sin(t * 0.35) * 0.6 + push + Math.sin(t * 61) * sh, base.pos[1] + push * 0.3 + Math.cos(t * 53) * sh, base.pos[2] + dz * push * 2.4);
      cam.fov = base.fov - push * 3; cam.updateProjectionMatrix();
      cam.lookAt(base.look[0] + push * 1.1, base.look[1] + push * 0.7, base.look[2]); cam.rotation.z += Math.sin(t * 1.3) * 0.003;
    };
    half(camS, S.camSBase, STOP_SPY); half(camR, S.camRBase, STOP_RED);
    // full-frame moments: intro (สปาย -> เรด -> both) and the ending
    const full = (a, b, p) => { const L = (x, y) => x.map((v, i) => A.lerp(v, y[i], p)); camS.position.set(...L(a.pos, b.pos)); camS.fov = A.lerp(a.fov, b.fov, p); camS.updateProjectionMatrix(); camS.lookAt(...L(a.look, b.look)); };
    if (t < CUT_RED) full({ pos: [-3.4, 2.0, -0.6], look: [0.1, 4.2, 9], fov: 48 }, { pos: [-2.2, 2.6, 1.2], look: [0.1, 4.6, 9], fov: 44 }, prog(0, CUT_RED, A.ease.out));
    else if (t < CUT_WIDE) full({ pos: [3.4, 1.8, 0.8], look: [0, 4.2, -9], fov: 48 }, { pos: [2.4, 2.4, -0.8], look: [0, 4.6, -9], fov: 44 }, prog(CUT_RED, CUT_WIDE, A.ease.out));
    else if (t < SPLIT_IN[0]) full({ pos: [-5.5, 12.5, 26], look: [1.2, 2.6, -4], fov: 40 }, { pos: [-4.6, 11.2, 23.5], look: [1.1, 2.9, -4], fov: 38 }, prog(CUT_WIDE, SPLIT_IN[0], A.ease.linear));
    else if (t >= MERGE) {
      full({ pos: [-9.0, 13, 31], look: [0.6, 3.4, -3], fov: 42 }, { pos: [-6.6, 8.5, 26], look: [0.5, 4.0, -3], fov: 40 }, prog(MERGE, DURATION, A.ease.out));
      const sh = shake(FIGHT_T, 0.3); camS.position.x += Math.sin(t * 61) * sh; camS.position.y += Math.cos(t * 53) * sh;
    }

    // ---- split layout
    const sIn = prog(SPLIT_IN[0], SPLIT_IN[1]);
    if (t < MERGE) { vTop.visible = t >= SPLIT_IN[0]; vTop.rect = [0, A.lerp(1, 0.5, sIn), 1, 0.5]; vBot.rect = [0, 0, 1, A.lerp(1, 0.5, sIn)]; }
    else { vTop.visible = false; vBot.rect = [0, 0, 1, 1]; }

    // ---- HUD
    const inSplit = t >= SPLIT_IN[1] - 0.05 && t < MERGE, on1 = inSplit ? 1 : 0;
    H.band.set({ opacity: 0.95 * on1, sx: A.lerp(0.01, 1, sIn) }); H.line.set({ opacity: on1, sx: A.lerp(0.01, 1, sIn) });
    H.nameS.set({ scale: popScale(t, 0.3), opacity: t < CUT_RED ? 1 : 0, rot: -0.04 }); H.cardS.set({ scale: popScale(t, 0.5), opacity: t < CUT_RED ? 1 : 0, rot: -0.04 });
    H.nameR.set({ scale: popScale(t, CUT_RED + 0.25), opacity: t >= CUT_RED && t < CUT_WIDE ? 1 : 0, rot: 0.04 });
    const io = t >= CUT_WIDE && t < SPLIT_IN[0] ? 1 : 0;
    H.title.set({ scale: popScale(t, CUT_WIDE + 0.05), opacity: io }); H.sub.set({ scale: popScale(t, CUT_WIDE + 0.35), opacity: io });
    let ban = 0;
    H.banners.forEach((b, i) => { const T = ROUND_START[i], v = popScale(t, T, { tOut: T + 1.35 }); ban = Math.max(ban, v); b.set({ scale: inSplit ? v : 0, opacity: on1 }); });
    const pv = popScale(t, GUARANTEE, { tOut: STOP_SPY[4] - 0.3 }); ban = Math.max(ban, pv);
    H.pity.set({ scale: pv * (1 + Math.sin(t * 16) * 0.02), opacity: on1 });
    H.vs.set({ scale: inSplit ? popScale(t, SPLIT_IN[1], { dur: 0.4 }) * (1 - Math.min(1, ban)) : 0, opacity: on1 });
    H.tagR.set({ scale: inSplit ? popScale(t, SPLIT_IN[1] + 0.1) : 0, opacity: on1 }); H.tagS.set({ scale: inSplit ? popScale(t, SPLIT_IN[1] + 0.15) : 0, opacity: on1 });
    for (const who of ['spy', 'red']) {
      const stops = who === 'spy' ? STOP_SPY : STOP_RED;
      H.results[who].forEach(({ label, odds, chip }, i) => {
        const s0 = stops[i], fly = prog(s0 + 1.05, s0 + 1.4), on = inSplit && t >= s0;
        const from = who === 'spy' ? [540, 405] : [540, 1300], to = who === 'spy' ? [118 + i * 211, 62] : [118 + i * 211, 1858];
        const fit = Math.min(1, 1000 / label.canvas.width);
        label.set({ x: A.lerp(from[0], to[0], fly), y: A.lerp(from[1], to[1], fly), scale: (on ? popScale(t, s0, { dur: 0.3 }) : 0) * fit * A.lerp(1, 0.35, fly), opacity: on && fly < 1 ? 1 : 0, rot: Math.sin(t * 9) * 0.02 * (1 - fly) });
        odds.set({ x: from[0], y: from[1] - 96, scale: on ? popScale(t, s0 + 0.15, { dur: 0.25, tOut: s0 + 1.0, outDur: 0.12 }) : 0, opacity: on ? 1 : 0 });
        chip.set({ x: to[0], y: to[1], scale: on && fly >= 1 ? Math.min(1, 204 / chip.canvas.width) : 0, opacity: on && fly >= 1 ? 1 : 0 });
      });
    }
    H.fight.set({ scale: popScale(t, FIGHT_T, { dur: 0.4 }), opacity: t > FIGHT_T - 0.1 ? 1 : 0, rot: -0.06 });
    H.subs(t);
  },
};
