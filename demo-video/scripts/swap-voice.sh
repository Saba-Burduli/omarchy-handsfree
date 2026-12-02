#!/bin/bash
# Puts the current voice/NN.wav clips over an existing take, each starting
# where the old clip's words started, and writes a copy of the take with the
# new audio (the picture is copied untouched). The plugin did NOT hear these
# clips: it reacted to the ones recorded with the take. Use only when that is
# acceptable; otherwise record a new take with ./remote-take.sh.
#
#   ./scripts/swap-voice.sh [take dir]     default: newest take that is not already swapped
#   -> takes/<name>-swapped/, then: ./scripts/plain-cut.sh takes/<name>-swapped
set -euo pipefail
cd "$(dirname "$0")/.."
take=${1:-takes/$(ls -t takes | grep -v -- -swapped | head -1)}
take=${take%/}
out=$take-swapped
mkdir -p "$out"

# Where the old words start: the end of the silence just after each clip's
# logged start (the take's audio holds nothing but the voice).
onsets=$(ffmpeg -nostats -i "$take/screen-0.mp4" -vn -af silencedetect=n=-40dB:d=0.25 -f null - 2>&1 |
  grep -oE 'silence_end: [0-9.]+' | awk '{ print $2 }')
inputs=() ; filter="" ; i=0
: > "$out/clips.jsonl"
while read -r clip; do
  n=$(jq -r .n <<< "$clip"); start=$(jq -r .start <<< "$clip")
  onset=$(awk -v s="$start" '$1 >= s - 0.2 && $1 <= s + 0.8 { print; exit }' <<< "$onsets")
  [ -n "$onset" ] || { echo "no words found near ${start}s for clip $n" >&2; exit 1; }
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "voice/$n.wav")
  inputs+=(-i "voice/$n.wav")
  i=$((i + 1))
  filter+="[$i:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=$(awk -v o="$onset" 'BEGIN { printf "%d", o * 1000 }'):all=1[c$i];"
  # Same start (the cut is built from it), new end of the words.
  jq -c --argjson end "$(awk -v o="$onset" -v d="$dur" 'BEGIN { print o + d }')" '.end = $end | .swapped = true' <<< "$clip" >> "$out/clips.jsonl"
done < "$take/clips.jsonl"

mix=$(for k in $(seq 1 $i); do printf '[c%d]' "$k"; done)
len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$take/screen-0.mp4")
ffmpeg -loglevel error -y -i "$take/screen-0.mp4" "${inputs[@]}" -filter_complex \
  "${filter}${mix}amix=inputs=$i:normalize=0,apad,atrim=0:$len[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$out/screen-0.mp4"
ffmpeg -loglevel error -y -i "$out/screen-0.mp4" -vn -ac 1 -ar 48000 "$out/voice.wav"
cp "$take/log.jsonl" "$out/"
[ -f "$take/meta.json" ] && cp "$take/meta.json" "$out/"
echo "Voice swapped after recording: the plugin reacted to the clips in $take, not these." > "$out/SWAPPED.txt"
echo "$out ($i clips)"
