// Scene 8 math frames. Each one owns the whole picture, so no face is ever behind a matrix.
// The lower 500 px stay empty for subtitles.
import React from "react";
import { interpolate } from "remotion";
import { AT, MATH } from "./timeline";

const MONO = '"Courier New",Consolas,monospace';
const AMBER = "#ffd36e", CYAN = "#7fe3ff", GREEN = "#7dffb0", DIM = "#cdd3ff";
const k = (f, a) => interpolate(f, [a, a + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Line = ({ f, at = 0, size = 52, color = "#fff", gap = 10, children }) => (
  <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: size, color, whiteSpace: "pre", marginTop: gap,
    lineHeight: 1.3, opacity: k(f, at) }}>{children}</div>
);
const Title = ({ children, color = AMBER }) => <div style={{ fontSize: 46, fontWeight: 900, color, marginBottom: 18 }}>{children}</div>;

const Matrix = ({ rows, hot = [], size = 56, box }) => (
  <div style={{ display: "inline-block", margin: "18px 0", padding: "12px 20px", fontFamily: MONO, fontWeight: 700, fontSize: size,
    borderLeft: "7px solid #fff", borderRight: "7px solid #fff", borderRadius: 14,
    boxShadow: box ? `0 0 0 6px ${AMBER}` : "none" }}>
    {rows.map((r, i) => (
      <div key={i} style={{ display: "flex", lineHeight: 1.45, color: hot.includes(i) ? AMBER : "#fff" }}>
        {r.map((v, j) => (
          <div key={j} style={{ width: size * 1.8, textAlign: "center", borderLeft: j === 3 ? "6px dashed #fff" : "none" }}>{v}</div>
        ))}
      </div>
    ))}
  </div>
);

const R1 = [1, 1, 1, 6];
const M0 = [R1, [2, -1, 1, 3], [1, 2, -1, 2]];
const M1 = [R1, [0, -3, -1, -9], [1, 2, -1, 2]];
const M2 = [R1, [0, -3, -1, -9], [0, 1, -2, -4]];
const M3 = [R1, [0, 1, -2, -4], [0, -3, -1, -9]];
const M4 = [R1, [0, 1, -2, -4], [0, 0, -7, -21]];
const REF = [R1, [0, 1, -2, -4], [0, 0, 1, 3]];

// title, before, after, highlighted rows, working lines
const OPS = {
  op1: ["R₂ − 2R₁ → R₂", M0, M1, [1], ["  (2, −1, 1 | 3)", "− 2(1, 1, 1 | 6)", "= (0, −3, −1 | −9)"]],
  op2: ["R₃ − R₁ → R₃", M1, M2, [2], ["  (1, 2, −1 | 2)", "−  (1, 1, 1 | 6)", "= (0, 1, −2 | −4)"]],
  swap: ["R₂ ↔ R₃", M2, M3, [1, 2], ["Leading 1 sa Row 2:", "mas madaling gamitin"]],
  op3: ["R₃ + 3R₂ → R₃", M3, M4, [2], ["  (0, −3, −1 | −9)", "+ 3(0, 1, −2 | −4)", "= (0, 0, −7 | −21)"]],
  scale: ["−1/7 R₃ → R₃", M4, REF, [2], ["−1/7 (0, 0, −7 | −21)", "= (0, 0, 1 | 3)"]],
};

const Op = ({ f, id }) => {
  const [title, before, after, hot, work] = OPS[id];
  const a = MATH[id][0];
  return (
    <>
      <Title color={CYAN}>{title}</Title>
      <Matrix rows={before} hot={hot} size={44} />
      {work.map((w, i) => <Line key={w} f={f} at={a + 8 + i * 9} size={42} color={DIM}>{w}</Line>)}
      <div style={{ opacity: k(f, a + 32) }}><Matrix rows={after} hot={hot} size={50} /></div>
    </>
  );
};

const Chem = ({ f }) => {
  const atoms = AT.atoms[0], on = (at) => f >= at;
  const solving = on(AT.x1[0]);
  return (
    <>
      <Title>CHEMICAL BALANCING: PROPANE COMBUSTION</Title>
      <Line f={f} size={42}>x₁C₃H₈ + x₂O₂ → x₃CO₂ + x₄H₂O</Line>
      <Line f={f} size={32} color={DIM}>Pareho ang atoms ng bawat element sa magkabilang panig</Line>
      <div style={{ height: 26 }} />
      <Line f={f} at={atoms + 70} color={CYAN}>Carbon:   3x₁ = x₃</Line>
      <Line f={f} at={atoms + 165} color={CYAN}>Hydrogen: 8x₁ = 2x₄</Line>
      <Line f={f} at={atoms + 245} color={CYAN}>Oxygen:   2x₂ = 2x₃ + x₄</Line>
      <Line f={f} at={AT.free[0] + 10} size={36} color={AMBER} gap={24}>3 equations, 4 unknowns → 1 free variable</Line>
      {solving && <Line f={f} at={AT.x1[0] + 20} color={GREEN}>Piliin: x₁ = 1</Line>}
      <Line f={f} at={AT.x34[0] + 15}>x₃ = 3(1) = 3</Line>
      <Line f={f} at={AT.x34[0] + 70}>2x₄ = 8(1) = 8 ⟹ x₄ = 4</Line>
      <Line f={f} at={AT.x2[0] + 20}>2x₂ = 2(3) + 4 = 10 ⟹ x₂ = 5</Line>
      <Line f={f} at={AT.balanced[0] + 8} size={44} color={AMBER} gap={28}>(x₁, x₂, x₃, x₄) = (1, 5, 3, 4)</Line>
      <Line f={f} at={AT.balanced[0] + 40} size={46} color={GREEN}>C₃H₈ + 5O₂ → 3CO₂ + 4H₂O</Line>
    </>
  );
};

const content = (id, f) => {
  const a = MATH[id][0];
  if (id === "chem") return <Chem f={f} />;
  if (OPS[id]) return <Op f={f} id={id} />;
  if (id === "start") return (<><Title>ANG TATLONG TUNAY NA CARD</Title>
    <Line f={f} size={50}>x + y + z = 6</Line><Line f={f} size={50}>2x − y + z = 3</Line><Line f={f} size={50}>x + 2y − z = 2</Line>
    <Matrix rows={M0} size={62} /></>);
  if (id === "ref") return (<><Title>ROW ECHELON FORM (REF)</Title><Matrix rows={REF} size={66} box /></>);
  if (id === "z") return (<><Title>ROW 3</Title><Matrix rows={REF} hot={[2]} size={52} /><Line f={f} at={a + 10} size={130} color={GREEN}>z = 3</Line></>);
  if (id === "y") return (<><Title>BACK-SUBSTITUTION: ROW 2</Title>
    <Line f={f} at={a}>y − 2z = −4</Line><Line f={f} at={a + 12}>y − 2(3) = −4</Line><Line f={f} at={a + 24} size={110} color={GREEN}>y = 2</Line></>);
  if (id === "x") return (<><Title>BACK-SUBSTITUTION: ROW 1</Title>
    <Line f={f} at={a}>x + y + z = 6</Line><Line f={f} at={a + 12}>x + 2 + 3 = 6</Line><Line f={f} at={a + 24} size={110} color={GREEN}>x = 1</Line></>);
  return (<><Title color={GREEN}>(x, y, z) = (1, 2, 3)</Title>
    <Line f={f} at={a + 6}>1 + 2 + 3 = 6 ✔</Line>
    <Line f={f} at={a + 20}>2(1) − 2 + 3 = 3 ✔</Line>
    <Line f={f} at={a + 34}>1 + 2(2) − 3 = 2 ✔</Line>
    <Line f={f} at={a + 50} size={38} color={AMBER} gap={30}>Tugma ang lahat ng tatlong card</Line></>);
};

export const Panels8 = ({ frame }) => {
  const id = Object.keys(MATH).find((m) => frame >= MATH[m][0] && frame < MATH[m][1]);
  if (!id) return null;
  return (
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 30%, #2b2350 0%, #100c22 75%)",
      color: "#fff", textAlign: "center", fontFamily: "Arial, sans-serif", padding: "120px 40px 0" }}>
      {content(id, frame)}
    </div>
  );
};
