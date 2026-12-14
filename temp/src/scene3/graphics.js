import * as THREE from "three";

const BW = 2300, BH = 1000; // 100 px per unit, same plane as Scene 2's board
const CHALK = '"Chalkboard SE","Comic Sans MS","Segoe Print",sans-serif';
const MONO = '"Courier New",Consolas,monospace';
const MSIZE = 92;

export const makeBoard3 = () => {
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
  return { mesh, draw: (s) => { drawBoard3(canvas.getContext("2d"), s); texture.needsUpdate = true; } };
};

const rowText = (r) => `${r[0]}  ${r[1]}  ${r[2]} | ${String(r[3]).padStart(2)}`;

export const drawBoard3 = (c, s) => {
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
  chalk("THE LAW OF THE LINE", 1150, 55, 50, "250,250,245", 0.6);
  s.caption.forEach((t, i) => chalk(t, 1150, (s.caption.length === 1 ? 190 : 150) + i * 80, 72, "255,236,150"));

  c.font = `bold ${MSIZE}px ${MONO}`;
  const cw = c.measureText("M").width;
  const mw = 12 * cw, mx = (BW - mw) / 2;
  const rowY = (i) => 340 + i * 120;
  s.rows.forEach((r, i) => {
    c.textAlign = "left";
    c.font = `bold ${MSIZE}px ${MONO}`;
    c.fillStyle = "rgba(250,250,245,0.96)";
    c.shadowColor = "rgba(255,255,255,0.3)";
    c.shadowBlur = 6;
    c.fillText(rowText(r), mx, rowY(i));
    c.shadowBlur = 0;
  });
  c.strokeStyle = "rgba(250,250,245,0.9)";
  c.lineWidth = 8;
  for (const [bx, d] of [[mx - 45, 1], [mx + mw + 35, -1]]) {
    c.beginPath();
    c.moveTo(bx + d * 30, 265); c.lineTo(bx, 265); c.lineTo(bx, 655); c.lineTo(bx + d * 30, 655);
    c.stroke();
  }
  const box = (x, y, w, h, color, width) => {
    c.strokeStyle = color; c.lineWidth = width;
    c.beginPath(); c.roundRect(x, y, w, h, 18); c.stroke();
  };
  if (s.hl >= 0) {
    const zero = s.hl === 2 && s.zero;
    box(mx - 22, rowY(s.hl) - 55, mw + 44, 110,
      zero ? `rgba(255,110,100,${0.65 + 0.07 * s.glow})` : `rgba(255,230,110,${0.6 + 0.07 * s.glow})`, 10);
  }
  if (s.zero) chalk("ZERO ROW", 1150, 715, 78, "255,138,128");
  if (s.pivots) { // the two pivots: leading 1 of row 1, leading 1 of row 2
    c.strokeStyle = "rgba(120,230,255,0.95)"; c.lineWidth = 8;
    for (const [col, row] of [[0, 0], [1, 1]]) {
      c.beginPath(); c.arc(mx + (col * 3 + 0.5) * cw, rowY(row), 44, 0, 7); c.stroke();
    }
  }
  if (s.zcol) { // the z column has no pivot
    box(mx + 5.7 * cw, 275, 1.6 * cw, 370, "rgba(255,160,255,0.9)", 8);
    chalk("z", mx + 6.5 * cw, 690, 60, "255,160,255");
  }
  if (s.meaning) {
    chalk("0 = 0", 1150, 815, 130);
    chalk("always true: no new information", 1150, 935, 52, "250,250,245", 0.85);
  }
  if (s.sol) {
    chalk("(x, y, z) =", 1150, 790, 76);
    chalk("(1 + s, 5 − 2s, s)", 1150, 915, 90, "255,236,150");
  }
};
