// THE ARMY: black-armoured, red-eyed soldiers march into a burning border village.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(15), mood: 'danger', bloom: 0.55,
  setup({ scene, lib, lights }) {
    lights.key.position.set(-6, 12, 14); lights.key.intensity = 2.6; lights.key.color.set(0xff8a5a); lights.hemi.intensity = 0.9; lights.rim.position.set(4, 6, -12); scene.fog.far = 95;
    const v = W.village(scene, lib, { burning: true, seed: 33 });
    const soldiers = [];
    for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) {
      const s = W.createSoldier(); s.root.position.set(-6 + c * 4 + (row % 2) * 1.5, 0, -14 - row * 4.5); scene.add(s.root);
      const sp = W.spear(6.5); sp.position.set(0, -0.4, 0); s.hands.R.add(sp);
      soldiers.push({ s, ph: (row * 4 + c) * 0.37, z0: s.root.position.z });
    }
    const torches = [1, 6, 9].map((i) => { const tc = W.torch(); soldiers[i].s.hands.L.add(tc); tc.position.y = -0.4; return tc.userData.fire; });
    const embers = lib.particles(scene, { count: 400, area: 40, height: 16, color: 0xff7a3a, size: 0.1, seed: 5 });
    return { v, soldiers, torches, embers };
  },
  update(t, { camera, actions: A }, { v, soldiers, torches, embers }) {
    v.update(t); torches.forEach((f) => f.update(t)); embers.update(t, { fall: -1.5, drift: 0.8 });
    soldiers.forEach(({ s, ph, z0 }) => {
      s.root.position.z = z0 + t * 2.2;
      s.setPose(A.addPose(A.walk(t + ph, { speed: 0.9 }), { shoulderR: [-0.5, 0, -0.1], elbowR: [-1.2, 0, 0], shoulderL: [-0.4, 0, 0.1], elbowL: [-1.4, 0, 0] }));
    });
    const k = A.progress(t, 0, dur(15));
    setCam(camera, L3(A, [3, 1.2, 4], [2, 1.5, 12], k), L3(A, [0, 5, -14], [0, 5.5, -2], k), 44, t);
  },
};
