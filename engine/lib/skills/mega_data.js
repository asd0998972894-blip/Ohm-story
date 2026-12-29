// Mega skills, data only (three.js-free: the sound script reads it too): which giant every skill calls, its colours, and its time line.
// Time line of a skill: PRE seconds of casting (name card, seal, the giant rises) -> the old choreography -> the giant strikes at H, the skill's biggest hit -> aftermath.
//   MEGA[label] = { c: [bright, main, deep], g: [[template, options], ...] , air }     templates live in mega.js, air: the blast is a ball in the air instead of a dome on the floor
import { timeWarp } from '../brawl.js';
import { SKILLS } from './defs.js';
export const PRE = 1.3;
const C = { fire: [0xffc23a, 0xff6a10, 0xe02a08], gold: [0xffe27a, 0xffb020, 0xd86a08], red: [0xff8a6a, 0xff2a2a, 0xa00820], violet: [0xf07aff, 0xa03aff, 0x5a1ae0], blue: [0x9ae4ff, 0x2a9aff, 0x1a48e0], ice: [0x9aeaff, 0x30b8ff, 0x1a60e0], green: [0xd0ff7a, 0x6af02a, 0x1a9a28], teal: [0x6affd0, 0x12d098, 0x067a78], white: [0xffeaa0, 0xffc84a, 0xf08a20], storm: [0xfff07a, 0xffc81a, 0x4a6aff], dark: [0xc07aff, 0x6a1ad0, 0x2a0a70], pink: [0xffc0f0, 0xff6ad0, 0x8a5aff], earth: [0xffd08a, 0xff9a3a, 0xa8602a], steel: [0xb0dcff, 0x4a9aff, 0x2448c8] };
export const MEGA = {
  // เผ่า
  'นินจา': { c: C.red, air: 1, g: [['spinner', { m: 'shuriken', r: 9 }]] },
  'ก็อบลิน': { c: C.fire, g: [['drop', { m: 'bomb', r: 8 }]] },
  'โกเลม': { c: C.earth, g: [['avatar', { race: 'golem', solid: 0x8d8796, move: 'slam' }]] },
  'โครงกระดูก': { c: C.green, g: [['skull', { back: 1 }], ['spinner', { m: 'bone', r: 9 }]] },
  'หุ่นยนต์': { c: C.fire, g: [['avatar', { race: 'robot', move: 'chest' }], ['rockets', {}]] },
  'มนุษย์หมาป่า': { c: C.red, air: 1, g: [['moon', { col: 0xff3a2a }], ['beast', { pet: 'wolf', s: 5, mode: 'pounce', tint: 0x480006 }], ['claws', {}]] },
  'เอลฟ์': { c: C.teal, g: [['elements', {}]] },
  'แวมไพร์': { c: C.red, air: 1, g: [['moon', { col: 0xff1a2a }], ['beast', { pet: 'bird#bat', s: 7, mode: 'dive' }], ['bats', {}]] },
  'ปีศาจ': { c: C.red, g: [['avatar', { race: 'demon', move: 'slam' }], ['spikes', { col: 0x3a0a10, claw: 1 }]] },
  'มังกร': { c: C.fire, g: [['dragon', { kind: 'fire' }]] },
  // พลัง
  'ไฟ': { c: C.fire, g: [['orb', { k: 'fire', r: 7.5 }]] },
  'น้ำ': { c: C.blue, g: [['wave', { H: 16 }]] },
  'น้ำแข็ง': { c: C.ice, g: [['dragon', { kind: 'ice' }], ['spikes', { kind: 'ice', col: 0xc8f4ff }]] },
  'พิษ': { c: C.green, g: [['skull', { bite: 1 }]] },
  'สายฟ้า': { c: C.storm, g: [['storm', {}]] },
  'ลาวา': { c: C.fire, g: [['volcano', {}]] },
  'แรงโน้มถ่วง': { c: C.violet, g: [['drop', { m: 'planet', r: 10 }]] },
  'แสง': { c: C.white, g: [['heaven', {}]] },
  'ความมืด': { c: C.dark, g: [['tentacles', {}]] },
  'หยุดเวลา': { c: C.blue, air: 1, g: [['clock', {}], ['avatar', { move: 'slam' }]] },
  // อาวุธ
  'ดาบ': { c: C.steel, g: [['swing', { w: 'sword', s: 7.5 }]] },
  'โล่': { c: C.blue, air: 1, g: [['ram', { w: 'shield', s: 5.2 }]] },
  'โซ่ตะขอ': { c: C.steel, g: [['chains', {}]] },
  'ธนู': { c: C.white, air: 1, g: [['bow', { w: 'bow', s: 8 }]] },
  'ค้อนยักษ์': { c: C.earth, g: [['swing', { w: 'hammer', s: 7 }]] },
  'หอก': { c: C.gold, g: [['thrust', { w: 'spear', s: 7 }]] },
  'เคียวยมทูต': { c: C.teal, air: 1, g: [['skull', { back: 1 }], ['swing', { w: 'scythe', s: 4.6, flat: 1 }]] },
  'ดาบเพลิง': { c: C.fire, g: [['swing', { w: 'flamesword', s: 7.5, burn: 1 }]] },
  'ปืนเลเซอร์': { c: C.ice, air: 1, g: [['cannon', { w: 'laser', s: 6 }]] },
  'ดาบแสงจักรวาล': { c: C.violet, g: [['galaxy', {}], ['swing', { w: 'cosmic', s: 7.5, burn: 1 }]] },
  // คู่หู
  'แมว': { c: C.gold, air: 1, g: [['beast', { pet: 'cat', s: 8.5, mode: 'pounce' }], ['claws', {}]] },
  'หมา': { c: C.gold, g: [['beast', { pet: 'dog', s: 7, mode: 'pounce' }]] },
  'แมงป่องยักษ์': { c: C.green, g: [['beast', { pet: 'scorpion', s: 4.6, mode: 'sting' }]] },
  'ฉลามบก': { c: C.blue, g: [['shark', { s: 4.6 }]] },
  'หมาป่า': { c: C.steel, g: [['moon', { col: 0xd8e8ff }], ['beast', { pet: 'wolf', s: 5, mode: 'pounce' }]] },
  'นกอินทรี': { c: C.white, g: [['beast', { pet: 'eagle', s: 7, mode: 'dive' }]] },
  'หมี': { c: C.earth, g: [['beast', { pet: 'bear', s: 4.6, mode: 'slap' }]] },
  'ยูนิคอร์น': { c: C.pink, air: 1, g: [['beast', { pet: 'unicorn', s: 5, mode: 'beam' }]] },
  'ฟีนิกซ์': { c: C.fire, g: [['beast', { pet: 'phoenix', s: 8, mode: 'dive', burn: 1 }]] },
  'มังกรทอง': { c: C.gold, g: [['dragon', { kind: 'gold' }]] },
  // ไม้ตาย
  'หมัดรัว': { c: C.gold, air: 1, g: [['avatar', { move: 'slam' }], ['fists', {}]] },
  'เตะหมุน': { c: C.teal, g: [['tornado', {}]] },
  'พุ่งชนเต็มแรง': { c: C.blue, air: 1, g: [['comet', {}]] },
  'กระโดดทุบพื้น': { c: C.earth, g: [['avatar', { move: 'smash' }], ['spikes', { col: 0x8a7a80 }]] },
  'แยกร่าง': { c: C.blue, g: [['avatar', { move: 'slam' }], ['avatar', { move: 'slam', id: 2, side: 1 }]] },
  'หลุมดำ': { c: C.violet, air: 1, g: [['hole', { r: 8 }]] },
  'พายุดาบ': { c: C.steel, g: [['swords', { n: 9 }]] },
  'ระเบิดพลัง': { c: C.gold, g: [['nova', {}]] },
  'เรียกอุกกาบาต': { c: C.fire, g: [['drop', { m: 'fire', r: 11 }]] },
  'ร่างที่สอง': { c: C.white, g: [['avatar', { move: 'slam', wings: 1 }]] },
  // สกิลลับ
  'ราชันมังกรเพลิง': { c: C.fire, g: [['dragon', { kind: 'fire', s: 2.7 }]] },
  'ดาบภูเขาไฟ': { c: C.fire, g: [['volcano', { back: 1 }], ['swing', { p: 'bigsword#lava', s: 2.6, burn: 1 }]] },
  'ยมทูตเก็บวิญญาณ': { c: C.teal, air: 1, g: [['reaper', { s: 3.2 }]] },
  'นักฆ่าเงา': { c: C.red, air: 1, g: [['avatar', { race: 'ninja', w: 'sword', move: 'cut' }], ['skycut', {}]] },
  'เทพสายฟ้า': { c: C.storm, g: [['storm', {}], ['avatar', { w: 'spear', move: 'smash' }]] },
  'ดาวตกทมิฬ': { c: C.violet, g: [['drop', { m: 'violet', r: 13 }]] },
  'ทุบนรกแตก': { c: C.red, g: [['avatar', { race: 'demon', w: 'hammer', move: 'smash' }], ['volcano', { back: 1 }]] },
  'ฝูงล่าเนื้อ': { c: C.blue, air: 1, g: [['moon', { col: 0xbfe0ff }], ['pack', { s: 4.2 }]] },
  'พิษมรณะ': { c: C.green, g: [['beast', { pet: 'scorpion', s: 6, mode: 'sting' }], ['tentacles', { n: 4, col: 0x1a5a18 }]] },
  'สึนามิฉลาม': { c: C.blue, g: [['wave', { H: 17 }], ['shark', { s: 5.4, leap: 1 }]] },
};
export const colorsOf = (label) => MEGA[label].c;
// the big hit H: [time, x, height, strength]
export const bigOf = (s) => s.hits.filter((h) => h[4] !== 'guardA').reduce((m, h) => (h[3] > m[3] ? h : m));
export const megaWarp = (s) => {
  const H = bigOf(s)[0], end = Math.max(s.d, H + 1.15), stops = s.hits.filter((h) => h[3] >= 0.6 && h[0] < H - 0.25).map((h) => [h[0], h[3] >= 0.9 ? 0.07 : 0.04]).filter((h, i, L) => !i || h[0] - L[i - 1][0] > 0.12);
  const W = timeWarp({ stops: [...stops, [H, 0.16]], slow: [[H - 0.2, H, 0.5], [H, H + 0.35, 0.5]], end });
  return { H, end, duration: PRE + W.duration, fight: (t) => (t < PRE ? t - PRE : W.fight(t - PRE)), real: (f) => (f < 0 ? Math.max(0, PRE + f) : PRE + W.real(f)) };
};
{ const a = Object.keys(SKILLS), b = Object.keys(MEGA), miss = [...a.filter((k) => !MEGA[k]), ...b.filter((k) => !SKILLS[k])]; if (miss.length) throw new Error('mega skills do not match the wheels: ' + miss.join(', ')); }
