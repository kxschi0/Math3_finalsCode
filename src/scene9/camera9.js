// Scene 9 camera. Subjects sit below centre ("drop") so the math panels never cover a face.
import * as THREE from "three";
import { AT } from "./timeline";
import { ease } from "./timeline";

// S(beat, from, to, subject, yaw, height0, height1, drop, elevation)
// subject: cast name (yaw is relative to where they face), "sleeve", "hand", or [x, y, z] (absolute yaw).
// height = world units visible top to bottom.
const S = (id, a, b, sub, yaw, h0, h1 = h0, drop = 0.25, elev = 0.12) =>
  ({ from: AT[id][0] + a, to: b === null ? AT[id][1] : AT[id][0] + b, sub, yaw, h0, h1, drop, elev });
const PI = Math.PI;
const GRID = [14, 0.7, 13], TILE = [8, 1.5, 26], GATE = [14, 4, -46], PED = [0, 5, -28];

export const SHOTS = [
  S("arrive", 0, 40, [-4, 3.5, 5], 0.5, 15, 13, 0, 0.3),
  S("arrive", 40, null, "pia", 0.45, 9, 8, 0.3),
  S("tito", 0, null, "tito", -0.45, 8, 7.5),
  S("mayor", 0, null, "augie", 0.4, 9, 8.5, 0.3),
  S("susi", 0, null, "augie", -0.35, 6, 5.2, 0.1),
  S("confess1", 0, null, "jordan", 0.5, 7, 5.5, 0.1),
  S("confess2", 0, 84, "jordan", -0.45, 8, 7, 0.3),
  S("confess2", 84, 152, "pia", 0.5, 7, 6.2, 0.15),
  S("confess2", 152, 220, "jordan", 0.15, 5, 4.4, 0.05),
  S("confess2", 220, 300, "augie", -0.5, 7, 6.5, 0.1),
  S("confess2", 300, null, "jordan", 0, 4.6, 3.6, 0.05),
  S("flash", 0, 75, [-2, 4, -28], 0.25, 18, 16, 0.1),
  S("flash", 75, null, [-13, 3.8, -21.5], 0.2, 10.5, 9.5, 0.1),
  S("renz", 0, 34, [-3, 3, 0], 0.15, 24, 23, 0.1, 0.35), // everyone turns; silence
  S("renz", 34, null, "renz", 0.4, 8.5, 5.5, 0.12),
  S("ask", 0, null, "pia", 0.5, 7, 6.5),
  S("grid", 0, null, GRID, PI, 34, 31, 0, 1.3),
  S("quad", 0, 70, GRID, PI, 34, 32, 0.3, 1.3),
  S("quad", 70, null, "pia", 0.45, 9.5, 9, 0.3),
  S("rref", 0, null, "pia", -0.3, 9.5, 9.5, 0.36), // no zoom while the matrices change
  S("sub", 0, 150, "pia", 0.35, 9, 8.5, 0.32),
  S("sub", 150, null, TILE, PI, 24, 16, 0.25, 0.9),
  S("stand", 0, null, [8.8, 2.5, 26], PI - 0.3, 14, 12, 0, 0.35),
  S("reveal", 0, 58, [8, 1.8, 25], PI, 9, 6.5, 0, 0.45), // pause, then the Leading One rolls out
  S("reveal", 58, null, [8.3, 3, 23], PI, 19, 18, 0, 0.3),
  S("kiko", 0, null, "kiko", -0.4, 7.5, 6.8),
  S("jordan", 0, null, "jordan", 0.4, 5.5, 5),
  S("verdict", 0, null, "augie", 0.45, 8, 7, 0.15),
  S("print", 0, 45, "sleeve", 0, 2.5, 1.9, 0.3),
  S("print", 45, null, "hand", 0, 3.2, 2.8, 0.45),
  S("escort", 0, null, GATE, 0.12, 24, 23, 0, 0.18),
  S("slam", 0, null, GATE, 0, 19, 18, 0, 0.12),
  S("pedestal", 0, null, PED, 0, 11, 10, 0, 0.1),
  S("narrator", 0, null, PED, 0.1, 11, 27, 0.05, 0.22),
  S("end", 0, null, PED, 0.1, 27, 28, 0.05, 0.22),
];

const world = (o) => o.getWorldPosition(new THREE.Vector3());

export const aimCamera = (f, camera, actors) => {
  const s = SHOTS.find((q) => f >= q.from && f < q.to) ?? SHOTS[SHOTS.length - 1];
  const e = ease(f, s.from, s.to);
  const h = s.h0 + (s.h1 - s.h0) * e;
  const { cast } = actors;
  Object.values(cast).forEach((r) => r.character.updateMatrixWorld(true));
  const facing = (r) => r.character.rotation.y - PI;
  let target, dir, dist = Math.max(h * 1.35, 4);

  if (s.sub === "sleeve") {
    const arm = cast.pia.joints.armL;
    target = arm.localToWorld(actors.print.centre.clone());
    dir = new THREE.Vector3(-1, 0, 0).applyQuaternion(arm.getWorldQuaternion(new THREE.Quaternion()));
  } else if (s.sub === "hand") {
    const j = cast.jordan.joints;
    target = world(j.handL ?? j.armL ?? j.head);
    dir = new THREE.Vector3(Math.sin(facing(cast.jordan)), 0.05, Math.cos(facing(cast.jordan)));
  } else {
    let yaw = s.yaw;
    if (Array.isArray(s.sub)) target = new THREE.Vector3(...s.sub);
    else {
      const rig = cast[s.sub];
      target = world(rig.joints.head ?? rig.joints.hips);
      target.y += 0.5;
      yaw += facing(rig);
    }
    dir = new THREE.Vector3(Math.sin(yaw), s.elev, Math.cos(yaw));
  }

  camera.position.copy(target).addScaledVector(dir.normalize(), dist);
  const look = target.clone();
  look.y += (s.drop * h) / 2;
  camera.lookAt(look);
  camera.fov = 2 * Math.atan(h / 2 / camera.position.distanceTo(look)) * (180 / PI);
  camera.updateProjectionMatrix();
  return { target, shot: s };
};
