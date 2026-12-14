import * as THREE from "three";
import { applyPose, easeInOut } from "./pose";

// Layers acting on top of applyPose. Pure function of its inputs, so scrubbing is safe.
// All values are 0..1 weights unless noted; t is seconds (frame / fps).
// perform(rig, { t, w, phase, run, talk, headYaw, headPitch, twist (radians),
//   armR, armL, wave, point, shrug, think, carry, shock, slump, nod, shake, panic })

// Default strength of each character's habits.
const ACTING = {
  pia: { talk: 1.0, stance: {} },
  kiko: { talk: 1.5, stance: {} },
  renz: { talk: 0.6, stance: { slump: 0.3 } },
  jordan: { talk: 0.9, stance: {} },
  augie: { talk: 1.2, stance: { slump: -0.2 } }, // chest out
  tito: { talk: 1.0, stance: {} },
};

const TAU = Math.PI * 2;

export const perform = (rig, p = {}) => {
  const t = p.t ?? 0;
  const run = p.run ?? 0;
  const w = Math.max(p.w ?? 0, run);
  applyPose(rig, { ...p, t, w });

  const j = rig.joints;
  const style = ACTING[rig.name] ?? ACTING.pia;
  const g = (key) => easeInOut((p[key] ?? 0) + 0);
  // Adds rotation to a joint if this rig has it (Pia has no elbows, wrists or ankles).
  const rot = (key, x = 0, y = 0, z = 0) => {
    if (!j[key]) return;
    j[key].rotation.x += x;
    j[key].rotation.y += y;
    j[key].rotation.z += z;
  };
  // Blends a joint toward a target pose by weight k.
  const to = (key, k, x, z = 0) => {
    if (!j[key] || !k) return;
    j[key].rotation.x += (x - j[key].rotation.x) * k;
    j[key].rotation.z += (z - j[key].rotation.z) * k;
  };
  const s = Math.sin(p.phase ?? 0);

  // elbows and ankles during idle, walk and run
  for (const [side, sign] of [["R", 1], ["L", -1]]) {
    rot("elbow" + side, 0.08 + w * 0.25 * (1 + sign * -s) + run * 1.1);
    rot("arm" + side, -run * 0.4 * sign * s);
    rot("legs" + side, run * 0.25 * sign * s);
    rot("knee" + side, -run * 0.6 * Math.max(0, sign * Math.cos(p.phase ?? 0)));
    const leg = j["legs" + side], knee = j["knee" + side];
    if (leg && j["ankle" + side]) j["ankle" + side].rotation.x = -(leg.rotation.x + knee.rotation.x) * 0.8;
  }
  rot("torso", -run * 0.22);

  rot("torso", 0, p.twist ?? 0);
  rot("head", 0, -(p.twist ?? 0) * 0.3);

  // dialogue: nods plus alternating hand beats
  const talk = (p.talk ?? 0) * style.talk;
  if (talk) {
    const beat = Math.sin(TAU * 1.3 * t), other = Math.sin(TAU * 0.8 * t + 1);
    rot("head", 0.06 * talk * Math.sin(TAU * 2.6 * t), 0.08 * talk * other);
    rot("armR", talk * (0.35 + 0.15 * beat));
    rot("elbowR", talk * (0.7 + 0.25 * beat));
    rot("armL", talk * 0.15 * Math.max(0, other));
    rot("elbowL", talk * 0.4 * Math.max(0, other));
  }

  const point = g("point"), shrug = g("shrug"), think = g("think"), carry = g("carry");
  const shock = g("shock"), panic = g("panic");
  to("armR", point, 1.5); to("elbowR", point, 0); to("wristR", point, 0);
  for (const [side, sign] of [["R", 1], ["L", -1]]) {
    to("arm" + side, shrug, 0.15, sign * 0.45); to("elbow" + side, shrug, 1.3); to("wrist" + side, shrug, 0.4);
    to("arm" + side, carry, 0.45, sign * 0.04); to("elbow" + side, carry, 1.1);
    to("arm" + side, shock, 0.8, sign * 0.5); to("elbow" + side, shock, 1.2);
    to("arm" + side, panic, 2.6 + 0.25 * Math.sin(TAU * 3 * t + sign), sign * 0.3);
    to("elbow" + side, panic, 0.5);
  }
  to("armR", think, 0.55); to("elbowR", think, 2.0);
  rot("head", -0.1 * think, 0.12 * think, 0.1 * think);

  rot("torso", 0.14 * shock);
  rot("head", 0.18 * shock);
  const slump = (p.slump ?? 0) + (style.stance.slump ?? 0) * (1 - w);
  rot("torso", -0.14 * slump);
  rot("head", -0.22 * slump);
  rot("head", 0.22 * (p.nod ?? 0) * Math.sin(TAU * 1.8 * t), 0.4 * (p.shake ?? 0) * Math.sin(TAU * 1.8 * t));

  if (rig.isR15) ground(rig, run * 0.25 * Math.abs(Math.cos(p.phase ?? 0)));
};

// Moves the body up or down so the lowest sole touches y = 0 (plus a running lift).
const point = new THREE.Vector3();
const chain = new THREE.Matrix4();
export const ground = (rig, lift = 0) => {
  let low = Infinity;
  for (const ankle of rig.feet) {
    chain.identity();
    for (let o = ankle; o !== rig.joints.root; o = o.parent) {
      o.updateMatrix();
      chain.premultiply(o.matrix);
    }
    for (const mesh of ankle.children) {
      const pos = mesh.geometry?.getAttribute("position");
      if (!pos) continue;
      for (let i = 0; i < pos.count; i++) low = Math.min(low, point.fromBufferAttribute(pos, i).applyMatrix4(chain).y);
    }
  }
  if (low < Infinity) rig.joints.root.position.y = lift - low;
};

// Puts a prop in a hand. Call once after loading; offset is in character units.
export const holdProp = (rig, side, object, offset = [0, 0, -0.3]) => {
  let socket = rig.joints["hand" + side];
  if (!socket) {
    // Pia: one-piece arm, so the socket goes near the bottom of the arm mesh.
    const arm = rig.joints["arm" + side];
    if (!arm) return false;
    const box = new THREE.Box3();
    for (const mesh of arm.children) {
      if (!mesh.geometry) continue;
      mesh.geometry.computeBoundingBox();
      box.union(mesh.geometry.boundingBox);
    }
    socket = new THREE.Group();
    socket.position.set((box.min.x + box.max.x) / 2, box.min.y + 0.35, 0);
    arm.add(socket);
    rig.joints["hand" + side] = socket;
    socket.userData.base = socket.position.clone();
  }
  object.position.set(...offset);
  socket.add(object);
  return true;
};
