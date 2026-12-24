// Two-bone arm reach for blocky characters (Ohm and anyone with the same joint names): puts the centre of a hand on a point.
//   ohm.setPose(...); ohm.root.updateMatrixWorld(true);
//   reach(ohm.joints, 'L', worldPoint, { pole: [0.6, -1, -0.3], k: 1 });
// pole = where the elbow points (torso space, +x is mirrored for the right arm). k blends from the current pose to the reach.
import * as THREE from 'three';
export const OHM_ARM = { upper: 0.95, lower: 1.12 };
const S = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), EU = new THREE.Euler();
export function reach(J, side, target, { arm = OHM_ARM, pole = [0.5, -1, -0.35], k = 1, twist = 0, local = false } = {}) {
  if (k <= 0) return; const sh = J['shoulder' + side], el = J['elbow' + side], { upper: a, lower: b } = arm, m = side === 'L' ? 1 : -1;
  S.copy(sh.position); D.copy(target); if (!local) J.torso.worldToLocal(D); D.sub(S); const d = Math.min(a + b - 0.004, Math.max(Math.abs(a - b) + 0.02, D.length())); D.normalize();
  P.set(pole[0] * m, pole[1], pole[2]); P.addScaledVector(D, -P.dot(D)); if (P.lengthSq() < 1e-6) P.set(m, 0, 0); P.normalize();
  const c = (a * a + d * d - b * b) / (2 * a * d), s = Math.sqrt(Math.max(0, 1 - c * c)); E.copy(D).multiplyScalar(a * c).addScaledVector(P, a * s); U.copy(E).normalize(); F.copy(D).multiplyScalar(d).sub(E).normalize();
  Y.copy(U).negate(); Z.copy(F).addScaledVector(U, -F.dot(U)); if (Z.lengthSq() < 1e-6) Z.copy(P).negate(); Z.normalize(); X.crossVectors(Y, Z).normalize(); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  const bend = -Math.acos(Math.max(-1, Math.min(1, U.dot(F)))); if (k < 1) { sh.quaternion.slerp(Q, k); Q2.setFromEuler(EU.set(bend, twist, 0)); el.quaternion.slerp(Q2, k); } else { sh.quaternion.copy(Q); el.rotation.set(bend, twist, 0); }
  sh.updateMatrixWorld(true);
}
