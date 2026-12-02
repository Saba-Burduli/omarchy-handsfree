// The plain cut (out/plain-wide.mp4, copied to public/cut/plain-wide.mp4) with
// the Japanese narrator between the commands and English subtitles (for the
// narrator and, when they are Japanese, the commands) in the manga style of
// the intro. Lines and times come from src/vo-ja.json
// (node scripts/elevenlabs.mjs narration-ja); the video ends on its last frame
// held (public/cut/last.png). Built by scripts/narrate.sh.
import { loadFont as loadDela } from "@remotion/google-fonts/DelaGothicOne";
import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import vo from "./vo-ja.json";

const dela = loadDela("normal", { weights: ["400"], subsets: ["latin", "japanese"] }).fontFamily;
const paper = "#d4c5b0";
const ink = "#0f1413";

const FPS = 60;
const TAIL = 2.5; // seconds held on the last frame
const VIDEO_FRAMES = Math.floor(vo.duration * FPS);
export const NARRATED_FRAMES = VIDEO_FRAMES + Math.round(TAIL * FPS);

type Line = { id: string; ja: string; en: string; start: number; dur: number; command?: boolean };
const lines: Line[] = vo.lines;
// Spoken commands get subtitles too (the English in quotes, in paper), all in
// one time order so a subtitle gives way to the next one.
const subtitles: Line[] = [...lines, ...((vo as { commands?: Line[] }).commands ?? [])].sort((a, b) => a.start - b.start);

const stroke = (px: number): React.CSSProperties => ({
  WebkitTextStroke: `${px}px #000`,
  paintOrder: "stroke fill",
});

const Subtitle: React.FC<{ line: Line; frames: number }> = ({ line, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });
  const out = interpolate(frame, [frames - 10, frames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 64 }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
          opacity: Math.min(pop * 1.4, 1) * out,
          transform: `translateY(${(1 - pop) * 22}px) scale(${0.94 + pop * 0.06})`,
          fontFamily: dela,
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 34, color: paper, letterSpacing: 3, ...stroke(7) }}>{line.ja}</div>
        <div
          style={{
            fontSize: 50,
            color: line.command ? paper : "#fff",
            letterSpacing: 1,
            wordSpacing: 10,
            whiteSpace: "nowrap",
            ...stroke(11),
          }}
        >
          {line.command ? `“${line.en}”` : line.en}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Narrated: React.FC = () => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [VIDEO_FRAMES + 40, NARRATED_FRAMES - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const video = staticFile("cut/plain-wide.mp4");
  return (
    <AbsoluteFill style={{ background: ink }}>
      <Sequence durationInFrames={VIDEO_FRAMES}>
        <Video src={video} />
      </Sequence>
      <Sequence from={VIDEO_FRAMES}>
        <Img src={staticFile("cut/last.png")} style={{ width: "100%", height: "100%" }} />
      </Sequence>
      <AbsoluteFill style={{ background: ink, opacity: fade }} />
      {lines.map((line) => (
        <Sequence key={line.id} from={Math.round(line.start * FPS)} durationInFrames={Math.ceil(line.dur * FPS) + 2}>
          <Audio src={staticFile(`vo-ja/${line.id}.wav`)} />
        </Sequence>
      ))}
      {subtitles.map((line, i) => {
        const from = Math.max(0, Math.round(line.start * FPS) - 4);
        const next = i + 1 < subtitles.length ? Math.round(subtitles[i + 1].start * FPS) - 6 : NARRATED_FRAMES;
        const to = Math.min(Math.round((line.start + line.dur + 0.7) * FPS), next);
        return (
          <Sequence key={line.id} from={from} durationInFrames={Math.max(1, to - from)}>
            <Subtitle line={line} frames={Math.max(1, to - from)} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
