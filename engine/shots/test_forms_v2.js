// Test: everything in lib/forms_v2.js + lib/wheel_v2.js. t = 0 front, 1 bow aim, 2 bat contact, 3 pets, 4 second form, 5 wheels, 6 pity wheel
import * as F2 from '../lib/forms_v2.js';
import { createRival } from '../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../lib/viewer.js';
import { createWheelV2, PITY_FACE } from '../lib/wheel_v2.js';
export default {
  duration: 7, mood: 'studio', bloom: 0.5,
  setup({ scene, lib }) {
    lib.ground(scene, { color: 0x4a4a58 });
    const man = createViewer({ name: '@แมน', accent: VIEWER_ACCENTS.green }); scene.add(man.root);
    const red = createRival(); scene.add(red.root);
    const k = { slime: F2.slimeKit(scene, man), earth: F2.earthOrbit(scene, man), bow: F2.bowKit(scene, man), wake: F2.awakenKit(man), demon: F2.demonKit(scene, red), bat: F2.batKit(scene, red), cat: F2.catKit(scene), cat2: F2.catKit(scene), cat3: F2.catKit(scene), frog: F2.frogKit(scene) };
    const w = [createWheelV2(), createWheelV2()]; w.forEach((x, i) => { x.root.position.set((i - 0.5) * 8, 0, 0); scene.add(x.root); });
    return { man, red, k, w };
  },
  update(t, { camera, actions: A }, { man, red, k, w }) {
    const s = Math.floor(t + 1e-6), wheels = s >= 5, big = s === 4 ? 1.55 : 1;
    man.root.position.set(-3.2, 0, 0); man.root.rotation.y = 0.45; red.root.position.set(3.2, 0, 0); red.root.rotation.y = -0.45; man.root.scale.setScalar(big);
    man.root.visible = red.root.visible = !wheels;
    const on = wheels ? 0 : 1, u = 0.5;
    man.setPose(A.addPose(s === 1 ? { torso: [0, -0.9, 0], head: [0, 0.9, 0], hipL: [-0.3, 0, 0.1], hipR: [0.3, 0, -0.1] } : s === 4 ? A.POSES.fightReady : A.POSES.relaxed, A.idle(t))); man.setExpression('determined');
    red.setPose(s === 2 ? { torso: [0.1, k.bat.torsoTurn(u), 0], hipL: [-0.4, 0, 0.1], hipR: [0.4, 0, -0.1] } : A.addPose(A.POSES.relaxed, A.idle(t + 1))); red.setExpression('smirk');
    k.slime.set(on, t, { bulk: s === 4 ? 2 : 1 }); k.earth.update(t, on && s !== 1); k.wake.set(s === 4 ? 1 : 0, t); k.demon.set(on, t);
    k.bow.update({ k: on && s !== 4 ? 1 : 0, aim: s === 1 ? 1 : 0, pull: 1 }); k.bat.update({ k: on, u, swingK: s === 2 ? 1 : 0 });
    k.cat.group.position.set(-1.4, 0, 3.4); k.cat.group.rotation.y = 0.4; k.cat.set(on, t, { sit: 1 }); k.cat2.group.position.set(1.0, 0, 4.4); k.cat2.group.rotation.y = -0.2; k.cat2.set(s === 3 ? 1 : 0, t, { sit: 1, yawn: 1 }); k.cat3.group.position.set(0, 4.2, 2); k.cat3.group.rotation.y = 0.9; k.cat3.set(s === 3 ? 1 : 0, t, { leap: 1, claw: 1 });
    k.frog.group.position.set(3, 0, 4); k.frog.group.rotation.y = -0.4; k.frog.set(on, t, { croak: s === 3 ? 1 : 0, tongueTo: F2.V(-0.5, 2.4, 5), tongueK: s === 3 ? 1 : 0 });
    w.forEach((x, i) => x.update(t, { show: wheels ? 1 : 0, face: s === 6 ? PITY_FACE : i, angle: 0.5 + i, winner: s === 6 ? 9 : i ? 3 : 0, win: 1 }));
    const c = s === 3 ? { p: [0, 3.2, 12], l: [0, 2.2, 3], f: 40 } : wheels ? { p: [0, 4.5, 20], l: [0, 4, 0], f: 62 } : { p: [0, 5, 20], l: [0, big > 1 ? 4.6 : 3.4, 0], f: big > 1 ? 58 : 46 };
    camera.position.set(...c.p); camera.fov = c.f; camera.updateProjectionMatrix(); camera.lookAt(...c.l);
  },
};
