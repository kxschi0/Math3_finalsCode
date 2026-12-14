// Scene 7: THE ALTERED SYSTEM. Barangay Hall, late afternoon.
// Everything is a pure function of useCurrentFrame(), so any frame can be scrubbed to.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "../rig/loadRig";
import { perform } from "../rig/actions";
import { loadHall, solveSit, applySit, place, FLOOR, CELL, KIKO, RENZ } from "../scene2/Scene2";
import { AT, DURATION, SUBS, VOICES, SHOTS, PIA_POS, BOARD_AT, ease, voice, sepia, inFlash, whip } from "./timeline";
import { makeBoard7, boardState7 } from "./graphics";
import { Panels7 } from "./Panels7";
import { makeFlashback, animateFlashback } from "./flashback7";

// ---- acting -------------------------------------------------------------------------------------
const animate = (f, fps, st) => {
  const t = f / fps;
  const { pia, kiko, renz } = st;
  const realize = ease(f, AT.realize[0], AT.realize[0] + 24);
  const firm = ease(f, AT.realize[0] + 200, AT.realize[0] + 220);

  place(pia, PIA_POS[0], FLOOR, PIA_POS[1], BOARD_AT);
  perform(pia, {
    t: t + 1.3,
    talk: voice(f, "pia"),
    think: 0.7 * ease(f, 12, 50) * (1 - ease(f, AT.notice[0], AT.notice[0] + 18))
      + 0.45 * ease(f, AT.connect[0] + 6, AT.connect[0] + 40) * (1 - realize),
    point: 0.8 * ease(f, AT.notice[0] + 6, AT.notice[0] + 24) * (1 - ease(f, AT.notice[1] - 24, AT.notice[1])),
    headPitch: -0.06 * ease(f, AT.connect[0], AT.connect[0] + 30) * (1 - realize) + 0.05 * realize,
    shock: 0.3 * realize * (1 - ease(f, AT.realize[0] + 60, AT.realize[0] + 95)),
    armR: 0.5 * firm,
  });

  place(kiko, KIKO[0], KIKO[1], KIKO[2], PIA_POS); // quietly watching her
  perform(kiko, { t: t + 2.1 });

  place(renz, RENZ[0], RENZ[1], RENZ[2], PIA_POS);
  perform(renz, { t: t + 4, slump: 0.4 });
  applySit(renz);
};

// ---- camera, light, board -----------------------------------------------------------------------
const headOf = (rig) => {
  rig.character.updateWorldMatrix(true, true);
  const p = (rig.joints.head ?? rig.joints.hips).getWorldPosition(new THREE.Vector3());
  return [p.x, p.y + 0.55, p.z];
};
const val = (v, f, W) => (typeof v === "function" ? v(f, W) : v);
const mixv = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

const Director = ({ stage: st }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const f = frame;
    const past = inFlash(f);
    animate(f, fps, st);
    animateFlashback(f, fps, st.flash);

    st.hall.root.visible = !past;
    st.hall.hide.forEach((o) => { o.visible = false; });
    st.hall.walls.forEach((o) => o.traverse((m) => { if (m.isMesh) m.castShadow = false; }));
    [st.board.mesh, st.pia.character, st.kiko.character, st.renz.character, st.sun].forEach((o) => { o.visible = !past; });
    st.flash.group.visible = past;

    const bs = boardState7(f);
    const key = JSON.stringify(bs);
    if (key !== st.boardKey) { st.boardKey = key; st.board.draw(bs); }

    const W = { piaHead: headOf(st.pia), titoHead: headOf(st.flash.tito) };
    const shot = SHOTS.find(([a, b]) => f >= a && f < b) ?? SHOTS[SHOTS.length - 1];
    const [a, b, p0, l0, v0, p1, l1, v1] = shot;
    const e = ease(f, a, b);
    const pos = mixv(val(p0, f, W), val(p1, f, W), e);
    const look = new THREE.Vector3(...mixv(val(l0, f, W), val(l1, f, W), e));
    camera.position.set(pos[0] + 0.008 * Math.sin(f * 0.09), pos[1] + 0.008 * Math.sin(f * 0.06 + 1), pos[2]);
    camera.lookAt(look);
    camera.fov = v0 + (v1 - v0) * e;
    camera.updateProjectionMatrix();

    // soft eye light from the camera side keeps faces readable against the low sun
    st.fill.position.copy(camera.position).add(new THREE.Vector3(-1.5, 1.5, 0));
    st.fill.target.position.copy(look);
    st.fill.target.updateMatrixWorld();
  });
  return null;
};

// ---- 2D overlay ---------------------------------------------------------------------------------
const Overlay = () => {
  const frame = useCurrentFrame();
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  const old = sepia(frame);
  const gold = ease(frame, AT.whip[0] + 12, AT.vault[1] - 4);
  return (
    <AbsoluteFill style={{ fontFamily: "Arial, sans-serif", textAlign: "center", pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent ${62 - 14 * old}%, rgba(35,18,20,${0.28 + 0.3 * old}) 100%)` }} />
      <AbsoluteFill style={{ opacity: gold, background: "radial-gradient(circle at 60% 40%, #ffe6a8 0%, #f2a043 45%, #6a3358 100%)" }} />
      <Panels7 frame={frame} />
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

// ---- loading ------------------------------------------------------------------------------------
const load = async () => {
  const [hall, pia, kiko, renz, tito] = await Promise.all([
    loadHall(), ...["pia", "kiko", "renz", "tito"].map(loadRiggedCharacter)]);
  renz.sit = solveSit(renz, 2.7 - CELL);

  // late-afternoon sun: low, so the shadows are long and all point one way
  const sun = new THREE.DirectionalLight("#ffbd70", 3.4);
  sun.position.set(58, 17, -30);
  sun.target.position.set(0, 2, 0);
  sun.target.updateMatrixWorld();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 220 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  const fill = new THREE.DirectionalLight("#ffe6d2", 0.6);

  return { hall, pia, kiko, renz, sun, fill, board: makeBoard7(), boardKey: "", flash: makeFlashback(tito) };
};

export const Scene7 = () => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("Loading Scene 7", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => { load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender); }, [handle]);
  const old = sepia(frame);
  const blur = 28 * Math.sin(Math.PI * whip(frame));
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {stage && (
        <AbsoluteFill style={{ filter: `sepia(${old}) contrast(${1 - 0.08 * old}) brightness(${1 + 0.08 * old}) blur(${blur}px)` }}>
          <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.3, far: 1500 }}
            gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}>
            <Director stage={stage} />
            <color attach="background" args={[inFlash(frame) ? "#2a3050" : "#f0b477"]} />
            <fog attach="fog" args={["#d9a884", 120, 600]} />
            {/* cool violet-blue shade against the warm sun; brighter in the flashback so Tito reads */}
            <hemisphereLight args={["#9db4ff", "#655784", inFlash(frame) ? 1.3 : 0.62]} />
            {[stage.sun, stage.fill].map((l) => (
              <React.Fragment key={l.uuid}><primitive object={l} /><primitive object={l.target} /></React.Fragment>))}
            <primitive object={stage.hall.root} />
            <primitive object={stage.board.mesh} />
            {[stage.pia, stage.kiko, stage.renz].map((r) => <primitive key={r.name} object={r.character} />)}
            <primitive object={stage.flash.group} />
          </ThreeCanvas>
        </AbsoluteFill>
      )}
      <Overlay />
      {VOICES.filter(([, file]) => file).map(([from, file]) => (
        <Sequence key={`${from}-${file}`} from={from} layout="none"><Audio src={staticFile(`audio/${file}`)} /></Sequence>
      ))}
      <Sequence from={AT.realize[0]} durationInFrames={AT.whip[0] - AT.realize[0]} layout="none">
        <Audio src={staticFile("audio/heartbeat.wav")} volume={0.6} />
      </Sequence>
    </AbsoluteFill>
  );
};
export { DURATION };
