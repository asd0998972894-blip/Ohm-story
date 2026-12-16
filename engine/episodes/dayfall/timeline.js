// Dayfall timeline: shot cut points on the narration clock (seconds), from audio_timing.json.
// Retiming the episode = edit these numbers only; every shot reads its duration from here.
export const CUTS = [
  ['s01', 0.0, 'Hook: tower clock ticks then stops, pull back to the town at sunset'],
  ['s02', 6.65, 'Aerial over the rooftops at sunset, crane down toward the street'],
  ['s03', 12.45, 'Ohm walks up the road and through the town gate (sign: เดย์ฟอลล์)'],
  ['s04', 21.0, 'Ohm notices the big notice board, over-shoulder push-in'],
  ['s05', 28.75, 'Board close-up, rule 1 lights up'],
  ['s06', 34.15, 'Rule 2, tilt up to the sun sinking behind the roofs (sunset -> dusk)'],
  ['s07', 43.25, 'Rule 3 on the board'],
  ['s08', 47.45, 'Ohm close-up reading; townspeople hurry home behind him'],
  ['s09', 51.1, 'Rule 4, dolly back to Ohm small in front of the board (dusk)'],
  ['s10', 57.35, 'Ohm shrugs it off and walks away; street lamps come on'],
  ['s11', 63.5, 'Restaurant at night: warm, diners, Ohm eating, waiter comes over'],
  ['s12', 71.45, 'Ohm casually says the forbidden line to the waiter'],
  ['s13', 75.15, 'Everyone freezes and turns to look at Ohm; light goes cold'],
  ['s14', 79.7, 'The waiter slowly turns and whispers'],
  ['s15', 87.4, 'Wall clocks: pendulums and second hands stop together'],
  ['s16', 91.95, 'Ohm runs through the night street'],
  ['s17', 94.55, 'Hotel room: Ohm at the window, over-shoulder push'],
  ['s18', 99.3, 'High angle: the whole town standing frozen in the street'],
  ['s19', 104.15, 'The bell swings and tolls, red flash'],
  ['s20', 108.7, 'An old man comes into the room'],
  ['s21', 114.4, 'The old man explains (30 years in the same day)'],
  ['s22', 118.45, 'Time loop: the same day spins past the clock tower, then stops'],
  ['s23', 125.3, 'A frozen townsperson fades away (erased from tomorrow)'],
  ['s24', 130.15, 'Ohm asks how to fix the town; the old man looks down'],
  ['s25', 138.15, 'Old man close-up: someone must stay for everyone'],
  ['s26', 142.3, 'Ohm at the window decides: closes his eyes, nods'],
  ['s27', 145.1, 'Dawn: the tower clock starts moving again'],
  ['s28', 149.05, 'Morning: people pour out of their houses, cheering'],
  ['s29', 153.0, 'Guest book: Ohm\'s name fades from the page'],
  ['s30', 157.85, 'Ohm alone in a grey frozen street; bright ghosts of tomorrow walk past'],
  ['s31', 161.0, 'Final: Ohm on the clock tower, camera pulls away; clock stops'],
];
export const END = 170.0;
export function span(id) {
  const i = CUTS.findIndex((c) => c[0] === id);
  return [CUTS[i][1], i + 1 < CUTS.length ? CUTS[i + 1][1] : END];
}
export const dur = (id) => { const [a, b] = span(id); return +(b - a).toFixed(3); };
// narration time -> local shot time
export const at = (id, abs) => abs - span(id)[0];
