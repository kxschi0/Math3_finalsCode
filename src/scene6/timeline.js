// Scene 6: ZERO EQUALS ONE. 30 fps. Pure data and pure functions: every value is a function of the frame.
// Each beat is [id, length in frames]. Change a length and everything after it moves with it.
// The final-plan estimate (about 30 s) is NOT a cap: the full row reduction, Pia's explanation and the
// objection need room, so this scene runs longer on purpose.
export const BEATS = [
  ["establish", 120], ["mayor", 220], ["nervous", 120], ["admit", 240], ["erase", 150], ["matrix", 150],
  ["op1", 270], ["op2", 270], ["op3", 270], ["reveal", 150], ["siren", 120], ["kiko", 120],
  ["zero", 210], ["meaning", 450], ["jordan", 150], ["crowd", 150], ["objection", 520],
  ["mayor2", 200], ["renz", 230], ["pushin", 210], ["black", 30],
];

export const AT = {}; // AT.id = [from, to]
export const DURATION = BEATS.reduce((from, [id, len]) => { AT[id] = [from, from + len]; return from + len; }, 0);

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = (f, a, b) => { const u = clamp((f - a) / (b - a), 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const within = (f, id) => f >= AT[id][0] && f < AT[id][1];
export const since = (f, id) => f - AT[id][0];

// ---- layout (local hall coordinates, same as Scenes 2 and 3) -----------------------------------
export const JB_HOME = [6.4, 8.1];   // Jordan beside the matrix (his right hand lands near the row labels)
export const JB_CELL = [-0.2, 8.1];  // Jordan in front of the last column
export const PIA_END = [14.4, -4.4]; // Pia beside Renz's cell
export const CARDS = [5.5, 8.5];     // the card table beside the board
export const SIREN_LEN = 150;
export const SIREN = [AT.siren[0], AT.siren[0] + SIREN_LEN];

// 0..1 red-light level: fast attack, pulsing, slow release. Never reaches full so the matrix stays readable.
export const sirenLevel = (f) => {
  const env = ease(f, SIREN[0], SIREN[0] + 4) * (1 - ease(f, SIREN[1] - 36, SIREN[1]));
  return env * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(((f - SIREN[0]) * Math.PI * 2) / 20)));
};

// ---- dialogue -----------------------------------------------------------------------------------
// CORE = lines quoted verbatim from the approved plan (Jordan's "Row 1...", Pia's objection, Renz's final line).
// BRIDGE = the remaining lines, using the original screenplay wording (math and explanations) or the approved
// plan wording (shortened story lines). No invented dialogue.
export const SHOW_BRIDGE_LINES = true;
const b = (id, off, len, who, text) => [AT[id][0] + off, AT[id][0] + off + len, who, text];

const CORE = [
  b("jordan", 30, 60, "jordan", "Row 1. Ang card ni Renz."),
  b("objection", 6, 84, "pia", "Hindi gano'n ang ibig sabihin niyan!"),
  b("objection", 96, 80, "pia", "Ang [0 0 0 | 1] ay nangangahulugang"),
  b("objection", 176, 76, "pia", "nagkokontrahan ang mga equations."),
  b("objection", 262, 113, "pia", "Hindi nito sinasabi kung aling equation ang mali!"),
  b("renz", 30, 40, "renz", "Suriin mo."),
  b("renz", 78, 26, "renz", "Suriin mo. Ang."),
  b("renz", 112, 26, "renz", "Suriin mo. Ang. Mga."),
  b("renz", 146, 56, "renz", "Suriin mo. Ang. Mga. Card."),
];

// Wording follows the original screenplay (math/explanations) and the approved Stage 1 plan (shortened story lines).
// No invented lines. Beat lengths are unchanged, so every animation, camera and board event keeps its frame.
const BRIDGE = [
  b("mayor", 30, 100, "augie", "Darating bukas ng umaga ang verifier."),
  b("admit", 8, 70, "jordan", "Nagkamali ako sa pagkopya."),
  b("admit", 110, 64, "jordan", "Hindi 23. 24 pala."),
  // Jordan's row-reduction explanation (original wording), timed to the board: results land at +150 of each beat
  b("op1", 4, 76, "jordan", "Pareho lang ang gagawin nating moves."),
  b("op1", 84, 128, "jordan", "−2r1 + r2 → r2, kaya makukuha natin ang (0, 1, 2, 5)."),
  b("op2", 40, 112, "jordan", "−3r1 + r3 → r3 naman ay magiging (0, 1, 2, 6)."),
  b("op3", 10, 80, "jordan", "Pagkatapos, −r2 + r3 → r3…"),
  b("kiko", 14, 62, "kiko", "Bakit tumunog ang alarm?!"),
  // Pia's original explanation, one sentence per subtitle, continuing across the zero and meaning beats
  b("zero", 8, 112, "pia", "Ang sinasabi ng huling row ay 0x + 0y + 0z = 1."),
  b("zero", 128, 132, "pia", "Kahit anong i-multiply mo sa zero, zero pa rin ang sagot."),
  b("meaning", 58, 100, "pia", "Kaya ang ibig sabihin talaga nito ay 0 = 1."),
  b("meaning", 166, 44, "pia", "Imposible 'yan."),
  b("meaning", 218, 66, "pia", "Walang solution ang system."),
  b("meaning", 304, 56, "pia", "Inconsistent ito."),
  b("crowd", 14, 80, "crowd", "IKAW! IKAW! IKAW!"),
  b("mayor2", 12, 140, "augie", "Aalisin siya paglubog ng araw, at susunugin ang mga card."),
];
export const SUBS = [...(SHOW_BRIDGE_LINES ? BRIDGE : []), ...CORE].sort((x, y) => x[0] - y[0]);

export const speaking = (f, who) => SUBS.some(([a, z, w]) => w === who && f >= a && f < z);
// 0..1 voice level with soft edges, so heads and arms never snap.
export const voice = (f, who) => SUBS.reduce((m, [a, z, w]) => (w === who
  ? Math.max(m, ease(f, a, a + 6) * (1 - ease(f, z - 8, z))) : m), 0);

// Voice recordings: put a file name from public/audio/ next to a start frame.
export const VOICES = SUBS.map(([a]) => [a, null]);

// ---- Jordan's walking ------------------------------------------------------------------------------
// Keyed path [[frame, x, z], ...]; returns position, walk weight, walk phase and the point he is heading to.
export const walk = (f, keys) => {
  let x = keys[0][1], z = keys[0][2], moving = 0, dir = null, walked = 0;
  for (let i = 1; i < keys.length; i++) {
    const [fa, xa, za] = keys[i - 1], [fb, xb, zb] = keys[i];
    const dist = Math.hypot(xb - xa, zb - za);
    const k = ease(f, fa, fb);
    if (f >= fa) { x = xa + (xb - xa) * k; z = za + (zb - za) * k; }
    if (dist > 0.01 && f >= fa && f < fb) { moving = Math.min(1, (f - fa) / 6, (fb - f) / 6); dir = [xb, zb]; }
    walked += dist * k;
  }
  return { x, z, moving, dir, phase: walked * 0.9 };
};
const A = AT;
export const JORDAN_PATH = [
  [0, ...JB_HOME],
  [A.admit[0] + 196, ...JB_HOME], [A.erase[0] + 22, ...JB_CELL],            // to the 23
  [A.erase[0] + 112, ...JB_CELL], [A.matrix[0] + 10, ...JB_HOME],           // back beside the matrix
  [A.op3[0] + 196, ...JB_HOME], [A.reveal[0] + 16, ...JB_CELL],             // to the last column
  [A.siren[0] + 70, ...JB_CELL], [A.zero[0] + 40, ...JB_HOME],              // back, composed
];
export const PIA_PATH = [
  [0, -3.2, -9.0],
  [A.objection[0], -3.2, -9.0], [A.objection[0] + 24, -3.2, -7.6],           // she steps forward to object
  [A.mayor2[0] + 24, -3.2, -7.6], [A.renz[0] + 6, PIA_END[0], PIA_END[1]],  // then crosses to Renz
];

// What Jordan's right arm is doing at the board. Returns { row, w } with row 0..2 (0 = highest) and weight 0..1.
export const REACH = [[0, 2.9], [1, 2.5], [2, 2.1]]; // arm angle (radians) that puts the hand at row 1, 2, 3
export const jordanReach = (f) => {
  const e = AT.erase[0], r = AT.reveal[0];
  const rows = [
    [e + 22, e + 108, 2, 8],
    [AT.op1[0] + 16, AT.op1[0] + 150, 1, 12],
    [AT.op2[0] + 16, AT.op2[0] + 150, 2, 12],
    [AT.op3[0] + 16, AT.op3[0] + 150, 2, 12],
    [r + 18, r + 164, 2, 14],
    [AT.jordan[0] + 14, AT.jordan[0] + 96, 0, 8],
  ];
  let best = { row: 2, w: 0 };
  for (const [a, z, row, edge] of rows) {
    const w = ease(f, a, a + edge) * (1 - ease(f, z - edge, z));
    if (w > best.w) best = { row, w };
  }
  return best;
};
// writing (0..1) separates scribbling from pointing/tapping
export const jordanWriting = (f) => Math.max(
  ease(f, AT.erase[0] + 84, AT.erase[0] + 90) * (1 - ease(f, AT.erase[0] + 106, AT.erase[0] + 112)),
  ease(f, AT.op1[0] + 100, AT.op1[0] + 110) * (1 - ease(f, AT.op1[0] + 146, AT.op1[0] + 152)),
  ease(f, AT.op2[0] + 100, AT.op2[0] + 110) * (1 - ease(f, AT.op2[0] + 146, AT.op2[0] + 152)),
  ease(f, AT.op3[0] + 100, AT.op3[0] + 110) * (1 - ease(f, AT.op3[0] + 146, AT.op3[0] + 152)),
  ease(f, AT.reveal[0] + 100, AT.reveal[0] + 108) * (1 - ease(f, AT.siren[0] + 4, AT.siren[0] + 14)));

// ---- camera ------------------------------------------------------------------------------------------
// [from, to, pos0, look0, fov0, pos1, look1, fov1]. pos/look are [x, y, z] or (f, W) => [x, y, z],
// where W holds live world positions: jordanHead, jordanHand, piaHead, kikoHead, renzHead, augieHead.
// Board shots stay about 15 units from the board so the whole matrix fits the 9:16 frame; the math panel sits above it.
const on = (who, dx, dy, dz) => (f, W) => [W[who][0] + dx, W[who][1] + dy, W[who][2] + dz];
const at = (who) => (f, W) => W[who];
const BOARD_FRONT = [0.7, 7.4, -6.6], BOARD_LOOK = [0.7, 7.5, 9];
const CELL_LOOK = [-1.75, 6.65, 8.94]; // centre of the last cell in row 3
const e0 = AT.erase[0], r0 = AT.reveal[0], s0 = AT.siren[0], o0 = AT.objection[0], pu = AT.pushin;
const dirToCards = (() => { const dx = CARDS[0] - PIA_END[0], dz = CARDS[1] - PIA_END[1], n = Math.hypot(dx, dz); return [dx / n, dz / n]; })();
const faceAt = (d) => (f, W) => [W.piaHead[0] + dirToCards[0] * d, W.piaHead[1], W.piaHead[2] + dirToCards[1] * d];

export const SHOTS = [
  // 1. wide: the bigger, angrier crowd, Jordan small at the board
  [AT.establish[0], AT.establish[1], [5.5, 7.2, -19.5], [0.7, 5.8, 0], 54, [3, 6.8, -17.5], [0.7, 5.8, 0], 50],
  // 2. Mayor announces the verifier
  [AT.mayor[0], AT.mayor[1], [-3, 6.3, -2.6], [-9.3, 5.8, 6], 36, [-4.5, 6.2, -1.2], [-9.3, 5.8, 6], 30],
  // 3. Jordan, nervous: face, then the chalk crumbling in his hand
  [AT.nervous[0], AT.nervous[0] + 62, on("jordanHead", -1.6, 0.1, -4.4), at("jordanHead"), 26, on("jordanHead", -1.3, 0.05, -3.8), at("jordanHead"), 21],
  [AT.nervous[0] + 62, AT.nervous[1], on("jordanHand", -1.0, 0.6, -2.7), at("jordanHand"), 16, on("jordanHand", -0.8, 0.5, -2.2), at("jordanHand"), 13],
  // 4. the admission, a crowd reaction, then Jordan from the other side
  [AT.admit[0], AT.admit[0] + 130, on("jordanHead", -2.0, 0.2, -5.2), at("jordanHead"), 28, on("jordanHead", -1.4, 0.1, -4.2), at("jordanHead"), 24],
  [AT.admit[0] + 130, AT.admit[0] + 172, [2, 6.5, -3], [-1.5, 5.6, -11], 42, [1.4, 6.4, -3.2], [-1.5, 5.6, -11], 38],
  [AT.admit[0] + 172, AT.admit[1], on("jordanHead", 2.2, 0.1, -4.6), at("jordanHead"), 24, on("jordanHead", 1.8, 0.1, -4.2), at("jordanHead"), 21],
  // 5. erase the 23, write the 24: the board is the star
  [e0, e0 + 24, [3, 6.8, 1.2], [2.5, 6.6, 8.5], 40, [1.2, 6.9, 1.4], [0, 6.6, 8.6], 34],
  [e0 + 24, e0 + 112, [-2.0, 7.0, 3.0], CELL_LOOK, 28, [-1.9, 6.9, 2.4], CELL_LOOK, 22],
  [e0 + 112, AT.erase[1], BOARD_FRONT, BOARD_LOOK, 58, BOARD_FRONT, BOARD_LOOK, 58],
  // 6. the corrected augmented matrix
  [AT.matrix[0], AT.matrix[1], [0.7, 7.4, -7.0], BOARD_LOOK, 58, [0.7, 7.4, -5.8], BOARD_LOOK, 56],
  // 7. row operations: over Jordan's shoulder while he works, then straight on while the result lands
  [AT.op1[0], AT.op1[0] + 130, [8.4, 8.0, 3.0], [1.6, 7.6, 9], 52, [8.0, 8.0, 3.4], [1.6, 7.6, 9], 48],
  [AT.op1[0] + 130, AT.op1[1], BOARD_FRONT, BOARD_LOOK, 58, [0.7, 7.4, -5.8], BOARD_LOOK, 54],
  [AT.op2[0], AT.op2[0] + 130, [8.4, 8.0, 3.0], [1.6, 7.0, 9], 52, [8.0, 8.0, 3.4], [1.6, 7.0, 9], 48],
  [AT.op2[0] + 130, AT.op2[1], BOARD_FRONT, BOARD_LOOK, 58, [0.7, 7.4, -5.8], BOARD_LOOK, 54],
  [AT.op3[0], AT.op3[0] + 130, [8.4, 8.0, 3.0], [1.6, 7.0, 9], 52, [8.0, 8.0, 3.4], [1.6, 7.0, 9], 48],
  [AT.op3[0] + 130, AT.op3[1], BOARD_FRONT, BOARD_LOOK, 58, [0.7, 7.2, -5.4], BOARD_LOOK, 54],
  // 8. build tension, then the extreme close-up on the last cell
  [r0, r0 + 50, [0.7, 7.2, -5.6], BOARD_LOOK, 56, [0.7, 7.0, -4.6], [0.3, 6.9, 9], 48],
  [r0 + 50, AT.reveal[1], [-1.9, 6.8, 4.8], CELL_LOOK, 22, [-1.95, 6.75, 5.9], CELL_LOOK, 13],
  // 9. the siren: hold on the 1, pull back to the board, then the crowd
  [s0, s0 + 36, [-1.95, 6.75, 5.9], CELL_LOOK, 13, [-1.9, 6.8, 4.6], CELL_LOOK, 20],
  [s0 + 36, s0 + 80, [0.7, 7.1, -5.4], BOARD_LOOK, 50, BOARD_FRONT, BOARD_LOOK, 56],
  [s0 + 80, AT.siren[1], [2, 6.5, -3], [-1.5, 5.6, -11], 42, [1.2, 6.4, -3.2], [-1.5, 5.6, -11], 40],
  // 10. Kiko asks why
  [AT.kiko[0], AT.kiko[1], on("kikoHead", 0.9, 0.1, 3.8), at("kikoHead"), 28, on("kikoHead", 0.7, 0.1, 3.3), at("kikoHead"), 23],
  // 11. Pia explains: her face, the board, her face
  [AT.zero[0], AT.zero[0] + 110, on("piaHead", 1.0, 0.1, 4.0), at("piaHead"), 26, on("piaHead", 0.8, 0.1, 3.6), at("piaHead"), 23],
  [AT.zero[0] + 110, AT.zero[1], [0.7, 7.1, -4.8], [0.7, 7.0, 9], 48, [0.7, 7.1, -4.2], [0.7, 6.9, 9], 44],
  [AT.meaning[0], AT.meaning[0] + 150, on("piaHead", -1.2, 0.1, 3.8), at("piaHead"), 25, on("piaHead", -1.0, 0.1, 3.4), at("piaHead"), 22],
  [AT.meaning[0] + 150, AT.meaning[0] + 300, [0.7, 7.0, -4.4], [0.7, 6.8, 9], 46, [0.7, 7.0, -3.8], [0.7, 6.8, 9], 42],
  [AT.meaning[0] + 300, AT.meaning[1], on("piaHead", 1.2, 0.05, 3.6), at("piaHead"), 24, on("piaHead", 1.0, 0.05, 3.1), at("piaHead"), 20],
  // 12. Jordan taps Row 1, composed
  [AT.jordan[0], AT.jordan[0] + 66, [8.5, 8.4, 3.2], [3.0, 8.4, 9], 44, [8.0, 8.4, 3.4], [3.0, 8.4, 9], 42],
  [AT.jordan[0] + 66, AT.jordan[1], on("jordanHead", -2.0, 0.1, -4.6), at("jordanHead"), 26, on("jordanHead", -1.8, 0.1, -4.3), at("jordanHead"), 24],
  // 13. the crowd turns on Renz
  [AT.crowd[0], AT.crowd[0] + 110, [-3, 6.8, -3.2], [1, 5.8, -12], 44, [-2, 6.7, -3.4], [1, 5.8, -12], 40],
  [AT.crowd[0] + 110, AT.crowd[1], [10, 6.2, -7.5], at("renzHead"), 30, [10.6, 6.1, -7.0], at("renzHead"), 26],
  // 14. Pia objects
  [o0, o0 + 100, on("piaHead", 0.6, 0.2, 4.8), at("piaHead"), 28, on("piaHead", 0.4, 0.15, 4.0), at("piaHead"), 23],
  [o0 + 100, o0 + 260, on("piaHead", -1.4, 0.1, 4.0), at("piaHead"), 25, on("piaHead", -1.2, 0.1, 3.6), at("piaHead"), 22],
  [o0 + 260, o0 + 385, [0.7, 7.3, -5.8], BOARD_LOOK, 56, [0.7, 7.3, -5.0], BOARD_LOOK, 52],
  [o0 + 385, o0 + 500, on("piaHead", 1.1, 0.05, 3.7), at("piaHead"), 24, on("piaHead", 0.9, 0.05, 3.2), at("piaHead"), 21],
  [o0 + 500, AT.objection[1], on("jordanHead", -2.2, 0.1, -4.8), at("jordanHead"), 26, on("jordanHead", -2.0, 0.1, -4.5), at("jordanHead"), 24],
  // 15. sunset order, then Renz's quiet line
  [AT.mayor2[0], AT.mayor2[0] + 100, [-3.6, 6.4, -2.4], at("augieHead"), 30, [-4.0, 6.3, -1.8], at("augieHead"), 26],
  [AT.mayor2[0] + 100, AT.mayor2[1], [-6, 6.5, -4.5], [2, 5.6, -8], 50, [-4, 6.4, -4.0], [4, 5.6, -7], 46],
  [AT.renz[0], AT.renz[0] + 166, [16.4, 4.7, -6.6], at("renzHead"), 24, [16.9, 4.6, -6.2], at("renzHead"), 19],
  [AT.renz[0] + 166, AT.renz[1], on("piaHead", 3.4, 0.0, -0.6), at("piaHead"), 24, on("piaHead", 3.0, 0.0, -0.5), at("piaHead"), 21],
  // 16. slow push-in on Pia, then black
  [pu[0], AT.black[1], faceAt(4.6), at("piaHead"), 24, faceAt(2.4), at("piaHead"), 16],
];

// ---- the board: a pure function of the frame ----------------------------------------------------------
// rows hold numbers; v3 is the last cell of row 3 (the card that was copied wrongly), handled separately.
export const boardState = (f) => {
  const e = AT.erase[0], m = AT.matrix[0];
  const rows = [[1, 1, 1, 6], [2, 3, 4, 17], [3, 4, 5, null]];
  if (f >= AT.op1[0] + 150) rows[1] = [0, 1, 2, 5];
  if (f >= AT.op2[0] + 150) rows[2] = [0, 1, 2, null];
  if (f >= AT.op3[0] + 160) rows[2] = [0, 0, 0, null];

  // last cell of row 3: 23 -> wiped -> 24 -> 6 -> (blank, then the chalked 1)
  const wipe = ease(f, e + 26, e + 76);
  const typed = clamp(Math.floor((f - (e + 84)) / 12) + 1, 0, 2);
  let v3 = { text: "23", alpha: 1 - wipe, smudge: wipe > 0 && wipe < 1 ? Math.sin(Math.PI * wipe) : 0, wipe };
  if (f >= e + 84) v3 = { text: "24".slice(0, typed), alpha: 1, smudge: 0, wipe: 1 };
  if (f >= AT.op2[0] + 150) v3 = { text: "6", alpha: 1, smudge: 0, wipe: 1 };
  if (f >= AT.op3[0] + 160) v3 = { text: "", alpha: 1, smudge: 0, wipe: 1 };
  const one = ease(f, AT.reveal[1] - 36, AT.reveal[1]); // the 1 is finished on the exact frame the siren starts

  let caption = ["AUGMENTED MATRIX [A | b]"];
  let src = -1, hl = -1;
  const op = (id, label, from, to, last) => {
    if (f >= AT[id][0] && f < AT[id][1]) { caption = [label]; src = from; hl = to; if (last) { caption = [label]; } }
  };
  op("op1", "−2R₁ + R₂ → R₂", 0, 1);
  op("op2", "−3R₁ + R₃ → R₃", 0, 2);
  op("op3", "−R₂ + R₃ → R₃", 1, 2);
  if (f >= e && f < AT.matrix[0]) caption = ["TAMA NA: 24, HINDI 23"];
  if (f >= AT.matrix[0] && f < AT.op1[0]) caption = ["ANG TAMANG AUGMENTED MATRIX"];

  // calculation line under the matrix (the full workings are also in the math panel)
  let calc = "";
  const calcFor = (id, a, text, result, resultAt) => {
    if (f >= AT[id][0] + a && f < AT[id][1]) calc = f >= AT[id][0] + resultAt ? `${text} = ${result}` : text;
  };
  calcFor("op1", 30, "−2(1,1,1,6) + (2,3,4,17)", "(0,1,2,5)", 150);
  calcFor("op2", 30, "−3(1,1,1,6) + (3,4,5,24)", "(0,1,2,6)", 150);
  calcFor("op3", 30, "−(0,1,2,5) + (0,1,2,6)", "(0,0,0,?)", 160);
  if (f >= AT.reveal[0] && f < AT.siren[0]) calc = "−(0,1,2,5) + (0,1,2,6) = (0,0,0,?)";

  let flash = 0, zeroEq = 0;
  let red = f >= AT.siren[0];
  if (f >= AT.siren[0]) { calc = "−(0,1,2,5) + (0,1,2,6) = (0,0,0,1)"; hl = 2; src = -1; caption = ["[0 0 0 | 1]"]; }
  if (f >= AT.zero[0] + 10) { zeroEq = 1; calc = ""; }
  if (f >= AT.zero[0] + 130) zeroEq = 2;
  if (f >= AT.meaning[0] + 304) caption = ["INCONSISTENT", "WALANG SOLUSYON"];
  else if (f >= AT.zero[0]) caption = ["ANG HULING ROW"];

  let tap = -1, q = false;
  if (f >= AT.jordan[0] + 14) { tap = 0; hl = 0; red = false; zeroEq = 0; caption = ["ROW 1"]; }
  if (f >= AT.objection[0] + 60 && f < AT.mayor2[0]) { q = true; caption = ["ALIN ANG MALI?"]; tap = -1; hl = -1; }
  if (f >= AT.mayor2[0]) { q = false; tap = -1; hl = -1; caption = ["THE LAW OF THE LINE"]; }
  if (f >= AT.jordan[0] + 14 && f < AT.objection[0] + 60) tap = 0;

  return {
    rows, v3, one, caption, src, hl, tap, q, calc, zeroEq, red,
    glow: Math.round(2 + 2 * Math.sin(f * 0.3)), flash,
    wait: f >= AT.reveal[0] && f < AT.reveal[1] - 36, // empty last cell waiting for its number
  };
};
