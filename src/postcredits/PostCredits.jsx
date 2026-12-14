// The barangay hall, redressed as a classroom. Every frame is a pure function of useCurrentFrame().
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "../rig/loadRig";
import { perform, holdProp } from "../rig/actions";
import { makeNPC } from "../rig/npc";
import { loadHall, solveSit, applySit, place, glance, ease, FLOOR } from "../scene2/Scene2";
import { CUT, SUBS, AUDIO, DURATION } from "./timeline";

const SEAT = 1.4; // seat height above the floor
const PIA = [1, -11];
const TEACHER = [7, -0.5];
const SEATS = { pia: PIA, renz: [1, -17], kiko: [-2.6, -17], tito: [6.5, -11] };
const EXTRAS = [
  [[-4.5, -5], "#8a3b3b"], [[1, -5], "#3d6b55"], [[6.5, -5], "#b58b39"], [[-4.5, -11], "#5a4a85"], [[6.5, -17], "#2f6f8f"],
];

const box = (parent, material, size, pos) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  m.position.set(...pos);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};

// one desk, chair and quiz paper per student
const makeDesks = (seats) => {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#a8743f", roughness: 0.85 });
  const iron = new THREE.MeshStandardMaterial({ color: "#4a4f58", roughness: 0.7 });
  const paper = new THREE.MeshStandardMaterial({ color: "#fdfbf2", roughness: 1 });
  for (const [x, z] of seats) {
    box(g, wood, [2.8, 0.2, 1.5], [x, FLOOR + 2.5, z + 1.7]);
    box(g, paper, [0.9, 0.03, 1.1], [x - 0.6, FLOOR + 2.62, z + 1.55]);
    box(g, wood, [1.8, 0.2, 1.3], [x, FLOOR + SEAT - 0.1, z - 0.1]);
    box(g, wood, [1.8, 1.6, 0.2], [x, FLOOR + SEAT + 0.8, z - 0.85]);
    for (const dx of [-1.25, 1.25]) box(g, iron, [0.15, 2.4, 1.2], [x + dx, FLOOR + 1.2, z + 1.7]);
    box(g, iron, [1.6, 1.2, 0.15], [x, FLOOR + 0.6, z - 0.4]);
  }
  return g;
};

const load = async () => {
  const [hall, pia, renz, kiko, tito] = await Promise.all([
    loadHall(), ...["pia", "renz", "kiko", "tito"].map(loadRiggedCharacter)]);
  // clear the hearing furniture; this changes only this scene's own copy of the hall
  hall.hide.forEach((o) => { o.visible = false; });
  ["Story", "Seating", "HallCell"].forEach((n) => { const o = hall.root.getObjectByName(n); if (o) o.visible = false; });
  hall.walls.forEach((o) => o.traverse((m) => { if (m.isMesh) m.castShadow = false; }));

  const npc = (name, shirt) => makeNPC(name, { shirt, pants: "#2e3550", skin: "#c98d62", hair: "#1c1410" });
  const cast = [pia, renz, kiko, tito].map((rig) => ({ rig, at: SEATS[rig.name] }))
    .concat(EXTRAS.map(([at, shirt], i) => ({ rig: npc(`student${i}`, shirt), at })));
  cast.forEach(({ rig }) => { rig.sit = solveSit(rig, SEAT); });
  const teacher = npc("teacher", "#e9e4d4");

  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 6),
    new THREE.MeshStandardMaterial({ color: "#f2c230" }));
  pencil.rotation.x = 0.9;
  holdProp(pia, "R", pencil, [0, -0.2, 0.25]);

  return { hall, cast, teacher, desks: makeDesks(cast.map((c) => c.at)) };
};

const talking = (f, who) => SUBS.some(([a, b, w]) => w === who && f >= a && f < b) ? 1 : 0;

const animate = (f, fps, { cast, teacher }) => {
  const t = f / fps;

  place(teacher, TEACHER[0], FLOOR, TEACHER[1], f < CUT.snap ? [15.7, 9.4] : PIA);
  perform(teacher, { t, talk: talking(f, "teacher"), headPitch: f < CUT.snap ? 0.3 * ease(f, 2, 18) : 0 });

  cast.forEach(({ rig, at: [x, z] }, i) => {
    const { name } = rig;
    rig.character.rotation.set(0, 0, 0);
    place(rig, x, FLOOR, z, [x, 9]);
    const isPia = name === "pia";
    // the class turns slowly, one after another; Renz and Kiko are already behind her
    const turn = isPia ? 0 : ease(f, CUT.react + 6 + i * 4, CUT.react + 46 + i * 4);
    const yaw = glance(x, z, [x, 9], PIA, 2.3) * turn;
    const duo = f >= CUT.duo;
    const p = {
      t: t + i * 1.7,
      talk: isPia ? 0 : talking(f, name) * (name === "renz" ? 0.25 : 0.7), // Renz stays deadpan
      twist: yaw * 0.45,
      headYaw: yaw * 0.55,
      headPitch: isPia ? -0.22 : -0.12 * (1 - turn), // eyes on the quiz until they turn
    };
    if (name === "renz" && duo) {
      const k = ease(f, CUT.duo, CUT.duo + 14);
      p.twist = yaw * 0.45 * (1 - k);
      p.headYaw = -0.8 * k; // toward Kiko, on his right
    }
    if (name === "kiko" && duo) {
      const k = ease(f, 284, 298);
      p.twist = 0;
      p.headYaw = 0.35 * k; // barely bothers to look over
      p.shrug = 0.35 * k;
    }
    perform(rig, p);

    const j = rig.joints;
    if (isPia && j.armR) {
      j.armR.rotation.x += 1.15 + 0.18 * Math.sin(t * 38);
      j.armR.rotation.z += 0.12 * Math.sin(t * 29 + 1);
      if (j.torso) j.torso.rotation.z += 0.04 * Math.sin(t * 19);
      if (j.head) j.head.rotation.x += 0.04 * Math.sin(t * 19 + 1);
    }
    applySit(rig);
    if (name === "renz") {
      // world-axis tilt: positive z leans the top toward -x, where Kiko sits
      rig.character.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), 0.16 * ease(f, CUT.duo, CUT.duo + 20));
    }
    rig.character.visible = !(isPia && duo);
  });
};

const WIDE = [[-10, 12, 6], [2, 2.5, -9], 62];
// [from, to, pos0, look0, fov0, pos1, look1, fov1]
const SHOTS = [
  [0, CUT.clock, ...WIDE, [-9, 11.5, 5], [2.5, 2.8, -9], 59],
  [CUT.clock, CUT.snap, [15.7, 13.6, 1], [15.7, 14, 9.4], 30, [15.7, 13.8, 2.5], [15.7, 14, 9.4], 26],
  [CUT.snap, CUT.snap + 6, ...WIDE, [3.8, 6.2, -7.2], [1, 4.2, -11], 48], // snap zoom
  [CUT.snap + 6, CUT.react, [3.8, 6.2, -7.2], [1, 4.2, -11], 48, [3.5, 6, -7.6], [1, 4.3, -11], 43],
  [CUT.react, CUT.duo, [1, 15, 8], [1, 2.5, -12], 56, [1, 14, 7], [1, 3, -12], 52],
  [CUT.duo, DURATION, [-0.8, 10, -8.5], [-0.8, 3.8, -17], 56, [-0.8, 9.2, -9.2], [-0.8, 4, -17], 51],
];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

const Director = ({ stage }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    animate(f, fps, stage);
    const [a, b, p0, l0, v0, p1, l1, v1] = SHOTS.find(([from, to]) => f >= from && f < to) ?? SHOTS[SHOTS.length - 1];
    const e = ease(f, a, b);
    camera.position.set(...mix(p0, p1, e));
    camera.lookAt(...mix(l0, l1, e));
    camera.fov = v0 + (v1 - v0) * e;
    camera.updateProjectionMatrix();
  });
  return null;
};

export const PostCredits = () => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("Loading post-credits", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => { load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender); }, [handle]);
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", fontFamily: "Arial, sans-serif", textAlign: "center" }}>
      {stage && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 50, near: 0.3, far: 1500 }}>
          <Director stage={stage} />
          <color attach="background" args={["#bcd9f5"]} />
          <hemisphereLight args={["#e6f1ff", "#9b8468", 1.5]} />
          <directionalLight position={[30, 40, -25]} color="#fff4df" intensity={2.2} castShadow
            shadow-mapSize={[2048, 2048]} shadow-camera-left={-30} shadow-camera-right={30}
            shadow-camera-top={30} shadow-camera-bottom={-30} shadow-bias={-0.0005} shadow-normalBias={0.04} />
          <primitive object={stage.hall.root} />
          <primitive object={stage.desks} />
          {[stage.teacher, ...stage.cast.map((c) => c.rig)].map((r) => <primitive key={r.name} object={r.character} />)}
        </ThreeCanvas>
      )}
      {sub && (
        <div style={{ position: "absolute", bottom: 250, left: 90, right: 90, display: "flex", justifyContent: "center" }}>
          <div style={{ color: "#fff", fontSize: 46, fontWeight: 700, lineHeight: 1.28, padding: "10px 22px",
            borderRadius: 14, background: "rgba(8,6,16,0.66)", textShadow: "0 2px 4px #000" }}>
            {sub[3]}
          </div>
        </div>
      )}
      {frame >= CUT.black && <AbsoluteFill style={{ backgroundColor: "#000" }} />}
      {AUDIO.map(([from, file, length, volume]) => (
        <Sequence key={`${from}-${file}`} from={from} durationInFrames={length} layout="none">
          <Audio src={staticFile(`audio/${file}`)} volume={volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
