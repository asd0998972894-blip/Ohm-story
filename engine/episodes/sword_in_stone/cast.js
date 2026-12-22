// Cast of this episode and the helpers that move people: standing, walking on a path, holding things (arm IK).
import * as THREE from 'three';
import * as A from '../../lib/actions.js';
import { createVillager, createKnight, createStrongman, createWizard, TOWNSFOLK } from '../../lib/villager.js';
import { hillY } from './world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const a = V(), d = V(), p0 = V(), Q = new THREE.Quaternion();
// real length of a full stride (two steps) for a 5.7-unit character: keeps feet from sliding
const WALK = 4.9, RUN = 8.2;
export const add = (...ps) => ps.reduce((x, y) => A.addPose(x, y));

// Reach a world point with a hand (two-bone arm). Call after setPose; roll turns the elbow out.
export function reach(ch, side, target, k = 1) {
  const S = ch.joints['shoulder' + side], E = ch.joints['elbow' + side]; ch.root.updateMatrixWorld(true);
  S.parent.worldToLocal(a.copy(target)); d.copy(a).sub(S.position);
  const L1 = 0.95, L2 = 1.12, D = Math.min(L1 + L2 - 0.02, Math.max(0.5, d.length())), c = (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, c)));
  p0.set(0, -L1 - L2 * Math.cos(bend), L2 * Math.sin(bend)).normalize(); Q.setFromUnitVectors(p0, d.normalize());
  if (k >= 1) { S.quaternion.copy(Q); E.rotation.set(-bend, 0, 0); } else { S.quaternion.slerp(Q, k); E.rotation.x = A.lerp(E.rotation.x, -bend, k); }
}

export function buildCast(ctx) {
  const { scene, createOhm } = ctx;
  const ohm = createOhm(); scene.add(ohm.root); ohm.seed = 0;
  const knight = createKnight(), strong = createStrongman(), wizard = createWizard(), folk = TOWNSFOLK.map((o) => createVillager(o));
  const all = [knight, strong, wizard, ...folk]; all.forEach((v, i) => { v.seed = i + 1; scene.add(v.root); }); [ohm, ...all].forEach((v) => { v.root.rotation.order = 'YXZ'; });
  const by = Object.fromEntries(folk.map((v) => [v.name, v]));
  const cast = {
    ohm, knight, strong, wizard, folk, all, by,
    hide() { ohm.root.visible = false; ohm.root.rotation.set(0, 0, 0); ohm.root.scale.setScalar(1); for (const v of all) { v.root.visible = false; v.root.rotation.set(0, 0, 0); v.root.scale.setScalar(v.opts.scale); } knight.show('hat', true); strong.rip(false); wizard.burn(false); for (const v of all) v.show('hat', v !== wizard || true); },
    // place somebody: pose (name or object), expression, facing ry; y defaults to the hill / ground height
    put(v, x, z, { ry = 0, y = null, pose = 'relaxed', expr = 'neutral', t = 0, idle = 1, hill = false, rx = 0, rz = 0 } = {}) {
      v.root.visible = true; v.root.position.set(x, y ?? (hill ? hillY(x, z) : 0), z); v.root.rotation.set(rx, ry, rz);
      const p = typeof pose === 'string' ? A.POSES[pose] : pose; v.setPose(idle ? A.addPose(p, A.idle(t + (v.seed || 0) * 1.7, idle)) : p); v.setExpression(expr, A.isBlinking(t, v.seed || 0)); return v;
    },
    // walk or run along points [[x, z], ...] at speed (units / s), starting at t0; stops at the end and takes the `after` pose
    go(v, t, path, { t0 = 0, speed = 5.4, run = false, expr = 'happy', after = 'relaxed', afterRy = null, extra = null, y = null, hill = false, afterExpr = null, phase = 0 } = {}) {
      let left = Math.max(0, t - t0) * speed, i = 0, x = path[0][0], z = path[0][1], ry = 0, moving = t > t0;
      for (i = 0; i < path.length - 1; i++) { const [x0, z0] = path[i], [x1, z1] = path[i + 1], L = Math.hypot(x1 - x0, z1 - z0); ry = Math.atan2(x1 - x0, z1 - z0); if (left <= L) { const k = L ? left / L : 0; x = x0 + (x1 - x0) * k; z = z0 + (z1 - z0) * k; break; } left -= L; x = x1; z = z1; }
      if (i === path.length - 1) moving = false;
      // smooth turns near corners
      const st = (run ? RUN : WALK) * v.root.scale.y, cyc = ((t - t0) * speed) / st + phase;
      const w = A.walk(cyc, { speed: 1, run }); let pose = moving ? w : A.POSES[after] || after; if (extra && moving) pose = { ...pose, ...extra };
      return cast.put(v, x, z, { ry: moving || afterRy == null ? ry : afterRy, pose, expr: moving ? expr : afterExpr ?? expr, t, idle: moving ? 0.4 : 1, y, hill });
    },
    // roll head over heels: body centre at (x, y, z), heading ry, angle ang
    roll(v, x, y, z, ry, ang, expr = 'surprised', t = 0) {
      const s = v.root.scale.y, tuck = { torso: [0.7, 0, 0], head: [0.5, 0, 0], shoulderL: [-1.3, 0, 0.5], elbowL: [-0.8, 0, 0], shoulderR: [-1.3, 0, -0.5], elbowR: [-0.8, 0, 0], hipL: [-1.6, 0, 0.2], kneeL: [1.5, 0, 0], hipR: [-1.3, 0, -0.2], kneeR: [1.7, 0, 0] };
      v.root.visible = true; v.setPose(tuck); v.setExpression(expr, false); v.root.rotation.set(ang, ry, 0); v.root.updateMatrixWorld(); const c = V(0, 2.9 * s, 0.4 * s).applyEuler(v.root.rotation); v.root.position.set(x - c.x, y - c.y, z - c.z); void t; return v;
    },
    // hold the wizard's staff at a tilt (0 = upright, + = leaning forward)
    staff(tilt = 0, side = 0) { const j = wizard.joints; wizard.staff.rotation.set(tilt - (j.torso.rotation.x + j.shoulderR.rotation.x + j.elbowR.rotation.x), 0, side); },
    orb(out = V()) { wizard.root.updateMatrixWorld(true); return wizard.orb.getWorldPosition(out); },
    handR: (v) => v.hands ? v.hands.R : v.joints.elbowR.children.find((o) => o.isGroup), handL: (v) => v.hands ? v.hands.L : v.joints.elbowL.children.find((o) => o.isGroup),
    reach,
  };
  return cast;
}
