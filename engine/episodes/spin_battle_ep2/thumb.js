// Cover plate for Spin Battle EP2: top = Red with the time-stop clock, bottom = Nabil lifting the chair. Titles are added in thumbnail/thumb.html.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP as Y0 } from '../../lib/arena.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as K3 from '../../lib/forms3.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export default { duration: 2, mood: 'sunset', bloom: 0.4,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene); lights.key.color.set(0xffd0a0); lights.key.intensity = 2.4; lights.key.position.set(6, 14, 0); lights.hemi.intensity = 1.3; stage.renderer.toneMappingExposure = 1.1;
    const n = createViewer({ name: '@นาบิ้ล' }), r = createRival(); scene.add(n.root, r.root); n.root.position.set(0, Y0, 8); r.root.position.set(0, Y0, -8); r.root.rotation.y = Math.PI / 2 - 0.15; n.root.rotation.y = Math.PI / 2 + 0.15; n.tag.visible = false;
    const k = { v: K3.vampireKit(n), s: K3.slimeKit(r), ham: F.hammerKit(r, 'L'), clk: K3.createClock(scene, { radius: 5 }), sw: K3.createSwirl(scene, { seed: 8, color: 0xa060ff, color2: 0xffd56a }), sn: K3.createSwirl(scene, { seed: 4 }), e: K3.eagleKit(scene) }, chair = K3.chairMesh(1.25); scene.add(chair);
    const L = new THREE.PointLight(0xfff0e0, 14, 14, 1.4); L.position.set(5, 6.5, 8); scene.add(L);
    const mk = () => new THREE.PerspectiveCamera(40, 1080 / 960, 0.1, 400), a = mk(), b = mk(); a.position.set(14.5, 4.2, -8); a.lookAt(0, 5.2, -8); b.position.set(14.5, 3.0, 8); b.lookAt(0, 5.9, 8);
    setViews(stage, [{ camera: a, rect: [0, 0.5, 1, 0.5] }, { camera: b, rect: [0, 0, 1, 0.5] }]); return { arena, n, r, k, chair }; },
  update(t, { actions: A }, { arena, n, r, k, chair }) {
    arena.update(t); k.v.set(1, t, { wind: 0.8 }); k.s.set(1, t); k.ham.set(1); n.setExpression('angry'); r.setExpression('smirk');
    n.setPose({ torso: [-0.05, 0, 0], head: [0.05, 0, 0], shoulderL: [-2.95, 0, 0.35], shoulderR: [-2.95, 0, -0.35], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], hipL: [0, 0, 0.15], hipR: [0, 0, -0.15] });
    r.setPose({ torso: [0, 0, 0], shoulderR: [-2.7, 0, -0.45], elbowR: [-0.1, 0, 0], shoulderL: [-0.3, 0, 0.45], elbowL: [-0.9, 0, 0], hipL: [0, 0, 0.12], hipR: [0, 0, -0.12] });
    k.clk.set(1, 5.6, V(-5, 6.2, -8)); k.sw.update(t, 1, r.root.position); k.sn.update(t, 1, n.root.position); chair.position.set(0.3, Y0 + 8.3, 8); chair.rotation.set(0.12, Math.PI / 2 + 0.5, 0.06);
    k.e.group.position.set(-1.5, 7.4, 11.6); k.e.group.rotation.y = Math.PI / 2 + 0.4; k.e.set(1, 0.3); } };
