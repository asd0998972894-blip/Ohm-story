// Test: "the world never ends". The camera turns a full 360° at three heights (low, eye level, drone)
// so every direction is seen out to the horizon. Must pass:  node render.mjs shots/test_horizon_360.js check.png --check-world 24
import * as THREE from 'three';
import * as N from '../lib/nature.js';

const SUN = [0.5, 0.22, 0.8];

export default {
  duration: 9,
  mood: 'day',
  bloom: 0.3,
  setup({ scene, createOhm, lib, lights }) {
    lights.key.position.set(SUN[0] * 40, SUN[1] * 80 + 10, SUN[2] * 40);
    scene.fog = new THREE.FogExp2(0xbfd6ee, 0.0035);   // light haze: far land keeps its detail
    N.sky(scene, { top: 0x2f6fc0, horizon: 0xcfe2f5, ground: 0x6f7a60, sunDir: SUN, glow: 0.5 });
    const land = N.terrain(scene, { size: 200, seg: 200, height: 7, seed: 4 });   // horizon: on by default
    const H = land.heightAt;

    // ONE forest to the horizon: the same trees near and far (only the triangle count drops with distance),
    // with bushes and grass tufts everywhere and dense grass blades close to the camera
    const keepClear = (x, z) => Math.hypot(x - land.pathAt(0), z) < 22 || land.isPath(x, z, 2.5);   // a clearing, to see the forest around
    const woods = N.wildForest(scene, { heightAt: H, outer: 900, avoid: keepClear });
    N.undergrowth(scene, { heightAt: H, outer: 350, avoid: (x, z) => land.isPath(x, z, 0.5) });
    N.grassField(scene, { count: 70000, area: [-24, 24, -24, 24], heightAt: H, avoid: (x, z) => land.isPath(x, z, -0.7), seed: 2 });
    console.log('trees: ' + woods.count);

    const ohm = createOhm(); scene.add(ohm.root);
    return { ohm, land };
  },
  update(t, { camera, actions: A }, { ohm, land }) {
    N.tick(t);
    const x = land.pathAt(0); ohm.root.position.set(x, 0, 0);
    ohm.setPose(A.addPose(A.POSES.relaxed || {}, A.idle(t)));
    ohm.setExpression('happy', A.isBlinking(t));
    // a full 360° turn in each height band: low (1 m), eye level (3 m), drone (35 m)
    const band = Math.min(2, Math.floor(t / 3)), k = (t % 3) / 3;
    const ang = k * Math.PI * 2, H = land.heightAt;                // each band sweeps 360°
    const height = [1.0, 3.0, 35][band], dist = [3, 5, 30][band];
    camera.fov = 40; camera.updateProjectionMatrix();
    camera.position.set(x + Math.sin(ang) * dist, H(x + Math.sin(ang) * dist, Math.cos(ang) * dist) + height, Math.cos(ang) * dist);
    if (band === 2) camera.lookAt(x - Math.sin(ang) * 150, 0, -Math.cos(ang) * 150);   // drone: look out over the land to the horizon
    else camera.lookAt(x + Math.sin(ang) * 80, H(x, 0) + height + 1.5, Math.cos(ang) * 80);   // look outward, away from Ohm, at the horizon
  },
};
