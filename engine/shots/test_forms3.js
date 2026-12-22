// Preview of lib/forms3.js: vampire viewer + eagle (left), slime Red + cat (right), clock, tornado, chair.
import * as THREE from 'three';
import { createViewer } from '../lib/viewer.js';
import { createRival } from '../lib/rival.js';
import { hammerKit } from '../lib/forms.js';
import { batKit } from '../lib/forms2.js';
import * as G from '../lib/forms3.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export default { duration: 4, mood: 'studio',
  setup({ scene, lib }) { lib.ground(scene);
    const n = createViewer({ name: '@นาบิ้ล' }), r = createRival(); n.root.position.x = -2.8; r.root.position.x = 2.8; scene.add(n.root, r.root);
    const k = { v: G.vampireKit(n), s: G.slimeKit(r), bat: batKit(n), ham: hammerKit(r, 'L'), e: G.eagleKit(scene), c: G.catKit(scene), clk: G.createClock(scene, { radius: 3 }), tor: G.createTornado(scene), b: G.createBolt(scene), sw: G.createSwirl(scene) }; const ch = G.chairMesh(); scene.add(ch); ch.position.set(6.2, 3, 0);
    k.e.group.position.set(-5.3, 7.6, 1); k.c.group.position.set(5.6, 0, 3); return { n, r, k, ch }; },
  update(t, { camera, actions: A, lib }, { n, r, k, ch }) {
    const a = t * 1.5 - 0.5; n.root.rotation.y = a; r.root.rotation.y = a; k.e.group.rotation.y = 0.6; k.c.group.rotation.y = -0.5; k.v.set(1, t); k.s.set(1, t); n.setExpression('smirk'); r.setExpression('smirk'); k.bat.set(1); k.ham.set(1); k.e.set(1, t, { dive: t > 2 ? 1 : 0 }); k.c.set(1, t, { leap: t > 2 ? 1 : 0 });
    n.setPose(A.POSES.relaxed); r.setPose(A.POSES.relaxed); k.clk.group.rotation.y = 0; k.clk.set(1, t, V(1, 10.5, -4)); k.clk.group.rotation.y = 0; k.tor.update(t, 1, V(-6.6, 0, 1)); k.b.set(1, t, V(6, 7, 0)); k.sw.update(t, 1, V(0, 0, 3)); ch.rotation.y = t;
    lib.cameraAt(camera, [[0, { pos: [0, 5, 26], look: [0, 5.5, 0], fov: 42 }]], t); } };
