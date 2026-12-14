// Scene 9 set: the existing plaza, split so the stand, Leading One and gate doors can move.
import * as THREE from "three";
import { staticFile, random } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makeDisplay } from "../scene1/set";
import { AT, ease, kick, statueRoll, returned, gateOpen, display9 } from "./timeline";
import { POINTS, FINGERS, PALM, p } from "./math";

const TOP = 0.66; // just above the plaza tiles
export const STAND = [8, 27];
// story tile (x, y) -> world [x, z]. (4, 11) is the tile under the chalkboard stand.
export const worldOfTile = (x, y) => [STAND[0] + (4 - x) * 4, 26 - (11 - y) * 2.2];
export const PEDESTAL_TOP = new THREE.Vector3(-0.1, 7.3, -29);
export const STATUE_REST = new THREE.Vector3(8, 1.5, 24.2);

const piece = (mesh) => {
  const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", source.getAttribute("position").clone());
  g.setAttribute("normal", source.getAttribute("normal").clone());
  g.applyMatrix4(mesh.matrixWorld);
  g.translate(500, 0, 0);
  const { r, g: gg, b } = mesh.material.color;
  const colors = new Float32Array(g.getAttribute("position").count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, gg, b], i);
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
};
const under = (o, re) => { for (; o; o = o.parent) if (re.test(o.name)) return true; return false; };

// Mesh whose origin sits at `pivot(boundingBox)`.
const movable = (pieces, material, pivot) => {
  const group = new THREE.Group();
  if (!pieces.length) { console.warn("[scene9] a movable plaza part was not found"); return group; }
  const g = mergeGeometries(pieces);
  g.computeBoundingBox();
  const at = pivot(g.boundingBox);
  g.translate(-at.x, -at.y, -at.z);
  const m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  group.position.copy(at);
  group.userData.home = at.clone();
  group.add(m);
  return group;
};

export const loadPlaza9 = async () => {
  const gltf = await new GLTFLoader().loadAsync(staticFile("models/plaza/Export.gltf"));
  gltf.scene.updateMatrixWorld(true);
  const parts = { still: [], stand: [], one: [], doorL: [], doorR: [], lamp: [] };
  gltf.scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const box = new THREE.Box3().setFromObject(mesh).translate(new THREE.Vector3(500, 0, 0));
    const lampTop = box.min.x > 9 && box.max.x < 14.2 && box.min.z > 9.2 && box.max.z < 10.8 && box.min.y > 3.2;
    if (under(mesh, /^Display/)) return;
    const key = under(mesh, /^ChalkboardStand/) ? "stand" : under(mesh, /^LeadingOne/) ? "one"
      : under(mesh, /^GateDoor_L/) ? "doorL" : under(mesh, /^GateDoor_R/) ? "doorR" : lampTop ? "lamp" : "still";
    parts[key].push(piece(mesh));
  });
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const gold = new THREE.MeshStandardMaterial({ color: "#ffcb45", metalness: 0.5, roughness: 0.25, emissive: "#8a5a00" });
  const mid = (b) => b.getCenter(new THREE.Vector3());

  const plaza = movable(parts.still, material, () => new THREE.Vector3());
  const stand = movable(parts.stand, material, (b) => new THREE.Vector3(mid(b).x, b.min.y, b.max.z));
  const one = movable(parts.one, gold, mid);
  const doorL = movable(parts.doorL, material, (b) => new THREE.Vector3(b.min.x, 0, mid(b).z));
  const doorR = movable(parts.doorR, material, (b) => new THREE.Vector3(b.max.x, 0, mid(b).z));
  // the lamppost stays fallen, as Scene 4 left it
  const lamp = movable(parts.lamp, material, () => new THREE.Vector3(13.5, 3.5, 10));
  lamp.rotation.z = Math.PI / 2;
  lamp.position.y = 0.9;
  return { plaza, stand, one, doorL, doorR, lamp };
};

const canvasTexture = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const decal = (map, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
  map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  polygonOffset: true, polygonOffsetFactor: -4 }));

const footTexture = () => canvasTexture(128, 256, (c) => {
  c.fillStyle = "#fff";
  for (const [x, y, rx, ry] of [[64, 90, 44, 78], [64, 208, 34, 36]]) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
  }
  c.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 350; i++) {
    c.beginPath(); c.arc(random(`fx${i}`) * 128, random(`fy${i}`) * 256, 1 + 2.5 * random(`fr${i}`), 0, Math.PI * 2); c.fill();
  }
});
const glowBar = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });

const makeGrid = () => {
  const group = new THREE.Group();
  const lines = glowBar("#8fe8ff");
  const bar = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), lines);
    m.position.set(x, TOP, z);
    group.add(m);
  };
  for (let x = 6; x <= 22; x += 4) bar(0.09, 24, x, 16);
  for (let z = 4; z <= 28; z += 4) bar(16, 0.09, 14, z);
  const map = footTexture();
  const prints = POINTS.map(([x, y]) => {
    const [wx, wz] = worldOfTile(x, y);
    const m = decal(map, 0.9, 1.8);
    m.rotation.set(-Math.PI / 2, 0, -0.9); // toes toward the next tile
    m.position.set(wx, TOP + 0.04, wz);
    group.add(m);
    return m;
  });
  const curvePoints = Array.from({ length: 41 }, (_, i) => {
    const x = 1 + (3 * i) / 40, [wx, wz] = worldOfTile(x, p(x));
    return new THREE.Vector3(wx, TOP + 0.05, wz);
  });
  const curve = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePoints), 80, 0.12, 6), glowBar("#ffd66b"));
  const tile = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.03, 3.6), glowBar("#ffd66b"));
  tile.position.set(STAND[0], TOP, 26);
  group.add(curve, tile);
  const update = (f) => {
    const on = ease(f, AT.grid[0], AT.grid[1]) * (1 - ease(f, AT.print[0], AT.print[0] + 20));
    group.visible = on > 0;
    lines.opacity = 0.7 * on;
    prints.forEach((m, i) => { m.material.opacity = ease(f, AT.grid[0] + i * 8, AT.grid[0] + 12 + i * 8); });
    // the curve reaches (3, 6) during Pia's explanation and extends to (4, 11) once p(4) is solved
    const drawn = (2 / 3) * ease(f, AT.quad[0], AT.quad[0] + 60) + (1 / 3) * ease(f, AT.sub[0] + 130, AT.sub[0] + 175);
    curve.material.opacity = 0.9 * on;
    curve.geometry.setDrawRange(0, Math.floor(drawn * 80) * 36);
    tile.material.opacity = 0.55 * on * ease(f, AT.sub[0] + 164, AT.sub[0] + 185);
  };
  return { group, update };
};

// Same hand shape as the print on Pia's sleeve; attach to Jordan's left hand.
export const makeChalkPalm = () => {
  const map = canvasTexture(420, 500, (c) => {
    c.strokeStyle = c.fillStyle = "#fff";
    c.lineCap = "round";
    for (const [x0, y0, x1, y1, w] of FINGERS) { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    c.beginPath(); c.ellipse(...PALM, 0, 0, Math.PI * 2); c.fill();
  });
  return decal(map, 0.82, 0.98);
};

export const makeTorch = () => {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 2, 8),
    new THREE.MeshStandardMaterial({ color: "#6b4326", roughness: 0.9 }));
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 10),
    new THREE.MeshBasicMaterial({ color: "#ffae2b", toneMapped: false }));
  flame.position.y = 1.35;
  const light = new THREE.PointLight("#ff9a3c", 12, 10, 1.8);
  light.position.y = 1.4;
  g.add(stick, flame, light);
  g.userData.update = (f) => flame.scale.set(1, 1 + 0.18 * Math.sin(f * 0.9) + 0.1 * Math.sin(f * 2.3), 1);
  return g;
};

export const makeSet9 = async () => {
  const parts = await loadPlaza9();
  const grid = makeGrid();
  const display = makeDisplay();
  const halo = new THREE.PointLight("#ffd34d", 0, 16, 1.6);
  const root = new THREE.Group();
  root.add(...Object.values(parts), grid.group, display.mesh, halo);
  let shown = "";
  const update = (f) => {
    const { stand, one, doorL, doorR } = parts;
    grid.update(f);
    stand.rotation.x = 1.45 * kick(f);

    const k = statueRoll(f);
    one.visible = returned(f) || f >= AT.reveal[0] + 24;
    if (one.userData.home) {
      if (returned(f)) { one.position.copy(PEDESTAL_TOP); one.rotation.set(0, 0, 0); }
      else {
        one.position.set(STAND[0], 1.5 + 0.5 * Math.sin(Math.PI * k), STAND[1] - 2.8 * k);
        one.rotation.set(-Math.PI * 2 * k, 0, 0);
      }
    }
    halo.position.copy(one.position).y += 1;
    halo.intensity = one.visible ? (returned(f) ? 14 : 40 * k) : 0;

    const open = gateOpen(f);
    doorL.rotation.y = 1.6 * open;
    doorR.rotation.y = -1.6 * open;

    const [text, color] = display9(f);
    if (text !== shown) { shown = text; display.draw([text], color); }
  };
  return { root, parts, update, display };
};
