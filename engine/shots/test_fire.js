// Test: climax effects. The street is burning, Volt blasts lightning into it (the fire flares up),
// Ohm walks into the fire and every flame within reach of his path goes out (null-field ring + shock sphere).
import * as THREE from 'three';
import * as C from '../lib/city.js';
import * as F from '../lib/fx.js';
import { createNPC, NPC_PRESETS } from '../lib/npc.js';

export default {
  duration: 5,
  mood: 'mystery',
  bloom: 0.6,
  setup({ scene, stage, createOhm, lights }) {
    C.cityAtmosphere(stage, lights, { preset: 'night', shadowCenter: [0, 0, -10], shadowSize: 30 });
    const batch = C.createBatch();
    C.cobbleStreet(scene, { zFrom: 50, zTo: -80 });
    C.cityRow(batch, scene, { side: 1, x: 15, zFrom: 40, zTo: -70, seed: 6 });
    C.cityRow(batch, scene, { side: -1, x: 15, zFrom: 40, zTo: -70, seed: 14 });
    const lampPos = []; for (let z = 30; z > -70; z -= 17) { lampPos.push([12.3, z]); lampPos.push([-12.3, z - 8.5]); }
    C.streetLamps(batch, scene, { positions: lampPos, lights: 2, focus: [0, 10] });
    batch.flush(scene);
    C.setCityPower(0.35, 'street');                                   // fire knocked out half the street lights

    const ohm = createOhm(); scene.add(ohm.root);
    const volt = createNPC(NPC_PRESETS.volt); volt.root.position.set(-4.5, 0, 3); volt.root.rotation.y = Math.PI - 0.45; scene.add(volt.root);
    const fx = {
      street: F.streetFire(scene, { center: [0, 0, -14], size: [11, 12], height: 7 }),
      bolt: F.lightning(scene, { color: 0xb46cff, width: 0.09, branches: 2 }),
      ring: F.groundRing(scene, { color: 0x8a7cff, radius: 3.2, width: 0.25 }),
      wave: F.shockSphere(scene, { color: 0x9a8cff }),
      ash: F.embers(scene, { center: [0, 0, -12], area: [12, 0, 14], height: 14, count: 250 }),
    };
    return { ohm, volt, fx };
  },
  update(t, { camera, actions: A }, { ohm, volt, fx }) {
    // Ohm walks from behind the camera line into the fire (toward -z, his back to us)
    const z = 6 - t * 3.4, x = 0.5;
    ohm.root.position.set(x, 0, z); ohm.root.rotation.y = Math.PI;
    ohm.setPose(A.addPose(A.walk(t, { speed: 0.95 }), A.idle(t, 0.3))); ohm.setExpression('determined', A.isBlinking(t));
    volt.setPose(A.POSES.pushHand); volt.setExpression('angry', false);

    // low camera behind Ohm, rising slowly
    camera.position.set(2.5, A.lerp(4.0, 6.0, t / 5), A.lerp(30, 14, t / 5));
    camera.fov = 40; camera.updateProjectionMatrix();
    camera.lookAt(x - 0.5, 4.0, A.lerp(-6, -14, t / 5));
    F.shake(camera, t, t < 2 ? 0.12 : 0.04);
    camera.updateMatrixWorld();
    F.fxTick(t, camera);

    // lightning into the fire for the first 2 s makes it flare; after that Ohm's path puts it out
    volt.root.updateMatrixWorld(true);
    const zapOn = t < 2.0 ? 1 : 0;
    fx.bolt.update(t, camera, [[volt.handWorld('R'), new THREE.Vector3(-1, 1, -12)]], { intensity: zapOn });
    const flare = 1 + 0.45 * A.progress(t, 0.3, 1.8) * zapOn;
    fx.street.update(t, { intensity: flare, killA: [x, 0, 6], killB: [x, 0, z], killRadius: 3.6 });
    fx.ring.update({ center: ohm.root.position, radius: 3.4 + Math.sin(t * 3) * 0.2, intensity: 1 });
    const wk = A.progress(t, 3.0, 4.6, A.ease.out);
    fx.wave.update({ center: [x, 3, z], radius: 2 + wk * 26, intensity: (t > 3.0 ? 1 - wk : 0) * 1.6 });
  },
};
