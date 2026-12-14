// Scene 9: FINAL REVEAL. Golden hour. Every frame is a pure function of useCurrentFrame().
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "../rig/loadRig";
import { AT, DURATION, SUBS, VOICES, AUDIO, ease, inFlash, isMorning } from "./timeline";
import { makeSet9 } from "./set9";
import { makeActors, animateActors, NAMES } from "./acting9";
import { aimCamera } from "./camera9";
import { Panels9 } from "./Panels9";

const SUN_DIR = new THREE.Vector3(-0.72, 0.42, 0.52).normalize();
const night = (f) => inFlash(f) && !isMorning(f);

const Director = ({ stage: st }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const f = frame;
    const { set, actors, sun, fill } = st;
    set.update(f);
    // the gate stands closed until the guards take Jordan out
    if (f < AT.escort[0]) set.parts.doorL.rotation.y = set.parts.doorR.rotation.y = 0;
    animateActors(f, fps, actors);
    actors.torch.userData.update(f);
    const { target, shot } = aimCamera(f, camera, actors);

    // keep the torch upright in Jordan's hand
    if (actors.torch.parent) {
      actors.torch.parent.updateWorldMatrix(true, false);
      actors.torch.parent.getWorldQuaternion(actors.torch.quaternion).invert();
    }
    // chalk palm: faces the lens, just in front of his left hand
    const show = f >= AT.print[0] + 45 && f < AT.print[1];
    actors.palm.visible = actors.palmBack.visible = show;
    if (show) {
      const toLens = camera.position.clone().sub(target).normalize();
      [[actors.palm, 0.75, 1], [actors.palmBack, 0.72, 1.14]].forEach(([m, d, size]) => {
        m.position.copy(target).addScaledVector(toLens, d);
        m.quaternion.copy(camera.quaternion);
        m.scale.setScalar(size);
      });
    }

    sun.intensity = night(f) ? 0.5 : 3.2;
    sun.color.set(night(f) ? "#9db2ff" : "#ffc073");
    sun.target.position.copy(target);
    sun.position.copy(target).addScaledVector(SUN_DIR, 110);
    sun.target.updateMatrixWorld();
    fill.intensity = shot.sub === "hand" || shot.sub === "sleeve" ? 0.9 : 0.6;
    fill.position.copy(camera.position).add(new THREE.Vector3(-1.5, 1.5, 0));
    fill.target.position.copy(target);
    fill.target.updateMatrixWorld();
  });
  return null;
};

const Overlay = () => {
  const frame = useCurrentFrame();
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  // a soft dim behind the row operations keeps the matrix the brightest thing on screen
  const dim = 0.3 * ease(frame, AT.rref[0], AT.rref[0] + 12) * (1 - ease(frame, AT.sub[0] + 58, AT.sub[0] + 70));
  return (
    <AbsoluteFill style={{ fontFamily: "Arial, sans-serif", textAlign: "center", pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 62%, rgba(45,20,40,0.32) 100%)" }} />
      <AbsoluteFill style={{ background: `rgba(10,8,24,${dim})` }} />
      <Panels9 frame={frame} />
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
  const [set, ...rigs] = await Promise.all([makeSet9(), ...NAMES.map(loadRiggedCharacter)]);
  const actors = makeActors(rigs);
  const sun = new THREE.DirectionalLight("#ffc073", 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 260 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.05;
  const fill = new THREE.DirectionalLight("#ffe6d2", 0.6);
  return { set, actors, sun, fill };
};

export const Scene9 = () => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("Loading Scene 9", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => { load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender); }, [handle]);
  const sky = night(frame) ? "#141b33" : "#f3b16c";
  const a = stage?.actors;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {stage && (
        <AbsoluteFill style={{ filter: inFlash(frame) ? "grayscale(1) contrast(1.15)" : "none" }}>
          <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.3, far: 1500 }}
            gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}>
            <Director stage={stage} />
            <color attach="background" args={[sky]} />
            <fog attach="fog" args={[sky, 140, 600]} />
            <hemisphereLight args={["#9db4ff", "#6b5568", night(frame) ? 0.9 : 0.7]} />
            {[stage.sun, stage.fill].map((l) => (
              <React.Fragment key={l.uuid}><primitive object={l} /><primitive object={l.target} /></React.Fragment>))}
            <primitive object={stage.set.root} />
            {[...Object.values(a.cast), ...a.guards, a.shadow].map((r) => <primitive key={r.name} object={r.character} />)}
            {[a.palm, a.palmBack, a.board.mesh].map((o) => <primitive key={o.uuid} object={o} />)}
          </ThreeCanvas>
        </AbsoluteFill>
      )}
      <Overlay />
      {VOICES.filter(([, file]) => file).map(([from, file]) => (
        <Sequence key={`${from}-${file}`} from={from} layout="none"><Audio src={staticFile(`audio/${file}`)} /></Sequence>
      ))}
      {AUDIO.map(([from, file, length, volume]) => (
        <Sequence key={`${from}-${file}`} from={from} durationInFrames={length} layout="none">
          <Audio src={staticFile(`audio/${file}`)} volume={volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
export { DURATION };
