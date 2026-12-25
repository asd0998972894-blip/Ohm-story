// Cover plate for this episode: Ohm shows the map with TWO kinds of prints; behind him, in the golden mist, stands the thing with the horns.
// Render a still: node render_ep.mjs thumb.js ../../../episodes/2026-12-25_living_map/thumbnail/plate.jpg --at 0 --cols 1
// The title text is added afterwards (episodes/2026-12-25_living_map/thumbnail/thumb.html).
import * as THREE from 'three';
import { createJungle, mistWall } from './jungle.js';
import { createMap, RED } from './map.js';
import { V, PI, rig, ohmActor, addPose, POSES, clearOf, reach } from './kit.js';
import { createShadow } from './cast.js';
const PRINT = (g, x, y, a, s, side, red) => { g.save(); g.translate(x, y); g.rotate(a + PI / 2); g.translate(side * 12 * s, 0); g.scale(s, s); g.fillStyle = red ? RED : '#1c0f0c'; g.beginPath(); g.ellipse(0, -9, 10, 15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(side * -1, 15, 7.5, 8, 0, 0, 7); g.fill(); if (!red) { g.strokeStyle = '#e9d2a0'; g.lineWidth = 2.2; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(-8, -9 + i * 5); g.lineTo(8, -9 + i * 5); g.stroke(); } } g.restore(); };   // the same shoes as on the map, only bigger
const WAY = new THREE.CatmullRomCurve3([V(120, 800), V(262, 690), V(418, 610), V(520, 500), V(540, 370), V(560, 250)]), TRAIL = [[0.10, 0], [0.25, 0], [0.40, 0], [0.55, 0], [0.70, 0], [0.85, 0], [0.99, 0], [0.05, 1], [0.19, 1], [0.33, 1], [0.47, 1], [0.61, 1], [0.75, 1], [0.89, 1]];

export default { duration: 4, mood: 'day', setup(ctx) {
    const path = (z) => 1.8 * Math.sin((z - 6) * 0.052), W = createJungle(ctx, { seed: 17, z0: -40, z1: 96, path, keep: clearOf([[0, -4, 9], [0, 4, 9], [4, 12, 6], [-4, 12, 6]], (x, z, k) => !(z > 12 && z < 62 && Math.abs(x - path(z)) < (k === 'trunk' ? 13 : k === 'banana' ? 12 : 9))) }), O = ohmActor(ctx, W.cs), M = createMap(ctx.scene, { w: 3.5, glow: 0.12, tone: 0xe6d6c8 });
    const S = createShadow(ctx.scene, { scale: 3.3 }), mist = [mistWall(ctx.scene, { w: 150, h: 70, color: [1.0, 0.72, 0.30] }), mistWall(ctx.scene, { w: 120, h: 30, color: [1.0, 0.62, 0.24] })], lamp = new THREE.PointLight(0xfff0dc, 9, 15, 1.4); ctx.scene.add(lamp); return { W, O, M, S, mist, lamp }; },
  update(_, { camera }, { W, O, M, S, mist, lamp }) {
    const g = 40, P = W.post, C = { p: [0.35, 3.9, -10.6], l: [0.05, 6.35, 0], f: 55, r: 0.015 }; rig(camera, [[0, C], [9, C]], 0, { life: 0 });
    O.place(g, -0.1, 0, PI + 0.1, { ...addPose(POSES.shocked, {}), torso: [0.02, 0, 0.03], head: [0.06, -0.16, -0.05] }, 'scared', { y: 0.3, blink: false });
    M.group.visible = true; M.group.rotation.set(-0.22, PI + 0.06, 0.05, 'YXZ'); M.group.position.set(0.0, 2.15, -2.35); M.group.scale.setScalar(1); M.bend(g, { k: 0.12, flap: 0.012 }); M.group.updateMatrixWorld(true);
    M.paint({ t: g, sun: 0.52, me: null, red: null, girl: 0, extra: (c) => { TRAIL.forEach(([u, k], i) => { const p = WAY.getPointAt(u), d = WAY.getTangentAt(u), a = Math.atan2(d.y, d.x), o = k ? -96 : 0; PRINT(c, p.x - d.y * o, p.y + d.x * o, a, k ? 2.5 : 2.6, i % 2 ? 1 : -1, k); }); } });
    reach(O.joints, 'L', M.group.localToWorld(V(M.w / 2 - 0.05, 0.35, 0.12))); reach(O.joints, 'R', M.group.localToWorld(V(-M.w / 2 + 0.05, 0.35, 0.12)));
    S.root.position.set(0.6, 0.6, 15); S.root.rotation.set(-0.06, PI, 0.02); S.setPose({ shoulderL: [-0.35, 0, 2.2], shoulderR: [-0.35, 0, -2.2], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [-0.1, 0, 0] }); S.set(1, -2, g);
    mist[0].set(g, 0.30, 0, 15, 24, camera); mist[1].set(g, 0.05, 0, 3, 9, camera); lamp.position.set(-1.6, 6.4, -7.5);
    W.L.focus(0, 2, 22); W.L.fillFrom(0, 8, -30); W.update(g, camera, { b: 'late', k: 0.7, dusk: 0.15, shaft: 0.08, fog: 0.6, dim: 0.92 });
    P.dof(camera.position.distanceTo(V(0, 4.6, -1.4)), 0.35, 7, 0.55);
  } };
