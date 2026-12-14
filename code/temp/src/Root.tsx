import React from "react";
import { Composition } from "remotion";
import { Scene } from "./Scene";
import { Film, TOTAL_FRAMES } from "./Film";
import { Lineup } from "./Lineup";
import { Plaza } from "./Plaza";
import { Environment } from "./Environments";
import { AnimTest } from "./AnimTest";
import { Scene1 } from "./scene1/Scene1";
import { DURATION } from "./scene1/timeline";
import { Scene2 } from "./scene2/Scene2";
import { DURATION as SCENE2_DURATION } from "./scene2/timeline";
import { Scene3 } from "./scene3/Scene3";
import { DURATION as SCENE3_DURATION } from "./scene3/timeline";
import { CastTest, MOVES, SEG } from "./CastTest";

const Hall: React.FC = () => <Environment env="hall" />;
const Vault: React.FC = () => <Environment env="vault" />;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Scene"
        component={Scene}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Film"
        component={Film}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Lineup"
        component={Lineup}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Plaza"
        component={Plaza}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="AnimTest"
        component={AnimTest}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="CastTest"
        component={CastTest}
        defaultProps={{ solo: "" }}
        durationInFrames={MOVES.length * SEG}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene1"
        component={Scene1}
        durationInFrames={DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene2"
        component={Scene2}
        durationInFrames={SCENE2_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene3"
        component={Scene3}
        durationInFrames={SCENE3_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Hall"
        component={Hall}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Vault"
        component={Vault}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
