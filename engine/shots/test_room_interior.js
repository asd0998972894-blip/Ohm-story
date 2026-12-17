// Test: lib/architecture.js interior. Ohm in a bedroom at night, lamp light, looks around then points at the window.
import * as THREE from 'three';
import * as A from '../lib/architecture.js';

export default {
  duration: 6, mood: 'interior', bloom: 0.45,
  setup({ scene, stage, createOhm, lights }) {
    lights.key.intensity = 0.6; lights.key.position.set(4, 20, 14);           // soft fill from the open side (camera side)
    lights.key.shadow.normalBias = 0.05;
    lights.hemi.intensity = 0.55; lights.rim.color.set(0x7aa0ff); lights.rim.intensity = 0.9; lights.rim.position.set(-2, 8, -12);   // moonlight through the window
    lights.fill.intensity = 0.35;
    scene.fog = null; scene.background = new THREE.Color(0x0b0d14);
    A.environment(stage, { kind: 'room' });   // soft reflections on set materials only (Ohm untouched)
    const rm = A.room(scene, { w: 6, d: 4.6, h: 2.9, floorColor: 0x8a5a36, wallColor: 0xd9cdb6, outside: 0x2a4a8a, outsideGlow: 1.0,
      windows: [{ side: 'back', x: -1.3, w: 1.4, h: 1.4 }], door: { side: 'right', x: 0.6 } });
    A.bed(rm, { x: 1.4, z: -1.1, blanket: 0x3a5a8a });
    A.table(rm, { x: -2.2, z: 0.2, w: 1.0, d: 0.6 }); A.chair(rm, { x: -2.2, z: 0.75, rotY: Math.PI });
    A.tableLamp(rm, { x: -2.5, z: 0.1 });
    A.shelf(rm, { x: -2.65, z: -1.6, rotY: Math.PI / 2, w: 1.1 });
    A.rug(rm, { x: 0, z: 0.4, w: 2.4, d: 1.6 });
    A.plant(rm, { x: 2.6, z: 1.6 });
    A.ceilingLamp(rm, { x: 0, z: 0, h: 2.9, intensity: 10 });
    const ohm = createOhm(); ohm.root.position.set(A.toWorld(-0.2), 0, A.toWorld(0.6)); scene.add(ohm.root);
    return { ohm };
  },
  update(t, { camera, actions: Ac, lib }, { ohm }) {
    ohm.root.rotation.y = Ac.lerp(0.2, -0.6, Ac.progress(t, 1.0, 2.6));
    let pose = Ac.poseAt([[0, 'relaxed'], [3.2, 'relaxed'], [3.8, 'pointFwd'], [6, 'pointFwd']], t);
    pose = Ac.addPose(pose, Ac.idle(t));
    ohm.setPose(pose); ohm.setExpression(t < 3.5 ? 'thinking' : 'happy', Ac.isBlinking(t));
    const W = A.toWorld;
    lib.cameraAt(camera, [[0, { pos: [W(1.2), W(1.6), W(6.5)], look: [W(-0.2), W(1.2), W(-0.5)], fov: 42 }],
                         [6, { pos: [W(-0.6), W(1.8), W(4.2)], look: [W(-0.6), W(1.4), W(-1)], fov: 38 }]], t);
  },
};
