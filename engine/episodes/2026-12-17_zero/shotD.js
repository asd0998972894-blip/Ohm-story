// D (0:53.2–1:04.4) โอมเงยหน้า ตาม่วง → เลข 0 กระตุกหมุน → ทำสัญลักษณ์มือ ชาร์จพลังจนแถบล้น ERROR
import { THREE, buildWorld, labelAbove, camTrack, shake, POS } from './common.js';
import { createHud, pop, text, pill, bar, win, fadeOut, fadeIn, COL } from '/lib/hud.js';
import { createGather, glowSprite, PURPLE, fmt } from '/lib/fx.js';
const T0 = 53.2, OHM_Z = 12;
const LEAN = { torso: [0.55, 0, 0], head: [0.25, 0, 0], shoulderL: [-0.3, 0, 0.4], shoulderR: [-0.3, 0, -0.4], hipL: [-0.4, 0, 0.1], hipR: [-0.4, 0, -0.1], kneeL: [0.5, 0, 0], kneeR: [0.5, 0, 0], hipsY: -0.3 };
const SIGN = { shoulderR: [-1.45, 0.55, -0.05], elbowR: [-1.75, 0, 0], head: [0.0, 0.05, 0], torso: [0.02, 0.05, 0], shoulderL: [0.05, 0, 0.12] };

// deterministic "random" digits for the glitching counter
function glitchDigits(g) { const k = Math.floor(g * 22); let x = (k * 2654435761) % 1000003; return fmt(x % 99999); }

export default {
  duration: 11.2, mood: 'mystery', bloom: 0.7,
  setup(ctx) {
    const W = buildWorld(ctx, { rain: true, crowdCount: 0 });
    W.vendor.root.visible = W.police.root.visible = W.hero.root.visible = false;
    for (const k of ['vendor', 'police', 'hero']) W.L[k].setOpacity(0);
    W.gather = createGather(ctx.scene, { color: PURPLE.light });
    W.handGlow = glowSprite(ctx.scene, 0.1, PURPLE.light);
    W.handLight = new THREE.PointLight(PURPLE.main, 0, 14, 1.6); ctx.scene.add(W.handLight);
    W.redLight = new THREE.PointLight(0xff3344, 30, 40, 1.4); ctx.scene.add(W.redLight);
    W.hud = createHud(ctx.THREE, ctx.scene, ctx.camera);
    return W;
  },
  update(t, { camera, actions: A, stage }, W) {
    const g = t + T0, P = A.progress, E = A.ease;
    // giant looming, frozen in its lean (slow breathing only)
    const gi = W.giant; gi.root.position.set(0, 0, -1);
    gi.setPose(A.addPose(LEAN, A.idle(g, 0.5))); gi.setExpression(g < 59 ? 'laugh' : 'shock');
    gi.root.updateMatrixWorld(true); W.L.giant.setOpacity(0);
    W.redLight.position.copy(gi.joints.head.localToWorld(new THREE.Vector3(0, 0.5, 1.5)));

    // Ohm
    const ohm = W.ohm; ohm.root.position.set(POS.ohm[0], 0, OHM_Z); ohm.root.rotation.y = Math.PI;
    const charge = P(g, 59.8, 62.4, E.in);
    let pose = A.poseAt([[0, { ...A.POSES.relaxed, head: [0.3, 0, 0] }], [53.6, { ...A.POSES.relaxed, head: [0.3, 0, 0] }], [55.4, { ...A.POSES.relaxed, head: [-0.12, 0, 0] }], [59.5, { ...A.POSES.relaxed, head: [-0.12, 0, 0] }], [60.0, SIGN, E.back]], g);
    pose = A.addPose(pose, A.idle(g));
    if (g > 60 && g < 63.9) { const q = (0.008 + charge * 0.02); pose = A.addPose(pose, { torso: [Math.sin(g * 61) * q, 0, Math.sin(g * 47) * q] }); }
    ohm.setPose(pose); ohm.setExpression(g < 54.2 ? 'serious' : 'determined', g < 54.2 ? A.isBlinking(g) : false);
    W.eyes.set(P(g, 54.3, 56.0), g);
    labelAbove(W.L.ohm, ohm, { t });
    const glitching = g >= 56.2;
    if (!glitching) W.L.ohm.set('0', '#8d8a99');
    else if (g < 63.2) W.L.ohm.set(glitchDigits(g), g < 59 ? '#b9a8ff' : '#e879f9', 0.4 + 0.6 * Math.abs(Math.sin(g * 17)));
    else W.L.ohm.set('ERROR', '#ff4d6d', 0.8);
    W.L.ohm.setOpacity(1);

    // hand energy
    ohm.root.updateMatrixWorld(true);
    const hand = ohm.joints.elbowR.localToWorld(new THREE.Vector3(0, -1.15, 0.2));
    const pow = g > 60 && g < 64.4 ? Math.max(charge, P(g, 60, 60.6) * 0.15) : 0;
    W.handGlow.position.copy(hand); W.handGlow.scale.setScalar(0.2 + pow * 0.8 + Math.sin(g * 40) * 0.06 * pow); W.handGlow.material.opacity = Math.min(0.75, pow * 1.1);
    W.handLight.position.copy(hand).add(new THREE.Vector3(0, 0, -0.8)); W.handLight.intensity = pow * 4;
    W.gather.update(g, hand, g > 60 && g < 64.0 ? 0.9 * P(g, 60, 60.4) : 0, 1 + charge);
    stage.bloomPass.strength = 0.7 + charge * 0.25;
    W.city.update(g, { rainCenter: camera.position, rainAmount: 0.6 });

    // camera (Ohm faces -z, the camera sits between him and the giant)
    if (g < 56.0) camTrack(camera, [[53.2, { pos: [1.5, 4.0, OHM_Z - 11], look: [0.5, 5.4, OHM_Z], fov: 38 }], [56.0, { pos: [1.1, 4.5, OHM_Z - 9], look: [0.5, 5.6, OHM_Z], fov: 36 }]], g, E);
    else if (g < 59.5) camTrack(camera, [[56.0, { pos: [1.4, 6.0, OHM_Z - 10], look: [0.5, 6.4, OHM_Z], fov: 36 }], [59.5, { pos: [1.1, 6.3, OHM_Z - 8.5], look: [0.5, 6.6, OHM_Z], fov: 34 }]], g, E);
    else camTrack(camera, [[59.5, { pos: [-3.2, 4.0, OHM_Z - 7.0], look: [0.3, 5.4, OHM_Z], fov: 56 }], [63.9, { pos: [-1.4, 4.4, OHM_Z - 6.0], look: [0.3, 5.7, OHM_Z], fov: 44 }, E.in]], g, E);
    shake(camera, g, g > 60 && g < 63.9 ? 0.002 + charge * 0.006 : 0);

    // typography
    W.hud.draw(camera, (h) => {
      let [s, a] = pop(g, 53.6); text(h, 'ทุกคนคิดว่ามันคือศูนย์', 540, 1560, 66, COL.white, { scale: s, alpha: a * fadeOut(g, 55.9) });
      if (glitching && g < 59.6) {
        [s, a] = pop(g, 56.3, 0.2);
        [s, a] = pop(g, 56.5); pill(h, 'มันไม่ได้เริ่มจากศูนย์', 540, 1560, 54, { fill: COL.dark, stroke: COL.violet, scale: s, alpha: a * fadeOut(g, 59.4) });
      }
      if (g > 59.6 && g < 64.0) {
        const over = g > 62.6 ? 1 + P(g, 62.6, 63.2) * 0.35 : charge;
        const al = fadeIn(g, 59.6, 0.2) * fadeOut(g, 63.8, 0.15);
        [s] = pop(g, 59.6);
        h.save(); h.translate(540, 190); h.scale(s, s); h.translate(-540, -190);
        bar(h, 540, 190, over, { alpha: al, label: 'พลัง', color: COL.violet });
        text(h, over > 1 ? 'ERROR' : `${Math.round(charge * 100)}%`, 540 + (over > 1 ? Math.sin(g * 80) * 8 : 0), 340, over > 1 ? 110 : 84, over > 1 ? COL.red : COL.white, { alpha: al * (over > 1 ? (Math.sin(g * 30) > -0.3 ? 1 : 0.4) : 0.8), glow: over > 1 ? COL.red : null });
        h.restore();
        [s, a] = pop(g, 60.0); pill(h, 'นับจนเกิน... แล้ววนกลับมา', 540, 1680, 54, { fill: COL.dark, stroke: COL.violet, scale: s, alpha: a * al });
      }
    });
  },
};
