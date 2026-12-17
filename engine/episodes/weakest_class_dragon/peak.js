// Ruined mountain-top battlefield shared by scenes 1 and 11-14: storm light, the ancient black dragon, Ohm with
// sword + analysis eyes, red rim light, lightning, DOF, and the two SAO-style HP bars (original channel design).
import * as T from '../../lib/toonworld.js';
import { dragon } from '../../lib/monsters.js';
import { swordKit, analyzeEyes } from '../../lib/forms.js';
import { hudFor } from './common.js';

export const DRAGON_NAME = 'มังกรดำโบราณ';

export function peakSet({ scene, stage, lights, camera, createOhm, THREE }, cues, { dragonZ = 92, dragonX = 6, dragonYaw = Math.PI + 0.42, keepClear = [], mode = 'storm' } = {}) {
  T.toonLighting(stage, lights, mode);
  const W = T.ruinedPeak(scene, { seed: 3, mode, keepClear: [[-10.5, -21, 7], [-6, -12, 6], ...keepClear] });
  const D = dragon(scene, { scale: 2.0 });
  D.root.position.set(dragonX, 0, dragonZ); D.root.rotation.y = dragonYaw;
  const ohm = createOhm(); scene.add(ohm.root);
  const sword = swordKit(ohm, 'R');
  const eyes = analyzeEyes(ohm);
  const redRim = new THREE.PointLight(0xff3a2a, 14, 50, 1.4); redRim.position.set(10, 8, 22); scene.add(redRim);
  const bolt = T.lightning(scene, { from: [-60, 170, 160], to: [-40, 20, 120], seed: 5, width: 1.4 });
  const bolt2 = T.lightning(scene, { from: [90, 180, 140], to: [70, 10, 110], seed: 9, width: 1.2 });
  const dof = T.cinematicDOF(stage, { focus: 30, aperture: 0.0004, maxblur: 0.008 });
  const { hud, ui, subs } = hudFor(stage, camera, cues);
  const barO = ui.hpBar({ name: 'โอม', level: 35 });
  const barD = ui.hpBar({ name: DRAGON_NAME, level: 99, color: 'enemy', boss: true, width: 560 });
  return { W, D, ohm, sword, eyes, redRim, bolt, bolt2, dof, hud, ui, subs, barO, barD, THREE };
}

// bar anchors: above Ohm's head, above the dragon's head
export function barAnchors(s) {
  const V = s.THREE.Vector3;
  const o = s.ohm.root.getWorldPosition(new V()); o.y += 7.4;
  const d = s.D.headWorld(new V()); d.y += 9;
  return { o, d };
}
