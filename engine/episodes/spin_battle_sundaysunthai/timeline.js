// Spin Battle "sundaysunthai vs Red": the ONE timeline. Shots, subtitles, HP bars and the audio build all read it.
// Results come from episodes/2026-12-22_spin_battle_sundaysunthai/roll.json (real roll, never re-rolled).
// Voice: audio/vo_proc/<id>.wav. L[id] = [length, seconds until the reveal word, subtitle, hide subtitle?]
export const L = {
  h1: [2.17, 0, 'สุ่มได้อะไร ต้องสู้ด้วยสิ่งนั้น!'], h2: [2.58, 1.16, 'ผู้ท้าชิงวันนี้... sundaysunthai!'],
  r1a: [1.43, 0, 'วงแรก, เผ่า!'], r1b: [2.54, 0.4, 'เรดได้มนุษย์... ธรรมดามาก!'], r1c: [1.87, 1.2, 'ส่วนซันเดย์... ก็อบลิน!'],
  r2a: [1.45, 0, 'วงสอง, พลัง!'], r2b: [1.12, 0.45, 'เรดได้น้ำ!'], r2c: [1.95, 1.25, 'ส่วนซันเดย์... ก็ได้น้ำ!?'],
  r3a: [1.35, 0, 'วงสาม, อาวุธ!'], r3b: [1.18, 0.5, 'เรดได้โล่!'], r3c: [1.92, 1.1, 'ส่วนซันเดย์... ธนู!'],
  r4a: [1.59, 0, 'วงสี่, คู่หู!'], r4b: [0.98, 0.45, 'เรดได้กบ!'], r4c: [1.84, 1.4, 'ส่วนซันเดย์ได้... ไก่?'],
  r5a: [2.17, 0, 'วงสุดท้าย... ท่าไม้ตาย!'], r5x: [1.6, 0, 'การันตีของแรร์ทั้งคู่!', 1], r5b: [1.86, 0.95, 'เรดได้... ระเบิดพลัง!'],
  r5c: [2.23, 1.23, 'ส่วนซันเดย์... ก็ระเบิดพลัง!'], r5d: [2.23, 0.8, 'เดี๋ยวนะ... ท่าเดียวกันนี่หว่า'], r5e: [0.64, 0, 'สู้!', 1],
  f1: [2.27, 1.35, 'ก็อบลินเร็วกว่า... ซันเดย์ยิงก่อน!'], f2: [1.97, 1.27, 'เรดเอาโล่... กระแทกคืน!'], f3: [2.26, 1.11, 'น้ำปะทะน้ำ... เรดแรงกว่า!'],
  f4: [2.21, 0, 'ซันเดย์ส่งไก่ออกไปจิก...'], f5: [1.7, 0.6, 'เจ็บแค่ 2!'], f6: [2.38, 1.43, 'กบตวัดลิ้น... แรงกว่าไก่อีก!'],
  f7: [1.79, 1.16, 'โล่กระแทก... คริติคอล!'], f8: [2.42, 1.59, 'ซันเดย์ยิงน้ำสวน... โล่กันได้หมด!'], f9: [2.57, 1.2, 'เลือดซันเดย์... ไม่ถึงครึ่งแล้ว!'],
  f10: [2.02, 1.15, 'จนตรอกแล้ว... ระเบิดพลัง!'], f11: [2.23, 1.2, 'โดนเต็ม ๆ! แถมหลบเรดได้ด้วย!'], f12: [1.96, 1.28, 'แต่กบตัวแค่นี้... คริติคอล!?'],
  f13: [2.58, 1.7, 'ซันเดย์เหลือเลือด... แค่ 5!'], f14: [2.21, 0.98, 'แต่ยังไม่ยอม... ยิงน้ำสุดแรง!'], f15: [1.82, 0, 'คราวนี้เรดจนตรอกบ้าง...'],
  f16: [1.05, 0, 'ระเบิดพลัง!', 1], f17: [0.96, 0, 'เรดชนะ!', 1], f18: [3.58, 2.36, 'พลังเดียวกัน ท่าเดียวกัน... แต่เรดมีโล่!'], f19: [2.58, 1.1, 'ซันเดย์สู้สุดใจ... นับถือเลย!'],
  e1: [2.73, 0, '', 1], e2: [3.38, 0, '', 1],
};
const d = (id) => L[id][0], rv = (id) => L[id][1];
export const CUES = { wheel: [], fight: [] };
const say = (shot, id, t) => { t = +t.toFixed(3); CUES[shot].push({ id, t, d: d(id), text: L[id][2], noSub: !!L[id][3] }); return t; };

// ================= shot 1: wheels =================
const W = { roundStart: [], stopRed: [], stopView: [], release: 0.6 };
{
  say('wheel', 'h1', 0.3); const h2 = say('wheel', 'h2', 2.6); W.tag = h2 + rv('h2');
  W.splitIn = [5.2, 5.6]; let T = 5.45;
  const bAt = [1.7, 1.65, 1.6, 1.8, 3.95];
  for (let k = 0; k < 5; k++) {
    const n = k + 1; W.roundStart.push(T); say('wheel', `r${n}a`, T + 0.05);
    if (k === 4) W.pity = say('wheel', 'r5x', T + 2.3);
    const b = say('wheel', `r${n}b`, T + bAt[k]); W.stopRed.push(b + rv(`r${n}b`));
    const c = say('wheel', `r${n}c`, b + d(`r${n}b`) + 0.12); W.stopView.push(c + rv(`r${n}c`));
    T = c + d(`r${n}c`) + (k === 3 ? 0.75 : 0.35);
  }
  const x = say('wheel', 'r5d', T - 0.15); W.react = x; W.merge = x + 1.2;
  W.fight = say('wheel', 'r5e', x + d('r5d') + 0.45); W.duration = W.fight + 1.3;
}
export const WHEEL = W;

// ================= shot 2: the fight. EV = every event of the real battle log, in order =================
// a = attacker ('v' viewer / 'r' Red), k = arrow | bash | beam | peck | tongue | bomb, t = moment of impact,
// dmg + hp = what the log says; miss = 'dodge' | 'block'
const EV = [], F = {}; const hit = (a, k, t, dmg, hp, o = {}) => { EV.push({ a, k, t: +t.toFixed(3), dmg, hp, ...o }); return t; };
{
  let c = say('fight', 'f1', 0.5); F.r1 = hit('v', 'arrow', c + rv('f1') + 0.5, 7, 163);
  c = say('fight', 'f2', c + d('f1') + 0.4); hit('r', 'bash', c + rv('f2') + 0.15, 7, 138);
  c = say('fight', 'f3', c + d('f2') + 0.5); F.duel = [c + 0.2, c + 2.4]; hit('v', 'beam', c + 0.75, 9, 154); hit('r', 'beam', c + rv('f3') + 0.3, 14, 124, { log: 1 });
  c = say('fight', 'f4', c + d('f3') + 0.45); F.chicken = [c + 0.1, c + d('f4') + 0.2]; F.gag = c + d('f4');
  c = say('fight', 'f5', c + d('f4') + 0.3); hit('v', 'peck', c - 0.02, 2, 152); F.gagEnd = c + d('f5');
  c = say('fight', 'f6', F.gagEnd + 0.3); hit('r', 'tongue', c + rv('f6') + 0.05, 7, 117);
  c = say('fight', 'f7', c + d('f6') + 0.85); hit('v', 'arrow', c - 0.3, 9, 143); hit('r', 'bash', c + rv('f7') + 0.1, 12, 105, { crit: 1 });
  c = say('fight', 'f8', c + d('f7') + 0.6); F.blockBeam = [c + 0.7, c + 2.3]; hit('v', 'beam', c + rv('f8') + 0.05, 0, 143, { miss: 'block' });
  let m = c + d('f8') + 0.35; F.montage = [m, m + 3.1];
  hit('v', 'peck', m + 0.05, 2, 141); hit('r', 'beam', m + 0.5, 16, 89); hit('r', 'tongue', m + 0.85, 6, 83); hit('v', 'arrow', m + 1.25, 8, 133);
  hit('r', 'bash', m + 1.65, 8, 75); hit('v', 'beam', m + 2.15, 9, 124); hit('v', 'peck', m + 2.4, 2, 122); hit('r', 'beam', m + 2.8, 15, 60); hit('r', 'tongue', m + 3.1, 0, 60, { miss: 'dodge' });
  c = say('fight', 'f9', m + 3.45); F.low = c; m = c + d('f9'); hit('v', 'arrow', m + 0.3, 6, 116); hit('r', 'bash', m + 0.75, 7, 53);
  c = say('fight', 'f10', m + 1.35); F.bombV = { charge: c, throw: c + rv('f10') + 0.25, boom: c + rv('f10') + 0.8 }; hit('v', 'bomb', F.bombV.boom, 26, 90);
  c = say('fight', 'f11', F.bombV.boom + 0.45); hit('r', 'beam', c + rv('f11') + 0.25, 0, 53, { miss: 'dodge' }); m = c + d('f11'); hit('r', 'tongue', m + 0.25, 6, 47);
  F.montage2 = [m + 0.5, m + 2.75]; hit('v', 'arrow', m + 0.75, 9, 81); hit('r', 'bash', m + 1.2, 9, 38); hit('v', 'beam', m + 1.75, 0, 81, { miss: 'block' }); hit('v', 'peck', m + 2.0, 2, 79); hit('r', 'beam', m + 2.5, 17, 21);
  c = say('fight', 'f12', m + 2.95); hit('r', 'tongue', c + rv('f12') + 0.05, 9, 12, { crit: 1 }); m = c + d('f12'); hit('v', 'arrow', m + 0.4, 7, 72); hit('r', 'bash', m + 0.9, 7, 5);
  c = say('fight', 'f13', m + 1.5); F.five = c;
  c = say('fight', 'f14', c + d('f13') + 0.3); F.lastBeam = [c + 0.85, c + 2.2]; hit('v', 'beam', c + rv('f14') + 0.35, 10, 62); m = c + d('f14'); hit('v', 'peck', m + 0.15, 2, 60);
  c = say('fight', 'f15', m + 0.6); m = c + d('f15'); const g = say('fight', 'f16', m + 0.15);
  F.bombR = { charge: c, throw: g + 0.45, boom: g + 1.1 }; F.ko = hit('r', 'bomb', F.bombR.boom, 37, 0);
  F.win = say('fight', 'f17', F.ko + 1.7); F.why = say('fight', 'f18', F.win + d('f17') + 0.65); F.respect = say('fight', 'f19', F.why + d('f18') + 0.4);
  F.end = say('fight', 'e1', F.respect + d('f19') + 0.5); F.you = say('fight', 'e2', F.end + d('e1') + 0.3); F.follow = F.you + 1.45; F.duration = F.you + d('e2') + 1.2;
}
export const FIGHT = F, EVENTS = EV, MAXHP = { v: 145, r: 170 };
