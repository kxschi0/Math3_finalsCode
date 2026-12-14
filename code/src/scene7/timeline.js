// Scene 7: THE ALTERED SYSTEM. 30 fps. Pure data: every value is a function of the frame.
import { ease, clamp } from "../scene6/timeline";
export { ease, clamp };

export const BEATS = [
  ["study", 105], ["notice", 200], ["add", 180], ["compare", 180], ["toFlash", 20],
  ["flash", 330], ["connect", 105], ["realize", 270], ["whip", 24], ["vault", 66],
];
export const AT = {}; // AT.id = [from, to]
export const DURATION = BEATS.reduce((from, [id, len]) => { AT[id] = [from, from + len]; return from + len; }, 0);

// ---- dialogue: approved lines only. The Tito lines repeat his Scene 5 wording verbatim. ----
const b = (id, off, len, who, text) => [AT[id][0] + off, AT[id][0] + off + len, who, text];
export const SUBS = [
  b("notice", 10, 72, "pia", "Row 3 ay Row 1 plus Row 2."),
  b("notice", 90, 104, "pia", "Kaya dapat 6 + 17 = 23, hindi 24."),
  b("flash", 18, 72, "tito", "Simple lang naman ang alibi card ko."),
  b("flash", 100, 92, "tito", "Doble ng number ni Renz, bawas ang sa akin,"),
  b("flash", 200, 100, "tito", "dagdag ang kay Jordan… katumbas ng tatlo."),
  b("realize", 14, 66, "pia", "Hindi 'yan ang card ni Tito."),
  b("realize", 100, 90, "pia", "Hindi lang nagkamali sa pagkopya si Jordan."),
  b("realize", 208, 56, "pia", "Pinalitan niya ang system!"),
];
export const VOICES = SUBS.map(([a]) => [a, null]); // put a file from public/audio/ beside a frame

export const voice = (f, who) => SUBS.reduce((m, [a, z, w]) => (w === who
  ? Math.max(m, ease(f, a, a + 6) * (1 - ease(f, z - 8, z))) : m), 0);

// 0..1 amount of the sepia flashback
export const sepia = (f) => ease(f, AT.toFlash[0], AT.toFlash[1]) * (1 - ease(f, AT.flash[1] - 12, AT.flash[1]));
export const inFlash = (f) => f >= AT.flash[0] && f < AT.flash[1];
// 0..1 progress of the whip pan
export const whip = (f) => ease(f, AT.whip[0], AT.whip[1]);

// ---- staging (hall coordinates) ----
export const PIA_POS = [-3.6, 0.6];      // in front of the board, screen right of the matrix
export const BOARD_AT = [0.7, 9];
export const WINDOW = [24, 9, -6];       // east window direction; nudge if it misses the frame

// ---- camera: [from, to, pos0, look0, fov0, pos1, look1, fov1] ----
const on = (who, dx, dy, dz) => (f, W) => [W[who][0] + dx, W[who][1] + dy, W[who][2] + dz];
const FRONT = [0.7, 7.4, -6.6], LOOK = [0.7, 8.4, 9]; // look high: board sits below the math card
const A = AT;
export const SHOTS = [
  // Pia studies: three-quarter close-up, then over her shoulder to the rows
  [0, 60, on("piaHead", -2.2, 0.1, 4.6), on("piaHead", 0, 0, 0), 28, on("piaHead", -1.8, 0.1, 4.0), on("piaHead", 0, 0, 0), 25],
  [60, A.study[1], [-7.5, 8, -5.5], [0.4, 7.4, 9], 50, [-7, 7.9, -4.6], [0.4, 7.4, 9], 46],
  [A.notice[0], A.notice[1], FRONT, [0.7, 7.6, 9], 56, [0.7, 7.3, -5.2], [0.7, 7.4, 9], 52],
  [A.add[0], A.add[1], FRONT, LOOK, 58, [0.7, 7.4, -5.8], LOOK, 56],
  [A.compare[0], A.compare[1], [0.7, 7.4, -5.8], LOOK, 56, [0.2, 7.3, -3.8], LOOK, 50],
  [A.toFlash[0], A.toFlash[1], on("piaHead", 1.4, 0.1, 4.2), on("piaHead", 0, 0, 0), 26, on("piaHead", 1.2, 0.1, 3.6), on("piaHead", 0, 0, 0), 22],
  // flashback: one slow push on Tito; look above his head so the face sits under the card
  [A.flash[0], A.flash[1], on("titoHead", -4.0, 0.2, 6.0), on("titoHead", 0, 0.6, 0), 30, on("titoHead", -3.2, 0.1, 4.8), on("titoHead", 0, 0.5, 0), 27],
  [A.connect[0], A.connect[1], on("piaHead", -1.6, 0.1, 4.4), on("piaHead", 0, 0, 0), 26, on("piaHead", -1.3, 0.1, 3.8), on("piaHead", 0, 0, 0), 23],
  [A.realize[0], A.realize[0] + 195, on("piaHead", 1.3, 0.1, 4.0), on("piaHead", 0, 0, 0), 25, on("piaHead", 1.0, 0.05, 3.4), on("piaHead", 0, 0, 0), 21],
  [A.realize[0] + 195, A.realize[1], on("piaHead", 0.5, 0, 3.2), on("piaHead", 0, 0, 0), 20, on("piaHead", 0.4, 0, 2.8), on("piaHead", 0, 0, 0), 17],
  // whip to the window, then hold on the golden light
  [A.whip[0], A.whip[1], on("piaHead", 0.4, 0, 2.8), on("piaHead", 0, 0, 0), 17, on("piaHead", -2, 0.5, 3), WINDOW, 40],
  [A.vault[0], A.vault[1], [8, 7.5, -5], WINDOW, 40, [10, 7.8, -5.2], WINDOW, 34],
];
