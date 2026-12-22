// Shared by both shots: the locked look of the three characters, lights and the HUD name style.
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createRival } from '../../lib/rival.js';
export const NAME = 'sundaysunthai', VSCALE = 0.86;                  // goblin = smaller body
export const makeViewer = () => createViewer({ name: '@' + NAME, accent: VIEWER_ACCENTS.yellow });
export const makeRed = () => createRival();
export function arenaLights(lights, stage) {
  lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-9, 15, -12);
  Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
  lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 2.0; lights.rim.position.set(10, 11, 14);
  lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.1;
  lights.fill.color.set(0x7a6a9a); lights.fill.intensity = 0.7; stage.renderer.toneMappingExposure = 1.1;
}
export const HOLD = {                                                // arm poses for the gear
  shield: { shoulderL: [-0.75, 0, 0.1], elbowL: [-0.75, 0, 0] },
  bow: { shoulderL: [-0.9, 0, 0.25], elbowL: [-0.5, 0, 0] },
};
