// Cover picture of EP3 without its text: เรด above (horns, fire, bat), แมน below (slime, bow) with the cat in front.
//   node render.mjs episodes/spin_battle_ep3/thumb.js ../episodes/2026-12-22_spin_battle_ep3/thumbnail/plate.png --still 1
// The text is added by episodes/2026-12-22_spin_battle_ep3/thumbnail/thumb.html
import * as THREE from 'three';
import * as F from '../../lib/forms.js';
import { setViews } from '../../lib/stage.js';
import { createCast, setCam, PO, one, V, TOP } from './cast.js';

export default {
  duration: 2, mood: 'sunset', bloom: 0.45,
  setup(ctx) {
    const cast = createCast(ctx, { light: 'split', seed: 4 }), mk = () => new THREE.PerspectiveCamera(40, 1.125, 0.1, 400), cams = { red: mk(), man: mk() }, back = F.glowSprite(0xff5a20, 1), green = F.glowSprite(0x39ff88, 1);
    ctx.scene.add(back, green); cast.mute(); setViews(ctx.stage, [{ camera: cams.red, rect: [0, 0.5, 1, 0.5] }, { camera: cams.man, rect: [0, 0, 1, 0.5] }]);
    return { cast, cams, back, green };
  },
  update(t, ctx, { cast, cams, back, green }) {
    const S = cast.fresh(), { M, R, K, G } = S;
    Object.assign(R, { z: -9, ry: 0, demon: 1, rage: 0.7, smoke: 0.5, fire: 1, expr: 'angry', blink: false, pose: { ...PO.batGuard, torso: [0.06, -0.12, 0], head: [0.06, 0.08, 0.04], hipsY: 0 } }); G.k = 0;
    Object.assign(M, { z: 9, ry: Math.PI, tag: 0, slime: 1, earth: 1, bow: 1, expr: 'scared', blink: false, pose: { torso: [0.02, 0.18, 0], head: [-0.04, -0.12, -0.05], shoulderL: [-0.75, 0, 0.45], elbowL: [-1.35, 0, 0], shoulderR: [-0.6, 0, -0.5], elbowR: [-1.5, 0, 0] } });
    K.at = [-1.72, 1.3, 5.6]; K.ry = Math.PI + 0.16; K.set = { sit: 1, alert: 1, blink: false }; K.scale = 1.5;
    cast.place(t, S, t); cast.fxUpdate(t);
    back.position.set(0, 5.4, -12.5); back.scale.setScalar(17); back.material.opacity = 0.5; green.position.set(0, 4.6, 12.5); green.scale.setScalar(16); green.material.opacity = 0.42;
    cast.pool.off(); cast.pool.set(0, V(0.8, 5.6, 4), 0xffe6d6, 22, 14); cast.pool.set(1, V(0, 3.4, -5.4), 0xff7a2a, 16, 12);
    setCam(cams.red, [[1.3, 2.6, 0.9], [0.15, 5.9, -9], 36], 0, 0, {}); setCam(cams.man, [[-0.5, 4.7, -1.6], [-0.75, 4.62, 9], 34], 0, 0, {});
  },
};
