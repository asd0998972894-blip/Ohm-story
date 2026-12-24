// Cover picture, one still of 1080x1920: Ohm holds the last gift, Santa sits in the snow beside him. The words are added in episodes/2026-12-24_christmas_last_gift/thumbnail/thumb.html.
import * as K from './kit.js';
import { createSquare } from './square.js';
import { halo, goldSwirl } from '../../lib/christmas.js';
const { THREE, T, V } = K, G0 = 12;
// the label on the box: one big question mark, so the cover does not tell whose gift it is
function label() { const c = document.createElement('canvas'); c.width = 1024; c.height = 720; const g = c.getContext('2d'); g.fillStyle = '#fff3d6'; g.fillRect(0, 0, 1024, 720); g.strokeStyle = '#c8202c'; g.lineWidth = 34; g.strokeRect(36, 36, 952, 648); g.fillStyle = '#b3121c'; g.font = 'bold 640px Loma, sans-serif'; g.textAlign = 'center'; g.strokeStyle = '#b3121c'; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeText('?', 512, 584); g.fillText('?', 512, 584); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.87), new THREE.MeshStandardMaterial({ map: m, roughness: 0.9, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: 0.12 })); }
const sit = { hipsY: -1.55, hipL: [-1.5, 0, 0.24], hipR: [-1.5, 0, -0.2], kneeL: [0.35, 0, 0], kneeR: [0.7, 0, 0], footL: [-0.2, 0, 0.1], footR: [-0.2, 0, -0.1] };
export default {
  duration: 1, mood: 'mystery', bloom: 0.45,
  setup(ctx) {
    const W = createSquare(ctx), { scene } = ctx; W.park(); W.piles.hole.visible = W.piles.side.visible = false; W.sack.visible = false; const gift = K.createGift({ text: '' }), tag = label(); tag.position.set(0, -0.36, 0.06); gift.tag.add(tag); const bell = K.createBell({ scale: 0.8 }); scene.add(gift.root, bell.root); bell.root.remove(bell.light);
    return { ...W, gift, bell, fl: K.faceLight(scene, { color: 0xfff0e4 }), fl2: K.faceLight(scene, { color: 0xffb860 }), glow: halo(scene, { color: 0xffb050, size: 9, intensity: 0.10 }), sw: goldSwirl(scene, { count: 150, radius: 2.3, height: 2.2, size: 0.2 }) };
  },
  update(t, { camera, actions: A, stage }, S) {
    const g = G0 + t, px = stage.height; T.tick(t); S.update(g, camera, {}); S.dawn.set(0.12, camera);
    const ox = -0.82, oz = 0.4, sx = 2.34, sz = -0.9;
    S.ohm.place(g, ox, oz, 0.1, { torso: [0.02, 0, 0], head: [-0.03, 0.05, 0.05], hipL: [0, 0, 0.05], hipR: [0, 0, -0.05] }, 'surprised', { blink: false }); K.holdGift(S.ohm, S.gift, { up: 0.12, d: 1.5 }); S.gift.brush(1.5); S.bell.root.position.set(0, -20, 0);
    S.santa.place(g, sx, sz, -0.32, { ...sit, torso: [0.16, -0.05, 0], head: [-0.06, -0.12, -0.08], shoulderL: [-0.6, 0, 0.3], shoulderR: [-0.6, 0, -0.3], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0] }, 'pain', { y: 0.05, blink: false, shadow: 5.4 }); S.santa.hat(0.5, 0.4);
    const knee = S.santa.at('kneeR', 0, 0.15, 0.62); S.santa.reach('L', knee.clone().add(V(0.42, 0.1, 0)), { pole: [1, -0.2, -0.4] }); S.santa.reach('R', knee.clone().add(V(-0.42, -0.1, 0)), { pole: [1, -0.2, -0.4] });
    const gp = S.gift.root.position; S.glow.position.copy(gp).add(V(0, 1.2, -4.2)); S.sw.set(g, gp.clone().add(V(0, -1.1, -0.9)), 0.75, px);
    K.rig(camera, [[0, { p: [0.42, 4.2, 14.0], l: [0.42, 4.9, 0], f: 36 }], [99, { p: [0.42, 4.2, 14.0], l: [0.42, 4.9, 0], f: 36 }]], g, { life: 0 });
    S.post.dof(13.3, 0.7, 9, 0.08); S.LT.focus(0, 0, -2, 13); S.post.flash(0); S.post.u.zoom.value.z = 0; S.fl.set(V(0.2, 6.2, 7.0), 8); S.fl2.set(gp.clone().add(V(0.0, 1.9, 0.5)), 0.9);
  },
};
