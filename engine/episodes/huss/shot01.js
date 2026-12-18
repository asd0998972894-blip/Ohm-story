// Huss — scene 1: "ในเมืองนี้... ทุกคนเกิดมา จะมีพลังวิเศษตั้งแต่เกิด"
// Drone flies down over the Toon World street on a bright day. Townsfolk walk naturally (rule 9), some talk,
// some look at things; little glows of magic in people's hands (fire, water, wind) hint that everyone has a power.
// The drone settles on Ohm standing on the sidewalk, looking around happily.
import * as T from '../../lib/toonworld.js';
import { createHud, createCaptions } from '../../lib/hud.js';
import { createCrowd } from '../../lib/townsfolk.js';
import { CUES, capsOf } from './vo_cues.js';

const SW = 0.54;           // sidewalk top (street metres x WORLD 3)
const OHM = [17.6, 6];     // Ohm on the right sidewalk, outside the walking lane (lamps x=±12.6, trees x=±17.4)

export default {
  duration: 3.8,
  mood: 'day',
  bloom: 0.32,
  setup({ scene, stage, createOhm, lights, lib }) {
    T.toonLighting(stage, lights, 'day');
    T.street(scene, { mode: 'day', seed: 7, keepClear: [-30, 30] });
    const dof = T.cinematicDOF(stage, { focus: 30, aperture: 0.0025, maxblur: 0.008 });
    const r = lib.rng(31);
    const crowd = createCrowd(scene, r, {
      // one lane per sidewalk, between the lamp posts and the trees, so nobody walks through a pole or a tree
      lanes: [{ x: 14.3, dir: -1, y: SW }, { x: -14.3, dir: 1, y: SW }],
      perLane: 5, zRange: [-90, 20], duration: 3.8,
      standers: [
        { x: -17.0, z: -20, y: SW, ry: Math.PI / 2 + 0.3, kind: 'talk' }, { x: -18.6, z: -16.8, y: SW, ry: -Math.PI / 2 - 0.6, kind: 'talk' },
        { x: 18.0, z: -22, y: SW, ry: -0.6, kind: 'look' }, { x: -17.6, z: 10, y: SW, ry: 0.4, kind: 'phone' },
        { x: 18.4, z: -38, y: SW, ry: 2.6, kind: 'idle' }, { x: -18.0, z: -44, y: SW, ry: 0.8, kind: 'look' },
        { x: 21.8, z: -12, y: SW, ry: -1.2, kind: 'talk' }, { x: -21.5, z: -30, y: SW, ry: 1.0, kind: 'idle' },
        { x: 22.2, z: -3, y: SW, ry: -0.7, kind: 'look' },
      ],
      // two people crossing the road (different places, opposite ways)
      paths: [{ from: [-11, -16], to: [11, -26], y: 0.06 }, { from: [11, -48], to: [-11, -40], y: 0.06, start: 0.3 }],
    });
    // magic in a few hands: fire, water, wind sparkle
    // people order: 10 lane walkers (0-9), 2 road crossers (10-11), standers (12-20)
    const glows = [[0xff7a2a, 12], [0x3ab8ff, 13], [0xe8f6ff, 14], [0x3ab8ff, 15], [0xff7a2a, 18], [0xe8f6ff, 10], [0xff7a2a, 20], [0x3ab8ff, 4]].map(([c, i]) => ({ g: T.glowSprite(scene, { color: c, size: 4.5, intensity: 3 }), q: crowd.people[i] }));
    const sparkles = T.floaters(scene, { count: 260, center: [0, 1, -10], area: 70, height: 14, color: 0xffe59a, size: 0.35, seed: 5 });
    const ohm = createOhm(); ohm.root.position.set(OHM[0], SW, OHM[1]); ohm.root.rotation.y = -0.35; scene.add(ohm.root);
    const hud = createHud(1080, 1920); lib.addHudPass(stage, hud);
    return { dof, crowd, glows, sparkles, ohm, caps: createCaptions(hud, capsOf('shot01'), { y: 560 }) };
  },
  update(t, { camera, actions: A, lib }, S) {
    T.tick(t);
    S.crowd.update(t);
    S.sparkles.update(t);
    for (const { g, q } of S.glows) {                    // float just above the person's right hand
      const P = q.p.root.position, ry = q.p.root.rotation.y;
      g.position.set(P.x - Math.cos(ry) * 1.6, P.y + 3.2 + Math.sin(t * 4 + P.z) * 0.15, P.z + Math.sin(ry) * 1.6);
      g.scale.setScalar(4.5 * (1 + Math.sin(t * 7 + P.x) * 0.15));
    }
    const look = Math.sin(t * 1.2) * 0.35;
    S.ohm.setPose(A.addPose(A.addPose(A.POSES.relaxed, { head: [-0.08, look, 0], torso: [0, look * 0.3, 0] }), A.idle(t)));
    S.ohm.setExpression(t < 2.2 ? 'happy' : 'surprised', A.isBlinking(t));
    lib.cameraAt(camera, [
      [0, { pos: [4, 62, 95], look: [6, 0, -25], fov: 40 }],
      [3.8, { pos: [16.4, 5.3, 25], look: [17.8, 4.7, 4], fov: 38 }, A.ease.out],
    ], t);
    S.dof.focus = camera.position.distanceTo(S.ohm.root.position);
    S.caps(t);
  },
};
