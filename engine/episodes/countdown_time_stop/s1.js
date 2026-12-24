// Scene 1 (0 - 4.1 s): the hook. The whole town is frozen in the middle of a jump and only Ohm moves. Ends with time running back.
import * as THREE from 'three';
import { createWorld, rig, num, pick, steps, ramp, STOP, V, E, dist } from './world.js';
import { ohmActor, sparkBurst, wob } from './fx.js';
export default { duration: 4.1, mood: 'mystery', setup(ctx) {
  const W = createWorld(ctx, { crowd: 'countdown' }), O = ohmActor(ctx, W); const c = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), new THREE.MeshStandardMaterial({ color: 0xffd23e, side: THREE.DoubleSide, emissive: 0xffa020, emissiveIntensity: 0.7 })); c.castShadow = true; ctx.scene.add(c); return { W, O, chip: c, sp: sparkBurst(ctx.scene, { count: 26, color: 0xffd060, speed: 5, life: 0.8, size: 0.35 }) }; },
update(t, { camera, actions: A, stage }, { W, O, chip, sp }) {
  const g = t, back = ramp(g, 3.35, 4.1), lt = STOP - 2.6 * Math.pow(back, 1.6), rw = g > 3.35;
  const cold = rw ? 1 - ramp(g, 3.35, 3.75) : 1; W.focus(0, 2, 40); W.update(g, { lt, cold, clock: [23, 59, 59.9 - 40 * back], sky: cold });
  // Ohm walks up between the frozen people, looks around and pokes a piece of confetti that hangs in the air
  const z = num([[0, -11.5], [1.55, -5.2, E.lin], [2.15, -2.6, E.out], [3.35, -2.6], [4.1, -8.5, E.in]], g), d = z + 11.5, moving = g < 1.95 || g > 3.4, amt = moving ? 1 : 1 - ramp(g, 1.95, 2.2);
  const look = num([[0, 0.55], [0.55, -0.6], [1.2, 0.5], [1.75, 0.1], [2.1, -0.15], [2.8, 0.0], [3.2, 0.45]], g), poke = num([[2.0, 0], [2.32, 1, E.out], [2.75, 1], [3.05, 0.25]], g);
  const pose = A.addPose(A.addPose(steps(d, { amount: amt }), { head: [-0.12 + poke * 0.1, look, 0] }), A.addPose({ shoulderR: [-1.72 * poke, 0.18 * poke, -0.05 * poke], elbowR: [-0.12 * poke, 0, 0], torso: [0, 0.16 * poke, 0] }, A.idle(g)));
  O.place(g, 0.1, z, 0, pose, pick([[0, 'surprised'], [1.7, 'neutral'], [2.35, 'happy']], g)); O.watch.set(g * 2.2, 1.25);
  const u = Math.max(0, g - 2.34), kick = rw ? 0 : 1 - Math.exp(-u * 1.6); chip.visible = !rw || g < 3.6; chip.position.set(-0.75 - 0.5 * kick, 4.62 + 1.1 * kick, z + 2.05 + 1.5 * kick); if (g < 2.15) chip.position.z = -2.6 + 2.05; chip.rotation.set(0.5 + u * 9 * Math.exp(-u * 0.8), 0.4 + u * 6 * Math.exp(-u), 0.2); sp.set(u > 0 && !rw ? u : -1, V(-0.75, 4.62, z + 2.05), stage.height);
  W.hide(g < 1.55 ? [[8, 16, 6]] : [[2, 9, 6]]);
  if (g < 1.55) rig(camera, [[0, { p: [8.0, 2.6, 21], l: [-1.2, 20, -26], f: 63 }], [1.55, { p: [2.6, 2.9, 16.4], l: [-0.5, 22, -32], f: 61 }, E.lin]], g);
  else rig(camera, [[1.55, { p: [-5.6, 3.0, 9.4], l: [-0.3, 5.2, -3.6], f: 52 }], [3.35, { p: [3.4, 3.9, 9.6], l: [-0.4, 5.1, -3.0], f: 48 }, E.io], [4.1, { p: [1.5, 34, 6], l: [0, 80, -76], f: 40 }, E.in]], g);
  const P = W.post; P.dof(dist(camera, g < 1.55 ? [0, 4, z] : [0, 4.6, z]), g < 1.55 ? 0.12 : rw ? 0 : 0.75); P.u.zoom.value.set(0.5, 0.55, 0.16 * Math.sin(Math.PI * back)); P.u.chroma.value = 0.02 * back * (1 - back) * 4; P.flash(ramp(g, 3.92, 4.1) * 0.55, [0.75, 0.88, 1]); P.u.fade.value = 1;
} };
