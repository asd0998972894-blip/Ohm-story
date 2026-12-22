// Scene 3 (everybody fails) and scene 4 (Ohm's gentle pull)
import { A, V, W, P, lerp, clamp01, ease, bump, add, POSE, AUD, hillY, SWORD, THREE } from './kit.js';
import { ROAD, road, pullOut, crownOn } from './scene12.js';

const NIGHT_PATH = [[20.4, 30], [6.0, 29.6]];
const onlook = (k, who, after, tr) => who.forEach(([v, x, z, ry], i) => { const on = k.T > tr + i * 0.09; k.c.put(v, x, z, { hill: true, ry, pose: on ? (after === 'laugh' ? (i % 2 ? POSE.laughBend : POSE.laughPoint) : 'shocked') : i % 2 ? 'armsCrossed' : 'relaxed', expr: on ? after : 'happy', t: k.T }); if (on && after === 'laugh') v.joints.torso.rotation.x += Math.sin(k.T * 17 + i) * 0.07; });

export const S3 = [
  // the knight: heave, heave, slip
  ['3a', 22.0, 24.2, (k) => {
    const { c, w, fx, T, t } = k; k.light('day'); k.face = 0.45; w.shadow(0, 0, 15); const slip = 23.42, f = P(T, slip, slip + 0.34, ease.in), h = 0.5 - 0.5 * Math.cos((T - 22.1) * 7.2), wob = T < slip ? Math.sin(T * 50) * 0.01 * h : 0; w.sword.inHill(0, wob);
    if (T < slip) { k.puller(c.knight, h, { x: 1.1, z: -1.1, wob }); fx.spark(22.1 + Math.floor((T - 22.1) / 0.87) * 0.87 + 0.3, 1.2, 15.2, 0, { n: 7, r: 2.2, life: 0.5, size: 0.3, color: 0x9fdcff, grav: 12 }); }
    else { c.put(c.knight, lerp(1.1, 3.0, f), lerp(-1.1, -2.6, f), { hill: true, pose: A.blendPose(POSE.STRETCH, { ...A.POSES.sitGround, shoulderL: [0.5, 0, 0.5], shoulderR: [0.5, 0, -0.5], head: [-0.1 + 0.12 * Math.sin(T * 9), 0, 0] }, f), expr: f < 1 ? 'surprised' : 'sad', t: T, idle: 0 }); fx.dust(slip + 0.32, 3.0, 9.4, -2.6, { n: 14, r: 3.2, life: 0.8 }); fx.star(23.75, 1.45, 13.2, 0.4, { size: 2.4, life: 0.45 }); }
    onlook(k, [[c.by.lady, -3.4, -6.2, 0.4], [c.by.teen, 5.3, -5.8, -0.6]], 'laugh', slip + 0.3);
    k.cam([[0, [-3.4, 10.5, 15.5], [0.6, 12.4, 0], 40], [1.4, [-1.6, 10.8, 13.2], [0.8, 12.3, 0], 39], [2.2, [0.6, 11.8, 14.6], [1.7, 11.6, -1], 39]], { shake: 0.05 * h + 0.18 * bump(T, slip + 0.3, 0.3) }); k.dof(V(0.8, 12, 0), 0.0008);
  }],
  // the strongman: flex, grip ... rip!
  ['3b', 24.2, 27.55, (k) => {
    const { c, w, fx, T } = k; k.light('day'); w.shadow(0, 0, 15); const rip = 26.98, s = c.strong, gr = P(T, 25.0, 25.35), h = 0.5 - 0.5 * Math.cos((T - 25.35) * 7.5), hard = P(T, 26.2, rip), wob = gr >= 1 && T < rip ? Math.sin(T * 55) * (0.008 + 0.014 * hard) : 0; w.sword.inHill(0, wob);
    if (T < 25.0) { const q = 0.5 + 0.5 * Math.sin(T * 8); c.put(s, 1.2, -1.2, { hill: true, pose: add(POSE.flex, { elbowL: [-0.25 * q, 0, 0], elbowR: [-0.25 * (1 - q), 0, 0], torso: [0, 0.18 * Math.sin(T * 4), 0] }), expr: 'smug', t: T, idle: 0 }); }
    else if (T < rip) { k.puller(s, lerp(0.1, lerp(h, 0.55 + 0.1 * Math.sin(T * 40), hard), gr), { x: 1.2, z: -1.2, wob }); fx.spark(25.6 + Math.floor((T - 25.6) / 0.5) * 0.5, 1.2, 15.4, 0, { n: 8, r: 2.6, life: 0.5, size: 0.34, color: 0x9fdcff, grav: 12, seed: 8 }); }
    else { const u = T - rip; s.rip(true); c.put(s, lerp(1.2, 3.1, P(u, 0.1, 0.5)), -1.2, { hill: true, pose: add(A.blendPose(POSE.STRETCH, { ...POSE.cover, torso: [0.16, 0, 0], head: [-0.12, 0, 0] }, P(u, 0.12, 0.3)), { hipL: [Math.sin(u * 40) * 0.12, 0, 0], hipR: [-Math.sin(u * 40) * 0.12, 0, 0] }), expr: u < 0.4 ? 'surprised' : 'scared', t: T, idle: 0 }); s.joints.head.rotation.y = u > 0.3 ? Math.sin(u * 14) * 0.5 : 0; fx.confetti(rip, 1.2, 11.2, -0.5, { n: 26, r: 5, up: 3.4, life: 1.6, tint: 0x3a5ab0, fall: 6 }); fx.star(rip, 1.2, 11.8, 0.8, { size: 3.6, life: 0.2 }); }
    onlook(k, [[c.knight, -3.5, -6.0, 0.4], [c.by.redhair, 5.4, -6.2, -0.6]], 'laugh', rip + 0.12);
    k.cam([[0, [2.2, 10.6, 16.5], [1.0, 12.8, 0], 40], [0.8, [1.6, 10.8, 15.2], [0.9, 12.7, 0], 40], [2.72, [0.4, 11.0, 13.2], [0.8, 12.4, 0], 40], [2.9, [1.6, 11.6, 13.4], [2.0, 12.2, -1], 36, ease.out], [3.35, [2.0, 11.6, 12.4], [2.3, 12.2, -1], 36]], { shake: 0.04 + 0.07 * hard * (T < rip) + 0.2 * bump(T, rip, 0.25) }); k.dof(V(0.9, 12, 0), 0.0008);
  }],
  // the wizard: the spell comes straight back
  ['3c', 27.55, 30.42, (k) => {
    const { c, w, fx, T, t } = k; k.light('day'); w.shadow(-1, 0, 16); w.sword.inHill(0); const hit = 28.72, back = 28.98, fire = 29.08, burnt = 29.98, z = c.wizard, ch = P(T, 27.6, 28.45), x = -4.3, y = hillY(x, 0.4);
    const cast = { torso: [0.12, 0, 0], shoulderR: [-1.0 - 0.15 * Math.sin(T * 12) * ch, 0, 0.1], elbowR: [-0.45, 0, 0], shoulderL: [-1.35, 0, 0.7], elbowL: [-0.5, 0, 0], hipL: [-0.4, 0, 0.12], kneeL: [0.4, 0, 0], hipR: [0.3, 0, -0.12], hipsY: -0.12 };
    const pose = T < 27.95 ? A.blendPose({ shoulderR: [-2.2, 0, -0.3], elbowR: [-0.4, 0, 0], shoulderL: [-0.8, 0, 0.9], elbowL: [-0.6, 0, 0] }, cast, P(T, 27.7, 27.95)) : T < fire ? cast : T < burnt ? { ...POSE.panic, shoulderL: [-2.6 + Math.sin(T * 22) * 0.3, 0, 0.35], shoulderR: [-1.0, 0, -0.9], head: [-0.35, Math.sin(T * 16) * 0.3, 0] } : { torso: [0.1, 0, 0], head: [0.1, 0, 0], shoulderL: [0.05, 0, 0.1], shoulderR: [-0.3, 0, -0.15], elbowR: [-0.6, 0, 0] };
    c.put(z, x + (T > fire && T < burnt ? Math.sin(T * 9) * 0.35 : 0), 0.4, { hill: true, ry: T < fire ? 1.25 : lerp(1.25, 0.35, P(T, fire, fire + 0.3)), pose, expr: T < 28.2 ? 'smug' : T < fire ? 'angry' : T < fire + 0.25 ? 'surprised' : T < burnt ? 'scared' : 'neutral', t: T, idle: T > burnt ? 1 : 0 });
    if (T > burnt) z.burn(true); c.staff(T < fire ? lerp(-0.1, 0.55, ch) : 0.1); const o = c.orb(), gem = V(0.95, 13.1, 0.2), hat = V(); z.root.updateMatrixWorld(true); z.bits.hatTip.getWorldPosition(hat);
    fx.glow(o.x, o.y, o.z, 2 + 4 * ch * (T < hit), 0.8, 0x5ae0ff); if (T > 27.75 && T < hit) fx.motes(o.x, o.y - 1.5, o.z, { n: 26, area: 5, h: 4, color: 0x7fe6ff, rise: 3, size: 0.35 });
    if (T > 28.42 && T < back) fx.beam(o, o.clone().lerp(gem, P(T, 28.42, hit, ease.linear)), 0.32, 0x5ae0ff, 1); if (T > hit && T < fire + 0.08) { fx.beam(gem, gem.clone().lerp(hat, P(T, hit + 0.06, back, ease.linear)), 0.36, 0xffa03a, 1); fx.glow(gem.x, gem.y, gem.z + 0.4, 7, 1, 0xbfefff); } fx.star(hit, gem.x, gem.y, gem.z + 0.6, { size: 4.4, life: 0.3 });
    if (T > fire) { const f = P(T, fire, fire + 0.2, ease.back) * (1 - P(T, burnt - 0.1, burnt)); fx.fire(hat.x, hat.y - 1.0, hat.z + 0.1, 1.55 * f); fx.fire(hat.x + 0.5, hat.y - 2.3, hat.z + 0.75, 0.95 * f); fx.glow(hat.x, hat.y - 0.4, hat.z + 0.5, 7 * f, 0.3 * f, 0xff8a2a); fx.spark(fire, hat.x, hat.y - 0.5, hat.z, { n: 22, r: 4, up: 4, life: 0.8, color: 0xffa03a }); }
    if (T > burnt) { fx.dust(burnt, hat.x, y + 6.6, 0.4, { n: 16, r: 2.6, up: 2.4, life: 1.0, size: 1.9, color: 0x4a4248, a: 0.7 }); for (let q = 0; q < 3; q++) fx.dust(burnt + 0.12 * q, x, y + 7.2, 0.4, { n: 4, r: 0.8, up: 3, life: 0.9, size: 1.1, color: 0x6a6268, a: 0.5, seed: q + 5 }); }
    k.cam([[0, [2.6, 11.0, 20.5], [-1.2, 13.2, 0], 40], [1.35, [1.6, 11.2, 19.5], [-1.3, 13.4, 0], 40], [1.75, [-2.4, 11.4, 15.8], [-3.6, 13.4, 0], 39, ease.out], [2.87, [-3.3, 11.8, 13.2], [-4.1, 13.0, 0], 38]], { shake: 0.12 * bump(T, hit, 0.5) + 0.06 * (T > fire && T < burnt) }); k.dof(V(T < 28.9 ? -1.5 : -4, 13, 0.4), 0.0007);
  }],
  // the whole town and one rope
  ['3d1', 30.42, 32.05, (k) => { tug(k, 0); const [x, z] = road(57, 7.5), [x1, z1] = road(53, 5.5); k.cam([[0, [x, 10.5, z], [ROAD.x * 25, 6.0, ROAD.z * 25], 44], [1.63, [x1, 8.2, z1], [ROAD.x * 24, 6.2, ROAD.z * 24], 43]], { shake: 0.03 }); }],
  ['3d2', 32.05, 33.55, (k) => { tug(k, 0); const [x, z] = road(62, -7.5), [x1, z1] = road(59.5, -6.6), [lx, lz] = road(43, 0.2); k.cam([[0, [x, 5.6, z], [lx, 4.3, lz], 36], [1.5, [x1, 4.8, z1], [lx, 4.2, lz], 35]], { shake: 0.05, e: ease.linear }); }],
  // the rope frays ... and snaps
  ['3e1', 33.55, 34.84, (k) => {
    const { fx, w, T, t } = k; k.light('day'); w.shadow(...road(18), 12); w.sword.inHill(0, Math.sin(T * 60) * 0.012); const q = ropeAt(17.5), a = ropeAt(8), b = ropeAt(30), j = () => V(0, Math.sin(T * 70) * 0.03, 0), gap = 0.12 + 0.16 * P(t, 0.3, 1.25, ease.in), dir = b.clone().sub(a).normalize();
    fx.rope([a, q.clone().addScaledVector(dir, -gap).add(j())], 0.3); fx.rope([q.clone().addScaledVector(dir, gap).add(j()), b], 0.3); const n = 5 - Math.floor(P(t, 0.25, 1.2, ease.linear) * 3.99), pull = P(t, 0.2, 1.25), up = V(0, 1, 0), side = dir.clone().cross(up).normalize(), rad = (g) => up.clone().multiplyScalar(Math.sin(g)).addScaledVector(side, Math.cos(g)), cv = [];
    for (let i = 0; i < 44; i++) { const e = i % 2 ? 1 : -1, g = i * 2.4 + 0.3 * Math.sin(T * 23 + i), R = rad(g), h = 0.28 + 0.34 * ((i * 7) % 11) / 11, sp = (0.12 + 0.3 * ((i * 5) % 7) / 7) * (0.5 + 0.8 * pull), s0 = q.clone().addScaledVector(dir, e * (gap + 0.03)).addScaledVector(R, 0.12 + 0.12 * ((i * 3) % 5) / 5), pt = (u) => s0.clone().addScaledVector(dir, -e * h * u).addScaledVector(R, sp * u * u).add(V(0, -0.1 * u * u, 0)); cv.push([[pt(-0.4), pt(0.25), pt(0.6), pt(1)], 0.014 + 0.008 * (i % 3)]); }
    for (let i = 0; i < n; i++) { const pts = []; for (let j = 0; j <= 6; j++) { const u = j / 6, R = rad(i * 1.257 + u * 2.6); pts.push(q.clone().addScaledVector(dir, lerp(-gap - 0.15, gap + 0.15, u)).addScaledVector(R, 0.17 - 0.07 * Math.sin(u * Math.PI) * pull)); } cv.push([pts, 0.07 - 0.02 * pull]); } fx.fibres(cv);
    for (let i = 0; i < 4; i++) fx.spark(33.8 + i * 0.28, q.x, q.y + 0.2, q.z, { n: 9, r: 1.6, life: 0.4, size: 0.22, color: 0xffe0a0, seed: 20 + i });
    const s = V(ROAD.z, 0, -ROAD.x); k.cam([[0, [q.x + s.x * 6.2 + 0.6, q.y + 0.6, q.z + s.z * 6.2], [q.x, q.y, q.z], 34], [1.29, [q.x + s.x * 4.2, q.y + 0.3, q.z + s.z * 4.2], [q.x, q.y, q.z], 32]], { shake: 0.05 + 0.05 * P(t, 0.4, 1.2) }); k.dof(q, 0.003);
  }],
  ['3e2', 34.84, 36.85, (k) => {
    const { c, fx, w, T, t } = k; k.light('day'); w.shadow(...road(32), 24); w.sword.inHill(0, Math.sin(t * 40) * 0.05 * Math.exp(-t * 4)); w.sign.visible = false;
    // the loose rope whips back to the hill
    const r = P(t, 0, 0.5, ease.out), pts = Array.from({ length: 7 }, (_, i) => { const d = 1.2 + i * lerp(2.8, 1.7, r), p = ropeAt(d), a = Math.sin(t * 14 - i * 0.9) * i * 0.35 * Math.exp(-t * 1.6); return V(p.x + ROAD.z * a, Math.max(hillY(p.x, p.z) + 0.2, p.y - i * i * 0.2 * r + a * 0.4), p.z - ROAD.x * a); }); fx.rope(pts); fx.spark(34.84, ...ropeAt(17.5).toArray(), { n: 26, r: 6, life: 0.6, size: 0.5, color: 0xffe0a0 });
    fx.star(34.84, ...ropeAt(17.5).toArray(), { size: 9, life: 0.3 });
    c.all.forEach((v, i) => { const [d0, s0] = PULL[i], side = Math.sign(s0), dir = (i * 2.4) % 6.283, far = 3.6 + (i * 5 % 4) * 1.5, go = P(t, 0.02 + (i % 5) * 0.05, 1.55 + (i % 3) * 0.12, ease.out), hop = Math.abs(Math.sin(go * Math.PI * 2.5)) * (1 - go) * 3.2; const [x0, z0] = road(d0, s0), hx = Math.sin(0.39 + side * (0.5 + (i % 4) * 0.5)), hz = Math.cos(0.39 + side * (0.5 + (i % 4) * 0.5)); const x = x0 + hx * far * go, z = z0 + hz * far * go, ry = Math.atan2(hx, hz); void dir;
      const turns = (1 + (i % 2)) * Math.PI * 2, end = P(t, 1.5, 1.8); if (go < 0.995) c.roll(v, x, 1.9 * v.root.scale.y + hop, z, ry, go * turns, i % 3 ? 'surprised' : 'scared'); else c.put(v, x, z, { ry, pose: { ...A.POSES.sitGround, head: [0.1, Math.sin(T * 6 + i) * 0.4, Math.sin(T * 5 + i) * 0.2] }, expr: i % 2 ? 'sad' : 'surprised', t: T, idle: 0.5 }); void end;
      fx.dust(34.9 + (i % 5) * 0.1, x0 + hx * 2, 0.3, z0 + hz * 2, { n: 5, r: 2.2, life: 0.9, size: 2, a: 0.45, seed: i }); fx.dust(35.6 + (i % 4) * 0.12, x0 + hx * far * 0.8, 0.3, z0 + hz * far * 0.8, { n: 5, r: 2.4, life: 0.9, size: 2, a: 0.4, seed: i + 30 }); });
    const [x, z] = road(68, 2), [x1, z1] = road(64, -5); k.cam([[0, [x, 20, z], [ROAD.x * 33, 2.6, ROAD.z * 33], 48], [2.0, [x1, 26, z1], [ROAD.x * 34.5, 1.0, ROAD.z * 34.5], 48]], { shake: 0.4 * Math.exp(-t * 4), e: ease.out });
  }],
  // night: the hill is snoring
  ['3f1', 36.85, 38.9, (k) => { const { w, t, T } = k; k.light('sunset', 'night', P(t, 0.0, 1.3)); w.shadow(0, 0, 50); w.sword.inHill(0); const b = snore(T); w.hill.update(-9, { breathe: b * 1.2, t: T }); zzz(k, 38.2); k.cam([[0, [-34, 25, 92], [0, 26, -40], 44], [2.05, [-18, 15, 70], [0, 15, -20], 42]]); }],
  ['3f2', 38.9, 41.62, (k) => {
    const { c, w, t, T, fx } = k; k.light('night'); w.shadow(4, 10, 26); const b = snore(T); w.sword.inHill(0); w.hill.update(-9, { breathe: 0.5 + b * 2.2, t: T }); w.sword.group.position.y += b * 0.32; zzz(k, 38.9); k.face = 0.55;
    // a night watchman hears it, stops, looks at the hill ... then at us
    const v = c.knight, stop = 39.9; c.go(v, T, NIGHT_PATH, { t0: stop - 14.4 / 4.2, speed: 4.2, expr: 'neutral', after: 'alert', afterExpr: T > 40.75 ? 'scared' : 'surprised', afterRy: T < 40.7 ? lerp(-1.6, -2.9, P(T, stop, stop + 0.3)) : lerp(-2.9, 0.12, P(T, 40.7, 40.95)) }); if (T > 40.9) { v.root.position.x += Math.sin(T * 60) * 0.045; v.joints.kneeL.rotation.x += 0.2 + 0.15 * Math.sin(T * 50); v.joints.kneeR.rotation.x += 0.2 - 0.15 * Math.sin(T * 50); }
    fx.motes(0, 0.5, 20, { n: 26, area: 40, h: 12, color: 0xc8ffb0, size: 0.35, rise: 0.4 });
    k.cam([[0, [11.5, 4.6, 52], [4.6, 7.6, 8], 40], [2.7, [8.6, 5.0, 47.5], [5.0, 7.4, 8], 39]], { e: ease.linear });
  }],
];
// spots along the rope: [distance from the hill centre, side]
export const PULL = Array.from({ length: 16 }, (_, i) => [21.5 + i * 1.95, (i % 2 ? 1 : -1) * (1.25 + (i * 7 % 3) * 0.12)]);
export function ropeAt(d) { const a = V(1.15, 12.35, 0.15), end = V(ROAD.x * 24, 3.55, ROAD.z * 24), k = d / 24; return k <= 1 ? a.clone().lerp(end, k) : V(ROAD.x * d, 3.55, ROAD.z * d); }
export function tug(k, loose = 0) {
  const { c, w, fx, T } = k; k.light('day'); w.shadow(...road(28), 27); const beat = (T - 30.5) * 1.55, h = Math.sin(beat * Math.PI * 2), pull = Math.max(0, h); w.sword.inHill(0, 0.012 * h + Math.sin(T * 50) * 0.004); w.sign.visible = false; void loose;
  const pts = [V(0.95, 12.6, 0.4)]; for (const d of [1.5, 8, 16, 24, 32, 40, 52.5]) { const q = ropeAt(d); q.y += (d > 2 && d < 24 ? Math.sin(T * 9) * 0.05 : 0); pts.push(q); } fx.rope(pts);
  c.all.forEach((v, i) => { const [d, s] = PULL[i], hh = Math.max(0, Math.sin((beat - i * 0.012) * Math.PI * 2)), sc = v.root.scale.y, [x, z] = road(d + 0.35 * hh, s), side = s > 0 ? 'L' : 'R', other = s > 0 ? 'R' : 'L';
    c.put(v, x, z, { ry: 0.39, pose: { torso: [0.32 + 0.24 * hh, 0, 0], head: [-0.22, 0, 0], hipL: [-0.75 + 0.2 * hh, 0, 0.14], kneeL: [0.7, 0, 0], hipR: [0.35 + 0.15 * hh, 0, -0.14], kneeR: [0.35, 0, 0], footL: [0.05, 0, 0], footR: [-0.3, 0, 0], hipsY: -0.24 - 0.1 * hh }, expr: 'strain', t: T, idle: 0 }); void side; void other;
    const y = 3.55 * 1, a = ropeAt(d + 1.15 * sc), b = ropeAt(d + 0.2); a.y = b.y = y; c.reach(v, 'L', a.x * ROAD.z - a.z * ROAD.x < 1e9 ? (s > 0 ? b : a) : a); c.reach(v, 'R', s > 0 ? a : b); if (i % 3 === 0) fx.spark(30.6 + Math.floor(beat) / 1.55 + (i % 4) * 0.05, x, 6.2 * sc, z, { n: 5, r: 1.8, life: 0.5, size: 0.3, color: 0x9fdcff, grav: 12, seed: i }); });
  for (const i of [1, 5, 9, 13]) { const [x, z] = road(PULL[i][0], PULL[i][1]); fx.dust(30.5 + Math.floor(beat) / 1.55 + 0.1, x, 0.2, z, { n: 5, r: 1.8, life: 0.6, size: 1.5, a: 0.35, seed: i }); }
}
export const snore = (T) => 0.5 - 0.5 * Math.cos((T - 37.6) * 2.95);
export function zzz(k, t0, x = 9.0, y = 9.0, z = 14) { for (let i = 0; i < 6; i++) { const u = (k.T - t0 - i * 0.52); if (u < 0) continue; const q = u / 2.4; if (q >= 1) continue; k.fx.text(i % 2 ? 'Z' : 'z', x + q * 4.5 + Math.sin(u * 3 + i) * 0.6, y + q * 9, z, 2.6 + q * 3.4, { o: Math.min(1, u * 5) * (1 - q ** 3), color: '#cfe4ff', stroke: '#26305e', rot: Math.sin(u * 2 + i) * 0.25 }); } }

const laughs = (k, n = 16) => k.crowd(n, (v, i) => { const b = i % 3 === 1, s = Math.sin(k.T * 16 + i * 2); return { pose: add(b ? POSE.laughBend : i % 3 ? POSE.laughPoint : { ...A.POSES.relaxed, shoulderL: [-0.5, 0, -0.3], elbowL: [-1.4, 0, 0], shoulderR: [-0.5, 0, 0.3], elbowR: [-1.4, 0, 0], torso: [-0.18, 0, 0], head: [-0.3, 0, 0] }, { torso: [s * 0.07, 0, 0], head: [-s * 0.05, 0, 0] }), expr: 'laugh', idle: 0.3 }; });
const toSword = (k, o = {}) => { k.c.put(k.c.ohm, o.x ?? -1.9, o.z ?? 1.5, { hill: true, ry: o.ry ?? 1.15, pose: o.pose ?? 'relaxed', expr: o.expr ?? 'thinking', t: k.T, idle: o.idle ?? 1 }); };

export const S4 = [
  ['4a1', 41.62, 43.2, (k) => {
    const { c, w, t, T } = k; k.light('day'); w.shadow(-3, 14, 30); w.sword.inHill(0); k.crowd(16, (v, i) => ({ pose: i % 3 ? 'armsCrossed' : 'relaxed', expr: i % 2 ? 'smug' : 'happy', ry: Math.atan2(-6 - AUD[i][0], 8 - AUD[i][1]) }));
    c.go(c.ohm, t, [[-8.6, 15.4], [-4.4, 6.0], [-2.6, 3.0]], { t0: -0.6, speed: 4.7, hill: true, expr: 'neutral' });
    k.cam([[0, [-1.2, 13.6, -4.6], [-6.2, 8.4, 12], 42], [1.58, [-0.4, 13.8, -5.4], [-4.6, 9.8, 10], 42]], { e: ease.linear }); k.dof(16, 0.0005);
  }],
  ['4a2', 43.2, 44.75, (k) => { const { w, t } = k; k.light('day'); w.shadow(0, 32, 22); w.sign.visible = false; laughs(k); k.cam([[0, [-5.5, 4.4, 14.5], [-3.4, 3.7, 30], 46], [1.55, [4.2, 4.6, 14.0], [2.2, 3.8, 30], 44]], { e: ease.linear, shake: 0.03 }); void t; }],
  // "want to be king?" - "no, no"
  ['4b1', 44.75, 46.6, (k) => {
    const { c, w, T, t } = k; k.light('day'); w.shadow(1, 1, 14); w.sword.inHill(0); const n = c.by.noble; c.put(n, 3.6, 4.4, { hill: true, ry: -1.25, pose: { torso: [0.15, 0, 0], shoulderL: [-1.05, 0, -0.1], elbowL: [-0.7, 0, 0], shoulderR: [-1.05, 0, 0.1], elbowR: [-0.7, 0, 0], head: [0.05, 0, 0] }, expr: 'happy', t: T }); crownOn(k, n, true); w.crown.group.position.y += 0.12 * Math.abs(Math.sin(t * 6));
    const sw = Math.sin(t * 13); toSword(k, { x: -2.2, z: 4.2, ry: 1.0, pose: add({ ...POSE.no, shoulderL: [-0.62, 0, 0.35], elbowL: [-0.95, 0, 0], shoulderR: [-0.62, 0, -0.3], elbowR: [-0.95, 0, 0] }, { shoulderL: [0, 0, 0.3 * sw], shoulderR: [0, 0, 0.3 * sw], head: [0, 0.38 * sw, 0], torso: [-0.08, 0, 0] }), expr: 'neutral', idle: 0 });
    k.cam([[0, [2.2, 12.2, 26.5], [0.6, 12.3, 3], 38], [1.85, [0.4, 12.2, 24.0], [0.5, 12.3, 3], 38]], { e: ease.out }); k.dof(V(0, 12, 4.3), 0.0008);
  }],
  // just curious
  ['4b2', 46.6, 47.88, (k) => {
    const { c, w, t, T } = k; k.light('day'); w.shadow(0, 0, 10); w.sword.inHill(0); const lean = P(t, 0.1, 0.9); toSword(k, { x: -2.35, z: 1.2, ry: 1.15, pose: add(A.POSES.crouch, { head: [0.42, 0.1 * Math.sin(t * 4), 0.34 * lean], torso: [0.1 * lean, 0, 0], shoulderR: [0.1, 0, -0.1], elbowR: [-0.7, 0, 0] }), expr: 'thinking' });
    k.cam([[0, [6.2, 12.0, 12.4], [-0.75, 11.9, 0.4], 39], [1.28, [4.4, 11.5, 11.4], [-0.85, 11.9, 0.5], 38]]); k.dof(V(-1.6, 11.5, 1), 0.0016);
  }],
  ['4c1', 47.88, 49.45, (k) => {
    const { c, w, t } = k; k.light('day'); w.shadow(0, 0, 9); w.sword.inHill(0); const q = P(t, 0.35, 1.2); toSword(k, { x: -0.55, z: -2.5, ry: 0.16, pose: add(A.POSES.crouch, { torso: [-0.12, 0, 0], head: [0.2, 0.12, -0.44 * q], shoulderR: [-0.5, 0, 0], elbowR: [-1.6, 0, 0] }), expr: q > 0.7 ? 'surprised' : 'thinking', idle: 0.5 });
    k.cam([[0, [0.2, 11.7, 8.6], [0.2, 11.9, -1], 34], [1.57, [0.3, 11.8, 7.2], [0.3, 12.0, -1], 33]]); k.dof(V(-0.4, 12, -1.6), 0.0012);
  }],
  // it leans!
  ['4c2', 49.45, 50.92, (k) => {
    const { w, fx, t, T } = k; k.light('day'); w.shadow(0, 0, 9); w.sword.inHill(0); const tilt = W('s04c', 7), a = P(t, 0.1, 0.5), b = P(T, tilt - 0.35, tilt), g = fx.guide; g.visible = true; g.position.set(-0.15, 9.5, 1.0); g.scale.setScalar(1); fx.dash.v.forEach((m, i) => { m.visible = a * 9 > i; }); fx.dash.t.forEach((m, i) => { m.visible = b * 9 > i; }); fx.arc.visible = b > 0.9;
    fx.star(tilt, 1.9, 13.6, 1.4, { size: 3.4, life: 0.5 });
    k.cam([[0, [0.4, 11.6, 14.8], [0.9, 12.4, 0], 38], [1.47, [0.8, 11.9, 12.8], [1.1, 12.3, 0], 37]], { roll: -0.12 * P(T, tilt - 0.1, tilt + 0.25, ease.back) }); k.dof(V(0.8, 12, 0), 0.0012);
  }],
  // everybody else pulled straight up
  ['4d1', 50.92, 51.68, (k) => upPull(k, k.c.knight, 0)], ['4d2', 51.68, 52.55, (k) => upPull(k, k.c.strong, 1)],
  ['4d3', 52.55, 53.76, (k) => {
    const { w, fx, t, T } = k; k.light('day'); w.shadow(0, 0, 8); const st = W('s04d', 6), sh = Math.sin(T * 60) * 0.014 * (T < st ? 1 : Math.exp(-(T - st) * 5)); w.sword.inHill(0, -0.03 * P(t, 0, 0.3) + sh); k.puller(k.c.strong, 0.75, { x: 0.9, z: -1.35, wob: -0.03 + sh });
    const s = P(T, st - 0.08, st + 0.14, ease.back); if (T > st - 0.08) { fx.cross.visible = true; fx.cross.position.set(-0.75, 12.35, 1.8); fx.cross.scale.setScalar(0.36 * s); fx.cross.rotation.z = 0.06 * Math.sin((T - st) * 30) * Math.exp(-(T - st) * 5); } fx.dust(52.6 + Math.floor(t / 0.3) * 0.3, 0.3, 9.6, 0.3, { n: 8, r: 1.8, life: 0.5, size: 1.0 });
    k.cam([[0, [-1.6, 10.8, 9.6], [0.4, 11.0, 0], 36], [1.2, [-0.6, 10.8, 8.4], [0.4, 11.0, 0], 35]], { shake: 0.05 + 0.2 * bump(T, st, 0.25) }); k.dof(V(0.3, 10.8, 0), 0.0016);
  }],
  // Ohm: along the lean, gently
  ['4e1', 53.76, 55.3, (k) => {
    const { w, fx, t, T } = k; k.light('day', 'gold', 0.5 * P(t, 0, 1.2)); w.shadow(0, 0, 12); const s = 0.28 * P(T, 54.4, 55.3, ease.inOut); pullOut(k, T, 99, { soft: s }); const m = fx.arrows.green, q = P(T, 54.3, 54.7, ease.back); m.visible = q > 0.02; const d = SWORD.axis; m.position.set(2.0 + d.x * (0.3 + 0.35 * Math.sin(T * 5)), 11.2 + d.y * (0.3 + 0.35 * Math.sin(T * 5)), 1.6); m.rotation.z = -0.44; m.scale.setScalar(0.6 * q);
    k.cam([[0, [2.8, 11.2, 16.0], [1.15, 12.7, 0], 39], [1.54, [1.8, 11.4, 14.2], [1.1, 12.6, 0], 38]]); k.dof(V(0.6, 12.4, 0), 0.0010);
  }],
  ['4e2', 55.3, 56.2, (k) => { const { w, t, T, fx } = k; k.light('day', 'gold', 0.6); w.shadow(0, 0, 8); pullOut(k, T, 99, { soft: 0.28 + 0.35 * P(t, 0, 0.9, ease.linear), face: ['thinking', 'surprised'] }); fx.motes(0.6, 11, 0.6, { n: 22, area: 5, h: 5 }); k.cam([[0, [-2.4, 12.6, 8.4], [0.7, 13.2, -0.3], 34], [0.9, [-1.9, 12.7, 7.6], [0.7, 13.3, -0.3], 33]], { e: ease.linear }); k.dof(V(0.9, 13.2, -0.4), 0.0018); }],
  // silence ...
  ['4e3', 56.2, 56.86, (k) => { const { w, t, T, fx } = k; k.light('day', 'gold', 0.6); w.shadow(0, 0, 7); pullOut(k, T, 99, { soft: 0.63 + 0.07 * P(t, 0, 0.6, ease.linear) }); fx.spark(56.3, 0.2, 9.6, 0.5, { n: 5, r: 0.8, up: 0.6, life: 0.7, size: 0.16 }); k.cam([[0, [1.0, 10.4, 6.2], [0.35, 10.3, 0], 32], [0.66, [0.9, 10.35, 5.4], [0.35, 10.3, 0], 31]], { e: ease.linear }); k.dof(V(0.3, 10.2, 0), 0.0024); }],
  // pop!
  ['4f', 56.86, 58.12, (k) => {
    const { w, T, t, fx, c } = k; k.light('day', 'gold', 0.7); w.shadow(0, 0, 15); pullOut(k, T, 56.88, {}); fx.set('flash', 0.75 * clamp01(1 - (T - 57.48) / 0.18) * (T >= 57.48 ? 1 : 0)); void c;
    k.cam([[0, [1.0, 10.6, 9.8], [0.5, 11.6, 0], 36], [0.12, [1.0, 10.7, 10.4], [0.5, 11.9, 0], 36], [0.7, [0.2, 10.6, 17.6], [0.0, 14.9, 0], 42, ease.out], [1.26, [-0.8, 10.4, 16.6], [0.0, 15.0, 0], 42]], { shake: 0.12 * bump(T, 56.86, 0.3) }); k.dof(V(0.5, 13, 0), 0.0007);
  }],
];
function upPull(k, v, i) { const { w, fx, t, T } = k; k.light('day'); w.shadow(0, 0, 12); const h = 0.5 - 0.5 * Math.cos(t * 9), wob = Math.sin(T * 55) * 0.012; w.sword.inHill(0, wob); k.puller(v, h, { x: 1.0, z: -1.2, wob }); const m = fx.arrows.red, q = P(t, 0, 0.16, ease.back); m.visible = true; m.position.set(-2.1, 11.6 + 0.4 * Math.sin(T * 14), 1.4); m.scale.setScalar(0.66 * q); fx.set('lines', 0.7); fx.U.lc.value.set(0.52, 0.55); const s = i ? -1 : 1; k.cam([[0, [2.4 * s, 10.8, 14.6], [-0.15, 12.5, 0], 39], [0.85, [1.4 * s, 11.0, 13.2], [-0.2, 12.5, 0], 38]], { shake: 0.09, roll: 0.05 * s, e: ease.linear }); k.dof(V(0.6, 12, 0), 0.0006); }
void THREE;
