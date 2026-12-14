// Scene 5: NIGHT INVESTIGATION / TRAFFIC FLOW. 30 fps. Pure data and pure functions.
// Each beat is [id, length in frames]. Change a length and everything after it moves with it.
export const BEATS = [
  ["establish", 150], ["clip", 100], ["observe", 120],
  ["vars", 240], ["eq1", 135], ["eq2", 135], ["eq3", 150],
  ["augmented", 210], ["op1", 240], ["op2", 165], ["op3", 195], ["result", 180],
  ["kiko", 150], ["tres", 210], ["free", 330], ["solution", 240], ["pia", 225], ["settle", 45],
  ["walk", 75], ["alibi1", 90], ["alibi2", 90], ["alibi3", 115], ["alibi4", 125], ["quiet", 60],
  ["dust1", 120], ["dust2", 150], ["piano", 135],
];

export const AT = {}; // AT.id = [from, to]
export const DURATION = BEATS.reduce((from, [id, len]) => { AT[id] = [from, from + len]; return from + len; }, 0);

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = (f, a, b) => { const u = clamp((f - a) / (b - a), 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const within = (f, id) => f >= AT[id][0] && f < AT[id][1];
export const since = (f, id) => f - AT[id][0];

// ---- subtitles: only lines supplied by the production plan --------------------
const line = (id, who, text, pad = 6) => [AT[id][0] + pad, AT[id][1] - 2, who, text];
const piaLen = AT.pia[1] - AT.pia[0];
const CORE = [
  [AT.pia[0] + 8, AT.pia[0] + Math.round(piaLen * 0.55), "pia", "(x1, x2, x3) = (40 + s, 60 − s, s)."],
  [AT.pia[0] + Math.round(piaLen * 0.55), AT.pia[1] - 2, "pia", "Hindi 'yan pag-amin, Kiko. Traffic plan lang 'yan."],
  line("alibi1", "tito", "Ako pa talaga ang pinagbintangan…"),
  line("alibi2", "tito", "Simple lang naman ang alibi card ko."),
  line("alibi3", "tito", "Doble ng number ni Renz, bawas ang sa akin,"),
  line("alibi4", "tito", "dagdag ang kay Jordan… katumbas ng tatlo."),
  line("dust1", "tito-off", "At bandang 11:55, may tumawid.", 14),
  line("dust2", "tito-off", "Puting alikabok lang ang nakita ko sa dinaanan.", 8),
];

// BRIDGE lines: spoken wording for the traffic lesson that is not in the brief (the PDF text was not available
// while building). They carry the exact mathematics and meaning; swap the wording for the screenplay's lines if
// you like, or set SHOW_BRIDGE_LINES = false to keep only the production-plan lines.
export const SHOW_BRIDGE_LINES = true;
const b = (id, off, len, who, text) => [AT[id][0] + off, AT[id][0] + off + len, who, text];
const BRIDGE = [
  b("observe", 10, 100, "pia", "Tito, ano po 'yang binibilang ninyo?"),
  b("vars", 44, 62, "tito", "x₁ — ang Kalye Uno."),
  b("vars", 114, 62, "tito", "x₂ — ang Kalye Dos."),
  b("vars", 180, 56, "tito", "x₃ — ang Kalye Tres."),
  b("eq1", 8, 118, "tito", "Sa unang kanto, 100 ang pumapasok. Kaya x₁ + x₂ = 100."),
  b("eq2", 8, 118, "tito", "Sa ikalawa, 40 ang lumalabas. Kaya x₁ − x₃ = 40."),
  b("eq3", 8, 136, "tito", "At sa huli, 60 ang lumalabas. Kaya x₂ + x₃ = 60."),
  b("augmented", 10, 170, "pia", "Isulat natin bilang augmented matrix, tapos i-row reduce."),
  b("op1", 100, 126, "pia", "−r₁ + r₂ → r₂. Ang bagong Row 2: (0, −1, −1, −60)."),
  b("op2", 8, 150, "pia", "I-multiply ang Row 2 ng −1: (0, 1, 1, 60). Kapareho ng Row 3!"),
  b("op3", 8, 170, "pia", "−r₂ + r₃ → r₃. Zero row ang lumabas: (0, 0, 0, 0)."),
  b("result", 10, 150, "pia", "May zero row. Ibig sabihin, may free variable."),
  b("kiko", 8, 134, "kiko", "Zero row?! Infinitely many solutions… Si Tito ang may tinatago!"),
  b("tres", 8, 90, "tito", "Walang tinatago. Ginagawa pa ang Kalye Tres,"),
  b("tres", 104, 100, "tito", "kaya hindi ko pa nabibilang ang sasakyan doon."),
  b("free", 10, 90, "pia", "Kung gayon, x₃ ang free variable. Hayaan nating x₃ = s."),
  b("free", 110, 100, "pia", "Mula sa Row 2: x₂ + x₃ = 60, kaya x₂ = 60 − s."),
  b("free", 215, 105, "pia", "Mula sa Row 1: x₁ = 100 − (60 − s) = 40 + s."),
  b("solution", 8, 100, "pia", "Kaya infinitely many solutions — depende sa s."),
  b("solution", 112, 124, "tito", "Hangga't sarado ang kalsada, wala akong eksaktong bilang."),
];
export const SUBS = [...(SHOW_BRIDGE_LINES ? BRIDGE : []), ...CORE].sort((x, y) => x[0] - y[0]);

// 0..1 voice level for a speaker (soft edges so heads and arms never snap).
export const voice = (f, who) => SUBS.reduce((m, [a, z, w]) => (w === who
  ? Math.max(m, ease(f, a, a + 6) * (1 - ease(f, z - 8, z))) : m), 0);

export const speaking = (f, who) => SUBS.some(([a, b, w]) => w === who && f >= a && f < b);

// Voice recordings: put a file name from public/audio/ next to a start frame.
export const VOICES = SUBS.map(([a]) => [a, null]);
export const PIANO_AT = AT.piano[0] + 12;

// ---- layout: T-junction that already exists in the plaza model ----------------
export const ROAD_Y = 0.4;
export const PIA = [3.8, 41.8];
export const KIKO = [-3.8, 42.2];
export const TITO = [0, 45.2];
export const TITO_AWAY = [-15, 45.2];
export const BARRIER_Z = 62.5;
export const CROSSING_X = -24; // on the existing crosswalk

export const titoPos = (f) => {
  const k = clamp((f - AT.walk[0]) / (AT.alibi4[1] - AT.walk[0]), 0, 1); // steady stroll
  return [TITO[0] + (TITO_AWAY[0] - TITO[0]) * k, TITO[1]];
};


// ---- staging ------------------------------------------------------------------
export const heading = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const lerp2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const STRIDE = 1.4; // walk-cycle radians per unit travelled, so feet do not skate
const span01 = (f, a, z, r = 10) => ease(f, a, a + r) * (1 - ease(f, z - r, z));
export const span = span01;

// Smooth look-at target from [frame, [x, z]] keys; equal neighbours = hold.
const track = (f, keys) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (f < keys[i][0]) return lerp2(keys[i - 1][1], keys[i][1], ease(f, keys[i - 1][0], keys[i][0]));
  }
  return keys[keys.length - 1][1];
};

const WALK0 = 60, WALK1 = AT.observe[1] - 40;
const arrive = (from, to, f) => {
  const k = clamp((f - WALK0) / (WALK1 - WALK0), 0, 1);
  return { pos: lerp2(from, to, k), w: k > 0 && k < 1 ? 1 : 0, phase: Math.hypot(to[0] - from[0], to[1] - from[1]) * k * STRIDE };
};
export const piaAt = (f) => ({ ...arrive([13, 24], PIA, f),
  look: track(f, [[0, TITO], [AT.settle[0], TITO], [AT.settle[1], [3.8, 75]]]) }); // later she keeps facing the road, writing
export const kikoAt = (f) => ({ ...arrive([-13, 24.5], KIKO, f), look: titoPos(f) });

const V = AT.vars[0];
const LOOK_KEYS = [
  [0, [0, 75]], [AT.observe[0] + 36, [0, 75]], [AT.observe[0] + 76, [0, 40]],
  [V + 30, [0, 40]], [V + 52, [45, 52]], [V + 104, [45, 52]], [V + 128, [-45, 52]], [V + 170, [-45, 52]],
  [V + 196, [0, 80]], [V + 232, [0, 80]], [AT.eq1[0] + 6, [0, 40]],
  [AT.tres[0] + 90, [0, 40]], [AT.tres[0] + 120, [0, 80]], [AT.tres[1] - 30, [0, 80]], [AT.free[0] + 20, [0, 40]],
  [AT.settle[0], [0, 40]], [AT.walk[0] + 18, [-45, 45.2]],
];
export const titoPoint = (f) => Math.max(span01(f, V + 44, V + 206), span01(f, AT.tres[0] + 96, AT.tres[1] - 34));
export const titoAt = (f) => {
  const pos = titoPos(f);
  const k = clamp((f - AT.walk[0]) / (AT.alibi4[1] - AT.walk[0]), 0, 1);
  return { pos, look: track(f, LOOK_KEYS), w: k > 0 && k < 1 ? 1 : 0, phase: Math.abs(pos[0] - TITO[0]) * STRIDE };
};

// ---- traffic on the main road (deterministic: position is a pure function of the frame) ----------
// [lane z, direction, offset, colour]; eastbound lane nearer the curb, westbound lane farther.
export const VEHICLES = [
  [49.5, 1, 0, "#d9534f"], [49.5, 1, 47, "#3f7fd9"], [49.5, 1, 93, "#e8c13a"],
  [54.5, -1, 22, "#4fb37a"], [54.5, -1, 69, "#a56bd6"], [54.5, -1, 115, "#f08a3a"],
];
const LOOP = 140, SPEED = 0.34; // world units per frame
export const vehicleX = ([, dir, off], f) => ((((off + dir * SPEED * f) % LOOP) + LOOP) % LOOP) - LOOP / 2;

// ---- camera -------------------------------------------------------------------
// [from, to, camStart, lookStart, frameH0, camEnd, lookEnd, frameH1, drop]
// frameH = visible height in world units at the look point (portrait frame). drop > 0 pushes the subject
// lower to leave the top of the frame for the math cards. A camera/look can be f => [x, y, z].
const S = (a, z, c0, l0, h0, c1 = c0, l1 = l0, h1 = h0, drop = 0) => [a, z, c0, l0, h0, c1, l1, h1, drop];
const tl = (f) => [titoPos(f)[0] - 1.2, 4.2, titoPos(f)[1]];
export const SHOTS = [
  S(AT.establish[0], AT.establish[1], [36, 14, 24], [0, 5, 48], 36, [28, 11, 29], [0, 5, 48], 30),
  S(AT.clip[0], AT.clip[1], [3.2, 5.3, 49.2], [1.4, 3.7, 46.8], 5.4, [2.6, 5, 48.4], [1.4, 3.6, 46.8], 4.4),
  S(AT.observe[0], AT.observe[1], [-10, 8, 60.5], [0, 3.6, 43.5], 17, [-6, 7, 58], [0, 3.8, 43.5], 14),
  S(AT.vars[0], AT.vars[1], [0, 17, 25], [0, 4, 54], 42, [0, 15, 28], [0, 4, 54], 40, 0.2),
  S(AT.eq1[0], AT.eq1[1], [-5, 6.5, 57], [0, 4.2, 44], 12, [-3, 6.2, 55], [0, 4.2, 44], 11, 0.26),
  S(AT.eq2[0], AT.eq2[1], [0, 5.6, 35], [0, 4.3, 45], 11, [0, 5.4, 36.5], [0, 4.3, 45], 10.4, 0.26),
  S(AT.eq3[0], AT.eq3[1], [2, 6, 54], [-0.5, 4, 42.5], 11, [1, 6, 53], [-0.5, 4, 42.5], 10.4, 0.26),
  S(AT.augmented[0], AT.augmented[1], [7.5, 5.2, 49], [3.8, 4.2, 42], 8.4, [6.3, 5, 47.8], [3.8, 4.2, 42], 7.4, 0.3),
  S(AT.op1[0], AT.op1[1], [-2, 5.6, 50], [1.2, 4, 42], 9.5, [0, 5.6, 49], [1.2, 4, 42], 8.8, 0.3),
  S(AT.op2[0], AT.op2[1], [8, 5, 47], [3.8, 4.2, 42], 7.2, [6.6, 5, 46.2], [3.8, 4.2, 42], 6.6, 0.3),
  S(AT.op3[0], AT.op3[1], [-8.5, 5.2, 49], [-3.8, 4.2, 42.2], 7.6, [-7.2, 5.2, 48], [-3.8, 4.2, 42.2], 6.8, 0.3),
  S(AT.result[0], AT.result[1], [0, 6.2, 54], [0, 4, 42], 11, [0, 6, 52.5], [0, 4, 42], 10.2, 0.26),
  S(AT.kiko[0], AT.kiko[1], [-1.5, 5.4, 50], [-3.8, 4.4, 42.2], 7, [-1.5, 5.3, 49], [-3.8, 4.4, 42.2], 6.2, 0.3),
  S(AT.tres[0], AT.tres[0] + 95, [-6, 6, 52], [0, 4.4, 45.2], 8.4, [-5, 5.8, 51], [0, 4.4, 45.2], 7.6, 0.3),
  S(AT.tres[0] + 95, AT.tres[1], [9, 9, 30], [0, 5, 56], 26, [7, 8, 31], [0, 5, 56], 24, 0.15),
  S(AT.free[0], AT.free[0] + 170, [7.5, 5.4, 48.5], [3.8, 4.2, 42], 7.2, [6, 5.2, 47], [3.8, 4.2, 42], 6.6, 0.3),
  S(AT.free[0] + 170, AT.free[1], [1.5, 6, 51], [0, 4, 42], 10.5, [0.5, 5.8, 50], [0, 4, 42], 9.8, 0.28),
  S(AT.solution[0], AT.solution[1], [-5, 6, 53], [0, 4.4, 45.2], 8.4, [-4, 5.8, 52], [0, 4.4, 45.2], 7.8, 0.3),
  S(AT.pia[0], AT.pia[0] + 140, [8, 5.4, 49], [3.8, 4.3, 42], 6.8, [6.8, 5.3, 48], [3.8, 4.3, 42], 6.2, 0.2),
  S(AT.pia[0] + 140, AT.pia[1], [-7, 5.3, 49], [-3.8, 4.3, 42.2], 6.6, [-6, 5.2, 48], [-3.8, 4.3, 42.2], 6, 0.2),
  S(AT.settle[0], AT.settle[1], [-4, 7, 60], [0, 4, 44], 15, [-3.5, 7, 59], [0, 4, 44], 14.5),
  S(AT.walk[0], AT.alibi2[1], (f) => [titoPos(f)[0] + 5, 6, 55], tl, 10),            // alongside Tito as he strolls off
  S(AT.alibi3[0], AT.alibi3[1], [8, 5.2, 47], [3.8, 4.3, 42], 6.4, [7, 5.1, 46.4], [3.8, 4.3, 42], 6, 0.2), // Pia writes, no reaction
  S(AT.alibi4[0], AT.alibi4[1], [9, 6.5, 40], (f) => [titoPos(f)[0], 4.4, 45.2], 14),  // Tito walking away
  S(AT.quiet[0], AT.quiet[1], [8, 5.2, 47], [3.8, 4.3, 42], 6, [7.4, 5.1, 46.5], [3.8, 4.3, 42], 5.8, 0.2),
  S(AT.dust1[0], AT.dust1[1], [-31, 2.8, 64], [-24, 0.3, 53], 7, [-28.5, 2.4, 61], [-24, 0.3, 52.5], 5.6, 0.1),
  S(AT.dust2[0], AT.dust2[1], [-26.8, 1.7, 55.5], [-24, 0.2, 50.5], 3.4, [-25, 1.3, 53], [-24, 0.15, 49.5], 2.4),
  S(AT.piano[0], AT.piano[1], [-25, 2.2, 57], [-24, 0.3, 52], 5, [-33, 8, 70], [-24, 0.5, 52], 14),
];
