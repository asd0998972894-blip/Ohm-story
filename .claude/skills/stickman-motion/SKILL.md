---
name: stickman-motion
description: Make Stickman Battle (format 3) fighters move like hand-animated stick-fight videos - planted feet, wind-up before a hit, overshoot and settle, arms trailing the body, breathing holds, real walk/run cycles, jump squash, hit-stop and smear trails. Use whenever you write or edit fighter tracks in a Stickman Battle battle.html.
---

# Stickman Motion (realistic stick-fight movement)

Reference the user gave (2026-12-18): a stick-fight short in the hand-animated style. What makes it feel real:

| Principle | What you see | How to get it in code |
|---|---|---|
| Feet stick to the ground | body moves, the planted foot does not slide; the other foot steps in an arc | `StickMotion.track` does this automatically (foot lock + leg IK) |
| Anticipation | small pull-back before every punch, jump or dash | `antic: 0.3–0.6` on the key you move TO, or the `crouch` pose before a jump |
| Snap + hold | the hit lands in 1–2 frames, then the pose holds | `ease: 'quick'`, then a second key with the same pose 0.08–0.15 s later |
| Overshoot / settle | goes slightly past the end pose and settles back | `over: 0.2–0.4` on recovery keys |
| Overlapping action | arms arrive a frame after the body | `armLag` (default 0.035 s), `lag` per key (0.06 for hit reactions) |
| Moving hold | never frozen: breathing, sway, knee bob | on by default (`idle: 1`). Set `idle: 0` only for a deliberate freeze |
| Weight in walking | a real stride, arms swing against the legs, hips bob | `gait: 'walk' / 'run' / 'sprint' / 'sneak'` + `ease: 'linear'` |
| Impact | the fight freezes for 2–3 frames on contact | `StickMotion.timewarp(t, [[tHit, 0.07], ...])` for fighters (freezes, then catches up so it stays in sync), real t for effects |
| Speed | trails behind fast fists, feet and head | `drawSmear` (and `drawGhosts` for dashes) before `drawFighter` |

The character look does NOT change: black round head, glowing eyes, aura in the power colour, Dark Anime night scene (see `formats/stickman_battle/FORMAT.md`).

## v2: hand-animated rig `lib/rig.js` (StickRig): USE THIS for new episodes
EP2 v1 (motion.js + the old straight-limb drawFighter) was rejected: "it moves like every clip before, not like the reference".
What the reference really has, and what StickRig adds:

| Reference | StickRig |
|---|---|
| rubbery curved limbs that bend back when they swing | limbs drawn as curves with velocity drag (`R.draw`) |
| bending spine | `curl` per pose/key |
| the whole body flips and tumbles in the air | `rot` per key in degrees, around the torso middle. **Cumulative**: count up from the previous key (back-flip from -360 is -720). Negative = back-flip (knocked away), positive = forward flip |
| one continuous flow, no stop-start between poses | default ease `'flow'` = smooth monotone spline through all keys. Use `'quick'` only for the contact frame |
| whole-body motion blur on fast moves | automatic when the torso moves > 700 px/s |
| camera (user feedback 2026-12-18: the gliding follow camera made good poses look wrong) | **locked shots + hard cuts** (EP2 `SHOTS`): the camera never glides or auto-zooms. Cut every 0.5–2.5 s, mix wide (z 0.4–0.7, tiny figures / huge powers), two-shot (z 1.0–1.3), one fighter full body (z 1.8–2.4) and very close (z 2.8–3.6, head and arms cropped by the frame). Fighters may leave the frame (a streak crosses an empty shot, then cut). Shake only on impacts. Chase shots (`follow`) only for a run. Put a power's title over a shot that shows that power |
| walking / running | `gait: 'walk'` / `'run'` + `ease: 'linear'`: body upright (the gait lean replaces the stance lean), stride matched to the speed (~1.8 steps/s walking, ~3 running), arms swing; walking backwards = guard arms. Legs are drawn firmer while walking |
| impacts | `ease: 'quick'` holds the previous pose and snaps in during the last 0.07 s before the key (so a hit reaction never starts early) |

```html
<script src="../../formats/stickman_battle/lib/motion.js"></script>
<script src="../../formats/stickman_battle/lib/rig.js"></script>
```
```js
const R = StickRig;
const trP = R.track([{ t: 0, pose: 'fightIdle', x: -400, facing: 1 },
  { t: 1.0, pose: 'jab', x: -300, ease: 'quick' },
  { t: 1.4, pose: 'flung', x: -360, air: 40, ease: 'quick' },            // hit
  { t: 1.8, pose: 'tuck', x: -520, air: 220, rot: -300 },                // back-flip in the air
  { t: 1.95, pose: 'landCrouch', x: -560, air: 0, rot: -360 }], { seed: 4 });
const stP = (t) => trP(M.timewarp(t, STOPS));
R.draw(ctx, PURPLE, stP, t, { zoom, aura, eyeGlow });   // pass the track FUNCTION (needed for drag + blur)
const W = R.joints(stP(t));                             // joints for aiming effects (same names as worldJoints + W.C)
M.drawSmear(ctx, stP, t, { color, joints: R.joints });
```
- Poses added by rig.js: `fightIdle lowGuard lunge jab cross hook elbow kneeUp sideKick spinKick flyKick tuck sprawl flung hurtBend headSnap dashLow landCrouch slideKneel cartwheel blockHigh parry windUp bigWind taunt beckon shrug exhausted`.
- Feet still lock and gaits still work (`gait`, `plant: false`) when a key is on the ground (air 0, rot a whole turn, |lean| < 55).
- Check in node before rendering: facing never changes, `P.x < C.x` always, no joint below the floor, flips count up correctly, and for every shot which fighter is in frame (head / body / feet on screen).

## How to use (v1, motion.js only)
```html
<script src="../../formats/stickman_battle/lib/stickman.js"></script>
<script src="../../formats/stickman_battle/lib/effects.js"></script>
<script src="../../formats/stickman_battle/lib/motion.js"></script>
```
```js
const S = Stickman, M = StickMotion;
const PURPLE_TRACK = M.track([
  { t: 0, pose: 'relaxed', x: -420, facing: 1 },
  { t: 1.4, pose: 'stance', x: -150, gait: 'run', ease: 'linear' },        // runs in, feet planted
  ...M.punch(1.8, -150, { facing: 1, reach: 40 }),                            // wind-up → hit → hold → recover
  ...M.hit(2.6, -150, { facing: 1, push: 140, big: true }),                   // knocked back, settles into guard
  ...M.jump(3.4, -290, 250, { height: 420, spin: 1 }),                        // crouch → arc → land squash
], { seed: 4 });

window.renderFrame = (t) => {
  const tw = M.timewarp(t, HITSTOPS);                 // fighters freeze on hits, effects keep real t
  M.drawSmear(ctx, PURPLE_TRACK, tw, { color: '#A020F0', alpha: 0.55 });
  S.drawFighter(ctx, PURPLE, PURPLE_TRACK(tw), { zoom, aura });
};
```
- Keys use the same fields as `S.sampleTrack` (`t, pose, x, air, facing, spin, ease`) plus: `antic`, `over`, `arc` (jump height as a parabola), `gait`, `lag`, `idle`, `plant: false` (let feet slide, e.g. knee slide).
- Keys may come in any order (sorted inside). `x`, `facing` and `spin` carry over from the key before.
- New poses added by motion.js: `relaxed, crouch, land, windupR, recoil, lookBack, point, flex, sidestep`.
- Helpers return key arrays to spread in: `M.punch(t, x, o)`, `M.hit(t, x, o)`, `M.jump(t, x0, x1, o)`.
  For a fighter facing left, also pass `facing: -1` on the keys (e.g. map over the helper's output).

## Timing rules of thumb (30 fps)
- Punch: wind-up 0.12–0.18 s, contact 1–2 frames, hold 0.1 s, recover 0.2–0.3 s.
- Flurry: one punch every 0.12–0.2 s, alternate R/L, small `x` steps forward so the feet re-plant.
- Getting hit: snap (0.03 s) → slide back 0.25–0.35 s → settle; big hits use `big: true` and a hit-stop of 0.07–0.1 s.
- Hold big poses (power-up, taunt) 0.6–1.5 s; idle breathing keeps them alive.
- Mix speeds: slow tension → very fast action → hold. Even speed everywhere looks robotic.
- Camera follows with a slight delay; shake only on impacts.

## Checks before sending a sheet to the user
1. Feet do not slide while standing or punching (look at 3 frames in a row).
2. Every hit has a wind-up and a hold; recoveries overshoot a little.
3. No limb flips or knee bending backwards (IK keeps knees forward; if a pose looks broken, adjust its `x`).
4. Run `--sheet` on the dense part (e.g. 10 frames per second for 2 s) and look at it before rendering the whole clip.
