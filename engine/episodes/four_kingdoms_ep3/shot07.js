// PALM: Ohm says nothing - he opens his palm (35.12) and white light flares (36.4); the guards stagger back
// (39.1). Low front angle between the guards' backs, gate side looking out over the bridge (33.30-39.88).
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, setCam, L3, palmMark } from './common.js';
import { gateSet, guardPose, GUARD_X, GUARD_Z, OHM_Z } from './shot06.js';
export default {
  duration: dur(7), mood: 'sunset', bloom: 0.6, aperture: 0.0008,
  setup({ stage, scene, createOhm, lib, lights }) {
    const S = gateSet(scene, lights, stage);
    const ohm = createOhm(); ohm.root.position.set(0, 0, OHM_Z); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const mark = palmMark(ohm, { size: 0.16 });
    const flare = W.shieldBurst(W.ohmHand(ohm, 'L'), { r: 1.6 }); flare.group.position.set(0, -1.0, 0.4);
    const big = W.haloSprite(0xffffff, 10); scene.add(big);
    const pl = new THREE.PointLight(0xeef4ff, 0, 60, 1.2); scene.add(pl);
    return { ...S, ohm, mark, flare, big, pl, hp: new THREE.Vector3() };
  },
  update(t, { camera, actions: A }, { G, guards, embers, ohm, mark, flare, big, pl, hp }) {
    G.update(t + 33.3, 0); embers.update(t);
    const raise = A.progress(t, 1.2, 2.1, A.ease.out), open = A.progress(t, 1.8, 2.5, A.ease.out);
    const flash = A.progress(t, 3.05, 3.35, A.ease.out), fade = A.progress(t, 3.6, 6.2, A.ease.inOut);
    const arm = { shoulderL: [-1.55, 0.25, 0.05], elbowL: [-0.15, 0, 0], torso: [-0.05, 0, 0], head: [-0.04, 0, 0] };
    ohm.setPose(A.addPose(A.blendPose(A.POSES.stand, arm, raise), A.idle(t)));
    ohm.setExpression(t > 3.0 ? 'determined' : 'serious', A.isBlinking(t));
    mark.set(open * (1 + flash * 0.8) * (1 - fade * 0.4), t);
    flare.update(t, flash * 0.8, fade * 0.7);
    W.ohmHand(ohm, 'L').getWorldPosition(hp); big.position.copy(hp).add(new THREE.Vector3(0, 0, -0.6));
    big.material.opacity = flash * (1 - fade) * 0.55 + open * 0.25; big.scale.setScalar(3 + flash * 9 * (1 - fade * 0.6));
    pl.position.copy(hp); pl.intensity = open * 5 + flash * (1 - fade * 0.8) * 22;
    const back = A.progress(t, 5.1, 6.4, A.ease.out);
    guards.forEach((g, i) => {
      const s = i ? 1 : -1; g.root.position.set(s * (GUARD_X + back * 1.4), 0, GUARD_Z - back * 2.4); g.root.rotation.y = s * 0.14;
      const p = A.addPose(guardPose(A, i, 1 - back, t), { torso: [-0.25 * Math.max(flash * (1 - fade), back), 0, 0], head: [-0.2 * back, 0, 0] });
      g.setPose(p); g.spear.children[0].rotation.z = s * 0.75 * (1 - back);
    });
    const k = A.progress(t, 0, dur(7), A.ease.inOut), sh = flash * (1 - flash) * 4 * 0.12;
    setCam(camera, [A.lerp(-2.9, -2.3, k) + Math.sin(t * 40) * sh, A.lerp(3.0, 3.3, k), A.lerp(2.5, 5.0, k)], [A.lerp(0.6, 0.2, k), A.lerp(4.3, 4.6, k), OHM_Z], 40, t);
  },
};
