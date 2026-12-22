// Spin Battle EP2, part 1: hook + the wheel round, split screen (top = Red, bottom = Nabil, a viewer).
// v2 rules: 10-slot wheels with slices as wide as their odds. Both already have a rare before the last wheel, so no pity wheel.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createWheel, spinAngle, stopAngleWeighted } from '../../lib/wheel.js';
import { WHEELS_V2 } from '../../lib/gacha.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { CUES, W, ROLL } from './beats.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as G from '../../lib/forms2.js';
import * as K3 from '../../lib/forms3.js';

const N5 = [0, 1, 2, 3, 4], WHO = ['nabil', 'red'];
const STOP = { red: (k) => W.start[k] + W.red[k], nabil: (k) => W.start[k] + W.nabil[k] };
const slotOf = (k, who) => WHEELS_V2[k].slots[ROLL[who][k]];
const spinSlot = (k, who) => ROLL[who][k];
const LAND = { red: [-0.5, 0.1, 0.3, -0.6, 0.55], nabil: [0.75, -0.3, 0.6, 0.72, -0.7] };
const Z = 9;

const P = {
  reachL: { torso: [0, 0.45, 0], head: [0, 0.35, 0], shoulderL: [-1.5, 0, 0.75], elbowL: [-0.25, 0, 0], shoulderR: [0, 0, -0.1] },
  swipeL: { torso: [0.05, -0.15, 0], head: [0, 0.3, 0], shoulderL: [0.35, 0, 0.35], elbowL: [-0.1, 0, 0], shoulderR: [-0.2, 0, -0.15] },
  reachR: { torso: [0, -0.45, 0], head: [0, -0.35, 0], shoulderR: [-1.5, 0, -0.75], elbowR: [-0.25, 0, 0], shoulderL: [0, 0, 0.1] },
  swipeR: { torso: [0.05, 0.15, 0], head: [0, -0.3, 0], shoulderR: [0.35, 0, -0.35], elbowR: [-0.1, 0, 0], shoulderL: [-0.2, 0, 0.15] },
  handsUp: { shoulderL: [-1.35, 0, 0.25], elbowL: [-0.7, 0, 0], shoulderR: [-1.35, 0, -0.25], elbowR: [-0.7, 0, 0], head: [0.3, 0, 0], torso: [0.05, 0, 0] },
  hammerUp: { shoulderL: [-2.9, 0, 0.25], elbowL: [-0.1, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0], shoulderR: [-0.3, 0, -0.5] },
  hammerRest: { shoulderL: [-0.35, 0, 0.3], elbowL: [-0.5, 0, 0], shoulderR: [0.05, 0, -0.15], torso: [0, 0.1, 0] },
  vamp: { shoulderL: [-2.2, 0, 0.9], elbowL: [-0.9, 0, 0], shoulderR: [-2.2, 0, -0.9], elbowR: [-0.9, 0, 0], head: [-0.15, 0, 0], torso: [-0.08, 0, 0] },
  lookUpL: { head: [-0.45, -0.35, 0], torso: [-0.1, -0.1, 0], shoulderR: [-0.3, 0, -0.4], shoulderL: [-0.2, 0, 0.3] },
  shrug: { shoulderL: [-0.75, 0, 0.6], elbowL: [-1.1, 0, 0], shoulderR: [-0.75, 0, -0.6], elbowR: [-1.1, 0, 0], head: [-0.2, 0, 0.18], torso: [0, 0, 0] },
  batUp: { shoulderR: [-2.9, 0, -0.25], elbowR: [-0.1, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0], shoulderL: [-0.3, 0, 0.5] },
  batRest: { shoulderR: [-0.5, 0, -0.35], elbowR: [-1.9, 0, 0], shoulderL: [0.05, 0, 0.15], torso: [0, -0.1, 0] },
  lookPetL: { head: [0.35, 0.6, 0], torso: [0.1, 0.25, 0], shoulderL: [-0.2, 0, 0.2] },
  lookPetR: { head: [0.35, -0.6, 0], torso: [0.1, -0.25, 0], shoulderR: [-0.2, 0, -0.2], shoulderL: [0, 0, 0.15] },
  lookUpR: { head: [-0.5, 0, 0], torso: [-0.1, 0, 0], shoulderR: [-2.6, 0, -0.35], shoulderL: [-0.2, 0, 0.3] },
  taunt: { shoulderR: [-1.5, 0, -0.1], elbowR: [-0.05, 0, 0], head: [0, -0.1, 0], torso: [0, -0.15, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0] },
  challenge: { shoulderL: [-1.5, 0, 0.05], elbowL: [-0.05, 0, 0], head: [-0.05, 0.05, 0], torso: [0, 0.15, 0], shoulderR: [0.1, 0, -0.25], elbowR: [-0.8, 0, 0] },
};
const AFTER = { nabil: [P.vamp, P.shrug, P.batUp, P.lookUpL, P.shrug], red: ['shocked', P.lookUpR, P.hammerUp, P.lookPetL, P.lookUpR] };
const REST = { nabil: ['armsCrossed', 'shocked', P.batRest, P.batRest, 'fightReady'], red: ['armsCrossed', P.taunt, P.hammerRest, P.hammerRest, 'fightReady'] };
function tracks() {
  const nb = [[0, 'relaxed'], [0.35, 'wave'], [1.5, 'wave'], [1.85, P.challenge], [3.3, P.challenge], [3.7, 'fightReady'], [5.2, 'relaxed']];
  const rd = [[0, 'armsCrossed'], [2.6, 'armsCrossed'], [3.4, P.taunt], [4.6, P.taunt], [5.2, 'relaxed']];
  for (const k of N5) for (const [tr, who, reach, swipe] of [[nb, 'nabil', P.reachL, P.swipeL], [rd, 'red', P.reachR, P.swipeR]]) {
    const T = W.start[k], prev = k ? REST[who][k - 1] : 'relaxed', s = STOP[who](k);
    tr.push([T + 0.05, prev], [T + 0.3, reach], [T + 0.48, reach], [T + 0.65, swipe], [T + 1.0, prev], [s - 0.05, prev], [s + 0.25, AFTER[who][k]], [s + 1.0, AFTER[who][k]], [s + 1.3, REST[who][k]]);
  }
  nb.push([W.merge + 0.2, 'fightReady']); rd.push([W.merge + 0.2, 'fightReady']);
  const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, a) => i === 0 || e[0] > a[i - 1][0] + 1e-3);
  return { nabil: clean(nb), red: clean(rd) };
}
const pick = (t, list) => { let v = list[0][1]; for (const [a, b] of list) if (t >= a) v = b; return v; };
const EX = {
  nabil: [[0, 'happy'], [1.7, 'determined'], [STOP.red(0) + 0.2, 'happy'], [STOP.nabil(0), 'smirk'], [W.start[1], 'determined'], [STOP.red(1), 'surprised'], [STOP.red(1) + 1.6, 'scared'], [STOP.nabil(1) - 1.2, 'determined'], [STOP.nabil(1), 'surprised'], [STOP.nabil(1) + 0.7, 'sad'], [W.start[2], 'determined'], [STOP.nabil(2), 'happy'], [W.start[3] + 0.6, 'determined'], [STOP.red(3), 'happy'], [STOP.nabil(3), 'happy'], [W.start[4], 'determined'], [STOP.nabil(4), 'surprised'], [STOP.nabil(4) + 0.7, 'sad'], [W.merge, 'angry']],
  red: [[0, 'serious'], [2.4, 'smirk'], [STOP.red(0), 'surprised'], [STOP.red(0) + 1.0, 'sad'], [W.start[1], 'serious'], [STOP.red(1), 'happy'], [STOP.nabil(1) + 0.2, 'smirk'], [STOP.red(2), 'happy'], [W.start[3], 'serious'], [STOP.red(3), 'surprised'], [STOP.red(3) + 1.1, 'smirk'], [W.start[4], 'serious'], [STOP.red(4), 'happy'], [STOP.nabil(4) + 0.2, 'smirk'], [W.merge, 'smirk']],
};

export default {
  duration: W.end, mood: 'sunset', bloom: 0.45,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene);
    lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-9, 15, -12);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xffe4dc); lights.rim.intensity = 2.3; lights.rim.position.set(10, 11, 14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.05;
    lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.6; stage.renderer.toneMappingExposure = 1.1;

    const nabil = createViewer({ name: '@นาบิ้ล' }); nabil.root.position.set(0, ARENA_TOP, Z); nabil.root.rotation.y = Math.PI; scene.add(nabil.root);
    const red = createRival(); red.root.position.set(0, ARENA_TOP, -Z); scene.add(red.root);
    const face = new THREE.PointLight(0xfff0e0, 5, 12, 1.4); face.position.set(0.4, 5.2, Z - 4.2); scene.add(face);   // opens up the face under the hood
    const cam = { nabil: new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600), red: new THREE.PerspectiveCamera(36, 1080 / 960, 0.1, 600) };
    const base = { nabil: { pos: [-0.9, 4.6, Z - 15.2], look: [-2.3, 3.35, Z - 0.4] }, red: { pos: [-3.7, 4.6, -Z + 15.2], look: [-2.3, 3.35, -Z + 0.4] } };
    const wheel = {}, spins = {};
    for (const who of WHO) {
      const s = who === 'nabil' ? 1 : -1, w = createWheel({ radius: 2.3, standHeight: 3.65, faces: WHEELS_V2, weighted: true });
      w.root.position.set(-4.7, ARENA_TOP, s * (Z - 0.8)); w.root.rotation.y = Math.atan2(base[who].pos[0] + 4.7, base[who].pos[2] - w.root.position.z); scene.add(w.root); wheel[who] = w;
      let a = 0; spins[who] = N5.map((k) => { const a1 = stopAngleWeighted(a, WHEELS_V2[k].slots, spinSlot(k, who), { turns: who === 'nabil' ? 5 : 4, land: LAND[who][k] }); const r = [a, a1]; a = a1; return r; });
    }
    const chair = K3.chairMesh(1); scene.add(chair);
    const kit = {
      nabil: { race: K3.vampireKit(nabil), weapon: G.batKit(nabil, 'R'), pet: K3.eagleKit(scene), swirl: K3.createSwirl(scene, { seed: 4 }), burst: F.createBurst(scene, { seed: 3 }) },
      red: { race: K3.slimeKit(red), weapon: F.hammerKit(red, 'L'), pet: K3.catKit(scene), bomb: G.bombCharm(scene), clock: K3.createClock(scene, { radius: 3.4 }), swirl: K3.createSwirl(scene, { seed: 8, color: 0xa060ff, color2: 0xffd56a }), burst: F.createBurst(scene, { seed: 5 }) },
    };
    kit.nabil.pet.group.rotation.y = Math.PI - 0.5; kit.red.pet.group.rotation.y = 0.1;

    const hud = createHud(1080, 1920), H = {};
    H.band = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0.95 }); H.line = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1 });
    H.vs = hud.add(textCanvas('VS', { size: 92, stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { x: 540, y: 960, z: 3 });
    const ban = (s, o = {}) => hud.add(textCanvas(s, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30, ...o }), { x: 540, y: 960, z: 4, opacity: 0 });
    H.banners = N5.map((k) => ban(`วงที่ ${k + 1}/5 · ${WHEELS_V2[k].title}`));
    H.tagR = hud.add(textCanvas('เรด', { size: 54, stroke: '#3a0000', strokeWidth: 8, bg: '#b3202a', border: '#ffffff', pad: 18, radius: 22, borderWidth: 4 }), { x: 110, y: 1040, z: 2 });
    H.tagN = hud.add(textCanvas('นาบิ้ล', { size: 54, stroke: '#04222c', strokeWidth: 8, bg: '#0d7f9c', border: '#ffffff', pad: 18, radius: 22, borderWidth: 4 }), { x: 140, y: 880, z: 2 });
    const col = { C: '#ffffff', U: '#8dffb0', R: '#d9b0ff', L: '#ffd84a' }, bd = { C: 'rgba(255,255,255,0.5)', U: '#3fae5a', R: '#a35cff', L: '#ffc94a' }, tn = { C: 'ธรรมดา', U: 'ดี', R: 'แรร์', L: 'ตำนาน' };
    H.res = {};
    for (const who of WHO) H.res[who] = N5.map((k) => { const s = slotOf(k, who); return {
      label: hud.add(textCanvas(`${s.icon} ${s.label}!`, { size: 92, color: col[s.tier], stroke: '#140a00', strokeWidth: 14 }), { z: 6, opacity: 0 }),
      tier: hud.add(textCanvas(`${tn[s.tier]} ${s.weight}%`, { size: 40, stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.8)', border: bd[s.tier], borderWidth: 5, pad: 14, radius: 24, shadow: false }), { z: 6, opacity: 0 }),
      chip: hud.add(textCanvas(`${s.icon} ${s.label}`, { size: 38, stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.78)', border: bd[s.tier], borderWidth: 5, pad: 14, radius: 22, shadow: false }), { z: 5, opacity: 0 }) }; });
    H.hook = hud.add(textCanvas('คนดูขอท้าสู้!', { size: 118, color: '#7fe9ff', stroke: '#04161c', strokeWidth: 20 }), { x: 540, y: 1740, z: 6, opacity: 0 });
    H.title = hud.add(textCanvas('นาบิ้ล  VS  เรด', { size: 122, stroke: '#140a00', strokeWidth: 18 }), { x: 540, y: 1600, z: 6, opacity: 0 });
    H.sub = hud.add(textCanvas('สุ่ม 5 วง แล้วสู้!', { size: 72, color: '#ffe27a', stroke: '#140a00', strokeWidth: 12 }), { x: 540, y: 1460, z: 6, opacity: 0 });
    H.fight = hud.add(textCanvas('สู้!', { size: 230, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 26 }), { x: 540, y: 1600, z: 7, opacity: 0 });
    const vTop = { camera: cam.red, rect: [0, 0.5, 1, 0.5] }, vBot = { camera: cam.nabil, rect: [0, 0, 1, 0.5] };
    setViews(stage, [vTop, vBot, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { chair, arena, f: { nabil, red }, cam, base, wheel, spins, kit, H, subs: createSubs(hud, CUES.wheel_split.map((c, i, l) => (l[i + 1] ? { ...c, d: Math.min(c.d, l[i + 1].t - c.t - 0.32) } : c))), tr: tracks(), vTop, vBot };
  },

  update(t, { actions: A }, S) {
    const { arena, f, cam, base, wheel, kit, H } = S, pr = (a, b, e) => A.progress(t, a, b, e);
    arena.update(t);
    let k = -1; for (const i of N5) if (t >= W.start[i]) k = i;
    const kk = Math.max(0, k), T = W.start[kk];
    const popUp = (t0, d = 0.42) => A.clamp01((t - t0) / d);
    const flashC = { nabil: [0xff2a4a, 0xbffcff, 0xffc070, 0xffe0a0, 0xffc070], red: [0x5aff7a, 0xffc94a, 0xff5a4a, 0xffb060, 0xff7a2a] };
    for (const who of WHO) {
      const F_ = f[who], K = kit[who], st = STOP[who], w = wheel[who], [a0, a1] = S.spins[who][kk], rel = T + W.release, sgn = who === 'nabil' ? 1 : -1;
      // wheel: flips to the next face each round
      const ang = spinAngle(t, rel, st(kk), a0, a1), ang2 = spinAngle(t + 1 / 60, rel, st(kk), a0, a1);
      const face = kk, flipK = kk > 0 ? pr(T, T + 0.45) : 1;
      const show = t < W.merge - 0.3 ? popScale(t, W.splitIn[1] - 0.05, { dur: 0.45 }) : 1 - pr(W.merge - 0.3, W.merge);
      const win = t >= st(kk) ? Math.max(0, 1 - Math.max(0, t - st(kk) - 1.1) / 0.4) : 0;
      if (kk > 0 && flipK < 0.25) w.setFace(kk - 1);
      w.update(t, { angle: ang, speed: Math.abs(ang2 - ang) * 60, winner: spinSlot(kk, who), win: Math.min(1, win), face, flipK, show });
      // body
      const hop = N5.reduce((s, i) => { const a = t - st(i); return s + (a > 0 && a < 0.35 ? Math.sin(Math.PI * a / 0.35) * 0.35 : 0); }, 0);
      const jl = who === 'red' && t > st(0) ? Math.sin((t - st(0)) * 9) * (0.02 + 0.1 * Math.exp(-(t - st(0)) * 2.5)) : 0; F_.root.scale.set(1 - jl * 0.6, 1 + jl, 1 - jl * 0.6);
      let pose = A.addPose(A.addPose(A.poseAt(S.tr[who], t), A.idle(t + (who === 'red' ? 1.3 : 0))), { hipsY: hop });
      if (who === 'nabil' && t < 1.8) pose = A.addPose(pose, { elbowR: [0, 0, Math.sin(t * 14) * 0.35] });
      F_.setPose(pose);
      K.race.set(popUp(st(0)), t);
      F_.setExpression(pick(t, EX[who]), A.isBlinking(t, who === 'red' ? 2 : 0));
      K.weapon.set(popUp(st(2)));
      const petK = popUp(st(3)), pa = t - st(3), g = K.pet.group, r = F_.root.position, up = popUp(st(4), 0.5), bob = Math.sin(t * 2.6) * 0.18, pw = popUp(st(1), 0.3);
      if (who === 'nabil') { const e = 1 - pr(st(3), st(3) + 0.7, A.ease.out); g.position.set(2.7 + e * 5, ARENA_TOP + 6.0 + bob + e * 4, Z + 2.6 - e * 3); K.pet.set(petK, t, { dive: e > 0.15 ? 1 : 0 }); }
      else { g.position.set(2.0, ARENA_TOP, -Z + 2.6); K.pet.set(petK, t, { scratch: pa > 0.4 && pa < 1.2 ? 1 : 0 }); }
      K.swirl.update(t, pw * (who === 'red' ? 0.8 : 1), r);
      if (who === 'red') {
        const ck = popUp(st(1), 0.5) * (1 - pr(st(1) + 3.6, st(1) + 4.2)); K.clock.set(ck, t < st(1) + 1.2 ? t * 7 : (st(1) + 1.2) * 7, new THREE.Vector3(r.x + 0.4, 5.2, r.z - 3.4)); K.clock.group.rotation.y = 0;
        K.bomb.set(up, t, new THREE.Vector3(r.x + 2.2, r.y + 6.1 + bob + (1 - A.clamp01(up)) * 5, r.z + 0.4), 0.9);
      } else { S.chair.visible = up > 0.01; S.chair.position.set(r.x - 2.6, r.y + 6.3 + bob + (1 - A.clamp01(up)) * 6, r.z - 0.6); S.chair.scale.setScalar(Math.max(1e-3, 0.8 * A.clamp01(up * 3))); S.chair.rotation.set(0.15, Math.PI - 0.5 + t * 1.1, 0.12); }
      let ev = -1; for (const i of N5) if (t >= st(i)) ev = i;
      K.burst.update(t, ev >= 0 ? st(ev) : null, r, ev >= 0 ? flashC[who][ev] : 0xffffff, who === 'red' && ev === 1 ? 1.5 : 1);
      // half-screen camera: drift + push in when this wheel stops
      let push = 0, sh = 0; for (const i of N5) { const s0 = st(i); push = Math.max(push, pr(s0, s0 + 0.35, A.ease.out) * (1 - pr(s0 + 1.2, s0 + 1.8))); const a = t - s0; if (a > 0 && a < 0.5) sh += 0.18 * (1 - a / 0.5); }
      const c = cam[who], b = base[who], dz = b.pos[2] > b.look[2] ? -1 : 1;
      c.position.set(b.pos[0] + Math.sin(t * 0.35) * 0.6 + push + Math.sin(t * 61) * sh, b.pos[1] + push * 0.25 + Math.cos(t * 53) * sh, b.pos[2] + dz * push * 2.6);
      c.fov = 44 - push * 4; c.updateProjectionMatrix(); c.lookAt(b.look[0] + push * 1.2, b.look[1] + push * 0.7, b.look[2]); c.rotation.z += Math.sin(t * 1.3) * 0.003;
    }
    // hook + merge: one full-frame camera
    const full = (a, b, p) => { const L = (x, y) => x.map((v, i) => A.lerp(v, y[i], p)); const c = cam.nabil; c.position.set(...L(a.pos, b.pos)); c.fov = A.lerp(a.fov, b.fov, p); c.updateProjectionMatrix(); c.lookAt(...L(a.look, b.look)); };
    if (t < W.splitIn[0]) {
      if (t < 2.05) full({ pos: [3.4, 3.4, -4.5], look: [0, 4.7, Z], fov: 40 }, { pos: [2.0, 3.8, -1.8], look: [0, 4.8, Z], fov: 36 }, pr(0, 2.05, A.ease.out));
      else if (t < 3.35) full({ pos: [-2.8, 2.6, 2.6], look: [0, 4.6, -Z], fov: 40 }, { pos: [-1.8, 3.0, 0.4], look: [0, 4.9, -Z], fov: 37 }, pr(2.05, 3.35, A.ease.out));
      else full({ pos: [-6.0, 11.5, Z + 16], look: [1.0, 3.0, -3], fov: 40 }, { pos: [-4.8, 10.0, Z + 13.8], look: [1.7, 3.3, -3], fov: 40 }, pr(3.35, 5.4, A.ease.linear));
    } else if (t >= W.merge) {
      full({ pos: [-9.0, 15, Z + 22], look: [0.4, 3.0, -4], fov: 40 }, { pos: [-6.5, 12, Z + 17], look: [1.6, 3.4, -4], fov: 40 }, pr(W.merge, W.end, A.ease.out));
      const a = t - W.fight, sh = a > 0 && a < 0.5 ? 0.25 * (1 - a / 0.5) : 0; cam.nabil.position.x += Math.sin(t * 61) * sh; cam.nabil.position.y += Math.cos(t * 53) * sh;
    }
    const sIn = pr(...W.splitIn);
    f.nabil.tag.visible = (t >= 3.35 && t < W.splitIn[0]) || t >= W.merge;   // the HUD already names him in the split
    if (t < W.merge) { S.vTop.visible = t >= W.splitIn[0]; S.vTop.rect = [0, A.lerp(1, 0.5, sIn), 1, 0.5]; S.vBot.rect = [0, 0, 1, A.lerp(1, 0.5, sIn)]; } else { S.vTop.visible = false; S.vBot.rect = [0, 0, 1, 1]; }

    // HUD
    const inS = t >= W.splitIn[1] - 0.05 && t < W.merge, on = inS ? 1 : 0;
    H.band.set({ opacity: 0.95 * on, sx: Math.max(0.01, sIn) }); H.line.set({ opacity: on, sx: Math.max(0.01, sIn) });
    H.hook.set({ scale: popScale(t, 0.05, { tOut: 1.85 }), opacity: t < 2.1 ? 1 : 0, rot: -0.04 });
    H.title.set({ scale: popScale(t, 3.4, { tOut: 5.0 }), opacity: t < 5.25 ? 1 : 0 }); H.sub.set({ scale: popScale(t, 3.9, { tOut: 5.0 }), opacity: t < 5.25 ? 1 : 0 });
    let bOn = 0; H.banners.forEach((b, i) => { const s = popScale(t, W.start[i], { tOut: W.start[i] + 1.3 }); bOn = Math.max(bOn, s); b.set({ scale: inS ? s : 0, opacity: on }); });
    H.vs.set({ scale: inS ? popScale(t, W.splitIn[1], { dur: 0.4 }) * (1 - Math.min(1, bOn)) : 0, opacity: on });
    H.tagR.set({ scale: popScale(t, W.splitIn[1] + 0.1), opacity: on }); H.tagN.set({ scale: popScale(t, W.splitIn[1] + 0.15), opacity: on });
    for (const who of WHO) H.res[who].forEach(({ label, tier, chip }, i) => {
      const s0 = STOP[who](i), fly = pr(s0 + 1.0, s0 + 1.35), low = who === 'nabil', from = low ? [540, 430] : [540, 1190], to = [120 + i * 210, low ? 62 : 1858], vis = inS && t >= s0, sc = vis ? popScale(t, s0, { dur: 0.3 }) : 0;
      label.set({ x: A.lerp(from[0], to[0], fly), y: A.lerp(from[1], to[1], fly), scale: sc * A.lerp(1, 0.35, fly), opacity: vis && fly < 1 ? 1 : 0, rot: Math.sin(t * 9) * 0.02 * (1 - fly) });
      tier.set({ x: 540, y: from[1] - 95, scale: vis ? popScale(t, s0 + 0.15, { tOut: s0 + 0.9, outDur: 0.15 }) : 0, opacity: vis && t < s0 + 1.05 ? 1 : 0 });
      chip.set({ x: to[0], y: to[1], scale: vis && fly >= 1 ? Math.min(1, 200 / chip.canvas.width) : 0, opacity: vis && fly >= 1 ? 1 : 0 });
    });
    H.fight.set({ scale: popScale(t, W.fight, { dur: 0.4 }), opacity: t > W.fight - 0.1 ? 1 : 0, rot: -0.06 });
    S.subs(t, { y: inS ? 185 : 210 });
  },
};
