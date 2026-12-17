// E (1:04.4–1:19.0) "กางอาณาเขต" → แสงม่วงระเบิด ห้วงม่วงนิรันดร์ → ยักษ์หยุดนิ่ง เลขลด 50,000→0 → ดีดนิ้ว ยักษ์แตกสลาย
import { THREE, buildWorld, labelAbove, camTrack, shake, POS } from './common.js';
import { createHud, pop, text, pill, win, fadeOut, fadeIn, flash, COL } from '/lib/hud.js';
import { createDomain, createShatter, fmt, PURPLE } from '/lib/fx.js';
const T0 = 64.4, T_BOOM = 65.2, T_SNAP = 76.5, OHM_Z = 12;
const LEAN = { torso: [0.55, 0, 0], head: [0.25, 0, 0], shoulderL: [-0.3, 0, 0.4], shoulderR: [-0.3, 0, -0.4], hipL: [-0.4, 0, 0.1], hipR: [-0.4, 0, -0.1], kneeL: [0.5, 0, 0], kneeR: [0.5, 0, 0], hipsY: -0.3 };
const SIGN = { shoulderR: [-1.45, 0.55, -0.05], elbowR: [-1.75, 0, 0], torso: [0.02, 0.05, 0], shoulderL: [0.05, 0, 0.12] };
const OPEN = { shoulderR: [-1.5, 0.5, -0.05], elbowR: [-1.7, 0, 0], shoulderL: [-0.35, 0, 0.85], elbowL: [-0.35, 0, 0], head: [-0.12, 0, 0], torso: [-0.1, 0, 0], hipL: [-0.15, 0, 0.12], hipR: [0.05, 0, -0.12], kneeL: [0.3, 0, 0] };

export default {
  duration: 14.6, mood: 'mystery', bloom: 0.7,
  setup(ctx) {
    const W = buildWorld(ctx, { rain: true, crowdCount: 0 });
    W.vendor.root.visible = W.police.root.visible = W.hero.root.visible = false;
    for (const k of ['vendor', 'police', 'hero']) W.L[k].setOpacity(0);
    W.domain = createDomain(ctx.scene, { center: [POS.ohm[0], 0, OHM_Z], facing: -1 });
    W.shards = createShatter(ctx.scene, { count: 1400, color: PURPLE.light, seed: 12, box: [8, 18, 6] });
    W.purpleKey = new THREE.PointLight(PURPLE.main, 0, 60, 1.2); W.purpleKey.position.set(2, 9, 4); ctx.scene.add(W.purpleKey);
    W.giantLight = new THREE.PointLight(0xd8c8ff, 0, 50, 1.0); W.giantLight.position.set(7, 15, 7); ctx.scene.add(W.giantLight);
    W.hud = createHud(ctx.THREE, ctx.scene, ctx.camera);
    return W;
  },
  update(t, { camera, actions: A, stage }, W) {
    const g = t + T0, P = A.progress, E = A.ease;
    const since = g - T_BOOM, open = P(g, T_BOOM, T_BOOM + 1.2, E.out);
    const closing = 0; // the domain stays open in this shot

    // giant: frozen the moment the domain opens
    const gi = W.giant; gi.root.position.set(0, 0, -1);
    const frozenT = Math.min(g, T_BOOM);
    gi.setPose(A.addPose(LEAN, A.idle(frozenT, 0.5))); gi.setExpression(g < T_BOOM ? 'shock' : 'scared', false);
    gi.root.visible = g < T_SNAP;
    gi.root.updateMatrixWorld(true);
    labelAbove(W.L.giant, gi, { t, lift: 3.6 });
    const drain = P(g, 71.0, 74.5, E.inOut);
    W.L.giant.set(fmt(50000 * (1 - drain)), drain >= 1 ? '#8d8a99' : '#ff4d6d', drain > 0 && drain < 1 ? 0.5 : 0);
    W.L.giant.setOpacity(g > 70.2 && g < T_SNAP ? 1 : 0);
    W.shards.update(g - T_SNAP, new THREE.Vector3(0, 0, -1));

    // Ohm: sign held → burst → levitate → glide toward the giant → snap
    const ohm = W.ohm;
    const lift = P(g, T_BOOM + 0.2, T_BOOM + 2.0, E.inOut) * 1.0;
    const glide = P(g, 70.4, 74.8, E.inOut);
    ohm.root.position.set(POS.ohm[0], lift + Math.sin(g * 1.8) * 0.08 * lift, A.lerp(OHM_Z, 5.5, glide)); ohm.root.rotation.y = Math.PI;
    const SNAP = { shoulderR: [-2.6, 0, -0.3], elbowR: [-0.3, 0, 0], shoulderL: [-0.2, 0, 0.3], head: [-0.15, 0, 0] };
    let pose = A.poseAt([[0, SIGN], [T_BOOM - 0.05, SIGN], [T_BOOM + 0.25, OPEN, E.out], [70.4, OPEN], [71.2, { ...A.POSES.relaxed, head: [-0.1, 0, 0] }], [75.6, { ...A.POSES.relaxed, head: [-0.1, 0, 0] }], [76.3, SNAP, E.back], [77.4, SNAP], [78.4, A.POSES.relaxed]], g);
    pose = A.addPose(pose, A.idle(g));
    if (glide > 0 && glide < 1) pose = A.addPose(pose, { hipL: [0.15, 0, 0], hipR: [-0.1, 0, 0], kneeL: [0.4, 0, 0], kneeR: [0.3, 0, 0] });
    ohm.setPose(pose); ohm.setExpression(g < T_BOOM ? 'determined' : 'serious', false);
    W.eyes.set(1, g);
    labelAbove(W.L.ohm, ohm, { t }); W.L.ohm.setOpacity(0);
    ohm.root.updateMatrixWorld(true);
    const hand = ohm.joints.elbowR.localToWorld(new THREE.Vector3(0, -1.15, 0.2));

    const fl = W.domain.update(g, { open, sinceBoom: since, camera, origin: hand });
    W.purpleKey.intensity = open * 28;
    W.giantLight.intensity = P(g, 69.8, 70.6) * 70;
    stage.bloomPass.strength = 0.7 + fl * 1.6 + open * 0.2;
    W.city.update(g, { rainCenter: camera.position, rainAmount: 1 - open });
    W.city.group.visible = g < T_BOOM + 0.08;
    const snapFlash = g > T_SNAP ? Math.exp(-(g - T_SNAP) * 4) : 0;

    // camera
    const ohmZ = ohm.root.position.z, OH = [POS.ohm[0], 6.3 + lift, OHM_Z];
    const orbit = (a, y, r = 10.5) => ({ pos: [OH[0] + Math.sin(a) * r, y, OHM_Z - Math.cos(a) * r], look: OH, fov: 50 });
    if (g < T_BOOM) camTrack(camera, [[64.4, { pos: [-1.2, 5.5, OHM_Z - 6.2], look: [0.5, 6.1, OHM_Z], fov: 36 }], [T_BOOM, { pos: [-0.8, 5.7, OHM_Z - 5.4], look: [0.5, 6.2, OHM_Z], fov: 30 }, E.in]], g, E);
    else if (g < 66.3) camTrack(camera, [[T_BOOM, { pos: [-0.8, 5.7, OHM_Z - 5.4], look: [0.5, 6.2, OHM_Z], fov: 30 }], [66.3, orbit(-0.6, 3.5), E.out]], g, E);
    else if (g < 70.2) { const k = P(g, 66.3, 70.2); camTrack(camera, [[0, orbit(A.lerp(-0.6, 0.45, k), A.lerp(3.5, 5.5, k), A.lerp(10.5, 12, k))]], 0, E); }
    else if (g < 75.4) camTrack(camera, [[70.2, { pos: [4.5, 3.2, ohmZ + 8], look: [-1.5, 9.5, -1], fov: 60 }], [75.4, { pos: [4.0, 3.6, ohmZ + 7.5], look: [-1.5, 10, -1], fov: 58 }]], g, E);
    else camTrack(camera, [[75.4, { pos: [21, 6, 3.5], look: [0, 8.5, 2.5], fov: 50 }], [79.0, { pos: [19, 6.5, 3], look: [0, 8.5, 2.5], fov: 50 }]], g, E);
    shake(camera, g, (since > 0 && since < 1 ? (1 - since) ** 2 * 0.05 : 0) + snapFlash * 0.03);

    // typography
    W.hud.draw(camera, (h) => {
      if (g >= T_BOOM) {
        const k = P(g, T_BOOM, T_BOOM + 0.22, E.out), sl = A.lerp(2.6, 1, k), sh = Math.max(0, 1 - since * 2.5) * 14;
        const toTop = P(g, T_BOOM + 1.4, T_BOOM + 2.0, E.inOut);
        text(h, 'กางอาณาเขต', 540 + Math.sin(g * 90) * sh, A.lerp(560, 280, toTop) + Math.cos(g * 77) * sh, 150, COL.white, { scale: sl * A.lerp(1, 0.72, toTop), alpha: Math.min(1, k * 2) * fadeOut(g, 70.0), glow: COL.violet });
        let [s, a] = pop(g, 67.0, 0.3); pill(h, 'ห้วงม่วงนิรันดร์', 540, A.lerp(720, 420, toTop), 72, { fill: COL.violet, color: '#fff', scale: s, alpha: a * fadeOut(g, 70.0), rot: -0.03 });
        [s, a] = pop(g, 68.4); pill(h, 'ใครเข้ามา = หยุดนิ่ง', 540, 1560, 56, { fill: COL.dark, stroke: COL.violet, scale: s, alpha: a * fadeOut(g, 70.0) });
      }
      // the giant's number drains away
      const al = win(g, 70.6, 76.3, 0.2, 0.2);
      if (al > 0) {
        const [s] = pop(g, 70.6);
        text(h, fmt(50000 * (1 - drain)), 540, 300, 190, drain >= 1 ? COL.grey : COL.red, { scale: s * (drain >= 1 ? 1 + Math.max(0, 0.15 - (g - 74.5) * 0.3) : 1), alpha: al, glow: drain >= 1 ? '#6b6880' : COL.red });
        const [ps, pa] = pop(g, 71.2); pill(h, 'ไม่มีใครขยับได้... นอกจากผม', 540, 1560, 54, { fill: COL.dark, stroke: COL.violet, scale: ps, alpha: pa * al });
      }
      flash(h, (g >= T_BOOM ? Math.exp(-since * 5) * 1.1 : 0) + snapFlash * 0.8, '235,220,255');
    });
  },
};
