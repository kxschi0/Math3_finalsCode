import React from "react";
import { AbsoluteFill, Series } from "remotion";

const FPS = 30;

// Seconds per scene. Total: 317 s (5:17).
export const SCENES = [
  ["1 · Plaza, foggy night", 18],
  ["2 · Hall, day: The Line", 39],
  ["3 · Hall, day: Zero row", 21],
  ["4 · Plaza tiles, afternoon", 34],
  ["5 · Plaza, night", 13],
  ["6 · Hall, morning: 0 = 1", 25],
  ["7 · Hall, late afternoon", 17],
  ["8 · Vault, sunset", 47],
  ["9 · Plaza, golden hour", 103],
];

export const TOTAL_FRAMES = SCENES.reduce((sum, [, s]) => sum + s * FPS, 0);

// Placeholder cards. Each one gets replaced by the real scene later.
export const Film = () => (
  <Series>
    {SCENES.map(([title, seconds]) => (
      <Series.Sequence key={title} durationInFrames={seconds * FPS}>
        <AbsoluteFill
          style={{
            background: "#111",
            color: "white",
            justifyContent: "center",
            alignItems: "center",
            textAlign: "center",
            padding: 80,
            font: "bold 64px sans-serif",
          }}
        >
          Scene {title}
        </AbsoluteFill>
      </Series.Sequence>
    ))}
  </Series>
);
