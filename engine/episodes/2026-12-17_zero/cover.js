// ปกคลิป "เลขศูนย์": โอมตาเรืองแสงม่วงในห้วงอาณาเขต ยักษ์ 50,000 ตั้งตระหง่านข้างหลัง
//   node render.mjs episodes/2026-12-17_zero/cover.js ../episodes/2026-12-17_zero/cover.png --still 0.5
import { THREE, buildWorld, labelAbove, camTrack, POS } from './common.js';
import { createHud, text, pill, COL } from '/lib/hud.js';
import { createDomain, PURPLE } from '/lib/fx.js';
const OHM_Z = 12, T = 70.0;
const OPEN = { shoulderR: [-1.5, 0.5, -0.05], elbowR: [-1.7, 0, 0], shoulderL: [-0.35, 0, 0.85], elbowL: [-0.35, 0, 0], head: [-0.12, 0, 0], torso: [-0.1, 0, 0], hipL: [-0.15, 0, 0.12], hipR: [0.05, 0, -0.12], kneeL: [0.3, 0, 0] };
const LEAN = { torso: [0.45, 0, 0], head: [0.25, 0, 0], shoulderL: [-0.6, 0, 0.5], shoulderR: [-0.6, 0, -0.5], elbowL: [-0.8, 0, 0], elbowR: [-0.8, 0, 0] };

export default {
  duration: 1, mood: 'mystery', bloom: 0.8,
  setup(ctx) {
    const W = buildWorld(ctx, { rain: false, crowdCount: 0 });
    W.city.group.visible = false;
    W.vendor.root.visible = W.police.root.visible = W.hero.root.visible = false;
    for (const k of ['vendor', 'police', 'hero', 'ohm']) W.L[k].setOpacity(0);
    W.domain = createDomain(ctx.scene, { center: [POS.ohm[0], 0, OHM_Z], facing: -1 });
    W.key = new THREE.PointLight(PURPLE.main, 30, 40, 1.2); W.key.position.set(2, 9, OHM_Z - 7); ctx.scene.add(W.key);
    W.gl = new THREE.PointLight(0xff4d6d, 60, 40, 1.0); W.gl.position.set(0, 16, OHM_Z + 8); ctx.scene.add(W.gl);
    W.hud = createHud(ctx.THREE, ctx.scene, ctx.camera);
    return W;
  },
  update(t, { camera, actions: A, stage }, W) {
    // giant looming behind Ohm, leaning in
    const gi = W.giant; gi.root.position.set(1.5, 0, OHM_Z + 15); gi.root.rotation.y = Math.PI;
    gi.setPose(LEAN); gi.setExpression('angry', false);
    labelAbove(W.L.giant, gi, { t, lift: 3.4 }); W.L.giant.setOpacity(1);
    const ohm = W.ohm; ohm.root.position.set(POS.ohm[0], 0.6, OHM_Z); ohm.root.rotation.y = Math.PI;
    ohm.setPose(OPEN); ohm.setExpression('serious', false); W.eyes.set(1.2, T);
    W.domain.update(T, { open: 1, sinceBoom: 5, camera, origin: null });
    stage.bloomPass.strength = 0.6;
    camTrack(camera, [[0, { pos: [POS.ohm[0] - 2.2, 4.2, OHM_Z - 8.5], look: [POS.ohm[0] + 0.3, 9.0, OHM_Z + 2], fov: 52 }]], 0, A.ease);
    camera.rotateZ(-0.04);
    W.hud.draw(camera, (h) => {
      text(h, 'ทุกคนบอกว่าผมคือ', 540, 120, 80, COL.white, { glow: COL.violet });
      text(h, '0', 290, 340, 340, COL.purple, { glow: COL.hot });
      text(h, 'ที่อ่อน', 700, 280, 110, COL.white, { glow: COL.violet });
      text(h, 'ที่สุด', 700, 410, 110, COL.white, { glow: COL.violet });
      pill(h, 'แต่ไม่มีใครรู้...', 540, 1700, 66, { fill: COL.violet, color: '#fff', rot: -0.03 });
      pill(h, 'OHM STORY', 540, 1830, 40, { fill: COL.dark, stroke: COL.violet });
    });
  },
};
