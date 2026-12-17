// COVER / THUMBNAIL (still): Ohm in front throwing white light from his palm; behind him the horned commander with
// black flame and red eyes, soldiers in the red doorway. Title drawn on top.
import * as W from '../../lib/world.js';
import { temple, commanderWithFlame, army, HOLD, fitWidth, setCam } from './common.js';
const T = W.THREE;
export default {
  duration: 1, mood: 'mystery', bloom: 0.65, aperture: 0.001,
  setup({ scene, camera, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, {}); set.doorLight.intensity = 18; set.doorPlane.material.emissiveIntensity = 0.6;
    const { c, flame } = commanderWithFlame(scene, { x: 2.6, z: -10 }); c.root.rotation.y = -0.2;
    c.setPose({ shoulderR: [-1.4, 0, -0.3], elbowR: [-1.0, 0, 0], head: [0.12, 0, 0] }); c.setExpression('angry');
    const a = army(scene, { rows: 1, cols: 4, z0: -16, dx: 3.2, torchIdx: [0, 3] }); a.list.forEach(({ s }) => { s.root.rotation.y = 0; s.setPose(HOLD); });
    const ohm = createOhm(); ohm.root.position.set(-0.2, 0, 1); ohm.root.rotation.y = 0.35; scene.add(ohm.root);
    ohm.setPose({ shoulderL: [-1.2, 0, 0.45], elbowL: [-0.15, 0, 0], shoulderR: [0.1, 0, -0.25], elbowR: [-0.4, 0, 0], head: [-0.02, 0.05, 0], torso: [-0.03, 0.1, 0], hipL: [-0.3, 0, 0.1], kneeL: [0.3, 0, 0], hipsY: -0.1 });
    ohm.setExpression('determined', false);
    const sh = W.shieldBurst(scene, { r: 1.1 }); sh.group.position.set(3.0, 3.3, 4.0); sh.group.rotation.y = 0.35;
    const fb = W.fireball(scene, { size: 0.9 }); fb.group.position.set(-3.0, 8.0, -6.0);
    const sp = lib.particles(scene, { count: 200, area: 14, height: 12, color: 0xeef4ff, size: 0.08, seed: 4 });
    const title = fitWidth(W.textPlane('สงครามสี่อาณาจักร', { font: 'bold 170px Loma, sans-serif', color: '#fff6dc', stroke: '#2a0a3a', strokeW: 22, glow: '#b06aff' }), 1.78);
    const ep = fitWidth(W.textPlane('EP.2', { font: 'bold 150px Loma, sans-serif', color: '#ffffff', stroke: '#1a2a6a', strokeW: 18, glow: '#6ab8ff' }), 0.5);
    const sub = fitWidth(W.textPlane('ผลึกแห่งธาตุที่ห้า', { font: 'bold 130px Loma, sans-serif', color: '#ffffff', stroke: '#000000', strokeW: 18, glow: '#9ab8ff' }), 1.35);
    [[title, 0, 1.42], [ep, 0, 1.06], [sub, 0, -1.5]].forEach(([m, x, y]) => { m.material.depthTest = false; m.renderOrder = 1001; m.position.set(x, y, -4); scene.add(camera); camera.add(m); });
    return { ...set, flame, a, ohm, sh, fb, sp };
  },
  focusOn(t, ctx, s) { const v = new T.Vector3(); s.ohm.joints.head.getWorldPosition(v); return v; },
  update(t, { camera }, { flame, a, sh, fb, sp, dust }) {
    const tt = 1.3; flame.update(tt, 1); a.torches.forEach((f) => f.update(tt)); sh.update(tt, 0.7, 0.5); fb.update(tt, 1); sp.update(tt); dust.update(tt);
    setCam(camera, [3.4, 4.4, 10.8], [-0.6, 5.9, -3], 46, 0);
  },
};
