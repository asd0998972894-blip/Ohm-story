// OHM STORY: "ดาบที่ไม่มีใครดึงออก". The whole episode is one shot module on one clock (seconds from the start of the video),
// so any part can be previewed or rendered alone:  node render.mjs episodes/sword_in_stone/episode.js out.mp4 --from 58 --to 62
// Shots live in scene12.js, scene34.js, scene56.js, scene78.js; timing comes from vo_cues.js (made from the voice files).
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import { createDragon, DRAGON } from '../../lib/dragon.js';
import { DURATION } from './vo_cues.js';
import { buildWorld } from './world.js';
import { buildFx } from './fx.js';
import { buildCast } from './cast.js';
import { Kit } from './kit.js';
import { SHOTS } from './shots.js';

function bandaid(d) {          // the sore spot on the dragon's back: a red bump, later a big plaster cross
  const g = new THREE.Group(); d.torso.add(g); const bumpM = new THREE.MeshStandardMaterial({ color: 0xff5a5a, roughness: 0.55, emissive: 0xff2a2a, emissiveIntensity: 0.25, flatShading: true });
  const sore = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), bumpM); sore.scale.set(1.15, 0.62, 1.15); sore.position.set(0, 4.95, 0.2); sore.castShadow = sore.receiveShadow = true; g.add(sore);
  const sore2 = sore.clone(); sore2.position.set(1.85, 3.1, -8.4); sore2.scale.set(0.95, 0.6, 0.95); sore2.rotation.set(-0.5, 0, -0.7); g.add(sore2);
  const aid = new THREE.Group(); aid.position.set(0, 5.75, 0.2); d.torso.add(aid); const m = new THREE.MeshStandardMaterial({ color: 0xf6c898, roughness: 0.8 }), m2 = new THREE.MeshStandardMaterial({ color: 0xfff2dc, roughness: 0.9 });
  for (const a of [0.785, -0.785]) { const b = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 1.25), m); b.rotation.y = a; b.castShadow = b.receiveShadow = true; b.position.y = a > 0 ? 0.08 : 0; aid.add(b); } const pad = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 1.3), m2); pad.position.y = 0.18; pad.rotation.y = 0.785; aid.add(pad); aid.visible = false;
  return { aid, sore, sore2 };
}

export default {
  duration: DURATION, mood: 'day', bloom: 0.36,
  setup(ctx) {
    ctx.stage.composer.renderTarget1.samples = 4; ctx.stage.composer.renderTarget2.samples = 4;      // smooth edges
    const w = buildWorld(ctx), d = createDragon(); ctx.scene.add(d.root, d.tears);
    const c = buildCast(ctx), fx = buildFx(ctx); const b = bandaid(d); Kit.prototype.aid = b.aid; const k = new Kit(ctx, w, d, c, fx); k.sore = b; d.set(DRAGON.sleep, 0);
    return { k };
  },
  update(time, ctx, { k }) {
    let Tm = Math.min(DURATION - 1e-4, Math.max(0, time)), rew = 0;
    let i = SHOTS.findIndex(([, a, b]) => Tm >= a && Tm < b); if (i < 0) i = SHOTS.length - 1;
    if (SHOTS[i][0] === '1e') { const [, a, b] = SHOTS[i], q = (Tm - a) / (b - a); rew = 1; Tm = Math.floor(THREE.MathUtils.lerp(8.45, 0.3, q ** 1.15) * 15) / 15; i = SHOTS.findIndex(([, x, y]) => Tm >= x && Tm < y); }
    const [, a, b, f] = SHOTS[i]; T.tick(Tm); k.start(Tm, a, b); k.reset(); f(k); if (!k.moodSet) k.light('day');
    const pulse = 1 + 0.08 * Math.sin(Tm * 6); k.sore.sore.scale.set(1.15 * pulse, 0.62 * pulse, 1.15 * pulse); k.sore.sore2.scale.set(0.95 * pulse, 0.6 * pulse, 0.95 * pulse);
    if (rew) { k.fx.set('rew', 1); k.fx.U.uT.value = time; }
    k.fx.end();
  },
};
