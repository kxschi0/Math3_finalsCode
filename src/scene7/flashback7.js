// Tito's alibi flashback: the Scene 5 night street, clipboard and flashlight, restaged on a small patch of road.
// Uses only Scene 5 props and coordinates. The full plaza is not loaded.
import * as THREE from "three";
import { holdProp, perform } from "../rig/actions";
import { place } from "../scene2/Scene2";
import { makeClipboard, makeFlashlight, makeStreetlights, makeStreetSign } from "../scene5/set";
import { TITO, ROAD_Y } from "../scene5/timeline";
import { AT, voice, ease } from "./timeline";

export const makeFlashback = (tito) => {
  const group = new THREE.Group();
  const road = new THREE.Mesh(new THREE.PlaneGeometry(90, 70),
    new THREE.MeshStandardMaterial({ color: "#4a4854", roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, ROAD_Y - 0.02, 45);
  road.receiveShadow = true;
  // two streetlights beside Tito; the third one belongs to the crosswalk and is not needed
  group.add(road, ...makeStreetlights().slice(0, 2), makeStreetSign("KALYE TRES", 9, 36));

  holdProp(tito, "L", makeClipboard(), [0, -0.1, -0.45]);
  const torch = makeFlashlight();
  holdProp(tito, "R", torch, [0, -0.1, -0.45]);
  tito.character.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.add(tito.character);
  group.visible = false;
  return { group, tito, torch };
};

export const animateFlashback = (f, fps, { tito, torch }) => {
  const [from, to] = AT.flash;
  const k = Math.max(0, Math.min(1, (f - from) / (to - from)));
  const x = TITO[0] - 5 * k; // the same unhurried stroll as Scene 5
  const z = TITO[1];
  place(tito, x, ROAD_Y, z, [x - 6, z + 5]);
  perform(tito, {
    t: f / fps + 4.2,
    w: ease(f, from, from + 10) * (1 - ease(f, to - 14, to)),
    phase: 5 * k * 1.4,
    talk: voice(f, "tito"),
    carry: 0.8,
    headYaw: 0.12 * Math.sin((f / fps) * 1.1),
  });
  const j = tito.joints;
  torch.rotation.set(-((j.armR?.rotation.x ?? 0) + (j.elbowR?.rotation.x ?? 0)) - 0.65, Math.PI, 0);
};
