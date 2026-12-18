// Huss — cover / thumbnail (render with --still 0.6). Ohm in front doing his Huss with air rings, the giant
// monster behind him bursting out laughing. Text matches the title: "พลังไร้ค่าที่สุด?" + big yellow HUSS!
import * as THREE from 'three';
import { T, town, hudFor, textCanvas, createMonster, monsterLaugh, hussFx, hussPose, MZ, ROAD } from './common.js';
import { rarityBadge } from '../../lib/hud.js';
const OHM = [3.6, 17];
export default {
  duration: 1.0, mood: 'day', bloom: 0.35,
  setup(ctx) {
    town(ctx, { crowd: false });
    const m = createMonster(); m.root.position.set(-4, ROAD, MZ + 8); m.root.rotation.y = 0.25; ctx.scene.add(m.root);
    const ohm = ctx.createOhm(); ohm.root.position.set(OHM[0], ROAD, OHM[1]); ohm.root.rotation.y = -0.55; ctx.scene.add(ohm.root);
    const fx = hussFx(ctx.scene, { rings: 5, sparks: 120, scale: 1.6 });
    const hud = hudFor(ctx);
    hud.add(textCanvas('พลังไร้ค่าที่สุด?', { size: 104, color: '#ffffff', stroke: '#140a00', strokeWidth: 22, weight: '900' }), { x: 540, y: 1800, z: 6 });
    hud.add(textCanvas('HUSS!', { size: 260, color: '#ffd21f', stroke: '#140a00', strokeWidth: 30, weight: '900' }), { x: 540, y: 1620, z: 7 });
    hud.add(rarityBadge('legendary', { size: 76 }), { x: 540, y: 150, z: 6 });
    return { m, ohm, fx, shots: [{ t0: 0.3, from: new THREE.Vector3(OHM[0] - 0.6, 4.9, OHM[1] + 0.6), to: new THREE.Vector3(-9, 6.5, OHM[1] + 3), dur: 0.5 }] };
  },
  update(t, { camera, actions: A }, S) {
    T.tick(t);
    S.m.setPose(monsterLaugh(t)); S.m.setExpression('laugh');
    S.ohm.setPose(A.addPose(hussPose(1), A.idle(t))); S.ohm.setExpression('determined', false);
    S.fx.update(t, S.shots);
    camera.position.set(4.5, 3.2, 33); camera.fov = 44; camera.updateProjectionMatrix(); camera.lookAt(-0.5, 13.5, -10);
  },
};
