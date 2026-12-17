// Shadow fighters: faceless, blocky, near-black figures with a coloured rim glow.
// Used to stand in for "other characters" in versus / analysis stories without copying anyone's design
// (no face, no hair, no outfit details). Same rig + joint names as lib/ohm.js, so every pose in
// actions.js / fight.js works on them too.
//   createFighter({ build: 'heavy' | 'slim' | 'compact', rim: 0xff4422 })
//   createFighter({ ..., ghost: true })  -> transparent additive copy for speed after-images
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// body proportions per build (Ohm is ~5.7 tall: TW 2.05, TH 2.1, head 1.5, legs ~2.45)
const BUILDS = {
  heavy:   { TW: 2.75, TH: 2.35, TD: 1.45, HS: 1.35, arm: 1.12, armLen: 1.08, leg: 1.18, legLen: 1.08, neck: 0.1 },
  slim:    { TW: 1.75, TH: 2.15, TD: 0.95, HS: 1.3,  arm: 0.78, armLen: 1.08, leg: 0.86, legLen: 1.1,  neck: 0.14 },
  compact: { TW: 1.8,  TH: 1.8,  TD: 0.95, HS: 1.35, arm: 0.8,  armLen: 0.92, leg: 0.88, legLen: 0.9,  neck: 0.1 },
};

// near-black body with a fresnel rim emission (edges glow in the fighter's colour)
function rimMaterial(rim, { base = 0x0b0b10, strength = 1.6, power = 2.6, ghost = false, opacity = 0.35 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: base, roughness: 0.55, metalness: 0.1 });
  if (ghost) Object.assign(m, { transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(rim).multiplyScalar(0.25) });
  const u = { rimColor: { value: new THREE.Color(rim) }, rimStrength: { value: ghost ? strength * 0.9 : strength }, rimPower: { value: power } };
  m.userData.rim = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = 'uniform vec3 rimColor; uniform float rimStrength; uniform float rimPower;\n' +
      sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fr = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), rimPower);
        totalEmissiveRadiance += rimColor * fr * rimStrength;`);
  };
  m.customProgramCacheKey = () => 'rim' + (ghost ? 'g' : '');
  return m;
}

function box(w, h, d, material, r = 0.1) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), material);
  m.castShadow = !material.transparent; m.receiveShadow = !material.transparent;
  return m;
}
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };

export function createFighter({ build = 'slim', rim = 0x66ccff, strength, power, ghost = false, opacity = 0.35, light = true } = {}) {
  const B = BUILDS[build] || BUILDS.slim;
  const M = rimMaterial(rim, { strength, power, ghost, opacity });
  const MD = ghost ? M : rimMaterial(rim, { base: 0x050508, strength: (strength ?? 1.6) * 0.8, power, ghost }); // slightly darker limbs

  const legH = B.legLen * 2 + 0.35;                    // hip height
  const root = new THREE.Group(); root.name = 'fighter-' + build;
  const hips = new THREE.Group(); hips.position.y = legH; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const { TW, TH, TD, HS } = B;
  torso.add(at(box(TW, TH, TD, M, 0.2), 0, TH / 2, 0));
  // chest/shoulder mass tapers to the waist: gives a less "box" and more athletic silhouette
  torso.add(at(box(TW * 0.86, TH * 0.35, TD * 0.92, MD, 0.15), 0, TH * 0.12, 0));

  const neck = new THREE.Group(); neck.position.y = TH + B.neck; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.08; neck.add(head);
  head.add(at(box(HS, HS, HS, M, 0.18), 0, HS / 2, 0));     // faceless head

  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + B.arm / 2), TH - 0.2, 0); torso.add(shoulder);
    shoulder.add(at(box(B.arm, B.armLen + 0.1, B.arm, M, 0.16), 0, -B.armLen / 2, 0));
    const elbow = new THREE.Group(); elbow.position.y = -B.armLen; shoulder.add(elbow);
    elbow.add(at(box(B.arm * 0.92, B.armLen * 0.75, B.arm * 0.92, MD, 0.14), 0, -B.armLen * 0.36, 0));
    const hand = new THREE.Group(); hand.position.y = -B.armLen * 0.78; elbow.add(hand);
    hand.add(at(box(B.arm * 0.95, B.arm * 0.7, B.arm * 0.95, M, 0.14), 0, -B.arm * 0.3, 0)); // fist
    return { shoulder, elbow, hand };
  }
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * (TW * 0.23 + 0.02), 0.05, 0); hips.add(hip);
    hip.add(at(box(B.leg, B.legLen + 0.1, B.leg, MD, 0.14), 0, -B.legLen / 2, 0));
    const knee = new THREE.Group(); knee.position.y = -B.legLen; hip.add(knee);
    knee.add(at(box(B.leg * 0.95, B.legLen, B.leg * 0.95, MD, 0.12), 0, -B.legLen / 2, 0));
    const foot = new THREE.Group(); foot.position.y = -B.legLen; knee.add(foot);
    foot.add(at(box(B.leg, 0.36, B.leg * 1.35, M, 0.1), 0, -0.17, 0.12));
    return { hip, knee, foot };
  }
  const armL = makeArm(1), armR = makeArm(-1), legL = makeLeg(1), legR = makeLeg(-1);

  // coloured glow light that follows the fighter (lights the ground and nearby faces in their colour)
  let glow = null;
  if (light && !ghost) {
    glow = new THREE.PointLight(rim, 6, 9, 1.6);
    glow.position.set(0, legH + TH * 0.6, -1.4); root.add(glow);
  }

  const joints = {
    root, hips, torso, neck, head,
    shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow,
    hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot,
  };
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) {
      if (k === 'root') continue;
      const r = pose[k] || [0, 0, 0];
      j.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0);
    }
    hips.position.y = legH + (pose.hipsY || 0) * (legH / 2.45);
  }
  function setRim(color, k = 1) {
    for (const m of new Set([M, MD])) { m.userData.rim.rimColor.value.set(color); m.userData.rim.rimStrength.value = (strength ?? 1.6) * k * (m === MD ? 0.8 : 1); }
    if (glow) glow.color.set(color);
  }
  function setOpacity(o) { if (ghost) M.opacity = o; }
  return { root, joints, setPose, setRim, setOpacity, glow, build, height: legH + TH + B.neck + HS + 0.1, setExpression() {} };
}

// Speed after-images: n ghost copies that replay the fighter's motion a little behind in time.
// drive(t) must place + pose a fighter for time t:  drive = (f, t) => { f.root.position.set(...); f.setPose(...) }
export function afterimages(scene, { build, rim, n = 3, gap = 0.05, opacity = 0.32 } = {}) {
  const ghosts = Array.from({ length: n }, () => { const g = createFighter({ build, rim, ghost: true, opacity }); scene.add(g.root); return g; });
  return {
    ghosts,
    update(t, drive, amount = 1) {
      ghosts.forEach((g, i) => {
        const o = opacity * amount * (1 - i / (n + 0.5));
        g.root.visible = o > 0.01; if (!g.root.visible) return;
        g.setOpacity(o); drive(g, t - gap * (i + 1));
      });
    },
  };
}
