import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig, interpolate, random } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "../rig/loadRig";
import { perform, holdProp } from "../rig/actions";
import { makeNPC } from "../rig/npc";
import { loadHall, solveSit, applySit, place, ease, span, pulse, mix, glance, clamp,
  FLOOR, DAIS, CELL, CROWD, AUGIE, PIA, KIKO, RENZ, BOARD, EXTRAS } from "../scene2/Scene2";
import { LINES, SUBS, SHOTS, VOICES, DURATION, boardState } from "./timeline";
import { makeBoard3 } from "./graphics";
import { Notebook } from "./Notebook";

const speaking = (f, who) => LINES.some(([a, b, w]) => w === who && f >= a && f < b);
const hop = (f, a, b) => { const u = clamp((f - a) / (b - a), 0, 1); return 0.9 * 4 * u * (1 - u); };
const JORDAN = [6.2, DAIS, 6.8];
const JORDAN_FACE = [-5, -2];

const animate = (f, fps, st) => {
  const t = f / fps + 40; // offset so idle motion differs from Scene 2
  const { augie, jordan, pia, kiko, renz, folk } = st;

  // Mayor Augie: watches the board, nods along
  {
    const body = mix(CROWD, BOARD, ease(f, 0, 20) * (1 - ease(f, 600, 640)));
    place(augie, AUGIE[0], AUGIE[1], AUGIE[2], body);
    perform(augie, { t, nod: 0.3 * pulse(f, 255, 300) + 0.2 * pulse(f, 535, 575), twist: 0.08 * Math.sin(t) });
  }

  // Jordan: calm, composed, reassuring. Nothing about his acting is off.
  {
    place(jordan, JORDAN[0], JORDAN[1], JORDAN[2], JORDAN_FACE);
    const talk = speaking(f, "jordan");
    perform(jordan, {
      t: t + 3, carry: 0.2, talk: talk ? 0.75 : 0,
      nod: 0.25 * pulse(f, 615, 660) + 0.2 * pulse(f, 725, 748),
      shrug: 0.3 * span(f, 695, 740, 15, 12),
      headYaw: glance(JORDAN[0], JORDAN[2], JORDAN_FACE, [-2, -8], 0.6) * ease(f, 600, 625),
    });
    st.dust.forEach((d, i) => {
      const k = (f * 0.022 + i * 0.173) % 1;
      d.mesh.position.set(d.x, -0.15 - k * 1.3, d.z);
      d.mesh.scale.setScalar(0.5 * (1 - k) + 0.05);
    });
  }

  // Pia: confident, analytical, a little exasperated
  {
    const toKiko = ease(f, 255, 275) * (1 - ease(f, 380, 400));
    const body = mix(BOARD, [KIKO[0], KIKO[2]], toKiko);
    place(pia, PIA[0], PIA[1], PIA[2], body);
    const toBoard = pulse(f, 385, 428);
    perform(pia, {
      t: t + 1.3, talk: speaking(f, "pia") ? 1 : 0,
      point: 0.7 * pulse(f, 266, 296) + 0.9 * toBoard,
      shake: 0.5 * pulse(f, 262, 290), headPitch: -0.08 * pulse(f, 262, 285),
      armR: 0.25 * span(f, 430, 540, 20, 20),
      headYaw: glance(PIA[0], PIA[2], body, [KIKO[0], KIKO[2]], 0.8) * pulse(f, 255, 400) * 0.5,
    });
  }

  // Kiko: jumps to the wrong conclusion, then deflates
  {
    const toPia = ease(f, 262, 290) * (1 - ease(f, 392, 415));
    const body = mix(BOARD, [PIA[0], PIA[2]], toPia);
    const jump = hop(f, 203, 225) + hop(f, 228, 250);
    place(kiko, KIKO[0], KIKO[1] + jump, KIKO[2], body);
    const cheer = span(f, 198, 255, 6, 8);
    perform(kiko, {
      t: t + 2.1, talk: speaking(f, "kiko") ? 1 : 0,
      panic: 0.65 * cheer,
      slump: 0.7 * ease(f, 270, 300) * (1 - ease(f, 400, 440)),
      shrug: 0.5 * span(f, 300, 360, 15, 15),
      shock: 0.6 * span(f, 560, 600, 10, 12),
      headPitch: -0.15 * ease(f, 285, 320) * (1 - ease(f, 400, 440)),
    });
  }

  // Renz: stays in the cell; looks up when the three suspects are named
  {
    const body = [10, -3.4];
    place(renz, RENZ[0], RENZ[1], RENZ[2], body);
    perform(renz, {
      t: t + 4, carry: 0.4, slump: 0.5,
      headPitch: -0.3 * (1 - pulse(f, 575, 612)),
      headYaw: glance(RENZ[0], RENZ[2], body, [-9, 6], 1.0) * pulse(f, 575, 612) * 0.7,
      shock: 0.35 * pulse(f, 575, 612),
    });
    applySit(renz);
  }

  folk.forEach((r, i) => {
    const [x, z] = EXTRAS[i].at;
    place(r, x, FLOOR, z, mix(BOARD, [-8, 5], (i % 2) * 0.5));
    perform(r, { t: t + i * 1.7, talk: 0 });
  });
};

const Director = ({ stage }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const f = frame, st = stage;
    if (!st.ready) { // interior from the first frame
      st.ready = true;
      st.hide.forEach((o) => { o.visible = false; });
      st.walls.forEach((o) => o.traverse((m) => { if (m.isMesh) m.castShadow = false; }));
    }
    animate(f, fps, st);

    // Warm key from the east-south-east, fixed all scene so shadows keep one direction.
    st.sun.position.set(58, 24, -30);
    st.sun.target.position.set(0, 2, 0);
    st.sun.target.updateMatrixWorld();

    const pos = st.motes.geometry.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, -20 + random(`mx${i}`) * 40 + Math.sin(f * 0.01 + i) * 0.8,
        2 + ((random(`my${i}`) * 14 + f * 0.012 * (0.4 + random(`ms${i}`))) % 14),
        -26 + random(`mz${i}`) * 34 + Math.cos(f * 0.008 + i) * 0.6);
    }
    pos.needsUpdate = true;

    const bs = boardState(f);
    const key = JSON.stringify([bs.rows, bs.caption, bs.hl, bs.hl >= 0 ? bs.glow : 0, bs.zero, bs.meaning, bs.pivots, bs.zcol, bs.sol]);
    if (key !== st.boardKey) { st.boardKey = key; st.board.draw(bs); }

    const shot = SHOTS.find(([a, b]) => f >= a && f < b) ?? SHOTS[SHOTS.length - 1];
    const [a, b, p0, l0, v0, p1, l1, v1] = shot;
    const e = ease(f, a, b);
    const pp = mix(p0, p1, e), ll = mix(l0, l1, e);
    const h = 0.012;
    camera.position.set(pp[0] + h * Math.sin(f * 0.09), pp[1] + h * Math.sin(f * 0.06 + 1), pp[2]);
    camera.lookAt(ll[0], ll[1], ll[2]);
    camera.fov = v0 + (v1 - v0) * e;
    camera.updateProjectionMatrix();

    // Per-shot lighting: soft warm eye light from the camera side keeps faces readable;
    // a cool rim from behind the subject separates them from the hall. No extra shadows.
    const look = new THREE.Vector3(...ll);
    const dir = look.clone().sub(camera.position).normalize();
    st.fill.position.copy(camera.position).add(new THREE.Vector3(-1.5, 1.5, 0));
    st.fill.target.position.copy(look);
    st.rim.position.copy(look).addScaledVector(dir, 12).add(new THREE.Vector3(0, 7, 0));
    st.rim.target.position.copy(look);
    st.fill.target.updateMatrixWorld();
    st.rim.target.updateMatrixWorld();
  });
  return null;
};

const Overlay = () => {
  const frame = useCurrentFrame();
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  const band = (pos) => ({
    position: "absolute", left: 0, right: 0, [pos]: 0, height: 300,
    backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)",
    WebkitMaskImage: `linear-gradient(${pos === "top" ? "to bottom" : "to top"}, #000 0%, transparent 100%)`,
    maskImage: `linear-gradient(${pos === "top" ? "to bottom" : "to top"}, #000 0%, transparent 100%)`,
  });
  return (
    <AbsoluteFill style={{ fontFamily: "Arial, sans-serif", textAlign: "center", pointerEvents: "none" }}>
      <div style={band("top")} />
      <div style={band("bottom")} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 60%, rgba(20,10,40,0.3) 100%)" }} />
      <Notebook frame={frame} />
      {sub && (
        <div style={{ position: "absolute", bottom: 250, left: 90, right: 90, display: "flex", justifyContent: "center" }}>
          <div style={{ color: "#fff", fontSize: 46, fontWeight: 700, lineHeight: 1.28, maxHeight: 2 * 46 * 1.28 + 24,
            overflow: "hidden", padding: "10px 22px", borderRadius: 14, background: "rgba(8,6,16,0.55)", textShadow: "0 2px 4px #000" }}>
            {sub[2]}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const load = async () => {
  const [hall, augie, jordan, pia, kiko, renz] = await Promise.all([
    loadHall(), ...["augie", "jordan", "pia", "kiko", "renz"].map(loadRiggedCharacter)]);
  const folk = EXTRAS.map((e, i) => makeNPC(`npc${i}`, e.look));
  renz.sit = solveSit(renz, 2.7 - CELL);

  const white = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  const dust = [];
  for (const [side, size] of [["L", 0.42], ["R", 0.3]]) { // chalk dust on Jordan's hands, as in Scene 2
    const g = new THREE.Group();
    const patch = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 8), white);
    patch.scale.set(1, 0.55, 1);
    g.add(patch);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), white);
      g.add(m);
      dust.push({ mesh: m, x: (random(`dx${side}${i}`) - 0.5) * 0.5, z: (random(`dz${side}${i}`) - 0.5) * 0.5 });
    }
    holdProp(jordan, side, g, [0, 0, 0]);
  }

  const sun = new THREE.DirectionalLight("#ffc98a", 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 220 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  const fill = new THREE.DirectionalLight("#ffe9d2", 0.55);
  const rim = new THREE.DirectionalLight("#c4d4ff", 0.9);
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute("position",
    new THREE.BufferAttribute(new Float32Array(60 * 3), 3)),
    new THREE.PointsMaterial({ color: "#ffe2b0", size: 0.14, transparent: true, opacity: 0.45, depthWrite: false }));
  motes.frustumCulled = false;
  return { hall, hide: hall.hide, walls: hall.walls, augie, jordan, pia, kiko, renz, folk, dust,
    sun, fill, rim, motes, board: makeBoard3(), boardKey: "", ready: false };
};

export const Scene3 = () => {
  const [handle] = useState(() => delayRender("Loading Scene 3", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => { load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender); }, [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {stage && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.3, far: 1500 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}>
          <Director stage={stage} />
          <color attach="background" args={["#a9bde6"]} />
          <fog attach="fog" args={["#e6c7b0", 110, 600]} />
          <hemisphereLight args={["#8a9bff", "#5a4a80", 0.4]} />
          {[stage.sun, stage.fill, stage.rim].map((l) => (
            <React.Fragment key={l.uuid}><primitive object={l} /><primitive object={l.target} /></React.Fragment>))}
          <primitive object={stage.hall.root} />
          <primitive object={stage.board.mesh} />
          <primitive object={stage.motes} />
          {[stage.augie, stage.jordan, stage.pia, stage.kiko, stage.renz, ...stage.folk]
            .map((r) => <primitive key={r.name} object={r.character} />)}
        </ThreeCanvas>
      )}
      <Overlay />
      {VOICES.filter(([, file]) => file).map(([from, file]) => (
        <Sequence key={from} from={from} layout="none"><Audio src={staticFile(`audio/${file}`)} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
