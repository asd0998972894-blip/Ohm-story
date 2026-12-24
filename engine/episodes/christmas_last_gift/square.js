// The place where Santa crashed (scenes 1 and 2): village square, furrow in the snow, broken sleigh, sack.
import * as K from './kit.js';
import { villageNight, horizonGlow } from '../../lib/christmas_sets.js';
import { snowfall, snowMaterial } from '../../lib/snow.js';
import { createSleigh, createSack, miniGift } from '../../lib/christmas.js';
const { THREE, T, V, PI } = K;
export const SLEIGH = { x: 4.2, z: -11.6, ry: -0.42 };          // where it stops
export const SANTA = { x: 0.3, z: -3.9 };                      // where Santa lands
export const OHM = { x: -2.1, z: 1.4 };                        // where Ohm stands when it happens
const LINE = [[-3.5, -48], [0.4, -28], [SLEIGH.x, SLEIGH.z]];  // the furrow on the ground
const seg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return [Math.hypot(x - ax - dx * k, z - az - dz * k), k]; };
// depth of the furrow at a point; from = z where the sleigh first touched, to = z it has reached
export function furrow(x, z, { from = -30, to = SLEIGH.z } = {}) { let d = 1e9; for (let i = 0; i < 2; i++) d = Math.min(d, seg(x, z, LINE[i], LINE[i + 1])[0]); const on = K.smooth((z - from) / 4) * K.smooth((to + 3.5 - z) / 3); if (on <= 0 || d > 7) return 0; return on * (-1.15 * Math.exp(-Math.pow(d / 1.9, 4)) + 0.75 * Math.exp(-Math.pow((d - 3.1) / 0.95, 2)) * (0.75 + 0.35 * Math.sin(x * 1.7 + z * 1.1))); }
export function createSquare(ctx, { sleighFx = true } = {}) {
  const { scene, stage } = ctx, LT = K.light(ctx, 'night'), post = K.look(ctx), set = villageNight(stage, scene, { moonDir: [-0.26, 0.50, -0.83] }), F = snowfall(scene, { color: 0xc4cff2, count: 2400, size: 0.13 }), sh = K.shadowsFor(scene, 6), dawn = horizonGlow(scene, { dir: [0.55, -0.83] });
  const ohm = K.ohmActor(ctx, sh, 0), santa = K.santaActor(ctx, sh, 1), sleigh = createSleigh({ sack: null }); scene.add(sleigh.root); sleigh.light.intensity = 26; const sack = createSack({ full: false }); scene.add(sack);
  // snow pushed up in front of the sleigh and around Santa
  const pile = (x, z, r, h, seed) => { const q = K.rng(seed * 7 + 3), g = new THREE.SphereGeometry(1, 26, 14, 0, PI * 2, 0, PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.12 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 7 + seed * 2 + y * 5); p.setXYZ(i, p.getX(i) * r * k, y * h * (1 + 0.12 * Math.sin(a * 5 + y * 6)), p.getZ(i) * r * k); } g.computeVertexNormals(); const m = new THREE.Mesh(g, snowMaterial({})); m.position.set(x, -0.15, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const nose = pile(SLEIGH.x - 2.1, SLEIGH.z + 4.9, 2.5, 1.3, 2), hole = pile(SANTA.x, SANTA.z, 2.9, 1.5, 5), side = pile(SLEIGH.x + 3.6, SLEIGH.z + 1.8, 2.1, 1.1, 8);
  const gifts = [[0xe0453a, 0xffd23e, 9.4, -3.4, 0.8], [0x2f8fd0, 0xffffff, 3.4, -13.6, 0.95], [0x3fae6a, 0xffd23e, 10.8, -5.6, 0.7]].map(([a, b, x, z, s], i) => { const g = miniGift(a, b, s); g.position.set(x, -0.12, z); g.rotation.set(0.2 * (i - 1), i * 1.3, 0.16); scene.add(g); return g; }); for (const g of gifts) g.visible = false;     // the last gift is the only one left
  return { LT, post, set, F, sh, dawn, ohm, santa, sleigh, sack, piles: { nose, hole, side }, park() { sleigh.root.position.set(SLEIGH.x, -0.35, SLEIGH.z); sleigh.root.rotation.set(0.05, SLEIGH.ry, 0, 'YXZ'); sleigh.broken(1); set.ground.deform((x, z) => furrow(x, z)); }, update(t, camera, o = {}) { set.update(t); set.moon.follow(camera); F.update(t, camera, { wind: [0.8, 0.4], fall: 3.6, ...o.snow }); } };
}
