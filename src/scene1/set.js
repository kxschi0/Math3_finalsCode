import * as THREE from "three";
import { staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Night version of the imported plaza: statue and blank display removed,
// window and lamp positions collected so they can be switched on one by one.
export const loadNightPlaza = async () => {
  const gltf = await new GLTFLoader().loadAsync(staticFile("models/plaza/Export.gltf"));
  gltf.scene.updateMatrixWorld(true);
  const shift = new THREE.Vector3(500, 0, 0);
  const pieces = [];
  const glows = [];
  gltf.scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const box = new THREE.Box3().setFromObject(mesh).translate(shift);
    const c = box.getCenter(new THREE.Vector3());
    const onPedestal = Math.abs(c.x) < 3 && Math.abs(c.z + 29) < 3;
    if (onPedestal && ((/^(Flag|Stem|Foot)/.test(mesh.name) && c.y > 5) || /^Display/.test(mesh.name))) return;
    if (/^(Window(?!Frame)|PorchBulb|LampHead)/.test(mesh.name)) {
      glows.push({ position: c, size: box.getSize(new THREE.Vector3()).addScalar(0.12) });
    }
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", source.getAttribute("position").clone());
    geometry.setAttribute("normal", source.getAttribute("normal").clone());
    geometry.applyMatrix4(mesh.matrixWorld);
    const { r, g, b } = mesh.material.color;
    const colors = new Float32Array(geometry.getAttribute("position").count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    pieces.push(geometry);
  });
  const geometry = mergeGeometries(pieces);
  geometry.translate(500, 0, 0);
  const plaza = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  plaza.castShadow = true;
  plaza.receiveShadow = true;

  // Nearest to the left-hand houses first, so the lights sweep outward.
  glows.sort((a, b) => a.position.distanceTo(new THREE.Vector3(-42, 4, 16)) - b.position.distanceTo(new THREE.Vector3(-42, 4, 16)));
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const lamps = glows.map(({ position, size }) => {
    const m = new THREE.Mesh(unit, new THREE.MeshBasicMaterial({ color: "#ffbf66", toneMapped: false }));
    m.position.copy(position);
    m.scale.copy(size);
    m.visible = false;
    return m;
  });
  return { plaza, lamps };
};

export const makeDisplay = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, fog: false }));
  mesh.position.set(0, 3, -26.55);
  const draw = (lines, color) => {
    const c = canvas.getContext("2d");
    c.fillStyle = "#07100d";
    c.fillRect(0, 0, 640, 400);
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `bold ${lines.length > 1 ? 76 : 150}px monospace`;
    const widest = Math.max(...lines.map((l) => c.measureText(l).width));
    if (widest > 580) c.font = c.font.replace(/\d+px/, (px) => `${Math.floor(parseInt(px) * 580 / widest)}px`);
    lines.forEach((l, i) => c.fillText(l, 320, 200 + (i - (lines.length - 1) / 2) * 110));
    texture.needsUpdate = true;
  };
  return { mesh, draw };
};
