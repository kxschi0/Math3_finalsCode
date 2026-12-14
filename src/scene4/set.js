// Scene 4 set: afternoon plaza with a breakable lamppost, plus the few small props.
import * as THREE from "three";
import { staticFile, random } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAMP } from "./timeline";

export const PIVOT = new THREE.Vector3(LAMP[0], 3.5, LAMP[1]); // where the pole snaps

const toPiece = (mesh) => {
  const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", source.getAttribute("position").clone());
  geometry.setAttribute("normal", source.getAttribute("normal").clone());
  geometry.applyMatrix4(mesh.matrixWorld);
  const { r, g, b } = mesh.material.color;
  const colors = new Float32Array(geometry.getAttribute("position").count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
};

const solid = (geometry, material) => {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

export const loadAfternoonPlaza = async () => {
  const gltf = await new GLTFLoader().loadAsync(staticFile("models/plaza/Export.gltf"));
  gltf.scene.updateMatrixWorld(true);
  const shift = new THREE.Vector3(500, 0, 0);
  const still = [], falling = [];
  gltf.scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const box = new THREE.Box3().setFromObject(mesh).translate(shift);
    const c = box.getCenter(new THREE.Vector3());
    // the Leading One is still missing from the pedestal
    if (Math.abs(c.x) < 3 && Math.abs(c.z + 29) < 3 && /^(Flag|Stem|Foot)/.test(mesh.name) && c.y > 5) return;
    const lampTop = box.min.x > 9 && box.max.x < 14.2 && box.min.z > 9.2 && box.max.z < 10.8 && box.min.y > 3.2;
    (lampTop ? falling : still).push(toPiece(mesh));
  });
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const ground = mergeGeometries(still);
  ground.translate(500, 0, 0);
  const plaza = solid(ground, material);

  const lamp = new THREE.Group(); // lean (rz)
  const roll = new THREE.Group(); // twist about the pole (ry)
  lamp.position.copy(PIVOT);
  lamp.add(roll);
  if (falling.length) {
    const top = mergeGeometries(falling);
    top.translate(500 - PIVOT.x, -PIVOT.y, -PIVOT.z);
    roll.add(solid(top, material));
  } else console.warn("[scene4] lamppost parts not found in the plaza model");
  return { plaza, lamp, roll };
};

// Dust thrown up along the fallen pole. Positions are a pure function of the frame.
export const makeDust = () => {
  const COUNT = 90;
  const points = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3)),
    new THREE.PointsMaterial({ color: "#d9c2a0", size: 0.35, transparent: true, opacity: 0, depthWrite: false }));
  points.frustumCulled = false;
  const update = (since) => {
    points.visible = since >= 0 && since < 36;
    if (!points.visible) return;
    const pos = points.geometry.getAttribute("position");
    const k = 1 - Math.exp(-since / 10);
    for (let i = 0; i < COUNT; i++) {
      pos.setXYZ(i,
        LAMP[0] - random(`dx${i}`) * 8.6 + (random(`du${i}`) - 0.5) * 1.6 * k,
        0.7 + random(`dy${i}`) * 1.5 * k,
        LAMP[1] + (random(`dz${i}`) - 0.5) * 3.2 * k);
    }
    pos.needsUpdate = true;
    points.material.opacity = 0.6 * (1 - since / 36);
  };
  return { points, update };
};

export const makeKey = () => {
  const brass = new THREE.MeshStandardMaterial({ color: "#d9a83c", metalness: 0.55, roughness: 0.3,
    emissive: "#4a3000" });
  const key = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 8, 18), brass);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), brass);
  shaft.position.y = -0.38;
  const bit = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.08), brass);
  bit.position.set(0.09, -0.58, 0);
  key.add(ring, shaft, bit);
  key.rotation.y = Math.PI / 2;
  key.scale.setScalar(1.35);
  return key;
};

export const makePaper = () => {
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 1.05),
    new THREE.MeshStandardMaterial({ color: "#f6f0dc", roughness: 1 }));
  paper.castShadow = true;
  return paper;
};

// A LEFT hand pressed on cloth: fingers up, thumb on the viewer's right.
const handTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 500;
  const c = canvas.getContext("2d");
  c.strokeStyle = c.fillStyle = "#ffffff";
  c.lineCap = "round";
  const finger = (x0, y0, x1, y1, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  finger(95, 285, 62, 150, 48);   // little
  finger(148, 265, 132, 72, 54);  // ring
  finger(208, 260, 208, 48, 56);  // middle
  finger(266, 270, 286, 82, 54);  // index
  finger(292, 390, 374, 270, 62); // thumb
  c.beginPath();
  c.ellipse(195, 350, 122, 118, 0, 0, Math.PI * 2);
  c.fill();
  c.globalCompositeOperation = "destination-out"; // chalk grain
  for (let i = 0; i < 2600; i++) {
    c.globalAlpha = 0.25 + 0.6 * random(`ga${i}`);
    c.beginPath();
    c.arc(random(`gx${i}`) * 420, random(`gy${i}`) * 500, 1 + 3.5 * random(`gr${i}`), 0, Math.PI * 2);
    c.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

// Lays the print over the OUTERMOST surface of Pia's left sleeve, so no fold or layer can cover it.
// Call right after loading, while the rig is still in its rest pose. Positions are in armL space.
const W = 0.62, HGT = 0.74, NX = 14, NY = 18;
export const makeHandprint = (pia) => {
  const arm = pia.joints.armL;
  const temps = arm.children.filter((m) => m.isMesh).map((m) => {
    const t = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    t.updateMatrixWorld();
    return t;
  });
  pia.character.position.set(0, 0, 0);
  pia.character.rotation.y = Math.PI;
  pia.character.updateMatrixWorld(true);
  const shoulderY = arm.getWorldPosition(new THREE.Vector3()).y;

  const ray = new THREE.Raycaster();
  const dir = new THREE.Vector3(1, 0, 0);
  const surface = (y, z) => {
    ray.set(new THREE.Vector3(-6, y, z), dir);
    const hit = ray.intersectObjects(temps, false)[0];
    return hit ? hit.point.x : null;
  };
  const sample = (cy, cz) => {
    const geometry = new THREE.PlaneGeometry(W, HGT, NX, NY);
    geometry.rotateY(-Math.PI / 2); // face outward (-X)
    const pos = geometry.getAttribute("position");
    const xs = [];
    for (let i = 0; i < pos.count; i++) xs.push(surface(cy + pos.getY(i), cz + pos.getZ(i)));
    return { geometry, xs, cy, cz, hits: xs.filter((x) => x !== null).length };
  };

  // pick the spot where most of the print lands on cloth
  let best = null;
  for (const height of [3.15, 3.0, 3.3, 2.85, 3.45, 2.7]) {
    for (const z of [0, -0.1, 0.1]) {
      const s = sample(height - shoulderY, z);
      if (!best || s.hits > best.hits) best = s;
    }
  }
  const found = best.xs.filter((x) => x !== null).sort((a, b) => a - b);
  if (!found.length) console.warn("[scene4] no sleeve surface found for the handprint");
  const middle = found.length ? found[Math.floor(found.length / 2)] : -0.5;
  const pos = best.geometry.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, (best.xs[i] ?? middle) - 0.035, best.cy + pos.getY(i), best.cz + pos.getZ(i));
  }
  best.geometry.computeVertexNormals();
  const decal = new THREE.Mesh(best.geometry, new THREE.MeshStandardMaterial({
    map: handTexture(), transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide,
    emissive: "#777777", polygonOffset: true, polygonOffsetFactor: -4,
  }));
  decal.renderOrder = 2;
  arm.add(decal);
  return { decal, centre: new THREE.Vector3(middle - 0.035, best.cy, best.cz) };
};
