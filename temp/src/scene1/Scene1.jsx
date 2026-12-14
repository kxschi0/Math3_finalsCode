import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig, interpolate, Easing, random } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "../rig/loadRig";
import { perform } from "../rig/actions";
import { makeNPC } from "../rig/npc";
import { loadNightPlaza, makeDisplay } from "./set";
import { T, SUBS, VOICES } from "./timeline";

const GROUND = 0.55;
const RENZ = [4.7, -24.5];
const ease = (f, a, b) => interpolate(f, [a, b], [0, 1],
  { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// [start position, end position, delay, look]
const FOLK = [
  [[-33, -14], [-4, -21], 0, { shirt: "#8a3b3b", pants: "#2e3550", skin: "#c98d62", hair: "#1c1410" }],
  [[-35, 2], [-3.1, -15], 8, { shirt: "#3d6b55", pants: "#3a2f28", skin: "#e0ac82", hair: "#4a2c1a" }],
  [[33, -14], [7.8, -20], 4, { shirt: "#b58b39", pants: "#33333b", skin: "#a86f4a", hair: "#101010" }],
  [[35, 2], [6.5, -13], 12, { shirt: "#5a4a85", pants: "#283a36", skin: "#d29a72", hair: "#2b1d12" }],
];

const face = (rig, x, z, tx, tz) => {
  rig.character.position.set(x, GROUND, z);
  rig.character.rotation.y = Math.PI + Math.atan2(tx - x, tz - z);
};

const animate = (frame, fps, { renz, folk }) => {
  const f = Math.min(frame, T.freeze); // everything holds still from the freeze frame on
  const t = f / fps;

  folk.forEach((rig, i) => {
    const [from, to, delay] = FOLK[i];
    const start = T.rush + delay;
    const k = ease(f, start, start + 105);
    const [x, z] = mix(from, to, k);
    const running = ease(f, start, start + 8) * (1 - ease(f, start + 88, start + 105));
    const target = k < 0.9 ? to : RENZ;
    const turn = ease(f, start + 88, start + 112);
    const look = mix(to, target, turn);
    face(rig, x, z, look[0] + (turn === 0 ? (to[0] - from[0]) : 0), look[1] + (turn === 0 ? (to[1] - from[1]) : 0));
    const point = ease(f, T.interrupt - 4, T.interrupt + 4); // all four on the same frames
    const speaking = (i === 0 && f >= 330 && f < 390) || (i === 2 && f >= 395 && f < 482) || (f >= T.interrupt && f < T.dutch);
    const dist = Math.hypot(to[0] - from[0], to[1] - from[1]) * k;
    rig.character.visible = f >= start && f < T.dutch; // clear the frame for Renz
    perform(rig, {
      t: t + i * 1.7, run: running, phase: dist * 0.9, point,
      talk: speaking && point < 0.5 ? 1 : 0,
      shock: i === 2 ? ease(f, 385, 400) * (1 - ease(f, 440, 455)) * 0.6 : 0,
    });
    rig.mouth.scale.y = speaking ? 1 + 2.5 * Math.abs(Math.sin(t * 14 + i)) : 1;
  });

  face(renz, RENZ[0], RENZ[1], RENZ[0] - 0.8, 0);
  const trying = ease(f, 485, 500) * (1 - ease(f, T.interrupt, T.interrupt + 6));
  const flinch = ease(f, T.interrupt, T.interrupt + 8);
  renz.character.visible = f >= T.houses[1]; // kept hidden until the pull-back
  perform(renz, {
    t: f < 485 ? 1 : t, // frozen until he tries to speak
    headYaw: f < 485 ? 0.45 * Math.sin(ease(f, 395, 475) * Math.PI * 2) : 0,
    talk: trying, armR: trying * 0.25, shock: 0.35 * ease(f, 300, 330) + 0.65 * flinch,
  });
};

const Director = ({ stage }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    animate(frame, fps, stage);
    const f = Math.min(frame, T.freeze);

    stage.lamps.forEach((l, i) => { l.visible = f >= T.lights + (i / stage.lamps.length) * 90; });

    const step = Math.floor((frame - T.display) / 9) % 3;
    const blink = frame > T.display && frame < 150 && random(`blink${Math.floor(frame / 3)}`) < 0.12;
    if (frame < T.display || blink) stage.display.draw([""], "#000");
    else if (frame < 150 && step === 0) stage.display.draw(["EXPECTED: 1"], "#5dff9a");
    else if (frame < 150 && step === 1) stage.display.draw(["DETECTED: 0"], "#ffb347");
    else stage.display.draw(["0 = 1"], "#ff3b3b");

    let pos, look, roll = 0;
    if (f < T.houses[0]) { // low angle on the empty pedestal, slow push-in
      const k = ease(f, T.cut, T.houses[0]);
      pos = mix([0, 1.3, -11], [0, 1.6, -15], k);
      look = [0, 4.6, -29];
    } else if (f < T.houses[1]) { // lights coming on
      pos = [0, 13, 36];
      look = mix([-42, 4, 14], [-42, 4, -10], ease(f, ...T.houses));
    } else if (f < T.dutch) { // pull back to reveal Renz and the crowd
      const k = ease(f, ...T.reveal);
      pos = mix([0, 2.5, -13], [1.5, 7, 16], k);
      look = mix([0, 4.5, -29], [1.5, 3.8, -22], k);
      const push = ease(f, 485, T.interrupt);
      pos = mix(pos, [2.5, 6, 6], push);
    } else {
      pos = mix([8, 2.4, -13], [6.8, 3, -15.5], ease(f, T.dutch, T.freeze));
      look = [RENZ[0], 4.3, RENZ[1]];
      roll = 0.22;
    }
    camera.position.set(...pos);
    camera.lookAt(...look);
    camera.rotateZ(roll);
  });
  return null;
};

const Overlay = () => {
  const frame = useCurrentFrame();
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  const red = frame >= T.display && frame < 135 ? 0.12 + 0.12 * Math.sin(frame * 0.7) : 0;
  const wipe = frame >= T.wipe && frame < T.title + 8;
  const bar = { position: "absolute", left: 0, width: "100%" };
  return (
    <AbsoluteFill style={{ fontFamily: "Arial, sans-serif", textAlign: "center" }}>
      <AbsoluteFill style={{ boxShadow: `inset 0 0 300px rgba(255,20,40,${red})` }} />
      {frame >= T.cut + 10 && frame < T.freeze && (
        <div style={{ position: "absolute", top: 240, left: 0, right: 0, color: "#ff1f2d", fontSize: 150,
          fontWeight: 900, textShadow: "0 0 30px #ff0000, 0 6px 8px #000",
          scale: String(1 + 0.08 * Math.sin(frame * 0.7)) }}>
          WEE-WOO!
        </div>
      )}
      {frame < T.cut && <AbsoluteFill style={{ backgroundColor: "#000" }} />}
      {frame >= T.freeze && frame < T.freeze + 4 && <AbsoluteFill style={{ backgroundColor: "#fff", opacity: 0.6 }} />}
      {frame >= T.freeze && frame < T.wipe && (
        <div style={{ position: "absolute", top: 200, left: 90, right: 90, padding: "24px 20px",
          background: "#c3101f", color: "#fff", fontSize: 58, fontWeight: 900, rotate: "-3deg" }}>
          RENZ — new kid, 2 days in town.
        </div>
      )}
      {frame >= T.title && (
        <AbsoluteFill style={{ background: "#07060c", color: "#fff", justifyContent: "center", padding: 90 }}>
          <div style={{ fontSize: 110, fontWeight: 900, lineHeight: 1.05 }}>In This Town, You Can’t Lie…</div>
          <div style={{ fontSize: 62, marginTop: 40, color: "#ffc857" }}>Unless You Change the Math</div>
        </AbsoluteFill>
      )}
      {wipe && Array.from({ length: 24 }, (_, i) => {
        const cover = 1 - Math.abs(frame - T.title) / 24;
        return random(`g${i}-${frame}`) < cover ? (
          <div key={i} style={{ ...bar, top: i * 80, height: 82,
            translate: `${(random(`x${i}-${frame}`) - 0.5) * 120}px 0`,
            background: ["#07060c", "#07060c", "#ff2244", "#22e0ff"][Math.floor(random(`c${i}-${frame}`) * 4)] }} />
        ) : null;
      })}
      {sub && (
        <div style={{ position: "absolute", bottom: 250, left: 70, right: 70, color: "#fff", fontSize: 44,
          fontWeight: 700, lineHeight: 1.3, textShadow: "0 0 8px #000, 0 3px 4px #000" }}>
          {sub[2]}
        </div>
      )}
    </AbsoluteFill>
  );
};

const load = async () => {
  const [set, renz] = await Promise.all([loadNightPlaza(), loadRiggedCharacter("renz")]);
  const folk = FOLK.map(([, , , look], i) => makeNPC(`npc${i}`, look));
  return { ...set, renz, folk, display: makeDisplay() };
};

export const Scene1 = () => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("Loading Scene 1", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => {
    load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender);
  }, [handle]);
  const sfx = [[T.cut, "glitch"], [T.interrupt, "sting"], [T.wipe, "glitch"]];

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {stage && (
        <AbsoluteFill style={{ filter: frame >= T.freeze ? "grayscale(1) contrast(1.15)" : "none" }}>
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 50, near: 0.5, far: 1000 }}>
          <Director stage={stage} />
          <color attach="background" args={["#171433"]} />
          <fog attach="fog" args={["#171433", 25, 190]} />
          <hemisphereLight args={["#7d7fd0", "#1d1730", 0.75]} />
          {/* low moon from the side for long violet-blue shadows */}
          <directionalLight position={[-55, 32, 10]} color="#9db4ff" intensity={1.8} castShadow
            shadow-mapSize={[2048, 2048]} shadow-camera-left={-50} shadow-camera-right={50}
            shadow-camera-top={50} shadow-camera-bottom={-50} shadow-camera-far={160}
            shadow-bias={-0.0005} shadow-normalBias={0.05} />
          <pointLight position={[0, 6, -23]} color="#ffb76b" intensity={60} distance={30} />
          <pointLight position={[8, 7, -16]} color="#ff9e57" intensity={45} distance={28} />
          <primitive object={stage.plaza} />
          <primitive object={stage.display.mesh} />
          {stage.lamps.map((l) => <primitive key={l.uuid} object={l} />)}
          <primitive object={stage.renz.character} />
          {stage.folk.map((r) => <primitive key={r.name} object={r.character} />)}
        </ThreeCanvas>
        </AbsoluteFill>
      )}
      <Overlay />
      {/* siren as fixed 3-second clips; the last one is cut off exactly when the name card drops */}
      {Array.from({ length: Math.ceil((T.freeze - T.cut - 10) / 90) }, (_, i) => {
        const from = T.cut + 10 + i * 90;
        return (
          <Sequence key={`siren${from}`} from={from} durationInFrames={Math.min(90, T.freeze - from)} layout="none">
            <Audio src={staticFile("audio/siren.wav")} volume={i === 0 ? 0.35 : 0.15} />
          </Sequence>
        );
      })}
      {sfx.map(([from, name], i) => (
        <Sequence key={i} from={from} layout="none">
          <Audio src={staticFile(`audio/${name}.wav`)} volume={0.6} />
        </Sequence>
      ))}
      {VOICES.filter(([, file]) => file).map(([from, file]) => (
        <Sequence key={from} from={from} layout="none"><Audio src={staticFile(`audio/${file}`)} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
