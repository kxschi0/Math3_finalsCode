import * as THREE from "three";
import { loadCharacter } from "../Lineup";
import { buildR15 } from "./r15";

// Splits one non-indexed geometry into several by a per-triangle region id.
const splitByRegion = (source, regionOf) => {
  const geometry = source.index ? source.toNonIndexed() : source;
  const names = ["position", "normal", "uv"].filter((n) => geometry.getAttribute(n));
  const pos = geometry.getAttribute("position");
  const buckets = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    const mid = a.add(b).add(c).divideScalar(3);
    const region = regionOf(mid);
    if (!buckets.has(region)) buckets.set(region, Object.fromEntries(names.map((n) => [n, []])));
    const bucket = buckets.get(region);
    for (const n of names) {
      const at = geometry.getAttribute(n);
      for (let k = 0; k < 3; k++) for (let j = 0; j < at.itemSize; j++) bucket[n].push(at.getComponent(i + k, j));
    }
  }
  const out = new Map();
  for (const [region, bucket] of buckets) {
    const g = new THREE.BufferGeometry();
    for (const n of names) g.setAttribute(n, new THREE.Float32BufferAttribute(bucket[n], geometry.getAttribute(n).itemSize));
    out.set(region, g);
  }
  return out;
};

// Loads a character and turns its separate OBJ groups into a jointed rig.
// Front of the character faces +Z. Positive rotation.x swings a limb forward.
// Layout expected: head, torso, lower torso, 2 arms, 2 legs x (thigh, shin, foot) + accessories.
// If a character doesn't match, it falls back to one rigid body (bob, sway, turn still work).
export const loadRiggedCharacter = async (name) => {
  const character = await loadCharacter(name); // Group (rotated to face +Z) > model
  const model = character.children[0];
  const offset = model.position.clone();
  const meshes = [];
  model.traverse((o) => { if (o.isMesh) meshes.push(o); });
  model.remove(...meshes);
  model.position.set(0, 0, 0);

  let H = 0;
  const info = meshes.map((m) => {
    m.geometry = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry).clone();
    m.geometry.translate(offset.x, offset.y, offset.z);
    m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox.clone();
    H = Math.max(H, b.max.y);
    return { m, b, c: b.getCenter(new THREE.Vector3()), s: b.getSize(new THREE.Vector3()) };
  });

  const isBody = (i) => /^Prod/i.test(i.m.name);
  const body = info.filter(isBody);
  const acc = info.filter((i) => !isBody(i));

  const head = [...body].sort((p, q) => q.c.y - p.c.y)[0];
  const legsAll = body.filter((i) => i !== head && i.c.y < 0.55 * H && Math.abs(i.c.x) > 0.03 * H);
  const upper = body.filter((i) => i !== head && !legsAll.includes(i));
  const arms = upper.filter((i) => Math.abs(i.c.x) > 0.05 * H);
  const core = upper.filter((i) => !arms.includes(i));
  const torso = [...core].sort((p, q) => q.s.x * q.s.y - p.s.x * p.s.y)[0];
  const legL = legsAll.filter((i) => i.c.x < 0).sort((p, q) => p.c.y - q.c.y);
  const legR = legsAll.filter((i) => i.c.x >= 0).sort((p, q) => p.c.y - q.c.y);
  const armL = arms.find((i) => i.c.x < 0);
  const armR = arms.find((i) => i.c.x >= 0);
  const ok = !!(head && torso && arms.length === 2 && armL && armR && legL.length === 3 && legR.length === 3);

  const rigRoot = new THREE.Group();
  rigRoot.userData.p = new THREE.Vector3();
  rigRoot.userData.base = new THREE.Vector3();
  const joints = { root: rigRoot };

  const add = (key, parent, p) => {
    const g = new THREE.Group();
    g.name = key;
    g.position.copy(p).sub(parent.userData.p);
    g.userData.p = p.clone();
    g.userData.base = g.position.clone();
    parent.add(g);
    joints[key] = g;
    return g;
  };
  const attach = (joint, mesh, geometry = mesh.geometry, material = mesh.material) => {
    const p = joint.userData.p;
    geometry.translate(-p.x, -p.y, -p.z);
    const out = new THREE.Mesh(geometry, material);
    out.name = mesh.name;
    out.castShadow = true;
    out.receiveShadow = true;
    joint.add(out);
  };

  let report = "rigid fallback";
  const isR15 = body.length === 15 && buildR15({ body, acc, H, add, attach, rigRoot, joints });
  const feet = joints.feet ?? [];
  delete joints.feet; // applyPose expects every entry in joints to be a joint

  if (isR15) {
    report = "full rig (R15)";
  } else if (!ok) {
    console.warn(`[rig] ${name}: body parts don't match the 11-part layout, using a rigid body.`);
    const hips = add("hips", rigRoot, new THREE.Vector3(0, 0.45 * H, 0));
    joints.torso = hips;
    for (const i of info) attach(hips, i.m);
  } else {
    const hipY = Math.max(legL[2].b.max.y, legR[2].b.max.y) - 0.2;
    const hips = add("hips", rigRoot, new THREE.Vector3(0, hipY, 0));
    const waist = add("torso", hips, new THREE.Vector3(0, hipY + 0.15, 0));
    const neck = add("head", waist, new THREE.Vector3(0, torso.b.max.y, 0));
    const shoulder = (a) => new THREE.Vector3(a.c.x, a.b.max.y - 0.1, 0);
    const sL = add("armL", waist, shoulder(armL));
    const sR = add("armR", waist, shoulder(armR));
    const makeLeg = (legs, side) => {
      const [foot, shin, thigh] = legs;
      const hipJ = add("legs" + side, hips, new THREE.Vector3(thigh.c.x, hipY, 0));
      const kneeJ = add("knee" + side, hipJ, new THREE.Vector3(shin.c.x, shin.b.max.y - 0.1, 0));
      attach(hipJ, thigh.m);
      attach(kneeJ, shin.m);
      attach(kneeJ, foot.m);
      return kneeJ;
    };
    const kneeL = makeLeg(legL, "L");
    const kneeR = makeLeg(legR, "R");

    for (const i of [head]) attach(neck, i.m);
    attach(waist, torso.m);
    for (const i of core) if (i !== torso) attach(hips, i.m);
    attach(sL, armL.m);
    attach(sR, armR.m);

    // The widest accessory is the clothing; its sleeves follow the arms.
    const clothing = [...acc].sort((p, q) => q.s.x - p.s.x)[0];
    for (const i of acc) {
      if (i === clothing && i.s.x > 1.5 * torso.s.x) {
        const edge = torso.s.x / 2 + 0.03;
        const floor = armL.b.min.y - 0.9;
        const parts = splitByRegion(i.m.geometry, (mid) =>
          mid.y > floor && mid.x < -edge ? "L" : mid.y > floor && mid.x > edge ? "R" : "T");
        for (const [region, g] of parts) attach(region === "L" ? sL : region === "R" ? sR : waist, i.m, g);
      } else if (i.s.y > 0.3 * H) attach(waist, i.m);
      else if (i.c.y < 0.12 * H) attach(i.c.x < 0 ? kneeL : kneeR, i.m);
      else if (i.c.y > 0.7 * H) attach(neck, i.m);
      else attach(waist, i.m);
    }
    report = "full rig";
  }

  const rig = new THREE.Group();
  rig.add(rigRoot);
  model.add(rig);
  return { character, joints, H, ok: ok || isR15, isR15, feet, report, name };
};
