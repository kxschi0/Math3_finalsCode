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
import { Scene4 } from "./scene4/Scene4";
import { DURATION as SCENE4_DURATION } from "./scene4/timeline";
import { Scene5 } from "./scene5/Scene5";
import { DURATION as SCENE5_DURATION } from "./scene5/timeline";
import { Scene6 } from "./scene6/Scene6";
import { DURATION as SCENE6_DURATION } from "./scene6/timeline";
import { Scene7 } from "./scene7/Scene7";
import { DURATION as SCENE7_DURATION } from "./scene7/timeline";
import { Scene8 } from "./scene8/Scene8";
import { DURATION as SCENE8_DURATION } from "./scene8/timeline";
import { Scene9 } from "./scene9/Scene9";
import { DURATION as SCENE9_DURATION } from "./scene9/timeline";
import { PostCredits } from "./postcredits/PostCredits";
import { DURATION as POSTCREDITS_DURATION } from "./postcredits/timeline";
import { Finale, FINALE_DURATION } from "./postcredits/Finale";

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
        id="Scene4"
        component={Scene4}
        durationInFrames={SCENE4_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene5"
        component={Scene5}
        durationInFrames={SCENE5_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene6"
        component={Scene6}
        durationInFrames={SCENE6_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene7"
        component={Scene7}
        durationInFrames={SCENE7_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene8"
        component={Scene8}
        durationInFrames={SCENE8_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene9"
        component={Scene9}
        durationInFrames={SCENE9_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PostCredits"
        component={PostCredits}
        durationInFrames={POSTCREDITS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene9WithCredits"
        component={Finale}
        durationInFrames={FINALE_DURATION}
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
