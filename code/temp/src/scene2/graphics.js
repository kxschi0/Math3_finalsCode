import * as THREE from "three";

const canvasTexture = (w, h) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { canvas, texture };
};
const flat = (texture, w, h, opts = {}) => {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, fog: false,
      polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false, ...opts }));
  return mesh;
};

// ---- Town Board chalk overlay (23 x 10 units, 100 px per unit) -------------
const BW = 2300, BH = 1000;
export const SYSTEM = ["x + y + z   = 6", "2x + 3y + 4z = 17", "3x + 4y + 5z = 23"];
export const MATRIX = ["1  1  1 |  6", "2  3  4 | 17", "3  4  5 | 23"];
export const SYS_CHARS = SYSTEM.join("").length;
export const MAT_CHARS = MATRIX.join("").length;
const CHALK = '"Chalkboard SE","Comic Sans MS","Segoe Print",sans-serif';
const MONO = '"Courier New",Consolas,monospace';

export const makeBoard = () => {
  const { canvas, texture } = canvasTexture(BW, BH);
  // Town Board face is at z = 9.0 (local), centre x 0.7, y 9.2. Rotated so the front faces the hall.
  const mesh = flat(texture, 23, 10);
  mesh.position.set(0.7, 9.2, 8.94);
  mesh.rotation.y = Math.PI;
  const draw = (s) => { drawBoard(canvas.getContext("2d"), s); texture.needsUpdate = true; };
  return { mesh, draw };
};

// s = { compact, sysChars, line (0..1), matChars }
export const drawBoard = (c, s) => {
  c.clearRect(0, 0, BW, BH);
  c.textAlign = "center";
  c.textBaseline = "middle";
  const chalk = (text, x, y, size, a = 0.93, font = CHALK) => {
    c.font = `bold ${size}px ${font}`;
    c.fillStyle = `rgba(250,250,245,${a})`;
    c.shadowColor = "rgba(255,255,255,0.35)";
    c.shadowBlur = 6;
    c.fillText(text, x, y);
    c.shadowBlur = 0;
  };
  const underline = (x0, x1, y, w = 7) => {
    c.strokeStyle = "rgba(250,250,245,0.85)";
    c.lineWidth = w;
    c.lineCap = "round";
    c.beginPath();
    for (let x = x0; x <= x1; x += 40) c.lineTo(x, y + Math.sin(x * 0.02) * 4);
    c.stroke();
  };
  // faint eraser smudges so it reads as a used chalkboard
  for (let i = 0; i < 14; i++) {
    c.fillStyle = "rgba(255,255,255,0.035)";
    c.beginPath();
    c.ellipse(200 + i * 150, 150 + ((i * 97) % 700), 150, 50, 0.3 * i, 0, 7);
    c.fill();
  }

  if (!s.compact) {
    chalk("TOWN BOARD", 1150, 230, 90, 0.8);
    chalk("THE LAW OF THE LINE", 1150, 470, 150);
    underline(380, 1920, 590);
    return;
  }

  chalk("THE LAW OF THE LINE", 1150, 70, 64, 0.7);
  // system of equations, written on character by character
  const size = 78;
  c.font = `bold ${size}px ${MONO}`;
  const cw = c.measureText("M").width;
  const width = 17 * cw;
  const x0 = (BW - width) / 2;
  let left = s.sysChars;
  c.textAlign = "left";
  SYSTEM.forEach((row, i) => {
    const n = Math.max(0, Math.min(row.length, left));
    left -= row.length;
    c.font = `bold ${size}px ${MONO}`;
    c.fillStyle = "rgba(250,250,245,0.95)";
    c.shadowColor = "rgba(255,255,255,0.35)";
    c.shadowBlur = 6;
    c.fillText(row.slice(0, n), x0, 215 + i * 120);
    c.shadowBlur = 0;
  });
  // the Line: a chalk stroke drawn down between the coefficients and the answers
  if (s.line > 0) {
    const lx = x0 + 12.5 * cw;
    c.strokeStyle = "rgba(255,235,120,0.95)";
    c.lineWidth = 11;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(lx, 130);
    c.lineTo(lx + 4, 130 + 330 * s.line);
    c.stroke();
  }
  if (s.matChars > 0) {
    c.textAlign = "center";
    chalk("AUGMENTED MATRIX [A | b]", 1150, 590, 54, 0.9);
    const msize = 72;
    c.font = `bold ${msize}px ${MONO}`;
    const mcw = c.measureText("M").width;
    const mw = 13 * mcw;
    const mx = (BW - mw) / 2;
    let rest = s.matChars;
    c.textAlign = "left";
    MATRIX.forEach((row, i) => {
      const n = Math.max(0, Math.min(row.length, rest));
      rest -= row.length;
      c.font = `bold ${msize}px ${MONO}`;
      c.fillStyle = "rgba(250,250,245,0.95)";
      c.fillText(row.slice(0, n), mx, 690 + i * 100);
    });
    c.strokeStyle = "rgba(250,250,245,0.9)";
    c.lineWidth = 8;
    const top = 640, bot = 930;
    for (const [bx, dir] of [[mx - 40, 1], [mx + mw + 30, -1]]) {
      c.beginPath();
      c.moveTo(bx + dir * 30, top);
      c.lineTo(bx, top);
      c.lineTo(bx, bot);
      c.lineTo(bx + dir * 30, bot);
      c.stroke();
    }
  }
};

// ---- The Mayor's printout --------------------------------------------------
export const PAPER_W = 2.2, PAPER_H = 3.0;
export const makePrintout = () => {
  const { canvas, texture } = canvasTexture(660, 900);
  const c = canvas.getContext("2d");
  c.fillStyle = "#f4efe2";
  c.fillRect(0, 0, 660, 900);
  c.fillStyle = "#d8d2c0";
  for (let y = 40; y < 900; y += 18) c.fillRect(0, y, 660, 1);
  c.fillStyle = "#2a2a2a";
  for (let i = 0; i < 40; i++) c.fillRect(40 + i * 14, 40, 3 + (i * 7) % 6, 36); // printer strip
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#151515";
  c.font = 'bold 62px "Courier New",Consolas,monospace';
  c.fillText("PEDESTAL LOG —", 330, 270);
  c.fillText("LAST TOUCH:", 330, 380);
  c.fillStyle = "#b3121f";
  c.font = 'bold 330px "Courier New",Consolas,monospace';
  c.fillText("3", 330, 610);
  c.fillStyle = "#151515";
  c.fillRect(60, 790, 540, 5);
  c.font = 'bold 30px "Courier New",Consolas,monospace';
  c.fillStyle = "#555";
  c.fillText("LEADING ONE · PEDESTAL SENSOR", 330, 835);
  const mesh = flat(texture, PAPER_W, PAPER_H, { transparent: false, depthWrite: true,
    polygonOffset: false, side: THREE.DoubleSide });
  return mesh;
};

// The same log, mirrored onto the easel board (PedestalLog) already in the hall.
export const makeEaselLog = (printout) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.4), printout.material);
  m.position.set(-14.6, 6.55, 1.42);
  m.rotation.y = Math.PI;
  return m;
};

// ---- Envelope labels (laid flat on each sealed envelope) ---------------------
export const makeLabel = (text) => {
  const { canvas, texture } = canvasTexture(512, 192);
  const c = canvas.getContext("2d");
  c.fillStyle = "#fff8e6";
  c.fillRect(0, 0, 512, 192);
  c.strokeStyle = "#7a1c1c";
  c.lineWidth = 8;
  c.strokeRect(6, 6, 500, 180);
  c.fillStyle = "#2a1010";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const size = text.length > 8 ? 52 : 92;
  c.font = `bold ${size}px "Courier New",Consolas,monospace`;
  if (text.length > 8) {
    const [a, b] = text.split("|");
    c.fillText(a, 256, 70);
    c.fillText(b, 256, 132);
  } else c.fillText(text, 256, 96);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.64),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.rotation.set(-Math.PI / 2, 0, Math.PI);
  return mesh;
};
