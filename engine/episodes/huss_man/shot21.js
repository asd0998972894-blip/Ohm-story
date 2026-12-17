// Shot 21 (75.85-82.90) "เสียงตะโกนของโอม ดังสนั่นไปทั่วดันเจี้ยน! / บอสถูกแรงเสียงกระแทกจนกระเด็นออกไป... และถูกกำจัดในทันที!"
// golden sound cone blasts the boss: hit, flung into the wall, shatters
import * as THREE from 'three';
import { createDungeon } from '../../lib/dungeon.js';
import { createBoss } from '../../lib/monsters.js';
import { createSoundWaves, createUltimateBeam } from '../../lib/fx_sound.js';
import { createBurst, createParticles } from '../../lib/forms.js';
import { caveLights, camera, kf, XP, faceLight, motes, clamp01 } from './common.js';
const START = 75.85, L = (g) => g - START, FIRE = L(75.95), HIT = L(78.71), CRASH = HIT + 1.0, SHATTER = L(81.5);
const STAND = { shoulderL: [-0.1, 0, 0.25], shoulderR: [-0.1, 0, -0.25], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.05, 0, 0], torso: [0.05, 0, 0] };
const BRACE = { shoulderL: [-1.6, 0, 0.3], shoulderR: [-1.6, 0, -0.3], elbowL: [-1.4, 0, 0], elbowR: [-1.4, 0, 0], head: [0.3, 0, 0], torso: [0.25, 0, 0], hipL: [-0.4, 0, 0.1], kneeL: [0.6, 0, 0], hipR: [0.3, 0, -0.1], kneeR: [0.2, 0, 0], hipsY: -0.8 };
const FLUNG = { shoulderL: [-2.6, 0, 1.2], shoulderR: [-2.6, 0, -1.2], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [-0.6, 0, 0], torso: [-0.3, 0, 0], hipL: [-0.9, 0, 0.2], kneeL: [0.6, 0, 0], hipR: [-0.6, 0, -0.2], kneeR: [0.9, 0, 0] };
function bossState(t, A) {
  const fly = clamp01((t - HIT) / (CRASH - HIT));
  const z = t < HIT ? kf(t, [[0, -8], [HIT, -9.5]]) : -9.5 - 9 * (1 - Math.pow(1 - fly, 2));
  const y = t < HIT ? 0 : 6 * Math.sin(Math.PI * fly * 0.9);
  const rx = t < HIT ? 0 : -1.1 * fly;
  const pose = t < HIT ? A.blendPose(STAND, BRACE, clamp01((t - 1.0) / 0.8)) : FLUNG;
  return { z, y, rx, pose };
}
export default {
  duration: 7.05, mood: 'danger', bloom: 0.75,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'chamber', torchLights: 2 });
    caveLights(scene, stage, lights, 'chamber', [0, 0, 0]);
    const ohm = createOhm(); ohm.root.position.set(0.4, 0, 14); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const fl = faceLight(scene, { color: 0xffe0a0, intensity: 12 }); fl.position.set(2, 7, 18);
    const boss = createBoss(); scene.add(boss.root);
    const beam = createUltimateBeam(scene), waves = createSoundWaves(scene, { pool: 40 }), aura = motes(scene, 140, { color: 0xffe080, seed: 2 });
    const hitBurst = createBurst(scene, { seed: 21, count: 160 }), crashBurst = createBurst(scene, { seed: 22, count: 160 }), endBurst = createBurst(scene, { seed: 23, count: 200 });
    const dust = createParticles(scene, 200, { soft: true });
    let sd = 9; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const dph = Array.from({ length: 200 }, () => [r(), r(), r(), r()]);
    return { d, ohm, boss, beam, waves, aura, hitBurst, crashBurst, endBurst, dust, dph, shattered: false, rnd: r, col: new THREE.Color(0x7a6a5a) };
  },
  update(t, { scene, camera: cam, actions: A }, s) {
    s.d.update(t, { lavaK: 1, dustFall: 0.8 });
    s.ohm.setPose(A.addPose(XP.shoutForward, { head: [Math.sin(t * 40) * 0.02, 0, 0] }));
    s.ohm.setExpression(t < 4.4 ? 'shout' : 'determined', false);
    const bk = 0.5 * kf(t, [[FIRE, 0], [FIRE + 0.25, 1], [3.6, 1], [4.4, 0]]), len = kf(t, [[FIRE, 2], [FIRE + 0.6, 40]]);
    s.beam.update(t, { k: bk, origin: [0.4, 5.35, 13.0], dir: [0, 0.12, -1], length: len, radius: 5 });
    const em = []; for (let k = 0; k < 10; k++) { const t0 = FIRE + k * 0.38; if (t0 < 3.8) em.push({ t0, pos: [0.4, 5.35, 13.0], dir: [0, 0.12, -1], power: 0.55, color: 0xffe090 }); }
    s.waves.update(t, em);
    s.aura.update(t, { k: bk, mode: 'aura', center: [0.4, 3.4, 14], radius: 2.2, height: 7, size: 0.2 });
    // boss
    if (t < SHATTER) {
      const b = bossState(t, A);
      s.boss.root.position.set(0, b.y, b.z); s.boss.root.rotation.x = b.rx; s.boss.setPose(b.pose);
      s.boss.setJaw(t > 1.0 ? 1 : 0.3); s.boss.setEyes(t < HIT ? 1 : kf(t, [[HIT, 1], [SHATTER, 0.4]]), t);
    } else if (!s.shattered) {
      const b = bossState(SHATTER - 0.001, A);
      s.boss.root.position.set(0, b.y, b.z); s.boss.root.rotation.x = b.rx; s.boss.setPose(b.pose); s.boss.setEyes(0);
      s.boss.root.updateMatrixWorld(true);
      s.parts = s.boss.pieces.map((p) => { const pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); p.matrixWorld.decompose(pos, q, sc); scene.attach(p);
        return { p, pos, q, v: [(s.rnd() - 0.5) * 18, 6 + s.rnd() * 12, 4 + s.rnd() * 10], spin: new THREE.Vector3(s.rnd() * 6, s.rnd() * 6, s.rnd() * 6) }; });
      s.shattered = true;
    }
    if (s.shattered) {
      const a = t - SHATTER;
      for (const o of s.parts) {
        const y = o.pos.y + o.v[1] * a - 12 * a * a;
        o.p.position.set(o.pos.x + o.v[0] * a, Math.max(1, y), o.pos.z + o.v[2] * a);
        o.p.quaternion.copy(o.q); o.p.rotateX(o.spin.x * a); o.p.rotateY(o.spin.y * a);
        const sc = Math.max(0.0001, 1 - clamp01((a - 0.6) / 0.8)); o.p.scale.setScalar(sc);
      }
    }
    const bp = s.boss.root.position;
    s.hitBurst.update(t, HIT, new THREE.Vector3(0, 8, -9), 0xffd060, 2.2);
    s.crashBurst.update(t, CRASH, new THREE.Vector3(0, 2, -18), 0xffa060, 2.5);
    s.endBurst.update(t, SHATTER, new THREE.Vector3(0, 2, -17), 0xffe0a0, 3);
    // crash dust cloud
    s.dph.forEach(([a1, b1, c1, d1], i) => { const a = t - CRASH; if (a < 0) { s.dust.hide(i); return; } const ang = a1 * 6.28, rr = (2 + b1 * 10) * (1 - Math.exp(-a * 2));
      s.dust.set(i, Math.cos(ang) * rr, 0.5 + c1 * 6 * (1 - Math.exp(-a)), -18 + Math.sin(ang) * rr * 0.6, 0.6 + d1 * 1.2, Math.max(0, 0.3 - a * 0.08), s.col); });
    s.dust.commit();
    camera(cam, t, { pos: kf(t, [[0, [3.6, 6.8, 21.5]], [HIT, [3.8, 7.4, 20]], [CRASH + 0.5, [3.5, 8.5, 18]], [7.05, [3.2, 8.5, 17]]]), look: kf(t, [[0, [0, 6, -4]], [HIT, [0, 7, -8]], [CRASH, [0, 5, -16]], [7.05, [0, 4, -16]]]), fov: 46,
      shakes: [{ t0: FIRE, amp: 0.12, dur: 3.5, freq: 40 }, { t0: HIT, amp: 0.4, dur: 0.6 }, { t0: CRASH, amp: 0.5, dur: 0.8 }, { t0: SHATTER, amp: 0.3, dur: 0.6 }] });
  },
};
