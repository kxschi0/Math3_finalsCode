import * as THREE from "three";

// Same board plane as Scenes 2 and 3 (23 x 10 units, 100 px per unit, face at z = 8.94, centre x 0.7, y 9.2).
// The matrix is drawn LOWER than in Scene 3, at a height Jordan's arm can actually reach.
export const BW = 2300, BH = 1000;
export const COLX = [930, 1060, 1190], BARX = 1285, LASTX = 1390; // column centres in texture pixels
export const ROWY = [520, 640, 760];
export const BRACKET = [830, 1470];
export const px2x = (px) => 0.7 - (px - 1150) / 100; // the board faces -Z, so texture-right is world -X
export const py2y = (py) => 14.2 - py / 100;

const CHALK = '"Chalkboard SE","Comic Sans MS","Segoe Print",sans-serif';
const MONO = '"Courier New",Consolas,monospace';
const MSIZE = 92;

export const makeBoard6 = () => {
  const canvas = document.createElement("canvas");
  canvas.width = BW;
  canvas.height = BH;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(23, 10),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, fog: false,
      polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
  mesh.position.set(0.7, 9.2, 8.94);
  mesh.rotation.y = Math.PI;
  return { mesh, draw: (s) => { drawBoard6(canvas.getContext("2d"), s); texture.needsUpdate = true; } };
};

// a hand-drawn "1": flag, then stem. k = 0..1 along the stroke.
const ONE = [[-0.42, -0.22], [0.0, -0.62], [0.0, 0.62]];
const strokePath = (c, pts, k) => {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = k * lens.reduce((a, b) => a + b, 0);
  c.beginPath();
  c.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const t = Math.min(1, left / lens[i - 1]);
    c.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t);
    left -= lens[i - 1];
  }
  c.stroke();
};

export const drawBoard6 = (c, s) => {
  c.clearRect(0, 0, BW, BH);
  c.textBaseline = "middle";
  const chalk = (text, x, y, size, color = "250,250,245", a = 0.95, font = CHALK) => {
    c.textAlign = "center";
    c.font = `bold ${size}px ${font}`;
    c.fillStyle = `rgba(${color},${a})`;
    c.shadowColor = "rgba(255,255,255,0.3)";
    c.shadowBlur = 6;
    c.fillText(text, x, y);
    c.shadowBlur = 0;
  };
  const num = (text, x, y, color = "250,250,245", a = 0.96) => chalk(text, x, y, MSIZE, color, a, MONO);
  const box = (x, y, w, h, color, width) => {
    c.strokeStyle = color; c.lineWidth = width;
    c.beginPath(); c.roundRect(x, y, w, h, 18); c.stroke();
  };

  chalk("THE LAW OF THE LINE", 1150, 55, 50, "250,250,245", 0.6);
  s.caption.forEach((t, i) => {
    const warn = /INCONSISTENT|WALANG|0 0 0|ALIN/.test(t);
    chalk(t, 1150, (s.caption.length === 1 ? 190 : 150) + i * 80, 72, warn ? "255,138,128" : "255,236,150");
  });

  // row labels
  ROWY.forEach((y, i) => chalk(`R${i + 1}`, 740, y, 48, "170,200,255", 0.75));

  // row highlights first, so the numbers sit on top
  const hot = (row, color) => box(BRACKET[0] + 12, ROWY[row] - 58, BRACKET[1] - BRACKET[0] - 24, 116, color, 10);
  if (s.src >= 0) hot(s.src, `rgba(120,230,255,${0.6 + 0.07 * s.glow})`);
  if (s.hl >= 0) {
    const bad = s.red && s.hl === 2;
    hot(s.hl, bad ? `rgba(255,96,86,${0.7 + 0.07 * s.glow})` : `rgba(255,230,110,${0.62 + 0.07 * s.glow})`);
  }

  // matrix numbers at fixed column positions (no font measuring, so the layout never moves)
  s.rows.forEach((r, i) => {
    r.slice(0, 3).forEach((v, j) => num(String(v), COLX[j], ROWY[i]));
    if (i < 2) num(String(r[3]), LASTX, ROWY[i]);
  });
  // the augmentation line
  c.strokeStyle = "rgba(250,250,245,0.9)";
  c.lineWidth = 7;
  c.setLineDash([22, 14]);
  c.beginPath(); c.moveTo(BARX, 450); c.lineTo(BARX, 830); c.stroke();
  c.setLineDash([]);
  // brackets
  c.lineWidth = 8;
  for (const [bx, d] of [[BRACKET[0], 1], [BRACKET[1], -1]]) {
    c.beginPath(); c.moveTo(bx + d * 30, 440); c.lineTo(bx, 440); c.lineTo(bx, 840); c.lineTo(bx + d * 30, 840); c.stroke();
  }

  // last cell of row 3: 23 wiped by the eraser, then 24 written; later 6; later the chalked 1
  const v3 = s.v3, y3 = ROWY[2];
  if (v3.text && v3.alpha > 0.01) {
    const red = s.red && s.hl === 2 ? "255,160,150" : "250,250,245";
    num(v3.text, LASTX, y3, red, 0.96 * v3.alpha);
  }
  if (v3.smudge > 0) { // eraser smudge sweeping across the cell
    const sx = LASTX - 70 + 140 * v3.wipe + Math.sin(v3.wipe * 26) * 16;
    c.fillStyle = `rgba(255,255,255,${0.16 * v3.smudge})`;
    c.beginPath(); c.ellipse(sx, y3, 90, 52, 0.12, 0, 7); c.fill();
  }
  if (s.wait) { // the empty cell, waiting
    c.strokeStyle = `rgba(250,250,245,${0.18 + 0.05 * s.glow})`;
    c.lineWidth = 5;
    c.setLineDash([10, 12]);
    c.beginPath(); c.roundRect(LASTX - 44, y3 - 56, 88, 112, 14); c.stroke();
    c.setLineDash([]);
  }
  if (s.one > 0) {
    c.save();
    c.translate(LASTX, y3);
    c.scale(70, 70);
    c.lineWidth = 0.17; c.lineCap = "round"; c.lineJoin = "round";
    c.strokeStyle = s.red ? "rgba(255,160,150,0.97)" : "rgba(250,250,245,0.97)";
    c.shadowColor = "rgba(255,255,255,0.35)"; c.shadowBlur = 0.1;
    strokePath(c, ONE, s.one);
    c.restore();
  }

  // eraser dust sits on the ledge of the board only while wiping: faint, never over the numbers
  // calculation / contradiction line under the matrix
  if (s.calc) chalk(s.calc, 1150, 915, 58, "255,236,150", 0.95, MONO);
  if (s.zeroEq === 1) chalk("0x + 0y + 0z = 1", 1150, 915, 80, "255,236,150", 0.97, MONO);
  if (s.zeroEq === 2) {
    chalk("0x + 0y + 0z = 1", 1150, 880, 54, "250,250,245", 0.7, MONO);
    chalk("0 = 1", 1150, 960, 96, "255,120,110", 0.98, MONO);
  }

  // Jordan's claim: a tag on Row 1 (just the row, no verdict on whether it is right)
  if (s.tap === 0) chalk("◀ ROW 1", 1640, ROWY[0], 56, "255,236,150", 0.95);

  // the objection: any row could be the false one
  if (s.q) {
    ROWY.forEach((y) => chalk("?", 1590, y, 120, "255,236,150", 0.55 + 0.1 * s.glow));
    box(BRACKET[0] + 12, ROWY[0] - 58, BRACKET[1] - BRACKET[0] - 24, ROWY[2] - ROWY[0] + 116, `rgba(255,138,128,${0.5 + 0.07 * s.glow})`, 8);
  }
};
