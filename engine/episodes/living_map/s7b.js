// Scene 7b (62.95 - 69.1): the truth. The red footprints are the real little sister. The horns are her pigtails, the scream was "wait for me!" -
// and Ohm cut the bridge in front of her.
import * as THREE from 'three';
import { createRavine, GAP } from './ravine.js';
import { V, PI, rig, reach, ohmActor, personAt, stand, addPose, blendPose, idle, steps, num, pick, ramp, E, kick, smooth, mix, POSES, wob, clamp01, clearOf, KID_HAND } from './kit.js';
import { axeInHands, bubble, crayonIn } from './props.js';
import { createSister, createShadow } from './cast.js';
import { mistWall, WIND } from './jungle.js';
import { letters } from './map.js';
import { T0A } from './times.js';
const T0 = T0A.s7b, KN = { hipL: [-1.5, 0, 0.1], kneeL: [2.35, 0, 0], hipR: [-1.5, 0, -0.1], kneeR: [2.35, 0, 0], hipsY: -1.5 };
export default { duration: T0A.s7c - T0, mood: 'day', setup(ctx) {
    const W = createRavine(ctx, { seed: 9, keep: clearOf([[0, 20, 6], [4, 24, 6], [-4, 9, 6], [0, 28, 5], [3, 31, 5]], (x, z, k) => !(z > 24 && z < 66 && Math.abs(x) < (k === 'trunk' ? 17 : 9))) }), S = createSister(ctx.scene), H = createShadow(ctx.scene, { scale: 4.4 }), O = ohmActor(ctx, W.cs), A = axeInHands(O), cr = crayonIn(S.joints, 'R', 0xe2332a, { len: 0.4, hand: 0.8, s: 1.15 }), cr2 = crayonIn(S.joints, 'R', 0xe2332a, { len: 0.4, hand: 0.8, s: 1.2, rx: PI - 1.3 });
    const mist = [mistWall(ctx.scene, { w: 150, h: 60, color: [1.0, 0.72, 0.34] }), mistWall(ctx.scene, { w: 150, h: 30, color: [1.0, 0.62, 0.3] })], c = document.createElement('canvas'); c.width = 1024; c.height = 820; const q = c.getContext('2d'); letters(['พี่', 'โ', 'อ', 'ม'], { size: 250, weight: 0.04, gap: 0.05, tilt: 0.07, seed: 5 }).draw(q, 512, 250, 1); letters(['ห', 'นี', 'ไ', 'ป', '!'], { size: 290, weight: 0.04, gap: 0.05, tilt: 0.08, seed: 8 }).draw(q, 512, 590, 1); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const slab = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.95, 0.34, 9), new THREE.MeshLambertMaterial({ color: 0xd8cba8, flatShading: true })); st.scale.set(1, 1, 0.8); st.receiveShadow = st.castShadow = true; const tp = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 3.44).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 })); tp.position.y = 0.19; tp.receiveShadow = true; slab.add(st, tp); ctx.scene.add(slab);
    return { W, S, H, O, A, cr, cr2, mist, slab, bub: bubble(ctx.scene, [['พี่', 'โ', 'อ', 'ม', '!'], ['ร', 'อ', 'ด้', 'ว', 'ย']], { w: 6.0, h: 4.6, size: 230 }) }; },
  update(t, { camera }, { W, S, H, O, A, cr, cr2, mist, slab, bub }) {
    const g = T0 + t, P = W.post, cut = pick([[0, 'a'], [63.62, 'b'], [64.5, 'c'], [66.02, 'd'], [67.62, 'e']], g), C1 = 67.98, C2 = 68.4;
    let x = 0, z = 18.6, ry = PI, pose = idle(g), ex = 'sad', y = 0.05; const br = { sway: 1, feet: [], cut: cut === 'e' ? (g > C2 + 0.12 ? g - C2 - 0.12 : null) : 99, tilt: cut === 'e' && g > C1 ? g - C1 : null };
    // ---- a: she writes on a flat stone at the edge, b: her face ----
    slab.position.set(0, 0.1, 15.6); slab.rotation.y = 0.5; slab.visible = cut === 'a' || cut === 'b'; cr.show(cut === 'a'); cr2.show(cut === 'b' || cut === 'c');
    if (cut === 'a' || cut === 'b') { const wr = 1 - ramp(g, 63.42, 63.6); pose = addPose({ ...KN, torso: [mix(0.18, 0.5, wr), 0, 0], head: [mix(-0.1, 0.35, wr), cut === 'b' ? 0.12 * wob(g, 0.8) : 0, 0] }, idle(g * 1.4)); ex = cut === 'a' ? 'neutral' : 'sad'; z = 18.7; }
    // ---- c: horns? no - pigtails ----
    const tilt = cut === 'c' ? num([[64.5, 0], [64.75, 0.0], [64.95, 0.24, E.back], [65.25, 0.24], [65.45, -0.24, E.back], [65.8, -0.2], [66, 0]], g) : 0;
    if (cut === 'c') { z = 20; pose = addPose({ head: [0.02, 0, tilt], torso: [0, 0, tilt * 0.3], shoulderL: [-0.1, 0, 0.22 + Math.max(0, tilt) * 1.0], shoulderR: [-0.1, 0, -0.22 + Math.min(0, tilt) * 1.0] }, idle(g)); ex = 'sad'; }
    // ---- d: running after him and calling ----
    const rd = (g - 66.02) * 7.6; if (cut === 'd') { z = 36 - rd; const up = 0.5 + 0.5 * Math.sin(g * 15); pose = addPose(steps(rd * 1.5, { run: true }), { shoulderL: [-1.5 - 0.5 * up, 0, 0.9], shoulderR: [-1.5 - 0.5 * (1 - up), 0, -0.9], head: [-0.16, 0, 0.05 * Math.sin(g * 15)] }); ex = 'laugh'; y = 0.33 + 0.2 * Math.abs(Math.sin(rd * 0.9)); ex = 'wow'; }
    if (cut === 'e') { const stop = ramp(g, 68.2, 68.5), d2 = (g - 67.62) * 9; z = 14.6 + Math.max(0, 5.4 - d2) + 0.8 * ramp(g, 68.3, 68.6); pose = addPose(blendPose(addPose(steps(d2 * 1.5, { run: true }), { shoulderR: [-1.8, 0, -0.3] }), { shoulderR: [-1.5, 0, -0.2], elbowR: [-0.1, 0, 0], shoulderL: [-0.6, 0, 0.5], torso: [0.12, 0, 0], head: [0.12, 0, 0] }, stop), idle(g)); }
    stand(S, g, x, z, ry, pose, ex, { y }); W.cs.set(1, x, z, 2.6, 0, 0.1); if (cut === 'a') { const wx = 0.95 + 0.22 * Math.sin(g * 21), wz = 15.0 + 0.4 * Math.sin(g * 9); reach(S.joints, 'R', V(wx, 0.75, wz + 0.4), { hand: KID_HAND }); reach(S.joints, 'L', V(-1.3, 0.45, 16.9), { hand: KID_HAND }); } if (cut === 'b') { reach(S.joints, 'R', V(0.8, 1.55, 17.4), { hand: KID_HAND }); reach(S.joints, 'L', V(-0.75, 1.5, 17.3), { hand: KID_HAND }); }
    // ---- her huge shadow on the mist does exactly what she does ----
    const sh = cut === 'c' || cut === 'd'; const sz = cut === 'c' ? 47 : 58 - rd * 0.6; H.root.position.set(cut === 'c' ? 0.2 : 0, cut === 'd' ? 1.0 + 0.5 * Math.abs(Math.sin(rd * 0.9)) : -0.4, sz); H.root.rotation.set(0, PI, 0); H.setPose(pose); H.set(sh ? 1 : 0, 0.2, g); mist[0].set(g, sh ? 0.32 : 0.2, 0, 14, sz + 9, camera); mist[1].set(g, sh ? 0.14 : 0.08, 0, 3, sz - 8, camera);
    // ---- the other side: Ohm with the axe ----
    if (cut === 'e') { const l = num([[67.62, 0.6], [67.8, 1, E.out], [C1, 0, E.in2], [C1 + 0.1, 0], [68.26, 1, E.out], [C2, 0, E.in2], [69, 0]], g); O.place(g, g < C1 + 0.12 ? -2.35 : 2.35, -17.1, 0, addPose(A.pose(l, kick(g, g < C2 ? C1 : C2, 1, 8)), idle(g)), 'determined', { y: 0.05 }); A.grip(); } else O.hide();
    const hp = personAt(S, 'head', 0, 0.55, 0); bub.set(g, cut === 'd' ? num([[66.2, 0], [66.42, 1, E.back], [67.5, 1], [67.62, 0.9]], g) * 0.52 : 0, hp.clone().add(V(-0.3, 2.62, 0)), camera, clamp01((g - 66.25) / 0.7));
    // ---- cameras ----
    if (cut === 'a') rig(camera, [[62.95, { p: [3.5, 9.4, 19.4], l: [0.3, 0.4, 16.0], f: 40 }], [63.62, { p: [3.2, 8.7, 19.7], l: [0.25, 0.6, 16.1], f: 41 }]], g);
    if (cut === 'b') rig(camera, [[63.62, { p: [1.0, 1.5, 11.6], l: [0, 2.0, 18], f: 42 }], [64.5, { p: [0.7, 1.9, 12.8], l: [0, 2.5, 18.2], f: 36 }]], g);
    if (cut === 'c') rig(camera, [[64.5, { p: [0.4, 6.4, 8.0], l: [0.1, 15.6, 47], f: 35 }], [64.98, { p: [0.4, 6.2, 7.8], l: [0.1, 14.8, 47], f: 36 }], [65.4, { p: [0.4, 3.2, 7.2], l: [0, 6.0, 30], f: 47 }, E.io], [66.02, { p: [0.4, 3.1, 7.7], l: [0, 5.4, 30], f: 47 }]], g);
    if (cut === 'd') rig(camera, [[66.02, { p: [1.6, 2.4, z - 11.0], l: [0, 5.0, z + 6], f: 46 }], [67.62, { p: [0.9, 2.2, z - 9.2], l: [0, 5.1, z + 6], f: 46 }]], g, { shake: 0.04 });
    if (cut === 'e') rig(camera, [[67.62, { p: [1.2, 5.8, 28.6], l: [0.5, 2.2, -6], f: 36 }], [68.4, { p: [1.2, 5.4, 27.4], l: [0.5, 1.6, -4], f: 36 }], [69.1, { p: [1.1, 5.8, 26.4], l: [0.4, 0.4, 2], f: 39 }]], g, { shake: 0.1 * Math.max(kick(g, C1, 1, 6), kick(g, C2, 1, 5)) });
    WIND.dir.value.set(0, 0, -1); W.L.focus(0, cut === 'e' ? 0 : z, cut === 'e' ? 34 : 24); if (cut === 'b' || cut === 'c' || cut === 'd') W.L.fillFrom(2, 6, z - 24); W.update(g, camera, { a: 'late', b: 'crimson', k: 0.25, dusk: 0.35, br, gust: cut === 'd' ? 0.5 : 0.2, fog: 0.8, shaft: 0.1 }); if (cut === 'b' || cut === 'c') W.L.lights.fill.intensity *= 1.5;
    if (cut === 'b') P.dof(camera.position.distanceTo(hp), 0.9, 9, 0.1); else if (cut === 'c') P.dof(camera.position.distanceTo(hp), 0.35 * ramp(g, 65.2, 65.5), 9, 0.3); else P.dof(0, 0); P.u.shock.value.w = 0; void GAP; void smooth; void POSES;
  } };
