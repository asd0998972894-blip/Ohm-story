// Spin Battle v2: 5 wheels x 10 slots with real gacha odds, a fair random roll that anyone can re-check,
// a pity rule (every fighter ends with at least one rare), and a turn-based battle whose winner follows
// from what was rolled (no scripted winner). Pure JS: runs in Node (roll.mjs, sim_gacha.mjs) and in the browser.
//
// Rules are meant to make sense on screen ("สมเหตุสมผล"): water puts out fire, fire melts ice, lightning
// shocks water, earth grounds lightning, robots short-circuit in water, slime evaporates in fire, undead and
// demons burn in light, a dragon is fireproof and can fly, a phoenix revives its owner once, the ultimate move
// comes out when you are low on HP. Every number is in this file and printed in the episode's format.md.

// ---------------------------------------------------------------- tiers and odds
export const TIERS = {
  C: { name: 'ธรรมดา', color: '#8a94a6' },
  U: { name: 'ดี', color: '#3fae5a' },
  R: { name: 'แรร์', color: '#a35cff' },
  L: { name: 'ตำนาน', color: '#f5b82e' },
};
// The same layout on every wheel: 4 common, 3 good, 2 rare, 1 legendary. Weights are % and add up to 100.
const W = { C: [16, 16, 15, 15], U: [9, 9, 8], R: [6, 4], L: [2] };
export const isRare = (slot) => slot.tier === 'R' || slot.tier === 'L';

const S = (tier, i, label, icon, stats = {}, note = '') => ({ tier, weight: W[tier][i], label, icon, note, ...stats });

export const WHEELS_V2 = [
  { key: 'race', title: 'เผ่า', slots: [
    S('C', 0, 'มนุษย์', '🧑', { hp: 100, atk: 10, def: 10, spd: 10 }, 'สมดุลทุกด้าน'),
    S('C', 1, 'ก็อบลิน', '👺', { hp: 85, atk: 9, def: 7, spd: 15, dodge: 0.12 }, 'ตัวเล็ก เร็ว หลบเก่ง'),
    S('C', 2, 'สไลม์', '🟢', { hp: 115, atk: 8, def: 6, spd: 7, regen: 4, weak: { fire: 1.3 } }, 'ฟื้นเลือดทุกเทิร์น แต่โดนไฟแล้วระเหย'),
    S('C', 3, 'โครงกระดูก', '💀', { hp: 80, atk: 11, def: 12, spd: 11, immune: ['poison'], weak: { light: 1.5 } }, 'ไม่มีเลือดเลยไม่ติดพิษ แต่แพ้แสง'),
    S('U', 0, 'หุ่นยนต์', '🤖', { hp: 125, atk: 12, def: 16, spd: 8, immune: ['poison'], weak: { water: 1.5, lightning: 1.5 } }, 'เกราะหนา แต่โดนน้ำ/สายฟ้าแล้วไฟช็อต'),
    S('U', 1, 'มนุษย์หมาป่า', '🐺', { hp: 115, atk: 13, def: 10, spd: 13, rage: true }, 'เลือดต่ำกว่า 30% จะคลั่ง ตีแรงขึ้น'),
    S('U', 2, 'เอลฟ์', '🧝', { hp: 95, atk: 11, def: 8, spd: 15, dodge: 0.1, magic: 1.25 }, 'ใช้พลังธาตุแรงขึ้น 25%'),
    S('R', 0, 'แวมไพร์', '🧛', { hp: 115, atk: 14, def: 11, spd: 13, lifesteal: 0.2, weak: { light: 1.5 } }, 'ดูดเลือด 20% ของดาเมจ แต่แพ้แสง'),
    S('R', 1, 'ปีศาจ', '😈', { hp: 130, atk: 15, def: 12, spd: 11, boost: { dark: 1.25 }, weak: { light: 1.5 } }, 'แข็งแกร่ง ใช้ความมืดเก่ง แต่แพ้แสง'),
    S('L', 0, 'มังกร', '🐉', { hp: 155, atk: 16, def: 15, spd: 12, flying: true, dodge: 0.15, resist: { fire: 0.5 }, boost: { fire: 1.25 } }, 'บินได้ หลบเก่ง ไฟทำอะไรไม่ได้'),
  ] },
  { key: 'power', title: 'พลัง', slots: [
    S('C', 0, 'ไฟ', '🔥', { el: 'fire', pow: 14 }, 'แรงต่อน้ำแข็ง แพ้น้ำ'),
    S('C', 1, 'น้ำ', '💧', { el: 'water', pow: 13 }, 'ดับไฟ แต่แพ้สายฟ้าและน้ำแข็ง'),
    S('C', 2, 'ลม', '🌪️', { el: 'wind', pow: 12, dodge: 0.08 }, 'ตัวเบา หลบง่ายขึ้น พัดพิษหาย'),
    S('C', 3, 'ดิน', '🪨', { el: 'earth', pow: 12, def: 5 }, 'ตัวแข็งขึ้น กันสายฟ้า'),
    S('U', 0, 'น้ำแข็ง', '❄️', { el: 'ice', pow: 13, freeze: 0.2 }, '20% แช่แข็งศัตรู 1 เทิร์น แพ้ไฟ'),
    S('U', 1, 'สายฟ้า', '⚡', { el: 'lightning', pow: 15, spd: 3, stun: 0.12 }, 'เร็วขึ้น ช็อตน้ำ แต่ดินกันได้'),
    S('U', 2, 'พิษ', '☠️', { el: 'poison', pow: 9, poison: 5 }, 'ติดพิษ เสียเลือดทุกเทิร์น'),
    S('R', 0, 'แสง', '✨', { el: 'light', pow: 16, heal: 20 }, 'ฮีลตัวเอง 1 ครั้ง แรงมากต่อปีศาจ/อันเดด/ความมืด'),
    S('R', 1, 'ความมืด', '🌑', { el: 'dark', pow: 16, drain: 0.3 }, 'ดูดพลังศัตรูมาเป็นเลือด'),
    S('L', 0, 'หยุดเวลา', '⏳', { el: 'time', pow: 10, timestop: 2 }, 'หยุดเวลาศัตรู 2 เทิร์น (ครั้งเดียว)'),
  ] },
  { key: 'weapon', title: 'อาวุธ', slots: [
    S('C', 0, 'กล้วย', '🍌', { dmg: 4, slip: 0.3 }, 'ตีเบามาก แต่ปาเปลือกให้ลื่นเสียเทิร์นได้ 30%'),
    S('C', 1, 'ไม้เบสบอล', '🏏', { dmg: 9 }, 'ตีหนักพอใช้'),
    S('C', 2, 'ดาบ', '🗡️', { dmg: 10 }, 'อาวุธมาตรฐาน'),
    S('C', 3, 'โล่', '🛡️', { dmg: 5, def: 8, block: 0.2 }, 'ตีเบา แต่กันได้ 20%'),
    S('U', 0, 'ธนู', '🏹', { dmg: 10, ranged: true }, 'ยิงไกล ตีตัวที่บินได้ไม่พลาด'),
    S('U', 1, 'ค้อนยักษ์', '🔨', { dmg: 15, spd: -3 }, 'ตีแรงสุดในระดับนี้ แต่ช้า'),
    S('U', 2, 'หอก', '🔱', { dmg: 12, pierce: 0.3 }, 'แทงทะลุเกราะ 30%'),
    S('R', 0, 'ดาบเพลิง', '⚔️', { dmg: 15, el: 'fire' }, 'ฟันเป็นธาตุไฟ'),
    S('R', 1, 'ปืนเลเซอร์', '🔫', { dmg: 14, ranged: true, sure: true }, 'ยิงไม่พลาด หลบไม่ได้'),
    S('L', 0, 'ดาบแสงจักรวาล', '🌌', { dmg: 21, pierce: 0.6, el: 'light' }, 'แรงที่สุด ทะลุเกราะ เป็นธาตุแสง'),
  ] },
  { key: 'pet', title: 'คู่หู', slots: [
    S('C', 0, 'ไก่', '🐔', { pet: 4, every: 2 }, 'จิกทุก 2 เทิร์น'),
    S('C', 1, 'แมว', '🐱', { pet: 5, every: 2, dodge: 0.05 }, 'ข่วน + เตือนให้หลบ'),
    S('C', 2, 'หมา', '🐶', { pet: 6, every: 2 }, 'กัดทุก 2 เทิร์น'),
    S('C', 3, 'กบ', '🐸', { pet: 3, every: 2, slow: 2 }, 'ลิ้นพันขา ศัตรูช้าลง'),
    S('U', 0, 'หมาป่า', '🐺', { pet: 9, every: 2 }, 'กัดแรง'),
    S('U', 1, 'นกอินทรี', '🦅', { pet: 7, every: 2, crit: 0.1, ranged: true }, 'โฉบจากฟ้า ชี้จุดอ่อน (คริติคอลง่ายขึ้น)'),
    S('U', 2, 'หมี', '🐻', { pet: 13, every: 3 }, 'ตบหนักแต่นาน ๆ ที'),
    S('R', 0, 'ยูนิคอร์น', '🦄', { petHeal: 9, every: 3 }, 'ฮีลเจ้าของทุก 3 เทิร์น'),
    S('R', 1, 'ฟีนิกซ์', '🐦‍🔥', { pet: 8, every: 2, el: 'fire', revive: 0.3, ranged: true }, 'พ่นไฟ + ชุบชีวิตเจ้าของ 1 ครั้ง (30% HP)'),
    S('L', 0, 'มังกรทอง', '🐲', { pet: 16, every: 2, el: 'fire', ranged: true }, 'พ่นไฟแรงทุก 2 เทิร์น'),
  ] },
  { key: 'ult', title: 'ท่าไม้ตาย', slots: [
    S('C', 0, 'หมัดรัว', '👊', { ult: 'hits', n: 3, dmg: 7 }, 'ต่อย 3 ครั้ง'),
    S('C', 1, 'เตะหมุน', '🦶', { ult: 'hit', dmg: 18 }, 'เตะแรงครั้งเดียว'),
    S('C', 2, 'ปาเก้าอี้', '🪑', { ult: 'hit', dmg: 15, stun: 0.3 }, 'ปาโดนหัว มึนเสียเทิร์นได้'),
    S('C', 3, 'ตะโกนขู่', '📢', { ult: 'scare', turns: 2 }, 'ศัตรูตีเบาลง 40% 2 เทิร์น'),
    S('U', 0, 'พุ่งชนเต็มแรง', '💨', { ult: 'hit', dmg: 24, recoil: 6 }, 'แรงมาก แต่เจ็บตัวเองนิดหน่อย'),
    S('U', 1, 'กระโดดทุบพื้น', '💥', { ult: 'hit', dmg: 21, stun: 0.4, ground: true }, 'แผ่นดินไหว (ตัวที่บินอยู่ไม่โดน)'),
    S('U', 2, 'แยกร่าง', '👥', { ult: 'clone', turns: 2 }, 'หลบได้ครึ่งหนึ่ง 2 เทิร์น'),
    S('R', 0, 'ระเบิดพลัง', '💣', { ult: 'hit', dmg: 32, elFromPower: true }, 'ระเบิดพลังธาตุของตัวเอง'),
    S('R', 1, 'เรียกอุกกาบาต', '☄️', { ult: 'meteor', dmg: 40 }, 'แรงสุด แต่ต้องรอ 1 เทิร์นกว่าจะตกลงมา'),
    S('L', 0, 'ร่างที่สอง', '🌟', { ult: 'awaken', heal: 0.4, atkMul: 1.5 }, 'ฟื้นเลือด 40% + แรงขึ้น 1.5 เท่าจนจบเกม'),
  ] },
];
for (const w of WHEELS_V2) {
  const sum = w.slots.reduce((a, s) => a + s.weight, 0);
  if (sum !== 100) throw new Error(`wheel ${w.key} weights add to ${sum}`);
}

// Element matchups (attacker element -> defender element -> multiplier). Defender element = their power.
export const ELEMENT = {
  water: { fire: 1.5 },               // น้ำดับไฟ
  fire: { ice: 1.5 },                 // ไฟละลายน้ำแข็ง
  ice: { water: 1.5 },                // น้ำแข็งแช่แข็งน้ำ
  lightning: { water: 1.5, earth: 0.5 }, // สายฟ้าช็อตน้ำ, ดินเป็นสายดิน
  wind: { poison: 1.5 },              // ลมพัดพิษกระจาย
  earth: { lightning: 1.5 },          // ดินกันไฟฟ้าแล้วสวนกลับ
  light: { dark: 1.5 },
  dark: { light: 1.5 },
};

// ---------------------------------------------------------------- random (re-checkable)
// The seed comes from a real random source (crypto) and is saved with the result, so anyone can re-run it.
export function rngFromSeed(hex) {
  let a = parseInt(hex.slice(0, 8), 16) >>> 0, b = parseInt(hex.slice(8, 16), 16) >>> 0,
      c = parseInt(hex.slice(16, 24), 16) >>> 0, d = parseInt(hex.slice(24, 32), 16) >>> 0;
  return function sfc32() {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0;
    return (t >>> 0) / 4294967296;
  };
}
export function pickWeighted(slots, r) {
  const total = slots.reduce((a, s) => a + s.weight, 0);
  let x = r * total;
  for (const s of slots) { if ((x -= s.weight) < 0) return s; }
  return slots[slots.length - 1];
}

// Roll all 5 wheels for each fighter, alternating like the video (A wheel 1, B wheel 1, A wheel 2 ...).
// Pity: on the LAST wheel, a fighter who has no rare yet spins a wheel limited to rare slots (same relative odds).
export function rollFighters(names, rand) {
  const out = names.map((name) => ({ name, picks: [], pity: false }));
  WHEELS_V2.forEach((w, k) => {
    for (const f of out) {
      const last = k === WHEELS_V2.length - 1;
      const needPity = last && !f.picks.some((p) => isRare(p.slot));
      const pool = needPity ? w.slots.filter(isRare) : w.slots;
      const r = rand();
      const slot = pickWeighted(pool, r);
      if (needPity) f.pity = true;
      f.picks.push({ wheel: w.key, title: w.title, slot, index: w.slots.indexOf(slot), pity: needPity, r });
    }
  });
  return out;
}

// ---------------------------------------------------------------- battle
// Everyone starts from the same BASE_HP, then the rolled race moves it up or down: race.hp is a % of the base
// (human 100 = 200 HP, goblin 85 = 170 HP, dragon 155 = 310 HP). Heals and poison scale with it so they keep their weight.
// EP2 was rolled with a base of 170 (see roll.mjs, which re-checks it with that number).
export const BASE_HP = 200;
export const raceHp = (race, baseHp = BASE_HP) => Math.round(race.hp * (baseHp / 100));
// Viewer bonus (from EP3): a viewer challenger starts with more HP so they win about 60% against Ohm/Red.
// The wheels and the fight rules stay the same for both sides. It is an open rule: tell the audience in the clip and caption.
export const VIEWER_HP_BONUS = 1.16;
export const HOST_NAMES = ['โอม', 'เรด'];
// the viewer = the one name that is not a host; null when there is none or when both are viewers (then it is 50/50)
export const findViewer = (names) => { const v = names.filter((n) => !HOST_NAMES.includes(n)); return v.length === 1 ? v[0] : null; };
export function buildFighter({ name, picks }, baseHp = BASE_HP, hpBonus = 1) {
  const [race, power, weapon, pet, ult] = picks.map((p) => p.slot);
  return {
    name, race, power, weapon, pet, ult,
    maxHp: Math.round(raceHp(race, baseHp) * hpBonus), hp: Math.round(raceHp(race, baseHp) * hpBonus),
    atk: race.atk, def: race.def + (power.def || 0) + (weapon.def || 0),
    spd: race.spd + (power.spd || 0) + (weapon.spd || 0),
    dodge: (race.dodge || 0) + (power.dodge || 0) + (pet.dodge || 0),
    el: power.el, flying: !!race.flying,
    status: { skip: 0, poison: 0, scared: 0, clone: 0, slow: 0 },
    used: { ult: false, heal: false, timestop: false, revive: false }, meteorIn: 0, awaken: false,
  };
}

function mult(att, def, el) {
  let m = 1;
  if (el && ELEMENT[el] && ELEMENT[el][def.el]) m *= ELEMENT[el][def.el];
  if (el && def.race.weak && def.race.weak[el]) m *= def.race.weak[el];
  if (el && def.race.resist && def.race.resist[el]) m *= def.race.resist[el];
  if (el && att.race.boost && att.race.boost[el]) m *= att.race.boost[el];
  return m;
}

// Fight until one falls (max 20 rounds; then the one with more HP % wins). Returns a log of events for the video.
export function simulateBattle(picksA, picksB, rand, { maxRounds = 20, baseHp = BASE_HP, viewer = null, viewerHpBonus = VIEWER_HP_BONUS } = {}) {
  const bonus = (p) => (viewer && p.name === viewer ? viewerHpBonus : 1);
  const A = buildFighter(picksA, baseHp, bonus(picksA)), B = buildFighter(picksB, baseHp, bonus(picksB)), HP_SCALE = baseHp / 100;
  const log = [];
  const ev = (e) => log.push(e);
  const roll = (p) => rand() < p;
  const vary = () => 0.88 + rand() * 0.24;

  function damage(att, def, base, { el = null, ranged = false, sure = false, pierce = 0, ground = false, kind }) {
    if (ground && def.flying) { ev({ t: 'miss', who: att.name, kind, why: 'บินอยู่ ไม่โดนแผ่นดินไหว' }); return 0; }
    const dodge = sure ? 0 : Math.min(0.6, def.dodge + (def.status.clone ? 0.5 : 0) + (def.flying && !ranged ? 0.1 : 0)); // flyers dodge melee more
    if (!sure && roll(dodge)) { ev({ t: 'dodge', who: def.name, from: att.name, kind }); return 0; }
    if (def.weapon.block && roll(def.weapon.block)) { ev({ t: 'block', who: def.name, from: att.name, kind }); return 0; }
    let atk = att.atk * (att.awaken ? att.ult.atkMul : 1) * (att.status.scared ? 0.6 : 1);
    if (att.race.rage && att.hp / att.maxHp < 0.3) atk *= 1.5;
    const m = mult(att, def, el) * (el && el !== 'time' && att.race.magic && kind === 'power' ? att.race.magic : 1);
    const crit = roll(0.08 + (att.pet.crit || 0));
    let dmg = (base + atk * 0.6) * m * vary() * (crit ? 1.5 : 1) - def.def * 0.45 * (1 - pierce);
    dmg = Math.max(2, Math.round(dmg));
    def.hp = Math.max(0, def.hp - dmg);
    ev({ t: 'hit', who: att.name, to: def.name, kind, dmg, el, mult: +m.toFixed(2), crit, hpLeft: def.hp });
    if (att.race.lifesteal && dmg > 0) { const h = Math.round(dmg * att.race.lifesteal); att.hp = Math.min(att.maxHp, att.hp + h); ev({ t: 'heal', who: att.name, amount: h, why: 'ดูดเลือด' }); }
    return dmg;
  }

  function checkDown(def) {
    if (def.hp > 0) return false;
    if (def.pet.revive && !def.used.revive) {
      def.used.revive = true; def.hp = Math.round(def.maxHp * def.pet.revive);
      ev({ t: 'revive', who: def.name, hp: def.hp, why: 'ฟีนิกซ์ชุบชีวิต' }); return false;
    }
    ev({ t: 'ko', who: def.name }); return true;
  }

  function act(att, def, round) {
    if (att.status.skip > 0) { att.status.skip--; ev({ t: 'skip', who: att.name }); return false; }
    // ultimate: once, when HP <= 40%
    if (!att.used.ult && att.hp / att.maxHp <= 0.4) {
      att.used.ult = true; const u = att.ult; ev({ t: 'ult', who: att.name, name: u.label });
      if (u.ult === 'hit' || u.ult === 'hits') {
        for (let i = 0; i < (u.n || 1); i++) {
          damage(att, def, u.dmg, { kind: 'ult', el: u.elFromPower ? att.el : null, ground: u.ground });
          if (checkDown(def)) return true;
        }
        if (u.stun && roll(u.stun)) { def.status.skip = 1; ev({ t: 'stun', who: def.name }); }
        if (u.recoil) { att.hp = Math.max(1, att.hp - u.recoil); ev({ t: 'recoil', who: att.name, dmg: u.recoil }); }
      } else if (u.ult === 'scare') { def.status.scared = u.turns; ev({ t: 'scared', who: def.name }); }
      else if (u.ult === 'clone') { att.status.clone = u.turns; ev({ t: 'clone', who: att.name }); }
      else if (u.ult === 'meteor') { att.meteorIn = 1; ev({ t: 'meteor_call', who: att.name }); }
      else if (u.ult === 'awaken') { const h = Math.round(att.maxHp * u.heal); att.hp = Math.min(att.maxHp, att.hp + h); att.awaken = true; ev({ t: 'awaken', who: att.name, heal: h }); }
      return false;
    }
    // light: heal once when below half
    if (att.power.heal && !att.used.heal && att.hp / att.maxHp < 0.5) {
      att.used.heal = true; const h = Math.round(att.power.heal * HP_SCALE); att.hp = Math.min(att.maxHp, att.hp + h); ev({ t: 'heal', who: att.name, amount: h, why: 'พลังแสง' }); return false;
    }
    // time stop: once, at the start of the fight
    if (att.power.timestop && !att.used.timestop) {
      att.used.timestop = true; def.status.skip = att.power.timestop; ev({ t: 'timestop', who: att.name, to: def.name }); return false;
    }
    // alternate: odd rounds weapon, even rounds power
    if (round % 2 === 1) {
      const w = att.weapon;
      damage(att, def, w.dmg, { kind: 'weapon', el: w.el || null, ranged: w.ranged, sure: w.sure, pierce: w.pierce || 0 });
      if (checkDown(def)) return true;
      if (w.slip && def.status.skip === 0 && roll(w.slip)) { def.status.skip = 1; ev({ t: 'slip', who: def.name }); }
    } else {
      const p = att.power;
      const dmg = damage(att, def, p.pow, { kind: 'power', el: p.el });
      if (checkDown(def)) return true;
      if (dmg && p.freeze && roll(p.freeze)) { def.status.skip = 1; ev({ t: 'freeze', who: def.name }); }
      if (dmg && p.stun && roll(p.stun)) { def.status.skip = 1; ev({ t: 'stun', who: def.name }); }
      if (dmg && p.poison && !(def.race.immune || []).includes('poison')) { def.status.poison = 3; ev({ t: 'poisoned', who: def.name }); }
      if (dmg && p.drain) { const h = Math.round(dmg * p.drain); att.hp = Math.min(att.maxHp, att.hp + h); ev({ t: 'heal', who: att.name, amount: h, why: 'ดูดพลังความมืด' }); }
    }
    // pet assist
    const pt = att.pet;
    if (round % pt.every === 0) {
      if (pt.petHeal) { const h = Math.round(pt.petHeal * HP_SCALE); att.hp = Math.min(att.maxHp, att.hp + h); ev({ t: 'heal', who: att.name, amount: h, why: pt.label }); }
      else { damage(att, def, pt.pet, { kind: 'pet', el: pt.el || null, ranged: pt.ranged }); if (checkDown(def)) return true; }
      if (pt.slow) { def.status.slow = 2; }
    }
    return false;
  }

  function endOfRound(f) {
    if (f.status.poison > 0 && f.hp > 0) {
      const d = (f.power.el === 'wind') ? 0 : Math.round(5 * HP_SCALE); f.status.poison--;
      if (d) { f.hp = Math.max(0, f.hp - d); ev({ t: 'poison', who: f.name, dmg: d, hpLeft: f.hp }); }
    }
    if (f.race.regen && f.hp > 0) { const h = Math.round(f.race.regen * HP_SCALE); f.hp = Math.min(f.maxHp, f.hp + h); ev({ t: 'heal', who: f.name, amount: h, why: 'สไลม์ฟื้นตัว' }); }
    for (const k of ['scared', 'clone', 'slow']) if (f.status[k] > 0) f.status[k]--;
  }

  let winner = null;
  for (let round = 1; round <= maxRounds && !winner; round++) {
    const sa = A.spd - (A.status.slow ? 2 : 0), sb = B.spd - (B.status.slow ? 2 : 0);
    const order = sa > sb || (sa === sb && rand() < 0.5) ? [A, B] : [B, A];
    ev({ t: 'round', n: round, first: order[0].name });
    for (const att of order) {
      const def = att === A ? B : A;
      if (att.meteorIn > 0 && --att.meteorIn === 0) { ev({ t: 'meteor_hit', who: att.name }); damage(att, def, att.ult.dmg, { kind: 'ult', sure: true }); if (checkDown(def)) { winner = att; break; } }
      if (act(att, def, round)) { winner = att; break; }
    }
    if (!winner) for (const f of [A, B]) { endOfRound(f); if (f.hp <= 0 && checkDown(f)) { winner = f === A ? B : A; break; } }
  }
  let byDecision = false;
  if (!winner) { byDecision = true; winner = A.hp / A.maxHp >= B.hp / B.maxHp ? A : B; ev({ t: 'decision', who: winner.name }); }
  return { winner: winner.name, byDecision, rounds: log.filter((e) => e.t === 'round').length, final: { [A.name]: A.hp, [B.name]: B.hp }, maxHp: { [A.name]: A.maxHp, [B.name]: B.maxHp }, log };
}
