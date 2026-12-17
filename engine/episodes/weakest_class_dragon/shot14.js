// Scene 14 (the kill + loot): the blade hits the core: flash, CRITICAL, the boss HP bar drains to zero, blue
// cracks of light run over the dragon, its core and eyes go dark and it collapses. Ohm lands safely. Then the loot
// window pops up with the rewards.
// VO: s14a "ดาบของเขาทำลายแกนเวท"  s14b "พลังของมังกร... ดับลง"  s14c "และสัตว์ร้ายที่ไม่มีใครเอาชนะได้... ก็ล้มลงในที่สุด"
// A  side close on the impact at the chest   B  low wide front: light cracks, the core dies
// C  wide side: the dragon crashes down, dust, Ohm in the foreground
// D  in front of Ohm, the fallen dragon behind him: loot window "ปราบสำเร็จ!"
import * as T from '../../lib/toonworld.js';
import { createBurst, createParticles } from '../../lib/forms.js';
import { CUES, DUR } from './vo_cues.js';
import { cue, trail, SWORD } from './common.js';
import { peakSet, barAnchors } from './peak.js';
import { leapPath, DZ, DX, DYAW } from './shot13.js';

const C = CUES.shot14, D = DUR.shot14;
const HIT = 0.15, DARK = cue(C, 's14b').t + 1.7, FALL0 = cue(C, 's14c').t + 0.2, FALL1 = cue(C, 's14c').t + 2.9;
const CUT1 = 2.3, CUT2 = 5.5, CUT3 = cue(C, 's14c').t + 4.0 - 0.1, LOOT = CUT3 + 0.35;
const LAND = [-7, 0, 6];

export default {
  duration: D, mood: 'danger', bloom: 0.8,
  setup(ctx) {
    const { THREE } = ctx;
    const s = peakSet(ctx, C, { dragonZ: DZ, dragonX: DX, dragonYaw: DYAW, keepClear: [[0, 14, 14], [-12, -2, 8]] });
    s.burst = createBurst(ctx.scene, { count: 200 });
    s.dust = createParticles(ctx.scene, 260, { soft: true });
    s.D.update(0, { spread: 1 });
    const core = s.D.coreWorld(new THREE.Vector3()), head = s.D.headWorld(new THREE.Vector3());
    const c = [core.x, core.y, core.z];
    s.cracks = [
      [head.x, head.y, head.z], [core.x + 30, core.y + 14, core.z + 8], [core.x - 30, core.y + 14, core.z + 8], [core.x + 4, 1, core.z + 22], [core.x - 6, 2, core.z + 4],
    ].map((to, i) => T.lightning(ctx.scene, { from: c, to, color: 0x7ae8ff, width: 0.5, seed: 11 + i, segments: 12 }));
    s.crit = s.ui.damage('-999,999', { crit: true, size: 96 });
    s.loot = s.ui.loot({ title: 'ปราบสำเร็จ!', subtitle: 'ได้รับไอเทมจากมังกรดำโบราณ', items: [
      { name: 'แกนมังกรดำ', qty: '×1', rarity: 'legendary', icon: 'core', note: 'ไอเทมระดับตำนาน' },
      { name: 'เกล็ดมังกรโบราณ', qty: '×12', rarity: 'epic', icon: 'scale' },
      { name: 'ฉายา: ผู้สังหารมังกร', qty: 'NEW', rarity: 'legendary', icon: 'title' },
      { name: 'ดาบเขี้ยวมังกร', qty: '×1', rarity: 'epic', icon: 'sword' },
      { name: 'EXP', qty: '+999,999', rarity: 'rare', icon: 'xp' },
      { name: 'Gold', qty: '+50,000', rarity: 'common', icon: 'coin' },
    ] });
    s.coreP = core;
    return s;
  },
  update(t, { camera, actions: A, lib }, s) {
    const V = s.THREE.Vector3;
    T.tick(t); s.W.tick(t);
    const coreOn = t < HIT ? 1.0 : t < HIT + 0.3 ? 2.2 : Math.max(0, 1.4 * (1 - A.progress(t, HIT + 0.3, DARK)));
    const fall = A.progress(t, FALL0, FALL1, A.ease.in);
    const shudder = A.progress(t, HIT, HIT + 0.2) * (1 - A.progress(t, 2.0, 3.0));
    s.D.update(t, { spread: 1 - fall * 0.3, flap: 0.2 + shudder * 0.6, roar: Math.max(shudder * 0.8, A.progress(t, FALL0 - 0.4, FALL0) * (1 - fall)), core: coreOn, collapse: fall, look: -0.15 + Math.sin(t * 17) * 0.04 * shudder });
    s.burst.update(t, t >= HIT ? HIT : null, s.coreP.clone().add(new V(0, -3, -2)), 0x7ae8ff, 3.0);
    s.cracks.forEach((b, i) => b.update(t, { on: t > HIT + 0.1 + i * 0.12 && t < DARK && Math.sin(t * 23 + i * 2) > -0.2 ? 1 : 0 }));
    // dust when the body hits the ground
    const grey = new s.THREE.Color(0x6a5a64);
    for (let i = 0; i < s.dust.count; i++) {
      const a = t - (FALL1 - 0.3); if (a < 0 || a > 3.5) { s.dust.hide(i); continue; }
      const ang = i * 2.399, sp = 10 + (i % 7) * 4, k = A.ease.out(Math.min(1, a / 2.5));
      s.dust.set(i, s.D.root.position.x + Math.cos(ang) * sp * k * 1.6, 1 + (i % 5) * 1.5 * k + a * 1.2, s.D.root.position.z + Math.sin(ang) * sp * k, 5 + k * 9, (1 - a / 3.5) * 0.4, grey);
    }
    s.dust.commit();
    // Ohm: final push into the core, kick off, fall, land, stand; turns to us at the end
    const { ohm } = s;
    if (t < HIT + 0.35) {
      ohm.root.position.copy(leapPath(s, 0.92 + 0.08 * A.progress(t, 0, HIT, A.ease.out), V));
      ohm.setPose(SWORD.stab);
    } else {
      const k = A.progress(t, HIT + 0.35, 1.7, A.ease.in), from = leapPath(s, 1, V);
      const p = from.clone().lerp(new V(...LAND), k); p.y = from.y * (1 - k) + Math.sin(Math.PI * k) * 3;
      ohm.root.position.copy(p);
      const stand = A.progress(t, 1.8, 2.6);
      ohm.setPose(A.addPose(A.blendPose(k < 1 ? A.blendPose(SWORD.leap, SWORD.land, k) : SWORD.land, A.POSES.alert, stand), A.idle(t, 0.5 * stand)));
    }
    const turn = A.progress(t, CUT3 - 0.3, CUT3 + 0.5);
    ohm.root.rotation.y = t < HIT + 0.35 ? 0.3 : (1 - turn) * 0.1 + turn * Math.PI;
    if (t > CUT3) ohm.setPose(A.addPose(A.blendPose(A.POSES.alert, A.POSES.relaxed, turn), A.idle(t, 0.7)));
    ohm.setExpression(t < CUT3 + 0.8 ? 'determined' : 'happy', A.isBlinking(t, 5) && t > 3);
    s.sword.set(1, t, Math.max(0.15, 1.2 * (1 - A.progress(t, 0.8, 3.0)))); s.eyes.set(Math.max(0.3, 1.2 * (1 - A.progress(t, 2.5, 4.5))), t);

    if (t < CUT1) {
      const c = s.coreP;
      lib.cameraAt(camera, [[0, { pos: [c.x - 24, c.y - 3, c.z - 14], look: [c.x - 2, c.y - 2, c.z - 2], fov: 50 }], [CUT1, { pos: [c.x - 27, c.y - 2, c.z - 18], look: [c.x - 2, c.y - 1, c.z], fov: 52 }]], t, A.ease.linear);
      s.dof.focus = 20; s.dof.aperture = 0.0006;
    } else if (t < CUT2) {
      lib.cameraAt(camera, [[CUT1, { pos: [-1, 3.5, -28], look: [1, 14, 45], fov: 52 }], [CUT2, { pos: [-1.5, 4, -22], look: [1, 14, 45], fov: 52 }]], t, A.ease.linear);
      s.dof.focus = 60; s.dof.aperture = 0.0002;
    } else if (t < CUT3) {
      lib.cameraAt(camera, [[CUT2, { pos: [-40, 7, -12], look: [2, 8, 34], fov: 50 }], [CUT3, { pos: [-36, 6, -6], look: [2, 6, 34], fov: 50 }]], t, A.ease.linear);
      s.dof.focus = 50; s.dof.aperture = 0.0002;
    } else {
      lib.cameraAt(camera, [[CUT3, { pos: [LAND[0] - 2, 4.2, LAND[2] - 13], look: [LAND[0] + 2, 9.0, LAND[2] + 10], fov: 50 }], [D, { pos: [LAND[0] - 1.5, 4.4, LAND[2] - 10], look: [LAND[0] + 2, 9.3, LAND[2] + 10], fov: 48 }]], t, A.ease.inOut);
      s.dof.focus = 11; s.dof.aperture = 0.0012;
    }
    const sh = Math.max(Math.max(0, 1 - Math.abs(t - HIT - 0.05) / 0.35), 0.8 * Math.max(0, 1 - Math.abs(t - FALL1) / 0.4));
    camera.position.x += Math.sin(t * 71) * sh * 0.8; camera.position.y += Math.cos(t * 53) * sh * 0.6;

    const hpD = (tt) => 1 - A.progress(tt, HIT + 0.1, HIT + 1.6, A.ease.out);
    const { o, d } = barAnchors(s);
    s.barO.update(t, { world: o, hp: 1, opacity: t < CUT1 ? 0 : t > CUT3 ? 1 - A.progress(t, LOOT - 0.3, LOOT) : 1, scale: 0.7 });
    s.barD.update(t, { world: d, hp: hpD(t), trail: trail(hpD, t, 0.6), opacity: t < CUT3 ? 1 - A.progress(t, FALL1 + 0.2, FALL1 + 0.8) : 0, scale: 0.85 });
    s.crit.update(t, { t0: HIT, x: 560, y: 1250, dur: 1.8 });
    s.loot.update(t, { t0: LOOT, x: 540, y: 1440, scale: 0.76, rowEvery: 0.38 });
    s.subs(t);
  },
};
