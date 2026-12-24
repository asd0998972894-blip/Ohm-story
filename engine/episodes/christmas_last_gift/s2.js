// Scene 2 (4.2 - 21.9 s): Santa's leg, the one gift that is left, and a bell that makes no sound.
import * as K from './kit.js';
import { SCENES, at, hit } from './vo_cues.js';
import { createSquare, SANTA } from './square.js';
import { snowBurst, powder, burstPuffs } from '../../lib/snow.js';
import { halo, goldSwirl } from '../../lib/christmas.js';
const { THREE, T, V, PI, E, num, ramp, clamp01, pick, poses } = K;
const T0 = SCENES.s2, FALL = 6.72, PULL = 8.86, GIVE = 10.35, WHISPER = 14.62, SHAKE = 17.02, SHAKE2 = 18.42, CLIP = 21.1;
const SA = { x: 0.6, z: -4.6, ry: 0.12 }, SACK = [3.5, -4.9], OH = { x: -3.3, z: -6.3 };
const CUT = { b: 7.42, c: 10.02, d: 11.42, e: 12.76, f: WHISPER, g: 16.62, h: 19.2 };
const sitS = { hipsY: -1.55, hipL: [-1.5, 0, 0.24], hipR: [-1.5, 0, -0.2], kneeL: [0.35, 0, 0], kneeR: [0.7, 0, 0], footL: [-0.2, 0, 0.1], footR: [-0.2, 0, -0.1] };
const kneel = { hipsY: -1.25, hipL: [-1.45, 0, 0.12], kneeL: [1.5, 0, 0], hipR: [-0.1, 0, -0.1], kneeR: [1.68, 0, 0], footR: [0.5, 0, 0], torso: [0.16, 0, 0] };
export default {
  duration: 17.7, mood: 'mystery', bloom: 0.4,
  setup(ctx) {
    const W = createSquare(ctx), { scene } = ctx; W.park(); const gift = K.createGift({}), bell = K.createBell({ scale: 0.95 }); scene.add(gift.root, bell.root); W.sack.position.set(SACK[0], -0.1, SACK[1]); W.sack.rotation.set(0.14, -0.5, 0.05); W.piles.hole.visible = false; W.piles.side.visible = false;
    const thud = snowBurst(scene, [[FALL, SA.x, 0.5, SA.z - 0.6, 0.55]], { count: 40, size: 0.4, seed: 5 }), puff = powder(scene, burstPuffs(FALL, [SA.x, 0.4, SA.z], { n: 12, r: 1.7, speed: 6, life: 1.0, a: 0.42, seed: 8 }), { color: 0xc9d5fa });
    bell.root.remove(bell.light); const fl = K.faceLight(scene), gGlow = halo(scene, { color: 0xffb050, size: 9, intensity: 0.3 }), sw = goldSwirl(scene, { count: 90, radius: 1.7, height: 2.6, size: 0.16 }), wink = halo(scene, { color: 0xffe9a0, size: 1, intensity: 1.1 });
    return { ...W, fl, gift, bell, thud, puff, gGlow, sw, wink };
  },
  update(t, { camera, actions: A, stage }, S) {
    const g = T0 + t, px = stage.height, cut = pick([[0, 'a'], [CUT.b, 'b'], [CUT.c, 'c'], [CUT.d, 'd'], [CUT.e, 'e'], [CUT.f, 'f'], [CUT.g, 'g'], [CUT.h, 'h']], g), I = A.idle(g, 0.8); T.tick(t); S.update(g, camera, {}); S.thud.update(g); S.puff.update(g); S.dawn.set(cut === 'd' ? 0.45 + 0.9 * ramp(g, 11.5, 12.4) : 0.12, camera);
    // ---- Santa ----
    const groan = Math.sin(g * 8) * 0.02, up = ramp(g, 5.95, 6.45) * (1 - ramp(g, FALL - 0.16, FALL)), back = K.decay(g, FALL, 2.6) * Math.sin((g - FALL) * 9 + 0.6), look = (dx) => [0.02, dx, 0];
    let sp = { ...sitS, torso: [0.22 + groan, 0.05, 0], head: [0.06, -0.05, groan * 2], shoulderL: [-0.6, 0, 0.3], shoulderR: [-0.6, 0, -0.3], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0] };
    if (cut === 'a') sp = K.blendPose({ ...sp, torso: [0.32 + groan, 0, 0.04], head: [0.1 + groan, -0.25 + 0.2 * Math.sin(g * 1.7), 0.05] }, { ...sitS, hipsY: -0.72, torso: [0.5, 0, -0.06], head: [-0.2, 0, 0], hipL: [-1.25, 0, 0.2], kneeL: [1.3, 0, 0], hipR: [-1.0, 0, -0.25], kneeR: [0.4, 0, 0], shoulderL: [-0.2, 0, 0.9], shoulderR: [-0.2, 0, -0.9], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0] }, up);
    if (cut === 'b') sp = { ...sitS, torso: [0.12, num([[7.6, 0], [8.05, 0.62], [PULL, 0.62], [9.3, 0.04]], g), 0], head: [0.04, num([[7.6, 0], [8.05, 0.4], [PULL - 0.1, 0.35], [9.3, 0]], g), 0] };
    if (cut === 'c') sp = { ...sitS, torso: [0.2, -0.42, 0], head: [-0.06, -0.42, 0.02] };
    if (cut === 'd') sp = { ...sitS, hipsY: -1.45, torso: [0.05, 0.1, 0], head: [-0.1, 0.12, 0], shoulderL: [-0.4, 0, 0.35], elbowL: [-0.6, 0, 0] };
    if (cut === 'e') sp = { ...sitS, torso: [0.2, -0.5, 0], head: [0.05, -0.5, 0] };
    if (cut === 'f') sp = { ...sitS, torso: [0.16 + 0.1 * ramp(g, WHISPER, WHISPER + 0.5), -0.28, 0.05], head: [0.02, num([[WHISPER, -0.1], [WHISPER + 0.25, 0.34], [WHISPER + 0.7, 0.34], [WHISPER + 1.0, -0.12]], g), 0.08], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0] };
    if (cut === 'g' || cut === 'h') sp = { ...sitS, torso: [0.1, -0.35, 0], head: [-0.05, -0.55, 0.04 * Math.sin(g * 2)], shoulderL: [-0.6, 0, 0.35], shoulderR: [-0.6, 0, -0.35], elbowL: [-0.7, 0, 0], elbowR: [-0.7, 0, 0] };
    const sEx = pick([[0, 'dizzy'], [4.75, 'pain'], [5.9, 'serious'], [FALL - 0.1, 'pain'], [7.7, 'wow'], [PULL, 'happy'], [CUT.c, 'serious'], [CUT.e, 'happy'], [WHISPER, 'whisper'], [16.05, 'wink'], [CUT.g, 'happy'], [19, 'neutral']], g);
    const sry = cut === 'd' ? PI - 0.4 : SA.ry; S.santa.place(g, SA.x, SA.z + (cut === 'a' ? -0.35 * ramp(g, FALL - 0.1, FALL + 0.1) : -0.35), sry, A.addPose(sp, { torso: [I.torso[0] * 1.2, 0, 0] }), sEx, { y: 0.05 + 0.12 * Math.abs(back), rx: cut === 'a' ? -0.18 * back - 0.12 * K.HOP(g, FALL - 0.1, 1, 0.5) : 0, shadow: 5.4 }); S.santa.hat(0.42 + 0.12 * back + 0.05 * Math.sin(g * 2.1), 0.5 + 0.1 * back); S.santa.talk(cut === 'f' && g < 16 ? Math.max(0, Math.sin(g * 19)) * 0.8 : 0);
    const knee = S.santa.at('kneeR', 0, 0.15, 0.62); if (cut === 'a' && up < 0.9) { const k = 1 - up; S.santa.reach('L', knee.clone().add(V(0.42, 0.1, 0)), { pole: [1, -0.2, -0.4], k }); S.santa.reach('R', knee.clone().add(V(-0.42, -0.1, 0)), { pole: [1, -0.2, -0.4], k }); }
    // ---- the gift ----
    const G = S.gift.root, inSack = V(SACK[0] - 0.1, 1.2, SACK[1] + 0.1), held = V(SA.x + 0.05, 1.5, SA.z + 1.85); G.visible = true; S.gift.brush(0); let gp = held.clone(), gr = [0, 0, 0], both = 1;
    if (cut === 'a') G.visible = false;
    if (cut === 'b') { const k = ramp(g, PULL - 0.32, PULL + 0.42); gp = inSack.clone().lerp(held, k); gp.y += Math.sin(k * PI) * 1.7; gr = [0.1 * Math.sin(g * 3), (1 - k) * 0.9 + 0.1 * Math.sin(g * 2.2), (1 - k) * 0.3]; both = k; G.visible = g > PULL - 0.34; if (g < PULL - 0.3) { const q = inSack.clone().add(V(0, 0.15 + 0.25 * Math.sin(g * 11) * ramp(g, 8.1, 8.3), 0)); S.santa.reach('L', q, { k: ramp(g, 7.65, 8.05), pole: [1, 0.4, -0.3] }); } }
    if (cut === 'c') { const k = ramp(g, GIVE - 0.15, GIVE + 0.35); gp = held.clone().add(V(-0.5, -0.1, 0)).lerp(V(OH.x + 1.62, 1.75, OH.z + 0.72), k); gr = [0, -0.35 + 0.1 * k, 0]; both = 1 - ramp(g, GIVE + 0.45, GIVE + 0.75); }
    if (cut === 'b' || cut === 'c') { G.position.copy(gp); G.rotation.set(gr[0], gr[1], gr[2]); G.updateMatrixWorld(true); const w = S.gift.size / 2 + 0.36; if (both > 0.02) { S.santa.reach('L', V(w, 0.45, 0).applyMatrix4(G.matrixWorld), { k: cut === 'b' ? 1 : both, pole: [1, -0.6, -0.6] }); S.santa.reach('R', V(-w, 0.45, 0).applyMatrix4(G.matrixWorld), { k: both, pole: [1, -0.6, -0.6] }); } }
    // ---- Ohm ----
    let ox = OH.x, oz = OH.z, ory = K.face(OH.x, OH.z, SA.x, SA.z), oy = 0, op = kneel, oEx = 'surprised';
    if (cut === 'a') { const w = ramp(g, 4.25, 4.95); ox = num([[4.2, -7.6], [4.95, OH.x]], g); oz = num([[4.2, -9.4], [4.95, OH.z]], g); ory = K.face(ox, oz, SA.x, SA.z); const wk = K.steps(-(1 - w) * 5.2, { run: true, amount: 1 - w }); op = K.blendPose(wk, A.addPose({ torso: [0.3, 0, 0], head: [0.05, 0, 0], shoulderL: [-0.95, 0, 0.25], shoulderR: [-0.95, 0, -0.25], elbowL: [-0.7 - 0.2 * Math.sin(g * 4), 0, 0], elbowR: [-0.7, 0, 0], hipL: [-0.35, 0, 0.05], kneeL: [0.5, 0, 0], hipR: [0.1, 0, -0.05], kneeR: [0.3, 0, 0], hipsY: -0.16 - 0.1 * up }, I), w); if (g > FALL - 0.1) op = A.addPose(op, { torso: [-0.25 * K.decay(g, FALL - 0.1, 3), 0, 0], shoulderL: [-0.5 * K.decay(g, FALL - 0.1, 3), 0, 0.4 * K.decay(g, FALL - 0.1, 3)], shoulderR: [-0.5 * K.decay(g, FALL - 0.1, 3), 0, -0.4 * K.decay(g, FALL - 0.1, 3)] }); oEx = g < FALL - 0.1 ? 'surprised' : 'scared'; }
    if (cut === 'b') { op = A.addPose(kneel, I); oEx = 'neutral'; }
    if (cut === 'c') { op = A.addPose({ ...kneel, head: [0.1, 0, 0] }, I); oEx = g < GIVE + 0.3 ? 'neutral' : 'surprised'; }
    if (cut === 'd') { ox = -3.4; oz = -2.6; ory = PI - 0.42; op = A.addPose({ head: [-0.12, 0.12 * ramp(g, 11.5, 11.9), 0] }, I); oEx = 'determined'; }
    if (cut === 'e') { op = A.addPose({ ...kneel, head: [0.16, 0, 0] }, I); }
    if (cut === 'f') { ox = -4.4; op = A.addPose({ ...kneel, head: [0.05, 0, 0] }, I); }
    if (cut === 'g' || cut === 'h') { ox = -3.0; oz = -0.6; ory = 0.02; op = A.addPose({ head: [0.12, 0, 0], shoulderL: [-0.2, 0, 0.12], elbowL: [-0.4, 0, 0] }, I); }
    // the bell scene: his right hand shakes it, listens, then clips it on
    const sh = (a) => Math.sin((g - a) * 34) * ramp(g, a, a + 0.08) * (1 - ramp(g, a + 0.62, a + 0.74)), s1 = sh(SHAKE), s2 = sh(SHAKE2), ear = ramp(g, 18.02, 18.34) * (1 - ramp(g, 19.12, 19.2)); let target = null, bellAt = null, ring = 0, bellScale = 0.95;
    if (cut === 'g') { op = A.addPose(op, { head: [num([[SHAKE + 0.6, 0.1], [17.8, 0.2], [18.1, 0.02]], g), num([[17.7, -0.1], [18.1, 0.24]], g), num([[17.7, 0], [17.95, 0.16], [18.15, -0.2], [18.4, -0.22]], g)], torso: [0.02, -0.06, 0.02] }); oEx = pick([[0, 'neutral'], [16.7, 'happy'], [17.74, 'surprised'], [18.3, 'thinking'], [19.0, 'neutral']], g); target = V(ox - 0.95, 4.15, oz + 1.6).lerp(V(ox - 1.62, 5.35, oz + 0.62), ear).add(V(s1 * 0.16, Math.abs(s1) * 0.12, 0)).add(V(0, s2 * 0.12, s2 * 0.1)); ring = (s1 + s2) * 0.55 + Math.sin(g * 5) * 0.05; }
    if (cut === 'h') { const cl = ramp(g, CLIP - 0.35, CLIP), sg = ramp(g, 20.5, 20.72) * (1 - ramp(g, 20.95, 21.1)); op = A.addPose(op, { head: [num([[19.2, 0.16], [19.72, 0.16], [19.86, -0.02], [20.9, -0.02], [21.15, 0.32], [21.5, 0.32], [21.75, 0]], g), num([[19.2, -0.22], [19.72, -0.22], [19.86, 0.02]], g), 0.07 * sg], torso: [0, 0, 0], shoulderL: [-0.35 * sg, 0, 0.5 * sg], elbowL: [-1.2 * sg, 0, 0] }); oEx = pick([[0, 'neutral'], [21.5, 'neutral']], g); target = V(ox - 1.12, 4.7 + 0.2 * sg, oz + 1.4).lerp(V(ox - 0.75, 3.85, oz + 1.15), cl); if (g > CLIP + 0.12) target = null; ring = Math.sin(g * 4.4) * 0.07 + 0.3 * K.decay(g, CLIP, 4) * Math.sin((g - CLIP) * 16); }
    S.ohm.place(g, ox, oz, ory, op, oEx, { y: oy }); S.bell.root.rotation.set(0, 0, 0); S.bell.glow(0, g);
    if (cut === 'c') { const w = S.gift.size / 2 + 0.33, k = ramp(g, GIVE - 0.2, GIVE + 0.25); S.ohm.reach('L', V(w, 0.4, 0.1).applyMatrix4(G.matrixWorld), { k, pole: [0.8, -1, -0.6] }); S.ohm.reach('R', V(-w, 0.4, -0.1).applyMatrix4(G.matrixWorld), { k, pole: [0.8, -1, -0.6] }); }
    if (cut === 'd') { K.holdGift(S.ohm, S.gift, {}); const p = S.santa.at('shoulderR').add(V(0.75, 0.75, -1.7)); S.santa.reach('R', p, { k: ramp(g, 11.42, 11.66), pole: [0.4, -1, 0] }); }
    if (cut === 'e' || cut === 'f') { G.position.set(OH.x - 0.4, 0.02, OH.z + 2.6); G.rotation.set(0, 0.5, 0); }
    if (cut === 'g' || cut === 'h') { G.position.set(ox + 2.35, 0.02, oz + 0.7); G.rotation.set(0, -0.35, 0); }
    // handing over the bell
    if (cut === 'e') { const drop = ramp(g, 13.82, 14.12), P = V(OH.x + 1.72, 3.0, OH.z + 1.5), top = P.clone().add(V(0.0, 1.15 - 0.55 * drop, 0)).add(V(0.5 * (1 - ramp(g, 12.76, 13.35)), 0.7 * (1 - ramp(g, 12.76, 13.35)), 0)); S.santa.reach('R', top.clone().add(V(0.36, 0.36, -0.2)), { pole: [0.5, -0.7, -0.4] }); S.santa.at('elbowR'); const palm = P.clone().add(V(-0.12, -0.5 - 0.16 * Math.sin(ramp(g, 14.05, 14.35) * PI), 0)); S.ohm.reach('R', palm, { pole: [0.5, -1, -0.5] }); S.bell.root.position.copy(top); S.bell.ring(Math.sin((g - 12.8) * 6.5) * 0.24 * Math.exp(-(g - 12.8) * 0.9), 0); }
    if (cut === 'f') { S.santa.reach('R', S.santa.at('head', -0.62, 0.12, 0.95), { k: ramp(g, WHISPER, WHISPER + 0.3), pole: [1, -0.5, 0] }); S.bell.root.position.set(0, -20, 0); }
    if (target) { S.ohm.reach('R', target, { pole: [0.8, -0.9, -0.3] }); const h = S.ohm.hand('R'); S.bell.root.position.copy(h).add(V(0.12, -0.38, 0.34)); S.bell.ring(ring, -ring * 1.2); }
    else if (cut === 'g' || cut === 'h') { K.wearBell(S.ohm, S.bell, { swing: ring }); bellScale = 0.8; if (g < CLIP + 0.5) S.ohm.reach('R', V(ox - 0.75, 3.85, oz + 1.15).lerp(V(ox - 1.7, 2.6, oz + 0.9), ramp(g, CLIP + 0.12, CLIP + 0.5)), { k: 1 - ramp(g, CLIP + 0.12, CLIP + 0.5), pole: [0.8, -0.9, -0.3] }); }
    if (cut < 'e') S.bell.root.position.set(0, -20, 0); S.bell.root.scale.setScalar(bellScale);
    const gk = cut === 'b' ? ramp(g, PULL, PULL + 0.5) : cut === 'c' ? 0.6 : 0; S.gGlow.position.copy(G.position).add(V(0, 0.7, -0.6)); S.gGlow.material.opacity = gk; S.gGlow.visible = gk > 0.01; S.sw.set(g, G.position, gk * 0.9, px); const wk = K.HOP(g, 16.21, 1, 0.4); S.wink.visible = cut === 'f' && wk > 0; if (S.wink.visible) { S.wink.position.copy(S.santa.at('head', 0.98, 1.0, 1.1)); S.wink.scale.setScalar(1.15 * wk); }
    // ---- camera ----
    const hitK = 0.13 * K.decay(g, FALL, 7), C = { a: [[4.2, { p: [-0.9, 3.9, 13.0], l: [-0.95, 3.1, -4.6], f: 37 }], [6.1, { p: [-0.6, 3.6, 10.8], l: [-0.75, 3.0, -4.6], f: 37 }], [7.42, { p: [-0.5, 3.4, 10.2], l: [-0.6, 2.75, -4.6], f: 37 }]],
      b: [[7.42, { p: [2.2, 4.2, 6.6], l: [1.5, 2.5, -4.4], f: 37 }], [8.7, { p: [2.0, 4.0, 6.0], l: [1.45, 2.5, -4.4], f: 37 }], [9.35, { p: [0.9, 3.9, 5.0], l: [0.72, 2.75, -3.6], f: 37 }], [10.02, { p: [0.8, 3.8, 4.4], l: [0.7, 2.75, -3.2], f: 37 }]],
      c: [[CUT.c, { p: [-0.6, 3.9, 7.2], l: [-1.15, 2.9, -5], f: 39 }], [CUT.d, { p: [-1.0, 3.8, 6.2], l: [-1.4, 2.95, -5], f: 39 }]], d: [[CUT.d, { p: [-5.2, 15.5, 17.5], l: [2.2, 6.5, -12], f: 46 }], [CUT.e, { p: [-6.4, 21, 20], l: [7, 13.5, -26], f: 46 }, E.out]],
      e: [[CUT.e, { p: [-0.9, 4.1, 1.2], l: [-1.5, 3.35, -4.8], f: 33 }], [CUT.f, { p: [-1.3, 3.9, 0.2], l: [-1.6, 3.0, -4.8], f: 33 }]], f: [[CUT.f, { p: [0.2, 3.3, 4.2], l: [0.35, 3.15, -4], f: 32 }], [CUT.g, { p: [0.1, 3.3, 3.2], l: [0.3, 3.2, -4], f: 31 }]],
      g: [[CUT.g, { p: [-3.6, 4.5, 10.2], l: [-3.45, 4.0, -0.6], f: 34 }], [CUT.h, { p: [-3.7, 4.7, 9.4], l: [-3.58, 4.3, -0.6], f: 34.5 }]], h: [[CUT.h, { p: [-3.2, 4.8, 7.6], l: [-3.35, 4.55, -0.6], f: 32 }], [20.9, { p: [-3.1, 4.8, 6.9], l: [-3.32, 4.55, -0.6], f: 32 }], [21.9, { p: [-3.0, 4.5, 7.6], l: [-3.1, 4.1, -0.6], f: 33 }]] }[cut];
    K.rig(camera, C, g, { shake: hitK }); const foc = { a: [11.5, 0.4], b: [num([[7.42, 9.5], [9.3, 6.6]], g), 0.55], c: [10, 0.45], d: [16, 0], e: [5.6, 1.0], f: [6.6, 0.75], g: [9.4, 0.6], h: [7.0, 0.8] }[cut]; S.post.dof(foc[0], foc[1], 9, cut === 'e' ? 0.07 : 0.1); S.LT.focus(cut === 'd' ? 0 : -1, 0, -3, cut === 'd' ? 26 : 13); S.post.flash(0); S.post.u.zoom.value.z = 0;
    const head = S.ohm.at('head', 0, 0.6, 0); S.fl.set(cut === 'e' ? V(-0.6, 5.2, 0) : cut === 'f' ? V(-1.6, 5.4, 2.2) : cut === 'd' ? V(-2, 8, 4) : cut === 'b' ? V(-1.4, 5.4, 3.0) : head.add(V(-1.8, 1.6, 4.6)), { a: 9, b: 9, c: 9, d: 0, e: 9, f: 10, g: 12, h: 12 }[cut]);
  },
};
