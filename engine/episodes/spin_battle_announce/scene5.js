// Scene 5: closing call. Ohm points at the viewer, cup and wheel behind, "see you in the arena!"
import { createWheel } from '../../lib/wheel.js';
import { WHEELS_V2 } from '../../lib/gacha.js';
import { softBurst, base, big, pop, shake, trophy, viewers, ARENA_TOP } from './common.js';
import { SCENES, B } from './vo_cues.js';
const MEN = [[-4.4, -4], [4.9, -4.4], [-5.6, -9], [6, -9.4]];
export default {
  duration: SCENES[5] - SCENES[4], mood: 'sunset', bloom: 0.3,
  setup(ctx) {
    const S = base(ctx, 4), { scene, createOhm, THREE } = ctx;
    const wheel = createWheel({ radius: 3.2, standHeight: 5.8, weighted: true, faces: WHEELS_V2 }); wheel.root.position.set(0, ARENA_TOP, -5); scene.add(wheel.root);
    const ohm = createOhm(); ohm.root.position.set(-1.3, ARENA_TOP, 2); scene.add(ohm.root);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x5a4a78, roughness: 0.8 })); ped.position.set(2.1, ARENA_TOP + 1.1, 1.4); ped.castShadow = true; scene.add(ped);
    const cup = trophy(); cup.position.set(2.1, ARENA_TOP + 2.2, 1.4); cup.scale.setScalar(1.15); scene.add(cup);
    const h = S.hud;
    return { ...S, wheel, ohm, cup, men: viewers(scene, 4), burst: softBurst(scene, { seed: 21, count: 160 }), only: big(h, '10 คนเท่านั้น!', { size: 150, color: '#fff', stroke: '#b3202a', strokeWidth: 24 }, { y: 1700 }), who: big(h, 'ใครจะได้เป็นแชมป์?', { size: 120 }, { y: 1700 }),
      meet: big(h, 'เจอกันในสนามรบ!', { size: 126, stroke: '#7a0a0a', strokeWidth: 24, color: '#ffd84a' }, { y: 1700 }), info: big(h, 'หน้าช่อง > โพสต์ · วันอังคารนี้', { size: 60, color: '#fff', stroke: null, strokeWidth: 0, bg: '#5b1fb8', border: '#ffc94a', pad: 24, radius: 32 }, { y: 450 }) };
  },
  update(tt, { camera, actions: A, lib }, S) {
    const t = tt + S.T0; S.arena.update(t); S.wheel.update(t, { angle: -t * 2.4, speed: 2.4, face: 4 }); S.cup.rotation.y = t * 1.4;
    MEN.forEach(([x, z], i) => { const m = S.men[i], hop = t > B.meet ? Math.abs(Math.sin((t - B.meet) * 6 + i)) * 0.5 : 0; m.root.position.set(x, ARENA_TOP + hop, z); m.root.rotation.y = -x * 0.05; m.setPose(A.addPose(A.poseAt([[24.3, 'fightReady'], [B.meet, 'fightReady'], [B.meet + 0.25, 'victory']], t), A.idle(t + i, 1.8))); m.setExpression('determined', A.isBlinking(t, i)); });
    const look = { shoulderL: [-0.75, 0, 0.75], elbowL: [-0.1, 0, 0], head: [0, 0.4, 0], torso: [0, 0.2, 0] };
    S.ohm.setPose(A.addPose(A.poseAt([[24.3, 'relaxed'], [24.6, 'pointFwd'], [25.6, 'pointFwd'], [25.95, look], [26.8, look], [B.meet - 0.05, 'fightReady'], [B.meet + 0.2, 'victory'], [28.3, 'victory'], [28.7, 'pointFwd']], t), A.idle(t, 1.6))); S.ohm.setExpression(t > B.meet && t < 28.4 ? 'happy' : 'determined', A.isBlinking(t, 1));
    S.ohm.root.position.y = ARENA_TOP + Math.sin(A.clamp01((t - B.meet) / 0.45) * Math.PI) * 1.2;
    lib.cameraAt(camera, [[24.3, { pos: [-3, 4.6, 14.6], look: [-0.6, 5.3, 1], fov: 40 }], [25.7, { pos: [-1.8, 4.6, 13.6], look: [-0.5, 5.3, 1], fov: 40 }, A.ease.linear], [26.2, { pos: [2.0, 4.8, 15.5], look: [0.3, 5.2, 1], fov: 40 }], [27.05, { pos: [1.5, 4.8, 14.6], look: [0.3, 5.2, 1], fov: 40 }, A.ease.linear], [27.4, { pos: [0, 5.2, 19], look: [0, 5.2, 0], fov: 42 }, A.ease.out], [29.7, { pos: [0, 4.6, 16.6], look: [0, 5.1, 0], fov: 42 }, A.ease.linear]], t);
    shake(camera, t, B.meet + 0.1, 0.32); S.burst.update(t, t > B.meet ? B.meet + 0.1 : null, S.ohm.root.position, 0xff8a2a, 1.2);
    pop(S.only, t, B.only, B.who - 0.28, -0.03); pop(S.who, t, B.who, B.meet - 0.28); pop(S.meet, t, B.meet, null, -0.02); pop(S.info, t, 28.35); S.subs(t, { hide: t > 28.3 });
  },
};
