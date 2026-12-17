// S16 30.32-33.67 "แล้วเรียนรู้ที่จะใช้ชีวิต ด้วยสองมือของตัวเอง" : night rooftop, the crystal beam far away.
// Ohm trains alone (punch combo), camera orbits him.
import * as W from './common.js';
const { THREE, F, A } = W;

export default {
  duration: 3.35, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city0 = { preset: 'night', lampFocus: [0, 10], lampLights: 3 };
    // pick a left-row roof near z = 18 for Ohm
    const city = W.buildCity(ctx, { ...city0, shadowCenter: [-21, 20, 18], shadowSize: 20 });
    const b = city.rows.L.filter((x) => x.z > 4 && x.z < 46).reduce((best, x) => (x.h > best.h ? x : best));
    const roofY = b.h;
    const ohm = createOhm(); ohm.root.position.set(-20.5, roofY, b.z); ohm.root.rotation.y = 1.2; scene.add(ohm.root);
    // a clean concrete pad so his feet sit on something flat (roof props can be uneven)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(7, 0.3, 7), new THREE.MeshStandardMaterial({ color: 0x5a5856, roughness: 0.9 }));
    pad.position.set(-20.5, roofY + 0.15 - 0.3, b.z); pad.receiveShadow = true; scene.add(pad);
    ohm.root.position.y = roofY + 0.0;
    const dust = F.particles(scene, { count: 60, origin: [-20.5, roofY, b.z], area: [1.2, 0.1, 1.2], height: 0.8, size: 0.6, rate: 0.5, spread: 0.6, converge: 0,
      hot: new THREE.Color(0x8a8480), mid: new THREE.Color(0x6a6460), cool: new THREE.Color(0x4a4644), opacity: 0.18, smoke: true, seed: 12 });
    const rim = new THREE.PointLight(0x9fb4ff, 110, 24, 1.5); rim.position.set(-15, roofY + 7, b.z + 6); scene.add(rim);
    const bulb = new THREE.PointLight(0xffc98a, 60, 16, 1.6); bulb.position.set(-23.6, roofY + 5.5, b.z - 2.2); scene.add(bulb);
    const bm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd9a0).multiplyScalar(4) })); bm.position.copy(bulb.position); scene.add(bm);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.5), new THREE.MeshStandardMaterial({ color: 0x2a2a2a })); pole.position.set(-23.6, roofY + 2.75, b.z - 2.2); scene.add(pole);
    return { city, ohm, roofY, z0: b.z };
  },
  update(t, ctx, { city, ohm, roofY, z0 }) {
    const T = t + 30.32; city.tick(T);
    const c = [-20.5, roofY, z0];
    ohm.setPose(A.addPose(A.punchCombo(T, 0.42), A.idle(T, 0.3))); ohm.setExpression('determined', A.isBlinking(T));
    const k = A.progress(t, 0, 3.35, A.ease.inOut), a = A.lerp(-0.85, 0.15, k), R = A.lerp(12.5, 13.5, k);
    W.cam(ctx, t, [c[0] + Math.sin(a) * R, roofY + A.lerp(5.0, 7.0, k), c[2] + Math.cos(a) * R], [c[0] + 1, roofY + 2.9, c[2] - 2], 50);
  },
};
