// Opening manga shot: the winged climber walks up the slope, stars twinkle,
// snow blows past, a speech bubble rises with the plugin name and manga sound
// effects pop in around it. Images (public/intro/, not in git):
//   climb-plate.png  the scene with the climber painted out (2944x1656)
//   climb-char.png   the climber, wings and shadow on alpha (same size)
//   bubble.png       the speech bubble, white inside, transparent outside
import { loadFont as loadDela } from "@remotion/google-fonts/DelaGothicOne";
import { loadFont as loadRampart } from "@remotion/google-fonts/RampartOne";
import { fitText } from "@remotion/layout-utils";
import {
  AbsoluteFill,
  Img,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const dela = loadDela("normal", { weights: ["400"], subsets: ["latin", "japanese"] }).fontFamily;
const rampart = loadRampart("normal", { weights: ["400"], subsets: ["latin", "japanese"] }).fontFamily;

export const MANGA_FRAMES = 270; // 4.5 s at 60 fps
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Source image is 736x414 upscaled 4x; the frame shows it at 1920x1080.
const SRC = 1920 / 736;
const SLOPE = (20 * Math.PI) / 180; // the slope climbs up-right at 20 degrees
const FEET = { x: 520 * SRC, y: 300 * SRC }; // where the climber stands
const BUBBLE = { x: 150, y: 150, size: 820 }; // bubble image box in the frame
const BUBBLE_IN = 58;
const STEP = 44; // frames per step

// -- the climber walking: along the slope, a bob and lean per step --
const Climber: React.FC = () => {
  const frame = useCurrentFrame();
  const walk = interpolate(frame, [0, MANGA_FRAMES], [0, 34 * SRC]);
  const phase = (frame % STEP) / STEP;
  const bob = -Math.sin(phase * Math.PI) * 5;
  const lean = Math.sin((frame / STEP) * Math.PI * 2) * 0.6;
  const glow = 1 + 0.12 * Math.sin(frame / 9) + 0.05 * Math.sin(frame / 3.7);
  return (
    <AbsoluteFill
      style={{
        transform: `translate(${walk * Math.cos(SLOPE)}px, ${-walk * Math.sin(SLOPE) + bob}px) rotate(${lean}deg)`,
        transformOrigin: `${FEET.x}px ${FEET.y}px`,
      }}
    >
      {/* Light behind the wings, breathing. */}
      <div
        style={{
          position: "absolute",
          left: 455 * SRC - 330,
          top: 160 * SRC - 330,
          width: 660,
          height: 660,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(235,242,255,0.55) 0%, rgba(235,242,255,0) 65%)",
          opacity: 0.6 + 0.4 * Math.sin(frame / 9),
          mixBlendMode: "screen",
        }}
      />
      <Img
        src={staticFile("intro/climb-char.png")}
        style={{ width: 1920, height: 1080, filter: `brightness(${glow})` }}
      />
    </AbsoluteFill>
  );
};

// -- twinkling stars in the sky (above the slope line) --
const Stars: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {Array.from({ length: 46 }, (_, i) => {
        const x = random(`sx${i}`) * 1920;
        const yMax = 1080 - 60 - (x / 1920) * 640; // keep above the slope
        const y = random(`sy${i}`) * Math.max(80, yMax - 80);
        const size = 10 + random(`ss${i}`) * 26;
        const tw = Math.max(0, Math.sin(frame / (8 + random(`st${i}`) * 14) + i * 1.7));
        return (
          <svg
            key={i}
            width={size}
            height={size}
            viewBox="-10 -10 20 20"
            style={{ position: "absolute", left: x - size / 2, top: y - size / 2, opacity: tw ** 3 }}
          >
            <path d="M0,-10 L1.4,-1.4 L10,0 L1.4,1.4 L0,10 L-1.4,1.4 L-10,0 L-1.4,-1.4 Z" fill="#f4f7ff" />
          </svg>
        );
      })}
    </AbsoluteFill>
  );
};

// -- snow and wind streaks blowing down-left across the frame --
const Wind: React.FC<{ near: boolean }> = ({ near }) => {
  const frame = useCurrentFrame();
  const n = near ? 26 : 90;
  return (
    <AbsoluteFill>
      {Array.from({ length: n }, (_, i) => {
        const seed = `${near ? "n" : "f"}${i}`;
        const speed = (near ? 22 : 9) * (0.7 + random(`v${seed}`) * 0.6);
        const streak = random(`k${seed}`) < (near ? 0.5 : 0.25);
        const span = 2400;
        const p = (random(`p${seed}`) * span + frame * speed) % span;
        const x = 2100 - p * Math.cos(SLOPE * 0.6);
        const y = random(`y${seed}`) * 1300 - 200 + p * Math.sin(SLOPE * 0.6) * 0.9;
        const size = (near ? 10 : 4) * (0.6 + random(`s${seed}`) * 0.8);
        return (
          <div
            key={seed}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: streak ? size * (near ? 14 : 18) : size,
              height: streak ? Math.max(1.5, size / 3) : size,
              borderRadius: streak ? 2 : "50%",
              background: "#f4f7ff",
              opacity: near ? 0.55 : 0.5,
              transform: `rotate(${-SLOPE * 0.6}rad)`,
              filter: near ? "blur(2.5px)" : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// -- manga sound effects: white letters, thick ink outline, trembling --
type Sfx = { text: string; x: number; y: number; size: number; rot: number; at: number; until?: number; font?: string; vertical?: boolean };
const SFX: Sfx[] = [
  { text: "ゴゴゴゴ", x: 1770, y: 70, size: 104, rot: 4, at: 6, vertical: true },
  { text: "ゴゴゴ", x: 40, y: 640, size: 84, rot: -6, at: 20, vertical: true },
  { text: "ヒュオオオ", x: 980, y: 50, size: 74, rot: -9, at: 14, font: "rampart" },
  { text: "キラッ", x: 1480, y: 170, size: 64, rot: 14, at: 40 },
  { text: "ザッ", x: 1210, y: 860, size: 92, rot: -12, at: 30, until: 110 },
  { text: "ザッ", x: 1380, y: 900, size: 78, rot: 8, at: 74, until: 160 },
  { text: "ザッ", x: 1530, y: 830, size: 92, rot: -6, at: 118, until: 210 },
  { text: "バサッ", x: 1000, y: 250, size: 88, rot: -14, at: 100 },
  { text: "ドン！", x: 70, y: 860, size: 150, rot: -11, at: BUBBLE_IN + 26 },
];

const SoundEffect: React.FC<{ s: Sfx; i: number }> = ({ s, i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - s.at, fps, config: { damping: 9, stiffness: 220 } });
  const out = s.until ? interpolate(frame, [s.until - 12, s.until], [1, 0], clamp) : 1;
  // Manga lettering trembles: a new tiny offset every other frame.
  const tick = Math.floor(frame / 2);
  const jx = (random(`jx${i}-${tick}`) - 0.5) * 4;
  const jy = (random(`jy${i}-${tick}`) - 0.5) * 4;
  const rise = interpolate(frame - s.at, [0, 200], [0, -26], clamp);
  if (frame < s.at) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: s.x,
        top: s.y,
        fontFamily: s.font === "rampart" ? rampart : dela,
        fontSize: s.size,
        lineHeight: 1,
        color: "#ffffff",
        WebkitTextStroke: `${Math.round(s.size / 9)}px #0b0b0d`,
        paintOrder: "stroke fill",
        writingMode: s.vertical ? "vertical-rl" : undefined,
        letterSpacing: s.vertical ? -8 : 2,
        whiteSpace: "nowrap",
        transform: `translate(${jx}px, ${jy + rise}px) rotate(${s.rot}deg) scale(${interpolate(pop, [0, 1], [1.7, 1])})`,
        opacity: Math.min(1, pop * 1.4) * out,
        filter: "drop-shadow(0 6px 0 rgba(0,0,0,0.35))",
      }}
    >
      {s.text}
    </div>
  );
};

// -- speed lines bursting toward the bubble when it lands --
const SpeedLines: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame - (BUBBLE_IN + 22);
  const opacity = interpolate(t, [0, 3, 26], [0, 0.9, 0], clamp);
  if (opacity <= 0) return null;
  const cx = BUBBLE.x + BUBBLE.size * 0.44;
  const cy = BUBBLE.y + BUBBLE.size * 0.47;
  const tick = Math.floor(frame / 2);
  const lines = Array.from({ length: 180 }, (_, i) => {
    const a = (i / 180) * Math.PI * 2 + random(`la${i}-${tick}`) * 0.05;
    const inner = 430 + random(`li${i}-${tick}`) * 180;
    const w = 0.0015 + random(`lw${i}`) * 0.0045;
    const far = 2600;
    return `M${cx + Math.cos(a - w) * far},${cy + Math.sin(a - w) * far} L${cx + Math.cos(a) * inner},${cy + Math.sin(a) * inner} L${cx + Math.cos(a + w) * far},${cy + Math.sin(a + w) * far} Z`;
  });
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity }}>
      <path d={lines.join(" ")} fill="#0b0b0d" />
    </svg>
  );
};

// -- the speech bubble: rises from below, lands, then floats; its ink line boils --
const Bubble: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = spring({ frame: frame - BUBBLE_IN, fps, config: { damping: 11, stiffness: 120, mass: 0.9 } });
  const y = interpolate(rise, [0, 1], [1150, 0]);
  const squash = 1 + (1 - rise) * 0.08;
  const float = Math.sin((frame - BUBBLE_IN) / 26) * 6;
  const boil = Math.floor(frame / 5) % 4; // 12 fps line boil, like hand-drawn animation
  const textW = BUBBLE.size * 0.54;
  const line1 = fitText({ text: "OMARCHY", withinWidth: textW * 0.94, fontFamily: dela }).fontSize;
  const line2 = fitText({ text: "HANDS-FREE", withinWidth: textW * 0.94, fontFamily: dela }).fontSize;
  if (frame < BUBBLE_IN) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: BUBBLE.x,
        top: BUBBLE.y,
        width: BUBBLE.size,
        height: BUBBLE.size,
        transform: `translateY(${y + float}px) scale(${1 / squash}, ${squash})`,
        transformOrigin: "50% 100%",
        filter: "drop-shadow(0 18px 30px rgba(0,0,0,0.45))",
      }}
    >
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={`boil${boil}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={2} seed={boil * 7 + 3} />
          <feDisplacementMap in="SourceGraphic" scale={6} />
        </filter>
      </svg>
      <Img
        src={staticFile("intro/bubble.png")}
        style={{ width: "100%", height: "100%", filter: `url(#boil${boil})` }}
      />
      <div
        style={{
          position: "absolute",
          left: BUBBLE.size * 0.17,
          top: BUBBLE.size * 0.2,
          width: textW,
          height: BUBBLE.size * 0.55,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#0b0b0d",
          textAlign: "center",
          fontFamily: dela,
          lineHeight: 1.02,
          whiteSpace: "nowrap",
        }}
      >
        <div style={{ fontSize: 40, letterSpacing: 6, marginBottom: 16 }}>オマーキー</div>
        <div style={{ fontSize: line1 }}>OMARCHY</div>
        <div style={{ fontSize: line2 }}>HANDS-FREE</div>
        <div style={{ fontSize: 40, marginTop: 20, fontFamily: rampart }}>声で動かせ！</div>
      </div>
    </div>
  );
};

export const Manga: React.FC = () => {
  const frame = useCurrentFrame();
  // Slow push in toward the climber.
  const zoom = interpolate(frame, [0, MANGA_FRAMES], [1.04, 1.16]);
  const fade = interpolate(frame, [0, 12, MANGA_FRAMES - 16, MANGA_FRAMES], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#000", opacity: fade, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `${FEET.x}px ${FEET.y - 160}px` }}>
        <Img src={staticFile("intro/climb-plate.png")} style={{ width: 1920, height: 1080 }} />
        <Stars />
        <Wind near={false} />
        <Climber />
      </AbsoluteFill>
      <Wind near />
      <SpeedLines />
      <Bubble />
      {SFX.map((s, i) => (
        <SoundEffect key={i} s={s} i={i} />
      ))}
    </AbsoluteFill>
  );
};
