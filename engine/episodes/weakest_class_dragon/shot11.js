// Scene 11 (he steps forward): back on the ruined peak. The warriors flee past him; Ohm walks alone towards the
// dragon. HP bars over both heads.
// VO: s11a "ขณะที่เหล่านักรบถอยหนี"  s11b "โอมกลับก้าวไปข้างหน้า"  s11c "เพราะเขารู้ว่า... นี่คือโอกาสเดียวที่จะหยุดมัน"
// A  high behind Ohm: armoured warriors run back past him (spaced, own lanes and speeds), he keeps walking in
// B  low front hero angle: Ohm walks towards us, warriors running off behind him, eyes faintly blue
// C  low behind Ohm, wide: the dragon roars; HP bars on both
import { createNPC, giveProp } from '../../lib/npc.js';
import * as T from '../../lib/toonworld.js';
import { CUES, DUR } from './vo_cues.js';
import { cue } from './common.js';
import { peakSet, barAnchors } from './peak.js';

const C = CUES.shot11, D = DUR.shot11;
const CUT1 = cue(C, 's11b').t - 0.15, CUT2 = cue(C, 's11c').t - 0.15;
const RUN = [
  { x: -12, z: 40, dx: -0.25, v: 9.5, t0: 0.0, kind: 'warrior', prop: 'sword' },
  { x: 10, z: 30, dx: 0.3, v: 8.2, t0: 0.15, kind: 'warrior', prop: 'shield' },
  { x: -5, z: 55, dx: -0.12, v: 10.5, t0: 0.4, kind: 'adventurer', prop: 'spear' },
  { x: 16, z: 50, dx: 0.2, v: 9.0, t0: 0.7, kind: 'mage', prop: 'staff' },
  { x: 4, z: 66, dx: 0.35, v: 11, t0: 1.0, kind: 'warrior', prop: 'sword' },
];
const ohmZ = (t) => -14 + t * 1.25;

export default {
  duration: D, mood: 'danger', bloom: 0.75,
  setup(ctx) {
    const s = peakSet(ctx, C);
    s.run = RUN.map((r, i) => { const n = createNPC({ seed: 300 + i * 11, kind: r.kind }); ctx.scene.add(n.root); giveProp(n, r.prop, r.prop === 'shield' ? { side: 'L' } : {}); return { ...r, n }; });
    return s;
  },
  update(t, { camera, actions: A, lib }, s) {
    const V = s.THREE.Vector3;
    T.tick(t); s.W.tick(t);
    const roar = A.progress(t, CUT2 + 0.2, CUT2 + 0.7) * (1 - A.progress(t, CUT2 + 2.6, CUT2 + 3.4));
    s.D.update(t, { spread: 1, flap: 0.2 + roar * 0.4, roar, core: 0.3, look: -0.3 + Math.sin(t * 0.4) * 0.06, breath: roar * 0.5 });
    for (const r of s.run) {
      const u = Math.max(0, t - r.t0), z = r.z - r.v * u, x = r.x + r.dx * r.v * u * 0.4;
      r.n.root.position.set(x, s.W.heightAt(x / 3, z / 3) * 3, z); r.n.root.rotation.y = Math.PI + Math.atan(r.dx * 0.4);
      r.n.setPose(A.walk(t + r.x, { speed: r.v * 0.3, run: true }));
      r.n.setExpression('scared', false);
      r.n.root.visible = z > -60 && t < CUT2;
    }
    const { ohm } = s;
    const z = ohmZ(t);
    ohm.root.position.set(0, 0, z); ohm.root.rotation.y = 0;
    ohm.setPose(A.addPose(A.walk(t, { speed: 0.62 }), { torso: [0.05, 0, 0] }));
    ohm.setExpression('determined', A.isBlinking(t, 4));
    s.sword.set(1, t, 0.15); s.eyes.set(0.45 + 0.1 * Math.sin(t * 2), t);
    s.bolt.update(t, { on: t > 1.3 && t < 1.45 ? 1 : 0 }); s.bolt2.update(t, { on: (t > CUT2 + 0.4 && t < CUT2 + 0.55) || (t > CUT2 + 0.65 && t < CUT2 + 0.75) ? 1 : 0 });
    if (t < CUT1) {
      lib.cameraAt(camera, [[0, { pos: [5, 11, z - 26], look: [0, 7, 40], fov: 48 }], [CUT1, { pos: [4, 10, ohmZ(CUT1) - 22], look: [0, 8, 40], fov: 48 }]], t, A.ease.linear);
      s.dof.focus = 30; s.dof.aperture = 0.0003;
    } else if (t < CUT2) {
      camera.position.set(-2.4, 2.3, z + 8.5); camera.fov = 44; camera.updateProjectionMatrix(); camera.lookAt(0, 5.0, z);
      s.dof.focus = 8.8; s.dof.aperture = 0.004;
    } else {
      lib.cameraAt(camera, [[CUT2, { pos: [-3, 3.0, z - 20], look: [4, 16, 80], fov: 50 }], [D, { pos: [-2.5, 3.8, ohmZ(D) - 17], look: [4, 18, 80], fov: 50 }]], t, A.ease.linear);
      s.dof.focus = 60; s.dof.aperture = 0.0003;
    }
    const sh = roar > 0.6 ? (roar - 0.6) * 1.2 : 0;
    camera.position.x += Math.sin(t * 61) * sh * 0.3; camera.position.y += Math.cos(t * 47) * sh * 0.25;
    const { o, d } = barAnchors(s);
    const show = t >= CUT1 - 0.05 ? A.progress(t, CUT1 + 0.5, CUT1 + 0.9) : 0;
    s.barO.update(t, { world: o, hp: 1, opacity: t < CUT2 ? show : 1, scale: t < CUT2 ? 0.85 : 0.7 });
    s.barD.update(t, { world: d, hp: 1, opacity: t >= CUT2 ? A.progress(t, CUT2 + 0.2, CUT2 + 0.6) : 0, scale: 0.9 });
    s.subs(t);
  },
};
