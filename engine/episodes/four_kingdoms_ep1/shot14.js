// THE THREAT: the black scroll unrolls, red glowing words; the king is shocked; a red-eyed shadow looms behind.
import * as W from '../../lib/world.js';
import { throneRoom, SIT } from './shot13.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(14), mood: 'interior', bloom: 0.6,
  setup({ scene, lib, lights }) {
    const room = throneRoom(scene, lib, lights);
    const sc = W.scroll({ lines: ['จงส่งมอบ', 'แก่นธาตุทั้งสี่', 'มิฉะนั้น...', 'จะถูกทำลาย'], w: 2.2, h: 3.0, paper: '#14080a', ink: '#ff2a1a', glowInk: true });
    sc.group.position.set(0, 4.8, -2.2); scene.add(sc.group);
    const shadow = W.createSoldier(); shadow.root.scale.setScalar(2.6); shadow.root.position.set(0, 0, -11); scene.add(shadow.root);
    shadow.root.traverse((o) => { if (o.isMesh && o.material.emissiveIntensity < 3) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0; o.material.color.set(0x1a0606); } });
    const eyeGlow = W.haloSprite(0xff2010, 7); eyeGlow.position.set(0, 13.6, -9); scene.add(eyeGlow);
    return { ...room, sc, shadow, eyeGlow };
  },
  update(t, { camera, actions: A, lights }, { torches, king, sc, shadow, eyeGlow }) {
    torches.forEach((f) => f.update(t, 1 - A.progress(t, 3, 4) * 0.6));
    sc.open(A.progress(t, 0.2, 1.4, A.ease.out));
    sc.group.position.y = 4.8 + Math.sin(t * 2) * 0.08;
    const shock = A.progress(t, 2.6, 3.0, A.ease.back);
    const stand = { ...A.POSES.shocked };
    king.setPose(A.addPose(A.blendPose(SIT, { ...SIT, torso: [-0.25, 0, 0], head: [-0.12, 0, 0], shoulderL: [-0.9, 0, 0.7], shoulderR: [-0.9, 0, -0.7], elbowL: [-1.3, 0, 0], elbowR: [-1.3, 0, 0] }, shock), A.idle(t, 0.5)));
    king.setExpression(shock > 0.4 ? 'shocked' : 'stern', A.isBlinking(t, 1));
    const sh = A.progress(t, 3.4, 4.8);
    shadow.root.traverse((o) => { if (o.isMesh && o.material.transparent) o.material.opacity = sh * 0.92; });
    shadow.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t)));
    eyeGlow.material.opacity = sh * 0.7;
    lights.hemi.intensity = 0.6 - sh * 0.2;
    // part 1: close on the scroll (we see its words), part 2: pull up over it to the king's face + shadow
    const c = A.progress(t, 2.2, 3.3, A.ease.inOut);
    const p = L3(A, [0.3, 4.9, 1.6], [2.0, 7.8, 4.0], c);
    const l = L3(A, [0, 4.8, -2.2], [0, 8.0, -6], c);
    const drift = A.progress(t, 3.3, dur(14)) * 1.4;
    setCam(camera, [p[0], p[1] + drift * 0.6, p[2] + drift], l, A.lerp(34, 42, c), t, W.shake(t, shock * 0.06 * (1 - A.progress(t, 3, 3.6))));
  },
};
