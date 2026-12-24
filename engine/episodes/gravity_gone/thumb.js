// Cover plate for this episode: Ohm stands on the road with the glowing stone while the whole town floats away around him.
// Render a still: node render_ep.mjs thumb.js ../../../episodes/2026-12-24_gravity_gone/thumbnail/plate.jpg --at 0 --cols 1
// The title text is added afterwards (episodes/2026-12-24_gravity_gone/thumbnail/thumb.html).
import * as THREE from 'three';
import * as F from '../../lib/floatworld.js';
import { createStreet, ohmActor, makePerson, WHO, rig, dist, reach, V } from './world.js';
// everything that floats is placed in the picture: across, down (0..1), distance from the camera, then the turn
const HOUSE = { 10: [0.90, 0.575, 100, 0.0, -0.75, 0.12], 4: [0.09, 0.545, 112, 0.0, 0.75, -0.11] };
const CAR = { 0: [0.185, 0.335, 36, 0.62, 0.62, -0.22], 1: [0.27, 0.066, 60, 0.95, -0.72, 0.12] };
const ITEM = { box: [0.055, 0.655, 20], ball: [0.93, 0.665, 19], apple: [0.575, 0.432, 18], umbrella: [0.045, 0.10, 34], shoe: [0.55, 0.075, 24], pot: [0.945, 0.40, 26] };
export default { duration: 4, mood: 'day', setup(ctx) {
    const W = createStreet(ctx, { storm: false, sky: { day: { top: 0x0f5fe6, horizon: 0x7fd0ff, cloud: 0xffffff, cloudDark: 0x9cc8f6, cover: 0.34, swirl: 1.6 } } }), O = ohmActor(ctx, W), S = F.heartStone({ size: 0.56 }); ctx.scene.add(S.group);
    const U = makePerson(WHO.uncle); ctx.scene.add(U.root); const bounce = new THREE.DirectionalLight(0xcfe4ff, 0.9); bounce.position.set(-3, -14, 30); const lamp = new THREE.PointLight(0xfff2e4, 30, 17, 1.4); ctx.scene.add(bounce, bounce.target, lamp); return { W, O, S, U, lamp };
  },
  update(_, { camera, actions: A }, { W, O, S, U, lamp }) {
    const g = 40, P = W.post, J = O.joints, C = { p: [0.4, 1.7, 21.6], l: [0.1, 6.55, 6], f: 51, r: 0.02 }; rig(camera, [[0, C], [9, C]], 0, { life: 0 }); W.L.focus(0, 2, 26, { dir: [14, 26, 16] });
    const at = (x, y, d) => V(x * 2 - 1, 1 - y * 2, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(d).add(camera.position); const seen = {};
    W.update(g, { up: 0.85, twist: 1.2, exp: 0.86, spin: 0.05, bench: [0, -90, 0, 0, 0, 0], personFn: () => false,
      houseFn: () => [0, 0, 0], carFn: (c, i) => (CAR[i] ? { p: at(...CAR[i]), r: CAR[i].slice(3) } : { p: V(c.x, -90, c.z), r: [0, 0, 0] }), itemFn: (o) => { const q = ITEM[o.type]; if (!q || seen[o.type]) return [0, -90, 0, 0, 0, 0, 0.01]; seen[o.type] = true; const p = at(...q), n = o.type.length; return [p.x, p.y, p.z, 0.5 + n * 0.3, n * 1.3, 0.6 - n * 0.2]; } });
    W.houses.forEach((h, i) => { const q = HOUSE[i]; if (h.hole) h.hole.visible = false; h.group.visible = !!q; if (q) { h.group.position.copy(at(...q)); h.group.rotation.set(q[3], q[4], q[5]); } }); W.dust.points.visible = false; for (const i in CAR) W.cars[i].group.rotation.set(...CAR[i].slice(3), 'XYZ'); lamp.position.copy(at(0.26, 0.42, 27));
    F.placeInAir(U.root, at(0.82, 0.078, 33), 0.3, -0.4, 2.75, 3); U.setPose(F.floatPose(g, 0.3, 'flail')); U.setExpression('wow');
    const c = W.cat.group; c.visible = true; c.position.copy(at(0.80, 0.478, 13.2)); c.rotation.set(0.2, -0.3, -0.2, 'YXZ'); c.scale.setScalar(0.72); W.cat.update(g, { snore: 1 });

    O.place(g, -0.15, 8, 0.08, { ...A.POSES.alert, head: [-0.04, 0.05, 0.05] }, 'surprised', { blink: false });
    const sp = V(-1.2, 3.3, 9.9); reach(J, 'R', sp.clone().add(V(-0.05, -0.55, -0.1)), { pole: [-0.9, -0.7, -0.4] });
    reach(J, 'L', V(2.3, 2.95, 8.9), { pole: [0.5, -1, -0.4] });
    S.group.position.copy(sp); S.group.rotation.set(0.05, 0.22, 0.04); S.set({ glow: 1.0, push: 0.05 }); S.light.intensity *= 0.45; S.halo.material.opacity *= 0.8; P.u.bloom.value *= 0.75;
    P.dof(dist(camera, [0, 4.5, 9]), 0.25, 6, 0.75);
  } };
