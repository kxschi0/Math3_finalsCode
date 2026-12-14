// Scene 3: THE ZERO ROW. Every timing in frames at 30 fps. Target 750.
export const DURATION = 750;

export const LINES = [
  [200, 260, "kiko"],
  [262, 392, "pia"],
  [430, 540, "pia"],
  [615, 745, "jordan"],
];

export const SUBS = [
  [200, 260, "ZERO ROW! Tapos na ang kaso!"],
  [262, 300, "0 = 0 lang 'yan."],
  [300, 350, "Walang pivot si z, free variable siya."],
  [350, 392, "Infinitely many solutions."],
  [430, 490, "Dahil may free variable, kahit sino sa tatlo"],
  [490, 542, "ay puwedeng maging magnanakaw."],
  [615, 650, "Kung gano'n, kailangan pa natin ng ebidensya."],
  [650, 695, "Huwag kayong mag-alala."],
  [695, 745, "Ako na ang hahanap."],
];
export const VOICES = LINES.map(([a]) => [a, null]);

// Notebook insert (2D overlay): [from, to]
export const NOTEBOOK = [[430, 485], [510, 560]];
export const NOTE_ROWS = [432, 457, 515]; // s = 3, s = 2, s = 1 appear

// Camera: [from, to, pos0, look0, fov0, pos1, look1, fov1]
// Board shots stay >= 11 units from the board so the 7-unit-wide matrix fits the 9:16 frame.
export const SHOTS = [
  [0, 60, [0.7, 8.6, -5.4], [0.7, 8.8, 9], 64, [0.7, 8.7, -3.6], [0.7, 8.8, 9], 64],        // board: starting matrix, slow push
  [60, 130, [-3.5, 8.8, -4.5], [0.7, 8.8, 9], 62, [-2.2, 8.8, -3.8], [0.7, 8.8, 9], 62],    // board, 3/4 from left: -2R1+R2, -3R1+R3
  [130, 195, [4.5, 8.8, -4.5], [0.7, 8.8, 9], 62, [3.0, 8.8, -3.8], [0.7, 8.8, 9], 62],     // board, 3/4 from right: -R2+R3
  [195, 235, [1.6, 6.0, -4.6], [-1.4, 5.4, -9.8], 36, [1.3, 6.0, -5.4], [-1.4, 5.4, -9.8], 36], // Kiko jumps: ZERO ROW!
  [235, 262, [0.7, 8.3, -2.6], [0.7, 8.4, 9], 64, [0.7, 8.4, -1.9], [0.7, 8.4, 9], 64],     // zero row lands on the board
  [262, 300, [-6.2, 5.9, -4.8], [-3.2, 5.4, -9], 30, [-5.8, 5.8, -5.2], [-3.2, 5.4, -9], 30], // Pia corrects him
  [300, 335, [0.7, 8.2, -2.6], [0.7, 8.0, 9], 64, [0.7, 8.2, -2.0], [0.7, 8.0, 9], 64],     // pivots + free variable z
  [335, 358, [0.9, 5.9, -5.2], [-1.4, 5.4, -9.8], 26, [0.6, 5.9, -5.7], [-1.4, 5.4, -9.8], 25], // Kiko deflates
  [358, 430, [0.7, 8.0, -3.2], [0.7, 7.8, 9], 64, [0.7, 8.0, -2.2], [0.7, 7.8, 9], 64],     // infinitely many + (1+s, 5-2s, s)
  [430, 485, [-6.0, 5.9, -4.6], [-3.2, 5.4, -9], 28, [-5.6, 5.9, -5.0], [-3.2, 5.4, -9], 28], // (under notebook insert)
  [485, 510, [-6.4, 5.8, -5.4], [-3.2, 5.5, -9], 26, [-6.0, 5.8, -5.8], [-3.2, 5.5, -9], 25], // Pia: any of the three
  [510, 560, [-6.0, 5.9, -4.6], [-3.2, 5.4, -9], 28, [-5.6, 5.9, -5.0], [-3.2, 5.4, -9], 28], // (under notebook insert)
  [560, 590, [0.9, 5.9, -5.2], [-1.4, 5.4, -9.8], 26, [0.6, 5.9, -5.6], [-1.4, 5.4, -9.8], 25], // Kiko reacts
  [590, 615, [9, 6, -8], [20.3, 5, -3.4], 27, [10, 5.9, -7.2], [20.3, 5, -3.4], 25],        // Renz hears it
  [615, 665, [2.0, 6.6, 2.4], [6.2, 6.0, 6.8], 30, [2.6, 6.6, 3.0], [6.2, 6.0, 6.8], 28],   // Jordan, calm, slow push
  [665, 690, [-6.0, 5.9, -4.6], [-3.2, 5.4, -9], 28, [-5.7, 5.9, -5.0], [-3.2, 5.4, -9], 27], // Pia listens
  [690, 750, [3.4, 6.6, 3.4], [6.2, 6.1, 6.8], 26, [4.0, 6.6, 4.2], [6.2, 6.1, 6.8], 24],   // Jordan close-up: "Ako na ang hahanap"
];

// ---- board state: a pure function of the frame ------------------------------
const OPS = [[35, 90, "−2R1 + R2 → R2"], [90, 145, "−3R1 + R3 → R3"], [145, 300, "−R2 + R3 → R3"]];
export const boardState = (f) => {
  let rows = [[1, 1, 1, 6], [2, 3, 4, 17], [3, 4, 5, 23]];
  if (f >= 62) rows[1] = [0, 1, 2, 5];
  if (f >= 117) rows[2] = [0, 1, 2, 5];
  if (f >= 172) rows[2] = [0, 0, 0, 0];
  let caption = ["AUGMENTED MATRIX [A | b]"];
  for (const [a, b, t] of OPS) if (f >= a && f < b) caption = [t];
  if (f >= 320 && f < 358) caption = ["z has no pivot", "FREE VARIABLE: z = s"];
  if (f >= 358 && f < 396) caption = ["INFINITELY MANY", "SOLUTIONS"];
  if (f >= 396) caption = ["FREE VARIABLE: z = s"];
  let hl = -1;
  if (f >= 62 && f < 90) hl = 1;
  if (f >= 117 && f < 145) hl = 2;
  if (f >= 172) hl = 2;
  return {
    rows, caption, hl,
    glow: Math.round(2 + 2 * Math.sin(f * 0.3)),
    zero: f >= 200, meaning: f >= 275 && f < 396,
    pivots: f >= 305, zcol: f >= 320, sol: f >= 396,
  };
};
