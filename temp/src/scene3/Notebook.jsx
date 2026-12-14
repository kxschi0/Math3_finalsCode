import React from "react";
import { AbsoluteFill, interpolate, Easing } from "remotion";
import { NOTEBOOK, NOTE_ROWS } from "./timeline";

// Pia's notebook insert. Graphic only: sits above the subtitles, never over faces.
const ENTRIES = [
  { s: 3, t: ["4", "−1", "3"], hot: 2, who: "z = 3 → Jordan is 3" },
  { s: 2, t: ["3", "1", "2"], hot: 0, who: "x = 3 → Renz is 3" },
  { s: 1, t: ["2", "3", "1"], hot: 1, who: "y = 3 → Tito is 3" },
];
const font = '"Segoe Print","Comic Sans MS","Bradley Hand",cursive';

export const Notebook = ({ frame }) => {
  const on = NOTEBOOK.some(([a, b]) => frame >= a && frame < b);
  if (!on) return null;
  const seg = NOTEBOOK.find(([a, b]) => frame >= a && frame < b);
  const fade = Math.min(interpolate(frame, [seg[0], seg[0] + 8], [0, 1], { extrapolateRight: "clamp" }),
    interpolate(frame, [seg[1] - 6, seg[1]], [1, 0], { extrapolateLeft: "clamp" }));
  return (
    <AbsoluteFill style={{ opacity: fade, justifyContent: "flex-start", alignItems: "center" }}>
      <div style={{ marginTop: 190, width: 930, height: 1330, rotate: "-1.2deg", borderRadius: 18,
        background: "repeating-linear-gradient(#fbf6e6 0 71px, #b9cdea 71px 73px)", boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
        borderLeft: "8px solid #d85a5a", padding: "50px 56px", fontFamily: font, color: "#1c2a55", position: "relative" }}>
        <div style={{ fontSize: 44, fontWeight: 700 }}>(x, y, z) = (1 + s, 5 − 2s, s)</div>
        <div style={{ fontSize: 36, marginTop: 14, opacity: 0.8 }}>x = Renz &nbsp; y = Tito &nbsp; z = Jordan</div>
        {ENTRIES.map((e, i) => {
          const k = interpolate(frame, [NOTE_ROWS[i], NOTE_ROWS[i] + 12], [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
          return (
            <div key={i} style={{ marginTop: 56, opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
              <div style={{ fontSize: 76, fontWeight: 700 }}>
                s = {e.s} → (
                {e.t.map((v, j) => (
                  <span key={j}>
                    <span style={j === e.hot ? { color: "#c3182a", border: "5px solid #c3182a", borderRadius: 40, padding: "0 14px" } : {}}>{v}</span>
                    {j < 2 ? ", " : ""}
                  </span>
                ))})
              </div>
              <div style={{ fontSize: 50, color: "#c3182a", marginTop: 6 }}>{e.who}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
