// Opening of the plain cut: first the manga shot (Manga.tsx), then the Omarchy desktop (the take's first frame,
// Osaka Jade wallpaper) floats tilted in 3D in the snow, a terminal window
// types the title in front of it, then the desktop swings flat and fills the
// frame. The last frame is exactly public/intro/desktop.png, the first frame
// of out/plain-wide.mp4, so the recording picks up without a cut.
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  random,
  Series,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Manga, MANGA_FRAMES } from "./Manga";

const mono = loadMono("normal", { weights: ["400", "700", "800"], subsets: ["latin"] }).fontFamily;

// Sampled from the wallpaper: ink, paper, mist.
const ink = "#0f1413";
const paper = "#d4c5b0";
const mist = "#bab7a6";
const desktop = staticFile("intro/desktop.png");

const DESKTOP_FRAMES = 300; // 5 s at 60 fps
export const INTRO_FRAMES = MANGA_FRAMES + DESKTOP_FRAMES;
const LAND_FROM = 170;
const LAND_TO = 280;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Snow: React.FC<{ layer: number; count: number }> = ({ layer, count }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  // Far flakes are small and slow, near ones big, soft and fast.
  const size = [2, 4, 9][layer];
  const speed = [0.6, 1.3, 3.2][layer];
  const blur = [0, 0.6, 3][layer];
  const fade = interpolate(frame, [LAND_FROM + 40, LAND_TO - 10], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      {Array.from({ length: count }, (_, i) => {
        const seed = `${layer}-${i}`;
        const x0 = random(`x${seed}`) * (width + 200) - 100;
        const y0 = random(`y${seed}`) * height;
        const s = size * (0.6 + random(`s${seed}`) * 0.8);
        const y = (y0 + frame * speed * (0.7 + random(`v${seed}`) * 0.6)) % (height + 40) - 20;
        const x = x0 - frame * speed * 0.35 + Math.sin(frame / 40 + i) * 6 * (layer + 1);
        return (
          <div
            key={seed}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: s,
              height: s,
              borderRadius: "50%",
              background: paper,
              opacity: 0.35 + 0.25 * layer,
              filter: blur ? `blur(${blur}px)` : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Terminal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cmd = "handsfree";
  const typed = cmd.slice(0, Math.max(0, Math.floor((frame - 22) / 4)));
  const cursorOn = Math.floor(frame / 18) % 2 === 0;
  const show = (at: number) => spring({ frame: frame - at, fps, config: { damping: 200 }, durationInFrames: 24 });
  const title = show(68);
  const tag = show(92);
  const tilt = interpolate(frame, [0, LAND_FROM], [-10, -4], clamp);
  // Flies past the camera while the desktop lands.
  const away = interpolate(frame, [LAND_FROM - 25, LAND_FROM + 20], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const enter = spring({ frame: frame - 4, fps, config: { damping: 18, stiffness: 90 } });
  return (
    <div
      style={{
        position: "absolute",
        left: 260,
        top: 330,
        width: 1120,
        padding: "34px 44px 40px",
        background: "rgba(15, 20, 19, 0.92)",
        border: `2px solid ${paper}`,
        fontFamily: mono,
        color: mist,
        transform: `translateZ(${interpolate(enter, [0, 1], [-600, 220]) + away * 500}px) rotateY(${tilt}deg) rotateX(4deg)`,
        opacity: enter * (1 - away),
        boxShadow: "0 40px 120px rgba(0,0,0,0.6)",
      }}
    >
      <div style={{ fontSize: 30 }}>
        <span style={{ color: paper }}>~</span> <span style={{ color: mist, opacity: 0.6 }}>❯</span>{" "}
        <span style={{ color: paper }}>{typed}</span>
        <span style={{ opacity: cursorOn ? 1 : 0, color: paper }}>▌</span>
      </div>
      <div
        style={{
          marginTop: 30,
          fontSize: 86,
          whiteSpace: "nowrap",
          fontWeight: 800,
          letterSpacing: -2,
          color: paper,
          opacity: title,
          transform: `translateY(${(1 - title) * 20}px)`,
        }}
      >
        Omarchy Hands-Free
      </div>
      <div style={{ marginTop: 14, fontSize: 32, opacity: tag, transform: `translateY(${(1 - tag) * 14}px)` }}>
        Your voice drives the desktop.
      </div>
    </div>
  );
};

const DesktopIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  // 0 = floating tilted in the snow, 1 = flat and full frame.
  const land = interpolate(frame, [LAND_FROM, LAND_TO], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const drift = Math.sin(frame / 70);
  const rx = interpolate(land, [0, 1], [16 + drift * 1.5, 0]);
  const ry = interpolate(land, [0, 1], [-24 + drift * 2, 0]);
  const rz = interpolate(land, [0, 1], [2.5, 0]);
  const scale = interpolate(land, [0, 1], [0.62 + frame * 0.0004, 1]);
  const tx = interpolate(land, [0, 1], [260, 0]);
  const edge = interpolate(land, [0.7, 1], [1, 0], clamp);
  const fadeIn = interpolate(frame, [0, 20], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: ink, opacity: fadeIn }}>
      {/* Far depth: the same wallpaper, huge, dark and out of focus. */}
      <AbsoluteFill style={{ opacity: 0.45 * (1 - land) }}>
        <Img
          src={desktop}
          style={{ width, height, transform: `scale(${1.4 + frame * 0.0006})`, filter: "blur(28px) brightness(0.5)" }}
        />
      </AbsoluteFill>
      <Snow layer={0} count={140} />
      <AbsoluteFill style={{ perspective: 1800, perspectiveOrigin: "50% 45%" }}>
        <AbsoluteFill style={{ transformStyle: "preserve-3d" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              transform: `translateX(${tx}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`,
              transformStyle: "preserve-3d",
            }}
          >
            <Img src={desktop} style={{ width, height, display: "block" }} />
            <div
              style={{
                position: "absolute",
                inset: 0,
                border: `3px solid ${paper}`,
                opacity: edge,
                boxShadow: `0 60px 160px rgba(0,0,0,${0.7 * edge})`,
              }}
            />
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      {/* Its own 3D space, so it never cuts through the desktop plane. */}
      <AbsoluteFill style={{ perspective: 1800, perspectiveOrigin: "50% 45%" }}>
        <AbsoluteFill style={{ transformStyle: "preserve-3d" }}>
          <Terminal />
        </AbsoluteFill>
      </AbsoluteFill>
      <Snow layer={1} count={70} />
      <Snow layer={2} count={18} />
    </AbsoluteFill>
  );
};

export const Intro: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={MANGA_FRAMES}>
      <Manga />
    </Series.Sequence>
    <Series.Sequence durationInFrames={DESKTOP_FRAMES}>
      <DesktopIntro />
    </Series.Sequence>
  </Series>
);
