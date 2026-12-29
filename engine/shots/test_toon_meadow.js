// Test: the open country of the toon world by day (lib/flora.js, lib/masonry.js). Ohm walks out of an old stone gate along a flagstone path,
// stops in the meadow, looks around and waves. Shows real grass blades and wild flowers, chiselled rocks, trees, ruins and
// ridged mountains, and Ohm from far away to close up.
import * as T from '../lib/toonworld.js';
import { rng } from '../lib/stage.js';

const pathX = (z) => Math.sin(z * 0.055) * 2.2;                       // the path bends gently
const clear = (list, x, z, d) => list.every(([a, b]) => Math.hypot(a - x, b - z) > d);

export default {
  duration: 9,
  mood: 'day',
  bloom: 0.15,
  setup({ scene, stage, createOhm, lights }) {
    const mode = 'day';
    T.toonLighting(stage, lights, mode); T.toonSky(scene, { mode, cloudCover: 0.2 });
    T.mountains(scene, { mode, radius: 520, height: [95, 210], seed: 5 });
    const ground = T.toonGround(scene, { mode, size: 1300, flatRadius: 90, hill: 15 }), h = ground.userData.heightAt, r = rng(21);

    // the old gate, broken pillars and fallen blocks
    const S = new T.Painter(16384), stone = { color: 0xb9ae9c, dark: 0x7d756e }, gate = -17, feet = [], loose = [];
    T.stoneArch(S, { x: pathX(gate), z: gate, span: 6.4, h: 7.4, w: 1.7, ring: 1.35, seed: 4, ...stone }); for (const s of [-1, 1]) feet.push([pathX(gate) + s * 4.05, gate, 1.35, 3.4]);
    for (const [x, z, y, broken] of [[-8.6, -7.5, 5.6, 1], [8.2, -9.5, 3.0, 1], [-9.8, -27, 7.6, 0], [10.4, -28, 4.4, 1], [-7.6, -41, 3.4, 1], [9.0, -43, 7.0, 0]]) { T.stonePillar(S, { x, z, h: y, w: 1.5, ry: x * 0.03, seed: 9 + Math.abs(x) * 3, cap: !broken, broken: !!broken, ...stone }); feet.push([x, z, 1.2, 3.0]); }
    for (const [x, z, w, y, d, ry, rz] of [[6.0, -8.0, 1.5, 1.1, 1.3, 0.5, 0.06], [-6.4, -5.6, 1.3, 0.9, 1.2, -0.4, -0.10], [10.6, -8.2, 1.2, 0.8, 1.5, 1.1, 0.0], [-10.8, -9.6, 1.6, 1.0, 1.2, 0.3, 0.05]]) { S.box(w, y, d, 0xb0a594, x, y * 0.42, z, { ry, rz, b: 0.08 }); loose.push([x, z, 0.75, 2.2]); }
    for (let z = 14; z > -62; z -= 0.98) { const a = Math.atan(0.121 * Math.cos(z * 0.055)); T.paveRect(S, { x: pathX(z), z, w: 3.4 + r() * 0.5, l: 0.96, ry: a, size: 0.96, y: 0.07, gap: 0.04, bevel: 0.045, color: 0xb7ab97, seed: 40 + Math.round(-z * 3), spread: 0.14, wobble: 0.02 }); }
    S.build(scene);

    // rocks, bushes and trees: nothing on the path
    const free = (x, z, d = 5) => Math.abs(x - pathX(z)) > d && clear(feet, x, z, d * 0.7), stones = [[5.4, 3.4, 1.0], [6.8, 4.4, 0.5], [-5.2, 1.4, 1.35], [-6.9, 2.6, 0.6], [12.5, -14, 2.3], [-14, -16, 2.8], [16, -30, 3.2], [-17, -36, 3.4]], bush = [[-11.5, -3], [11.8, -4.5], [-13.5, -22], [14, -21], [-12, -33], [6.6, -21.5], [-6.5, -20.5]], round = [[-17, -11], [18, -13], [-20, -30], [22, -34], [-15, -48], [16, -52]], pines = [];
    for (let i = 0; i < 330; i++) { const a = r() * 6.283, d = 62 + r() * 190, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z < 24 && free(x, z, 16)) pines.push([x, z]); }
    T.toonTrees(scene, { positions: pines, kind: 'pine', mode, scale: [2.4, 4.4], heightAt: h }); T.toonTrees(scene, { positions: round, kind: 'round', mode, scale: [2.0, 2.9] });
    T.bushes(scene, { positions: bush, mode, scale: [1.2, 2.0] }); T.rocks(scene, { positions: stones, mode });
    const lawn = T.grassField(scene, {
      mode, region: [0, -60, 420], height: h, mask: (x, z) => { const d = Math.abs(x - pathX(z)); return z > 16 || z < -64 ? 1 : Math.min(1, Math.max(0, (d - 1.95) / 0.9)); },
      discs: [...feet, ...loose, ...round.map(([x, z]) => [x, z, 1.0, 5]), ...bush.map(([x, z]) => [x, z, 1.2, 3.4]), ...stones.map(([x, z, s]) => [x, z, s * 0.9, s * 2])],
    });
    lawn.shade(ground);

    const dof = T.cinematicDOF(stage, { focus: 20, aperture: 0.00006, maxblur: 0.003 });
    const ohm = createOhm(); scene.add(ohm.root);
    return { ohm, dof };
  },
  update(t, { camera, actions: A, lib }, { ohm, dof }) {
    T.tick(t);
    // walk out of the gate and stop at z = 0 (one stride of A.walk = 3.7, so the feet do not slide)
    const stop = 4.4, pace = 1.15, step = 3.7, u = Math.min(t, stop), slow = A.progress(t, stop - 0.7, stop, A.ease.inOut), z = -(stop - u) * pace * step;
    const turn = Math.atan(0.121 * Math.cos(z * 0.055)); ohm.root.position.set(pathX(z), 0.09, z); ohm.root.rotation.y = turn + 0.28 * A.progress(t, 3.9, 4.8);
    const stand = A.poseAt([[4.2, 'relaxed'], [5.0, 'relaxed'], [5.6, 'lookUp'], [6.4, 'lookUp'], [7.0, 'wave'], [9, 'wave']], t);
    let pose = A.blendPose(A.walk(t, { speed: pace }), stand, slow);
    if (t > 6.9) { const w = Math.sin((t - 6.9) * 8.5) * A.progress(t, 6.9, 7.4); pose = A.addPose(pose, { shoulderR: [0, 0, w * 0.13], elbowR: [0, 0, w * 0.16] }); }
    ohm.setPose(A.addPose(pose, A.idle(t))); ohm.setExpression(t > 5.2 && t < 6.6 ? 'surprised' : 'happy', A.isBlinking(t));
    lib.cameraAt(camera, [
      [0, { pos: [-4.6, 1.0, 9.5], look: [0.6, 6.6, -22], fov: 46 }],         // low in the grass
      [3.0, { pos: [-3.0, 3.6, 12.5], look: [0.4, 5.4, -14], fov: 41 }],
      [5.0, { pos: [1.5, 4.7, 7.6], look: [0.05, 4.62, 0], fov: 32 }],        // close: hair, face, stitches
      [6.3, { pos: [1.1, 4.7, 7.2], look: [0.05, 4.66, 0], fov: 32 }],
      [9, { pos: [-1.6, 5.6, 17.5], look: [-0.5, 6.7, -8], fov: 43 }],        // back out: the whole valley
    ], t);
    dof.focus = camera.position.distanceTo(ohm.root.position);
  },
};
