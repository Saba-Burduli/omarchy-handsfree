// Opening of the plain cut: the manga shot (Manga.tsx), which fades to black,
// then the recording's first frame (public/intro/desktop.png, the first frame
// of out/plain-wide.mp4) fades up out of the black, so the recording picks up
// without a cut.
import { AbsoluteFill, Img, interpolate, Series, staticFile, useCurrentFrame } from "remotion";
import { Manga, MANGA_FRAMES } from "./Manga";

const REVEAL_FRAMES = 24; // 0.4 s at 60 fps
export const INTRO_FRAMES = MANGA_FRAMES + REVEAL_FRAMES;

const Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, REVEAL_FRAMES - 1], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={staticFile("intro/desktop.png")} style={{ width: "100%", height: "100%", opacity }} />
    </AbsoluteFill>
  );
};

export const Intro: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={MANGA_FRAMES}>
      <Manga />
    </Series.Sequence>
    <Series.Sequence durationInFrames={REVEAL_FRAMES}>
      <Reveal />
    </Series.Sequence>
  </Series>
);
