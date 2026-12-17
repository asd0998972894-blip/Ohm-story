// THE MORNING AFTER: Ohm walks out of the forest into his burnt village; smoke still rises. Side tracking -> wide.
import * as W from '../../lib/world.js';
import { dur, palmMark, setCam, L3 } from './common.js';
export default {
  duration: dur(18), mood: 'sunset', bloom: 0.45,
  setup({ scene, createOhm, lib, lights }) {
    lights.key.position.set(-14, 6, -10); lights.key.intensity = 2.2; lights.key.color.set(0xffb878); lights.hemi.intensity = 0.7;
    scene.background.set(0xd89070); scene.fog.color.set(0xc08a74); scene.fog.near = 30; scene.fog.far = 140;
    const v = W.ruinedVillage(scene, lib, { seed: 41 })   // (intact:false put a smoke puff inside the camera; the two extra ruins below carry "only ruins remain");
    // review: two burnt, roofless houses in the camera's view so "only ruins remain" reads on screen
    const extra = [[-10.5, -30, 0.5], [9.5, -37, -0.4]].map(([x, z, ry], i) => {
      const h = W.house(scene, x, z, { wall: 0x3a332c, roof: 0x16120e, ry, s: 1.0, lit: false });
      h.children.forEach((o) => { if (o.position.y > 3.2) o.visible = false; }); h.rotation.z = i ? 0.04 : -0.03;
      return [W.smoke(scene, { x, y: 5, z, size: 4, h: 20, seed: 20 + i, color: 0x55504c, opacity: 0.5 }), W.fire(scene, { x: x + 0.5, y: 0.3, z: z + 1, n: 6, size: 0.6, h: 0.8, spread: 2, light: 3, seed: 30 + i })];
    });
    const ohm = createOhm(); ohm.root.rotation.y = 0; scene.add(ohm.root);
    palmMark(ohm).set(0.5);
    const ash = lib.particles(scene, { count: 300, area: 40, height: 14, color: 0x9a8a80, size: 0.08, seed: 3 });
    return { v, ohm, ash, extra };
  },
  update(t, { camera, actions: A }, { v, ohm, ash, extra }) {
    extra.forEach(([sm, fi]) => { sm.update(t); fi.update(t, 0.8); });
    const D = dur(18), wk = A.progress(t, 0, D - 0.6, (x) => x);
    ohm.root.position.set(1.5, 0, A.lerp(-32, -16, wk));
    const stopK = A.progress(t, D - 1.0, D);
    ohm.setPose(A.addPose(A.blendPose(A.walk(t, { speed: 0.75 }), A.POSES.sad, stopK), { head: [0.15, Math.sin(t * 0.8) * 0.3, 0] }));
    ohm.setExpression('sad', A.isBlinking(t));
    v.update(t); ash.update(t, { fall: 0.6, drift: 0.8 });
    const z = ohm.root.position.z, k = A.progress(t, 0, D, A.ease.inOut);
    // review: side track so Ohm's face reads, then pull wide on the burnt village ahead of him
    // review: open on Ohm's face as he leaves the forest (front 3/4), then crane back and up so the roofless, smoking houses flank him
    const k2 = A.progress(t, 2.2, D, A.ease.inOut);
    const p0 = [5.5, 4.2, z + 9], p1 = [7, 9.0, z + 22], l0 = [1.3, 4.3, z], l1 = [-1.5, 3.5, z - 8];
    setCam(camera, L3(A, p0, p1, k2), L3(A, l0, l1, k2), A.lerp(38, 54, k2), t);
  },
};
