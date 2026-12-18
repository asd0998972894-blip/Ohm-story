// Huss part 2 — scene 9: "คนไฟพ่นไฟใส่... มันกินไฟเฉย!" — the fire guy blasts a fire beam; the monster opens wide,
// swallows it all on 'กินไฟ', pats its belly and burps a little flame.
import * as THREE from 'three';
import { T, town, castee, hudFor, createCaptions, capsOf, createMonster, monsterIdle, MZ, MENACE, darken, ROAD } from './common.js';
import { handOf } from '../../lib/forms.js';
const FIRE = [-6, -10], ON = 0.45, EAT = 0.15 + 1.73, BURP = 2.55;
const RY = Math.atan2(0 - FIRE[0], MZ - FIRE[1]);
const eatPose = { torso: [0.35, 0, 0], head: [0.25, 0, 0], shoulderL: [-0.6, 0, 0.7], shoulderR: [-0.6, 0, -0.7], elbowL: [-0.8, 0, 0], elbowR: [-0.8, 0, 0] };
export default {
  duration: 3.2, mood: 'day', bloom: 0.35,
  setup(ctx) {
    town(ctx, { crowd: false });
    const m = createMonster(); m.root.position.set(0, ROAD, MZ); ctx.scene.add(m.root);
    m.setPose(eatPose); m.root.updateMatrixWorld(true);
    const mouth = new THREE.Vector3(); m.mouth.localToWorld(mouth.set(0, -0.35, 0.2));
    const p = castee(ctx.scene, 'fire'); p.holder.position.set(FIRE[0], ROAD, FIRE[1]); p.holder.rotation.y = RY;
    p.setPose({ shoulderL: [-1.5, 0, 0.12], shoulderR: [-1.5, 0, -0.12] }); p.root.updateMatrixWorld(true);
    const from = new THREE.Vector3(); handOf(p, 'R').localToWorld(from.set(0, -0.3, 0)); from.x += 0.3;
    const beam = T.energyBeam(ctx.scene, { from: from.toArray(), to: mouth.toArray(), color: 0xff6a1a, width: 0.9 });
    const hands = [T.toonFire(ctx.scene, { scale: 0.5, seed: 3 }), T.toonFire(ctx.scene, { scale: 0.5, seed: 4 })];
    const burp = T.toonFire(ctx.scene, { scale: 2.6, seed: 5 });
    return { m, p, beam, hands, burp, mouth, v: new THREE.Vector3(), caps: createCaptions(hudFor(ctx), capsOf('shot09'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    // fire guy: arms forward, blasting; then shocked
    const blast = A.progress(t, ON - 0.15, ON, A.ease.out) * (1 - A.progress(t, EAT, EAT + 0.2));
    const shock = A.progress(t, EAT + 0.1, EAT + 0.3);
    const push = { shoulderL: [-1.5, 0, 0.12], shoulderR: [-1.5, 0, -0.12], torso: [0.1 + Math.sin(t * 30) * 0.02, 0, 0], hipL: [-0.3, 0, 0.1], kneeL: [0.3, 0, 0] };
    S.p.setPose(A.addPose(A.blendPose(A.blendPose({}, push, A.progress(t, 0.1, ON)), { ...A.POSES.shocked, head: [-0.3, 0, 0] }, shock), A.idle(t)));
    S.p.setExpression(shock > 0.5 ? 'surprised' : 'angry', false);
    S.p.root.updateMatrixWorld(true);
    ['L', 'R'].forEach((sd, i) => { handOf(S.p, sd).localToWorld(S.v.set(0, -0.35, 0)); const f = S.hands[i]; f.group.position.copy(S.v); f.group.scale.setScalar(0.5 * Math.max(0.001, A.progress(t, 0.1, 0.4) * (1 - shock))); f.update(t); });
    // beam grows out, then gets sucked into the mouth (shrinks from the hand end)
    S.beam.update(t, { grow: blast > 0 ? Math.min(1, A.progress(t, ON - 0.1, ON + 0.35)) : 0, width: blast });
    // monster: leans in with mouth open, swallows, pats belly, burps
    const eat = A.progress(t, 0.2, 0.6) * (1 - A.progress(t, EAT, EAT + 0.3));
    const pat = A.progress(t, EAT + 0.1, EAT + 0.3);
    const patPose = { shoulderL: [-0.8, 0, 0.3], shoulderR: [-0.8, 0, -0.3], elbowL: [-1.4 - Math.max(0, Math.sin(t * 12)) * 0.3, 0, 0], elbowR: [-1.4 - Math.max(0, Math.sin(t * 12 + 1)) * 0.3, 0, 0], torso: [-0.1, 0, 0], head: [-0.15, 0, 0] };
    const bk = A.progress(t, BURP - 0.05, BURP + 0.08) * (1 - A.progress(t, BURP + 0.35, BURP + 0.5));
    S.m.setPose(A.addPose(A.blendPose(A.blendPose(monsterIdle(t), eatPose, eat), patPose, pat * (1 - bk * 0.6)), { head: [-0.35 * bk, 0, 0], torso: [-0.12 * bk, 0, 0] }));
    S.m.setExpression(bk > 0.2 ? 'eat' : eat > 0.4 ? 'eat' : pat > 0.3 ? 'chew' : 'angry');
    S.m.root.updateMatrixWorld(true); S.m.mouth.localToWorld(S.v.set(0, -0.3, 0.6));
    S.burp.group.position.copy(S.v); S.burp.group.rotation.x = -1.2; S.burp.group.scale.setScalar(2.6 * Math.max(0.001, bk)); S.burp.update(t);
    lib.cameraAt(camera, [[0, { pos: [-13, 3.0, 9], look: [-3, 14, -45], fov: 46 }], [3.2, { pos: [-12.5, 3.4, 6], look: [-2, 17, -45], fov: 46 }]], t);
    camera.rotation.z += Math.sin(t * 50) * 0.006 * blast;
    lib.gradeAt(stage, [[0, MENACE]], t); darken(stage, 0.15);
    S.caps(t);
  },
};
