// Scene 7 chalkboard. Same plane and column layout as Scene 6, so the board does not jump between scenes.
import * as THREE from "three";
import { BW, BH, COLX, BARX, LASTX, ROWY, BRACKET } from "../scene6/graphics";
import { AT } from "./timeline";

const MONO = '"Courier New",Consolas,monospace';

export const boardState7 = (f) => ({
  rows12: f >= AT.notice[0] + 10 && f < AT.toFlash[1],   // Rows 1 and 2 marked as the sources
  row3: f >= AT.notice[0] + 50,                          // Row 3 marked
  bad: f >= AT.compare[0] + 75,                          // the 24 turns red
});

const draw = (c, s) => {
  c.clearRect(0, 0, BW, BH);
  c.textBaseline = "middle";
  c.textAlign = "center";
  const text = (t, x, y, size, color) => {
    c.font = `bold ${size}px ${MONO}`;
    c.fillStyle = color;
    c.fillText(t, x, y);
  };
  const box = (x, y, w, h, color) => {
    c.strokeStyle = color; c.lineWidth = 10;
    c.beginPath(); c.roundRect(x, y, w, h, 18); c.stroke();
  };
  text("THE LAW OF THE LINE", 1150, 55, 50, "rgba(250,250,245,0.6)");
  text("AUGMENTED MATRIX [A | b]", 1150, 250, 68, "rgba(255,236,150,0.95)");
  const rowBox = (i, color) => box(BRACKET[0] + 12, ROWY[i] - 56, BRACKET[1] - BRACKET[0] - 24, 112, color);
  if (s.rows12) { rowBox(0, "rgba(120,230,255,0.7)"); rowBox(1, "rgba(120,230,255,0.7)"); }
  if (s.row3) rowBox(2, "rgba(255,230,110,0.75)");
  [[1, 1, 1, 6], [2, 3, 4, 17], [3, 4, 5, 24]].forEach((r, i) => {
    text(`R${i + 1}`, 740, ROWY[i], 48, "rgba(170,200,255,0.8)");
    r.forEach((v, j) => text(String(v), j < 3 ? COLX[j] : LASTX, ROWY[i], 92,
      s.bad && i === 2 && j === 3 ? "#ff6a60" : "#fafaf5"));
  });
  if (s.bad) box(LASTX - 70, ROWY[2] - 62, 140, 124, "#ff6a60");
  c.strokeStyle = "#fafaf5"; c.lineWidth = 7;
  c.setLineDash([22, 14]);
  c.beginPath(); c.moveTo(BARX, 450); c.lineTo(BARX, 830); c.stroke();
  c.setLineDash([]);
  for (const [x, d] of [[BRACKET[0], 1], [BRACKET[1], -1]]) {
    c.beginPath(); c.moveTo(x + d * 30, 440); c.lineTo(x, 440); c.lineTo(x, 840); c.lineTo(x + d * 30, 840); c.stroke();
  }
};

export const makeBoard7 = () => {
  const canvas = document.createElement("canvas");
  canvas.width = BW;
  canvas.height = BH;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(23, 10), new THREE.MeshBasicMaterial({
    map: texture, transparent: true, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
  mesh.position.set(0.7, 9.2, 8.94);
  mesh.rotation.y = Math.PI;
  return { mesh, draw: (s) => { draw(canvas.getContext("2d"), s); texture.needsUpdate = true; } };
};
