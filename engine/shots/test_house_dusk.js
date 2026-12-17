// Test: lib/architecture.js exterior. Ohm walks up to a lit house at dusk and the front door swings open.
import * as THREE from 'three';
import * as N from '../lib/nature.js';
import * as A from '../lib/architecture.js';

const SUN = [-0.6, 0.06, -1];   // low sun behind the house, warm horizon

export default {
  duration: 6, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, createOhm, lib, lights }) {
    lights.key.color.set(0xffb070); lights.key.intensity = 2.4; lights.key.position.set(-30, 22, -20);
    Object.assign(lights.key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 160 });
    lights.key.shadow.camera.updateProjectionMatrix();
    lights.key.shadow.bias = -0.0005; lights.key.shadow.normalBias = 0.08;   // wide shadow camera: avoid acne on big walls
    lights.hemi.color.set(0x8fa6e0); lights.hemi.groundColor.set(0x3a3020); lights.hemi.intensity = 1.0;
    lights.rim.color.set(0xffd2a8); lights.rim.intensity = 1.1; lights.rim.position.set(10, 8, 20);
    lights.fill.intensity = 0.45;
    stage.renderer.toneMappingExposure = 1.1;
    scene.fog = new THREE.FogExp2(0xb08a7a, 0.006);
    N.sky(scene, { top: 0x2a3f7a, horizon: 0xff9a5c, ground: 0x4a3a30, sunDir: SUN, glow: 0.8 });
    A.environment(stage, { kind: 'sky', top: 0x2a3f7a, horizon: 0xff9a5c, ground: 0x3a3a2a, sun: SUN, sunColor: 0xffc890, intensity: 0.55 });

    A.lawn(scene, { size: 140 });
    const home = A.house(scene, { x: 0, z: -6, w: 8.5, d: 7, floors: 2, roof: 'gable', lit: 0.8, wallColor: 0xeadfc8, roofColor: 0x7a3426, chimney: true, seed: 3 });
    A.house(scene, { x: -14, z: -12, w: 7, d: 6, roof: 'thai', stilts: 1.8, wall: 'planks', wallColor: 0x8a6440, roofColor: 0x6a3020, lit: 0.5, seed: 9 });
    A.fence(scene, { x: -4, z: 1.2, length: 6 }); A.fence(scene, { x: 4, z: 1.2, length: 6 });
    A.streetLamp(scene, { x: 2.6, z: 2.0, rotY: Math.PI / 2 });
    A.plant(scene, { x: 1.6, z: -2.0, h: 1.0 }); A.plant(scene, { x: -1.6, z: -2.0, h: 1.0, seed: 5 });

    const r = lib.rng(4), trees = [];
    for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 160, z = -40 - r() * 60; trees.push([x, z]); }
    N.forest(scene, { positions: trees, seed: 2, kind: 'broadleaf', variants: 4 });
    N.grassField(scene, { count: 14000, area: [-20, 20, -8, 24], avoid: (x, z) => Math.abs(x) < 2.2 || z < -8, seed: 3 });
    const ohm = createOhm(); scene.add(ohm.root);
    return { ohm, home };
  },
  update(t, { camera, actions: Ac }, { ohm, home }) {
    N.tick(t);
    const [dx, dz] = home.userData.doorWorld;
    const walkK = Ac.progress(t, 0, 3.6, (k) => k);
    const z = Ac.lerp(dz + 24, dz + 2, walkK);
    ohm.root.position.set(dx, 0, z); ohm.root.rotation.y = Math.PI;
    const walking = t < 3.6 ? 1 : 1 - Ac.progress(t, 3.6, 4.0);
    let pose = Ac.blendPose(Ac.POSES.relaxed, Ac.walk(t), walking);
    pose = Ac.addPose(pose, Ac.idle(t, 1 - walking));
    ohm.setPose(pose); ohm.setExpression(t < 4 ? 'neutral' : 'surprised', Ac.isBlinking(t));
    home.userData.door.userData.setOpen(Ac.progress(t, 4.0, 5.4, Ac.ease.out));
    const k = Ac.progress(t, 0, 6, Ac.ease.inOut);
    camera.fov = Ac.lerp(40, 34, k); camera.updateProjectionMatrix();
    camera.position.set(Ac.lerp(-16, 9, k), Ac.lerp(4, 5.5, k), dz + Ac.lerp(40, 16, k));   // arc from the left to a 3/4 view of the door
    camera.lookAt(Ac.lerp(-8, dx, k), Ac.lerp(9, 5.5, k), Ac.lerp(dz - 8, z, k));
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
