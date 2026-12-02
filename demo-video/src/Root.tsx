import { Composition } from "remotion";
import { Vertical, Wide } from "./Demo";
import { Intro, INTRO_FRAMES } from "./Intro";
import { Narrated, NARRATED_FRAMES } from "./Narrated";
import { FPS, plan } from "./plan";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Wide" component={Wide} durationInFrames={plan.total} fps={FPS} width={1920} height={1080} />
    <Composition id="Vertical" component={Vertical} durationInFrames={plan.total} fps={FPS} width={1080} height={1920} />
    <Composition id="Intro" component={Intro} durationInFrames={INTRO_FRAMES} fps={60} width={1920} height={1080} />
    <Composition id="Narrated" component={Narrated} durationInFrames={NARRATED_FRAMES} fps={60} width={1920} height={1080} />
  </>
);
