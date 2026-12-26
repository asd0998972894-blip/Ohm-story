// Living shadows: a character's shadow that is an actor of its own (it can wave, run away, be given to someone else).
// The shadow is a full character (same rig, same poses) squashed onto a floor or wall by a projection matrix, and it
// darkens what lies under it like a real shadow. Needs a render target with a stencil buffer (see episodes/living_shadow/post.js).
//   const s = createShadow(scene, () => createOhm(), { eyes: true });
//   s.char.root.position.set(...); s.char.setPose(...); s.floor(0.56, sunDir); s.wall(20.3, sunDir);   // light: [x,y,z] direction to the sun, or { p: [x,y,z] } a lamp
import * as THREE from 'three';

// matrix that throws points onto the plane n.p = d, away from the light
export function shadowMatrix(n, d, light, out = new THREE.Matrix4()) {
  const L = Array.isArray(light) ? [...light, 0] : [...light.p, 1], P = [n[0], n[1], n[2], -d], dot = P[0] * L[0] + P[1] * L[1] + P[2] * L[2] + P[3] * L[3], e = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) e.push((r === c ? dot : 0) - L[r] * P[c]);
  return out.set(...e);
}

export function createShadow(scene, make, { eyes = false, extra = null, eyeY = 0.62, eyeX = 0.27, eyeZ = 0.75, eyeSize = 0.15, color = [0.10, 0.075, 0.19] } = {}) {
  const planes = { floor: null, wall: null }, C = new THREE.Color(...color), all = [];
  const build = () => {
    const m = new THREE.MeshBasicMaterial({ color: C.clone(), fog: false, toneMapped: false, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp, clippingPlanes: [] });
    const me = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.7), fog: false, toneMapped: false, side: THREE.DoubleSide, transparent: true, depthWrite: false, clippingPlanes: m.clippingPlanes });
    const g = new THREE.Group(), char = make(); g.matrixAutoUpdate = false; g.add(char.root); scene.add(g);
    extra?.(char);
    char.root.traverse((o) => { if (o.isLight) o.visible = false; if (!o.isMesh) return; o.material = m; o.castShadow = o.receiveShadow = false; o.frustumCulled = false; o.renderOrder = 1; });
    const E = []; if (eyes) for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(eyeSize, 20), me); e.position.set(s * eyeX, eyeY, eyeZ); e.frustumCulled = false; e.renderOrder = 2; char.joints.head.add(e); E.push(e); }
    const o = { g, char, m, E }; all.push(o); return o;
  };
  const S = {
    get chars() { return all.map((o) => o.char); },
    // which surfaces it falls on this frame (null = not there). clipX: the floor part ends / the wall part starts there
    floor(y, light, clipX = null) { const o = planes.floor || (planes.floor = build()); o.g.visible = y !== null; if (y === null) return; shadowMatrix([0, 1, 0], y, light, o.g.matrix); o.g.matrixWorldNeedsUpdate = true; o.m.clippingPlanes = clipX === null ? [] : [new THREE.Plane(new THREE.Vector3(-1, 0, 0), clipX)]; o.E.forEach((e) => { e.material.clippingPlanes = o.m.clippingPlanes; }); },
    wall(x, light, y0 = 0) { const o = planes.wall || (planes.wall = build()); o.g.visible = x !== null; if (x === null) return; shadowMatrix([-1, 0, 0], -x, light, o.g.matrix); o.g.matrixWorldNeedsUpdate = true; o.m.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -y0)]; o.E.forEach((e) => { e.material.clippingPlanes = o.m.clippingPlanes; }); },
    // move the actor: fn(char) is applied to each copy. dark 0..1, eyes open 0..1
    act(fn, { dark = 1, open = 1 } = {}) { for (const o of all) { fn(o.char, o === planes.wall); o.m.color.setRGB(1, 1, 1).lerp(C, dark); o.E.forEach((e) => { e.visible = open > 0.03 && dark > 0.3; const w = open < 0.2 || open > 0.9 ? 1 : open; e.scale.set(w, 1.35 * open, 1); }); } },
    hide() { all.forEach((o) => { o.g.visible = false; }); },
  };
  return S;
}

// Clean see-through fading of a whole character: a depth-only copy first, so the parts inside never show.
export function ghostable(root, { own = false } = {}) {
  const M = [], pre = [], dm = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.FrontSide }), map = new Map(), list = []; dm.transparent = true;
  root.traverse((o) => { if (o.isMesh) list.push(o); });
  for (const o of list) {
    const get = (m) => { if (own) return m; if (!map.has(m)) map.set(m, m.clone()); return map.get(m); };
    o.material = Array.isArray(o.material) ? o.material.map(get) : get(o.material);
    for (const m of [].concat(o.material)) if (!M.some((q) => q.m === m)) M.push({ m, t: m.transparent, dw: m.depthWrite, e: m.emissiveIntensity, ec: m.emissive?.clone() });
    if ([].concat(o.material).every((m) => !m.transparent)) { const p = new THREE.Mesh(o.geometry, dm); p.renderOrder = 3; p.visible = false; o.add(p); pre.push(p); }
    o.userData.ro = o.renderOrder; o.castShadow = false;
  }
  let last = 1;
  return { set(a, glow = 0, tint = [0.55, 0.75, 1]) {
    root.visible = a > 0.004; const f = a < 0.996;
    if (f !== last < 0.996 || last === 1) { list.forEach((o) => { o.renderOrder = f ? 4 : o.userData.ro; }); pre.forEach((p) => { p.visible = f; }); M.forEach(({ m, t }) => { m.transparent = f || t; m.needsUpdate = true; }); }
    M.forEach(({ m, ec, e }) => { m.opacity = a; if (ec) { m.emissive.copy(ec).multiplyScalar(e ?? 1).lerp(new THREE.Color(...tint), Math.min(1, glow)); if (glow > 0) m.emissiveIntensity = Math.max(glow, 0.001); else { m.emissive.copy(ec); m.emissiveIntensity = e; } } });
    last = a === 1 ? 0.9999 : a; } };
}
