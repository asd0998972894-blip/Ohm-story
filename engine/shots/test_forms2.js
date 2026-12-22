// Preview of lib/forms2.js: goblin viewer + bat + frog (left), elf Red + banana + chicken (right), charms.
import * as THREE from 'three';
import { createViewer } from '../lib/viewer.js';
import { createRival } from '../lib/rival.js';
import { bananaKit } from '../lib/forms.js';
import * as G from '../lib/forms2.js';
export default { duration: 4, mood: 'studio',
  setup({ scene, lib }) { lib.ground(scene);
    const n = createViewer({ name: '@นาบิ้ล' }), r = createRival(); n.root.position.x = -2.8; n.root.scale.setScalar(0.88); r.root.position.x = 2.8; scene.add(n.root, r.root);
    const k = { gob: G.goblinKit(n), elf: G.elfKit(r), bat: G.batKit(n), ban: bananaKit(r, 'L'), ch: G.chickenKit(scene), fr: G.frogKit(scene), me: G.meteorCharm(scene), bo: G.bombCharm(scene), fb: G.createFireball(scene) };
    k.ch.group.position.set(2.2, 0, 3.5); k.fr.group.position.set(-2.5, 0, 3.5); return { n, r, k }; },
  update(t, { camera, actions: A, lib }, { n, r, k }) {
    const a = t * 1.4 - 0.6; n.root.rotation.y = a; r.root.rotation.y = a;
    n.setExpression(t < 2 ? 'happy' : 'angry'); r.setExpression('smirk'); k.gob.set(1, t); k.elf.set(1, t); k.bat.set(1); k.ban.set(1); k.ch.set(1, t, { flap: t > 2 ? 1 : 0 }); k.fr.set(1, t, { tongue: t > 2 ? { k: 1, to: new THREE.Vector3(1.5, 2, 3) } : null });
    n.setPose(A.POSES.relaxed); r.setPose(A.POSES.relaxed); k.me.set(1, t, new THREE.Vector3(2.8, 8, 0)); k.bo.set(1, t, new THREE.Vector3(-4.8, 5.5, 0)); k.fb.set(t > 2, t, new THREE.Vector3(0, 9.5, 0), new THREE.Vector3(1, 0, 0), 1);
    lib.cameraAt(camera, [[0, { pos: [0, 5, 24], look: [0, 4, 0], fov: 38 }]], t); } };
