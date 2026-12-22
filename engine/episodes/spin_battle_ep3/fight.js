// Spin Battle EP3: shared fight code for scenes 3-5. A scene = a list of beats (one camera cut each) laid over the real
// event list (timeline.js HITS). Every hit in the log is animated by ACT[kind]; HP bars and numbers read the same list.
import * as THREE from 'three';
import * as A from '../../lib/actions.js';
import * as F2 from '../../lib/forms_v2.js';
import * as X from '../../lib/battle_fx.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';
import { createCast, PO, mixPose, env, V, TOP, setCam, two, one } from './cast.js';
import { SUBS, HITS, LEN, MAX, hpAt } from './timeline.js';

const { clamp01, lerp, ease } = A;
const ARROW = 0.14, ROCK = 0.22;

// a = seconds from the hit (negative = before it). M แมน, R เรด, K cat, G frog.
export const ACT = {
  bat(a, h, S, b) { swingRed(a, S.R, b); S.M.hits.push([h.t, h.crit ? 0.62 : 0.42]); hurtMan(a, S.M, h.crit ? 1.9 : 1.1); },
  dodge(a, h, S, b) { swingRed(a, S.R, b); },
  _(a, R, b) {
    const w = env(a, -0.45, -0.24, 0.3, 0.6), u = a < -0.09 ? 0 : a < 0 ? 0.5 * ease.in((a + 0.09) / 0.09) : 0.5 + 0.5 * ease.out(clamp01(a / 0.17));
    R.swing = Math.max(R.swing, w); R.u = u; R.pose = mixPose(R.pose, { ...PO.batGuard, torso: [0.12 + (u > 0.4 ? 0.12 : 0), -0.75 + u * 1.5, 0], head: [-0.05, 0.7 - u * 1.35, 0], hipL: [-0.55, 0, 0.16], kneeL: [0.5, 0, 0], hipR: [0.5, 0, -0.16], hipsY: -0.24 }, w);
    R.adv += (b.dash ?? 3) * -(1 - ease.in(clamp01((a + 0.34) / 0.3))); if (a > 0.32) R.adv -= ease.inOut(clamp01((a - 0.32) / 0.4)) * 1.2;
    R.swoosh = Math.max(R.swoosh, env(a, -0.1, -0.03, 0.05, 0.24)); if (a > -0.5) R.expr = 'angry';
  },
  bow(a, h, { M, R }) {
    const w = env(a, -0.6, -0.42, 0.14, 0.42); M.aim = Math.max(M.aim, w); M.nocked = a < -ARROW; M.pull = M.nocked ? ease.out(clamp01((a + 0.5) / 0.26)) : 0;
    M.pose = mixPose(M.pose, PO.bowAim, w); M.arrow = clamp01((a + ARROW) / ARROW); if (a < 0.3) M.expr = 'determined'; hurtRed(a, R, 0.6);
  },
  fire(a, h, { M, R }, b) {
    if (b.noFire) return;
    const L = b.fireDur ?? 0.34, wi = env(a, -0.6, -0.3, -0.17, -0.1), wb = env(a, -0.17, -0.09, L - 0.05, L + 0.18);
    R.pose = mixPose(mixPose(R.pose, PO.inhale, wi), PO.blow, wb); R.mouth = Math.max(R.mouth, wb, wi * 0.35); R.glow = Math.max(R.glow, wb, wi * 0.7); R.flame = Math.max(R.flame, env(a, -0.17, -0.07, L - 0.03, L + 0.12)); R.rage = Math.max(R.rage, wb);
    M.pose = mixPose(M.pose, PO.shield, env(a, -0.08, 0.05, L, L + 0.25)); if (a > -0.05 && a < L + 0.3) { M.expr = 'scared'; M.jitter = Math.max(M.jitter, 0.05); } M.back += 0.7 * ease.out(clamp01(a / (L + 0.1))); M.hits.push([h.t, -0.22]);
  },
  frog(a, h, { M, G }) {
    G.tongue = Math.max(G.tongue, a < 0 ? ease.out(clamp01((a + 0.13) / 0.13)) : 1 - ease.inOut(clamp01((a - 0.12) / 0.16))); G.croak = Math.max(G.croak, env(a, -0.3, -0.18, -0.1, 0));
    M.pose = mixPose(M.pose, PO.trip, env(a, 0.0, 0.07, 0.17, 0.46)); if (a > 0 && a < 0.45) M.expr = 'surprised'; M.back -= 0.35 * env(a, 0.02, 0.12, 0.2, 0.5); M.hits.push([h.t, 0.24]);
  },
  rock(a, h, { M, R }) {
    M.pose = mixPose(mixPose(M.pose, PO.rockLift, env(a, -0.62, -0.42, -0.3, -0.2)), PO.rockThrow, env(a, -0.29, -0.2, 0, 0.32)); M.rock = a; if (a < 0.3) M.expr = 'angry'; hurtRed(a, R, 1.0);
  },
  cat(a, h, { M, R, K }, b) {
    if (b.noCat) return;
    K.jump = a; if (a > -0.24 && a < 0.6) K.set = { leap: a < 0.02 ? 1 : a < 0.24 ? 0.45 : 0.7, claw: a < 0.3 ? 1 : 0 };
    R.pose = mixPose(R.pose, PO.clutch, env(a, -0.02, 0.05, 0.22, 0.45)); if (a > -0.03 && a < 0.4) { R.expr = 'surprised'; R.jitter = 0.06; } R.scratch = a;
  },
  regen(a, h, { M }) { M.plus = a; M.hits.push([h.t, -0.2]); if (a > 0 && a < 0.5) M.glow = 1 - a * 2; },
  ult() {}, awaken() {}, scared() {}, ko() {},
};
const swingRed = ACT._; delete ACT._;
function hurtMan(a, M, back) { if (a < -0.02) return; M.pose = mixPose(M.pose, PO.hurt, env(a, -0.01, 0.05, 0.2, 0.55)); if (a < 0.6) M.expr = 'scared'; M.back += back * (1 - Math.exp(-7 * Math.max(0, a))); }
function hurtRed(a, R, back) { if (a < -0.01) return; R.pose = mixPose(R.pose, PO.hurt, 0.9 * env(a, -0.01, 0.05, 0.16, 0.45)); if (a < 0.45) R.expr = 'surprised'; R.adv -= back * (1 - Math.exp(-8 * Math.max(0, a))); }

// beats: [{ t, cam, man: [x, z], red: [x, z], s, wake, act(t, S, u, b) , shake, roll, ... }]
export function makeFight(key, { beats, stops = [], spikes = [], texts = [], fx: moreFx = null, big = {}, setup: more = null, after = null, hpShow = null, lines = [], flashes = [], eq = null, quiet = [] }) {
  const hits = HITS[key], LENGTH = LEN[key], start = hpAt(key, -1);
  beats.forEach((b, i) => { b.end = beats[i + 1]?.t ?? LENGTH; });
  const beatAt = (t) => { let b = beats[0]; for (const x of beats) { if (x.t <= t + 1e-6) b = x; else break; } return b; };

  // everything about one moment, as plain data
  function evalState(cast, t) {
    const b = beatAt(t), tp = X.hitStop(t, stops), S = cast.fresh(), { M, R, K, G } = S;
    [M.x, M.z] = b.man; [R.x, R.z] = b.red; M.s = b.s ?? 1; M.wake = b.wake ?? 0; M.bulk = M.wake ? 1.9 : 1; Object.assign(M, { tag: 0, back: 0, arrow: 0, rock: null, plus: null, glow: 0 }); Object.assign(R, { adv: 0, flame: 0, swoosh: 0, scratch: null });
    K.jump = null; Object.assign(S, { t, tp, b, u: clamp01((t - b.t) / (b.end - b.t)) });
    const bounce = Math.abs(Math.sin(tp * 5.2)) * 0.07; M.add = { hipsY: bounce }; R.add = { hipsY: Math.abs(Math.sin(tp * 5.2 + 0.8)) * 0.07 };
    for (const h of hits) { const a = tp - h.t; if (a > 1.6 || a < -0.8) continue; if (beatAt(h.t) === b || b.pre?.includes(h.id)) ACT[h.kind](a, h, S, b); else if (a > 0 && h.kind === 'bat') M.hits.push([h.t, 0.2]); }
    b.act?.(tp, S, S.u, b, t);
    const dx = M.x - R.x, dz = M.z - R.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d;
    S.fwd = [fx, fz];                                                    // เรด -> แมน
    M.x += fx * M.back; M.z += fz * M.back; R.x += fx * R.adv; R.z += fz * R.adv;
    if (!M.faceSet) M.ry = Math.atan2(-fx, -fz); if (!R.faceSet) R.ry = Math.atan2(fx, fz);
    if (!K.at) K.at = [M.x + 2.7 * (b.catSide ?? 1), 0, M.z + 0.4]; if (K.ry == null) K.ry = Math.atan2(R.x - K.at[0], R.z - K.at[2]);
    // the cat's jump: off the ground, onto เรด's face, back to its place
    if (K.jump != null && K.jump > -0.24 && K.jump < 0.62) { const a = K.jump, home = K.at, face = [R.x - fx * -0.95, 4.9, R.z - fz * -0.95]; if (a < 0) { const p = (a + 0.24) / 0.24; K.at = home.map((v, i) => lerp(v, face[i], p)); K.at[1] += Math.sin(Math.PI * p) * 1.4; K.rx = -0.25; } else if (a < 0.24) { K.at = [face[0], face[1] - 0.9, face[2]]; K.rx = -0.7 + Math.sin(a * 60) * 0.12; } else { const p = ease.inOut((a - 0.24) / 0.38); K.at = face.map((v, i) => lerp(v, home[i], p)); K.at[1] += Math.sin(Math.PI * p) * 1.6; K.rx = 0.2; } K.ry = Math.atan2(R.x - home[0], R.z - home[2]); }
    if (G.tongue > 0.01 && !G.to) G.to = V(M.x - fx * 0.75 * M.s, TOP + 0.95 * M.s, M.z - fz * 0.75 * M.s);
    return S;
  }

  // where a hit shows on the screen: seen through the camera of the moment it lands
  let castRef = null; const probe = new THREE.PerspectiveCamera(50, 9 / 16, 0.1, 500);
  const screenAt = (h) => { const S = evalState(castRef, h.t), b = S.b, onMan = h.amt > 0 || h.who === 'red', s = onMan ? S.M : S.R; setCam(probe, typeof b.cam === 'function' ? b.cam(S.tp, S, S.u) : b.cam, S.u, h.t, {}); const p = V(s.x, TOP + s.y + 4.9 * s.s, s.z).project(probe); return [(p.x * 0.5 + 0.5) * 1080, (p.y * 0.5 + 0.5) * 1920]; };
  return {
    duration: LENGTH, mood: 'sunset', bloom: 0.45, evalState, beats,
    setup(ctx) {
      const { scene, stage } = ctx, cast = createCast(ctx, { spikes }), { fx } = cast; castRef = cast;
      const impacts = [], rings = [], steam = 0xb4c2b8;
      // automatic effects for every hit in the log
      for (const h of hits) {
        const S = evalState(cast, h.t), m = cast.chest('man', S), r = cast.chest('red', S), [fx0, fz0] = S.fwd, ms = S.M.s, tm = h.t, front = m.clone().add(V(-fx0 * 0.9 * ms, 0.4, -fz0 * 0.9 * ms)), rf = r.clone().add(V(fx0 * 0.9, 0.5, fz0 * 0.9)), feet = V(S.M.x, TOP, S.M.z);
        if (h.kind === 'bat') { impacts.push({ t: tm, at: front, size: h.crit ? 5.4 : 3.4 }); fx.drops.add({ t: tm, n: h.crit ? 18 : 10, at: front, speed: 5, up: 7, size: [0.12, 0.34], dir: [fx0 * 4, fz0 * 4], life: 1.6 }); fx.puffs.add({ t: tm, n: 14, at: V(S.R.x, TOP + 0.3, S.R.z), flat: true, spread: 4, life: 0.9, size: [0.8, 2], color: 0xb8a48c, alpha: 0.4 }); }
        if (h.kind === 'bow') { impacts.push({ t: tm, at: rf, size: 2.6, color: 0xd8ffe4 }); fx.sparks.add({ t: tm, n: 26, at: rf, spread: 9, life: 0.5, grav: 9, size: [0.3, 0.05], color: 0xb8ffd0, color2: 0x39ff88, alpha: 0.9 }); }
        if (h.kind === 'fire') { fx.puffs.add({ t: tm - 0.02, dur: (S.b.fireDur ?? 0.34) + 0.15, n: S.b.fireDur ? 64 : 30, at: m, r: 0.9 * ms, spread: 2.4, v: [fx0 * 3, 5, fz0 * 3], life: 1.2, size: [0.8 * ms, 2.6 * ms], color: steam, alpha: 0.17 }); fx.sparks.add({ t: tm, dur: 0.3, n: 34, at: front, spread: 7, v: [0, 4, 0], life: 0.7, size: [0.32, 0.05], color: 0xffc060, color2: 0xff4a10, alpha: 0.9 }); }
        if (h.kind === 'frog') fx.drops.add({ t: tm, n: 7, at: feet.clone().add(V(0, 1, 0)), speed: 4, up: 5, size: [0.1, 0.24], life: 1.2 });
        if (h.kind === 'rock' && !S.b.noRock && !S.b.pebble) { impacts.push({ t: tm, at: rf, size: 3.4, color: 0xffe8c8 }); fx.stones.add({ t: tm, n: 18, at: rf, speed: 6, up: 7, size: [0.12, 0.46], dir: [-fx0 * 3, -fz0 * 3], life: 1.7 }); fx.puffs.add({ t: tm, n: 22, at: rf, spread: 5, life: 1, size: [0.8, 2.4], color: 0xb09a7c, alpha: 0.45 }); }
        if (h.kind === 'cat') { impacts.push({ t: tm, at: V(S.R.x + fx0, TOP + 5.6, S.R.z + fz0), size: 2.4, color: 0xffd8a0 }); }
        if (h.kind === 'regen') fx.puffs.add({ t: tm, n: 12, at: m, r: 1.1 * ms, spread: 1.4, v: [0, 2, 0], life: 0.8, size: [0.5, 1.4], color: 0x8affb0, alpha: 0.28 });
      }
      moreFx?.({ cast, impacts, rings, evalState: (t) => evalState(cast, t), fx });
      const extra = { impacts: X.createImpacts(scene, impacts), rings: X.createShockRings(scene, rings), ...(more?.(ctx, cast) || {}) };
      cast.mute();

      const hud = createHud(1080, 1920);
      const hp = X.createHpPanel(hud, { left: { name: 'แมน', icon: '🟢', max: MAX.man, a: '#9affb4', b: '#16b454' }, right: { name: 'เรด', icon: '😈', max: MAX.red, a: '#ffa08c', b: '#d8202a' } });
      const dmg = X.createDamage(hud, hits, screenAt), speed = X.createSpeedLines(hud), claw = X.createClawSlash(hud);
      const T = texts.map((x) => ({ ...x, item: hud.add(textCanvas(x.text, { size: 150, color: '#ffe14a', stroke: '#8a1408', strokeWidth: 24, ...x.style }), { x: 540, y: x.y ?? 1380, z: 8, opacity: 0 }) }));
      const subs = createSubs(hud, SUBS[key]);
      // a beat with split: [camTop, camBottom] shows เรด above and แมน below (same layout as the wheels)
      const main = { camera: stage.camera, rect: [0, 0, 1, 1] }, top = { camera: new THREE.PerspectiveCamera(40, 1.125, 0.1, 500), rect: [0, 0.5, 1, 0.5], visible: false }, bar = hud.bar({ x: 540, y: 960, w: 1080, h: 210, color: 0x0b0816, opacity: 0, z: 0 });
      setViews(stage, [main, top, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
      return { cast, extra, main, top, hud: { hp, dmg, speed, claw, T, subs, bar } };
    },

    update(t, { camera }, st) {
      const { cast, extra, hud } = st, { fx, kit, man, red, rock, pool } = cast, S = evalState(cast, t), { M, R, K, G, b, u, tp } = S, [fx0, fz0] = S.fwd;
      cast.place(t, S, tp); cast.fxUpdate(t); extra.impacts.update(t); extra.rings.update(t); pool.off();
      const mChest = cast.chest('man', S), rChest = cast.chest('red', S);
      if (b.lamp) pool.set(1, V(b.lamp[0], b.lamp[1], b.lamp[2]), 0xffe8d8, b.lamp[3], 15);   // soft light on a face that would be in the shade
      // arrow, rock, fire, swing trail, scratches, healing
      fx.arrow.set(M.arrow, F2.fromFighter(man, -0.5, 4.55, 3), rChest.clone().add(V(fx0 * 0.5, 0.75, fz0 * 0.5)), 0.15, M.s); if (M.nocked && M.aim > 0.5) pool.set(1, F2.fromFighter(man, -0.5, 4.6, 3), 0x39ff88, 9 * M.pull, 9);
      if (M.rock != null && M.rock > -0.56 && M.rock < 0 && !b.noRock) {
        const a = M.rock, held = F2.fromFighter(man, 0, 7.5, 0.5), low = V(M.x - fx0 * 2.2 * M.s, TOP - 0.6, M.z - fz0 * 2.2 * M.s), hit = rChest.clone().add(V(fx0 * 0.9, 0.5, fz0 * 0.9)), size = (b.rockSize ?? 1.05) * (M.s > 1.2 ? 1.5 : 1);
        rock.visible = true; if (a < -ROCK) rock.position.lerpVectors(low, held, ease.out(clamp01((a + 0.56) / 0.24))); else { const p = (a + ROCK) / ROCK; rock.position.lerpVectors(held, hit, p); rock.position.y += Math.sin(Math.PI * p) * 0.8; }
        if (b.pebble) { const p = clamp01((a + 0.5) / 0.5); rock.position.lerpVectors(F2.palm(man, 'R'), red.joints.head.localToWorld(V(0, 1.0, 0.95)), p); rock.position.y += Math.sin(Math.PI * p) * 1.6; }
        rock.scale.setScalar(b.pebble ? 0.24 : size * clamp01((a + 0.56) / 0.12)); rock.rotation.set(a * 14, a * 9, 0);
      } else rock.visible = false;
      const mouth = kit.mouth.at(), aim = b.fireAt ? V(...b.fireAt) : mChest.clone().add(V(-fx0 * 0.6 * M.s, 0.3, -fz0 * 0.6 * M.s));
      fx.flame.update(t, mouth, aim, R.flame, { width: b.fireW ?? (M.s > 1.2 ? 1.7 : 1.3) }); if (R.flame > 0.05) pool.set(0, mouth.clone().lerp(aim, 0.6), 0xff7a2a, 45 * R.flame * (0.85 + Math.sin(t * 40) * 0.15), 20);
      fx.swoosh.set(R.u, V(R.x, TOP + R.y + 3.95, R.z), R.ry, 4.9, R.swoosh, { color: b.swooshColor });
      fx.scratch.set(R.scratch ?? -1, red.joints.head.localToWorld(V(0, 0.75, 1.0)), 2.6);
      fx.plus.set(M.plus ?? -1, V(M.x, TOP, M.z), M.s); if (M.glow > 0 && R.flame < 0.05) pool.set(0, mChest.clone().add(V(fx0 * -3, 1.5, fz0 * -3)), 0x39ff88, 5 * M.glow, 12);
      fx.shout.set(t, mouth, V(fx0, 0.06, fz0).normalize(), R.shout ?? 0, b.shoutOpt);
      after?.(t, S, { cast, extra, hud, pool, camera });

      // camera: cut per beat, small kick on every hit
      let kick = 0, punch = 0; for (const h of hits) { const a = t - h.t; if (a < 0 || a > 0.45 || !h.amt || h.kind === 'regen') continue; const s = h.crit ? 0.42 : h.kind === 'cat' || h.kind === 'frog' ? 0.09 : 0.2; kick = Math.max(kick, s * (1 - a / 0.45)); punch = Math.max(punch, (h.crit ? 0.09 : 0.035) * (1 - ease.out(clamp01(a / 0.4)))); }
      const splitK = b.split ? ease.inOut(clamp01((t - b.t) / 0.25)) * (1 - ease.inOut(clamp01((t - (b.end - 0.2)) / 0.2))) : 0; st.top.visible = !!b.split; st.top.rect = [0, lerp(1, 0.5, splitK), 1, 0.5]; st.main.rect = [0, 0, 1, lerp(1, 0.5, splitK)]; hud.bar.set({ opacity: 0.94 * (splitK > 0.98 ? 1 : 0) });
      if (b.split) setCam(st.top.camera, b.split(tp, S, u), u, t, {});
      const cam = typeof b.cam === 'function' ? b.cam(tp, S, u) : b.cam; setCam(camera, cam, u, t, { shake: kick + (b.shake ?? 0) * (typeof b.shakeK === 'function' ? b.shakeK(tp) : 1), punch, roll: b.roll ?? 0, e: b.e ?? ease.linear });

      // HUD
      const v = (k) => X.hpView(hits, start[k], k, t), show = hpShow ? hpShow(t) : 1, eqK = eq && t > eq[0] && t < eq[1] ? 1 : 0;
      hud.hp.update(t, { l: v('man'), r: v('red'), round: hpAt(key, t + 0.25).r, show, eq: eqK, dy: -712 * splitK }); hud.dmg(t);
      let sl = 0, fl = 0, flc = 0xffffff; for (const [t0, t1, k] of lines) sl = Math.max(sl, k * env(t, t0, t0 + 0.05, t1 - 0.12, t1)); for (const [t0, k, d, c] of flashes) { const a = t - t0; if (a >= 0 && a < d) { fl = Math.max(fl, k * (1 - a / d)); if (c) flc = c; } }
      hud.speed.set(t, sl, fl, flc); hud.claw.set(big.claw != null ? t - big.claw : -1);
      for (const x of hud.T) { const on = t >= x.t && t < x.t + x.d + 0.3; x.item.set({ scale: on ? popScale(t, x.t, { dur: 0.26, tOut: x.t + x.d, outDur: 0.2 }) * (x.k ?? 1) : 0, opacity: on ? 1 : 0, rot: (x.rot ?? -0.06) + Math.sin(t * 34) * 0.012 * Math.max(0, 1 - (t - x.t) * 2), y: (x.y ?? 1380) + (t - x.t) * 6 }); }
      hud.subs(t);
    },
  };
}
export { PO, mixPose, env, V, TOP, clamp01, lerp, ease, two, one };
