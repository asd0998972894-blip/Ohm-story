// F (1:19.0–1:29.0) อาณาเขตหดกลับ → ถนนกลางฝนกลับมา ฝูงชนจ้องโอม → เลขเหนือหัวกลายเป็น ??? → ปิดท้าย กดติดตาม
import { THREE, buildWorld, labelAbove, camTrack, ringCrowd, POS } from './common.js';
import { createHud, pop, text, pill, win, fadeIn, flash, dim, COL } from '/lib/hud.js';
import { createDomain, PURPLE } from '/lib/fx.js';
const T0 = 79.0, OHM_Z = 5.5, T_END = 85.0;
const C = [POS.ohm[0], 0, OHM_Z];

export default {
  duration: 10.0, mood: 'mystery', bloom: 0.7,
  setup(ctx) {
    const W = buildWorld(ctx, { rain: true, crowdCount: 16 });
    W.giant.root.visible = false; W.L.giant.setOpacity(0);
    W.vendor.root.visible = W.police.root.visible = W.hero.root.visible = false;
    for (const k of ['vendor', 'police', 'hero']) W.L[k].setOpacity(0);
    W.ring = ringCrowd(ctx.scene, { n: 9, center: C, radius: 6.5, seed: 21, offset: Math.PI * 0.6, arc: Math.PI * 0.8 });
    W.domain = createDomain(ctx.scene, { center: C, facing: -1 });
    W.purpleKey = new THREE.PointLight(PURPLE.main, 0, 40, 1.2); W.purpleKey.position.set(2, 8, OHM_Z + 6); ctx.scene.add(W.purpleKey);
    W.hud = createHud(ctx.THREE, ctx.scene, ctx.camera);
    return W;
  },
  update(t, { camera, actions: A, stage }, W) {
    const g = t + T0, P = A.progress, E = A.ease;
    const open = 1 - P(g, 79.0, 80.0, E.in);
    const back = open < 0.35; // the street is back

    // domain collapsing inward
    W.domain.update(g, { open, sinceBoom: -1, camera, origin: null });
    W.domain.root.visible = open > 0.001;
    W.city.update(g, { rainCenter: camera.position, rainAmount: back ? 1 : 0 });
    W.city.group.visible = back;
    W.purpleKey.intensity = 10 + open * 20;
    const pop0 = g > 79.95 ? Math.exp(-(g - 79.95) * 5) : 0;
    stage.bloomPass.strength = 0.6 + open * 0.4 + pop0 * 1.2;

    // background crowd: stopped, staring at Ohm
    W.people.forEach((p, i) => {
      const n = p.npc; n.root.visible = back;
      n.root.rotation.y = Math.atan2(C[0] - p.x, C[2] - p.z);
      n.setPose(A.addPose({ ...A.POSES.relaxed, head: [-0.05, 0, 0] }, A.idle(g + p.phase, 0.6)));
      n.setExpression(i % 2 ? 'shock' : 'scared', A.isBlinking(g, i));
      labelAbove(p.label, n, { t, bob: i }); p.label.setOpacity(back ? 0.9 : 0);
    });
    // ring crowd behind Ohm: shocked, a step back, some pointing
    W.ring.forEach((p, i) => {
      const n = p.npc; n.root.visible = back;
      const step = P(g, 80.2 + i * 0.07, 81.0 + i * 0.07, E.out) * 0.9;
      n.root.position.set(C[0] + Math.sin(p.a) * (p.rad + step), 0, C[2] + Math.cos(p.a) * (p.rad + step));
      const base = i % 3 === 0 ? A.POSES.pointFwd : i % 3 === 1 ? { shoulderL: [-0.9, 0, 0.5], elbowL: [-1.4, 0, 0], shoulderR: [-0.9, 0, -0.5], elbowR: [-1.4, 0, 0] } : A.POSES.relaxed;
      n.setPose(A.addPose(A.addPose(base, { torso: [-0.12, 0, 0], head: [-0.1, 0, 0] }), A.idle(g + p.phase, 0.5)));
      n.setExpression(i % 2 ? 'shock' : 'scared', A.isBlinking(g, i + 3));
      labelAbove(p.label, n, { t, bob: i }); p.label.setOpacity(back ? 1 : 0);
    });

    // Ohm: lands, turns to camera, calm
    const ohm = W.ohm;
    const land = P(g, 79.0, 80.2, E.inOut);
    const turn = P(g, 81.0, 82.2, E.inOut);
    ohm.root.position.set(C[0], (1 - land) * 1.0, OHM_Z);
    ohm.root.rotation.y = A.lerp(Math.PI, 0, turn);
    let pose = A.poseAt([[0, A.POSES.relaxed], [80.0, { ...A.POSES.relaxed, kneeL: [0.4, 0, 0], kneeR: [0.4, 0, 0], hipL: [-0.3, 0, 0], hipR: [-0.3, 0, 0], hipsY: -0.25 }, E.out], [80.6, A.POSES.relaxed, E.out],
      [86.0, A.POSES.relaxed], [86.8, { ...A.POSES.relaxed, head: [0.08, 0.15, 0] }]], g);
    pose = A.addPose(pose, A.idle(g));
    if (turn > 0 && turn < 1) pose = A.addPose(pose, A.walk(g, { speed: 0.6 }));
    ohm.setPose(pose); ohm.setExpression(g > 83.4 ? 'smirk' : 'serious', A.isBlinking(g, 2));
    W.eyes.set(A.lerp(1, 0.35, P(g, 80, 82)) + (g > 83.4 ? 0.5 * P(g, 83.4, 83.8) : 0), g);
    labelAbove(W.L.ohm, ohm, { t, lift: 1.4 });
    // the 0 above his head glitches into ???
    const gl = win(g, 81.6, 83.2, 0.05, 0.05);
    const txt = g < 81.6 ? '0' : g < 83.2 ? ['0', '9', '???', '∞', '0', '???', '#'][Math.floor(g * 14) % 7] : '???';
    W.L.ohm.set(txt, g < 81.6 ? '#8d8a99' : '#c4b5fd', gl > 0 ? 0.8 : g > 83.2 ? 0.15 : 0);
    W.L.ohm.setOpacity(back ? P(g, 80.6, 81.0) : 0);

    // camera: low wide from the front, slow push to Ohm's face
    camTrack(camera, [
      [79.0, { pos: [C[0] + 4, 3.2, OHM_Z + 15], look: [C[0], 5.5, OHM_Z], fov: 50 }],
      [81.0, { pos: [C[0] + 3, 3.0, OHM_Z + 14], look: [C[0], 5.0, OHM_Z], fov: 46 }],
      [85.0, { pos: [C[0] + 1.2, 4.4, OHM_Z + 9.5], look: [C[0], 4.3, OHM_Z], fov: 40 }],
      [89.0, { pos: [C[0] + 0.8, 4.9, OHM_Z + 8.8], look: [C[0], 4.8, OHM_Z], fov: 39 }],
    ], g, E);

    // typography + end card
    W.hud.draw(camera, (h) => {
      flash(h, pop0 * 0.9, '235,220,255');
      let [s, a] = pop(g, 80.0); pill(h, 'ตัวเลขไม่เคยโกหก...', 540, 1500, 58, { fill: COL.dark, stroke: COL.violet, scale: s, alpha: a * win(g, 80.0, 82.4, 0.1, 0.3) });
      [s, a] = pop(g, 82.6); text(h, 'มันแค่ไม่เคยเจอ', 540, 1440, 70, COL.white, { scale: s, alpha: a * win(g, 82.6, T_END, 0.1, 0.3), glow: COL.violet });
      [s, a] = pop(g, 83.4, 0.35); text(h, 'คนแบบผม', 540, 1560, 120, COL.violet, { scale: s, alpha: a * win(g, 83.4, T_END, 0.1, 0.3), glow: COL.purple });
      const ec = P(g, T_END, T_END + 0.6, E.out);
      if (ec > 0) {
        dim(h, ec * 0.6);
        [s, a] = pop(g, T_END + 0.2); text(h, 'กดติดตาม', 540, 1380, 110, COL.white, { scale: s, alpha: a, glow: COL.violet });
        [s, a] = pop(g, T_END + 0.6); pill(h, 'OHM STORY', 540, 1530, 64, { fill: COL.violet, color: '#fff', scale: s, alpha: a });
        [s, a] = pop(g, T_END + 1.4); text(h, 'ตอนต่อไป...', 540, 1660, 46, COL.grey, { scale: s, alpha: a * (0.7 + 0.3 * Math.sin(g * 4)) });
      }
    });
  },
};
