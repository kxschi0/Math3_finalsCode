// Math cards for Scene 7. Top of the frame only: clear of faces and of the subtitles.
import React from "react";
import { interpolate } from "remotion";
import { AT } from "./timeline";

const MONO = '"Courier New",Consolas,monospace';
const AMBER = "#ffd36e", CYAN = "#7fe3ff", RED = "#ff7a70";
const clampI = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const k = (f, a) => interpolate(f, [a, a + 12], [0, 1], clampI);

const Card = ({ frame, from, to, border = AMBER, children }) => (frame < from || frame >= to ? null : (
  <div style={{ position: "absolute", top: 110, left: 50, right: 50, padding: "22px 24px", borderRadius: 28,
    background: "rgba(10,8,30,0.92)", border: `3px solid ${border}`, color: "#fff", textAlign: "center",
    opacity: Math.min(k(frame, from), interpolate(frame, [to - 8, to], [1, 0], clampI)) }}>{children}</div>
));
const Line = ({ frame, at, size = 52, color = "#fff", children }) => (
  <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: size, color, lineHeight: 1.4, whiteSpace: "pre",
    opacity: k(frame, at) }}>{children}</div>
);
const Title = ({ children, color = AMBER }) => <div style={{ fontSize: 36, fontWeight: 900, color, marginBottom: 6 }}>{children}</div>;

const Equation = ({ label, eq, color, opacity }) => (
  <div style={{ flex: 1, padding: "16px 6px", borderRadius: 20, border: `3px solid ${color}`, opacity }}>
    <div style={{ fontSize: 28, fontWeight: 900, color, minHeight: 68 }}>{label}</div>
    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 35, whiteSpace: "pre" }}>{eq}</div>
  </div>
);

export const Panels7 = ({ frame }) => {
  const add = AT.add[0], cmp = AT.compare[0], fl = AT.flash[0];
  return (
    <>
      <Card frame={frame} from={add} to={AT.add[1]} border={CYAN}>
        <Title color={CYAN}>COEFFICIENTS: ROW 1 + ROW 2</Title>
        <Line frame={frame} at={add + 10}>{"  (1, 1, 1)"}</Line>
        <Line frame={frame} at={add + 40}>{"+ (2, 3, 4)"}</Line>
        <Line frame={frame} at={add + 80} color={AMBER}>{"= (3, 4, 5)"}</Line>
        <Line frame={frame} at={add + 115} size={34} color={CYAN}>Ito ang Row 3 ✔</Line>
      </Card>

      <Card frame={frame} from={cmp} to={AT.compare[1]} border={RED}>
        <Title>CONSTANTS: DAPAT GANOON DIN</Title>
        <Line frame={frame} at={cmp + 10} size={76}>6 + 17 = 23</Line>
        <Line frame={frame} at={cmp + 50} size={40}>pero ang nakasulat sa Row 3:</Line>
        <Line frame={frame} at={cmp + 75} size={100} color={RED}>23 ≠ 24</Line>
      </Card>

      <Card frame={frame} from={fl + 10} to={AT.flash[1]} border="#e6c58f">
        <Title color="#f2d6a2">ALIBI NI TITO</Title>
        <div style={{ display: "flex", gap: 14 }}>
          <Equation label="SINABI NI TITO" eq="2x − y + z = 3" color="#f2d6a2" opacity={k(frame, fl + 110)} />
          <Equation label="NAKALAGAY NA CARD NIYA" eq="2x + 3y + 4z = 17" color={RED} opacity={k(frame, fl + 210)} />
        </div>
      </Card>
    </>
  );
};
