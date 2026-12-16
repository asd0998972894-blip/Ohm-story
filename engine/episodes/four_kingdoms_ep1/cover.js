// COVER / THUMBNAIL (still): Ohm in front holding the white light of the fifth element, the four kings looming
// behind him in their element colours, castles and a stormy split sky. Title text drawn on top.
import * as W from '../../lib/world.js';
import { ohmHand } from '../../lib/world.js';
import { setCam, fitWidth } from './common.js';
const T = W.THREE;
const KINGS = [
  { el: 'fire', x: -4.4, z: -6, y: 2.4, col: 0xff5a1a, ry: 0.25 },
  { el: 'water', x: 4.4, z: -6, y: 2.4, col: 0x3ab0ff, ry: -0.25 },
  { el: 'wind', x: -6.5, z: -15, y: 7.5, col: 0x8affb0, ry: 0.35 },
  { el: 'earth', x: 6.5, z: -15, y: 7.5, col: 0xffb040, ry: -0.35 },
];
export default {
  duration: 1, mood: 'mystery', bloom: 0.7, aperture: 0.0012,
  setup({ scene, camera, createOhm, lib, lights }) {
    scene.background.set(0x1a1030); scene.fog.color.set(0x2a1838); scene.fog.near = 30; scene.fog.far = 140;
    lights.key.position.set(-3, 10, 14); lights.key.intensity = 2.6; lights.key.color.set(0xe8ecff);
    lights.hemi.intensity = 0.9;
    W.ground2(scene, { color: 0x2a3a2a, hills: 8, flatR: 30 });
    // castles of the four kingdoms far behind, in their colours
    [[-40, -70, 0x5a2a22, 0xc02010], [40, -70, 0xdde4ee, 0x2a6ad8], [-80, -95, 0xe8f0e0, 0x3a9a6a], [80, -95, 0x8a6a4a, 0x5a4030]].forEach(([x, z, wall, roof], i) => W.castle(scene, x, z, { wall, roof, flag: roof, s: 1.2, seed: i }));
    W.mountain(scene, 0, -130, { h: 60, w: 60, color: 0x3a3040, snow: 0xe8e8f0 });
    // the four kings on rocks, each lit and surrounded by its element
    const fx = [];
    KINGS.forEach((k, i) => {
      W.nature.rockPlatform(scene, { x: k.x, z: k.z, r: 2.6, h: k.y, color: 0x5a5458, seed: i + 2 });
      const K = W.createKing(k.el); K.root.position.set(k.x, k.y, k.z); K.root.rotation.y = k.ry; scene.add(K.root);
      K.setPose({ shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0], shoulderR: [-1.1, 0.55, -0.2], elbowR: [-1.6, 0, 0], head: [0.08, 0, 0] });
      K.setExpression('angry', false);
      const pl = new T.PointLight(k.col, 30, 14, 1.6); pl.position.set(k.x + (k.x > 0 ? 2 : -2), k.y + 5, k.z + 3); scene.add(pl);
      const back = new T.PointLight(k.col, 40, 12, 1.6); back.position.set(k.x, k.y + 4, k.z - 3); scene.add(back);
      const h = W.haloSprite(k.col, 12); h.material.opacity = 0.22; h.position.set(k.x, k.y + 4, k.z - 2.5); scene.add(h);
      if (k.el === 'fire') fx.push(W.fire(scene, { x: k.x, y: k.y, z: k.z - 1.5, n: 18, size: 1.6, h: 7, spread: 3, light: 0, seed: 5 }));
      if (k.el === 'water') fx.push(W.fire(scene, { x: k.x, y: k.y, z: k.z - 1.5, n: 16, size: 1.2, h: 7, spread: 3, light: 0, seed: 6, c1: 0x8ad0ff, c2: 0x1a5ab8 }));
      if (k.el === 'wind') fx.push(W.windSwirl(scene, { x: k.x, y: k.y, z: k.z, r: 4, h: 7, n: 60, color: 0x9ae07a }));
      if (k.el === 'earth') fx.push(W.risingRocks(scene, { x: k.x, z: k.z, n: 9, r: 4, color: 0x8a6a4a, seed: 3 }));
    });
    // Ohm in front, the white light rising from his palm
    const ohm = createOhm(); scene.add(ohm.root); ohm.root.position.set(0, 0, 1);
    ohm.setPose({ shoulderL: [-0.75, -0.3, 0.1], elbowL: [-1.2, 0, 0], shoulderR: [0.05, 0, -0.12], elbowR: [-0.2, 0, 0], head: [-0.02, 0, 0], torso: [-0.03, 0, 0] });
    ohm.setExpression('determined', false);
    const hand = ohmHand(ohm, 'L');
    const orb = new T.Mesh(new T.OctahedronGeometry(0.28, 0), W.glowMat(0xffffff, 2.2)); orb.scale.y = 1.6; orb.position.set(0, -1.1, 0.6); hand.add(orb);
    const oh = W.haloSprite(0xdde8ff, 1.6); oh.material.opacity = 0.55; orb.add(oh);
    const ol = new T.PointLight(0xdde8ff, 3, 6, 1.8); orb.add(ol);
    const rimL = new T.PointLight(0x8ab0ff, 25, 10, 1.6); rimL.position.set(0, 7, -2.5); scene.add(rimL);
    const dust = lib.particles(scene, { count: 300, area: 30, height: 14, color: 0xe8e0ff, size: 0.08, seed: 4 });
    // title (camera-space text)
    const title = fitWidth(W.textPlane('สงครามสี่อาณาจักร', { font: 'bold 170px Loma, sans-serif', color: '#fff6dc', stroke: '#5a1a08', strokeW: 22, glow: '#ff9a3a' }), 1.78);
    const ep = fitWidth(W.textPlane('EP.1', { font: 'bold 150px Loma, sans-serif', color: '#ffffff', stroke: '#1a2a6a', strokeW: 18, glow: '#6ab8ff' }), 0.5);
    const sub = fitWidth(W.textPlane('วันที่ธาตุทั้งสี่แตกสลาย', { font: 'bold 130px Loma, sans-serif', color: '#ffffff', stroke: '#000000', strokeW: 18, glow: '#b08aff' }), 1.45);
    [[title, 0, 1.42], [ep, 0, 1.06], [sub, 0, -1.5]].forEach(([m, x, y]) => { m.material.depthTest = false; m.renderOrder = 1001; m.position.set(x, y, -4); scene.add(camera); camera.add(m); });
    return { fx, dust, ohm };
  },
  focusOn(t, ctx, s) { const v = new T.Vector3(); s.ohm.joints.head.getWorldPosition(v); return v; },
  update(t, { camera }, { fx, dust }) {
    const tt = 1.3; fx.forEach((f) => f.update(tt, 1)); dust.update(tt);
    setCam(camera, [0.4, 4.2, 17], [0, 6.4, -3], 46, 0);
  },
};
