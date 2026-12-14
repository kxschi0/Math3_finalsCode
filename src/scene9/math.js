// Exact numbers for Scene 9. Every matrix on screen is computed from these rows.
export const CARDS = [["Renz", "x", 1], ["Tito", "y", 2], ["Jordan", "z", 3]];
export const POINTS = [[1, 2], [2, 3], [3, 6]];
export const p = (x) => 3 - 2 * x + x * x;

const START = [[1, 1, 1, 2], [1, 2, 4, 3], [1, 3, 9, 6]];
// [label, changed row, new row from the current matrix]
export const OPS = [
  ["R₂ − R₁ → R₂", 1, (m) => m[1].map((v, i) => v - m[0][i])],
  ["R₃ − R₁ → R₃", 2, (m) => m[2].map((v, i) => v - m[0][i])],
  ["R₃ − 2R₂ → R₃", 2, (m) => m[2].map((v, i) => v - 2 * m[1][i])],
  ["½R₃ → R₃", 2, (m) => m[2].map((v) => v / 2)],
  ["R₂ − 3R₃ → R₂", 1, (m) => m[1].map((v, i) => v - 3 * m[2][i])],
  ["R₁ − R₃ → R₁", 0, (m) => m[0].map((v, i) => v - m[2][i])],
  ["R₁ − R₂ → R₁", 0, (m) => m[0].map((v, i) => v - m[1][i])],
];
export const MATRICES = OPS.reduce((all, [, row, next]) => {
  const m = all[all.length - 1];
  return [...all, m.map((r, i) => (i === row ? next(m) : r))];
}, [START]);

// The handprint, same strokes as the Scene 4 sleeve print, on a 420 × 500 canvas.
export const FINGERS = [ // x0, y0, x1, y1, width
  [95, 285, 62, 150, 48], [148, 265, 132, 72, 54], [208, 260, 208, 48, 56], [266, 270, 286, 82, 54], [292, 390, 374, 270, 62],
];
export const PALM = [195, 350, 122, 118]; // cx, cy, rx, ry
