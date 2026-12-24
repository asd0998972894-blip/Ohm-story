// Scene 8 (101.5 - 125.4): the heart beats again, everything comes down like a feather, the cat never wakes up... and the next day the girl finds something orange.
import * as THREE from 'three';
import { createStreet, ohmActor, makePerson, WHO, rig, num, pick, ramp, dist, E, V, PI, wob, kick, steps, reach, stand, personAt, mix, smooth, CROWD } from './world.js';
import * as F from '../../lib/floatworld.js';
import * as T from '../../lib/toonworld.js';
import { girlWithKite, earthCore, sunBall, feather, toonSun } from './props.js';
const T0 = 101.5, clamp = (x) => Math.max(0, Math.min(1, x)), BEAT = 102.95, PLOP = 106.95, CAT = 109.0, SHOW = 116.42, OUT = 119.01, UX = 14.8, UZ = 7.5, OX = 13.2, GX = 15.95, PZ = 4;
export default { duration: 23.9, mood: 'day', setup(ctx) {
    const { scene } = ctx, crowd = CROWD.filter((p) => !(p.x > 10 && p.z > -12 && p.z < 30)), W = createStreet(ctx, { crowd, sky: { sunDir: [0.075, 0.6, -0.8], sunColor: 0xffc860 } }), O = ohmActor(ctx, W), G = girlWithKite(scene), U = makePerson(WHO.uncle), C = F.coffee(), K = earthCore(scene), S = F.heartStone({ size: 2.3 }), B = sunBall(scene), Fe = feather(scene, { size: 1.15 }), GW = F.goldWave(scene, { y: 0.4 }), Sun = toonSun(scene);
    scene.add(U.root, C.cup, C.air, S.group); C.cup.scale.setScalar(0.95); G.show(true, false); G.rope.set([]);
    // street lamps that wake up when it gets dark
    const lamps = []; for (const x of [-12.6, 12.6]) for (const z of [-30, -78, -126]) lamps.push({ s: T.glowSprite(scene, { color: 0xffd890, size: 7, intensity: 1.6, position: [x, 13.3, z] }), t: 119.9 - z * 0.004 + (x > 0 ? 0.1 : 0) });
    return { W, O, G, U, C, K, S, B, Fe, GW, lamps, Sun };
  },
  update(t, { camera, actions: A }, { W, O, G, U, C, K, S, B, Fe, GW, lamps, Sun }) {
    const g = T0 + t, P = W.post, cut = pick([[0, 'a'], [103.7, 'b'], [105.95, 'c'], [107.65, 'd'], [110.95, 'e'], [114.6, 'f'], [117.75, 'g'], [119.4, 'h'], [123.4, 'i']], g), J = O.joints, idl = A.idle(g, 1.2), next = 'fghi'.includes(cut);
    const down = 1 - smooth((g - 103.5) / 2.5), dark = ramp(g, OUT + 0.02, OUT + 0.3, E.out2 || E.out), blink = g > 118.72 && g < 118.84 ? 0.55 : 1;
    if (cut === 'b') W.L.focus(-2, -14, 58); else if (cut === 'c') W.L.focus(13, 6, 22, { dir: [-14, 26, 22] }); else if (next) W.L.focus(14, 2, 24, { dir: [-13, 18, 24] }); else W.L.focus(4, 2, 26, { dir: [-10, 22, 24] });
    const WALK = { 1: [14.6, -36, 1, 1.6, 0], 4: [-14.6, -6, -1, 2.3, 2], 0: [-16.2, -18, 1, 1.5, 4] };
    W.update(g, { up: next ? 0 : 0.95 * down, homes: next ? 0 : 0.5 * down, look: 'day', look2: next ? 'night' : 'storm', mixK: next ? dark : num([[103.7, 0.62], [106.3, 0.0]], g), dim: next ? mix(blink, 1, dark) : 1, twist: num([[103.7, 0.9], [106.5, 0.4]], g), spin: next ? 0.031 : 0.0004, sun: next ? 0.18 * blink * (1 - ramp(g, OUT, OUT + 0.1)) : 0, dark: next ? dark : 0, bench: [16.6, 7 * (next ? 0 : down), cut === 'c' ? 1.2 : -4.5, 0.3 * down * (next ? 0 : 1), -PI / 2, 0],
      itemFn: (o) => (next || (cut !== 'b' && Math.abs(o.x - 6) < 12 && o.z > -4) || (cut === 'b' && Math.abs(o.x) < 9 && o.z > 22) ? [0, -90, 0, 0, 0, 0, 0.01] : null),
      carFn: (c, i) => (next && i === 1 ? { p: V(5.6, 0, 2 - 11 * (Math.min(g, OUT + 0.5) - 114.6)), r: [0, 0, 0] } : null),
      personFn: (q, i) => { if (cut === 'b' || !WALK[i]) return next || cut === 'b' ? null : null; if (!next) return null; const [x, z0, s, v, ph] = WALK[i], tt = Math.min(g, OUT + 0.2) - 114.6, d = tt * v, look = ramp(g, OUT + 0.3, OUT + 0.8), walk = steps(d + ph); stand(q, g, x, z0 + s * d, s > 0 ? 0 : PI, A.blendPose(walk, { ...A.POSES.alert, head: [-0.5, 0.3, 0] }, look), look > 0.5 ? 'wow' : 'smile'); return true; },
      ground: (q, i) => { const a = g * 0.9 + q.p.ph * 9, look = ramp(g, OUT + 0.3, OUT + 0.9); return { pose: A.addPose(next ? { shoulderR: [-0.5 + Math.sin(a * 2.3) * 0.22, 0, -0.2], elbowR: [-1.1, 0, 0], shoulderL: [-0.1, 0, 0.12], elbowL: [-0.3, 0, 0], head: [-0.5 * look, Math.sin(a * 0.6) * 0.3, 0] } : { shoulderL: [-0.2, 0, 0.3], shoulderR: [-0.2, 0, -0.3], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], head: [0.15, Math.sin(a) * 0.4, 0] }, A.idle(a, 1.3)), expr: look > 0.5 ? 'wow' : 'smile' }; } });
    GW.set(cut === 'b' ? 1 + 230 * clamp((g - 103.7) / 0.9) : 0, cut === 'b' ? 0.75 * (1 - clamp((g - 103.7) / 0.9)) : 0, { x: 0, z: 74, h: 5 });

    // ---- deep in the earth: it beats again ----
    { const sink = clamp((g - 101.5) / 0.95), b = g > BEAT ? F.heartbeat((g - BEAT) / 0.8) : 0, f = g > BEAT ? ((g - BEAT) % 0.8) / 0.46 : -1; K.set(cut === 'a', g, g < BEAT ? 0.14 + 0.08 * sink : 0.4 + 0.5 * b, f); S.group.visible = cut === 'a'; S.group.position.set(0.05 * wob(g, 0.4), K.at.y + 6.5 * (1 - E.out(sink)) + 0.12 * wob(g, 0.5), 0); S.group.rotation.set(0, 0.9 * (1 - E.out(sink)) - 0.15, 0.12 * (1 - sink)); S.set({ glow: g < BEAT ? 0.14 : 0.34 + 0.34 * b, push: g < BEAT ? 0.012 : 0.03 + 0.07 * b, scale: 1 + 0.06 * b }); S.halo.material.opacity *= 0.55; S.light.intensity *= 2.4; S.light.distance = 40; }

    // ---- uncle gets his coffee back ----
    const cof = cut === 'c'; U.root.visible = C.cup.visible = cof || cut === 'b'; C.air.visible = cof; Fe.visible = cof;
    if (U.root.visible) {
      const got = ramp(g, PLOP + 0.05, PLOP + 0.3), uy = cof ? 0 : 9 * down, pose = A.addPose({ shoulderR: [-1.22, 0.42, 0], elbowR: [-1.12, 0, 0], shoulderL: [-0.3 - 0.5 * (1 - got), 0, 0.3 + 0.35 * (1 - got)], elbowL: [-0.7, 0, 0], head: [num([[105.95, -0.38], [106.6, -0.16], [106.95, 0.16], [107.3, 0.1]], g), 0.05, 0], torso: [-0.05 * (1 - got), 0, 0] }, A.idle(g, 1.1)); stand(U, g, UX, UZ, -0.55, pose, got > 0.4 ? 'smile' : 'wow', { y: uy }); W.cs.set(W.extraShadow, UX, UZ, 3.4, uy);
      const hand = personAt(U, 'elbowR', 0, -0.95, 0.5); C.cup.position.copy(hand).add(V(-0.08, -0.25 - 0.1 * kick(g, PLOP, 1, 9) * Math.cos((g - PLOP) * 24), 0.1)); C.cup.rotation.set(0, 0.9, 0); C.inside.visible = g > PLOP - 0.02;
      const u = clamp((g - 105.5) / (PLOP - 105.5)), y = mix(4.1, 0.66, u * u * 0.55 + u * 0.45), after = Math.max(0, g - PLOP); C.air.position.copy(C.cup.position).add(V(0.35 * wob(g, 0.6) * (1 - u), y, 0.2 * wob(g, 0.5) * (1 - u))); C.blob.visible = after <= 0; C.update(g, { wobble: 0.16 * (1 - u) + 0.04, spread: after > 0 ? 0.62 * Math.sin(Math.min(1, after / 0.34) * PI) : 0.9 * (1 - u), stretch: num([[105.95, 1], [106.7, 1.05], [106.95, 1.5]], g) }); C.air.scale.setScalar(0.8 * (after > 0 ? (after < 0.34 ? 1 : 0.001) : 1 - 0.35 * ramp(g, PLOP - 0.12, PLOP)));
      const fu = (g - 105.95) / 1.7; Fe.position.set(15.0 + 0.4 * Math.sin(fu * 7.5), 7.9 - 4.3 * fu + 0.2 * Math.cos(fu * 15), 9.6); Fe.rotation.set(1.0, 0.3, -0.7 * Math.cos(fu * 7.5));
    }

    // ---- Ohm, the girl and the cat ----
    let ox = 3, oz = 5, ory = 0.04, pose = A.POSES.relaxed, ex = 'neutral', gx = 5.75, gz = 5.7, gry = -0.35, gp = {}, gex = 'smile', bl = true, oath = 0; const plop = kick(g, CAT, 1, 6.5);
    if (cut === 'd') {
      const up = num([[107.65, -0.34], [108.3, -0.42], [108.9, -0.5], [109.02, 0.12], [109.35, 0.0], [109.9, 0.02], [110.2, -0.13], [110.6, -0.13], [110.8, 0.02]], g); pose = A.addPose({ ...A.blendPose(A.POSES.alert, A.POSES.relaxed, ramp(g, 109.2, 109.6)), head: [up, 0.08 * ramp(g, 107.8, 108.4) * (1 - ramp(g, 109, 109.2)), 0], hipsY: -0.16 * plop * Math.abs(Math.cos((g - CAT) * 12)) }, idl); ex = g < 108.35 ? 'happy' : g < 109.45 ? 'surprised' : 'neutral';
      const gig = ramp(g, 109.3, 109.6); gp = { shoulderR: [-1.5 - 0.5 * gig, 0, -0.45], elbowR: [-0.5 + 0.2 * gig, 0, 0], shoulderL: [-0.5 - 0.7 * gig, 0, 0.25], elbowL: [-1.0 - 0.7 * gig, 0, 0], head: [num([[107.65, -0.35], [108.95, -0.55], [109.2, -0.3]], g) + 0.05 * gig * Math.sin(g * 17), -0.15, 0], torso: [0.06 * gig * Math.sin(g * 17), 0, 0] }; gex = g < 109.15 ? 'wow' : 'laugh';
    } else if (cut === 'e') {
      const r = ramp(g, 111.3, 111.75), no = ramp(g, 112.85, 113.0) * (1 - ramp(g, 113.55, 113.75)), nod = Math.sin(clamp((g - 113.85) / 0.55) * PI * 2) * 0.13 * (g > 113.85 && g < 114.4 ? 1 : 0); pose = A.addPose(A.blendPose(A.POSES.relaxed, { ...A.POSES.relaxed, torso: [-0.05, 0, 0] }, r), { ...idl, head: [0.02 + nod, 0.05 + 0.2 * no * Math.sin((g - 112.85) * 12.5), 0] }); ex = g < 111.2 ? 'neutral' : 'determined'; gp = { shoulderL: [-0.75, -0.5, 0.1], elbowL: [-1.75, 0, 0], shoulderR: [-0.75, 0.5, -0.1], elbowR: [-1.75, 0, 0], head: [-0.28 + 0.1 * ramp(g, 113.8, 114), -0.45, 0.12 * Math.sin(ramp(g, 112.2, 112.6) * PI / 2)] }; gex = g < 113.7 ? 'neutral' : 'smile'; gx = 5.05; gz = 6.3; oath = r;
    } else if (next) {
      ox = OX; oz = PZ; gz = PZ + 0.5; ory = 0.12; const run = (g - 115.0) * 5.2, arrive = ramp(g, 115.72, 115.95), see = ramp(g, 116.45, 116.7); gx = Math.max(GX, 20.0 - run * 1.05); gry = mix(-PI / 2, -0.32, arrive);
      const stretch = Math.sin(clamp((g - 114.6) / 0.95) * PI); pose = A.addPose(A.blendPose({ ...A.POSES.relaxed }, { ...A.POSES.relaxed, shoulderL: [-2.5, 0, 0.6], shoulderR: [-2.5, 0, -0.6], elbowL: [-0.8, 0, 0], elbowR: [-0.8, 0, 0], torso: [-0.1, 0, 0] }, stretch * 0.9), idl); pose = A.blendPose(pose, A.addPose({ ...A.POSES.alert, torso: [-0.07, 0.1, 0] }, idl), see * (1 - ramp(g, 120.1, 120.6))); if (g > 115.7) { pose.shoulderL = [0.08, 0, 0.14]; pose.elbowL = [-0.22, 0, 0]; }
      const gl = num([[114.6, 0.05], [115.3, 0.1], [115.75, 0.62], [119.45, 0.6], [119.7, 0.58], [120.35, -0.1, E.io]], g), gd = num([[114.6, -0.15], [115.3, 0.0], [115.75, 0.18], [116.6, 0.3], [119.5, 0.28], [120.35, 0.03, E.io]], g); pose.head = [gd + (idl.head?.[0] ?? 0), gl, 0.05 * see]; ex = g < 115.6 ? 'happy' : g < SHOW + 0.1 ? 'thinking' : g < 119.95 ? 'surprised' : g < 123.55 ? 'neutral' : 'neutral'; bl = g < OUT - 0.1 || g > 119.9;
      const hid = 1 - ramp(g, SHOW - 0.12, SHOW + 0.14), hop = Math.max(0, Math.sin((g - SHOW) * 11)) * 0.16 * (g > SHOW + 0.1 && g < SHOW + 0.95 ? 1 : 0); gp = A.blendPose({ ...A.POSES.relaxed, head: [-0.18, -0.2, 0.06 * wob(g, 0.6)], torso: [-0.06, 0, 0] }, steps(run), g > 115 && g < 115.95 ? 1 - arrive : 0); gp.shoulderL = [0.55 * hid - 0.6 * (1 - hid), 0, 0.3]; gp.shoulderR = [0.55 * hid - 0.6 * (1 - hid), 0, -0.3]; gp.elbowL = [-0.7, 0, 0]; gp.elbowR = [-0.7, 0, 0]; gex = g < 119.2 ? (g < SHOW ? 'smile' : 'laugh') : g < 119.9 ? 'puzzled' : 'smile'; if (g > 119.2 && g < 120.0) gp.head = [-0.4, 0.1, 0]; if (g > 120.6) gp.head = [-0.05, num([[120.6, -0.45], [121.2, -0.45], [121.5, 0.02]], g), 0.1 * ramp(g, 121.6, 121.9)]; G.__hop = hop; G.__hid = hid;
      if (cut === 'i') { const pt = ramp(g, 123.48, 123.72); pose = A.blendPose(pose, { ...pose, torso: [0.03, 0.1, 0] }, pt); ex = g < 123.5 ? 'neutral' : 'happy'; gex = 'laugh'; }
    }
    const both = 'defghi'.includes(cut); O.ohm.root.visible = both; G.root.visible = both && !(cut === 'f' && g < 114.95); if (both) O.place(g, ox, oz, ory, pose, ex, { blink: bl }); else W.cs.set(0, 0, -999, 0.01);
    if (G.root.visible) { G.stand(g, gx, gz, gry, A.addPose(gp, A.idle(g + 1.7, 1.2)), gex, { y: next ? G.__hop : 0 }); if (!cof && cut !== 'b') W.cs.set(W.extraShadow, gx, gz, 2.4, next ? G.__hop : 0); }
    if (oath > 0) { reach(J, 'R', V(ox - 2.05, 5.75, oz + 0.75), { pole: [-0.7, -1, 0.1], k: oath }); reach(J, 'L', V(ox + 0.12, 3.75 + 0.03 * Math.sin(g * 2), oz + 1.12), { pole: [1, -0.6, 0], k: oath }); }
    if (cut === 'i') reach(J, 'L', V(OX + 1.62 + 0.05 * wob(g, 0.8), 4.45 - 0.2 * Math.abs(Math.sin((g - 123.6) * 7)) * (g < 124.5 && g > 123.7 ? 1 : 0), PZ + 2.0), { pole: [0.06, -1, -0.1], k: ramp(g, 123.48, 123.72) });

    // the glowing orange ball: behind her back, then "ta-da"
    B.group.visible = next && G.root.visible; if (B.group.visible) {
      const hid = G.__hid, front = G.at('torso', 0, 0.75, 1.5), back = G.at('torso', 0, 0.4, -1.0), lift = 0.12 * wob(g, 0.5); B.group.position.copy(back).lerp(front, 1 - hid).add(V(0, lift * (1 - hid) + 0.55 * Math.sin((1 - hid) * PI), 0)); const p = B.group.position; if (hid < 0.6) { const l = G.at('torso', 0.52, 0.55, 1.42), r = G.at('torso', -0.52, 0.55, 1.42); l.y = r.y = p.y - 0.28; G.reach('L', l, { pole: [0.8, -0.8, -0.4] }); G.reach('R', r, { pole: [-0.8, -0.8, -0.4] }); }
      B.set(g, 0.8 - 0.5 * dark + 0.1 * Math.sin(g * 3.1), 2.2 * (1 - hid) + (13.5 - 4 * ramp(g, 123.45, 123.75)) * dark * (1 + 0.06 * Math.sin(g * 5)), 0.11 + 0.07 * dark + 0.02 * Math.sin(g * 3.1));
    }

    // the cat comes down swinging like a feather, lands on his head and stays there
    const cat = W.cat; cat.group.visible = both; if (both) {
      const sc = 0.82; O.ohm.root.updateMatrixWorld(true); const q = new THREE.Quaternion(), top = O.headAt(CATY, -0.12, -0.05); J.head.getWorldQuaternion(q); const fall = cut === 'd' ? clamp((g - 107.5) / (CAT - 107.5)) : 1, sw = (1 - fall) * Math.sin((g - 107.5) * 4.6);
      if (fall < 1) { cat.group.position.set(top.x + 2.2 * sw, mix(12.2, top.y, fall * 0.8 + 0.2 * fall * fall), top.z + 0.5 * (1 - fall)); cat.group.rotation.set(0.15 * (1 - fall), 0.12, -0.45 * Math.cos((g - 107.5) * 4.6) * (1 - fall), 'YXZ'); cat.group.scale.setScalar(sc); }
      else { cat.group.position.copy(top); cat.group.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.02, 0.1, 0.03 * Math.sin(g * 1.3)))); const sq = cut === 'd' ? 0.3 * plop * Math.cos((g - CAT) * 15) : 0; cat.group.scale.set(sc * (1 + 0.5 * sq), sc * (1 - sq), sc * (1 + 0.5 * sq)); }
      cat.update(g, { snore: 1 });
    }
    lamps.forEach((l) => { const k = next ? ramp(g, l.t, l.t + 0.08) * (g < l.t + 0.3 ? 0.6 + 0.4 * Math.sin((g - l.t) * 90) : 1) : 0; l.s.visible = k > 0.01; l.s.material.opacity = Math.max(0, k) * 0.9; });
    P.flash(cut === 'a' ? 0.12 * kick(g, BEAT, 1, 8) : cut === 'b' ? 0.5 * kick(g, 103.7, 1, 5) : 0, [1, 0.82, 0.45]); P.shockFrom(S.group.position, cut === 'a' && g > BEAT ? (g - BEAT) * 1.5 : 0, cut === 'a' && g > BEAT && g < BEAT + 0.55 ? 0.02 * (1 - (g - BEAT) / 0.55) : 0);
    if (next) P.u.exposure.value *= 1 + 0.2 * dark; if (cut === 'g') { P.u.exposure.value *= mix(0.84, 1, dark); P.u.contrast.value += 0.1 * (1 - dark); }

    // ---- camera ----
    if (cut === 'a') { const y = K.at.y, z = 0.35 * kick(g, BEAT, 1, 5); rig(camera, [[101.5, { p: [3.2, y - 2.6, 12.4], l: [0.2, y + 2.4, 0], f: 52, r: 0.05 }], [102.5, { p: [1.2, y - 0.9, 10.2], l: [0, y + 0.35, 0], f: 50, r: 0.01 }], [103.7, { p: [0.6, y - 0.4, 9.2], l: [0, y + 0.1, 0], f: 50, r: -0.02 }]], g, { shake: kick(g, BEAT, 0.16, 6) + kick(g, BEAT + 0.8, 0.1, 8) }); camera.position.z += z; camera.updateMatrixWorld(true); P.dof(dist(camera, [0, y, 0]), 0.35, 7, 0.35); }
    if (cut === 'b') { rig(camera, [[103.7, { p: [7.5, 31, 47], l: [-1.5, 15, -22], f: 54, r: 0.04 }], [105.95, { p: [6.0, 7.5, 42], l: [-0.5, 5.2, -20], f: 52, r: 0 }]], g); P.dof(50, 0, 6); }
    if (cut === 'c') { rig(camera, [[105.95, { p: [9.6, 4.7, 16.8], l: [14.5, 6.0, 7.4], f: 36, r: 0.02 }], [106.95, { p: [10.0, 4.8, 15.9], l: [14.6, 4.9, 7.4], f: 33, r: 0 }], [107.65, { p: [10.2, 4.85, 15.6], l: [14.6, 4.8, 7.4], f: 32, r: 0 }]], g); P.dof(dist(camera, [UX - 0.8, 4.6, UZ + 1]), 0.7, 8, 0.1); }
    if (cut === 'd') { rig(camera, [[107.65, { p: [4.6, 3.7, 20.2], l: [4.1, 5.0, 5], f: 38, r: 0.015 }], [109.0, { p: [4.3, 4.1, 18.6], l: [4.05, 4.75, 5], f: 37, r: 0 }], [110.95, { p: [4.1, 4.5, 16.4], l: [3.95, 4.9, 5], f: 35, r: -0.01 }]], g, { shake: kick(g, CAT, 0.05, 8) }); P.dof(dist(camera, [3.4, 5, 5.4]), 0.5, 7, 0.22); }
    if (cut === 'e') { rig(camera, [[110.95, { p: [1.9, 4.8, 16.6], l: [2.45, 4.6, 5], f: 42, r: -0.015 }], [114.6, { p: [2.1, 5.0, 15.0], l: [2.4, 4.8, 5], f: 40.5, r: 0.01 }]], g); P.dof(dist(camera, [3.2, 5, 5.6]), 0.55, 8, 0.18); }
    if (cut === 'f') { rig(camera, [[114.6, { p: [12.4, 3.1, 17.2], l: [14.2, 5.4, 3], f: 44, r: 0.01 }], [116.2, { p: [13.4, 3.2, 16.2], l: [14.5, 4.3, 3.4], f: 46, r: 0 }], [117.75, { p: [13.9, 3.1, 15.2], l: [14.55, 3.85, 3.6], f: 45, r: 0 }]], g); P.dof(dist(camera, [14.4, 4, 4.6]), 0.45, 7, 0.25); }
    if (cut === 'g') { rig(camera, [[117.75, { p: [14.3, 1.45, 14.6], l: [14.5, 4.75, 4], f: 54, r: 0.015 }], [119.4, { p: [14.35, 1.4, 13.9], l: [14.5, 4.8, 4], f: 53, r: -0.01 }]], g); P.dof(dist(camera, [14.4, 4, 4.6]), 0.3, 7, 0.5); }
    if (cut === 'h') { rig(camera, [[119.4, { p: [14.6, 3.7, 15.6], l: [14.45, 3.65, 4], f: 46, r: 0.01 }], [123.4, { p: [14.4, 3.8, 14.3], l: [14.5, 3.7, 4], f: 44, r: 0 }, E.lin]], g); P.dof(dist(camera, [14.4, 4, 4.8]), 0.45, 7, 0.25); }
    if (cut === 'i') { rig(camera, [[123.4, { p: [16.4, 3.1, 13.6], l: [14.35, 3.75, 4], f: 45, r: 0.02 }], [125.4, { p: [15.8, 3.3, 12.8], l: [14.3, 3.8, 4], f: 44, r: 0 }, E.lin]], g); P.dof(dist(camera, [13.8, 4.6, 5]), 0.45, 7, 0.25); }
    camera.updateMatrixWorld(true); Sun.set(next, g, blink * (1 - ramp(g, OUT, OUT + 0.12)), camera);
  } };
const CATY = 1.62;
