// Scene 1 (0–14.5 s): hook + rules. Street, crowd with counters; woman talks (counter ticks), man hits 0 -> zipper,
// people point / hold up a sign.  VO: l01 0.3 | l02 3.5 | l03 5.8 | l04 8.0 | l05 10.8
import * as T from '../../lib/toonworld.js';
import { talking } from '../../lib/townsfolk.js';
import { buildSet, crowd, traffic, wordCounter, mouthZip, townie, cutCam, signBoard, BOTH_HANDS_MOUTH } from './common.js';

import { withSubs } from './subs.js';

export default withSubs({
  duration: 14.5, mood: 'day', bloom: 0.3,
  setup({ scene, stage, lights }) {
    const set = buildSet(scene, stage, lights, { mode: 'day', seed: 4 });
    const cr = crowd(scene, { seed: 1 });
    const tr = traffic(scene, set.S, { cars: 3, seed: 7 });
    const mk = (k, x, z, ry, extra) => { const p = townie(k, extra); p.root.position.set(x, 0, z); p.root.rotation.y = ry; scene.add(p.root); return p; };
    const woman = mk(3, 14.5, -22, -1.0, { hairStyle: 'long', shirt: 0xff7eb6, skin: 0xf5d0b5, hair: 0x4a2e1a });
    const friend = mk(8, 13.5, -27, -0.2);
    const man = mk(5, 15, -46, 0.5, { shirt: 0x56ccf2, hairStyle: 'short' });
    const vendor = mk(11, 11.8, -10, Math.PI / 2, { shirt: 0xffffff, hairStyle: 'bald', beard: true });
    const buyer = mk(14, 18.5, -8.5, -Math.PI / 2, { shirt: 0x6fcf97 });
    const signer = mk(21, 17.8, -17, -0.5, { shirt: 0xf2c94c, hairStyle: 'bun' });
    const sign = signBoard('เอา 2 อัน 👍'); signer.root.add(sign); sign.position.set(-0.6, 2.2, 1.4);
    const C = {
      woman: wordCounter(woman.root, { n: 57, y: woman.height + 1.1 }), friend: wordCounter(friend.root, { n: 34, y: friend.height + 1.1 }),
      man: wordCounter(man.root, { n: 3, y: man.height + 1.1 }), vendor: wordCounter(vendor.root, { n: 81, y: vendor.height + 1.1 }),
      buyer: wordCounter(buyer.root, { n: 12, y: buyer.height + 1.1 }), signer: wordCounter(signer.root, { n: 0, y: signer.height + 1.1 }),
    };
    const zipMan = mouthZip(man.head), zipSigner = mouthZip(signer.head); zipSigner.set(1);
    return { cr, tr, woman, friend, man, vendor, buyer, signer, sign, C, zipMan };
  },
  update(t, { camera, actions: A }, s) {
    T.tick(t); s.cr.update(t); s.tr.update(t);
    const { woman, friend, man, vendor, buyer, signer, C } = s;
    // woman talks 3.4–8: counter ticks with each word
    const wTalk = t > 3.6 && t < 7.6 && talking(t, 1);
    woman.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [4, { shoulderR: [-0.8, 0, -0.4], elbowR: [-1.1, 0, 0] }], [5.5, 'relaxed'], [6.5, { shoulderL: [-0.7, 0, 0.4], elbowL: [-1.0, 0, 0] }], [8, 'relaxed']], t), A.idle(t)));
    woman.setExpression(wTalk ? 'talk' : 'smile', A.isBlinking(t, 1));
    const wordsW = [4.0, 4.6, 5.2, 6.2, 7.15].filter((x) => t >= x).length;
    C.woman.set(57 - wordsW); C.woman.pop(1 + 0.35 * Math.max(0, 1 - Math.min(...[4.0, 4.6, 5.2, 6.2, 7.15].map((x) => (t >= x ? (t - x) / 0.25 : 9)))));
    friend.setPose(A.addPose({ head: [0.05, 0.15 * Math.sin(t), 0] }, A.idle(t + 2))); friend.setExpression('happy', A.isBlinking(t, 3));
    // man: 3 -> 0 at 8.5, 8.85, 9.2; zipper; grabs mouth
    const ticks = [8.5, 8.85, 9.2].filter((x) => t >= x).length;
    C.man.set(3 - ticks); C.man.pop(t > 9.2 && t < 9.5 ? 1.3 : 1);
    s.zipMan.set(A.progress(t, 9.25, 9.5, A.ease.out));
    man.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [8.2, { shoulderR: [-0.6, 0, -0.5], elbowR: [-0.8, 0, 0] }], [9.3, { shoulderR: [-0.6, 0, -0.5], elbowR: [-0.8, 0, 0] }], [9.7, BOTH_HANDS_MOUTH], [14, BOTH_HANDS_MOUTH]], t), A.idle(t + 1)));
    man.setExpression(t < 9.25 ? (talking(t, 3) ? 'talk' : 'neutral') : 'surprised', A.isBlinking(t, 5));
    // vendor + buyer pointing, signer raises sign at 12.6
    buyer.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [11.0, 'relaxed'], [11.5, 'pointFwd'], [14.5, 'pointFwd']], t), A.idle(t + 4)));
    buyer.setExpression('neutral', A.isBlinking(t, 6));
    vendor.setPose(A.addPose({ head: [t > 11.8 ? 0.25 * Math.abs(Math.sin((t - 11.8) * 5)) : 0, 0, 0] }, A.idle(t + 5))); vendor.setExpression(t > 11.8 ? 'happy' : 'neutral', A.isBlinking(t, 7));
    const up = A.progress(t, 12.3, 12.8, A.ease.back);
    signer.setPose(A.addPose(A.blendPose({ shoulderR: [-0.9, 0, -0.1], elbowR: [-0.9, 0, 0] }, { shoulderR: [-2.5, 0, -0.1], elbowR: [-0.4, 0, 0] }, up), A.idle(t + 6)));
    s.sign.position.y = 1.4 + up * 3.4;
    signer.setExpression('smile', A.isBlinking(t, 8));
    cutCam(camera, [
      [0, 3.4, { pos: [40, 85, 110], look: [16, 0, -10], fov: 42 }, { pos: [28, 16, 34], look: [16, 5, -18], fov: 40 }],
      [3.4, 5.7, { pos: [2, 6.5, -13], look: [14, 5.8, -24], fov: 36 }, { pos: [3.5, 6.5, -15], look: [14, 6.0, -24], fov: 33 }],
      [5.7, 7.9, { pos: [5, 7.0, -16.5], look: [14.5, 6.6, -22.5], fov: 30 }, { pos: [6, 7.0, -17.5], look: [14.5, 6.7, -22.5], fov: 28 }],
      [7.9, 10.7, { pos: [16, 6.4, -36], look: [15, 6.4, -46], fov: 36 }, { pos: [15.6, 6.4, -39], look: [15, 6.3, -46], fov: 30 }],
      [10.7, 14.5, { pos: [21.5, 9, 15], look: [15.5, 6.2, -12], fov: 38 }, { pos: [20.5, 9.2, 11], look: [15.5, 6.6, -12], fov: 38 }],
    ], t);
  },
}, 0);
