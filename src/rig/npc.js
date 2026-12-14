import * as THREE from "three";

// Blocky background characters built in code, with the same joint names as the R15 cast.
// Front faces -Z, like the imported models, so perform() works unchanged.
const mats = {};
const mat = (c) => (mats[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
const geos = {};
const box = (w, h, d) => (geos[`${w},${h},${d}`] ??= new THREE.BoxGeometry(w, h, d));

export const makeNPC = (name, { shirt, pants, skin, hair }) => {
  const root = new THREE.Group();
  root.userData.p = new THREE.Vector3();
  root.userData.base = new THREE.Vector3();
  const joints = { root };
  const add = (key, parent, x, y) => {
    const g = new THREE.Group();
    g.userData.p = new THREE.Vector3(x, y, 0);
    g.position.copy(g.userData.p).sub(parent.userData.p);
    g.userData.base = g.position.clone();
    parent.add(g);
    joints[key] = g;
    return g;
  };
  const part = (joint, color, [w, h, d], x, y, z = 0) => {
    const m = new THREE.Mesh(box(w, h, d), mat(color));
    m.position.set(x - joint.userData.p.x, y - joint.userData.p.y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    joint.add(m);
    return m;
  };

  const hips = add("hips", root, 0, 2.2);
  part(hips, pants, [1.9, 0.4, 0.95], 0, 2.4);
  const torso = add("torso", hips, 0, 2.35);
  part(torso, shirt, [1.95, 1.7, 1], 0, 3.45);
  const head = add("head", torso, 0, 4.3);
  part(head, skin, [1.15, 1.15, 1.15], 0, 4.9);
  part(head, hair, [1.27, 0.42, 1.27], 0, 5.55);
  part(head, hair, [1.27, 0.9, 0.2], 0, 5.0, 0.58);
  for (const x of [-0.25, 0.25]) part(head, "#111111", [0.13, 0.2, 0.04], x, 5.02, -0.59);
  const mouth = part(head, "#3a1414", [0.38, 0.08, 0.04], 0, 4.62, -0.59);

  const feet = [];
  for (const [s, x] of [["L", -1], ["R", 1]]) {
    const arm = add("arm" + s, torso, 1.48 * x, 3.95);
    part(arm, shirt, [0.95, 1.1, 0.95], 1.48 * x, 3.65);
    const elbow = add("elbow" + s, arm, 1.48 * x, 3.1);
    part(elbow, skin, [0.92, 0.95, 0.92], 1.48 * x, 2.65);
    const wrist = add("wrist" + s, elbow, 1.48 * x, 2.2);
    part(wrist, skin, [0.93, 0.3, 0.93], 1.48 * x, 2.05);
    add("hand" + s, wrist, 1.48 * x, 2.0);
    const leg = add("legs" + s, hips, 0.5 * x, 2.2);
    part(leg, pants, [0.96, 1.15, 0.97], 0.5 * x, 1.65);
    const knee = add("knee" + s, leg, 0.5 * x, 1.15);
    part(knee, pants, [0.95, 0.85, 0.95], 0.5 * x, 0.72);
    const ankle = add("ankle" + s, knee, 0.5 * x, 0.3);
    part(ankle, "#22201f", [0.98, 0.3, 1.05], 0.5 * x, 0.15);
    feet.push(knee, ankle);
  }

  const character = new THREE.Group();
  character.add(root);
  character.rotation.y = Math.PI;
  return { character, joints, H: 6, ok: true, isR15: true, feet, mouth, name };
};
