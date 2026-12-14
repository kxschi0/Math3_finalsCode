// The existing vault model plus what it lacks: lettering on the lock, note and cards, a hinge, and golden-hour light.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { canvasTexture } from "../scene5/set";
import { CODE, dialTurn, doorOpen } from "./timeline";

// a flat lettered face; lines are [text, size]
const face = (w, h, bg, fg, lines) => {
  const map = canvasTexture(Math.round(w * 220), Math.round(h * 220), (c, W, H) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    c.fillStyle = fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    lines.forEach(([text, size], i) => {
      c.font = `bold ${size}px Arial`;
      c.fillText(text, W / 2, (H * (i + 0.5)) / lines.length, W - 24);
    });
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
};

const dialFace = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 250;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.25), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  let shown = -1;
  const draw = (digit) => {
    if (digit === shown) return;
    shown = digit;
    const c = canvas.getContext("2d");
    c.fillStyle = "#f8f0da";
    c.fillRect(0, 0, 200, 250);
    c.fillStyle = "#1b1407";
    c.font = "bold 180px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(String(digit), 100, 130);
    map.needsUpdate = true;
  };
  return { mesh, draw };
};

export const loadVault = async () => {
  const gltf = await new GLTFLoader().loadAsync(staticFile("models/vault/vault.gltf"));
  const root = gltf.scene;
  root.position.set(-492.5, 0, -202.5); // same recentering as Environments.tsx
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { m.roughness = 0.85; m.metalness = 0; }
  });
  for (const n of ["Ceiling_Hideable", "WallSouth_Hideable"]) {
    const o = root.getObjectByName(n);
    if (o) o.visible = false;
  }

  const set = new THREE.Group();
  set.add(root);
  const put = (mesh, pos, rot = [0, 0, 0]) => {
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    set.add(mesh);
    return mesh;
  };
  const toRoom = [0, Math.PI, 0];

  // lock: dials read 1, 5, 3, 4 from screen left to right
  const dials = [9.6, 8.2, 6.8, 5.4].map((x, i) => {
    const d = dialFace();
    put(d.mesh, [x, 7.5, 8.87], toRoom);
    put(face(1.05, 0.55, "#2b2f3a", "#ffd36e", [[`x${"₁₂₃₄"[i]}`, 80]]), [x, 6.4, 9.02], toRoom);
    d.draw(0);
    return d;
  });
  const plate = put(face(8.4, 1.1, "#2b2f3a", "#ffe9b0", [["x₁C₃H₈ + x₂O₂ → x₃CO₂ + x₄H₂O", 120]]), [7.5, 10.2, 9.27], toRoom);
  // sticky note on the inner side of the door, exact wording
  const note = put(face(2.5, 2.3, "#ffe86e", "#2a2010",
    [["MISSING KEY.", 74], ["Don't tell anyone.", 58], ["— Augie", 58]]), [9, 6, 10.69], [0, 0, 0.0873]);

  // the three sealed cards, lying on the plinth, lettered toward the camera
  const card = (x, title, eq) => put(face(2.3, 1.6, "#f8f0da", "#1b1407", [[title, 58], [eq, 78]]),
    [x, 4.01, 14.5], [-Math.PI / 2, 0, Math.PI]);
  card(10.2, "RENZ", "x + y + z = 6");
  card(7.5, "TITO", "2x − y + z = 3");
  card(4.8, "MAYOR'S GATE LOG", "x + 2y − z = 2");

  // hinge: swing the whole door, with everything lettered on it, into the room
  set.updateMatrixWorld(true);
  const hinge = new THREE.Group();
  hinge.position.set(12.5, 0, 9.5);
  set.add(hinge);
  hinge.updateMatrixWorld(true);
  const door = root.getObjectByName("Door");
  const lettering = set.children.filter((o) => o.isMesh && o.position.z < 11);
  [door, ...lettering, plate, note].forEach((o) => { if (o && o.parent !== hinge) hinge.attach(o); });

  // golden hour through the west window, cool violet shade, warm reveal from inside the chamber
  const sun = new THREE.DirectionalLight("#ff9a3c", 3.6);
  sun.position.set(-60, 32, -8);
  sun.target.position.set(7, 3, 2);
  sun.target.updateMatrixWorld();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 140 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  const windowGlow = new THREE.PointLight("#ffab4d", 120, 30, 1.6);
  windowGlow.position.set(-7, 10, 1.5);
  const chamber = new THREE.PointLight("#ffb347", 0, 30, 1.5);
  chamber.position.set(7.5, 9, 13);
  set.add(sun, sun.target, windowGlow, chamber);

  const update = (f) => {
    dials.forEach((d, i) => {
      const k = dialTurn(f, i);
      d.draw(k >= 1 ? CODE[i] : Math.floor(k * (10 + CODE[i])) % 10);
    });
    const open = doorOpen(f);
    hinge.rotation.y = -1.75 * open;
    chamber.intensity = 260 * open;
  };

  return { set, update };
};
