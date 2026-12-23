// Scene 5b (60.9 - 63.4 s): up the spiral stairs with the Time Eater climbing after him.
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import { spiralStairs } from '../../lib/clock_interior.js';
import { createPost } from './post.js';
import { createTimeEater } from './cast.js';
import { rig, dist, num, pick, ramp, steps, E } from './world.js';
import { ohmActor, wob } from './fx.js';
const T0 = 60.9, SPD = 17.5 / 8.6;                                                          // radians per second at his running speed
export default { duration: 2.5, mood: 'mystery', setup(ctx) { const { stage, scene, lights } = ctx; T.toonLighting(stage, lights, 'night'); scene.fog = null; scene.background = new THREE.Color(0x05060c); const post = createPost(stage), S = spiralStairs(scene), O = ohmActor(ctx), M = createTimeEater(scene); M.root.scale.setScalar(0.62); const l = new THREE.PointLight(0xffa850, 34, 30, 1.2); scene.add(l); lights.key.intensity = 0.7; lights.key.position.set(4, 60, 6); lights.hemi.intensity = 0.42; lights.rim.intensity = 0.5; lights.fill.intensity = 0.3; return { post, S, O, M, l }; },
update(t, { camera, actions: A }, { post, S, O, M, l }) { const g = T0 + t, a = 6.4 + t * SPD, p = S.at(a, 8.6), y = p.pos.y, cut = g < 62.15 ? 'a' : 'b'; T.tick(g); const back = num([[62.35, 0], [62.6, 1], [62.95, 1], [63.15, 0]], g);
  O.place(g, p.pos.x, p.pos.z, p.ry, A.addPose(A.addPose(steps(a * 8.6, { run: true, stride: 8.4 }), { torso: [0.12, 0, 0] }), { head: [0.12 * back, 1.0 * back, 0] }), back > 0.5 ? 'scared' : 'determined', { y }); O.watch.set(g * 2, 1.5);
  l.position.set(p.pos.x * 0.8, y + 7, p.pos.z * 0.8); l.intensity = 34; const my = cut === 'a' ? y - 27 + 9 * ramp(g, 60.9, 62.3) : y - 15.5 + 4 * ramp(g, 62.3, 63.4); M.root.position.set(0, my, 0); M.root.rotation.y = g * 0.7; M.update(g, { pose: M.mix('high', 'reach', 0.25 + 0.25 * wob(g, 1.3)), open: 0.7 + 0.3 * wob(g, 2.4), look: [-1.2, 0, 0], wild: 1.8, glow: cut === 'a' ? 1 : 0.8 }); S.update(g, { redY: y - (cut === 'a' ? 19 : 13), redK: 0.3 + 0.15 * ramp(g, 62.2, 63.4) }); post.u.exposure.value = 1.15;
  if (cut === 'a') { rig(camera, [[60.9, { p: [2.4, y + 20, 2.8], l: [0.3, y - 4, 0.3], f: 60 }], [62.15, { p: [1.0, y + 14.5, 1.4], l: [p.pos.x * 0.22, y - 3, p.pos.z * 0.22], f: 64 }]], g, { shake: 0.05 }); post.dof(16, 0); }
  else { const q = a + 1.02 - 0.12 * ramp(g, 62.15, 63.4), r = 8.4; rig(camera, [[0, { p: [Math.sin(q) * r, y + 7.6, Math.cos(q) * r], l: [p.pos.x * 0.93, y + 3.3, p.pos.z * 0.93], f: 54 }]], g, { shake: 0.07 }); post.dof(dist(camera, [p.pos.x, y + 4, p.pos.z]), 0.35); l.position.set(p.pos.x + (Math.sin(q) * r - p.pos.x) * 0.55, y + 7.2, p.pos.z + (Math.cos(q) * r - p.pos.z) * 0.55); l.intensity = 12; }
  post.flash(0.9 * ramp(g, 63.28, 63.4), [0.02, 0.02, 0.04]); } };
