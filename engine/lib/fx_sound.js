// SOUND FX: visible shout waves ("HUSS!") for OHM STORY.
//   createSoundWaves(scene) -> update(t, emissions)
//     emissions: [{ t0, pos: [x,y,z], dir: [x,y,z], power = 1, color = 0xbfe8ff }]
//     each emission throws 3 rings that grow, travel along dir and fade (deterministic from t)
//   createUltimateBeam(scene) -> update(t, { k, origin, dir, length, radius })
//     a golden cone of travelling sound rings + glow, for HUSS ULTIMATE
import * as THREE from 'three';
import { ease, clamp01 } from './actions.js';
import { glowSprite } from './forms.js';

const Z = new THREE.Vector3(0, 0, 1);
export function createSoundWaves(scene, { pool = 36 } = {}) {
  const geo = new THREE.TorusGeometry(1, 0.035, 8, 64), geoSoft = new THREE.TorusGeometry(1, 0.16, 8, 64);
  const items = Array.from({ length: pool }, () => {
    const g = new THREE.Group();
    const a = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    const b = new THREE.Mesh(geoSoft, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    a.renderOrder = b.renderOrder = 6; g.add(a, b); g.visible = false; scene.add(g); return { g, a, b };
  });
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  function update(t, emissions = []) {
    let n = 0;
    for (const e of emissions) {
      const P = e.power ?? 1, life = 0.55 * Math.pow(P, 0.35), dir = v.set(...(e.dir || [0, 0, 1])).normalize();
      q.setFromUnitVectors(Z, dir);
      for (let k = 0; k < 3; k++) {
        const age = (t - e.t0 - k * 0.07) / life;
        if (age < 0 || age > 1 || n >= pool) continue;
        const it = items[n++], u = ease.out(age);
        const rad = (0.35 + u * 3.4) * Math.pow(P, 0.8) * (1 - k * 0.12);
        const dist = (0.4 + u * 7) * Math.pow(P, 0.7);
        it.g.visible = true; it.g.quaternion.copy(q);
        it.g.position.set(e.pos[0] + dir.x * dist, e.pos[1] + dir.y * dist, e.pos[2] + dir.z * dist);
        it.g.scale.setScalar(rad);
        const o = (1 - age) * (1 - k * 0.25);
        it.a.material.color.set(e.color ?? 0xd8f4ff); it.b.material.color.set(e.color ?? 0x8ad0ff);
        it.a.material.opacity = o; it.b.material.opacity = o * 0.22;
      }
    }
    for (; n < pool; n++) items[n].g.visible = false;
  }
  update(-1, []);
  return { update };
}

export function createUltimateBeam(scene) {
  const geo = new THREE.CylinderGeometry(1, 0.08, 1, 48, 1, true); geo.translate(0, -0.5, 0); geo.rotateX(-Math.PI / 2); // tip at origin, opens toward +z
  const uni = { uT: { value: 0 }, uK: { value: 0 }, uColor: { value: new THREE.Color(0xffd060) } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT, uK; uniform vec3 uColor; varying vec2 vUv;
      void main(){ float y = 1.0 - vUv.y; float rings = pow(0.5 + 0.5 * sin(y * 46.0 - uT * 38.0), 6.0);
        float edge = smoothstep(0.0, 0.08, y) * smoothstep(1.0, 0.7, y);
        float a = (0.18 + rings * 0.9) * edge * uK; gl_FragColor = vec4(mix(uColor, vec3(1.0), rings * 0.5) * a, a); }` });
  const cone = new THREE.Mesh(geo, mat); cone.renderOrder = 7; cone.visible = false; scene.add(cone);
  const core = glowSprite(0xffe090, 6); core.visible = false; scene.add(core);
  const light = new THREE.PointLight(0xffc860, 0, 40, 1.3); scene.add(light);
  const d = new THREE.Vector3(), q = new THREE.Quaternion();
  function update(t, { k = 0, origin = [0, 5, 0], dir = [0, 0, -1], length = 30, radius = 9 } = {}) {
    uni.uT.value = t; uni.uK.value = k; cone.visible = core.visible = k > 0.005;
    d.set(...dir).normalize(); q.setFromUnitVectors(Z, d);
    cone.position.set(...origin); cone.quaternion.copy(q); cone.scale.set(radius, radius, length);
    core.position.set(origin[0] + d.x * 0.6, origin[1] + d.y * 0.6, origin[2] + d.z * 0.6); core.scale.setScalar(5 + Math.sin(t * 30) * 0.6); core.material.opacity = k;
    light.position.set(origin[0] + d.x * length * 0.4, origin[1], origin[2] + d.z * length * 0.4); light.intensity = 80 * k;
  }
  update(0);
  return { update };
}
export { clamp01 };
