// Scene 5 props. The plaza itself is reused from Scene 1's night loader (read-only import).
import * as THREE from "three";
import { random } from "remotion";
import { BARRIER_Z, CROSSING_X, ROAD_Y } from "./timeline";

const mats = {};
const mat = (color, extra) => (mats[color + JSON.stringify(extra ?? {})] ??=
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra }));
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const unit = new THREE.BoxGeometry(1, 1, 1);
const wheelGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.45, 14);

const box = (parent, material, [w, h, d], [x, y, z], shadow = true) => {
  const m = new THREE.Mesh(unit, material);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
};

export const canvasTexture = (w, h, draw) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

const textBoard = (lines, bg, fg, width, height) => {
  const texture = canvasTexture(512, Math.round((512 * height) / width), (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = fg;
    c.lineWidth = 10;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    lines.forEach((t, i) => {
      c.font = `bold ${Math.min(84, (h / lines.length) * 0.62)}px Arial`;
      c.fillText(t, w / 2, (h * (i + 0.5)) / lines.length, w - 40);
    });
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, side: THREE.DoubleSide }));
};

// Barrier across the side road (Kalye Tres), with cones and a sign facing the junction.
export const makeBarrier = () => {
  const g = new THREE.Group();
  for (const y of [1.6, 2.8]) {
    for (let i = 0; i < 14; i++) box(g, mat(i % 2 ? "#f2f0e6" : "#f08a1d", { emissive: i % 2 ? "#33322c" : "#4a2400" }),
      [1.1, 0.55, 0.3], [-7.15 + i * 1.1, y, 0]);
  }
  for (const x of [-7.6, 0, 7.6]) box(g, mat("#8a8f99"), [0.35, 3.2, 0.35], [x, 1.6, 0.2]);
  for (const x of [-6, -2, 3, 6.5]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 12), mat("#ff6a13", { emissive: "#541f00" }));
    cone.position.set(x, 0.8, -1.8);
    cone.castShadow = true;
    g.add(cone);
  }
  const sign = textBoard(["KALYE TRES", "SARADO – GINAGAWA"], "#ffcc33", "#1b1407", 7, 2.4);
  sign.position.set(0, 4.7, -0.2);
  sign.rotation.y = Math.PI;
  g.add(sign);
  g.position.set(0, ROAD_Y, BARRIER_Z);
  return g;
};

export const makeStreetSign = (name, x, z) => {
  const g = new THREE.Group();
  box(g, mat("#8a8f99"), [0.25, 6, 0.25], [0, 3, 0]);
  const plate = textBoard([name], "#0f5c3a", "#ffffff", 4.2, 1.1);
  plate.position.set(0, 6.4, 0);
  plate.rotation.y = Math.PI;
  g.add(plate);
  g.position.set(x, ROAD_Y, z);
  return g;
};

// Three streetlights: pole, glowing head and one warm point light each.
export const makeStreetlights = () => [[-10.5, 43], [10.5, 43], [CROSSING_X - 5, 61]].map(([x, z]) => {
  const g = new THREE.Group();
  const toRoad = z < 52 ? 1 : -1;
  box(g, mat("#3a3f4c"), [0.4, 12, 0.4], [0, 6, 0]);
  box(g, mat("#3a3f4c"), [0.3, 0.3, 3], [0, 12, 1.5 * toRoad], false);
  box(g, glow("#ffd9a0"), [1.3, 0.3, 1], [0, 11.75, 3 * toRoad], false);
  const light = new THREE.PointLight("#ffbf70", 260, 46, 1.8);
  light.position.set(0, 11, 3.4 * toRoad);
  g.add(light);
  g.position.set(x, ROAD_Y, z);
  return g;
});

// Simple tricycle (motorcycle plus sidecar), nose toward +X.
export const makeTricycle = (color) => {
  const g = new THREE.Group();
  const body = mat(color, { emissive: color, emissiveIntensity: 0.12 });
  const dark = mat("#17171c");
  box(g, body, [2.8, 0.7, 0.8], [0, 1.25, -0.7]);
  box(g, dark, [1.1, 0.35, 0.7], [-0.6, 1.75, -0.7]);
  box(g, body, [2.6, 1.4, 1.6], [-0.2, 1.5, 0.8]);
  box(g, mat("#bcd4ff", { emissive: "#2a3550" }), [1.6, 0.6, 1.65], [0, 1.95, 0.8], false);
  box(g, body, [3, 0.2, 2.5], [-0.1, 3.1, 0.25]);
  for (const x of [-1.2, 1]) box(g, dark, [0.12, 1, 0.12], [x, 2.55, 0.8], false);
  for (const [x, z] of [[-1.2, -0.7], [1.3, -0.7], [-0.4, 1.7]]) {
    const w = new THREE.Mesh(wheelGeo, dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.75, z);
    w.castShadow = true;
    g.add(w);
  }
  box(g, glow("#fff3c4"), [0.15, 0.35, 0.45], [1.5, 1.45, -0.7], false);
  box(g, glow("#ff3b30"), [0.12, 0.25, 0.3], [-1.55, 1.3, -0.7], false);
  return g;
};

// Tito's clipboard. Tally marks only: the plan gives no per-vehicle log to copy.
export const makeClipboard = () => {
  const texture = canvasTexture(420, 540, (c, w) => {
    c.fillStyle = "#fbf6e6";
    c.fillRect(0, 0, w, 540);
    c.fillStyle = "#1c2a55";
    c.textAlign = "center";
    c.font = "bold 36px Arial";
    c.fillText("BILANG NG SASAKYAN", w / 2, 60);
    ["UNO", "DOS", "TRES"].forEach((name, row) => {
      const y = 150 + row * 135;
      c.textAlign = "left";
      c.font = "bold 44px Arial";
      c.fillText(name, 30, y + 45);
      if (row === 2) { c.fillStyle = "#c3182a"; c.fillText("— SARADO", 160, y + 45); return; }
      c.strokeStyle = "#1c2a55";
      c.lineWidth = 7;
      for (let i = 0; i < 13; i++) {
        const x = 160 + i * 17 + Math.floor(i / 5) * 14;
        c.beginPath();
        if (i % 5 === 4) { c.moveTo(x - 76, y + 55); c.lineTo(x, y + 8); }
        else { c.moveTo(x, y); c.lineTo(x, y + 60); }
        c.stroke();
      }
    });
  });
  const g = new THREE.Group();
  box(g, mat("#8a5a2e"), [1.5, 1.9, 0.1], [0, 0, -0.07]);
  const page = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.72),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 1, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: 0.25 }));
  g.add(page);
  // the same page on the back, so the tally reads from the road side where the camera usually is
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.72),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 1, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: 0.25 }));
  back.rotation.y = Math.PI;
  back.position.z = -0.14;
  g.add(back);
  box(g, mat("#c9ccd4"), [0.6, 0.18, 0.12], [0, 0.9, 0.02]);
  return g;
};

// Flashlight with a faint visible beam, built along +Z.
export const makeFlashlight = () => {
  const g = new THREE.Group();
  box(g, mat("#2b2f3a"), [0.35, 0.35, 1.1], [0, 0, 0]);
  box(g, glow("#fff1c9"), [0.45, 0.45, 0.12], [0, 0, 0.6], false);
  const geometry = new THREE.ConeGeometry(1.3, 6, 24, 1, true);
  geometry.translate(0, -3, 0); // tip at the lens
  geometry.rotateX(-Math.PI / 2);
  const beam = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: "#ffeab8", transparent: true,
    opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.z = 0.65;
  g.add(beam);
  const spot = new THREE.SpotLight("#ffeec2", 90, 24, 0.3, 0.6, 1.4);
  spot.position.set(0, 0, 0.7);
  spot.target.position.set(0, 0, 6);
  g.add(spot, spot.target);
  return g;
};

// White dust: powdery shoe-sized marks across the crosswalk, plus loose specks. No identity.
export const makeDustTrail = () => {
  const g = new THREE.Group();
  const patch = canvasTexture(128, 128, (c) => {
    for (let i = 0; i < 700; i++) {
      const a = random(`pa${i}`) * Math.PI * 2, r = Math.pow(random(`pr${i}`), 0.7) * 58;
      c.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * random(`po${i}`)})`;
      c.beginPath();
      c.arc(64 + Math.cos(a) * r * 0.6, 64 + Math.sin(a) * r, 1 + 3 * random(`ps${i}`), 0, Math.PI * 2);
      c.fill();
    }
  });
  const material = new THREE.MeshBasicMaterial({ map: patch, transparent: true, depthWrite: false, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -4 });
  const plane = new THREE.PlaneGeometry(1, 1.6);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(plane, material);
    m.rotation.x = -Math.PI / 2;
    m.position.set((i % 2 ? 0.6 : -0.6) + (random(`fx${i}`) - 0.5) * 0.3, 0.06, 6.5 - i * 1.6);
    g.add(m);
  }
  const specks = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) specks.set([(random(`sx${i}`) - 0.5) * 2.6, 0.08, 7 - random(`sz${i}`) * 14.5], i * 3);
  g.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(specks, 3)),
    new THREE.PointsMaterial({ color: "#ffffff", size: 0.09 })));
  g.position.set(CROSSING_X, ROAD_Y, 52);
  return g;
};

// Floating variable tag over a road.
export const makeTag = (text, color) => {
  const texture = canvasTexture(384, 192, (c, w, h) => {
    c.fillStyle = "rgba(14,10,30,0.88)";
    c.beginPath();
    c.roundRect(6, 6, w - 12, h - 12, 40);
    c.fill();
    c.strokeStyle = color;
    c.lineWidth = 10;
    c.stroke();
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 100px 'Courier New', monospace";
    c.fillText(text, w / 2, h / 2);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, toneMapped: false }));
  sprite.scale.set(5, 2.5, 1);
  sprite.renderOrder = 5;
  return sprite;
};

// Pia's notebook: ruled page facing her (+Z in the hand), cover behind it.
export const makeNotebook = () => {
  const texture = canvasTexture(360, 480, (c, w, h) => {
    c.fillStyle = "#fbf6e6";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#b9cdea";
    c.lineWidth = 3;
    for (let y = 60; y < h; y += 44) { c.beginPath(); c.moveTo(14, y); c.lineTo(w - 14, y); c.stroke(); }
    c.strokeStyle = "#d85a5a";
    c.beginPath(); c.moveTo(48, 0); c.lineTo(48, h); c.stroke();
    c.strokeStyle = "#1c2a55";
    c.lineWidth = 5;
    for (let r = 0; r < 4; r++) {
      c.beginPath();
      c.moveTo(70, 100 + r * 88);
      for (let i = 1; i < 9; i++) c.lineTo(70 + i * 30, 100 + r * 88 + (i % 2 ? -10 : 8));
      c.stroke();
    }
  });
  const g = new THREE.Group();
  box(g, mat("#3b4a8c"), [1.15, 1.5, 0.08], [0, 0, -0.06]);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.4),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 1, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: 0.22 })));
  return g;
};

// Flat road arrow along +X, length L. Rotate the group to point it elsewhere.
export const makeArrow = (color, L = 8, W = 1.5) => {
  const shape = new THREE.Shape();
  const head = Math.min(2.6, L * 0.35);
  shape.moveTo(0, -W / 4); shape.lineTo(L - head, -W / 4); shape.lineTo(L - head, -W / 2); shape.lineTo(L, 0);
  shape.lineTo(L - head, W / 2); shape.lineTo(L - head, W / 4); shape.lineTo(0, W / 4); shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -3 }));
  mesh.rotation.x = -Math.PI / 2;
  const g = new THREE.Group();
  g.add(mesh);
  g.userData.mesh = mesh;
  return g;
};
