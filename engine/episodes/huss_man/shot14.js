// Shot 14 (45.70-52.30) "เลเวลเพิ่มขึ้นอย่างรวดเร็ว / จากเลเวลหนึ่ง... กลายเป็นเลเวลห้าสิบ" : counter 1 -> 50, golden aura, victory
import * as THREE from 'three';
import { createDungeon } from '../../lib/dungeon.js';
import { createBurst } from '../../lib/forms.js';
import { caveLights, camera, kf, XP, makeHud, levelCanvas, popScale, motes, clamp01 } from './common.js';
const START = 45.7, L = (g) => g - START, C0 = L(46.0), LV50 = L(50.46);
export default {
  duration: 6.6, mood: 'mystery', bloom: 0.65,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'tunnel', torchLights: 4 });
    caveLights(scene, stage, lights, 'tunnel', [0, 0, 2]);
    const ohm = createOhm(); ohm.root.position.set(-1.2, 0, 6); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const aura = motes(scene, 300, { color: 0xffd060, seed: 4 }), burst = createBurst(scene, { seed: 2 });
    const light = new THREE.PointLight(0xffc860, 0, 14, 1.5); light.position.set(-1.2, 4, 7.5); scene.add(light);
    const hud = makeHud(stage);
    const lv = hud.add(levelCanvas(1, { size: 140 }), { x: 540, y: 1560, opacity: 0, z: 3 });
    return { d, ohm, aura, burst, light, lv, cur: 1 };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(t, { torchK: 1 });
    const k = clamp01((t - C0) / (LV50 - C0)), n = t < C0 ? 1 : Math.max(1, Math.min(50, Math.round(1 + 49 * Math.pow(k, 1.6))));
    if (n !== s.cur) { s.lv.replace(levelCanvas(n, { size: 140, color: n === 50 ? '#ffe27a' : '#ffd84a' })); s.cur = n; }
    const tick = (t - C0) * (4 + 24 * k);
    const bump = t < LV50 ? 1 + 0.06 * Math.max(0, Math.sin(tick * 6.28)) : 1 + 0.35 * popScale(t, LV50, { dur: 0.35 }) - 0.35 * Math.min(1, (t - LV50) / 0.35);
    s.lv.set({ opacity: Math.min(1, (t - 0.05) * 5), scale: (t < LV50 ? 1 : 1.25) * Math.max(bump, 0.0001) });
    const g = kf(t, [[0, 0.2], [LV50, 1], [6.6, 0.85]]);
    s.aura.update(t, { k: g, mode: 'aura', center: [-1.2, 3.2, 6], radius: 1.6 + g * 1.2, height: 6 + g * 3, size: 0.16 + g * 0.1 });
    s.light.intensity = 25 * g;
    s.burst.update(t, LV50, new THREE.Vector3(-1.2, 0, 6), 0xffd060, 1.2);
    s.ohm.setPose(A.addPose(A.poseAt([[0, 'shocked'], [1.0, 'relaxed'], [2.5, 'fightReady'], [LV50 - 0.2, 'fightReady'], [LV50 + 0.1, 'victory', (x) => 1 - Math.pow(1 - x, 3)], [6.6, 'victory']], t), A.idle(t)));
    s.ohm.setExpression(t > LV50 ? 'happy' : t > 2.0 ? 'determined' : 'surprised', A.isBlinking(t));
    const a = kf(t, [[0, 2.55], [6.6, 3.75]], (x) => x), R = kf(t, [[0, 11], [6.6, 9.5]]);
    camera(cam, t, { pos: [-1.2 + Math.sin(a) * 4.5, kf(t, [[0, 3.2], [6.6, 6.5]]), 6 + Math.cos(a) * R], look: [-1.2, kf(t, [[0, 4.2], [6.6, 4.8]]), 6], fov: 42, shakes: [{ t0: LV50, amp: 0.12, dur: 0.4 }] });
  },
};
