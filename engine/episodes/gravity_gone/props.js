// Things used in more than one scene: the girl with her kite, and the gold heart that shines through Ohm's pocket.
import * as THREE from 'three';
import * as F from '../../lib/floatworld.js';
import * as T from '../../lib/toonworld.js';
import { makePerson, WHO, V, PI, hover, stand, reach, kidHand, KID_HAND, personAt } from './world.js';

export function girlWithKite(scene, { line = 40 } = {}) {
  const G = makePerson(WHO.girl), K = F.kite(), R = F.rope(scene, { n: line, r: 0.045, color: 0xfff0c8 }); scene.add(G.root, K.group);
  return { ...G, P: G, kite: K, rope: R, joints: G.joints,
    show(on, kite = on) { G.root.visible = on; K.group.visible = kite; R.mesh.visible = kite; },
    hover: (at, rx, ry, rz, pose, ex) => hover(G, at, rx, ry, rz, pose, ex), stand: (t, x, z, ry, pose, ex, o) => stand(G, t, x, z, ry, pose, ex, o),
    reach: (side, p, o = {}) => reach(G.joints, side, p, { hand: KID_HAND, ...o }), hand: (s = 'R', y = -0.95) => kidHand(G, s, y), at: (j, x, y, z) => personAt(G, j, x, y, z),
    // the kite floats at p (turned by r) and its string runs to the point "from"
    fly(t, p, r, from, { sag = 0, wave = 0.35, trail = [0, -1, 0], len, amp = 1 } = {}) { K.group.position.copy(p); K.group.rotation.set(...r, 'YXZ'); K.group.updateMatrixWorld(true); K.update(t, { trail, len, wave: amp }); const e = V(0, 0.4, 0.16).applyMatrix4(K.group.matrixWorld); if (from) R.set(F.sagLine(from, e, { n: line, sag, wave, t })); } };
}

// A heart of light behind the cloth of Ohm's right cargo pocket. set(k): brightness
export function pocketHeart(joints, scene, { side = -1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  const heart = (s, col, blur) => { g.save(); g.translate(128, 128); g.scale(s, s); g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath(); g.moveTo(0, 74); g.bezierCurveTo(-96, 8, -78, -76, -34, -72); g.bezierCurveTo(-10, -70, 0, -48, 0, -40); g.bezierCurveTo(0, -48, 10, -70, 34, -72); g.bezierCurveTo(78, -76, 96, 8, 0, 74); g.fill(); g.restore(); };
  heart(1.25, 'rgba(255,140,20,0.55)', 22); heart(0.95, 'rgba(255,180,50,0.9)', 7); heart(0.66, 'rgba(255,240,180,1)', 5); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const hip = side < 0 ? joints.hipR : joints.hipL, m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(side * 0.605, -0.6, 0.05); m.rotation.y = side * PI / 2; hip.add(m); m.renderOrder = 6;
  const gl = T.glowSprite(hip, { color: 0xffa828, size: 3.4, intensity: 1, position: [side * 1.0, -0.6, 0.1] }), li = new THREE.PointLight(0xffa838, 0, 12, 1.6); li.position.set(side * 1.3, -0.5, 0.4); hip.add(li);
  return { mesh: m, light: li, set(k) { m.visible = gl.visible = k > 0.005; m.material.color.setScalar(1.7 * k); gl.material.opacity = Math.min(1, 0.42 * k); li.intensity = 16 * k; } };
}

// The kite string tied around the girl's waist (a loop with a bow), and a loop around a root of the tree.
export function waistLoop(joints) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xfff0c8, roughness: 0.8, emissive: 0xfff0c8, emissiveIntensity: 0.22 }), t = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.085, 7, 26), m), t2 = t.clone(); t.rotation.x = t2.rotation.x = PI / 2; t2.position.y = 0.15; t2.rotation.z = 0.08; for (const o of [t, t2]) { o.scale.set(0.98, 0.64, 1); g.add(o); }
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 12), m); b.position.set(s * 0.24, 0.1, 0.72); b.scale.set(1.15, 0.7, 1); b.rotation.z = s * 0.35; g.add(b); const e = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 5), m); e.position.set(s * 0.14, -0.2, 0.75); e.rotation.z = s * 0.4; g.add(e); } const k = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), m); k.position.set(0, 0.09, 0.76); g.add(k);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.position.y = 0.2; joints.torso.add(g); return g;
}
export const ROOT = V(4.55, 0.95, 8.35);                                                                  // where the string is tied to the tree
export function rootLoop(scene) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xfff0c8, roughness: 0.8, emissive: 0xfff0c8, emissiveIntensity: 0.2 }); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.075, 7, 22), m); t.position.set(i * 0.1, i * 0.02, i * 0.09); t.rotation.set(0.1 * i, 0.9, 0.5); t.castShadow = true; g.add(t); } g.position.copy(ROOT); scene.add(g); return g; }

// The shaft under the tree, seen from above: rock walls that turn to gold further down. pulse travels up from below.
export function deepShaft(scene, { x = 0, z = 6.4, len = 52, r0 = 1.95, r1 = 3.2 } = {}) {
  const g = new THREE.CylinderGeometry(r0, r1, len, 18, 26, true), p = g.attributes.position, h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; g.translate(0, -len / 2, 0); for (let i = 0; i < p.count; i++) { const a = Math.round(Math.atan2(p.getZ(i), p.getX(i)) * 20), y = Math.round(p.getY(i) * 5), k = p.getY(i) > -0.1 ? 1 : 0.8 + 0.42 * h(a, y); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } const q = g.toNonIndexed(); q.computeVertexNormals();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: 0 }, L: { value: len }, k: { value: 1 } }, vertexShader: 'varying float vD; varying vec3 vN; uniform float L; void main(){ vD = -position.y / L; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float t, k; varying float vD; varying vec3 vN; void main(){ float f = 0.55 + 0.45 * dot(normalize(vN), normalize(vec3(0.4, -0.75, 0.5))); vec3 rock = mix(vec3(0.16, 0.085, 0.045), vec3(0.42, 0.2, 0.06), smoothstep(0.0, 0.4, vD)) * (0.6 + 0.9 * f); vec3 gold = vec3(1.9, 1.05, 0.26) * (0.55 + 0.6 * f); float a = smoothstep(0.06, 0.95, vD); float ring = exp(-pow((fract(-vD * 1.4 - t * 0.8) - 0.5) * 9.0, 2.0)); gl_FragColor = vec4((mix(rock, gold, pow(a, 1.4)) + vec3(0.9, 0.5, 0.12) * ring * (0.25 + a) * 0.6) * k, 1.0); }' }), o = new THREE.Mesh(q, m), grp = new THREE.Group(); o.frustumCulled = false; grp.add(o);
  const e = new THREE.Mesh(new THREE.CircleGeometry(r1 * 1.3, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 0.9), toneMapped: false })); e.rotation.x = -PI / 2; e.position.y = -len + 0.5; grp.add(e); grp.position.set(x, 0, z); grp.visible = false; scene.add(grp); return { group: grp, set(on, t, k = 1) { grp.visible = on; m.uniforms.t.value = t; m.uniforms.k.value = k; } };
}
