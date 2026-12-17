// Test: supporting cast (lib/npc.js) + power effects (lib/fx.js) on the city street at night.
// Front: Blaze (fire hands), Ohm (null-field ring), Pip (fire out of control). Back: Volt (lightning fist), Skye (levitating).
// Crowd behind, a flyer with a trail overhead, a burning street + fireball in the distance.
import * as THREE from 'three';
import * as C from '../lib/city.js';
import * as F from '../lib/fx.js';
import { createNPC, randomNPC, NPC_PRESETS } from '../lib/npc.js';

const CROWD_POSES = ['stepBack', 'pity', 'laughPoint', 'cheer', 'stepBack', 'cower', 'relaxed', 'pity'];
const CROWD_FACES = ['scared', 'pity', 'laugh', 'happy', 'surprised', 'scared', 'neutral', 'sad'];

export default {
  duration: 5,
  mood: 'mystery',
  bloom: 0.6,
  setup({ scene, stage, createOhm, lib, lights }) {
    C.cityAtmosphere(stage, lights, { preset: 'night', shadowCenter: [0, 0, -6], shadowSize: 30 });
    const batch = C.createBatch();
    C.cobbleStreet(scene, { zFrom: 50, zTo: -80 });
    C.cityRow(batch, scene, { side: 1, x: 15, zFrom: 40, zTo: -70, seed: 4 });
    C.cityRow(batch, scene, { side: -1, x: 15, zFrom: 40, zTo: -70, seed: 12 });
    const lampPos = []; for (let z = 30; z > -70; z -= 17) { lampPos.push([12.3, z]); lampPos.push([-12.3, z - 8.5]); }
    C.streetLamps(batch, scene, { positions: lampPos, lights: 4, focus: [0, 0] });
    const spans = []; for (let z = 26; z > -66; z -= 13) spans.push([[-14.6, 16.5, z], [14.6, 16.5, z - 6.5]]);
    C.stringLights(scene, { spans, bulbs: 20, sag: 1.8 });
    batch.flush(scene);

    const ohm = createOhm(); ohm.root.position.set(0, 0, -1); scene.add(ohm.root);
    const cast = {
      blaze: createNPC(NPC_PRESETS.blaze), skye: createNPC(NPC_PRESETS.skye), volt: createNPC(NPC_PRESETS.volt), pip: createNPC(NPC_PRESETS.pip),
    };
    cast.blaze.root.position.set(-4.2, 0, 3.0); cast.blaze.root.rotation.y = 0.5;
    cast.pip.root.position.set(4.2, 0, 3.5); cast.pip.root.rotation.y = -0.4;
    cast.volt.root.position.set(-3.6, 0, -6.5); cast.volt.root.rotation.y = 0.3;
    cast.skye.root.position.set(5.0, 2.6, -6.5); cast.skye.root.rotation.y = -0.3;
    Object.values(cast).forEach((c) => scene.add(c.root));
    const crowd = [];
    for (let i = 0; i < 8; i++) {
      const n = createNPC(randomNPC(100 + i)); n.root.position.set(-7 + i * 2.0 + (i % 2) * 0.4, 0, -12 - (i % 3) * 1.6); n.root.rotation.y = (i - 3.5) * -0.06;
      scene.add(n.root); crowd.push(n);
    }
    const flyer = createNPC(randomNPC(7, { topColor: 0x2a8a8a, expression: 'smile' })); scene.add(flyer.root);

    const fx = {
      blazeL: F.fire(scene, { size: 0.9, height: 1.6 }), blazeR: F.fire(scene, { size: 0.9, height: 1.6, light: false, seed: 4 }),
      pipL: F.fire(scene, { size: 1.6, height: 3.2, radius: 0.5, seed: 8 }), pipR: F.fire(scene, { size: 1.6, height: 3.2, radius: 0.5, light: false, seed: 9 }),
      bolt: F.lightning(scene, { color: 0xb46cff, width: 0.06, branches: 1 }),
      lev: F.levitateFx(scene, { color: 0xbfeaff }),
      nullRing: F.groundRing(scene, { color: 0x8a7cff, radius: 2.6, width: 0.22 }),
      street: F.streetFire(scene, { center: [0, 0, -40], size: [10, 7], height: 7 }),
      ball: F.fireball(scene),
      trail: F.trail(scene, { color: 0x9fdcff, width: 0.22, length: 0.8 }),
      embers: F.embers(scene, { center: [0, 0, -10], area: [12, 0, 25], height: 16, count: 300 }),
    };
    return { ohm, cast, crowd, flyer, fx };
  },
  update(t, { camera, actions: A }, { ohm, cast, crowd, flyer, fx }) {
    // camera first: effects need its fov/position this frame
    camera.position.set(A.lerp(1.5, -1.0, t / 5), A.lerp(9.5, 10.5, t / 5), A.lerp(30, 27, t / 5));
    camera.fov = 40; camera.updateProjectionMatrix();
    camera.lookAt(0, 4.2, -6);
    camera.updateMatrixWorld();
    F.fxTick(t, camera);

    ohm.setPose(A.addPose(A.POSES.stand, A.idle(t))); ohm.setExpression('serious', A.isBlinking(t));
    const { blaze, skye, volt, pip } = cast;
    blaze.setPose(A.addPose(A.POSES.castFire, A.idle(t + 1))); blaze.setExpression('smile', A.isBlinking(t, 1));
    volt.setPose(A.addPose(A.POSES.fistUp, A.idle(t + 2))); volt.setExpression('smirk', A.isBlinking(t, 2));
    const hv = A.hover(t, { amp: 0.3 });
    skye.root.position.y = 2.6 + hv.y; skye.root.rotation.z = hv.sway;
    skye.setPose(A.addPose(A.POSES.levitate, A.idle(t + 3))); skye.setExpression('happy', false);
    pip.setPose(A.addPose(A.POSES.cower, { torso: [Math.sin(t * 20) * 0.03, 0, 0] })); pip.setExpression('scared', A.isBlinking(t, 3));
    crowd.forEach((n, i) => {
      const p = A.POSES[CROWD_POSES[i]] || {};
      n.setPose(A.addPose(p, CROWD_FACES[i] === 'laugh' ? A.laughBounce(t) : A.idle(t + i)));
      n.setExpression(CROWD_FACES[i], A.isBlinking(t, i + 4));
    });
    // flyer crosses overhead (body horizontal, superman pose)
    const fp = (tt) => new THREE.Vector3(A.lerp(-16, 16, tt / 5), 17 + Math.sin(tt * 1.5) * 0.8, A.lerp(-14, -10, tt / 5));
    flyer.root.position.copy(fp(t)).add(new THREE.Vector3(0, -2.5, 0));
    flyer.root.rotation.set(-Math.PI / 2 + 0.15, 0, 0); flyer.root.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
    flyer.setPose(A.POSES.fly); flyer.setExpression('smile', false);

    for (const c of [...Object.values(cast), flyer]) c.root.updateMatrixWorld(true);
    fx.blazeL.update({ origin: blaze.handWorld('L') }); fx.blazeR.update({ origin: blaze.handWorld('R') });
    const surge = 1 + 0.35 * Math.sin(t * 5) * Math.sin(t * 2.3);
    fx.pipL.update({ origin: pip.handWorld('L'), intensity: surge }); fx.pipR.update({ origin: pip.handWorld('R'), intensity: surge });
    fx.bolt.update(t, camera, F.auraPairs(volt.handWorld('R'), 1.3, 4, t));
    fx.lev.update(t, skye.root.position);
    fx.nullRing.update({ center: ohm.root.position, radius: 2.6 + Math.sin(t * 2) * 0.15, intensity: 0.9 });
    fx.street.update(t, { intensity: 1 });
    fx.ball.update(t, (tt) => new THREE.Vector3(A.lerp(9, -9, ((tt % 2.5) / 2.5)), 6 + Math.sin(tt * 2) * 0.5, -30 + ((tt % 2.5) / 2.5) * 6));
    fx.trail.update(t, camera, (tt) => fp(tt).add(new THREE.Vector3(-3.2, -2.5, 0)));
  },
};
