// Scene 5 (46.0 - 63.7): nobody has a shadow, the sun is a sliver, and the ring of lamps gives Ohm a terrible idea.
import * as THREE from 'three';
import { places, createLane, createPlaza, crowd, ohmActor, bigSun, LAMPS, RING, SWITCH, rig, num, pick, ramp, dist, E, V, PI, wob, kick, stand, steps, mix, clamp01 } from './world.js';
import { shadowPuppet, ghostable, noCast } from '../../lib/shadowplay.js';
const T0 = 46.0;
export const HANG = { shoulderL: [0, 0, 1.25], shoulderR: [0, 0, -1.25], elbowL: [0, 0, 0.7], elbowR: [0, 0, -0.7] };
export default { duration: 17.7, mood: 'day', setup: (ctx) => places(ctx, { street: buildStreet, plaza: buildPlaza }), update(t, api, at) { const g = T0 + t; if (g < 52.3) street(g, api, at('street')); else plaza(g, api, at('plaza')); } };

function buildStreet(ctx) {
  const W = createLane(ctx, { a: 'dusk', b: 'ember', kdir: [-30, 13, 12], sunDir: [0, 0.03, -1], pad: false, lit: 0.3 }), O = ohmActor(ctx, W), S = shadowPuppet(ctx, { rim: [0.5, 0.95, 1.9] }), H = shadowPuppet(ctx, { kind: 'horn', color: 0x05030c, alpha: 0.95 }); noCast(O.ohm.root);
  const P = crowd(ctx, [{ who: 1, x: -5.6, z: -7, ry: 0.5, act: 'down' }, { who: 0, x: 5.4, z: -12, ry: -0.7, act: 'down' }, { who: 5, x: 7.6, z: 1.2, ry: -0.5, act: 'down' }, { who: 8, x: -8.0, z: -17.5, ry: 0.9, act: 'down' }, { who: 7, x: 1.4, z: -22, ry: 0.1, act: 'down' }, { who: 4, x: 14.4, z: -20, ry: -1.2, act: 'down' }, { who: 2, x: -14.4, z: 1, ry: 1.3, act: 'down' }, { who: 9, x: -7.4, z: 6.4, ry: 1.0, act: 'down' }], { cs: W.cs, blob: 0.22 });
  return { W, O, S, H, P, G: ghostable(O.ohm), sun: bigSun(ctx.scene) };
}
function street(g, { camera, actions: A }, { W, O, S, H, P, G, sun }) {
  const cut = pick([[0, 'a'], [47.42, 'b'], [49.36, 'c'], [51.12, 'd']], g), Q = W.post, idl = A.idle(g, 1), k = ramp(g, 47, 51), y = 0.1; W.L.focus(0, cut === 'd' ? 0 : -6, 46, { dir: cut === 'c' ? [4, 9, -30] : [-30, 13, 12] }); W.update(g, { look: 'dusk', look2: 'ember', mixK: 0.2 + 0.7 * k, sun: 0, spin: 0.006, exp: 1.15 });
  P.update(g, { expr: 'sad', gray: 0.42, fn: cut === 'd' || cut === 'c' ? () => false : null }); sun.set(0, cut === 'c' ? mix(20, 10.5, ramp(g, 49.4, 51.1)) : 18, -420, cut === 'c' ? 1 : 0);
  let x = 0, z = 0, ry = 0, pose = A.addPose(A.POSES.alert, idl), ex = 'surprised', sp = null, spos = [1.6, y, 0], sdir = [0.8, 0.42], syaw = 0, wav = 0.15;
  if (cut === 'a') { const lk = num([[46.0, -0.8], [46.5, -0.8], [46.95, 0.85, E.io], [47.42, 0.9]], g); ry = 0.1 + 0.3 * lk; pose = A.addPose({ ...A.POSES.alert, head: [-0.02, lk, 0] }, idl); ex = 'scared'; sp = A.addPose({ ...A.POSES.stand, shoulderL: [0, 0, 0.3], shoulderR: [0, 0, -0.3], head: [0, 0, 0.12 * lk] }, {}); }
  if (cut === 'b') { sdir = [0.18, 0.9]; ry = 0.5 * wob(g, 0.4); pose = A.addPose({ ...A.POSES.alert, head: [0.1, 0.6 * wob(g, 0.5), 0] }, idl); ex = 'scared'; sp = A.addPose({ ...A.POSES.stand, shoulderL: [0, 0, 0.3], shoulderR: [0, 0, -0.3] }, {}); }
  if (cut === 'c') { x = -1.4; z = -6; ry = PI; pose = A.addPose({ ...A.POSES.relaxed, head: [-0.05, 0, 0] }, idl); sp = A.addPose({ ...A.POSES.stand, shoulderL: [0, 0, 0.25], shoulderR: [0, 0, -0.25] }, {}); spos = [-1.4, y, -6]; sdir = [0.04, 1]; }
  const d = 20 * (g - 51.12); if (cut === 'd') { x = -2.8; z = -20 + d; ry = 0; pose = A.addPose(steps(d, { run: true, stride: 8.6 }), { torso: [0.1, 0, 0] }); ex = 'determined'; spos = [1.5, y, z - 2.9]; sdir = [0.1, 1]; sp = A.addPose(steps(d + 2, { run: true, stride: 8.2 }), { shoulderL: [0, 0, 0.5], shoulderR: [0, 0, -0.5] }); syaw = 0.4; wav = 0.8; }
  O.place(g, x, z, ry, pose, ex, { y, shadow: 1.8 }); G.set(1, { elbowR: 0.4, elbowL: 0.42, shoulderR: 0.75, shoulderL: 0.75 }); S.set({ t: g, wav }).pose(sp, { yaw: syaw }).onGround(cut === 'a' || cut === 'b' ? [x, y, z] : spos, sdir, { len: cut === 'c' ? 1.9 : 1.5, lift: 0.05 }).face(cut === 'd' ? 'wide' : 'open', { open: cut === 'c' ? 1 : 1, x: 0.3 });
  H.visible = cut === 'd'; if (H.visible) H.set({ t: g, wav: 1.2 }).pose(A.addPose({ shoulderL: [0, 0, 2.4], shoulderR: [0, 0, -2.4], elbowL: [0, 0, 0.3], elbowR: [0, 0, -0.3] }, { shoulderL: [0, 0, 0.35 * wob(g, 3)], shoulderR: [0, 0, -0.35 * wob(g, 3, 1)] })).onGround([0.8, 0.08, z - 25], [0, 1], { size: 2.1, len: 1.05, lift: 0.02 }).face('roar', { open: 1 });
  if (cut === 'a') { rig(camera, [[46.0, { p: [-2.6, 6.0, 12.6], l: [0.2, 4.6, 0], f: 36 }], [47.42, { p: [2.2, 5.8, 12.2], l: [0.1, 4.5, 0], f: 36 }]], g); Q.dof(dist(camera, [0, 4.5, 0]), 0.45, 8, 0.3); }
  if (cut === 'b') { rig(camera, [[47.42, { p: [7.0, 13.6, 24.0], l: [0.0, 1.6, -5.2], f: 45, r: 0.03 }], [49.36, { p: [-5.0, 17.4, 25.0], l: [0.0, 1.0, -6.4], f: 47, r: -0.02 }]], g); Q.dof(dist(camera, [0, 2, -4]), 0.1, 6, 0.6); }
  if (cut === 'c') { rig(camera, [[49.36, { p: [0.4, 3.0, 12.5], l: [0.2, 7.0, -40], f: 32 }], [51.12, { p: [0.4, 3.2, 10.0], l: [0.2, 6.6, -40], f: 29 }]], g); Q.dof(dist(camera, [-1.4, 4, -6]), 0.05, 80, 0.8); }
  if (cut === 'd') { rig(camera, [[51.12, { p: [0.8, 15.0, 3.0], l: [-0.2, 0.6, -22.0], f: 47, r: 0.03 }], [52.3, { p: [0.2, 15.0, 26.4], l: [-0.2, 0.6, 1.2], f: 48, r: -0.03 }, E.lin]], g, { shake: 0.08 }); Q.dof(dist(camera, [x, 3, z]), 0.2, 6, 0.5); }
}

function buildPlaza(ctx) {
  const W = createPlaza(ctx, {}), O = ohmActor(ctx, W), S = shadowPuppet(ctx, { rim: [0.5, 0.95, 1.9] }), more = Array.from({ length: 5 }, () => shadowPuppet(ctx, {})), H = shadowPuppet(ctx, { kind: 'horn', color: 0x05030c, alpha: 0.95 }); noCast(O.ohm.root); return { W, O, S, more, H, G: ghostable(O.ohm), sun: bigSun(ctx.scene, { size: 26 }) };
}
const ORDER = [6, 0, 3, 9, 1, 7, 4, 10, 2, 8, 5, 11];
function plaza(g, { camera, actions: A, lights }, { W, O, S, more, H, G, sun }) {
  const cut = pick([[0, 'a'], [54.5, 'b'], [55.36, 'c'], [56.95, 'd'], [59.84, 'e'], [61.95, 'f']], g), Q = W.post, idl = A.idle(g, 1), y = W.top, demo = cut === 'c' || cut === 'd', what = cut === 'e' || cut === 'f'; W.L.focus(0, 6, 42);
  const each = LAMPS.map(() => 0); if (demo) { const n = cut === 'c' ? ramp(g, 55.4, 55.55) : 0; if (cut === 'c') each[ORDER[0]] = n; else ORDER.forEach((q, i) => { each[q] = i === 0 ? 1 : ramp(g, 57.1 + i * 0.105, 57.2 + i * 0.105); }); } else if (what) each.fill(cut === 'e' ? 0.8 : 0.9); const sum = each.reduce((a, b) => a + b, 0) / 12;
  W.update(g, { look: demo || what ? 'night' : 'ember', look2: 'blaze', mixK: demo ? sum * 0.62 : what ? 0.5 : 0, skyK: demo || what ? 1 : 0, dim: demo ? 0.85 : 1, on: demo ? sum : what ? 0.3 : 0, beam: demo ? 1 : 0, each: demo ? each : null, mote: demo ? 0.1 : 0.3 }); if (demo) { const [kx, kz] = LAMPS[ORDER[0]], m = 1 - 0.75 * ramp(g, 57.1, 58.4); W.L.focus(0, 0, 40, { dir: [kx, 15, kz] }); lights.key.color.set(0xffd9a0); lights.key.intensity = 3.4 * each[ORDER[0]] * m; }
  sun.set(0, 9, -420, demo || what ? 0 : 0.8);
  let x = 0, z = 6, ry = 0, pose = A.addPose(A.POSES.relaxed, idl), ex = 'neutral', body = 1, hands = { elbowR: 0.4, elbowL: 0.42, shoulderR: 0.75, shoulderL: 0.75 }; S.visible = true; S.set({ t: g, wav: 0.2, dis: 0 }); more.forEach((m) => { m.visible = false; }); H.visible = false;
  if (cut === 'a') {
    const d = Math.min(44, 21 * (g - 52.3)), stop = ramp(g, 54.1, 54.45); z = 50 - d; x = 0.6; ry = PI; pose = A.addPose(A.blendPose(steps(d, { run: true, stride: 8.6 }), A.POSES.alert, stop), idl); ex = 'determined';
    S.pose(A.addPose(steps(d + 2, { run: true, stride: 8.2, amount: 1 - stop }), { shoulderL: [0, 0, 0.5], shoulderR: [0, 0, -0.5] }), { yaw: 0.3 }).onGround([4.6, y, z - 3], [0.2, -1], { len: 1.4, lift: 0.06 }).face('open', { open: 1 }); H.visible = true; H.set({ t: g, wav: 1 }).pose(A.addPose({ shoulderL: [0, 0, 2.4], shoulderR: [0, 0, -2.4], elbowL: [0, 0, 0.3], elbowR: [0, 0, -0.3] }, { shoulderL: [0, 0, 0.3 * wob(g, 3)], shoulderR: [0, 0, -0.3 * wob(g, 3, 1)] })).onGround([0, 0.1, num([[52.3, 92], [54.5, 62]], g)], [0, -1], { size: 2.6, len: 1.05 }).face('roar', { open: 1 });
  }
  if (cut === 'b') { const lk = num([[54.5, -0.5], [54.85, 0.5, E.io], [55.2, 0]], g), idea = ramp(g, 54.9, 55.1); ry = 0.1; pose = A.addPose(A.blendPose({ ...A.POSES.alert, head: [-0.2, lk, 0] }, { ...A.POSES.pointUp, head: [-0.12, 0, 0] }, idea), idl); ex = idea > 0.4 ? 'surprised' : 'thinking'; S.visible = false; }
  if (demo) {                                                             // one light: one long shadow. Light from every side: nothing left
    z = 0; x = 0; ry = 0.25; pose = A.addPose({ ...A.POSES.stand, shoulderL: [0, 0, 0.3], shoulderR: [0, 0, -0.3], head: [cut === 'c' ? 0.2 : -0.1, 0.4 * wob(g, 0.35), 0] }, idl); ex = cut === 'c' ? 'thinking' : 'surprised'; const all = [S, ...more], L = ORDER.slice(0, 6), n = L.reduce((q, i) => q + each[i], 0), fade = 1 - ramp(g, 58.0, 58.75);
    all.forEach((m, i) => { const [lx, lz] = LAMPS[L[i]], e = each[L[i]]; m.visible = e > 0.01 && fade > 0.01; m.set({ t: g, alpha: 0.88 * e * fade / Math.max(1, 0.75 + n * 0.25), wav: 0.08 }).pose({ ...A.POSES.stand, shoulderL: [0, 0, 0.3], shoulderR: [0, 0, -0.3] }).onGround([0, y, 0], [-lx, -lz], { len: 1.7, lift: 0.04 + i * 0.012 }).face('open', { open: i ? 0 : 1, a: fade * (cut === 'c' ? 1 : 1 - ramp(g, 57.1, 57.6)) }); });
  }
  if (what) {                                                             // "but then my own shadow goes too... and so do I" (in his head: pale picture)
    x = -1.95; z = 1; ry = 0.75; const gone = cut === 'e' ? num([[60.3, 0], [61.75, 0.98, E.in2]], g) : 1, back = ramp(g, 63.35, 63.5); pose = A.addPose({ ...A.POSES.relaxed, head: [0, 0.35, 0], shoulderL: [-0.9 * ramp(g, 60.5, 61.2), 0, -0.1], elbowL: [-0.3, 0, 0] }, idl); ex = cut === 'e' ? 'scared' : 'sad';
    S.pose(A.addPose({ shoulderL: [-0.85, 0, 0.1], elbowL: [-0.9, 0, 0], shoulderR: [-0.85, 0, -0.1], elbowR: [-0.9, 0, 0], head: [0.35 * (1 - ramp(g, 60.9, 61.3)), 0, 0] }, A.idle(g + 1, 1)))  .solid([2.05, y, 1], -0.55, { k: 1 }).set({ dis: gone }).face('sad', { open: 1, a: 1 - ramp(g, 60.9, 61.5) }); S.visible = gone < 0.97;
    if (cut === 'f') { x = 0; z = 1; ry = 0; body = num([[62.1, 1], [63.4, 0.03, E.io]], g); pose = A.addPose({ torso: [0.06, 0, 0], head: [0.32 - 0.35 * ramp(g, 62.8, 63.2), 0, 0], shoulderL: [-0.9, 0, -0.05], elbowL: [-0.8, 0, 0], shoulderR: [-0.9, 0, 0.05], elbowR: [-0.8, 0, 0] }, idl); hands = { elbowR: 0.4 * body, elbowL: 0.42 * body }; S.visible = false; }
    Q.u.sat.value = 0.8; Q.u.vig.value = 0.66; Q.u.tint.value.set(0.96, 0.98, 1.08); }
  O.place(g, x, z, ry, pose, ex, { y, shadow: demo ? 1.2 : 2.0 * Math.max(0.05, body) }); G.set(body, hands);
  if (cut === 'a') { rig(camera, [[52.3, { p: [16, 34, 82], l: [0, 2, 20], f: 50, r: 0.05 }], [53.5, { p: [6, 84, 72], l: [0, 0, 5], f: 57, r: 0.03 }], [54.5, { p: [2, 98, 52], l: [0, 0, 3], f: 57 }]], g); Q.dof(100, 0.02, 100, 1); }
  if (cut === 'b') { rig(camera, [[54.5, { p: [1.8, 4.4, 16.0], l: [0.2, 5.0, 6], f: 38 }], [55.36, { p: [1.0, 4.4, 14.6], l: [0.0, 5.2, 6], f: 36 }]], g); Q.dof(dist(camera, [0, 5, 6]), 0.4, 8, 0.3); }
  if (cut === 'c') { rig(camera, [[55.36, { p: [-3.0, 12.5, 25], l: [0.3, 3.6, -2.0], f: 47 }], [56.95, { p: [-1.6, 13.0, 24], l: [0.4, 3.4, -2.0], f: 47 }]], g); Q.dof(dist(camera, [0, 2, 0]), 0.1, 8, 0.6); }
  if (cut === 'd') { const q = mix(-0.32, 0.5, (g - 56.95) / 2.9); rig(camera, [[56.95, { p: [Math.sin(q) * 33, 27, Math.cos(q) * 33], l: [0, 1.6, -4], f: 50 }], [59.84, { p: [Math.sin(q) * 27, 19, Math.cos(q) * 27], l: [0, 2.6, -2], f: 46 }]], g); Q.dof(dist(camera, [0, 2, 0]), 0.1, 8, 0.6); }
  if (cut === 'e') { rig(camera, [[59.84, { p: [0.6, 5.0, 20.4], l: [0.0, 3.5, 1], f: 38 }], [61.95, { p: [1.0, 4.8, 18.6], l: [0.1, 3.5, 1], f: 38 }]], g); Q.dof(dist(camera, [0, 4, 1]), 0.3, 8, 0.3); }
  if (cut === 'f') { rig(camera, [[61.95, { p: [-0.8, 5.0, 14.4], l: [0, 4.0, 1], f: 36 }], [63.7, { p: [0, 5.0, 12.8], l: [0, 4.1, 1], f: 36 }]], g); Q.dof(dist(camera, [0, 4, 1]), 0.4, 8, 0.3); }
}
