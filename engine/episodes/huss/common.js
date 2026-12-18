// Huss: shared set, cast and effects for every shot of the episode.
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import { createTownsperson, createCrowd } from '../../lib/townsfolk.js';
import { createHud, createCaptions, textCanvas, popScale } from '../../lib/hud.js';
import { createParticles } from '../../lib/forms.js';
import { CUES, capsOf } from './vo_cues.js';

export { T, CUES, capsOf, createTownsperson, createCrowd, createHud, createCaptions, textCanvas, popScale };
export const SW = 0.54;     // sidewalk top
export const ROAD = 0.06;   // road top

// the three people with powers (same look in every shot)
export const CAST = {
  fire:  { shirt: 0xe8553e, pants: 0x2b3550, skin: 0xe0a47e, hair: 0x14110f, hairStyle: 'spiky' },
  water: { shirt: 0x3e8ee8, pants: 0xf4f1e8, skin: 0xf6d2b0, hair: 0xa4482a, hairStyle: 'ponytail' },
  fly:   { shirt: 0xf4f1e8, pants: 0x22406e, skin: 0xc98a5e, hair: 0x2a1a12, hairStyle: 'cap', hat: 0x46b46a },
};
// each castee sits in a holder group so a whole-body roll (laughing on the floor) is easy
export function castee(scene, kind) {
  const p = createTownsperson(CAST[kind]);
  const holder = new THREE.Group(); holder.add(p.root); scene.add(holder);
  return { ...p, holder };
}

// the street every shot uses (same seed = same town)
export function town(ctx, { crowd = true, zRange = [-90, 20], duration = 6, extraStanders = [] } = {}) {
  const { scene, stage, lights, lib } = ctx;
  T.toonLighting(stage, lights, 'day');
  T.street(scene, { mode: 'day', seed: 7, keepClear: [-30, 30] });
  let c = null;
  if (crowd) {
    c = createCrowd(scene, lib.rng(31), {
      lanes: [{ x: 14.3, dir: -1, y: SW }, { x: -14.3, dir: 1, y: SW }], perLane: 5, zRange, duration,
      standers: [
        { x: -17.0, z: -20, y: SW, ry: Math.PI / 2 + 0.3, kind: 'talk' }, { x: -18.6, z: -16.8, y: SW, ry: -Math.PI / 2 - 0.6, kind: 'talk' },
        { x: 18.0, z: -22, y: SW, ry: -0.6, kind: 'look' }, { x: -17.6, z: 10, y: SW, ry: 0.4, kind: 'phone' },
        { x: 18.4, z: -38, y: SW, ry: 2.6, kind: 'idle' }, { x: -18.0, z: -44, y: SW, ry: 0.8, kind: 'look' }, ...extraStanders,
      ],
    });
  }
  return c;
}

export function hudFor(ctx) { const hud = createHud(1080, 1920); ctx.lib.addHudPass(ctx.stage, hud); return hud; }

// ---------- poses ----------
// laughing standing up: hands on the belly, bouncing forward and back fast
export function laughPose(t, k = 1) {
  const b = Math.sin(t * 15), w = Math.sin(t * 2.3);
  return {
    torso: [k * (0.3 + b * 0.14), 0, w * 0.08 * k], head: [k * (-0.35 + b * 0.12), w * 0.2 * k, 0],
    shoulderL: [-0.55 * k, 0, 0.25 * k], elbowL: [-1.7 * k, 0, 0], shoulderR: [-0.55 * k, 0, -0.25 * k], elbowR: [-1.7 * k, 0, 0],
    hipL: [-0.15 * k, 0, 0.06], hipR: [-0.15 * k, 0, -0.06], kneeL: [0.25 * k, 0, 0], kneeR: [0.25 * k, 0, 0], hipsY: (-0.15 + b * 0.05) * k,
  };
}
// laughing on the floor (use with lieDown on the holder): legs kicking, hands on the belly
export function floorLaughPose(t) {
  const s = Math.sin(t * 12);
  return {
    hipL: [-0.9 + s * 0.5, 0, 0.1], hipR: [-0.9 - s * 0.5, 0, -0.1], kneeL: [1.1 + s * 0.3, 0, 0], kneeR: [1.1 - s * 0.3, 0, 0],
    shoulderL: [-0.6, 0, 0.3], elbowL: [-1.7, 0, 0], shoulderR: [-0.6, 0, -0.3], elbowR: [-1.7, 0, 0], head: [-0.2 + Math.sin(t * 15) * 0.1, 0, 0],
  };
}
// lay a castee on its back (k 0..1 = how far down) and roll it side to side
export function lieDown(c, k, t, { x, y, z, ry = 0 }) {
  c.holder.position.set(x, y + 0.75 * k, z); c.holder.rotation.set(0, ry, 0);
  c.root.rotation.set(-Math.PI / 2 * k, 0, k * Math.sin(t * 9) * 0.35);
}
// Ohm's Huss: lean in, hands cupped at the mouth
export function hussPose(k = 1) {
  return { torso: [0.25 * k, 0, 0], head: [0.05 * k, 0, 0], shoulderL: [-1.5 * k, -0.55 * k, 0.1], elbowL: [-1.9 * k, 0, 0],
    shoulderR: [-1.5 * k, 0.55 * k, -0.1], elbowR: [-1.9 * k, 0, 0], hipL: [-0.25 * k, 0, 0.06], kneeL: [0.25 * k, 0, 0], hipsY: -0.08 * k };
}
// k of a quick action around time t0: rises in `a`, holds `h`, falls in `b`
export function pulse(t, t0, a = 0.08, h = 0.18, b = 0.25) {
  if (t < t0 - a || t > t0 + h + b) return 0;
  if (t < t0) return (t - (t0 - a)) / a;
  if (t < t0 + h) return 1;
  return 1 - (t - t0 - h) / b;
}

// ---------- Huss effect: puffs of air rings + spray from Ohm's mouth to the target ----------
export function hussFx(scene, { rings = 4, sparks = 90, scale = 1 } = {}) {
  const R = [];
  for (let i = 0; i < rings * 3; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.09, 8, 32), new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.visible = false; scene.add(m); R.push(m);
  }
  const P = createParticles(scene, sparks * 3);
  const c = new THREE.Color(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  // shots: [{ t0, from: Vector3, to: Vector3, dur }] ; only the latest 3 active shots are drawn
  function update(t, shots) {
    const act = shots.filter((s) => t >= s.t0 && t < s.t0 + (s.dur || 0.45) + 0.25).slice(-3);
    R.forEach((m) => { m.visible = false; });
    for (let i = 0; i < P.count; i++) P.hide(i);
    act.forEach((s, si) => {
      const dur = s.dur || 0.45, a = (t - s.t0) / dur;
      dir.subVectors(s.to, s.from); const len = dir.length(); dir.normalize(); q.setFromUnitVectors(Z, dir);
      for (let k = 0; k < rings; k++) {
        const f = a - k * 0.12; if (f < 0 || f > 1.2) continue;
        const m = R[si * rings + k]; m.visible = true;
        m.position.copy(s.from).addScaledVector(dir, Math.min(1, f) * len); m.quaternion.copy(q);
        m.scale.setScalar((0.6 + f * 2.4) * scale); m.material.opacity = Math.max(0, 0.85 * (1 - f / 1.2));
      }
      for (let k = 0; k < sparks; k++) {
        const ph = (k * 0.618) % 1, f = a - ph * 0.3; if (f < 0 || f > 1.1) continue;
        const ang = k * 2.4, rad = f * 1.2 * scale * (0.3 + (k % 5) / 5);
        const px = s.from.x + dir.x * f * len + Math.cos(ang) * rad, py = s.from.y + dir.y * f * len + Math.sin(ang) * rad, pz = s.from.z + dir.z * f * len + Math.sin(ang * 1.3) * rad * 0.5;
        c.set(k % 3 ? 0xffffff : 0x9fe8ff);
        P.set(si * sparks + k, px, py, pz, 0.22 * Math.sqrt(scale) * (1.1 - f), 0.9 * (1.1 - f), c);
      }
    });
    P.commit();
  }
  return { update };
}

// big yellow HUSS! (the reference look): pops at each hit with a little random tilt
export function hussWords(hud, times, { y = 1380, size = 200 } = {}) {
  const canvas = textCanvas('HUSS!', { size, color: '#ffd21f', stroke: '#140a00', strokeWidth: 26, weight: '900' });
  const items = times.map(() => hud.add(canvas, { x: 540, y, z: 8, opacity: 0 }));
  return function update(t, { yNow = y } = {}) {
    times.forEach((t0, i) => {
      const next = times[i + 1] ?? t0 + 0.7, end = Math.min(next, t0 + 0.7);
      const on = t >= t0 && t < end;
      const s = on ? popScale(t, t0, { dur: 0.12 }) : 0;
      const jitter = ((i * 37) % 7 - 3) * 0.03;
      items[i].set({ x: 540 + ((i * 53) % 9 - 4) * 12, y: yNow + ((i * 29) % 5 - 2) * 18, scale: s, opacity: on ? 1 : 0, rot: jitter });
    });
  };
}

// camera shake after hits (call after cameraAt / setCam)
export function shake(camera, t, hits, amt = 0.35) {
  let e = 0;
  for (const h of hits) { const a = t - h; if (a >= 0 && a < 0.35) e = Math.max(e, 1 - a / 0.35); }
  if (!e) return;
  camera.position.x += Math.sin(t * 91) * amt * e; camera.position.y += Math.sin(t * 73 + 1) * amt * e;
  camera.rotation.z += Math.sin(t * 57) * 0.02 * e;
}

// ---------- part 2: the monster ----------
export { createMonster, monsterWalk, monsterRoar, monsterLaugh, monsterIdle } from '../../lib/monster.js';
export const MZ = -48;                     // where the monster stands on the road (x = 0)
// darker, purple-tinted picture while the monster is in town (scenes 8-13)
export const MENACE = { saturation: 0.8, wash: [0.74, 0.6, 1.0], washMix: 0.35 };
export const WARM = { saturation: 1.08, wash: [1.0, 0.86, 0.62], washMix: 0.14 };
// extra darkening / fade from black (grade 'fade' uniform), call after lib.gradeAt
export function darken(stage, v) { stage.grade.uniforms.fade.value = Math.max(stage.grade.uniforms.fade.value, v); }
// people running away from the monster: spread over both lanes and sidewalks, each its own speed and start
export function panic(ctx, { n = 10, seed = 41, zFrom = [-40, -5], zTo = 60, start = [0, 0.6] } = {}) {
  const r = ctx.lib.rng(seed), paths = [];
  const xs = [-17, -12, -7, -3, 3, 7, 12, 17];
  for (let i = 0; i < n; i++) {
    const x = xs[i % xs.length] + (r() - 0.5) * 2, z = zFrom[0] + r() * (zFrom[1] - zFrom[0]);
    paths.push({ from: [x, z], to: [Math.sign(x) * 34, z + zTo * 0.5], y: Math.abs(x) > 10.8 ? SW : ROAD, start: start[0] + r() * (start[1] - start[0]) });
  }
  const c = createCrowd(ctx.scene, r, { paths, speed: [9, 12] });
  return {
    people: c.people,
    update(t) {
      c.update(t);
      c.people.forEach((q, i) => {   // scared: arms up, looking back
        const s = Math.sin(t * 14 + i);
        const j = q.p.joints; j.shoulderL.rotation.set(-2.6 + s * 0.3, 0, 0.3); j.shoulderR.rotation.set(-2.6 - s * 0.3, 0, -0.3);
        j.elbowL.rotation.set(-0.3, 0, 0); j.elbowR.rotation.set(-0.3, 0, 0);
        q.p.setExpression('surprised', false);
      });
    },
  };
}
