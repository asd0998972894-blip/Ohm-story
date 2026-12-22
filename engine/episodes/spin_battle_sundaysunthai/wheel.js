// Part 1: five gacha wheels, split screen (top = Red, bottom = the viewer). Based on spin_battle_ep1/wheel_split.js,
// with the v2 weighted wheels (slices as wide as the real odds) and the real roll. Ohm hosts from the side of the ring.
import * as THREE from 'three';
import { createWheel, spinAngle, stopAngleWeighted } from '../../lib/wheel.js';
import { WHEELS_V2, isRare } from '../../lib/gacha.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as G from '../../lib/forms_v2.js';
import { WHEEL as W, CUES } from './timeline.js';
import { makeViewer, makeRed, arenaLights, NAME, VSCALE, HOLD } from './cast.js';

// real results (roll.json): slot label per wheel. Wheel 5 is the "guarantee" wheel: rare + legendary slots only.
const FACES = [...WHEELS_V2.map((w) => ({ ...w, weighted: true })).slice(0, 4), { ...WHEELS_V2[4], weighted: true, slots: WHEELS_V2[4].slots.filter(isRare) }];
const PICK = { red: ['มนุษย์', 'น้ำ', 'โล่', 'กบ', 'ระเบิดพลัง'], view: ['ก็อบลิน', 'น้ำ', 'ธนู', 'ไก่', 'ระเบิดพลัง'] };
const LAND = { red: [0.3, -0.4, 0.5, -0.2, 0.5], view: [-0.6, 0.6, -0.5, 0.75, -0.7] };
const idx = (k, who) => FACES[k].slots.findIndex((s) => s.label === PICK[who][k]);
const slotOf = (k, who) => FACES[k].slots[idx(k, who)];
const V0 = new THREE.Vector3(0, ARENA_TOP, 9), R0 = new THREE.Vector3(0, ARENA_TOP, -9), OHM = new THREE.Vector3(4.6, ARENA_TOP, 0);
const TIERC = { C: '#ffffff', U: '#8dffa8', R: '#d9a8ff', L: '#ffd84a' }, TIERB = { C: 'rgba(255,255,255,0.5)', U: '#3fae5a', R: '#a35cff', L: '#ffc94a' };
const STOP = { red: W.stopRed, view: W.stopView };

const P = {
  reachL: { torso: [0, 0.45, 0], head: [0, 0.35, 0], shoulderL: [-1.5, 0, 0.75], elbowL: [-0.25, 0, 0], shoulderR: [0, 0, -0.1] },
  swipeL: { torso: [0.05, -0.15, 0], head: [0, 0.3, 0], shoulderL: [0.35, 0, 0.35], elbowL: [-0.1, 0, 0], shoulderR: [-0.2, 0, -0.15] },
  reachR: { torso: [0, -0.45, 0], head: [0, -0.35, 0], shoulderR: [-1.5, 0, -0.75], elbowR: [-0.25, 0, 0], shoulderL: [0, 0, 0.1] },
  swipeR: { torso: [0.05, 0.15, 0], head: [0, -0.3, 0], shoulderR: [0.35, 0, -0.35], elbowR: [-0.1, 0, 0], shoulderL: [-0.2, 0, 0.15] },
  shrug: { shoulderL: [-0.4, 0, 0.75], elbowL: [-1.5, 0, 0.3], shoulderR: [-0.4, 0, -0.75], elbowR: [-1.5, 0, -0.3], head: [0.12, 0, 0.18], torso: [0, 0, 0.03] },
  hands: { shoulderL: [-1.35, 0, 0.25], elbowL: [-0.7, 0, 0], shoulderR: [-1.35, 0, -0.25], elbowR: [-0.7, 0, 0], head: [0.25, 0, 0] },
  lookPet: { head: [0.45, 0.5, 0], torso: [0.08, 0.2, 0], ...HOLD.bow, shoulderR: [0.05, 0, -0.2] },
  lookPetR: { head: [0.35, -0.4, 0], torso: [0.05, -0.1, 0], ...HOLD.shield, shoulderR: [-0.2, 0, -0.5] },
  bowUp: { shoulderL: [-1.5, 0, 0.1], shoulderR: [-1.45, -0.35, -0.1], elbowR: [-0.9, 0, 0], head: [-0.05, 0.05, 0], torso: [0, -0.15, 0] },
  shieldUp: { shoulderL: [-1.5, 0, 0], shoulderR: [-0.2, 0, -0.6], elbowR: [-1.2, 0, 0], torso: [0.05, -0.2, 0], head: [0, 0.1, 0] },
  point: { shoulderR: [-1.5, 0, -0.1], elbowR: [-0.05, 0, 0], torso: [0, -0.15, 0], shoulderL: [-0.75, 0, 0.1], elbowL: [-0.75, 0, 0] },
  present: { shoulderL: [-0.9, 0, 1.1], elbowL: [-0.35, 0, 0], shoulderR: [-0.9, 0, -1.1], elbowR: [-0.35, 0, 0], head: [-0.05, 0, 0] },
  chop: { shoulderR: [-1.5, 0, 0], elbowR: [0, 0, 0], torso: [0.12, -0.1, 0], shoulderL: [0, 0, 0.15] }, chopUp: { shoulderR: [-3.0, 0, -0.1], shoulderL: [0, 0, 0.15], torso: [-0.05, 0, 0] },
};
function tracks() {
  const view = [[0, 'alert'], [W.tag - 0.3, 'alert'], [W.tag, 'victory'], [W.tag + 0.9, 'victory'], [W.splitIn[1], 'relaxed']];
  const red = [[0, 'armsCrossed'], [1.6, 'armsCrossed'], [2.0, P.point], [W.tag + 0.6, P.point], [W.splitIn[1], 'relaxed']];
  const re = { view: ['victory', P.hands, P.bowUp, P.lookPet, 'victory'], red: [P.shrug, P.hands, P.shieldUp, P.lookPetR, 'victory'] };
  const rest = { view: ['fightReady', 'shocked', HOLD.bow, P.lookPet, HOLD.bow], red: [P.shrug, 'fightReady', HOLD.shield, HOLD.shield, HOLD.shield] };
  for (let k = 0; k < 5; k++) for (const [who, tr, reach, swipe] of [['view', view, P.reachL, P.swipeL], ['red', red, P.reachR, P.swipeR]]) {
    const T = W.roundStart[k], s = STOP[who][k], idle = (who === 'red' && k > 2) ? HOLD.shield : (who === 'view' && k > 2) ? HOLD.bow : 'relaxed';
    tr.push([T + 0.05, tr[tr.length - 1][1]], [T + 0.3, reach], [T + 0.48, reach], [T + W.release + 0.05, swipe], [T + 1.0, idle], [s - 0.05, idle], [s + 0.25, re[who][k]], [s + 0.9, re[who][k]], [s + 1.2, rest[who][k]]);
  }
  view.push([W.react, HOLD.bow], [W.react + 0.4, 'shocked'], [W.merge, 'shocked'], [W.merge + 0.5, HOLD.bow]);
  red.push([W.react, HOLD.shield], [W.react + 0.4, P.shieldUp], [W.merge + 0.5, HOLD.shield]);
  const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
  return { view: clean(view), red: clean(red), ohm: [[0, P.present], [2.2, P.present], [2.6, 'pointFwd'], [W.tag + 1, 'pointFwd'], [W.splitIn[1], 'relaxed'], [W.fight - 0.6, 'relaxed'], [W.fight - 0.15, P.chopUp], [W.fight + 0.1, P.chop]] };
}
const exprs = {
  view: [[0, 'determined'], [W.tag, 'happy'], [W.splitIn[1], 'neutral'], [W.stopView[0], 'surprised'], [W.stopView[0] + 0.8, 'happy'], [W.stopView[1], 'surprised'], [W.stopView[1] + 1.3, 'determined'], [W.stopView[2], 'happy'], [W.stopView[3], 'surprised'], [W.stopView[3] + 0.8, 'sad'], [W.stopView[4] - 0.9, 'determined'], [W.stopView[4], 'happy'], [W.react, 'surprised'], [W.merge, 'determined']],
  red: [[0, 'smirk'], [W.stopRed[0], 'surprised'], [W.stopRed[0] + 0.7, 'sad'], [W.stopRed[1], 'smirk'], [W.stopView[1], 'surprised'], [W.stopRed[2], 'smirk'], [W.stopRed[3], 'surprised'], [W.stopView[3], 'happy'], [W.stopRed[4] - 1, 'smirk'], [W.stopRed[4], 'happy'], [W.react, 'surprised'], [W.merge, 'angry']],
};
const at = (l, t) => { let v = l[0][1]; for (const [a, b] of l) if (t >= a) v = b; return v; };

export default {
  duration: W.duration, mood: 'sunset', bloom: 0.45,
  setup({ scene, stage, createOhm, lights }) {
    const arena = createArena(scene); arenaLights(lights, stage);
    const view = makeViewer(), red = makeRed(), ohm = createOhm();
    view.root.position.copy(V0); view.root.rotation.y = Math.PI; red.root.position.copy(R0); ohm.root.position.copy(OHM); scene.add(view.root, red.root, ohm.root);
    const camV = new THREE.PerspectiveCamera(44, 1080 / 960, 0.1, 600), camR = camV.clone();
    const mk = () => createWheel({ radius: 2.15, standHeight: 3.55, faces: FACES }), wV = mk(), wR = mk();
    wV.root.position.set(-4.6, ARENA_TOP, V0.z - 0.8); wR.root.position.set(-4.6, ARENA_TOP, R0.z + 0.8); scene.add(wV.root, wR.root);
    const bV = { pos: [-0.9, 4.6, V0.z - 15.2], look: [-2.3, 3.35, V0.z - 0.4], fov: 44 }, bR = { pos: [-3.7, 4.6, R0.z + 15.2], look: [-2.3, 3.35, R0.z + 0.4], fov: 44 };
    for (const [w, b] of [[wV, bV], [wR, bR]]) w.root.rotation.y = Math.atan2(b.pos[0] - w.root.position.x, b.pos[2] - w.root.position.z);
    const spins = {}; for (const who of ['view', 'red']) { let a = 0; spins[who] = FACES.map((f, k) => { const a1 = stopAngleWeighted(a, f.slots, idx(k, who), { turns: k === 4 ? 7 : who === 'view' ? 5 : 4, land: LAND[who][k] }), r = [a, a1]; a = a1; return r; }); }
    const kit = {
      view: { race: G.goblinKit(view), weapon: G.bowKit(view), pet: G.chickenKit(view), aura: F.createAura(scene, view, { seed: 4 }), burst: F.createBurst(scene, { seed: 3 }) },
      red: { weapon: G.shieldKit(red), pet: G.frogKit(scene, red), aura: F.createAura(scene, red, { seed: 8 }), burst: F.createBurst(scene, { seed: 5 }) },
    };
    const orbs = [0, 1].map(() => { const g = F.glowSprite(0x4ab8ff, 3); scene.add(g); return g; });
    const hud = createHud(1080, 1920);
    const band = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0.95, z: 0 }), line = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1 });
    const vs = hud.add(textCanvas('VS', { size: 92, stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { z: 3 });
    const pill = (s) => textCanvas(s, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30 });
    const banners = FACES.map((f, k) => hud.add(pill(`วงที่ ${k + 1}/5 · ${f.title}`), { z: 4, opacity: 0 }));
    const pity = hud.add(textCanvas('⭐ การันตีของแรร์! ⭐', { size: 76, color: '#fff', stroke: '#3a0a6a', strokeWidth: 12, bg: 'rgba(107,47,214,0.96)', border: '#ffd34a', pad: 26, radius: 34 }), { z: 6, opacity: 0 });
    const tag = (s, bg, bd) => textCanvas(s, { size: 46, stroke: '#14101f', strokeWidth: 8, bg, border: bd, pad: 16, radius: 22, borderWidth: 4 });
    const cR = tag('เรด', '#b3202a', '#fff'), cV = tag('@' + NAME, '#1d2130', '#ffd23a');
    const tagR = hud.add(cR, { x: 24 + cR.width / 2, y: 1035, z: 2 }), tagV = hud.add(cV, { x: 24 + cV.width / 2, y: 885, z: 2 });
    const results = {}; for (const who of ['view', 'red']) results[who] = FACES.map((_, k) => { const s = slotOf(k, who); return {
      label: hud.add(textCanvas(`${s.icon} ${s.label}!`, { size: 92, color: TIERC[s.tier], stroke: s.tier === 'R' ? '#2a0a4a' : '#140a00', strokeWidth: 14 }), { z: 6, opacity: 0 }),
      chip: hud.add(textCanvas(`${s.icon} ${s.label}`, { size: 38, color: TIERC[s.tier], stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.72)', border: TIERB[s.tier], borderWidth: 4, pad: 14, radius: 22, shadow: false }), { z: 5, opacity: 0 }) }; });
    const title = hud.add(textCanvas(`${NAME}`, { size: 118, color: '#ffe14a', stroke: '#140a00', strokeWidth: 18 }), { y: 1610, z: 6, opacity: 0 });
    const title2 = hud.add(textCanvas('VS  เรด', { size: 130, color: '#ffffff', stroke: '#8a1016', strokeWidth: 18 }), { y: 1440, z: 6, opacity: 0 });
    const hook = hud.add(textCanvas('สุ่ม 5 วง แล้วสู้!', { size: 104, color: '#ffffff', stroke: '#140a00', strokeWidth: 16 }), { y: 1560, z: 6, opacity: 0 });
    const fight = hud.add(textCanvas('สู้!', { size: 230, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 26 }), { y: 1560, z: 7, opacity: 0 });
    const vTop = { camera: camR, rect: [0, 0.5, 1, 0.5] }, vBot = { camera: camV, rect: [0, 0, 1, 0.5] };
    setViews(stage, [vTop, vBot, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, view, red, ohm, camV, camR, wV, wR, bV, bR, spins, kit, orbs, vTop, vBot, tr: tracks(), H: { band, line, vs, banners, pity, tagR, tagV, results, title, title2, hook, fight, subs: createSubs(hud, CUES.wheel) } };
  },
  update(t, { actions: A }, S) {
    const { view, red, ohm, camV, camR, kit, vTop, vBot, H } = S; S.arena.update(t);
    let k = 0; for (let i = 0; i < 5; i++) if (t >= W.roundStart[i]) k = i;
    const face = t < W.splitIn[0] || t >= W.merge; view.root.position.z = face ? 3.1 : V0.z; red.root.position.z = face ? -3.1 : R0.z;
    const split = t >= W.splitIn[0] && t < W.merge, app = (t0, d = 0.42) => A.clamp01((t - t0) / d);
    for (const [who, w] of [['view', S.wV], ['red', S.wR]]) {
      const T = W.roundStart[k], [a0, a1] = S.spins[who][k], ts = STOP[who][k], ang = spinAngle(t, T + W.release, ts, a0, a1), a2 = spinAngle(t + 1 / 60, T + W.release, ts, a0, a1);
      w.update(t, { angle: ang, speed: Math.abs(a2 - ang) * 60, winner: idx(k, who), win: t >= ts ? A.clamp01(1 - (t - ts - 1.1) / 0.4) : 0, face: k, flipK: k ? A.progress(t, T, T + 0.45) : 1,
        show: t < W.merge - 0.3 ? popScale(t, W.splitIn[1] - 0.1, { dur: 0.45 }) : 1 - A.progress(t, W.merge - 0.3, W.merge) });
    }
    kit.view.race.set(app(STOP.view[0]), t); view.root.scale.setScalar(A.lerp(1, VSCALE, t > STOP.view[0] ? A.ease.back(app(STOP.view[0], 0.5)) : 0));
    kit.view.weapon.set(app(STOP.view[2]), A.progress(t, STOP.view[2] + 0.3, STOP.view[2] + 0.7) * (1 - A.progress(t, STOP.view[2] + 0.95, STOP.view[2] + 1.05)));
    kit.red.weapon.set(app(STOP.red[2]));
    kit.view.pet.set(app(STOP.view[3]), t, { flap: t > STOP.view[3] && t < STOP.view[3] + 1.2 ? 1 : 0, peck: Math.max(0, Math.sin((t - STOP.view[3] - 1.4) * 9)) * (t > STOP.view[3] + 1.4 && t < STOP.view[3] + 2.4 ? 1 : 0) });
    kit.red.pet.set(app(STOP.red[3]), t, { hop: t > STOP.red[3] + 0.4 && t < STOP.red[3] + 0.9 ? Math.sin(Math.PI * (t - STOP.red[3] - 0.4) / 0.5) : 0 });
    // the bomb power shows as a pulsing water core at the chest
    const pw = (t0) => app(t0, 0.3) * (0.75 + 0.25 * Math.sin(t * 12));
    [[view, STOP.view[4], -1], [red, STOP.red[4], 1]].forEach(([f, t0, s], i) => { const o = S.orbs[i], p = pw(t0) * (1 - app(t0 + 2.2, 0.6)); o.visible = p > 0.01; o.position.set(0, f.root.position.y + 3.4 * f.root.scale.x, f.root.position.z + s * 1.4); o.scale.setScalar(0.1 + p * 5); });
    kit.view.aura.update(t, { water: app(STOP.view[1], 0.3) * (0.6 + 0.4 * app(STOP.view[4], 0.3)) }); kit.red.aura.update(t, { water: app(STOP.red[1], 0.3) * (0.6 + 0.4 * app(STOP.red[4], 0.3)) });
    const col = { view: [0x7ae04a, 0x3aa8ff, 0x3fdc6a, 0xfff0c0, 0xa35cff], red: [0xffffff, 0x3aa8ff, 0xffc94a, 0x3fdc4a, 0xa35cff] };
    for (const [who, f] of [['view', view], ['red', red]]) { let e = null, c = 0; STOP[who].forEach((s, i) => { if (s <= t) { e = s; c = col[who][i]; } }); kit[who].burst.update(t, e, f.root.position, c, who === 'red' && e === STOP.red[0] ? 0.45 : 1); }
    const hop = (l) => l.reduce((s, t0) => s + (t > t0 && t < t0 + 0.35 ? Math.sin(Math.PI * (t - t0) / 0.35) * 0.35 : 0), 0);
    view.setPose(A.addPose(A.addPose(A.poseAt(S.tr.view, t), A.idle(t)), { hipsY: hop(STOP.view) })); red.setPose(A.addPose(A.addPose(A.poseAt(S.tr.red, t), A.idle(t + 1.3)), { hipsY: hop(STOP.red) }));
    view.setExpression(at(exprs.view, t), A.isBlinking(t)); red.setExpression(at(exprs.red, t), A.isBlinking(t, 2));
    ohm.setPose(A.addPose(A.poseAt(S.tr.ohm, t), A.idle(t + 2))); ohm.setExpression(t < W.splitIn[0] ? 'happy' : 'determined', A.isBlinking(t, 1));
    ohm.root.rotation.y = -Math.PI / 2 + (t < W.splitIn[0] ? 0.55 * A.progress(t, 2.2, 2.8) : 0); ohm.root.visible = !split; view.tag.visible = false;
    const shake = (t0, a = 0.18) => (t > t0 && t < t0 + 0.5 ? a * (1 - (t - t0) / 0.5) : 0);
    for (const [cam, b, st] of [[camV, S.bV, STOP.view], [camR, S.bR, STOP.red]]) {
      let push = 0, sh = 0; st.forEach((s) => { push = Math.max(push, A.progress(t, s, s + 0.35, A.ease.out) * (1 - A.progress(t, s + 1.2, s + 1.9))); sh += shake(s); });
      const dz = b.pos[2] > b.look[2] ? -1 : 1;
      cam.position.set(b.pos[0] + Math.sin(t * 0.35) * 0.6 + push + Math.sin(t * 61) * sh, b.pos[1] + push * 0.25 + Math.cos(t * 53) * sh, b.pos[2] + dz * push * 2.6);
      cam.fov = b.fov - push * 4; cam.updateProjectionMatrix(); cam.lookAt(b.look[0] + push * 1.2, b.look[1] + push * 0.5, b.look[2]); cam.rotation.z += Math.sin(t * 1.3) * 0.003;
    }
    if (!split) {
      // face-off from the side: Red left, viewer right, Ohm the referee in the middle
      const intro = t < W.splitIn[0], p = intro ? A.progress(t, 0, W.splitIn[0], A.ease.linear) : A.progress(t, W.merge, W.duration, A.ease.out), sh = intro ? 0 : shake(W.fight, 0.25);
      camV.position.set(A.lerp(-21, -17.5, p) + Math.sin(t * 61) * sh, A.lerp(7.5, 5.2, p) + Math.cos(t * 53) * sh, intro ? A.lerp(3, -1.5, p) : A.lerp(-2, 1.5, p)); camV.fov = intro ? 45 : 49; camV.updateProjectionMatrix(); camV.lookAt(1, 3.9, 0);
    }
    const sIn = A.progress(t, ...W.splitIn);
    if (t < W.merge) { vTop.visible = t >= W.splitIn[0]; vTop.rect = [0, A.lerp(1, 0.5, sIn), 1, 0.5]; vBot.rect = [0, 0, 1, A.lerp(1, 0.5, sIn)]; } else { vTop.visible = false; vBot.rect = [0, 0, 1, 1]; }
    const inS = t >= W.splitIn[1] - 0.05 && t < W.merge, o = inS ? 1 : 0;
    H.band.set({ opacity: 0.95 * o }); H.line.set({ opacity: o });
    H.hook.set({ scale: popScale(t, 0.4, { tOut: 2.3 }), opacity: t < 2.6 ? 1 : 0 });
    H.title.set({ scale: popScale(t, W.tag, { tOut: W.splitIn[0] - 0.2 }), opacity: t < W.splitIn[0] ? 1 : 0 }); H.title2.set({ scale: popScale(t, W.tag + 0.55, { tOut: W.splitIn[0] - 0.2 }), opacity: t < W.splitIn[0] ? 1 : 0 });
    let on = 0; H.banners.forEach((b, i) => { const s = popScale(t, W.roundStart[i] + 0.1, { tOut: W.roundStart[i] + 1.4 }) * o; on = Math.max(on, s); b.set({ scale: s, opacity: o }); });
    const ps = popScale(t, W.pity, { tOut: W.pity + 1.5 }) * o; on = Math.max(on, ps); H.pity.set({ scale: ps * (1 + Math.sin(t * 14) * 0.02), opacity: o });
    H.vs.set({ scale: inS ? popScale(t, W.splitIn[1], { dur: 0.4 }) * (1 - Math.min(1, on)) : 0, opacity: o });
    H.tagR.set({ scale: o, opacity: o }); H.tagV.set({ scale: o, opacity: o });
    for (const who of ['view', 'red']) H.results[who].forEach(({ label, chip }, i) => {
      const s0 = STOP[who][i], fly = A.progress(t, s0 + 1.0, s0 + 1.35), from = who === 'view' ? [540, 745] : [540, 1700], to = [120 + i * 210, who === 'view' ? 62 : 1858], vis = inS && t >= s0;
      label.set({ x: A.lerp(from[0], to[0], fly), y: A.lerp(from[1], to[1], fly), scale: (vis ? popScale(t, s0, { dur: 0.3 }) : 0) * A.lerp(1, 0.35, fly), opacity: vis && fly < 1 ? 1 : 0, rot: Math.sin(t * 9) * 0.02 * (1 - fly) });
      chip.set({ x: to[0], y: to[1], scale: vis && fly >= 1 ? Math.min(1, 200 / chip.canvas.width) : 0, opacity: vis && fly >= 1 ? 1 : 0 });
    });
    H.fight.set({ scale: popScale(t, W.fight, { dur: 0.4 }), opacity: t > W.fight - 0.1 ? 1 : 0, rot: -0.06 }); H.subs(t);
  },
};
