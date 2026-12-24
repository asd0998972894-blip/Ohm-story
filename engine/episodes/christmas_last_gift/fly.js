// Ohm riding the flying fawn, with the gift under his left arm and the bell on his chest strap (scenes 4 and 5).
import * as K from './kit.js';
import { fawnGallop } from '../../lib/christmas_cast.js';
import { halo } from '../../lib/christmas.js';
const { THREE, V, PI } = K;
export const RIDE = { hipL: [-1.18, 0, 0.62], hipR: [-1.18, 0, -0.62], kneeL: [1.62, 0, 0], kneeR: [1.62, 0, 0], footL: [0.4, 0, 0], footR: [0.4, 0, 0] };
// wave = right arm up in the air, lean = body forward, look = head turned to the side
export const ridePose = (t, { wave = 0, lean = 0.2, look = 0 } = {}) => ({ ...RIDE, torso: [lean + 0.05 * Math.sin(t * 9), look * 0.4, 0.03 * Math.sin(t * 5)], head: [-lean * 0.8 - 0.05 + 0.03 * Math.sin(t * 9 + 1), look, 0], shoulderR: [-0.9 - 0.82 * wave - 0.12 * Math.sin(t * 7) * wave, 0, -0.35 + 0.2 * wave], elbowR: [-0.9 * (1 - wave) - 0.12, 0, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.8, 0, 0] });
export function flyRig(ctx, { shadows = null, scale = 1.22 } = {}) {
  const { scene } = ctx, ohm = K.ohmActor(ctx, null, 0), fawn = K.createFawn(), gift = K.createGift({}), bell = K.createBell({ scale: 0.8 }); scene.add(fawn.root, gift.root, bell.root); fawn.root.scale.setScalar(scale); bell.root.remove(bell.light);
  const F = V(0, 0, 0), U = V(0, 1, 0), X = V(0, 0, 0), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), hoofGlow = halo(scene, { color: 0xffb040, size: 11, intensity: 0.34 });
  return { ohm, fawn, gift, bell,
    // p = place of the fawn's back, dir = direction of flight
    set(t, p, dir, { roll = 0, gallop = null, fpose = null, pose, expr = 'happy', blink = true, glow = 0.5, bellGlow = 0.6, swing = null, lid = 0, seat = [0, 0.95, -0.42] } = {}) {
      F.copy(dir).normalize(); X.crossVectors(U, F).normalize(); const Y = V(0, 0, 0).crossVectors(F, X); q.setFromRotationMatrix(M.makeBasis(X, Y, F)); q2.setFromAxisAngle(V(0, 0, 1), roll); q.multiply(q2);
      fawn.root.quaternion.copy(q); fawn.root.position.copy(p).add(V(0, -2.55 * scale, 0).applyQuaternion(q)); fawn.pose(fpose || fawnGallop(gallop ?? t * 2)); fawn.lid(lid, 1); fawn.smile(1); fawn.brows(0); fawn.frost(0); fawn.glow(glow); fawn.root.updateMatrixWorld(true);
      const s = V(...seat).applyMatrix4(fawn.body.matrixWorld); ohm.setPose(pose); ohm.setExpression(expr, blink && (t % 3.1) < 0.12); fawn.body.getWorldQuaternion(ohm.root.quaternion); ohm.root.position.copy(s).add(V(0, -2.45, 0).applyQuaternion(ohm.root.quaternion)); ohm.root.updateMatrixWorld(true);
      K.carryGift(ohm, gift, { x: 1.12, up: 0.25, d: 1.25, yaw: 0.3 }); K.wearBell(ohm, bell, { swing: swing ?? 0.35 * Math.sin(t * 13) }); bell.glow(bellGlow, t); hoofGlow.position.copy(p).add(V(0, -1.6, 0).applyQuaternion(q)); hoofGlow.material.opacity = glow * 0.7; } };
}
