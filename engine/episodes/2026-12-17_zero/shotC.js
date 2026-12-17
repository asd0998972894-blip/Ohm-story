// C (0:34.8–0:53.2) "จนคืนนั้น" → ถนนระเบิด ยักษ์ 50,000 โผล่ → ฮีโร่แพ้หมัดเดียว → ทุกคนวิ่งหนี ยกเว้นโอม → ยักษ์ก้มมองหัวเราะ
import { THREE, buildWorld, labelAbove, animatePerson, camTrack, shake, POS } from './common.js';
import { createHud, pop, text, pill, win, fadeOut, fadeIn, flash, COL } from '/lib/hud.js';
import { createShatter, glowSprite } from '/lib/fx.js';
const T0 = 34.8;
const T_BOOM = 36.3, T_HIT = 42.6, OHM_Z = 12;

export default {
  duration: 18.4, mood: 'mystery', bloom: 0.65,
  setup(ctx) {
    const W = buildWorld(ctx, { rain: true });
    const { scene } = ctx;
    W.debris = createShatter(scene, { count: 700, color: 0xff7a3a, seed: 3, box: [12, 2, 10] });
    W.heroHit = createShatter(scene, { count: 300, color: 0xffd36b, seed: 8, box: [2, 2, 2] });
    W.crater = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0x050307, transparent: true, opacity: 0 }));
    W.crater.rotation.x = -Math.PI / 2; W.crater.position.set(POS.giant[0], 0.02, POS.giant[2]); scene.add(W.crater);
    W.lava = glowSprite(scene, 0.1, 0xff3a2a); W.lava.position.set(POS.giant[0], 1, POS.giant[2]);
    W.redLight = new THREE.PointLight(0xff3344, 0, 60, 1.3); scene.add(W.redLight);
    W.hud = createHud(ctx.THREE, scene, ctx.camera);
    return W;
  },
  update(t, { camera, actions: A }, W) {
    const g = t + T0, P = A.progress, E = A.ease;
    const panic = g > T_BOOM + 0.3;

    // crowd: walking, then running away from the giant (+z)
    W.people.forEach((p, i) => {
      animatePerson(p, t, A, { walking: true, scared: panic });
      if (panic) { p.dir = 1; p.npc.root.rotation.y = 0; }
      labelAbove(p.label, p.npc, { t, bob: i }); p.label.setOpacity(g < 45 ? 1 : 0); p.npc.root.visible = g < 48.6;
    });
    W.vendor.root.visible = W.police.root.visible = false; W.L.vendor.setOpacity(0); W.L.police.setOpacity(0);

    // giant rises from the crater, walks toward Ohm, then leans down
    const gi = W.giant, rise = P(g, T_BOOM, T_BOOM + 1.8, E.out);
    const walkK = P(g, 44.0, 48.4, E.inOut);
    const gz = A.lerp(POS.giant[2], -1, walkK);
    gi.root.position.set(0, A.lerp(-19, 0, rise), gz);
    gi.root.visible = g >= T_BOOM;
    let gp = A.poseAt([[0, A.POSES.crouch], [T_BOOM + 1.8, { ...A.POSES.fightReady }], [T_HIT - 0.4, { ...A.POSES.fightReady, shoulderR: [-1.2, 0.6, -1.6], elbowR: [-0.6, 0, 0], torso: [0.1, 0.5, 0] }], [T_HIT, { ...A.POSES.fightReady, shoulderR: [-1.4, -0.8, -0.8], elbowR: [-0.2, 0, 0], torso: [0.1, -0.6, 0] }, E.out], [T_HIT + 0.8, A.POSES.fightReady], [48.4, A.POSES.fightReady], [49.2, { torso: [0.55, 0, 0], head: [0.25, 0, 0], shoulderL: [-0.3, 0, 0.4], shoulderR: [-0.3, 0, -0.4], hipL: [-0.4, 0, 0.1], hipR: [-0.4, 0, -0.1], kneeL: [0.5, 0, 0], kneeR: [0.5, 0, 0], hipsY: -0.3 }]], g);
    if (walkK > 0 && walkK < 1) gp = A.addPose(gp, A.walk(g, { speed: 0.6, amount: 0.8 }));
    if (g > 49.2) gp = A.addPose(gp, { torso: [Math.abs(Math.sin(g * 8)) * 0.06, 0, 0] });      // laughing shake
    gi.setPose(A.addPose(gp, A.idle(g, 0.6)));
    gi.setExpression(g > 49.0 ? 'laugh' : 'angry', false);
    gi.root.updateMatrixWorld(true);
    labelAbove(W.L.giant, gi, { t, lift: 3.6 }); W.L.giant.setOpacity(P(g, 40.3, 40.6)); W.L.giant.set('50,000', '#ff4d6d', Math.max(0, Math.sin(g * 13)) * 0.6);
    const ghead = gi.joints.head.localToWorld(new THREE.Vector3(0, 1, 1));
    W.redLight.position.copy(ghead); W.redLight.intensity = gi.root.visible ? 40 : 0;
    W.crater.material.opacity = g > T_BOOM ? 0.85 : 0;
    W.lava.scale.setScalar(g > T_BOOM ? 14 + Math.sin(g * 6) * 1.5 : 0.01); W.lava.material.opacity = g > T_BOOM ? 0.55 * (1 - walkK * 0.6) : 0;
    W.debris.update(g - T_BOOM, new THREE.Vector3(POS.giant[0], 0, POS.giant[2]));

    // hero: flies from the rooftop at the giant's head, gets swatted into a building
    const hero = W.hero;
    if (g < 40.4) { hero.root.position.set(...POS.hero); hero.setPose(A.addPose(A.POSES.fightReady, A.idle(g))); hero.setExpression('angry'); hero.root.rotation.y = Math.PI / 2; }
    else if (g < T_HIT) {
      const k = P(g, 40.4, T_HIT, E.inOut), hx = A.lerp(POS.hero[0], -1.5, k), hy = A.lerp(POS.hero[1], 15, k) + Math.sin(k * Math.PI) * 5, hz = A.lerp(POS.hero[2], POS.giant[2] + 3, k);
      hero.root.position.set(hx, hy, hz); hero.root.rotation.set(0, Math.atan2(0 - hx, POS.giant[2] - hz), 0);
      hero.setPose({ shoulderR: [-2.9, 0, 0], shoulderL: [0.3, 0, 0.3], hipL: [0.4, 0, 0], hipR: [0.5, 0, 0], kneeL: [0.6, 0, 0], torso: [0.3, 0, 0] }); hero.setExpression('angry');
    } else {
      const k = P(g, T_HIT, T_HIT + 0.9, E.out);
      hero.root.position.set(A.lerp(-1.5, 13.5, k), A.lerp(15, 7, k), A.lerp(POS.giant[2] + 3, -22, k));
      hero.root.rotation.set(g * 9, 0, g * 5);
      hero.setPose(A.POSES.shocked); hero.setExpression('shock');
      if (g > T_HIT + 0.9) { hero.root.position.set(13.2, 0.3, -22); hero.root.rotation.set(0, -Math.PI / 2, 0); hero.setPose(A.POSES.sitGround); hero.setExpression('blank'); }
    }
    if (hero.cape) hero.cape.rotation.x = -0.3 - Math.sin(g * 5) * 0.2;
    labelAbove(W.L.hero, hero, { t, lift: 1.6 }); W.L.hero.setOpacity(g > 40.4 && g < T_HIT ? 1 : 0);
    W.heroHit.update(g - T_HIT - 0.85, new THREE.Vector3(12.5, 6, -22));

    // Ohm: stops, then stands firm facing the giant
    const ohm = W.ohm;
    ohm.root.position.set(POS.ohm[0], 0, OHM_Z + Math.min(0, (g - 35.6)) * 1.2); ohm.root.rotation.y = Math.PI;
    let op = A.poseAt([[0, A.walk(0)], [35.6, 'relaxed'], [36.0, { ...A.POSES.relaxed, head: [-0.12, 0, 0] }]], g);
    if (g < 35.6) op = A.walk(g, { speed: 0.8 });
    ohm.setPose(A.addPose(op, A.idle(g))); ohm.setExpression(g < 36.4 ? 'sad' : g < 44 ? 'surprised' : 'serious', A.isBlinking(g));
    labelAbove(W.L.ohm, ohm, { t }); W.L.ohm.setOpacity(1);
    W.city.update(g, { rainCenter: camera.position, rainAmount: 0.7 });

    // camera
    const boomShake = g > T_BOOM ? Math.exp(-(g - T_BOOM) * 1.8) * 0.05 : 0;
    if (g < 40.4) camTrack(camera, [[34.8, { pos: [3.5, 6.5, OHM_Z + 15], look: [0.3, 5.0, -4], fov: 42 }], [T_BOOM, { pos: [3.2, 6.5, OHM_Z + 14], look: [0.3, 6.0, -12], fov: 42 }], [40.4, { pos: [3.6, 4.5, OHM_Z + 15], look: [0, 11, -30], fov: 44 }]], g, E);
    else if (g < 45.0) camTrack(camera, [[40.4, { pos: [5.0, 3.5, 4], look: [-1, 15, -28], fov: 50 }], [45.0, { pos: [4.0, 4.0, 1], look: [1, 13, -27], fov: 48 }]], g, E);
    else if (g < 48.6) camTrack(camera, [[45.0, { pos: [1.8, 3.0, 3.5], look: [0.5, 5.0, OHM_Z], fov: 42 }], [48.6, { pos: [1.4, 3.6, 5.5], look: [0.5, 5.2, OHM_Z], fov: 38 }]], g, E);
    else camTrack(camera, [[48.6, { pos: [5.5, 3.0, OHM_Z + 17], look: [0, 10.5, 1], fov: 50 }], [53.2, { pos: [4.5, 3.4, OHM_Z + 14.5], look: [0, 11, 1], fov: 48 }]], g, E);
    shake(camera, g, boomShake + (g > 44 && g < 48.4 ? 0.006 * Math.abs(Math.sin(g * 4.7)) : 0) + (g > T_HIT && g < T_HIT + 0.5 ? 0.02 : 0));

    // typography
    W.hud.draw(camera, (h) => {
      let [s, a] = pop(g, 35.0); text(h, 'จนคืนนั้น...', 540, 360, 110, COL.white, { scale: s, alpha: a * fadeOut(g, T_BOOM - 0.1, 0.1) });
      flash(h, g > T_BOOM ? Math.exp(-(g - T_BOOM) * 4) : 0, '255,80,90');
      [s, a] = pop(g, 38.0, 0.25); text(h, '50,000', 540 + Math.sin(g * 60) * 6, 330, 210, COL.red, { scale: s, alpha: a * fadeOut(g, 40.2), glow: COL.red });
      [s, a] = pop(g, 38.3); pill(h, 'อันตรายระดับสูงสุด', 540, 500, 56, { fill: COL.red, color: '#fff', scale: s, alpha: a * fadeOut(g, 40.2) });
      // hero's number shatters on the hit
      if (g > 41.0 && g < 45.0) {
        const al = fadeIn(g, 41.0) * fadeOut(g, 44.6);
        if (g < T_HIT) { [s] = pop(g, 41.0); text(h, '9,999', 540, 360, 190, COL.gold, { scale: s, alpha: al, glow: COL.gold }); }
        else {
          const k = g - T_HIT; const chars = ['9', ',', '9', '9', '9'];
          chars.forEach((c, i) => text(h, c, 330 + i * 105 + (i - 2) * k * 160, 360 + k * k * 900 + i * k * 40, 190, COL.gold, { alpha: al * Math.max(0, 1 - k * 0.6), rot: (i - 2) * k * 1.4 }));
          [s, a] = pop(g, T_HIT + 0.2); pill(h, 'หมัดเดียว', 540, 1540, 64, { fill: COL.dark, stroke: COL.red, scale: s, alpha: a * al });
        }
      }
      [s, a] = pop(g, 47.2); text(h, 'ยกเว้นผม', 540, 1540, 96, COL.purple, { scale: s, alpha: a * fadeOut(g, 48.5), glow: COL.violet });
      // 0 vs 50,000 card
      const vs = win(g, 50.4, 53.2, 0.2, 0.2);
      if (vs > 0) {
        let [cs] = pop(g, 50.4); text(h, '0', 270, 360, 200, COL.grey, { scale: cs, alpha: vs, glow: '#6b6880' });
        [cs] = pop(g, 50.6); text(h, 'VS', 540, 360, 90, COL.white, { scale: cs, alpha: vs });
        [cs] = pop(g, 50.8); text(h, '50,000', 800, 360, 120, COL.red, { scale: cs, alpha: vs, glow: COL.red });
      }
    });
  },
};
