// Shared helpers for the episode "ในเมืองนี้... ห้ามพูดคำว่า เดี๋ยว" (say later).
import * as THREE from 'three';
import * as I from '../../lib/interior.js';

// Living room (evening) + Ohm. Returns everything a shot needs.
export function setupRoom({ scene, stage, createOhm, lib, lights }, { time = 'evening', dust = true } = {}) {
  const room = I.livingRoom(scene, { time, lights, stage, deskAt: { x: -6.5, z: 1.0, rotY: Math.PI } });
  const ohm = createOhm(); scene.add(ohm.root);
  const base = {
    key: lights.key.intensity, hemi: lights.hemi.intensity, fill: lights.fill.intensity, rim: lights.rim.intensity,
    pend: room.pendant.intensity, lamp: room.lamp.light.intensity, desk: room.desk.lamp.intensity,
    exp: stage.renderer.toneMappingExposure, rays: room.rays.uniforms.opacity.value,
  };
  const d = dust ? lib.particles(scene, { count: 260, area: 18, height: 9, color: 0xffe2b0, size: 0.04 }) : null;
  if (d) d.points.position.set(-3, 0, -2);
  // dim(f): 1 = normal evening, 0 = dark "pressure" mood (cool, low light)
  const dim = (f) => {
    lights.key.intensity = base.key * f; lights.hemi.intensity = base.hemi * (0.35 + 0.65 * f);
    lights.fill.intensity = base.fill * (0.4 + 0.6 * f); lights.rim.intensity = base.rim * (0.3 + 0.7 * f);
    room.pendant.intensity = base.pend * f; room.lamp.light.intensity = base.lamp * (0.25 + 0.75 * f); room.desk.lamp.intensity = base.desk;
    room.rays.uniforms.opacity.value = base.rays * f;
    stage.renderer.toneMappingExposure = base.exp * (0.75 + 0.25 * f);
    stage.grade.uniforms.tint.value.set(0.92 + 0.12 * f, 0.97 + 0.03 * f, 1.08 - 0.13 * f);
  };
  return { room, ohm, dust: d, dim };
}

export function tickRoom(s, t) { s.room.tick(t); if (s.dust) s.dust.update(t, { drift: 0.25 }); }

// Right hand group of Ohm (to hold props)
export function rightHand(ohm) { return ohm.joints.elbowR.children.find((c) => c.isGroup); }
export function leftHand(ohm) { return ohm.joints.elbowL.children.find((c) => c.isGroup); }

// Put obj in hand (held) or back in the scene at a world position.
export function hold(obj, hand, { pos = [0, -0.55, 0.45], rot = [0, 0, 0] } = {}) {
  if (obj.parent !== hand) hand.add(obj);
  obj.position.set(...pos); obj.rotation.set(...rot); obj.scale.setScalar(obj.userData.s ?? 1);
}
export function release(obj, scene) { if (obj.parent !== scene) scene.add(obj); }

// Pop-in scale (0 -> 1 with overshoot) for a prop appearing at time t0
export function popScale(t, t0, dur = 0.45) {
  const k = Math.min(1, Math.max(0, (t - t0) / dur));
  if (k <= 0) return 0.0001;
  return 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2);
}

// Make a set of floating props with base scale stored in userData.s
export function makeProps(scene, list) {
  return list.map(([name, opt = {}, s = 1]) => { const p = I.prop(name, opt); p.userData.s = s; p.scale.setScalar(s); scene.add(p); return p; });
}

export { I, THREE };
