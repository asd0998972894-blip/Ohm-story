// Huss part 2 — scene 17: "ตั้งแต่วันนั้น ฮัสของผม... กลายเป็นพลังที่ทุกคนอยากได้! / ถ้าเกิดมามีพลังได้..." —
// everyone cheers around Ohm (tiny monster on his shoulder), his DEFAULT badge turns LEGENDARY (payoff of scene 5),
// then the camera flies up over the happy town (bookend of scene 1) and fades to black.
import * as THREE from 'three';
import { T, town, castee, hudFor, createCaptions, capsOf, popScale, createMonster, monsterLaugh, WARM, ROAD } from './common.js';
import { rarityBadge } from '../../lib/hud.js';
const OZ = -40, UP = 0.1 + 1.99, DRONE = 4.1, DUR = 8.0;
const RING = [[-7, OZ - 5], [7, OZ - 5.5], [-10, OZ + 1], [10, OZ + 1.5], [-4, OZ - 9], [4.5, OZ - 9.5], [-12.5, OZ - 6], [12.5, OZ - 7], [0, OZ - 12]];
export default {
  duration: DUR, mood: 'day', bloom: 0.35,
  setup(ctx) {
    const crowd = town(ctx, { duration: DUR, extraStanders: RING.map(([x, z]) => ({ x, z, y: ROAD, ry: Math.atan2(0 - x, OZ - z), kind: 'idle' })) });
    const ohm = ctx.createOhm(); ohm.root.position.set(0, ROAD, OZ); ctx.scene.add(ohm.root);
    const fire = castee(ctx.scene, 'fire'), water = castee(ctx.scene, 'water'), fly = castee(ctx.scene, 'fly');
    fire.holder.position.set(-4.2, ROAD, OZ + 1.5); fire.holder.rotation.y = 0.35;
    water.holder.position.set(4.2, ROAD, OZ + 1.5); water.holder.rotation.y = -0.35;
    const m = createMonster({ size: 0.16 }); ctx.scene.add(m.root);
    const sparks = T.floaters(ctx.scene, { count: 300, center: [0, 2, OZ], area: 18, height: 12, color: 0xffd860, size: 0.22, seed: 12, rise: 0.6 });
    const hud = hudFor(ctx);
    const bDef = hud.add(rarityBadge('default', { size: 80 }), { x: 540, y: 1690, z: 4, opacity: 0 });
    const bLeg = hud.add(rarityBadge('legendary', { size: 96 }), { x: 540, y: 1690, z: 5, opacity: 0 });
    return { crowd, ohm, fire, water, fly, m, sparks, bDef, bLeg, v: new THREE.Vector3(), caps: createCaptions(hud, capsOf('shot17'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    // townsfolk cheer: jump with arms up, each on its own beat
    S.crowd.update(t);
    S.crowd.people.forEach((q, i) => {
      if (q.type === 'walk' || q.type === 'path') return;
      const j = Math.max(0, Math.sin(t * 7 + i * 1.3));
      q.p.root.position.y = (q.y ?? 0) + j * 0.9;
      q.p.setPose({ ...A.POSES.victory, hipsY: -0.1 * (1 - j), head: [-0.15, 0, 0] });
      q.p.setExpression('happy', false);
    });
    const cheer = (c, ph) => { const j = Math.max(0, Math.sin(t * 7 + ph)); c.holder.position.y = ROAD + j * 0.8; c.setPose({ ...A.POSES.victory, hipsY: -0.1 * (1 - j) }); c.setExpression('laugh', false); };
    cheer(S.fire, 0.5); cheer(S.water, 2.0);
    S.fly.holder.position.set(-6 + Math.sin(t * 1.5) * 0.8, 5.2 + A.floatBob(t, 0.4), OZ - 3); S.fly.holder.rotation.y = 0;
    S.fly.setPose(A.blendPose(A.floatPose(t), A.POSES.victory, 0.7)); S.fly.setExpression('happy', false);
    // Ohm: proud, victory on 'ทุกคนอยากได้'
    const v = A.progress(t, UP - 0.1, UP + 0.2, A.ease.back);
    S.ohm.setPose(A.addPose(A.blendPose(A.POSES.relaxed, A.POSES.victory, v), A.idle(t)));
    S.ohm.setExpression(v > 0.5 ? 'happy' : 'proud', A.isBlinking(t));
    S.ohm.root.updateMatrixWorld(true);
    S.ohm.joints.shoulderR.getWorldPosition(S.v);
    S.m.root.position.set(S.v.x, S.v.y + 0.55 + Math.max(0, Math.sin(t * 9)) * 0.15, S.v.z); S.m.root.rotation.y = 0;
    S.m.setPose({ ...monsterLaugh(t, 0.6), shoulderL: [-0.2, 0, 2.4], shoulderR: [-0.2, 0, -2.4] }); S.m.setExpression('happy');
    // badges: DEFAULT -> LEGENDARY
    S.bDef.set({ scale: popScale(t, 0.3, { dur: 0.15 }) * (1 - A.progress(t, UP - 0.05, UP + 0.05)), opacity: t > 0.3 && t < UP + 0.05 ? 1 : 0 });
    S.bLeg.set({ scale: popScale(t, UP, { dur: 0.2 }) * (1 - A.progress(t, DRONE, DRONE + 0.3)), opacity: t >= UP ? 1 : 0, rot: Math.sin(t * 3) * 0.04 });
    // camera: front medium shot -> drone up over the cheering town
    lib.cameraAt(camera, [
      [0, { pos: [0, 5.6, OZ + 16], look: [0, 5.0, OZ], fov: 42 }], [DRONE, { pos: [0, 5.8, OZ + 13], look: [0, 5.0, OZ], fov: 42 }],
      [DUR, { pos: [10, 72, OZ + 52], look: [0, 0, OZ - 6], fov: 50 }],
    ], t);
    lib.gradeAt(stage, [[0, WARM]], t, { flash: [[UP, 0.3]], fade: [7.3, DUR] });
    S.caps(t);
  },
};
