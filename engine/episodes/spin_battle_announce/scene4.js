// Scene 4: how to join. A giant phone with the owner's real channel screenshots: open the channel, tap "Posts", wait for Tuesday.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { base, big, pop, ARENA_TOP } from './common.js';
import { SCENES, B } from './vo_cues.js';
const W = 4.6, H = 9.2, PX = 1.35, PY = 5.4, DIR = '/episodes/spin_battle_announce/img/';
const img = (f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + f)); i.src = DIR + f; });
const P = (u, v) => [(u - 0.5) * W, (0.5 - v) * H];
const AV = [0.125, 0.845], TAB = [310 / 1080, 948 / 2160];
function shortsScreen(still, av) {                                           // plain picture of "watching this clip", avatar bottom left
  const c = document.createElement('canvas'); c.width = 1080; c.height = 2160; const g = c.getContext('2d');
  g.fillStyle = '#0b0a10'; g.fillRect(0, 0, 1080, 2160); g.drawImage(still, 0, 40, 1080, 1920); const s = g.createLinearGradient(0, 1450, 0, 1960); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,0.85)'); g.fillStyle = s; g.fillRect(0, 1450, 1080, 510);
  const x = AV[0] * 1080, y = AV[1] * 2160; g.save(); g.beginPath(); g.arc(x, y, 72, 0, 7); g.clip(); g.drawImage(av, x - 72, y - 72, 144, 144); g.restore(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, y, 72, 0, 7); g.stroke();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = 'bold 58px "Loma"'; g.fillText('@Ohmstory-j6p', x + 100, y); return c;
}
export default {
  duration: SCENES[4] - SCENES[3], mood: 'sunset', bloom: 0.22,
  async setup(ctx) {
    const S = base(ctx, 3), { scene, createOhm } = ctx;
    const [still, av, a, b] = await Promise.all(['still.jpg', 'avatar.jpg', 'shorts.jpg', 'posts.jpg'].map(img));
    const tex = (i) => { const t = i instanceof HTMLCanvasElement ? new THREE.CanvasTexture(i) : new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
    const phone = new THREE.Group(); phone.position.set(PX, PY, 0); scene.add(phone);
    const body = new THREE.Mesh(new RoundedBoxGeometry(W + 0.45, H + 0.5, 0.5, 5, 0.24), new THREE.MeshStandardMaterial({ color: 0x5b2fc0, metalness: 0.4, roughness: 0.35, emissive: 0x2a0f70, emissiveIntensity: 0.5 })); body.castShadow = true; phone.add(body);
    const screens = [shortsScreen(still, av), a, b].map((i, n) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex(i), transparent: true, fog: false, color: 0xd8d8d8 })); m.position.z = 0.27 + n * 0.012; m.renderOrder = 1 + n; phone.add(m); return m; });
    const mark = (w, h, r) => { const c = document.createElement('canvas'); c.width = Math.round(w * 200); c.height = Math.round(h * 200); const g = c.getContext('2d'); g.lineWidth = 16; g.strokeStyle = '#ffd23a'; g.beginPath(); g.roundRect(12, 12, c.width - 24, c.height - 24, r); g.stroke(); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, fog: false })); m.position.z = 0.33; m.renderOrder = 6; phone.add(m); return m; };
    const mAv = mark(0.95, 0.95, 90), mTab = mark(1.0, 0.62, 40), mPost = mark(4.45, 2.35, 50);
    mAv.position.x = P(...AV)[0]; mAv.position.y = P(...AV)[1]; [mTab.position.x, mTab.position.y] = P(...TAB); [mPost.position.x, mPost.position.y] = P(0.5, 0.782);
    const rip = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false })); rip.position.z = 0.35; rip.renderOrder = 7; phone.add(rip);
    // blocky pointing hand, fingertip at the origin
    const hand = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: 0xf1c7a5, roughness: 0.7 }), cuff = new THREE.MeshStandardMaterial({ color: 0xd9d6e6 }), slv = new THREE.MeshStandardMaterial({ color: 0x17171c });
    const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.1), m); o.position.set(x, y, z); o.castShadow = true; hand.add(o); };
    bx(0.36, 1.0, 0.36, skin, 0, -0.5, 0); bx(1.15, 0.95, 0.6, skin, 0.3, -1.35, 0.05); bx(0.32, 0.7, 0.36, skin, -0.42, -1.15, 0.1); bx(1.2, 0.35, 0.72, cuff, 0.3, -1.95, 0.05); bx(1.25, 1.6, 0.8, slv, 0.3, -2.85, 0.05); hand.rotation.z = 0.42; phone.add(hand);
    const ohm = createOhm(); ohm.root.position.set(-3.1, ARENA_TOP, -0.6); ohm.root.rotation.y = 0.35; scene.add(ohm.root);
    const h = S.hud, st = (x, y = 1740) => big(h, x, { size: 88, color: '#fff', stroke: '#1a0a3a', strokeWidth: 12, bg: '#5b1fb8', border: '#ffc94a', pad: 26, radius: 34 }, { y });
    const cm = (x, y, px) => big(h, x, { size: 62, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#2c2838', border: '#ffc94a', pad: 22, radius: 40, shadow: false }, { y, x: px });
    return { ...S, phone, screens, mAv, mTab, mPost, rip, hand, ohm, join: big(h, 'อยากลงแข่ง?', { size: 140 }, { y: 1740 }), s1: st('1. กดเข้าหน้าช่อง'), s2: st('2. กด "โพสต์"'), s3: st('3. รอโพสต์วันอังคารนี้'), s4: st('4. คอมเมนต์ลงชื่อ!'),
      cms: [cm('ลงชื่อครับ!', 900, 640), cm('ผมด้วย!', 770, 860), cm('ขอสู้ด้วยคน!', 640, 670)] };
  },
  update(tt, { camera, actions: A, lib }, S) {
    const t = tt + S.T0; S.arena.update(t);
    S.phone.position.y = PY + Math.sin(t * 1.6) * 0.08 + (1 - A.ease.back(A.clamp01((t - 16.2) / 0.5))) * -9; S.phone.rotation.set(0, -0.1 + Math.sin(t * 0.9) * 0.05, 0);
    // screens slide in from the right like an app
    const k1 = A.progress(t, B.open + 0.12, B.open + 0.38, A.ease.out), k2 = A.progress(t, B.tap + 0.1, B.tap + 0.3, A.ease.out);
    S.screens[1].material.opacity = k1; S.screens[2].material.opacity = k2; S.screens[1].visible = k1 > 0; S.screens[2].visible = k2 > 0;
    const pulse = 1 + 0.07 * Math.sin(t * 12);
    S.mAv.visible = t > 16.9 && t < B.open + 0.1; S.mAv.scale.setScalar(pulse); S.mTab.visible = t > 18.5 && t < B.tap + 0.7; S.mTab.scale.setScalar(pulse); S.mPost.visible = t > B.tuesday && t < 23.9; S.mPost.scale.setScalar(1 + 0.012 * Math.sin(t * 9));
    const [ax, ay] = P(...AV), [bx, by] = P(...TAB); const m1 = A.progress(t, 16.8, B.open - 0.15), m2 = A.progress(t, 18.35, B.tap - 0.2), m3 = A.progress(t, B.tap + 0.35, B.tap + 1.0);
    let hx = A.lerp(4.5, ax, m1), hy = A.lerp(-6, ay, m1); hx = A.lerp(hx, bx, m2); hy = A.lerp(hy, by, m2); hx = A.lerp(hx, 5, m3); hy = A.lerp(hy, -7, m3);
    const press = (x) => Math.max(0, 1 - Math.abs(t - x) / 0.14); S.hand.position.set(hx + 0.05, hy - 0.08, 0.75 - 0.35 * Math.max(press(B.open), press(B.tap)));
    const r0 = t >= B.tap ? B.tap : B.open, rk = (t - r0) / 0.45; S.rip.visible = rk >= 0 && rk < 1; S.rip.scale.setScalar(0.2 + Math.max(0, rk) * 0.9); S.rip.material.opacity = 1 - Math.max(0, Math.min(1, rk)); [S.rip.position.x, S.rip.position.y] = r0 === B.tap ? [bx, by] : [ax, ay];
    const pt = { shoulderL: [-1.35, 0, 0.7], elbowL: [-0.1, 0, 0], head: [0, 0.35, 0], torso: [0, 0.2, 0] };
    S.ohm.setPose(A.addPose(A.poseAt([[16.2, 'relaxed'], [16.7, pt], [18.3, pt], [18.8, 'armsCrossed'], [22.5, 'armsCrossed'], [22.9, 'victory']], t), A.idle(t, 1.6))); S.ohm.setExpression(t > 22.6 ? 'happy' : 'determined', A.isBlinking(t, 1));
    lib.cameraAt(camera, [[16.2, { pos: [-1.8, 5.8, 24], look: [-0.3, 6.3, 0], fov: 40 }], [17.2, { pos: [-1, 5.8, 22], look: [-0.25, 6.2, 0], fov: 40 }, A.ease.out], [18.4, { pos: [-0.3, 5.8, 21], look: [-0.1, 6.1, 0], fov: 40 }, A.ease.linear], [19.3, { pos: [0.7, 6.4, 14.4], look: [1.2, 6.2, 0], fov: 40 }], [20.5, { pos: [1.0, 6.2, 14], look: [1.25, 6.0, 0], fov: 40 }, A.ease.linear], [21.1, { pos: [1.6, 4.3, 13.2], look: [1.35, 4.2, 0], fov: 40 }], [22.4, { pos: [1.2, 4.2, 12.8], look: [1.35, 4.1, 0], fov: 40 }, A.ease.linear], [23, { pos: [-0.8, 5.8, 22], look: [-0.25, 6.2, 0], fov: 40 }], [24.4, { pos: [-1.2, 5.6, 21.4], look: [-0.25, 6.1, 0], fov: 40 }, A.ease.linear]], t);
    pop(S.join, t, 16.4, 17.2, -0.03); pop(S.s1, t, 17.42, 18.45); pop(S.s2, t, 18.65, 20.5); pop(S.s3, t, B.tuesday, 22.5); pop(S.s4, t, B.sign);
    S.cms.forEach((c, i) => pop(c, t, B.sign + 0.25 + i * 0.25, null, (i - 1) * 0.04)); S.subs(t, { y: t > 20.6 && t < 22.6 ? 300 : 430 });
  },
};
