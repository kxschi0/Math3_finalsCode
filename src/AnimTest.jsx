import React, { useEffect, useState } from "react";
import { AbsoluteFill, delayRender, continueRender, cancelRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "./rig/loadRig";
import { applyPose, easeInOut } from "./rig/pose";

// Readiness test: Pia idles, walks, turns, gestures and walks back; the other five idle out of sync.
const CAST = ["pia", "kiko", "renz", "jordan", "augie", "tito"];
const BACKROW = { kiko: -8, renz: -4, jordan: 0, augie: 4, tito: 8 };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const DIST = 12, WALK1 = [60, 75], WALK2 = [225, 60], CYCLE = 0.9; // CYCLE: stride lengths per body height

const heroState = (f, H) => {
  const d = (s, [start, len]) => DIST * easeInOut((s - start) / len);
  const d1 = d(f, WALK1), d2 = d(f, WALK2);
  const speed = Math.abs(d(f + 1, WALK1) - d1) + Math.abs(d(f + 1, WALK2) - d2);
  return {
    z: 2 + d1 - d2,
    yaw: Math.PI * easeInOut((f - 135) / 30),
    w: clamp01(speed / 0.06),
    phase: ((d1 + d2) / (CYCLE * H)) * Math.PI * 2,
    arm: clamp01((f - 165) / 30) - clamp01((f - 215) / 20),
    wave: f > 185 && f < 215 ? 1 : 0,
    headYaw: 0.5 * easeInOut((f - 150) / 25) - 0.5 * easeInOut((f - 225) / 25),
  };
};

const Director = ({ rigs }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const t = frame / fps;
    const pia = rigs.pia;
    const h = heroState(frame, pia.H);
    pia.character.position.set(-3, 0, h.z);
    pia.character.rotation.y = Math.PI + h.yaw;
    applyPose(pia, { t, w: h.w, phase: h.phase, armR: h.arm, wave: h.wave, headYaw: h.headYaw });
    for (const name of Object.keys(BACKROW)) {
      rigs[name].character.position.set(BACKROW[name], 0, -6);
      applyPose(rigs[name], { t, w: 0 });
    }
    // eased push-in that follows Pia
    const k = easeInOut(frame / 150);
    camera.position.set(2 * (1 - k), 7 - 2.5 * k, 46 * (1 - k) + (h.z + 22) * k);
    camera.lookAt(-3 * k, 3.2, 2 * (1 - k) + h.z * k);
  });
  return null;
};

export const AnimTest = () => {
  const [handle] = useState(() => delayRender("Loading rigged characters", { timeoutInMilliseconds: 120000 }));
  const [rigs, setRigs] = useState(null);

  useEffect(() => {
    Promise.all(CAST.map(loadRiggedCharacter))
      .then((list) => {
        const byName = Object.fromEntries(list.map((r) => [r.name, r]));
        console.table(list.map((r) => ({ name: r.name, rig: r.report, height: r.H.toFixed(2) })));
        setRigs(byName);
        continueRender(handle);
      })
      .catch((error) => cancelRender(error));
  }, [handle]);

  return (
    <AbsoluteFill>
      {rigs && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 50, near: 1, far: 2000 }}>
          <Director rigs={rigs} />
          <color attach="background" args={["#d9c3a5"]} />
          <fog attach="fog" args={["#d9c3a5", 150, 520]} />
          <hemisphereLight args={["#b9cde8", "#6b5a45", 1.1]} />
          <directionalLight
            position={[-70, 55, 45]}
            color="#ffd7a1"
            intensity={2.6}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-60}
            shadow-camera-right={60}
            shadow-camera-top={60}
            shadow-camera-bottom={-60}
            shadow-camera-far={300}
            shadow-bias={-0.0005}
            shadow-normalBias={0.05}
          />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[600, 600]} />
            <meshStandardMaterial color="#b9a88a" roughness={0.95} />
          </mesh>
          {CAST.map((n) => (
            <primitive key={n} object={rigs[n].character} />
          ))}
        </ThreeCanvas>
      )}
      <AbsoluteFill style={{ pointerEvents: "none", color: "white", font: "bold 28px sans-serif", padding: 24, textShadow: "0 0 6px #000" }}>
        {rigs && CAST.map((n) => `${n}: ${rigs[n].report}`).join("  |  ")}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
