// Scene 4: PLAZA TILES (AFTERNOON). Every timing in frames at 30 fps. Timings below are STORY frames; see PACING.
// Pure data and pure functions only (no Remotion / three imports), so every value is a function of the frame.
// ---- PACING ------------------------------------------------------------------
// Each row is [story frame where the segment ends, screen frames it lasts]. Edit the second number
// to give one moment more or less time; story timings elsewhere in this file never need to move.
const PACING = [
  [14, 20], [72, 80], [86, 36],                       // Kiko's line, pause
  [122, 62], [208, 115], [304, 125], [334, 55], [338, 20], // Pia's explanation
  [452, 150], [486, 75], [552, 105], [562, 20],       // writing, Pia notices, correction
  [716, 210], [768, 90], [818, 90], [830, 30],        // REF conditions, Jordan
  [966, 230], [968, 20],                              // solution
  [973, 36], [978, 30], [1014, 50], [1052, 70],       // lamp wobbles, Pia sees it, rescue, breath
  [1084, 65], [1088, 12],                             // thanks
  [1112, 36], [1146, 90],                             // handprint: push in, 3 s hold
  [1200, 135],                                        // the brass key
];
export const DURATION = PACING.reduce((n, [, len]) => n + len, 0); // screen frames

const remap = (v, fromScreen) => {
  let story = 0, screen = 0;
  for (const [end, len] of PACING) {
    const [a, span, b, out] = fromScreen ? [screen, len, story, end - story] : [story, end - story, screen, len];
    if (v < a + span) return b + ((v - a) / span) * out;
    story = end;
    screen += len;
  }
  return fromScreen ? story : screen;
};
export const storyAt = (frame) => remap(frame, true);  // screen frame -> story frame
export const screenAt = (story) => Math.round(remap(story, false));

// ---- small helpers -----------------------------------------------------------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (f, a, b) => { const u = clamp((f - a) / (b - a), 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const out3 = (f, a, b) => 1 - Math.pow(1 - clamp((f - a) / (b - a), 0, 1), 3); // fast start, soft landing
const mix2 = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
const dist2 = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
export const heading = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

// ---- key moments -------------------------------------------------------------
export const T = {
  kiko: [14, 72],                 // "Zero lahat!"
  pia1: [86, 334],                // trivial / nontrivial speech
  writing: [338, 452],            // Kiko writes his rows
  rows: [[352, 378], [386, 412], [420, 446]],
  pia2: [486, 552],               // "Hindi 'yan REF..."
  conditions: [562, 716],
  jordan: [716, 818],             // REF / RREF
  ref: 718, rref: 770,
  solution: [830, 966],
  creak: 968, topple: 978, grab: 992, release: 1012, impact: 1022,
  thanks: [1052, 1084],
  print: [1088, 1200], hold: [1112, 1146],   // handprint close-up; hold ~1 s, no music
  augieWalk: [860, 1000],
  keyShot: 1146, keyUp: 1148, keyPocket: 1166, keyGone: 1188,
};

// ---- dialogue ----------------------------------------------------------------
export const LINES = [
  [14, 72, "kiko"],
  [86, 334, "pia"],
  [486, 552, "pia"],
  [716, 818, "jordan"],
  [1052, 1084, "pia"],
];

export const SUBS = [
  [14, 72, "Zero lahat! Walang gumalaw!"],
  [86, 122, "Trivial solution 'yan."],
  [122, 208, "Pero dalawang equation lang para sa tatlong tao,"],
  [208, 304, "kaya hindi nito masasabi kung sino ang lumapit sa pedestal."],
  [304, 334, "May nontrivial din."],
  [486, 552, "Hindi 'yan REF. Paatras ang staircase mo."],
  [716, 768, "REF, may back substitution pa."],
  [768, 818, "RREF, direkta nang mababasa."],
  [1052, 1084, "Salamat, Jordan."],
];

// Voice recordings: put files in public/audio/ and replace null with the file name.
export const VOICES = LINES.map(([a]) => [a, null]);
// Optional sound effects (same idea). Keep the handprint hold silent: nothing may play inside T.hold.
export const SFX = [[T.creak, null], [T.impact, null]];

// ---- layout (world units; x/z on the plaza tiles) ------------------------------
export const PIA0 = [9.4, 10.0];
export const KIKO0 = [6.4, 12.4];
export const JORDAN0 = [12.6, 14.2];
export const LAMP = [13.5, 10.0];          // the breakable lamppost stump
export const PEDESTAL = [0, -29];
export const PIA_END = [10.2, 13.0];       // where Jordan pulls her
export const JORDAN_GRAB = [11.1, 11.6];
export const JORDAN_END = [11.9, 14.6];
export const KIKO_STEP = [6.7, 13.2];
export const AUGIE_FAR = [-3.0, 19.5];
export const AUGIE_END = [3.2, 10.6];
export const GROUP = [8.5, 11.5];

// ---- choreography: positions, facing and stride, all pure functions of f -------
const speedOf = (fn, f) => dist2(fn(f - 1), fn(f)) ;

export const piaPos = (f) => mix2(PIA0, PIA_END, ease(f, T.grab, T.grab + 24));
export const jordanPos = (f) => {
  const back = [JORDAN0[0] + 0.18, JORDAN0[1] + 0.2];
  if (f < 974) return mix2(JORDAN0, back, ease(f, 966, 974));
  if (f < T.grab) return mix2(back, JORDAN_GRAB, out3(f, 974, 992));
  return mix2(JORDAN_GRAB, JORDAN_END, ease(f, T.grab, T.grab + 24)); // same curve as Pia: constant grip distance
};
export const kikoPos = (f) => mix2(KIKO0, KIKO_STEP, ease(f, 1008, 1030));
export const augiePos = (f) => mix2(AUGIE_FAR, AUGIE_END, ease(f, T.augieWalk[0], T.augieWalk[1]));

export const piaAt = (f) => {
  const pos = piaPos(f);
  let look = KIKO0;
  look = mix2(look, [3.0, -6.0], ease(f, 200, 232) * (1 - ease(f, 292, 306))); // turns to the pedestal while off-screen
  look = mix2(look, LAMP, ease(f, 969, 974) * (1 - ease(f, T.grab, T.grab + 6))); // hears the creak, turns to it
  look = mix2(look, jordanPos(f), ease(f, 992, 1006));                         // yanked toward Jordan
  const lampMid = [9.0, 10.0];
  look = mix2(look, lampMid, 0.8 * ease(f, 1026, 1034) * (1 - ease(f, 1044, 1052))); // looks at the fallen lamp
  const moving = clamp(speedOf(piaPos, f) / 0.07, 0, 1);
  return { pos, look, w: 0.85 * moving, phase: dist2(PIA0, pos) * 1.3 };
};

export const jordanAt = (f) => {
  const pos = jordanPos(f);
  // He glances at the lamp for the first frames of the creak, then locks on Pia.
  const glanceLamp = ease(f, 966, 969) * (1 - ease(f, 971, 975));
  const look = mix2(piaPos(f), [LAMP[0], LAMP[1] + 0.5], glanceLamp);
  const cum = dist2(JORDAN0, pos) * 1.3;
  const run = f < T.grab ? clamp(speedOf(jordanPos, f) / 0.08, 0, 1) : 0;
  const w = f >= T.grab ? clamp(speedOf(jordanPos, f) / 0.08, 0, 0.8) : 0; // backing away while he pulls
  return { pos, look, run, w, phase: cum };
};

export const kikoAt = (f) => {
  const pos = kikoPos(f);
  let look = piaPos(f);
  look = mix2(look, [9.0, 10.0], 0.9 * ease(f, 1008, 1020) * (1 - ease(f, 1040, 1052)));
  const moving = clamp(speedOf(kikoPos, f) / 0.05, 0, 1);
  return { pos, look, w: 0.7 * moving, phase: dist2(KIKO0, pos) * 1.3 };
};

export const augieAt = (f) => {
  const pos = augiePos(f);
  const walking = f > T.augieWalk[0] && f < T.augieWalk[1];
  const ahead = [pos[0] + (AUGIE_END[0] - AUGIE_FAR[0]) * 0.4, pos[1] + (AUGIE_END[1] - AUGIE_FAR[1]) * 0.4];
  const arrive = ease(f, T.augieWalk[1] - 25, T.augieWalk[1] + 5);
  let look = mix2(ahead, GROUP, arrive);
  look = mix2(look, [10.2, 12.0], ease(f, 1030, 1050));
  const w = clamp(speedOf(augiePos, f) / 0.06, 0, 1);
  return { pos, look, w: walking ? w : 0, phase: dist2(AUGIE_FAR, pos) * 0.9 };
};

// ---- the falling lamppost (pivot = the snapped stump; rz = lean toward -x, ry = roll) ----
export const LAMP_T = { shudder: T.creak, topple: T.topple, drop: 1008, impact: T.impact };
export const lampPose = (f) => {
  const { shudder, topple, drop, impact } = LAMP_T;
  const roll = -(Math.PI / 2) * ease(f, 974, 1010); // the arm twists out toward -z, so it lies flat on the tiles
  let rz = 0, dx = 0, dy = 0;
  if (f >= shudder && f < topple) {
    const u = (f - shudder) / (topple - shudder);
    rz = 0.022 * Math.sin((f - shudder) * 2.3) * (0.3 + u);               // creak: it shudders
  } else if (f >= topple && f < drop) {
    const tau = (f - topple) / (drop - topple);
    rz = 0.02 + 1.38 * Math.pow(tau, 2.2);                                 // slow start, then it accelerates
  } else if (f >= drop && f < impact) {
    const s = (f - drop) / (impact - drop);
    rz = 1.4 + (Math.PI / 2 - 1.4) * s * s;
    dy = -2.68 * s * s;                                                    // the snapped base drops to the tiles
    dx = -0.45 * s;
  } else if (f >= impact) {
    const v = f - impact;
    rz = Math.PI / 2 - 0.06 * Math.exp(-v / 6) * Math.abs(Math.sin(0.45 * v)); // small rebound
    dy = -2.68 + 0.05 * Math.exp(-v / 5) * Math.abs(Math.sin(0.5 * v));
    dx = -0.45;
  }
  return { rz, ry: f < shudder ? 0 : roll, dx, dy, fallen: f >= impact };
};

// ---- camera ----------------------------------------------------------------
// [from, to, subject, heading, camFrom, lookFrom, frameH0, camTo, lookTo, frameH1, drop, still]
// Offsets are [forward, right, up] relative to the subject's feet, measured along `heading` (the direction the
// subject faces). subject null = absolute world coordinates; "mid" = midpoint of Jordan and Pia.
// frameH = height of the frame, in world units, at the look-at point. The lens is derived from it every frame
// (fov = 2 * atan(frameH / (2 * distance))), so a shot keeps its size however the camera moves.
// drop pushes the subject lower in frame (fraction of half the frame height) to leave room for the math panel.
const hd = heading;
export const H = {
  pk: hd(PIA0, KIKO0), kp: hd(KIKO0, PIA0), jp: hd(JORDAN0, PIA0), pj: hd(PIA_END, JORDAN_END),
  jp2: hd(JORDAN_END, PIA_END), south: Math.PI, // facing -z, so a negative "forward" puts the camera on the +z side
};
const FACE = [0, 0, 4.5];
const rad = (d) => (d * Math.PI) / 180;
// Three-quarter dialogue shot: azimuth in degrees (0 = straight in front, + = camera on the subject's right).
const S = (a, b, sub, h, az0, az1, d0, d1, H0, H1, drop = 0.2, up = 4.4, look = FACE) => [
  a, b, sub, h,
  [d0 * Math.cos(rad(az0)), d0 * Math.sin(rad(az0)), up], look, H0,
  [d1 * Math.cos(rad(az1)), d1 * Math.sin(rad(az1)), up], look, H1, drop,
];

export const SHOTS = [
  // 1. opening demonstration
  S(0, 46, "kiko", H.kp, 30, 24, 7.4, 6.6, 3.9, 3.5),
  S(46, 88, "pia", H.pk, -32, -26, 7.4, 6.7, 3.8, 3.4),
  S(88, 124, "pia", H.pk, 28, 22, 7.0, 6.2, 3.6, 3.1),
  S(124, 168, "kiko", H.kp, -30, -24, 7.2, 6.4, 3.7, 3.3),
  S(168, 208, "pia", H.pk, -26, -20, 6.8, 6.0, 3.4, 3.0),
  S(208, 276, "kiko", H.kp, 28, 22, 7.0, 6.0, 3.5, 3.0),
  [276, 308, null, 0, [1.8, 2.2, -17.0], [0, 3.6, -29], 6.5, [0.9, 2.4, -19.0], [0, 3.9, -29], 5.5, 0], // the empty pedestal
  S(308, 338, "pia", H.pk, 24, 18, 6.6, 5.8, 3.2, 2.8, 0.16),
  // 2. Kiko's wrong rows
  S(338, 384, "kiko", H.kp, -40, -34, 7.2, 6.6, 4.8, 4.4, 0.2, 4.0, [0.3, 0, 3.9]),
  [384, 430, "kiko", H.kp, [-1.3, 1.45, 4.9], [1.0, 0, 3.4], 2.1, [-1.0, 1.3, 4.7], [1.0, 0, 3.4], 1.9, 0],   // over the shoulder: the paper
  S(430, 486, "pia", H.pk, -50, -42, 6.2, 5.4, 3.0, 2.4, 0.1),                                                // Pia notices
  S(486, 520, "pia", H.pk, 26, 20, 6.4, 5.8, 3.4, 3.0),
  S(520, 552, "kiko", H.kp, -26, -20, 6.6, 6.0, 3.4, 3.0),
  // 3. REF, RREF
  S(552, 600, "kiko", H.kp, 30, 24, 7.2, 6.6, 3.9, 3.6, 0.24),
  S(600, 654, "jordan", H.jp, 30, 24, 7.2, 6.6, 3.9, 3.6, 0.24),
  S(654, 716, "pia", H.pk, -30, -24, 7.0, 6.4, 3.8, 3.4, 0.24),
  S(716, 768, "jordan", H.jp, -30, -24, 6.8, 6.2, 3.6, 3.2, 0.22),
  S(768, 818, "jordan", H.jp, 32, 26, 6.4, 5.8, 3.3, 2.9, 0.22),
  S(818, 852, "kiko", H.kp, -30, -24, 6.8, 6.2, 3.6, 3.3, 0.24),
  // 4. solution reveal (long holds, slow pushes)
  S(852, 908, "pia", H.pk, -34, -28, 8.0, 7.4, 4.4, 4.0, 0.28),
  S(908, 942, "kiko", H.kp, 30, 26, 7.6, 7.0, 4.2, 3.9, 0.28),
  S(942, 968, "pia", H.pk, 24, 20, 7.0, 6.4, 3.6, 3.2, 0.2),
  // 5. lamppost incident
  [968, 973, null, 0, [18.0, 2.5, 17.0], [13.0, 6.0, 10.0], 10.5, [17.4, 2.5, 16.4], [13.0, 6.4, 10.0], 9.8, 0], // the unstable lamp
  S(973, 978, "pia", hd(PIA0, LAMP), 24, 20, 6.4, 5.9, 3.4, 3.1, 0),                                             // Pia sees it
  [978, 1016, null, 0, [3.5, 6.5, 22.0], [11.0, 3.4, 11.8], 10.5, [4.0, 6.0, 21.4], [10.9, 3.0, 12.2], 9.6, 0], // the whole rescue
  [1016, 1034, "mid", H.south, [-7.5, -2.5, 4.8], [0, 0, 3.4], 9.6, [-7.0, -2.3, 4.6], [0, 0, 3.4], 8.8, 0],   // safe; lamp down behind
  S(1034, 1052, "pia", H.pj, -54, -50, 6.2, 5.8, 3.0, 2.8, 0),
  S(1052, 1072, "pia", H.pj, -52, -48, 5.6, 5.2, 2.6, 2.4, 0),
  S(1072, 1088, "jordan", H.jp2, 52, 48, 5.8, 5.4, 2.8, 2.6, 0),
];

// ---- body-language curves used by the Director ----------------------------------
export const speaking = (f, who) => LINES.some(([a, b, w]) => w === who && f >= a && f < b);
