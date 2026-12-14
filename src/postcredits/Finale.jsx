// Scene 9 (unchanged), a second of black, then the post-credits stinger.
import React from "react";
import { AbsoluteFill, Series } from "remotion";
import { Scene9 } from "../scene9/Scene9";
import { DURATION as MAIN } from "../scene9/timeline";
import { PostCredits } from "./PostCredits";
import { DURATION, GAP } from "./timeline";

export const FINALE_DURATION = MAIN + GAP + DURATION; // 3090 + 30 + 390 = 3510

export const Finale = () => (
  <Series>
    <Series.Sequence durationInFrames={MAIN}><Scene9 /></Series.Sequence>
    <Series.Sequence durationInFrames={GAP}><AbsoluteFill style={{ backgroundColor: "#000" }} /></Series.Sequence>
    <Series.Sequence durationInFrames={DURATION}><PostCredits /></Series.Sequence>
  </Series>
);
