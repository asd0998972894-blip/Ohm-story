// Shot 12 (38.00-41.75) "โอมจึงตะโกนซ้ำอีกครั้ง / ฮัส! ฮัส! ฮัส!" : three shouts, the frozen slime squashes on each hit
import { createDungeon } from '../../lib/dungeon.js';
import { createSlime } from '../../lib/monsters.js';
import { createSoundWaves } from '../../lib/fx_sound.js';
import { caveLights, camera, kf, XP, makeHud, comicText, popScale } from './common.js';
const START = 38.0, L = (g) => g - START, HITS = [L(39.74), L(40.38), L(40.94)];
export default {
  duration: 3.75, mood: 'mystery', bloom: 0.55,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'tunnel', torchLights: 4 });
    caveLights(scene, stage, lights, 'tunnel', [0, 0, 2]);
    const ohm = createOhm(); ohm.root.position.set(-1.2, 0, 6); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const slime = createSlime(); slime.root.position.set(0.8, 0, -2); scene.add(slime.root);
    const waves = createSoundWaves(scene, { pool: 40 });
    const hud = makeHud(stage);
    const txts = [[300, 1450, -0.2, 3], [760, 1580, 0.15, 5], [540, 1250, -0.05, 8]].map(([x, y, r, sd]) => ({ x, y, r, it: hud.add(comicText('HUSS!', { size: 150, seed: sd }), { x, y, opacity: 0, z: 3 }) }));
    return { d, ohm, slime, waves, txts };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(t);
    // prep (inhale) then three punchy shouts
    const track = [[0, 'alert'], [1.0, XP.inhale], [HITS[0] - 0.12, XP.inhale]];
    HITS.forEach((h, i) => { track.push([h - 0.04, XP.shoutForward, (x) => 1 - Math.pow(1 - x, 3)], [h + 0.32, i < 2 ? XP.cupShout : XP.shoutForward]); });
    track.push([3.75, XP.shoutPower]);
    s.ohm.setPose(A.addPose(A.poseAt(track, t), A.idle(t, 0.4)));
    const shouting = HITS.some((h) => t > h - 0.06 && t < h + 0.32) || t > HITS[2];
    s.ohm.setExpression(shouting ? 'shout' : t > 1.0 ? 'determined' : 'serious', !shouting && A.isBlinking(t));
    s.waves.update(t, HITS.map((h) => ({ t0: h, pos: [-1.0, 5.3, 5.0], dir: [0.25, -0.35, -1], power: 0.85 })));
    let sq = 0; for (const h of HITS) { const a = t - h - 0.18; if (a > 0 && a < 0.5) sq = Math.max(sq, 0.7 * Math.exp(-a * 7)); }
    s.slime.set({ freeze: 1, eyes: 'shock', squash: sq, wobbleT: t });
    s.txts.forEach((o, i) => { const p = popScale(t, HITS[i], { dur: 0.18, tOut: HITS[i] + 0.45, outDur: 0.15 }); o.it.set({ scale: p, opacity: Math.min(1, p * 2), rot: o.r }); });
    camera(cam, t, { pos: kf(t, [[0, [4.2, 6.8, 16.5]], [3.75, [3.8, 6.4, 15]]]), look: kf(t, [[0, [0.4, 2.4, -1.5]], [3.75, [0.6, 2.0, -2]]]), fov: 40,
      shakes: HITS.map((h) => ({ t0: h, amp: 0.14, dur: 0.3 })) });
  },
};
