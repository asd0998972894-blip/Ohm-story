// Shared timing + helpers for "Four Kingdoms EP.1". Frame counts come from shots.json (30 fps), so the
// shots butt together exactly on the narration timeline.
export const FPS = 30;
export const FRAMES = [160, 165, 113, 112, 102, 117, 233, 126, 87, 71, 89, 107, 150, 166, 165, 178, 127, 107, 106, 226, 139, 220, 219];
export const dur = (n) => FRAMES[n - 1] / FPS;

// place an object so it always faces the camera (labels)
export function billboard(obj, camera) { obj.quaternion.copy(camera.quaternion); }

// fit a text plane to a width (world units)
export function fitWidth(mesh, w) { mesh.scale.setScalar(w / mesh.geometry.parameters.width); return mesh; }

// set camera directly with handheld breathing
export function setCam(camera, pos, look, fov, t, shakeOff = [0, 0, 0]) {
  camera.position.set(pos[0] + shakeOff[0], pos[1] + shakeOff[1], pos[2] + shakeOff[2]);
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.lookAt(look[0], look[1], look[2]);
  camera.rotation.z += Math.sin(t * 1.3) * 0.002;
}
export const L3 = (A, a, b, k) => [A.lerp(a[0], b[0], k), A.lerp(a[1], b[1], k), A.lerp(a[2], b[2], k)];
