// Cover plate for this episode: Ohm looks down in shock, his shadow has left the chalk line and sneaks away with its eyes wide open.
// Render a still: node render_ep.mjs thumb.js ../../../episodes/2026-12-26_shadow_ran_away/thumbnail/plate.jpg --at 0 --cols 1
// The title text is added afterwards (episodes/2026-12-26_shadow_ran_away/thumbnail/thumb.html).
import * as THREE from 'three';
import { createLane, castLane, OUTLINE, rig, dist, V, PI, stand, reach } from './world.js';
export default { duration: 4, mood: 'day', setup(ctx) {
    const W = createLane(ctx, {}), C = castLane(ctx, W, { at: [-3.7, 6.2], dir: [0.52, -0.85], len: 1.3 }); const front = new THREE.DirectionalLight(0xfff0dc, 0.8); front.position.set(4, 10, 30); ctx.scene.add(front, front.target); ctx.scene.traverse((o) => { if (o.isMesh && o.material.color?.r > 0.5 && o.material.color.b < 0.2 && o.geometry.boundingBox === null) o.visible = false; });      // the yellow road dashes are out of the picture here, and would shine through the pavement as a hairline
    return { W, C }; },
  update(_, { camera, actions: A }, { W, C }) {
    const g = 40, { O, S, Ch, K } = C, y = C.y, [ox, oz] = C.at, Q = W.post; W.L.focus(0, 0, 34); W.update(g, {}); W.dust.points.visible = false; C.white.visible = C.black.visible = false;
    O.place(g, ox, oz, 0.42, { ...A.POSES.shocked, head: [0.12, 0.35, 0.05], shoulderL: [-0.55, 0, 0.75], elbowL: [-0.9, 0, 0] }, 'surprised', { y, shadow: 2.3, blink: false });
    // the shadow tiptoes out of its line
    const p = { ...OUTLINE(A), shoulderL: [0, 0, 2.72], elbowL: [0, 0, 0.35], shoulderR: [0, 0, -0.55], elbowR: [0, 0, 0.75], hipL: [0, 0, 0.34], kneeL: [0, 0, -0.35], hipR: [0, 0, -0.16], head: [0, 0, 0.14] };      // bye-bye
    S.set({ t: g, wav: 0.35 }).pose(p, { yaw: 0, tilt: 0.1 }).onGround([ox + 5.5, y, oz - 0.1], [0.12, -1], { size: 1.3, len: 1.75 }).face('wide', { open: 1, x: -0.6, y: -0.3 }); Ch.set({ line: 1 });
    stand(K, g, 40, 0, 0, A.POSES.stand, 'smile', { y });
    rig(camera, [[0, { p: [-1.0, 16.5, 25.0], l: [-0.7, 1.0, 1.7], f: 38.5, r: 0.02 }], [9, { p: [-1.0, 16.5, 25.0], l: [-0.7, 1.0, 1.7], f: 38.5, r: 0.02 }]], 0, { life: 0 }); Q.u.bloom.value *= 0.7; Q.dof(dist(camera, [0, 2, oz]), 0.2, 6, 0.3);
  } };
