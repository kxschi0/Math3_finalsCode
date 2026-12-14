// Scene 8: THE VAULT. Golden hour. Every frame is a pure function of useCurrentFrame().
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "../rig/loadRig";
import { AT, DURATION, SUBS, VOICES, SHOTS, ease } from "./timeline";
import { loadVault } from "./vault8";
import { makeActors, animateActors } from "./acting8";
import { Panels8 } from "./Panels8";

const mixv = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

const Director = ({ stage: st }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const f = frame;
    st.vault.update(f);
    animateActors(f, fps, st.actors);
    const shot = SHOTS.find(([a, b]) => f >= a && f < b) ?? SHOTS[SHOTS.length - 1];
    const [a, b, p0, l0, v0, p1, l1, v1] = shot;
    const e = ease(f, a, b);
    const look = new THREE.Vector3(...mixv(l0, l1, e));
    camera.position.set(...mixv(p0, p1, e));
    camera.lookAt(look);
    camera.fov = v0 + (v1 - v0) * e;
    camera.updateProjectionMatrix();
    st.fill.position.copy(camera.position).add(new THREE.Vector3(-1.5, 1.5, 0));
    st.fill.target.position.copy(look);
    st.fill.target.updateMatrixWorld();
  });
  return null;
};

const GOLD = "radial-gradient(circle at 60% 40%, #ffe6a8 0%, #f2a043 45%, #6a3358 100%)"; // same wash that ends Scene 7

const Overlay = () => {
  const frame = useCurrentFrame();
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  const gold = Math.max(1 - ease(frame, 0, 40), ease(frame, DURATION - 36, DURATION - 2));
  // narrow anime-style crop on Pia's eyes after the first row operation
  const crop = frame >= AT.op1[0] + 105 && frame < AT.op1[1] ? 560 * ease(frame, AT.op1[0] + 105, AT.op1[0] + 125) : 0;
  const bar = { position: "absolute", left: 0, right: 0, height: crop, background: "#08060f" };
  return (
    <AbsoluteFill style={{ fontFamily: "Arial, sans-serif", textAlign: "center", pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 62%, rgba(32,16,46,0.32) 100%)" }} />
      {crop > 0 && (<><div style={{ ...bar, top: 0 }} /><div style={{ ...bar, bottom: 0 }} /></>)}
      <Panels8 frame={frame} />
      <AbsoluteFill style={{ opacity: gold, background: GOLD }} />
      {sub && (
        <div style={{ position: "absolute", bottom: 250, left: 90, right: 90, display: "flex", justifyContent: "center" }}>
          <div style={{ color: "#fff", fontSize: 46, fontWeight: 700, lineHeight: 1.28, padding: "10px 22px",
            borderRadius: 14, background: "rgba(8,6,16,0.66)", textShadow: "0 2px 4px #000" }}>
            {sub[3]}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const load = async () => {
  const [vault, pia, kiko] = await Promise.all([loadVault(), ...["pia", "kiko"].map(loadRiggedCharacter)]);
  const fill = new THREE.DirectionalLight("#ffe2c8", 0.55);
  return { vault, actors: makeActors(pia, kiko), fill };
};

export const Scene8 = () => {
  const [handle] = useState(() => delayRender("Loading Scene 8", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => { load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender); }, [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#120f1f" }}>
      {stage && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.3, far: 1000 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2 }}>
          <Director stage={stage} />
          <color attach="background" args={["#f0a860"]} />
          <hemisphereLight args={["#8f9cff", "#4a3a66", 0.75]} />
          <primitive object={stage.fill} />
          <primitive object={stage.fill.target} />
          <primitive object={stage.vault.set} />
          <primitive object={stage.actors.notebook} />
          {[stage.actors.pia, stage.actors.kiko].map((r) => <primitive key={r.name} object={r.character} />)}
        </ThreeCanvas>
      )}
      <Overlay />
      {VOICES.filter(([, file]) => file).map(([from, file]) => (
        <Sequence key={`${from}-${file}`} from={from} layout="none"><Audio src={staticFile(`audio/${file}`)} /></Sequence>
      ))}
      {/* the only sound effects; nothing plays during the silence after z = 3 */}
      <Sequence from={AT.open[0] + 6} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/vault_clunk.wav")} />
      </Sequence>
      <Sequence from={AT.open[0] + 30} durationInFrames={135} layout="none">
        <Audio src={staticFile("audio/vault_choir.wav")} volume={0.7} />
      </Sequence>
    </AbsoluteFill>
  );
};
export { DURATION };
