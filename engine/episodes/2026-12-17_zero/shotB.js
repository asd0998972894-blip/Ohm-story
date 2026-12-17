// B (0:17.2–0:34.8) แพนลงหาโอม → "แล้วผมล่ะ?" → เลข 0 → ฝูงชนหัวเราะ "ไอ้ศูนย์" → เดินคนเดียวกลางฝน
import { buildWorld, labelAbove, animatePerson, camTrack, ringCrowd, POS } from './common.js';
import { createHud, pop, text, pill, win, fadeOut, fadeIn, COL } from '/lib/hud.js';
const T0 = 17.2;

export default {
  duration: 17.6, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const W = buildWorld(ctx, { rain: true });
    W.giant.root.visible = false; W.L.giant.setOpacity(0);
    W.ring = ringCrowd(ctx.scene, { n: 9, center: POS.ohm, radius: 5.0, offset: Math.PI * 0.58, arc: Math.PI * 0.84 });
    W.hud = createHud(ctx.THREE, ctx.scene, ctx.camera);
    return W;
  },
  update(t, { camera, actions: A }, W) {
    const g = t + T0, P = A.progress, E = A.ease;
    const walkPart = g >= 27.6;
    // background crowd + supporting cast
    W.people.forEach((p, i) => { animatePerson(p, t, A); labelAbove(p.label, p.npc, { t, bob: i }); p.npc.root.visible = !walkPart; p.label.setOpacity(walkPart ? 0 : 1); });
    for (const n of [W.vendor, W.police]) { n.setPose(A.addPose(A.POSES.relaxed, A.idle(g))); n.setExpression('neutral'); }
    labelAbove(W.L.vendor, W.vendor, { t }); labelAbove(W.L.police, W.police, { t });
    W.hero.setPose(A.addPose({ ...A.POSES.victory, shoulderR: [-0.2, 0, -2.6], shoulderL: [0, 0, 0.2] }, A.idle(g))); labelAbove(W.L.hero, W.hero, { t, lift: 1.6 });

    // ring crowd: walking past (17.2–22.4), then stopping around Ohm laughing (22.4–27.6)
    const gather = P(g, 21.8, 22.6, E.out);
    W.ring.forEach((p, i) => {
      const { npc } = p;
      npc.root.visible = !walkPart;
      p.label.setOpacity(walkPart ? 0 : 1);
      const passX = Math.sin(p.a) * p.rad + ((g * 1.3 + i * 2.1) % 12 - 6) * (i % 2 ? 1 : -1);
      const x = A.lerp(POS.ohm[0] + passX, p.x, gather), z = A.lerp(-4 - i * 1.1, p.z, gather);
      npc.root.position.set(x, 0, z);
      if (gather < 1) { npc.root.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; npc.setPose(A.walk(g + p.phase)); npc.setExpression('neutral'); }
      else {
        npc.root.rotation.y = Math.atan2(POS.ohm[0] - x, POS.ohm[2] - z);
        const laugh = { torso: [0.1 + Math.abs(Math.sin(g * 9 + i)) * 0.12, 0, 0], head: [-0.15, 0, Math.sin(g * 7 + i) * 0.08] };
        const base = i % 3 === 0 ? A.POSES.pointFwd : i % 3 === 1 ? { shoulderL: [-0.6, 0, 0.3], elbowL: [-1.6, 0, 0], shoulderR: [-0.6, 0, -0.3], elbowR: [-1.6, 0, 0] } : A.POSES.relaxed;
        npc.setPose(A.addPose(base, laugh)); npc.setExpression(g > 22.8 ? 'laugh' : 'smirk');
      }
      labelAbove(p.label, npc, { t, bob: i });
    });

    // Ohm: stands still → looks down (sad) → walks alone in the rain
    const ohm = W.ohm;
    if (!walkPart) {
      ohm.root.position.set(...POS.ohm); ohm.root.rotation.y = 0;
      const pose = A.poseAt([[0, 'relaxed'], [22.6, 'relaxed'], [23.4, { ...A.POSES.sad, shoulderL: [0.05, 0, 0.05], shoulderR: [0.05, 0, -0.05] }]], g);
      ohm.setPose(A.addPose(pose, A.idle(g))); ohm.setExpression(g < 20.4 ? 'neutral' : g < 22.6 ? 'serious' : 'sad', A.isBlinking(g));
    } else {
      const k = g - 27.6;
      ohm.root.position.set(POS.ohm[0], 0, -8 + k * 2.0); ohm.root.rotation.y = 0;
      ohm.setPose(A.addPose(A.walk(k, { speed: 0.8 }), { head: [0.28, 0, 0], torso: [0.06, 0, 0] })); ohm.setExpression('sad', A.isBlinking(g));
    }
    labelAbove(W.L.ohm, ohm, { t });
    const zeroOn = g >= 20.8;
    W.L.ohm.setOpacity(zeroOn ? (g < 21.6 ? (Math.sin(g * 40) > 0 ? 1 : 0.3) : 1) : 0);
    W.city.update(g, { rainCenter: camera.position, rainAmount: walkPart ? fadeIn(g, 27.6, 1.0) : 0 });

    // camera
    if (g < 20.6) camTrack(camera, [[17.2, { pos: [-5.5, 19.5, -20.5], look: [-11.8, 26.2, -27], fov: 40 }], [18.3, { pos: [3.2, 5.4, 15], look: [0.5, 4.6, 0], fov: 40 }, E.inOut], [20.6, { pos: [2.2, 5.2, 11.5], look: [0.5, 4.8, 0], fov: 38 }]], g, E);
    else if (g < 22.4) camTrack(camera, [[20.6, { pos: [1.1, 4.2, 7.0], look: [0.5, 6.6, 0], fov: 38 }], [22.4, { pos: [0.9, 4.4, 6.2], look: [0.5, 6.7, 0], fov: 36 }]], g, E);
    else if (g < 27.6) { const a = A.lerp(0.5, -0.4, P(g, 22.4, 27.6)); camTrack(camera, [[0, { pos: [POS.ohm[0] + Math.sin(a) * 13, 7.5, Math.cos(a) * 13], look: [0.5, 4.2, -2], fov: 42 }]], 0, E); }
    else { const z = -8 + (g - 27.6) * 2.0; camTrack(camera, [[0, { pos: [2.6, 4.6, z + 11], look: [0.5, 4.4, z], fov: 40 }]], 0, E); }

    // typography
    W.hud.draw(camera, (h) => {
      let [s, a] = pop(g, 18.6); text(h, 'แล้วผมล่ะ?', 540, 360, 110, COL.white, { scale: s, alpha: a * fadeOut(g, 20.4) });
      const ai = [[23.0, 250, 420, -0.08], [23.5, 800, 560, 0.07], [24.1, 300, 700, 0.05], [24.7, 760, 330, -0.06], [25.3, 540, 1520, 0.03], [25.9, 230, 1300, -0.05]];
      ai.forEach(([t0, x, y, rot], i) => { const [ps, pa] = pop(g, t0, 0.3); pill(h, i === 4 ? '5555555' : 'ไอ้ศูนย์', x, y, i === 4 ? 70 : 64, { fill: 'rgba(20,16,30,0.9)', color: i % 2 ? COL.white : '#d6d3e0', stroke: COL.grey, scale: ps, alpha: pa * fadeOut(g, 27.3), rot }); });
      [s, a] = pop(g, 29.6); text(h, 'ผมเลยเรียนรู้ที่จะเงียบ...', 540, 1540, 70, '#cfcadb', { scale: s, alpha: a * fadeOut(g, 31.2), shadow: true });
      [s, a] = pop(g, 31.3); text(h, '...และรอ', 540, 1540, 96, COL.purple, { scale: s, alpha: a * fadeOut(g, 34.3), glow: COL.violet });
    });
  },
};
