#!/bin/bash
# The take as it was recorded, with only the waits between commands cut out:
# no zooms, captions, narrator or music. Your voice and the screen, nothing else.
#
#   ./scripts/plain-cut.sh [take dir]     default: the newest take
#   SKIP="12" HOLD=1.0 ./scripts/plain-cut.sh
#
# Each command runs from just before you speak until HOLD seconds after its
# result settles (log "done"); clips in SKIP are left out. Output: out/plain-wide.mp4
#
# If out/intro-wide.mp4 exists (npx remotion render Intro out/intro-wide.mp4 --muted)
# it opens the video, silent; its last frame is the recording's first. INTRO=0 skips it.
set -euo pipefail
cd "$(dirname "$0")/.."
take=${1:-takes/$(ls -t takes | head -1)}
SKIP=${SKIP:-12}  # 12 = "scroll down", which did nothing in the take
HOLD=${HOLD:-1.0}
INTRO=${INTRO:-1}
LEAD=0.35         # keep this much before the first word
mkdir -p out

# Seconds of the recording each clip's speech starts (clips.jsonl) and its
# result settles (log.jsonl, one line per command, in order).
cuts=$(jq -cn --slurpfile clips "$take/clips.jsonl" --slurpfile log "$take/log.jsonl" \
  --arg skip " $SKIP " --argjson hold "$HOLD" --argjson lead "$LEAD" '
  [range(0; $clips | length) as $i | $clips[$i] + {done: $log[$i].t_done}]
  | map(select(.n as $n | $skip | contains(" " + $n + " ") | not)) as $kept
  | [range(0; $kept | length) as $i
  | $kept[$i] as $c
  # A theme switch or terminal output needs longer to look at.
  | ({"02": 1.0, "05": 1.2, "09": 0.5, "15": 0.5}[$c.n] // 0) as $extra
  | ($c.start - $lead) as $from
  | ([$c.done + $hold + $extra] + (if $i + 1 < ($kept | length) then [$kept[$i + 1].start - $lead] else [] end) | min) as $to
  | {n: $c.n, words: $c.words, from: $from, to: $to, speech: ($c.end - $c.start)}]')
segments=$(jq -r '.[] | "\(.from) \(.to)"' <<< "$cuts")

filter="" ; inputs=""
i=0
while read -r from to; do
  filter+="[0:v]trim=$from:$to,setpts=PTS-STARTPTS[v$i];[0:a]atrim=$from:$to,asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=$(awk -v a="$from" -v b="$to" 'BEGIN { print b - a - 0.01 }'):d=0.01[a$i];"
  inputs+="[v$i][a$i]"
  i=$((i + 1))
done <<< "$segments"
filter+="${inputs}concat=n=$i:v=1:a=1[v][a];[v]scale=1920:1080:flags=lanczos,format=yuv420p,fps=60[vb];[a]loudnorm=I=-14:TP=-1.5:LRA=11,aformat=sample_rates=48000:channel_layouts=stereo[ab];"
intro=() ; d=0
if [ "$INTRO" = 1 ] && [ -f out/intro-wide.mp4 ]; then
  intro=(-i out/intro-wide.mp4 -f lavfi -i anullsrc=r=48000:cl=stereo)
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/intro-wide.mp4)
  filter+="[1:v]format=yuv420p,fps=60[iv];[2:a]atrim=0:$d[ia];[iv][ia][vb][ab]concat=n=2:v=1:a=1[vo][ao]"
else
  filter+="[vb]null[vo];[ab]anull[ao]"
fi

ffmpeg -loglevel error -y -i "$take/screen-0.mp4" "${intro[@]}" -filter_complex "$filter" -map "[vo]" -map "[ao]" \
  -c:v libx264 -preset slow -crf 18 -r 60 -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/plain-wide.mp4
# Where each command lands in the video, and the quiet after its words
# (used by scripts/narrate.sh to place the narrator): out/plain-wide.json
jq --argjson intro "${d:-0}" --argjson lead "$LEAD" '
  reduce .[] as $c ({t: $intro, cmds: []};
    .cmds += [{n: $c.n, words: $c.words, at: .t, quiet: [.t + $lead + $c.speech, .t + $c.to - $c.from]}]
    | .t += $c.to - $c.from)
  | {intro: $intro, duration: .t, commands: .cmds}' <<< "$cuts" > out/plain-wide.json
echo "out/plain-wide.mp4: $i commands, $(ffprobe -v error -show_entries format=duration -of csv=p=0 out/plain-wide.mp4)s"
