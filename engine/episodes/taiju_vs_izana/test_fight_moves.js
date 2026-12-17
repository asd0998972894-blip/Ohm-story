// Test: heavy (red) throws a big right, slim (cyan) slips with after-images and counters; heavy staggers.
import * as THREE from 'three';
import { createFighter, afterimages } from '../../lib/fighter.js';
import * as F from '../../lib/fight.js';
import { buildLot, RED, CYAN } from './test_vs_lineup.js';

export default {
  duration: 5,
  mood: 'mystery',
  bloom: 0.6,
  setup(ctx) {
    const { scene } = ctx;
    const env = buildLot(ctx);
    const taiju = createFighter({ build: 'heavy', rim: RED, strength: 1.9 });
    const izana = createFighter({ build: 'slim', rim: CYAN, strength: 1.9 });
    scene.add(taiju.root, izana.root);
    const ghosts = afterimages(scene, { build: 'slim', rim: CYAN, n: 4, gap: 0.035, opacity: 0.4 });
    const front = new THREE.SpotLight(0xdfe6ff, 60, 40, 0.5, 0.8, 1.2); front.position.set(2, 10, 14); front.target.position.set(0, 3, 0); scene.add(front, front.target);
    return { env, taiju, izana, ghosts };
  },
  update(t, { camera, actions: A }, { env, taiju, izana, ghosts }) {
    // slow motion around the moment the punch misses
    const s = F.slowmo(t, 1.25, 2.45, 0.3);
    env.tick(s);
    // heavy: big right hand at 0.9s (scene time), whiffs, then eats the uppercut at ~1.9 and staggers back
    const hit = F.strike(s, 0.8, 'brawler', 'punchR', { windup: 'windupR', wind: 0.35, snap: 0.14, hold: 0.25, back: 0.4 });
    const stag = A.progress(s, 1.95, 2.25, A.ease.out), rec = A.progress(s, 3.0, 3.8);
    let tp = A.blendPose(hit.pose, F.FIGHT_POSES.staggered, stag * (1 - rec));
    taiju.setPose(A.addPose(tp, F.bounce(s, { speed: 0.5, amount: 0.6 })));
    const push = A.lerp(0, -1.4, stag) ;
    taiju.root.position.set(-2.3 + push + A.progress(s, 0.8, 1.3) * 0.6, 0, 0); taiju.root.rotation.y = Math.PI / 2;
    // slim: slips to its right (away from the punch) then steps in with an uppercut
    const drive = (f, tt) => {
      const pose = F.fightTrack([[0, 'loose'], [1.05, 'loose'], [1.3, 'slipR', A.ease.out], [1.7, 'slipR'], [1.85, 'duck', A.ease.out], [2.0, 'uppercutR', A.ease.out], [2.6, 'uppercutR'], [3.4, 'loose']], tt);
      const dz = A.lerp(0, -1.3, A.progress(tt, 1.05, 1.3, A.ease.out)) * (1 - A.progress(tt, 1.8, 2.0));
      const dx = A.lerp(0, -0.9, A.progress(tt, 1.8, 2.0, A.ease.out)) * (1 - A.progress(tt, 2.8, 3.6));
      f.root.position.set(2.2 + dx, 0, dz); f.root.rotation.y = -Math.PI / 2;
      f.setPose(A.addPose(pose, F.bounce(tt, { speed: 1.4, amount: tt > 1 && tt < 3 ? 0 : 1 })));
    };
    drive(izana, s);
    const fast = Math.max(A.progress(s, 1.0, 1.15) * (1 - A.progress(s, 1.5, 1.7)), A.progress(s, 1.75, 1.85) * (1 - A.progress(s, 2.1, 2.4)));
    ghosts.update(s, drive, fast);
    izana.setRim(CYAN, 1 + fast * 0.35);
    taiju.setRim(RED, 1 + hit.impact * 0.6);
    // camera: low 3/4 orbit from the front, shaking on the uppercut impact
    const orbit = A.lerp(-0.5, 0.45, A.progress(t, 0, 5, A.ease.inOut));
    const [sx, sy, sr] = F.shake(s, 2.0, { amp: 0.3 });
    const R = 17;
    camera.fov = 40; camera.updateProjectionMatrix();
    camera.position.set(Math.sin(orbit) * R + sx, 2.4 + sy, Math.cos(orbit) * R);
    camera.lookAt(0, 3.4, 0);
    camera.rotation.z += sr;
  },
};
