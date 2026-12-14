// 2D graphics for Scene 9. They live in the upper frame, clear of the subtitles (bottom 250 px).
import React from "react";
import { AbsoluteFill } from "remotion";
import { AT, ease, opStep } from "./timeline";
import { CARDS, OPS, MATRICES, FINGERS, PALM } from "./math";

const MONO = '"Courier New",Consolas,monospace';
const GOLD = "#ffd66b";
const inside = (f, a, b) => ease(f, a, a + 8) * (1 - ease(f, b - 8, b));

const Panel = ({ show, top = 90, children }) => show <= 0 ? null : (
  <div style={{ position: "absolute", top, left: 60, right: 60, opacity: show, padding: "22px 20px", borderRadius: 28,
    background: "rgba(14,12,30,0.9)", border: `4px solid ${GOLD}`, color: "#fff", fontFamily: MONO, fontWeight: 700 }}>
    {children}
  </div>
);
const Line = ({ size = 50, color = "#fff", children }) => (
  <div style={{ fontSize: size, color, lineHeight: 1.5, whiteSpace: "nowrap" }}>{children}</div>
);

const Cards = ({ f }) => {
  const show = inside(f, AT.arrive[0] + 70, AT.susi[0]);
  if (show <= 0) return null;
  const owner = f >= AT.mayor[0] ? "log" : f >= AT.tito[0] ? "tito" : null;
  return (
    <div style={{ opacity: show }}>
      <div style={{ position: "absolute", top: 100, left: 60, right: 60, display: "flex", gap: 30 }}>
        {CARDS.map(([name, v, n], i) => (
          <div key={name} style={{ flex: 1, height: 340, borderRadius: 22, background: "#fbf6e6", color: "#1c2a55",
            fontFamily: MONO, fontWeight: 700, boxShadow: "0 14px 30px #0008",
            transform: `translateY(${-500 * (1 - ease(f, AT.arrive[0] + 70 + i * 8, AT.arrive[0] + 92 + i * 8))}px)` }}>
            <div style={{ fontSize: 44, paddingTop: 22 }}>{name}</div>
            <div style={{ fontSize: 150, lineHeight: 1.25 }}>{n}</div>
            <div style={{ fontSize: 42 }}>{v} = {n}</div>
          </div>
        ))}
      </div>
      <Panel show={owner ? 1 : 0} top={470}>
        <Line size={38} color={GOLD}>CARD NI TITO</Line>
        <Line>2x − y + z = 3</Line>
        {owner === "log" && (<><Line size={38} color={GOLD}>GATE LOG NI MAYOR</Line><Line>x + 2y − z = 2</Line></>)}
      </Panel>
    </div>
  );
};

const Confession = ({ f }) => {
  const [a, z] = AT.confess2;
  const items = [[a + 4, "∞ suspects"], [a + 84, "no solution"], [a + 152, "iisang totoong row"]];
  return (
    <div style={{ position: "absolute", top: 110, left: 60, opacity: inside(f, a, z), textAlign: "left" }}>
      {items.filter(([at]) => f >= at).map(([at, label]) => (
        <div key={label} style={{ opacity: ease(f, at, at + 10), display: "table", marginBottom: 14, padding: "8px 22px",
          borderRadius: 12, background: "rgba(14,12,30,0.85)", color: GOLD, font: `700 38px ${MONO}` }}>{label}</div>
      ))}
    </div>
  );
};

const System = ({ f }) => (
  <Panel show={inside(f, AT.quad[0] + 60, AT.rref[0] + 4)}>
    <Line color={GOLD}>p(x) = a₀ + a₁x + a₂x²</Line>
    {f >= AT.quad[0] + 150 && (<>
      <Line>a₀ +  a₁ +  a₂ = 2</Line>
      <Line>a₀ + 2a₁ + 4a₂ = 3</Line>
      <Line>a₀ + 3a₁ + 9a₂ = 6</Line>
    </>)}
  </Panel>
);

const Matrix = ({ m, changed }) => (
  <div style={{ display: "inline-block", borderLeft: "8px solid #fff", borderRight: "8px solid #fff", borderRadius: 14,
    padding: "4px 14px", marginTop: 10 }}>
    {m.map((row, i) => (
      <div key={i} style={{ display: "flex", background: i === changed ? "rgba(255,214,107,0.25)" : "transparent" }}>
        {row.map((v, j) => (
          <div key={j} style={{ width: 130, fontSize: 64, lineHeight: "100px",
            borderLeft: j === 3 ? "5px dashed #fff" : "none" }}>{String(v).replace("-", "−")}</div>
        ))}
      </div>
    ))}
  </div>
);

const Reduction = ({ f }) => {
  const step = opStep(f);
  const done = f >= AT.sub[0] + 40;
  return (
    <Panel show={inside(f, AT.rref[0], AT.sub[0] + 70)}>
      <Line size={46} color={GOLD}>{done ? "a₀ = 3,  a₁ = −2,  a₂ = 1" : step === 0 ? "[ A | b ]" : OPS[step - 1][0]}</Line>
      <Matrix m={MATRICES[step]} changed={step ? OPS[step - 1][1] : -1} />
      <Line size={38}>{step === 7 ? "RREF" : `step ${step} / 7`}</Line>
    </Panel>
  );
};

const Substitution = ({ f }) => (
  <Panel show={inside(f, AT.sub[0] + 70, AT.stand[0] + 10)}>
    <Line color={GOLD}>p(x) = 3 − 2x + x²</Line>
    {f >= AT.sub[0] + 100 && <Line size={46}>p(4) = 3 − 2(4) + 4²</Line>}
    {f >= AT.sub[0] + 130 && <Line size={46}>= 3 − 8 + 16 = 11</Line>}
    {f >= AT.sub[0] + 164 && <Line size={64} color={GOLD}>TILE (4, 11)</Line>}
  </Panel>
);

const Hand = ({ label }) => (
  <div style={{ width: 300 }}>
    <svg viewBox="0 0 420 500" width="260" height="310">
      <g stroke="#fff" fill="#fff" strokeLinecap="round">
        {FINGERS.map(([x0, y0, x1, y1, w]) => <line key={x0} x1={x0} y1={y0} x2={x1} y2={y1} strokeWidth={w} />)}
        <ellipse cx={PALM[0]} cy={PALM[1]} rx={PALM[2]} ry={PALM[3]} stroke="none" />
      </g>
    </svg>
    <div style={{ fontSize: 30 }}>{label}</div>
  </div>
);

// first 45 frames: the sleeve; next 40: Jordan's hand (camera); last 35: both shapes held side by side
const Match = ({ f }) => (
  <Panel show={inside(f, AT.print[0] + 60, AT.print[1])}>
    <div style={{ display: "flex", justifyContent: "space-around" }}>
      <Hand label="Manggas ni Pia" />
      <Hand label="Kamay ni Jordan" />
    </div>
    <Line size={52} color={GOLD}>MATCH</Line>
  </Panel>
);

export const Panels9 = ({ frame: f }) => (
  <AbsoluteFill style={{ textAlign: "center" }}>
    <Cards f={f} />
    <Confession f={f} />
    <System f={f} />
    <Reduction f={f} />
    <Substitution f={f} />
    <Match f={f} />
    <AbsoluteFill style={{ background: "#000", opacity: ease(f, AT.end[0] - 15, AT.end[0] + 5) }} />
    {f >= AT.end[0] + 8 && (
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", color: GOLD, fontFamily: MONO, fontWeight: 700 }}>
        <div style={{ fontSize: 130 }}>1 = 1</div>
        <div style={{ fontSize: 56, color: "#fff", marginTop: 30 }}>WAKAS</div>
      </AbsoluteFill>
    )}
  </AbsoluteFill>
);
