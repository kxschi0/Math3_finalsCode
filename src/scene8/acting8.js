// Blocking and acting for Pia and Kiko. Everything is a function of the frame.
import * as THREE from "three";
import { random } from "remotion";
import { perform, holdProp } from "../rig/actions";
import { place } from "../scene2/Scene2";
import { makeNotebook } from "../scene5/set";
import { AT, ease, voice, FLOOR, PIA_AT, KIKO_AT, PIA_DESK, EXIT } from "./timeline";

const DOOR = [7.5, 10];
const DIAL_SPOT = [3.6, 7.2];
const PIA_SAFE = [3.5, 2], KIKO_SAFE = [2, 4]; // outside the swing of the door

// keys: [[frame, x, z, y], ...] -> position, walk weight, walk phase, heading point
const path = (f, keys) => {
  let [, x, z, y = FLOOR] = keys[0], w = 0, dir = null, walked = 0;
  for (let i = 1; i < keys.length; i++) {
    const [fa, xa, za, ya = FLOOR] = keys[i - 1], [fb, xb, zb, yb = FLOOR] = keys[i];
    const k = Math.max(0, Math.min(1, (f - fa) / Math.max(1, fb - fa)));
    if (f >= fa) { x = xa + (xb - xa) * k; z = za + (zb - za) * k; y = ya + (yb - ya) * k; }
    const d = Math.hypot(xb - xa, zb - za);
    walked += d * k;
    if (f >= fa && f < fb && d > 0.01) { w = 1; dir = [xb, zb]; }
  }
  return { x, z, y, w, dir, phase: walked * 0.9 };
};

const A = AT;
const RUN = A.sprint[0] + 30;
const PIA_KEYS = [
  [0, ...PIA_AT], [A.open[0], ...PIA_AT], [A.open[0] + 28, ...PIA_SAFE],
  [A.renz[0] - 1, ...PIA_SAFE], [A.renz[0], ...PIA_AT],           // moved while the card inserts are on screen
  [A.start[0] - 1, ...PIA_AT], [A.start[0], ...PIA_DESK],
  [RUN, ...PIA_DESK], [RUN + 34, 14, -7], [RUN + 62, ...EXIT], [RUN + 100, 20.8, -15.5, 8],
];
const KIKO_KEYS = [
  [0, ...KIKO_AT], [A.dials[0] - 30, ...KIKO_AT], [A.dials[0], ...DIAL_SPOT],
  [A.open[0], ...DIAL_SPOT], [A.open[0] + 28, ...KIKO_SAFE],
  [A.renz[0] - 1, ...KIKO_SAFE], [A.renz[0], ...KIKO_AT],
  [RUN + 24, ...KIKO_AT], [RUN + 76, 14, -7], [RUN + 108, ...EXIT],
];

export const makeActors = (pia, kiko) => {
  // notebook lies on the table; the pencil rides in Pia's right hand
  const notebook = makeNotebook();
  notebook.rotation.x = -Math.PI / 2;
  notebook.position.set(PIA_DESK[0], 4.08, -2);
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 6),
    new THREE.MeshStandardMaterial({ color: "#f2c230", roughness: 0.6 }));
  pencil.rotation.x = 0.9;
  holdProp(pia, "R", pencil, [0, -0.2, 0.25]);
  const bead = new THREE.MeshStandardMaterial({ color: "#cfeaff", roughness: 0.1, emissive: "#3b5f78" });
  const sweat = [-0.3, 0.3].map((x) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), bead);
    m.userData.x = x;
    (pia.joints.head ?? pia.joints.hips).add(m);
    return m;
  });
  return { pia, kiko, notebook, pencil, sweat };
};

export const animateActors = (f, fps, { pia, kiko, notebook, pencil, sweat }) => {
  const t = f / fps;
  const solving = f >= A.start[0] && f < A.jordan[1];
  const writing = solving && !(f >= A.z[0] && f < A.y[0]) ? 1 : 0; // she stops dead for z = 3 and the silence

  {
    const p = path(f, PIA_KEYS);
    let look = DOOR;
    if (f >= A.huss[0] && f < A.start[0]) look = [11, -0.5];
    if (solving || (f >= A.sprint[0] && f < RUN)) look = [PIA_DESK[0], 2];
    place(pia, p.x, p.y, p.z, p.dir ?? look);
    perform(pia, {
      t: t + 1.3, w: p.w, run: f >= RUN ? p.w : 0, phase: p.phase * 1.4, talk: voice(f, "pia"),
      think: 0.5 * ease(f, A.free[0], A.free[0] + 12) * (1 - ease(f, A.x1[0], A.x1[0] + 12)),
      headPitch: solving ? -0.22 * writing - 0.05 : 0,
      shock: 0.3 * ease(f, A.huss[0] + 30, A.huss[0] + 40) * (1 - ease(f, A.huss[1] - 8, A.huss[1])),
    });
    const arm = pia.joints.armR;
    if (writing && arm) {
      arm.rotation.x += 1.15 + 0.09 * Math.sin(t * 17);
      arm.rotation.z += 0.07 * Math.sin(t * 11 + 1);
    }
    pencil.visible = solving;
    notebook.visible = f >= A.start[0];
    sweat.forEach((d, i) => {
      const k = (t * 0.35 + random(`s8${i}`)) % 1;
      d.visible = solving || (f >= A.panic[0] && f < A.start[0]);
      d.position.set(d.userData.x, 0.95 - 0.55 * k, -0.6);
    });
  }

  {
    const p = path(f, KIKO_KEYS);
    let look = DOOR;
    if (f >= A.panic[0]) look = f < A.panic[0] + 55 ? [-9, 1.5] : [3, -1.5];
    if (f >= A.start[0]) look = [3, -1.5];
    place(kiko, p.x, p.y, p.z, p.dir ?? look);
    perform(kiko, {
      t: t + 2.1, w: p.w, run: f >= RUN ? p.w : 0, phase: p.phase * 1.4, talk: voice(f, "kiko"),
      point: 0.7 * ease(f, A.atoms[0], A.atoms[0] + 15) * (1 - ease(f, A.atoms[1] - 20, A.atoms[1]))
        + ease(f, A.dials[0], A.dials[0] + 10) * (1 - ease(f, A.dials[1] - 10, A.dials[1])),
      panic: 0.7 * ease(f, A.panic[0] + 8, A.panic[0] + 20) * (1 - ease(f, A.huss[1] - 10, A.huss[1])),
      // anxious while she works, then very still when he understands
      shake: f >= A.scale[0] + 105 && f < A.scale[1] ? 0.3 : 0,
      shock: 0.5 * ease(f, A.jordan[0] + 10, A.jordan[0] + 36) * (1 - ease(f, A.sprint[0], A.sprint[0] + 20)),
    });
  }
};
