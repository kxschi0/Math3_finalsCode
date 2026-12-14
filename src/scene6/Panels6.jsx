// 2D math graphics for Scene 6. Pure functions of the frame. They live in the top of the portrait frame,
// clear of the dialogue subtitles (bottom) and of the faces/board (middle). Equations never share space with subtitles.
import React from "react";
import { interpolate, Easing } from "remotion";
import { AT } from "./timeline";

const MONO = '"Courier New",Consolas,monospace';
const AMBER = "#ffd36e", CYAN = "#7fe3ff", RED = "#ff7a70", GREEN = "#7dffb0", DIM = "#cdd3ff";
const clampI = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const k = (f, a, d = 10) => interpolate(f, [a, a + d], [0, 1], { ...clampI, easing: Easing.out(Easing.cubic) });
const pulse = (f, p = 36) => 0.5 + 0.5 * Math.sin((f / p) * Math.PI * 2);

const Card = ({ frame, from, to, top = 110, children, border = "rgba(255,214,140,0.6)" }) => {
  if (frame < from || frame >= to) return null;
  const out = interpolate(frame, [to - 8, to], [1, 0], clampI);
  return (
    <div style={{ position: "absolute", top, left: 50, right: 50, opacity: Math.min(k(frame, from, 10), out),
      padding: "20px 26px 22px", borderRadius: 28, background: "rgba(10,8,30,0.92)", color: "#fff",
      border: `3px solid ${border}`, boxShadow: "0 18px 40px rgba(0,0,0,0.45)", fontFamily: "Arial, sans-serif", textAlign: "center" }}>
      {children}
    </div>
  );
};
const Title = ({ children, color = AMBER }) => <div style={{ fontSize: 36, fontWeight: 900, color, marginBottom: 8 }}>{children}</div>;
const Mono = ({ children, size = 44, color = "#fff", style }) => (
  <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: size, color, whiteSpace: "pre", lineHeight: 1.32, ...style }}>{children}</div>
);
const Note = ({ children, size = 30, color = DIM, style }) => (
  <div style={{ fontSize: size, fontWeight: 700, color, lineHeight: 1.25, ...style }}>{children}</div>
);
// a line that fades and slides in at frame `at`
const Reveal = ({ frame, at, children }) => (
  <div style={{ opacity: k(frame, at), transform: `translateY(${(1 - k(frame, at)) * 14}px)` }}>{children}</div>
);

// ---- augmented matrix as a grid ---------------------------------------------------------------------
const Matrix = ({ rows, size = 50, hotRow = -1, hotColor = RED, cellColor = {} }) => (
  <div style={{ display: "inline-flex", alignItems: "stretch", fontFamily: MONO, fontWeight: 700, fontSize: size }}>
    <div style={{ width: 16, borderLeft: "6px solid #fff", borderTop: "6px solid #fff", borderBottom: "6px solid #fff", marginRight: 12 }} />
    <div>
      {rows.map((r, i) => (
        <div key={i} style={{ display: "flex", lineHeight: 1.38, color: i === hotRow ? hotColor : "#fff" }}>
          {r.map((v, j) => (
            <React.Fragment key={j}>
              {j === 3 && <div style={{ width: 6, margin: "6px 14px", background: "rgba(255,255,255,0.7)" }} />}
              <div style={{ width: size * 1.25, textAlign: "center", color: cellColor[`${i}${j}`] ?? undefined }}>{v}</div>
            </React.Fragment>
          ))}
        </div>
      ))}
    </div>
    <div style={{ width: 16, borderRight: "6px solid #fff", borderTop: "6px solid #fff", borderBottom: "6px solid #fff", marginLeft: 12 }} />
  </div>
);

// ---- one row operation, shown step by step ------------------------------------------------------------
// product line, sum line, result line; `unknown` keeps the very last entry hidden until the contradiction is revealed.
const OP = {
  op1: { title: "−2R₁ + R₂ → R₂", a: "−2(1, 1, 1, 6) + (2, 3, 4, 17)",
    b: "= (−2, −2, −2, −12) + (2, 3, 4, 17)", c: "= (0, 1, 2, 5)", note: "Row 2 ay naging (0, 1, 2, 5)" },
  op2: { title: "−3R₁ + R₃ → R₃", a: "−3(1, 1, 1, 6) + (3, 4, 5, 24)",
    b: "= (−3, −3, −3, −18) + (3, 4, 5, 24)", c: "= (0, 1, 2, 6)", note: "Row 3 ay naging (0, 1, 2, 6)" },
  op3: { title: "−R₂ + R₃ → R₃", a: "−(0, 1, 2, 5) + (0, 1, 2, 6)",
    b: "= (0, −1, −2, −5) + (0, 1, 2, 6)", c: "= (0, 0, 0, ?)", note: "Tingnan ang huling bilang…" },
};
const OpCard = ({ frame, id, rows, opening }) => {
  const [from, to] = AT[id];
  const o = OP[id];
  const t = frame - from;
  const done = id === "op3" ? false : t >= 150;
  return (
    <Card frame={frame} from={from} to={opening ?? to} border="rgba(127,227,255,0.55)">
      <Title color={CYAN}>{o.title}</Title>
      <Reveal frame={frame} at={from + 20}><Mono size={42}>{o.a}</Mono></Reveal>
      <Reveal frame={frame} at={from + 85}><Mono size={42} color="#dfe6ff">{o.b}</Mono></Reveal>
      <Reveal frame={frame} at={from + 150}>
        <Mono size={50} color={done ? GREEN : AMBER} style={{ marginTop: 4 }}>{o.c}</Mono>
      </Reveal>
      <div style={{ marginTop: 10, minHeight: 80 }}>
        <Reveal frame={frame} at={from + 170}>
          <div style={{ display: "flex", justifyContent: "center" }}><Matrix rows={rows} size={36} hotRow={id === "op1" ? 1 : 2} hotColor={AMBER} /></div>
        </Reveal>
      </div>
    </Card>
  );
};
const M0 = [[1, 1, 1, 6], [2, 3, 4, 17], [3, 4, 5, 24]];
const M1 = [[1, 1, 1, 6], [0, 1, 2, 5], [3, 4, 5, 24]];
const M2 = [[1, 1, 1, 6], [0, 1, 2, 5], [0, 1, 2, 6]];
const M3q = [[1, 1, 1, 6], [0, 1, 2, 5], [0, 0, 0, "?"]];
const M3 = [[1, 1, 1, 6], [0, 1, 2, 5], [0, 0, 0, 1]];

export const Panels6 = ({ frame }) => {
  const A = AT;
  return (
    <>
      {/* the corrected system: 23 becomes 24 */}
      <Card frame={frame} from={A.matrix[0]} to={A.op1[0]}>
        <Title>ANG TAMANG SYSTEM</Title>
        <Reveal frame={frame} at={A.matrix[0] + 6}><Mono size={44}>{"x +  y +  z =  6"}</Mono></Reveal>
        <Reveal frame={frame} at={A.matrix[0] + 22}><Mono size={44}>{"2x + 3y + 4z = 17"}</Mono></Reveal>
        <Reveal frame={frame} at={A.matrix[0] + 38}>
          <Mono size={44}>{"3x + 4y + 5z = "}<span style={{ color: AMBER, textShadow: `0 0 ${10 + 14 * pulse(frame, 40)}px ${AMBER}` }}>24</span></Mono>
        </Reveal>
        <Reveal frame={frame} at={A.matrix[0] + 70}><Note style={{ marginTop: 8 }}>dating 23 → ngayon 24</Note></Reveal>
      </Card>

      <OpCard frame={frame} id="op1" rows={M1} />
      <OpCard frame={frame} id="op2" rows={M2} />
      <OpCard frame={frame} id="op3" rows={M3q} />

      {/* the reveal: the contradiction, held until the siren frame */}
      <Card frame={frame} from={A.siren[0]} to={A.zero[0]} border="rgba(255,122,112,0.8)">
        <Title color={RED}>ANG HULING RESULTA</Title>
        <Mono size={46} color={AMBER}>−(0, 1, 2, 5) + (0, 1, 2, 6) = (0, 0, 0, 1)</Mono>
        <div style={{ marginTop: 10, display: "flex", justifyContent: "center" }}>
          <Matrix rows={M3} size={46} hotRow={2} hotColor={RED} />
        </div>
      </Card>

      {/* what the last row says */}
      <Card frame={frame} from={A.zero[0]} to={A.meaning[0]} border="rgba(255,122,112,0.8)">
        <Title color={RED}>[0 0 0 | 1] ay nangangahulugang…</Title>
        <Reveal frame={frame} at={A.zero[0] + 10}><Mono size={54}>0x + 0y + 0z = 1</Mono></Reveal>
        <Reveal frame={frame} at={A.zero[0] + 130}>
          <Mono size={92} color={RED} style={{ marginTop: 6, textShadow: `0 0 ${12 + 16 * pulse(frame, 30)}px ${RED}` }}>0 = 1</Mono>
        </Reveal>
      </Card>

      {/* why it is impossible: four steps, each shown while Pia says it */}
      <Card frame={frame} from={A.meaning[0]} to={A.jordan[0]} border="rgba(255,122,112,0.8)">
        <Title color={RED}>BAKIT IMPOSIBLE ANG 0 = 1?</Title>
        <Reveal frame={frame} at={A.meaning[0] + 6}>
          <Mono size={40}>{"0·x = 0   0·y = 0   0·z = 0"}</Mono>
          <Note size={28}>anumang x, y, z: zero ang naiaambag</Note>
        </Reveal>
        <Reveal frame={frame} at={A.meaning[0] + 156}>
          <Mono size={40} style={{ marginTop: 10 }}>{"0x + 0y + 0z = 0 + 0 + 0 = 0"}</Mono>
          <Note size={28}>kaliwa: laging 0 · kanan: 1</Note>
        </Reveal>
        <Reveal frame={frame} at={A.meaning[0] + 270}>
          <Mono size={64} color={RED} style={{ marginTop: 8 }}>0 ≠ 1</Mono>
        </Reveal>
        <Reveal frame={frame} at={A.meaning[0] + 304}>
          <Note size={34} color={AMBER} style={{ marginTop: 4 }}>nagkokontrahan ang mga equation → WALANG SOLUSYON</Note>
          <Note size={36} color={RED} style={{ marginTop: 4, fontWeight: 900 }}>INCONSISTENT SYSTEM</Note>
        </Reveal>
      </Card>

      {/* the objection: the contradiction does not say which equation is false */}
      <Card frame={frame} from={A.objection[0] + 100} to={A.mayor2[0]} border="rgba(255,236,150,0.7)">
        <Title>ANG PINATUNAYAN NG 0 = 1</Title>
        <Reveal frame={frame} at={A.objection[0] + 108}>
          <Note size={32} color={GREEN}>✔ hindi sabay-sabay na totoo ang tatlong equation</Note>
        </Reveal>
        <Reveal frame={frame} at={A.objection[0] + 200}>
          <Note size={32} color={RED} style={{ marginTop: 8 }}>✘ hindi nito sinasabi kung ALIN ang mali</Note>
        </Reveal>
        <Reveal frame={frame} at={A.objection[0] + 270}>
          <div style={{ marginTop: 10, display: "flex", justifyContent: "center", gap: 18 }}>
            {["Row 1", "Row 2", "Row 3"].map((r, i) => (
              <div key={r} style={{ padding: "6px 22px", borderRadius: 16, border: `3px solid ${AMBER}`, background: "rgba(255,255,255,0.06)" }}>
                <Mono size={34}>{r}</Mono>
                <Mono size={58} color={AMBER} style={{ opacity: 0.5 + 0.5 * pulse(frame + i * 12, 40) }}>?</Mono>
              </div>
            ))}
          </div>
        </Reveal>
      </Card>
    </>
  );
};
