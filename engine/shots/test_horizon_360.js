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
    scene.fog = new THREE.FogExp2(0xbfd6ee, 0.006);
    N.sky(scene, { top: 0x2f6fc0, horizon: 0xcfe2f5, ground: 0x6f7a60, sunDir: SUN, glow: 0.5 });
    const land = N.terrain(scene, { size: 200, seg: 200, height: 7, seed: 4 });   // horizon: on by default
    const H = land.heightAt;

    // detailed trees near the middle, cheap far trees everywhere else out to the hills
    const r = lib.rng(21), near = [];
    for (let x = -40; x <= 40; x += 4.5) for (let z = -40; z <= 40; z += 4.5) {
      const px = x + (r() - 0.5) * 3, pz = z + (r() - 0.5) * 3;
      if (Math.hypot(px, pz) < 9 || land.isPath(px, pz, 2.5) || r() < 0.3) continue;
      near.push([px, pz]);
    }
    N.forest(scene, { positions: near, heightAt: H, seed: 3, kind: 'broadleaf', variants: 4 });
    N.farForest(scene, { heightAt: H, inner: 42, outer: 420, count: 12000, avoid: (x, z) => (Math.abs(x) < 42 && Math.abs(z) < 42) || land.isPath(x, z, 3) });
    N.grassField(scene, { count: 12000, area: [-10, 10, -10, 10], heightAt: H, avoid: (x, z) => land.isPath(x, z, -0.7), seed: 2 });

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
