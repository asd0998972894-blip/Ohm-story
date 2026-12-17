// Scene 12 (Dragon Analysis): Ohm's eyes blaze; a scan sweeps the dragon from head to claws and finds the purple
// core under the chest scales. BOSS ANALYSIS window, weak-point reticle.
// VO: s12a "เขาใช้ Dragon Analysis... สแกนร่างมังกร"  s12b "และค้นพบว่าแกนเวทใต้เกล็ดอก... คือจุดอ่อนเพียงหนึ่งเดียว!"
// A  close on Ohm: eyes flare blue, he lifts his hand towards the dragon
// B  behind Ohm towards the dragon: scan ring top -> bottom, the core glows through the scales, reticle + window
import * as T from '../../lib/toonworld.js';
import { CUES, DUR } from './vo_cues.js';
import { cue, scanRing, reticle } from './common.js';
import { peakSet, barAnchors } from './peak.js';

const C = CUES.shot12, D = DUR.shot12;
const b = cue(C, 's12b');
const CUT = 2.3, SCAN = 2.5, CORE = b.t + 1.0, WIN = b.t + 0.35;
const OZ = -8;

export default {
  duration: D, mood: 'danger', bloom: 0.8,
  setup(ctx) {
    const s = peakSet(ctx, C);
    s.scan = scanRing(ctx.scene, { radius: 22 });
    s.ret = reticle(s.hud, s.ui, { label: 'จุดอ่อน: แกนเวท', color: '#d48aff' });
    s.win = s.ui.panel({ title: 'BOSS ANALYSIS', accent: '#ff6a5a', rows: [
      ['เป้าหมาย', 'ANCIENT BLACK DRAGON'], ['Rank', 'SSS', '#ff5a4a'], ['HP', '100%', '#6dff7a'], ['จุดอ่อน', 'แกนเวทใต้เกล็ดอก', '#d48aff'], ['เงื่อนไขชนะ', 'ทำลายแกนเวท', '#ffcf4a'],
    ] });
    return s;
  },
  update(t, { camera, actions: A, lib }, s) {
    const V = s.THREE.Vector3;
    T.tick(t); s.W.tick(t);
    const coreK = A.progress(t, CORE, CORE + 0.5);
    s.D.update(t, { spread: 1, flap: 0.15, roar: 0, core: 0.3 + coreK * 1.0, look: -0.3 + Math.sin(t * 0.5) * 0.05 });
    const { ohm } = s;
    ohm.root.position.set(0, 0, OZ); ohm.root.rotation.y = 0.08;
    const raise = A.progress(t, 0.9, 1.6, A.ease.out);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.fightReady, A.addPose(A.POSES.pointFwd, { shoulderR: [-0.35, 0, 0], head: [-0.15, 0, 0] }), raise), A.idle(t, 0.5)));
    ohm.setExpression('determined', false);
    const eg = A.progress(t, 0.5, 0.9, A.ease.out);
    s.eyes.set(eg * 1.25, t); s.sword.set(1, t, 0.4 + 0.3 * eg);
    if (t < CUT) {
      lib.cameraAt(camera, [[0, { pos: [-1.6, 5.4, OZ + 5.2], look: [0, 5.0, OZ], fov: 52 }], [CUT, { pos: [-1.2, 5.3, OZ + 4.2], look: [0, 5.0, OZ], fov: 50 }]], t, A.ease.linear);
      s.dof.focus = 5; s.dof.aperture = 0.006;
    } else {
      lib.cameraAt(camera, [[CUT, { pos: [-9, 5, OZ - 16], look: [5, 17, 90], fov: 52 }], [D, { pos: [-7, 6, OZ - 6], look: [5, 15, 90], fov: 50 }]], t, A.ease.inOut);
      s.dof.focus = 80; s.dof.aperture = 0.0002;
    }
    s.scan.update(t, { t0: SCAN, dur: 1.5, y0: 44, y1: 0.5, center: s.D.root.position.clone().add(new V(0, 0, -6)), r: 24 });
    const { o, d } = barAnchors(s);
    s.barO.update(t, { world: o, hp: 1, opacity: t < CUT ? 0 : 1, scale: 0.7 });
    s.barD.update(t, { world: d, hp: 1, opacity: t < CUT ? 0 : 1, scale: 0.85 });
    s.ret.update(t, { t0: CORE + 0.15, world: s.D.coreWorld(new V()), scale: 0.6 });
    s.win.update(t, { t0: WIN, x: 540, y: 480, scale: 0.74, rowEvery: 0.38 });
    s.subs(t);
  },
};
