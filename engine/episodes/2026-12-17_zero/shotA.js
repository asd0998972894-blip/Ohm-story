// A (0:00–0:17.2) เมืองยามค่ำ → ตัวเลขบนหัว → แม่ค้า 200 → ตำรวจ 800 → ฮีโร่ 9,999
import { buildWorld, labelAbove, animatePerson, camTrack, POS } from './common.js';
import { createHud, pop, text, pill, win, fadeOut, COL } from '/lib/hud.js';
import { fmt } from '/lib/fx.js';
const T0 = 0;

export default {
  duration: 17.2, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const W = buildWorld(ctx, { rain: false });
    W.giant.root.visible = false; W.L.giant.setOpacity(0);
    W.hud = createHud(ctx.THREE, ctx.scene, ctx.camera);
    return W;
  },
  update(t, { camera, actions: A }, W) {
    const g = t + T0, P = A.progress, E = A.ease;
    // people
    W.people.forEach((p, i) => {
      animatePerson(p, t, A); labelAbove(p.label, p.npc, { t, bob: i });
      p.npc.root.visible = !(g >= 8.0 && g < 12.6);
      p.label.setOpacity(p.npc.root.visible ? P(g, 3.4 + (i % 8) * 0.25, 3.7 + (i % 8) * 0.25) : 0);   // numbers pop in one by one
    });
    W.ohm.root.visible = !(g >= 8.0 && g < 12.6);
    W.ohm.setPose(A.addPose(A.POSES.relaxed, A.idle(g))); W.ohm.setExpression('neutral', A.isBlinking(g));
    labelAbove(W.L.ohm, W.ohm, { t }); W.L.ohm.setOpacity(0);
    W.vendor.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [8.6, 'relaxed'], [9.2, 'wave', E.back], [10.2, 'wave'], [10.6, 'relaxed']], g), A.idle(g)));
    W.vendor.setExpression(g > 8.6 ? 'smile' : 'neutral', A.isBlinking(g, 1));
    labelAbove(W.L.vendor, W.vendor, { t }); W.L.vendor.set(fmt(200 * P(g, 8.0, 9.0, E.out))); W.L.vendor.sprite.scale.set(4.2, 1.6, 1);
    W.police.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [10.6, 'relaxed'], [11.1, 'armsCrossed']], g), A.idle(g)));
    W.police.setExpression('neutral', A.isBlinking(g, 2));
    labelAbove(W.L.police, W.police, { t }); W.L.police.set(fmt(800 * P(g, 10.6, 11.6, E.out))); W.L.police.sprite.scale.set(4.2, 1.6, 1);
    const heroPose = A.poseAt([[0, 'armsCrossed'], [14.2, 'armsCrossed'], [14.8, { ...A.POSES.victory, shoulderR: [-0.2, 0, -2.6], shoulderL: [0, 0, 0.2] }, E.back]], g);
    W.hero.setPose(A.addPose(heroPose, A.idle(g))); W.hero.setExpression('smile', A.isBlinking(g, 3));
    if (W.hero.cape) W.hero.cape.rotation.x = -0.25 - Math.sin(g * 3) * 0.12;
    labelAbove(W.L.hero, W.hero, { t, lift: 1.6 }); W.L.hero.setOpacity(0);
    W.city.update(g);

    // camera: three set-ups with hard cuts at 8.0 and 12.6, police at 10.4
    if (g < 8.0) camTrack(camera, [[0, { pos: [0, 42, 44], look: [0, 6, -50], fov: 42 }], [5.5, { pos: [3, 9, 22], look: [0, 5, -12], fov: 40 }], [8.0, { pos: [2.6, 5.2, 15], look: [1.5, 4.6, -6], fov: 40 }]], g, E);
    else if (g < 10.4) camTrack(camera, [[8.0, { pos: [-0.5, 4.4, 7.5], look: [8.2, 4.3, -9], fov: 40 }], [10.4, { pos: [0.8, 4.6, 5.0], look: [8.2, 4.5, -9], fov: 38 }]], g, E);
    else if (g < 12.6) camTrack(camera, [[10.4, { pos: [0.5, 4.4, 1.0], look: [-8, 4.3, -15], fov: 40 }], [12.6, { pos: [-0.8, 4.6, -1.5], look: [-8, 4.5, -15], fov: 38 }]], g, E);
    else camTrack(camera, [[12.6, { pos: [-3.5, 17.5, -19], look: [-11.8, 25.8, -27], fov: 44 }], [17.2, { pos: [-5.5, 19.5, -20.5], look: [-11.8, 26.2, -27], fov: 40 }]], g, E);

    // typography
    W.hud.draw(camera, (h) => {
      let [s, a] = pop(g, 0.8); text(h, 'ในเมืองนี้', 540, 330, 120, COL.white, { scale: s, alpha: a * fadeOut(g, 7.6) });
      [s, a] = pop(g, 2.0); text(h, 'ทุกคนมีตัวเลขลอยบนหัว', 540, 470, 76, COL.purple, { scale: s, alpha: a * fadeOut(g, 7.6) });
      [s, a] = pop(g, 4.6); pill(h, 'แข็งแกร่งแค่ไหน?', 540, 1560, 60, { fill: COL.dark, stroke: COL.violet, scale: s, alpha: a * fadeOut(g, 7.6) });
      // character cards
      const card = (t0, t1, name, val, col) => {
        const al = win(g, t0, t1, 0.2, 0.15); if (al <= 0) return;
        const [cs] = pop(g, t0);
        pill(h, name, 540, val ? 300 : 1560, 64, { fill: COL.dark, color: COL.white, stroke: val ? null : COL.violet, scale: cs, alpha: al });
        if (val) text(h, val, 540, 470, 190, col, { scale: cs, alpha: al, glow: col });
      };
      card(8.0, 10.4, 'แม่ค้าข้าวแกง', null, COL.purple);
      card(10.4, 12.6, 'ตำรวจ', null, COL.purple);
      card(13.0, 17.2, 'ฮีโร่ประจำเมือง', fmt(9999 * P(g, 14.2, 15.6, E.out)), COL.gold);
    });
  },
};
