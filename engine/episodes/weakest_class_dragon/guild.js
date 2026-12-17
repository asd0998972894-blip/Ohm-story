// Guild hall set shared by scenes 3 and 4: hall, awakening crystal on the dais, and a spaced audience of
// young adventurers / townsfolk standing on both sides of the carpet (some chat in pairs, all idle differently).
import * as T from '../../lib/toonworld.js';
import { createNPC, giveProp } from '../../lib/npc.js';

export const DAIS_Y = 3, OHM_DAIS_Z = -47.8, CRYSTAL = [0, 16, -54];
const SPOTS = [
  [-13, -27, 'adventurer'], [-21, -19, 'mage'], [-29, -29, 'villager'], [-11, -14, 'warrior'], [-24, -7, 'villager'], [-17, -34, 'adventurer'],
  [13, -28, 'warrior'], [22, -18, 'adventurer'], [29, -30, 'mage'], [12, -13, 'villager'], [25, -6, 'adventurer'], [18, -35, 'villager'],
];

export function guildSet(scene, stage, lights, THREE) {
  T.toonLighting(stage, lights, 'interior');
  const G = T.guildHall(scene);
  const crystal = T.crystal(scene, { x: CRYSTAL[0], y: CRYSTAL[1], z: CRYSTAL[2], scale: 2.6 });
  const audience = SPOTS.map(([x0, z, kind], i) => {
    let x = x0;
    const npc = createNPC({ seed: 70 + i * 3, kind }); scene.add(npc.root);
    x = Math.sign(x) * (6 + (Math.abs(x) - 11) * 0.6); npc.root.position.set(x, 0, z);
    npc.root.rotation.y = Math.atan2(0 - x, -44 - z) + (i % 3 - 1) * 0.15;      // towards the dais
    if (kind === 'warrior' && i % 2) giveProp(npc, 'spear'); else if (kind === 'mage') giveProp(npc, 'staff', { glow: i % 2 ? 0x8a5aff : 0x3ab0ff });
    return { npc, x, z, ph: i * 1.7, i };
  });
  return { G, crystal, audience };
}

// mood: 'watch' (idle, looking at the dais), 'laugh' (laughing and pointing at Ohm)
export function audienceUpdate(audience, t, A, { laugh = 0, SWORD }) {
  for (const a of audience) {
    const k = Math.max(0, Math.min(1, laugh * 1.6 - (a.i % 4) * 0.15));
    const bob = Math.sin(t * 9 + a.ph) * 0.08 * k;
    const lp = a.i % 3 === 0 ? SWORD.laugh : SWORD.bellyLaugh;
    let pose = A.addPose(A.POSES.relaxed, A.idle(t + a.ph));
    pose = A.blendPose(pose, A.addPose(lp, { torso: [bob, 0, 0], head: [bob * 1.5, 0, 0] }), k);
    a.npc.setPose(pose);
    a.npc.setExpression(k > 0.3 ? 'laugh' : (a.i % 4 === 1 ? 'happy' : 'neutral'), k < 0.3 && A.isBlinking(t, a.ph * 7));
  }
}
