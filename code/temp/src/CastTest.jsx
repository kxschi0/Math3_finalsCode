import React, { useEffect, useState } from "react";
import { AbsoluteFill, delayRender, continueRender, cancelRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "./rig/loadRig";
import { perform, holdProp } from "./rig/actions";

// Every movement in turn, 2 seconds each. Set the "solo" prop to a name to test one character.
const CAST = ["pia", "kiko", "renz", "jordan", "augie", "tito"];
export const MOVES = ["idle", "head", "body", "arm", "wave", "walk", "run", "talk", "point",
  "shrug", "think", "carry", "shock", "slump", "nod", "shake", "panic"];
export const SEG = 60;

const Director = ({ rigs, names }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const move = MOVES[Math.floor(frame / SEG) % MOVES.length];
    const local = frame % SEG;
    const k = Math.min(1, local / 15, (SEG - 1 - local) / 15); // ease in and out
    const t = frame / fps;
    names.forEach((name, i) => {
      const rig = rigs[name];
      const solo = names.length === 1;
      rig.character.position.set(solo ? 0 : (i % 3 - 1) * 5, 0, solo ? 0 : Math.floor(i / 3) * -6);
      rig.character.rotation.y = Math.PI + (move === "body" ? k * Math.sin(t * 3) : 0);
      const p = { t, phase: t * 7 };
      if (move === "head") p.headYaw = 0.8 * k * Math.sin(t * 3);
      else if (move === "body") p.twist = 0.3 * k * Math.sin(t * 3);
      else if (move === "arm") p.armR = k;
      else if (move === "wave") { p.armR = k; p.wave = 1; }
      else if (move === "walk") p.w = k;
      else if (move !== "idle") p[move] = k;
      if (move === "run") p.phase = t * 11;
      perform(rig, p);
    });
    const d = names.length === 1 ? 15 : 34;
    camera.position.set(d * 0.35, 8, d);
    camera.lookAt(0, 3.2, names.length === 1 ? 0 : -3);
  });
  return null;
};

export const CastTest = ({ solo = "" }) => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("Loading cast", { timeoutInMilliseconds: 120000 }));
  const [rigs, setRigs] = useState(null);
  const names = CAST.includes(solo) ? [solo] : CAST;

  useEffect(() => {
    Promise.all(CAST.map(loadRiggedCharacter))
      .then((list) => {
        const byName = Object.fromEntries(list.map((r) => [r.name, r]));
        // test prop: a stick of chalk in Jordan's left hand
        const chalk = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.8),
          new THREE.MeshStandardMaterial({ color: "#ffffff" }));
        holdProp(byName.jordan, "L", chalk);
        setRigs(byName);
        continueRender(handle);
      })
      .catch(cancelRender);
  }, [handle]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#d9c3a5" }}>
      {rigs && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 1, far: 500 }}>
          <Director rigs={rigs} names={names} />
          <hemisphereLight args={["#b9cde8", "#6b5a45", 1.3]} />
          <directionalLight position={[-20, 30, 25]} intensity={2.2} castShadow />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[200, 200]} />
            <meshStandardMaterial color="#b9a88a" />
          </mesh>
          {names.map((n) => <primitive key={n} object={rigs[n].character} />)}
        </ThreeCanvas>
      )}
      <AbsoluteFill style={{ color: "#222", font: "bold 36px sans-serif", padding: 32 }}>
        {MOVES[Math.floor(frame / SEG) % MOVES.length]}
        {rigs && <div style={{ fontSize: 24 }}>{names.map((n) => `${n}: ${rigs[n].report}`).join(" | ")}</div>}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
