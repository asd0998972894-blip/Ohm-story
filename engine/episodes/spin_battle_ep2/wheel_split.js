// Spin Battle EP2, shot 2: the five wheels, split screen like EP1 (TOP = เรด, BOTTOM = @ก้าว), then merge for "สู้!".
// Each fighter has a weighted wheel on a stand beside them (slice width = real odds). Rounds 1-4: Red's wheel stops first,
// then Kao's, each on the word after the "..." in the narration (vo_cues.js rv). Round 5: Kao first (shout), then Red has
// no rare yet, so his wheel flips to the rare-only "guarantee" face and lands on the meteor.
// The moment a wheel stops, that fighter changes on the spot (flash + parts pop in).
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createWeightedWheel, weightedStopAngle, spinAngle } from '../../lib/wheel.js';
import { TIER_STYLE } from '../../lib/wheel_face.js';
import { WHEELS_V2 } from '../../lib/gacha.js';
import { createHud, textCanvas, popScale, createSubs, createHpBar } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import { CUES, SHOT_LENGTH } from './vo_cues.js';
import { KAO_AT, RED_AT, KAO_COLOR, GOBLIN_SCALE, PICKS, PITY_SLOTS, MAX_HP, arenaLights, buildCast, merge, track, kf, stepAt } from './common.js';

const DURATION = SHOT_LENGTH.wheel_split;
const cue = Object.fromEntries(CUES.wheel_split.map((c) => [c.id, c]));
const at = (id) => cue[id].t + (cue[id].rv || 0);
// ---------------- timing (seconds from the start of this shot)
const BANNER = [cue.r1a.t, cue.r2a.t, cue.r3a.t, cue.r4a.t, cue.r5a.t];
const REL_KAO = [0.9, 7.4, 13.9, 21.3, at('r5a') + 0.35];        // swipe releases the wheel
const REL_RED = [0.95, 7.45, 13.95, 21.35, at('r5c') + 0.18];
const STOP_RED = [at('r1b'), at('r2b'), at('r3b'), at('r4b'), cue.r5d.t + 0.12];
const STOP_KAO = [at('r1c'), at('r2c'), at('r3c'), at('r4c'), at('r5b')];
const T = {
  fireGag: at('r4d'),                       // "สไลม์แพ้ไฟนี่หว่า": the phoenix breathes fire at the slime
  pityWarn: cue.r5c.t,                      // "เรดยังไม่มีของแรร์..."
  pity: at('r5c'),                          // "...การันตี!": Red's wheel flips to the rare-only face
  merge: cue.r5e.t,                         // "สู้!"
};
// for the audio build (episodes/.../audio/build_audio.py reads these)
export const TIMING = () => ({ BANNER, REL_KAO, REL_RED, STOP_RED, STOP_KAO, T, PICKS });
const LANDS = { kao: [0.35, -0.3, 0.45, 0.72, -0.2], red: [-0.25, 0.4, 0.1, -0.5, 0.15] };
const BURST_COLOR = { kao: [0x7ee052, 0xa050ff, KAO_COLOR, 0xffb020, KAO_COLOR], red: [0x5cff7a, 0xd0904a, 0xffe14a, 0xffffff, 0xff3a1a] };

// ---------------- poses
function buildTracks() {
  // Kao: rest pose after each of his own results (what he holds from then on)
  const kaoRest = ['alert', 'alert', merge('alert', 'spearUp'), merge('alert', 'spearUp'), merge('fightReady')];
  const kaoReact = ['hop', 'handsOut', merge('alert', 'spearHigh'), merge('victory', 'spearUp'), 'shout'];
  const redRest = ['armsCrossed', 'armsCrossed', merge('relaxed', 'bananaRest'), merge('relaxed', 'bananaRest'), merge('relaxed', 'bananaRest')];
  const redReact = ['shocked', 'flex', 'bananaLook', merge('flex', 'bananaRest'), merge('pointUp')];
  const kao = [[0, 'alert']], red = [[0, 'armsCrossed']];
  const restAt = (rests, stops, t) => { let r = null; stops.forEach((s, i) => { if (t >= s + 1.3) r = rests[i]; }); return r; };
  for (let k = 0; k < 5; k++) {
    const kr = restAt(kaoRest, STOP_KAO, REL_KAO[k]) || 'alert', rr = restAt(redRest, STOP_RED, REL_RED[k]) || 'armsCrossed';
    kao.push([REL_KAO[k] - 0.5, kr], [REL_KAO[k] - 0.22, merge(kr, 'reachL')], [REL_KAO[k] - 0.04, merge(kr, 'reachL')], [REL_KAO[k] + 0.14, merge(kr, 'swipeL')], [REL_KAO[k] + 0.6, kr]);
    const rr2 = rr === 'armsCrossed' ? 'relaxed' : rr;
    red.push([REL_RED[k] - 0.5, rr2], [REL_RED[k] - 0.22, merge(rr2, 'reachR')], [REL_RED[k] - 0.04, merge(rr2, 'reachR')], [REL_RED[k] + 0.14, merge(rr2, 'swipeR')], [REL_RED[k] + 0.6, rr2]);
    // reactions on the stop
    const sk = STOP_KAO[k], sr = STOP_RED[k];
    kao.push([sk - 0.05, restAt(kaoRest, STOP_KAO, sk - 0.05) || 'alert'], [sk + 0.18, kaoReact[k]], [sk + (k === 4 ? 1.4 : 0.95), kaoReact[k]], [sk + 1.3 + (k === 4 ? 0.4 : 0), kaoRest[k]]);
    red.push([sr - 0.05, restAt(redRest, STOP_RED, sr - 0.05) || 'relaxed'], [sr + 0.2, redReact[k]], [sr + 1.0, redReact[k]], [sr + 1.3, redRest[k]]);
  }
  // goblin hops twice
  const k1 = STOP_KAO[0]; kao.push([k1 + 0.55, 'alert'], [k1 + 0.75, 'hop'], [k1 + 1.0, 'alert']);
  // Red: waits arms crossed through Kao's last spin, angry at "no rare yet", then calls the meteor (arm up) till the merge
  red.push([BANNER[4] + 0.3, merge('armsCrossed')], [T.pityWarn - 0.2, merge('armsCrossed')], [T.pityWarn + 0.3, merge('shocked', 'bananaRest')], [T.pity - 0.3, merge('relaxed', 'bananaRest')]);
  red.push([T.fireGag + 0.05, merge('shocked', 'bananaRest')], [T.fireGag + 1.3, merge('shocked', 'bananaRest')], [T.fireGag + 1.7, merge('relaxed', 'bananaRest')]);
  kao.push([T.fireGag - 0.1, merge('alert', 'spearUp')], [T.fireGag + 0.15, merge('pointFwd', { shoulderR: [-0.9, 0, -0.35], elbowR: [-1.9, 0, 0], shoulderL: [-1.5, 0, 0.3] })], [T.fireGag + 1.3, merge('alert', 'spearUp')]);
  const end = STOP_RED[4] + 1.3;
  red.push([end, merge('pointUp', 'bananaRest', { shoulderR: [-2.9, 0, -0.15] })], [T.merge + 0.1, merge('pointUp')], [T.merge + 0.5, merge('fightReady')]);
  kao.push([T.merge + 0.1, merge('fightReady')], [T.merge + 0.5, merge('fightReady')]);
  return { kao: track(kao), red: track(red) };
}

const KAO_EXPR = [[0, 'determined'], [STOP_RED[0], 'surprised'], [STOP_RED[0] + 1.0, 'determined'], [STOP_KAO[0], 'happy'], [STOP_KAO[0] + 1.6, 'determined'],
  [STOP_KAO[1], 'smirk'], [STOP_KAO[1] + 1.3, 'determined'], [STOP_RED[2], 'happy'], [STOP_RED[2] + 1.6, 'determined'], [STOP_KAO[2], 'determined'],
  [STOP_KAO[3], 'surprised'], [STOP_KAO[3] + 0.8, 'happy'], [T.fireGag + 1.6, 'determined'], [STOP_KAO[4], 'angry'], [STOP_KAO[4] + 1.6, 'determined'],
  [T.pity, 'surprised'], [STOP_RED[4] + 0.2, 'scared'], [T.merge, 'determined']];
const RED_EXPR = [[0, 'smirk'], [STOP_RED[0], 'surprised'], [STOP_RED[0] + 1.3, 'sad'], [STOP_KAO[0], 'smirk'], [STOP_RED[1], 'happy'], [STOP_RED[1] + 1.4, 'smirk'],
  [STOP_KAO[1], 'serious'], [STOP_RED[2], 'surprised'], [STOP_RED[2] + 0.9, 'sad'], [STOP_KAO[2], 'scared'], [STOP_KAO[2] + 1.0, 'serious'],
  [STOP_RED[3], 'happy'], [STOP_RED[3] + 1.3, 'smirk'], [STOP_KAO[3], 'surprised'], [STOP_KAO[3] + 1.2, 'serious'], [T.fireGag, 'scared'], [T.fireGag + 1.8, 'angry'],
  [STOP_KAO[4], 'surprised'], [STOP_KAO[4] + 1.0, 'serious'], [T.pityWarn, 'angry'], [T.pity, 'smirk'], [STOP_RED[4], 'happy'], [T.merge, 'determined']];

export default {
  duration: DURATION,
  mood: 'sunset',
  bloom: 0.5,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene);
    arenaLights(lights, stage);
    const cast = buildCast(scene);
    const { kao, red } = cast;

    // wheels on stands beside each fighter, facing that fighter's camera (EP1 layout)
    const wheelK = createWeightedWheel({ faces: WHEELS_V2, radius: 2.15, standHeight: 3.55 });
    const wheelR = createWeightedWheel({ faces: [...WHEELS_V2, { key: 'pity', title: 'การันตี', slots: PITY_SLOTS }], radius: 2.15, standHeight: 3.55 });
    wheelK.root.position.set(KAO_AT.x - 4.6, ARENA_TOP, KAO_AT.z - 0.8); scene.add(wheelK.root);
    wheelR.root.position.set(RED_AT.x - 4.6, ARENA_TOP, RED_AT.z + 0.8); scene.add(wheelR.root);
    const camKBase = { pos: [KAO_AT.x - 0.9, 4.6, KAO_AT.z - 15.2], look: [KAO_AT.x - 2.3, 3.35, KAO_AT.z - 0.4], fov: 44 };
    const camRBase = { pos: [RED_AT.x - 3.7, 4.6, RED_AT.z + 15.2], look: [RED_AT.x - 2.3, 3.35, RED_AT.z + 0.4], fov: 44 };
    wheelK.root.rotation.y = Math.atan2(camKBase.pos[0] - wheelK.root.position.x, camKBase.pos[2] - wheelK.root.position.z);
    wheelR.root.rotation.y = Math.atan2(camRBase.pos[0] - wheelR.root.position.x, camRBase.pos[2] - wheelR.root.position.z);
    const spins = { kao: [], red: [] };
    for (const who of ['kao', 'red']) {
      let a = 0;
      PICKS[who].forEach((p, k) => {
        const slots = p.pity ? PITY_SLOTS : WHEELS_V2[p.w].slots;
        const a1 = weightedStopAngle(a, slots, p.index, { turns: p.pity ? 2 : who === 'kao' ? 5 : 4, land: LANDS[who][k] });
        spins[who].push([a, a1]); a = a1;
      });
    }

    // fire breath (phoenix -> slime) and the "rare" light pillars, meteor omen in the sky
    const fire = F.createParticles(scene, 160);
    const rareBeam = (color) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 40, 32, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); return m; };
    const beamK = rareBeam(0xffc94a), beamR = rareBeam(0xff3a1a);
    beamK.position.set(KAO_AT.x, 20, KAO_AT.z); beamR.position.set(RED_AT.x, 20, RED_AT.z);
    const omen = F.glowSprite(0xff3a1a, 18); omen.position.set(RED_AT.x - 3, 15, RED_AT.z - 16); omen.material.opacity = 0; scene.add(omen);
    const omenLight = new THREE.PointLight(0xff3020, 0, 60, 1.2); omenLight.position.set(RED_AT.x, 14, RED_AT.z - 5); scene.add(omenLight);

    // cameras: one per half (each 1080 x 960; top = Red, bottom = Kao), and one wide camera for the merge
    const camK = new THREE.PerspectiveCamera(44, 1080 / 960, 0.1, 600), camR = new THREE.PerspectiveCamera(44, 1080 / 960, 0.1, 600);
    const camW = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 600);
    const vK = { camera: camK, rect: [0, 0, 1, 0.5] }, vR = { camera: camR, rect: [0, 0.5, 1, 0.5] }, vW = { camera: camW, rect: [0, 0, 1, 1], visible: false };

    // ---- HUD
    const hud = createHud(1080, 1920);
    const divider = hud.bar({ x: 540, y: 960, w: 1080, h: 34, color: 0x0b0816, opacity: 0.95, z: 0 });
    const dividerLine = hud.bar({ x: 540, y: 960, w: 1080, h: 8, color: 0xffc94a, z: 1 });
    const vs = hud.add(textCanvas('VS', { size: 92, color: '#ffffff', stroke: '#b3202a', strokeWidth: 14, bg: '#14101f', border: '#ffc94a', pad: 22, radius: 60 }), { x: 540, y: 960, z: 3 });
    const nameK = hud.add(textCanvas('@ก้าว', { size: 54, color: '#ffffff', stroke: '#002a36', strokeWidth: 8, bg: 'rgba(8,40,56,0.92)', border: '#22d3ff', pad: 18, radius: 22, borderWidth: 4 }), { x: 120, y: 890, z: 2 });
    const nameR = hud.add(textCanvas('เรด', { size: 54, color: '#ffffff', stroke: '#3a0000', strokeWidth: 8, bg: '#b3202a', border: '#ffffff', pad: 18, radius: 22, borderWidth: 4 }), { x: 110, y: 1030, z: 2 });
    const banners = WHEELS_V2.map((w, k) => hud.add(textCanvas(k === 4 ? `วงสุดท้าย · ${w.title}!` : `วงที่ ${k + 1}/5 · ${w.title}`, { size: 64, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 10, bg: 'rgba(20,12,40,0.94)', border: '#ffc94a', pad: 26, radius: 30 }), { x: 540, y: 960, z: 7, opacity: 0 }));
    const labelCanvas = (s) => { const rare = s.tier === 'R' || s.tier === 'L'; return textCanvas(`${s.icon} ${s.label}!`, { size: 84, color: rare ? '#ffe27a' : '#ffffff', stroke: '#140a00', strokeWidth: 13, bg: rare ? 'rgba(70,20,150,0.88)' : null, border: rare ? '#ffd34a' : null, pad: rare ? 18 : 28, radius: 30 }); };
    const chipCanvas = (s) => textCanvas(`${s.icon} ${s.label}`, { size: 38, color: s.tier === 'C' ? '#ffffff' : '#ffe27a', stroke: null, strokeWidth: 0, bg: 'rgba(10,8,20,0.72)', border: s.tier === 'C' ? 'rgba(255,255,255,0.5)' : TIER_STYLE[s.tier].b, borderWidth: 4, pad: 14, radius: 22, shadow: false });
    const results = { kao: [], red: [] };
    for (const who of ['kao', 'red']) PICKS[who].forEach((p) => results[who].push({ label: hud.add(labelCanvas(p.slot), { z: 8, opacity: 0 }), chip: hud.add(chipCanvas(p.slot), { z: 5, opacity: 0 }), rareTag: (p.slot.tier === 'R' || p.slot.tier === 'L') ? hud.add(textCanvas('แรร์!', { size: 52, color: '#3a1c00', stroke: null, strokeWidth: 0, bg: '#ffd34a', pad: 10, radius: 18 }), { z: 9, opacity: 0 }) : null }));
    const pityTag = hud.add(textCanvas('การันตี!', { size: 92, color: '#ffe27a', stroke: '#7a0a0a', strokeWidth: 14, bg: 'rgba(120,10,10,0.9)', border: '#ffd34a', pad: 22, radius: 30 }), { x: 540, y: 1500, z: 8, opacity: 0 });
    const fight = hud.add(textCanvas('สู้!', { size: 230, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 26 }), { x: 540, y: 1450, z: 9, opacity: 0 });
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 12 });
    const hpK = createHpBar(hud, { x: 280, y: 1760, w: 440, name: '@ก้าว', color: KAO_COLOR, max: MAX_HP.kao, align: 'left' });
    const hpR = createHpBar(hud, { x: 800, y: 1760, w: 440, name: 'เรด', color: 0xff4a4a, max: MAX_HP.red, align: 'right' });
    setViews(stage, [vK, vR, vW, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, ...cast, wheelK, wheelR, camKBase, camRBase, spins, fire, beamK, beamR, omen, omenLight, camK, camR, camW, vK, vR, vW, tracks: buildTracks(),
      hud: { divider, dividerLine, vs, nameK, nameR, banners, results, pityTag, fight, flash, hpK, hpR, subs: createSubs(hud, CUES.wheel_split) } };
  },

  update(t, { actions: A }, S) {
    const { arena, kao, red, kit, hud: H } = S;
    arena.update(t);
    const merged = t >= T.merge;
    const appear = (t0, dur = 0.42) => A.clamp01((t - t0) / dur);

    // ---- wheels
    const wheelShow = popScale(t, 0.05, { dur: 0.5 }) * (1 - A.progress(t, T.merge - 0.35, T.merge));
    for (const [who, w, REL, STOP] of [['kao', S.wheelK, REL_KAO, STOP_KAO], ['red', S.wheelR, REL_RED, STOP_RED]]) {
      let k = 0; for (let i = 0; i < 5; i++) if (t >= BANNER[i]) k = i;
      const [a0, a1] = S.spins[who][k];
      const ang = spinAngle(t, REL[k], STOP[k], a0, a1), ang2 = spinAngle(t + 1 / 60, REL[k], STOP[k], a0, a1);
      const pity = who === 'red' && k === 4 && t >= T.pity - 0.25;
      const face = pity ? 5 : PICKS[who][k].w;
      const flipK = pity ? A.progress(t, T.pity - 0.25, T.pity + 0.2, A.ease.inOut) : k > 0 ? A.progress(t, BANNER[k], BANNER[k] + 0.45, A.ease.inOut) : 1;
      const stopped = t >= STOP[k];
      const win = stopped ? Math.max(0, 1 - Math.max(0, t - STOP[k] - 1.3) / 0.4) : 0;
      // Red's last wheel shudders while the narrator says he has no rare yet
      const shudder = who === 'red' && k === 4 && t > T.pityWarn && t < T.pity ? Math.sin(t * 40) * 0.04 * A.progress(t, T.pityWarn, T.pity - 0.3) : 0;
      w.update(t, { angle: ang + shudder, speed: Math.abs(ang2 - ang) * 60, winner: PICKS[who][k].index, win: Math.min(1, win), face, flipK, show: wheelShow });
    }

    // ---- transformations
    const kk = kit.kao, kr = kit.red;
    kk.race.set(appear(STOP_KAO[0]), t);
    kao.root.scale.setScalar(A.lerp(1, GOBLIN_SCALE, A.progress(t, STOP_KAO[0], STOP_KAO[0] + 0.4)));
    kr.race.set(appear(STOP_RED[0], 0.5), t, { squish: Math.max(A.clamp01(1 - (t - STOP_RED[0]) / 1.2) * (t >= STOP_RED[0] ? 1 : 0), t > T.fireGag && t < T.fireGag + 1.8 ? 1 - A.progress(t, T.fireGag + 1.0, T.fireGag + 1.8) : 0) });
    kr.rocks.set(appear(STOP_RED[1], 0.6), t);
    const poisonK = appear(STOP_KAO[1], 0.4), earthK = appear(STOP_RED[1], 0.4);
    kk.aura.update(t, { poison: poisonK * 0.85 });
    kr.aura.update(t, { earth: earthK * 0.7 });
    kk.weapon.set(appear(STOP_KAO[2], 0.5), t, { shine: t > STOP_KAO[2] && t < STOP_KAO[2] + 1.2 ? 1 - (t - STOP_KAO[2]) / 1.2 : 0 });
    kk.weapon.group.rotation.x = (1 - A.ease.out(appear(STOP_KAO[2], 0.6))) * Math.PI * 4;     // twirls into the hand
    kr.weapon.set(appear(STOP_RED[2]));
    const peck = t > STOP_RED[3] + 0.3 && t < STOP_RED[3] + 1.4 ? Math.max(0, Math.sin((t - STOP_RED[3]) * 14)) : 0;
    kr.pet.set(appear(STOP_RED[3], 0.4), t, { peck, flap: t > STOP_RED[3] && t < STOP_RED[3] + 1.1 ? 1 : 0, hop: A.clamp01((t - STOP_RED[3]) / 0.5) * (t < STOP_RED[3] + 0.5 ? 1 : 0) });
    kk.pet.set(A.progress(t, STOP_KAO[3] - 0.15, STOP_KAO[3] + 0.85, A.ease.linear), t);
    // shout: sound rings toward the camera
    kao.joints.head.updateMatrixWorld(true);
    const mouth = kao.joints.head.localToWorld(new THREE.Vector3(0, 0.3, 0.9));
    kk.shout.update(t, STOP_KAO[4] + 0.1, STOP_KAO[4] + 1.4, mouth, new THREE.Vector3(0, 0.02, -1), { reach: 9 });

    // ---- fire breath gag
    const fb0 = T.fireGag + 0.05, fb1 = T.fireGag + 1.25;
    kk.pet.bird.updateMatrixWorld(true);
    const beak = kk.pet.bird.localToWorld(new THREE.Vector3(0, 0.45, 0.8)), target = new THREE.Vector3(RED_AT.x, 3.2, RED_AT.z + 0.6);
    const c = new THREE.Color(), p = new THREE.Vector3();
    for (let i = 0; i < 160; i++) {
      const ph = (i * 0.61803) % 1, age = (t * 2.2 + ph) % 1, born = t - age / 2.2;
      if (born < fb0 || born > fb1) { S.fire.hide(i); continue; }
      p.copy(beak).lerp(target, age); p.y += Math.sin(age * Math.PI) * 2.5 + (((i * 7) % 11) / 11 - 0.5) * 0.6 * age; p.z += (((i * 13) % 7) / 7 - 0.5) * 0.8 * age;
      c.set(age < 0.25 ? 0xfff0a0 : age < 0.6 ? 0xff8a20 : 0xff3a10);
      S.fire.set(i, p.x, p.y, p.z, 0.5 + age * 1.3, (1 - age * 0.7) * 0.95, c);
    }
    S.fire.commit();

    // ---- flashes on each result; rare pillars; meteor omen
    const ev = (who, STOP) => STOP.map((s, i) => [s, BURST_COLOR[who][i]]).filter(([s]) => s <= t).pop();
    const eK = ev('kao', STOP_KAO), eR = ev('red', STOP_RED);
    kk.burst.update(t, eK ? eK[0] : null, kao.root.position, eK ? eK[1] : 0xffffff, 0.8);
    kr.burst.update(t, eR ? eR[0] : null, red.root.position, eR ? eR[1] : 0xffffff, 0.9);
    const pillar = (t0) => (t >= t0 ? Math.sin(Math.PI * A.clamp01((t - t0) / 1.6)) : 0);
    S.beamK.material.opacity = pillar(STOP_KAO[3] - 0.1) * 0.32; S.beamK.scale.set(1 + 0.1 * Math.sin(t * 9), 1, 1 + 0.1 * Math.sin(t * 9));
    S.beamR.material.opacity = pillar(STOP_RED[4] - 0.05) * 0.38;
    const om = A.progress(t, STOP_RED[4] - 0.1, STOP_RED[4] + 0.5) * (0.75 + 0.25 * Math.sin(t * 7));
    S.omen.material.opacity = om * 0.9; S.omen.scale.setScalar(18 + om * 6); S.omenLight.intensity = om * 30;

    // ---- bodies
    const hopY = (t0, h = 0.9, d = 0.42) => (t > t0 && t < t0 + d ? Math.sin(Math.PI * (t - t0) / d) * h : 0);
    const kaoY = hopY(STOP_KAO[0] + 0.15, 1.1) + hopY(STOP_KAO[0] + 0.75, 0.8) + hopY(STOP_KAO[3] + 0.2, 0.5) + hopY(STOP_KAO[1], 0.25) + hopY(STOP_KAO[2], 0.25);
    const redY = hopY(STOP_RED[0], 0.25) + hopY(STOP_RED[1], 0.35) + hopY(STOP_RED[3], 0.3) + hopY(STOP_RED[4] + 0.1, 0.4);
    kao.root.position.set(KAO_AT.x, KAO_AT.y + kaoY, KAO_AT.z);
    if (kao.tag) kao.tag.visible = merged;   // the HUD shows the name during the split
    red.root.position.set(RED_AT.x, RED_AT.y + redY, RED_AT.z);
    const shiver = (t > T.fireGag && t < T.fireGag + 1.6) ? { torso: [0, 0, Math.sin(t * 50) * 0.04] } : {};
    kao.setPose(A.addPose(A.poseAt(S.tracks.kao, t), A.idle(t)));
    red.setPose(A.addPose(A.addPose(A.poseAt(S.tracks.red, t), A.idle(t + 1.3)), shiver));
    kao.setExpression(stepAt(t, KAO_EXPR), A.isBlinking(t, 1));
    red.setExpression(stepAt(t, RED_EXPR), A.isBlinking(t, 2));

    // ---- cameras (EP1): each half drifts, and pushes toward the fighter when their wheel stops
    const half = (cam, base, STOP) => {
      let push = 0, sh = 0;
      for (const s0 of STOP) { push = Math.max(push, A.progress(t, s0, s0 + 0.35, A.ease.out) * (1 - A.progress(t, s0 + 1.2, s0 + 1.9))); if (t > s0 && t < s0 + 0.5) sh += 0.18 * (1 - (t - s0) / 0.5); }
      const drift = Math.sin(t * 0.35) * 0.6, dz = base.pos[2] > base.look[2] ? -1 : 1;
      cam.position.set(base.pos[0] + drift + push * 1.0 + Math.sin(t * 61) * sh, base.pos[1] + push * 0.25 + Math.cos(t * 53) * sh, base.pos[2] + dz * push * 2.6);
      cam.fov = base.fov - push * 4; cam.updateProjectionMatrix();
      cam.lookAt(base.look[0] + push * 1.2, base.look[1] + push * 0.7, base.look[2]);
      cam.rotation.z += Math.sin(t * 1.3) * 0.003;
    };
    half(S.camK, S.camKBase, STOP_KAO);
    half(S.camR, S.camRBase, STOP_RED);
    if (t > T.fireGag + 0.3 && t < T.fireGag + 1.2) S.camR.position.x += Math.sin(t * 70) * 0.1;
    // merge: one wide camera over Kao's shoulder toward Red (EP1 ending framing)
    const m = A.progress(t, T.merge, DURATION, A.ease.out), shM = t > T.merge && t < T.merge + 0.5 ? 0.25 * (1 - (t - T.merge) / 0.5) : 0;
    S.camW.position.set(A.lerp(-9.5, -8.0, m) + Math.sin(t * 61) * shM, A.lerp(17, 15, m) + Math.cos(t * 53) * shM, KAO_AT.z + A.lerp(24, 20.5, m));
    S.camW.fov = A.lerp(40, 37, m); S.camW.updateProjectionMatrix(); S.camW.lookAt(A.lerp(0.6, 0.5, m), A.lerp(2.6, 3.0, m), -5);
    S.vK.visible = S.vR.visible = !merged; S.vW.visible = merged;
    // the halves slide in at the start (Red from the top, Kao from the bottom)
    const sIn = A.progress(t, 0, 0.35, A.ease.out);
    S.vR.rect = [0, 0.5 + 0.5 * (1 - sIn), 1, 0.5]; S.vK.rect = [0, -0.5 * (1 - sIn), 1, 0.5];

    // ---- HUD
    const split = !merged;
    H.divider.set({ opacity: split ? 0.95 : 0, sx: sIn }); H.dividerLine.set({ opacity: split ? 1 : 0, sx: sIn });
    let bannerOn = 0;
    H.banners.forEach((b, i) => { const s = popScale(t, BANNER[i], { tOut: BANNER[i] + (i === 4 ? 1.9 : 1.35) }); bannerOn = Math.max(bannerOn, s); b.set({ scale: split ? s : 0, opacity: split ? 1 : 0 }); });
    H.vs.set({ scale: split ? popScale(t, 0.3, { dur: 0.4 }) * (1 - Math.min(1, bannerOn)) : 0, opacity: split ? 1 : 0 });
    H.nameK.set({ scale: split ? popScale(t, 0.35) : 0, opacity: split ? 1 : 0 });
    H.nameR.set({ scale: split ? popScale(t, 0.4) : 0, opacity: split ? 1 : 0 });
    for (const [who, STOP, fromY, rowY] of [['kao', STOP_KAO, 760, 62], ['red', STOP_RED, 1690, 1858]]) {
      H.results[who].forEach(({ label, chip, rareTag }, i) => {
        const s0 = STOP[i], fly = A.progress(t, s0 + 1.15, s0 + 1.5, A.ease.inOut);
        const to = [120 + i * 210, rowY];
        const on = split && t >= s0;
        const fit = Math.min(1, 960 / label.canvas.width);
        label.set({ x: A.lerp(540, to[0], fly), y: A.lerp(fromY, to[1], fly), scale: (on ? popScale(t, s0, { dur: 0.3 }) : 0) * A.lerp(fit, 0.35, fly), opacity: on && fly < 1 ? 1 : 0, rot: Math.sin(t * 9) * 0.02 * (1 - fly) });
        chip.set({ x: to[0], y: to[1], scale: on && fly >= 1 ? Math.min(1, 200 / chip.canvas.width) : 0, opacity: on && fly >= 1 ? 1 : 0 });
        if (rareTag) rareTag.set({ x: 860, y: fromY + 95, scale: on ? popScale(t, s0 + 0.2, { tOut: s0 + 1.1 }) : 0, opacity: on && t < s0 + 1.4 ? 1 : 0, rot: -0.08 });
      });
    }
    H.pityTag.set({ scale: split ? popScale(t, T.pity, { tOut: STOP_RED[4] - 0.15, dur: 0.3 }) : 0, opacity: split ? 1 : 0, rot: Math.sin(t * 12) * 0.03 });
    H.fight.set({ scale: popScale(t, T.merge, { dur: 0.4 }), opacity: merged ? 1 : 0, rot: -0.06 });
    H.flash.set({ opacity: merged ? 0.85 * (1 - A.clamp01((t - T.merge) / 0.3)) : 0 });
    const hpOn = merged ? popScale(t, T.merge + 0.45, { dur: 0.4 }) : 0;
    H.hpK.set(MAX_HP.kao, t, { opacity: Math.min(1, hpOn) }); H.hpR.set(MAX_HP.red, t, { opacity: Math.min(1, hpOn) });
    H.subs(t);
  },
};
