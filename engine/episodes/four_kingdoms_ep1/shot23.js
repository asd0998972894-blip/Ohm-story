// ENDING: outside the temple, Ohm looks at the white light in his palm, then up at us; fade to black, "next episode".
import * as W from '../../lib/world.js';
import { dur, setCam, L3, fitWidth, billboard } from './common.js';
import { ohmHand } from '../../lib/world.js';
export default {
  duration: dur(23), mood: 'mystery', bloom: 0.6,
  setup({ scene, camera, createOhm, lib, lights }) {
    lights.key.position.set(-5, 12, 14);
    W.forest(scene, lib, { seed: 23, zMin: -40, zMax: 20, path: 5 });
    W.temple(scene, { x: 0, z: -26 });
    const ohm = createOhm(); scene.add(ohm.root);
    const hand = ohmHand(ohm, 'L');
    const orb = new W.THREE.Mesh(new W.THREE.SphereGeometry(0.2, 20, 14), W.glowMat(0xffffff, 4)); orb.position.set(0, -0.9, 0.2); hand.add(orb);
    const oh = W.haloSprite(0xdde8ff, 1.4); orb.add(oh);
    const ov = W.screenOverlay(scene, camera);
    const txt = fitWidth(W.textPlane('ติดตามตอนต่อไป', { color: '#ffffff', stroke: '#1a2050', strokeW: 12, glow: '#9ab8ff', sub: 'EP.2' }), 1.5);
    txt.material.depthTest = false; txt.renderOrder = 1001; txt.position.set(0, 0, -6); camera.add(txt);
    const flies = lib.particles(scene, { count: 160, area: 20, height: 8, color: 0xd8f0ff, size: 0.1, seed: 23 });
    return { ohm, orb, oh, ov, txt, flies };
  },
  update(t, { camera, actions: A }, { ohm, orb, oh, ov, txt, flies }) {
    const up = A.progress(t, 0.2, 1.0, A.ease.out), lookUp = A.progress(t, 2.8, 3.6, A.ease.inOut);
    let pose = A.blendPose(A.POSES.relaxed, { shoulderL: [-0.45, -0.3, 0.05], elbowL: [-1.45, 0, 0], head: [0.5, 0.1, 0], torso: [0.05, 0, 0] }, up);
    pose = A.blendPose(pose, { shoulderL: [-0.4, -0.3, 0.05], elbowL: [-1.45, 0, 0], head: [-0.04, 0, 0] }, lookUp);
    ohm.setPose(A.addPose(pose, A.idle(t)));
    ohm.setExpression(lookUp > 0.5 ? 'determined' : 'thinking', A.isBlinking(t));
    oh.material.opacity = 0.6 + Math.sin(t * 3) * 0.2; orb.rotation.set(t, t * 1.3, 0); flies.update(t, { drift: 0.5 });
    const k = A.progress(t, 0, 5.8, A.ease.inOut);
    setCam(camera, L3(A, [1.6, 4.4, 10], [0.6, 5.0, 6.2], k), L3(A, [0, 4.4, 0], [0, 5.1, 0], k), A.lerp(40, 34, k), t);
    ov.set(0x000000, A.progress(t, 5.6, 6.3));
    txt.material.opacity = A.progress(t, 6.0, 6.5) * (1 - A.progress(t, 7.0, 7.3));
  },
};
