// Test: night city lot + shadow fighters (heavy/red vs slim/cyan) with Ohm in the middle. Snow on.
import * as THREE from 'three';
import * as C from '../../lib/city.js';
import * as N from '../../lib/nature.js';
import { createFighter, afterimages } from '../../lib/fighter.js';
import * as F from '../../lib/fight.js';

export const RED = 0xff3b1f, CYAN = 0x48d6ff;

// shared environment builder for every shot of this episode
export function buildLot(ctx, { snow = true, snowOnGround = 0.25 } = {}) {
  const { scene, stage, lights } = ctx;
  // moonlight key (cool, soft shadows) + dim sky fill; warm lamps do the rest
  lights.key.color.set(0x9fb4ff); lights.key.intensity = 1.1; lights.key.position.set(-8, 18, 10);
  Object.assign(lights.key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 70 }); lights.key.shadow.camera.updateProjectionMatrix();
  lights.hemi.color.set(0x5a6a9a); lights.hemi.groundColor.set(0x0c0c12); lights.hemi.intensity = 0.55;
  lights.rim.color.set(0x7a8cff); lights.rim.intensity = 0.9; lights.rim.position.set(0, 8, -12);
  lights.fill.color.set(0x2a3050); lights.fill.intensity = 0.35;
  stage.renderer.toneMappingExposure = 1.15;
  stage.grade.uniforms.tint.value.set(0.97, 0.99, 1.06);
  scene.fog = new THREE.FogExp2(0x161c30, 0.011);
  N.sky(scene, { top: 0x04060e, horizon: 0x26304e, ground: 0x0a0b10, sunDir: [0.3, 0.35, -1], sunColor: 0xc8d4ff, sunSize: 0.9993, glow: 0.25 });
  C.nightEnvironment(stage.renderer, scene);
  C.asphalt(scene, { size: 70, wet: 0.6, snow: snow ? snowOnGround : 0, seed: 11 });
  C.warehouse(scene, { x: -4, z: -32, w: 40, h: 9, d: 14, color: 0x6a7480, seed: 3, windows: 0.65 });
  C.warehouse(scene, { x: 22, z: -14, w: 18, h: 9, d: 12, rotY: -Math.PI / 2.4, color: 0x6a5e52, seed: 9, door: false, windows: 0.2 });
  C.warehouse(scene, { x: -24, z: -8, w: 16, h: 8, d: 12, rotY: Math.PI / 2.3, color: 0x4d5a66, seed: 5, windows: 0.3, wallLight: 0x9fc8ff });
  C.fence(scene, { from: [-17, -18], to: [16, -18] });
  C.streetLamp(scene, { x: -7.5, z: -10, h: 8.5, arm: 1.6, intensity: 200 });
  C.streetLamp(scene, { x: 7.5, z: -10, h: 8.5, arm: -1.6, intensity: 200, color: 0xffd6a0 });
  C.streetLamp(scene, { x: 0, z: -22, h: 9, arm: 1.4, intensity: 160, color: 0xb8d0ff });
  C.skyline(scene, { radius: 120, count: 70, arc: [Math.PI * 0.6, Math.PI * 1.4], tint: 0x161b2a });
  C.barrier(scene, { x: -11, z: 3, rotY: 0.3 }); C.barrier(scene, { x: 12, z: 1, rotY: -0.2 });
  C.drum(scene, { x: 13.5, z: -3, seed: 2 }); C.drum(scene, { x: 14.6, z: -2.2, color: 0x6a2a22, seed: 3 }); C.drum(scene, { x: -13, z: -2, color: 0x3a5a3a, seed: 4 });
  const mist = C.groundMist(scene, { count: 16, area: [44, 26], center: [0, 0, -6], opacity: 0.06 });
  const flakes = snow ? C.snowfall(scene, { count: 3500, area: [36, 16, 34], center: [0, 0, -4], size: 0.11 }) : null;
  return { tick(t) { mist.update(t); flakes?.update(t); } };
}

export default {
  duration: 6,
  mood: 'mystery',
  bloom: 0.55,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const env = buildLot(ctx);
    const taiju = createFighter({ build: 'heavy', rim: RED, strength: 1.9 });
    const izana = createFighter({ build: 'slim', rim: CYAN, strength: 1.9 });
    taiju.root.position.set(-3.7, 0, -6); taiju.root.rotation.y = 0.4;
    izana.root.position.set(3.7, 0, -6); izana.root.rotation.y = -0.4;
    scene.add(taiju.root, izana.root);
    const ghosts = afterimages(scene, { build: 'slim', rim: CYAN, n: 3, gap: 0.06 });
    C.lightPool(scene, { x: -3.7, z: -6, radius: 4, color: RED, opacity: 0.3 });
    C.lightPool(scene, { x: 3.7, z: -6, radius: 4, color: CYAN, opacity: 0.3 });
    const ohm = createOhm(); ohm.root.position.set(0, 0, 0); scene.add(ohm.root);
    // soft front key so Ohm's face reads at night
    const face = new THREE.SpotLight(0xffe2c0, 90, 40, 0.35, 0.8, 1.2); face.position.set(3, 9, 16); face.target = ohm.root; scene.add(face);
    return { env, taiju, izana, ghosts, ohm };
  },
  update(t, { camera, actions: A }, { env, taiju, izana, ghosts, ohm }) {
    env.tick(t);
    // heavy: slow, grounded, rolls shoulders; crack of a flex at ~3.2s
    const tj = F.fightTrack([[0, 'brawler'], [2.8, 'brawler'], [3.3, 'flex', A.ease.out], [4.3, 'flex'], [4.9, 'brawler']], t);
    taiju.setPose(A.addPose(tj, F.bounce(t, { speed: 0.45, amount: 0.8 })));
    // slim: light stance, quick side-step left-right (ghosts trail it)
    const drive = (f, tt) => {
      const step = Math.sin(Math.max(0, tt - 1.2) * 3.2) * 0.9 * A.progress(tt, 1.0, 1.6);
      f.root.position.set(3.7 + step * 0.8, 0, -6); f.root.rotation.y = -0.4;
      f.setPose(A.addPose(F.FIGHT_POSES.loose, F.bounce(tt, { speed: 1.4 })));
    };
    drive(izana, t);
    ghosts.update(t, drive, A.progress(t, 1.0, 1.6));
    // Ohm: arms crossed, looks to the red side, then the cyan side, then at camera
    const look = t < 2 ? A.lerp(0, 0.55, A.progress(t, 0.6, 1.4)) : t < 4 ? A.lerp(0.55, -0.55, A.progress(t, 2.2, 3.0)) : A.lerp(-0.55, 0, A.progress(t, 4.2, 4.9));
    ohm.setPose(A.addPose(A.addPose(A.poseAt([[0, 'relaxed'], [4.3, 'relaxed'], [4.9, 'alert']], t), A.idle(t)), { head: [0, look, 0], torso: [0, look * 0.25, 0] }));
    ohm.setExpression(t > 4.4 ? 'determined' : 'serious', A.isBlinking(t));
    // low push-in from wide to medium-wide, slight rise
    const k = A.progress(t, 0, 6, A.ease.inOut);
    camera.fov = A.lerp(46, 38, k); camera.updateProjectionMatrix();
    camera.position.set(A.lerp(-1.5, 0.4, k), A.lerp(1.2, 2.2, k), A.lerp(24, 16.5, k));
    camera.lookAt(0, A.lerp(4.8, 4.2, k), -2);
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
