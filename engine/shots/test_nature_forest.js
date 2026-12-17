// Test: blocky Ohm walking through a realistic-looking golden-hour forest (lib/nature.js).
// Same action as demo_forest_walk.js so the two backgrounds can be compared.
import * as THREE from 'three';
import * as N from '../lib/nature.js';

const SUN = [0.28, 0.16, 1];   // low sun behind Ohm (he walks toward -z, the camera looks toward +z)

export default {
  duration: 6,
  mood: 'sunset',
  bloom: 0.45,
  setup({ scene, stage, createOhm, lib, lights }) {
    // --- light: warm low sun as back/rim light, soft cool sky fill, warm bounce on the face
    lights.key.color.set(0xffc27a); lights.key.intensity = 3.4;
    lights.key.position.set(SUN[0] * 30, SUN[1] * 60 + 6, SUN[2] * 30);
    Object.assign(lights.key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, far: 120 });
    lights.key.shadow.camera.updateProjectionMatrix();
    lights.hemi.color.set(0xa9c4ff); lights.hemi.groundColor.set(0x4a5a2a); lights.hemi.intensity = 1.1;
    lights.rim.color.set(0xffe2b0); lights.rim.intensity = 1.0; lights.rim.position.set(-4, 5, -10);   // front soft key on the face
    lights.fill.color.set(0x7a6a8a); lights.fill.intensity = 0.5;
    stage.renderer.toneMappingExposure = 1.05;
    stage.grade.uniforms.tint.value.set(1.04, 1.0, 0.95);
    scene.fog = new THREE.FogExp2(0xd9a676, 0.010);

    N.sky(scene, { top: 0x3567b8, horizon: 0xffb06a, ground: 0x7a6a50, sunDir: SUN, sunColor: 0xffe7b8, glow: 0.6 });
    const land = N.terrain(scene, { size: 200, seg: 240, height: 7, seed: 4 });
    const H = land.heightAt;

    // trees: broadleaf near, pines far for depth
    const r = lib.rng(21), near = [], far = [];
    for (let x = -46; x <= 46; x += 4.2) for (let z = -80; z <= 50; z += 4.2) {
      const px = x + (r() - 0.5) * 3.4, pz = z + (r() - 0.5) * 3.4;
      if (land.isPath(px, pz, 2.8)) continue;
      if (r() < 0.25) continue;                                   // clearings
      (Math.abs(px) < 22 && pz > -45 ? near : far).push([px, pz]);
    }
    N.forest(scene, { positions: near, heightAt: H, seed: 3, kind: 'broadleaf', leaf: 0x4b7a2a, leafVary: 0x93a83c, variants: 5 });
    N.forest(scene, { positions: far, heightAt: H, seed: 8, kind: 'pine', leaf: 0x2f5a2c, leafVary: 0x4f7a34, variants: 3, scale: [0.9, 1.6] });
    // the same forest carries on to the horizon around the hand-placed part (rule: the world never ends)
    N.wildForest(scene, { heightAt: H, outer: 900, avoid: (x, z) => (Math.abs(x) <= 48 && z >= -82 && z <= 52) || land.isPath(x, z, 2.8) });
    N.undergrowth(scene, { heightAt: H, outer: 300, avoid: (x, z) => land.isPath(x, z, 0.5) });

    const rockPos = []; for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 30, z = -r() * 50 + 15; if (!land.isPath(x, z, 0.3)) rockPos.push([x, z]); }
    N.rocks(scene, { positions: rockPos, heightAt: H, seed: 5 });
    const avoid = (x, z) => land.isPath(x, z, -0.7);
    N.grassField(scene, { count: 32000, area: [-14, 14, -30, 16], heightAt: H, avoid, seed: 2 });
    N.flowers(scene, { count: 700, area: [-12, 12, -28, 14], heightAt: H, avoid: (x, z) => land.isPath(x, z, 0.2), seed: 3 });
    N.lightShafts(scene, { count: 9, center: [0, 0, 10], spread: 18, sunDir: SUN.map((v, i) => (i === 1 ? v + 0.25 : v)), opacity: 0.07 });
    const pollen = lib.particles(scene, { count: 600, area: 30, height: 9, color: 0xffe2a8, size: 0.06 });

    const ohm = createOhm(); scene.add(ohm.root);
    return { ohm, pollen, land };
  },
  update(t, { camera, actions: A }, { ohm, pollen, land }) {
    N.tick(t);
    pollen.update(t, { drift: 0.3 });
    const walking = 1 - A.progress(t, 3.2, 3.7);
    const z = 6 - Math.min(t, 3.45) * 3.2, x = land.pathAt(z);
    ohm.root.position.set(x, 0, z);
    ohm.root.rotation.y = Math.PI + Math.atan2(land.pathAt(z - 0.5) - x, 0.5) * -1 + A.lerp(0, -0.25, A.progress(t, 3.9, 4.6, A.ease.out));
    let pose = A.blendPose(A.POSES.alert, A.walk(t, { speed: 1.05 }), walking);
    pose = A.addPose(pose, A.idle(t, 1 - walking));
    if (t > 3.9) pose = A.addPose(pose, { head: [-0.08, A.lerp(0, -0.35, A.progress(t, 3.9, 4.3, A.ease.out)), 0] });
    ohm.setPose(pose);
    ohm.setExpression(t < 3.8 ? 'serious' : 'surprised', A.isBlinking(t));
    // low dolly-back in front of Ohm (sun and light shafts behind him), then a push-in
    const push = A.progress(t, 3.6, 6.0, A.ease.inOut);
    const pos = [x + A.lerp(2.2, 0.9, push), A.lerp(2.7, 4.4, push), z - A.lerp(15, 8.5, push)];
    camera.fov = A.lerp(37, 30, push); camera.updateProjectionMatrix();
    camera.position.set(...pos); camera.lookAt(x, A.lerp(3.8, 4.9, push), z);
    camera.rotation.z += Math.sin(t * 1.3) * 0.003;
  },
};
