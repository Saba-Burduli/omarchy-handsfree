#!/bin/bash
# Lays a song under the cut (out/plain-wide.mp4, or IN=out/narrated-wide.mp4):
# up front over the intro, then low and ducked under the voices, faded out at
# the end. The picture is copied untouched.
#
#   ./scripts/add-music.sh song.mp3 [start second in the song] [out file]
#   MUSIC_LUFS=-22 ./scripts/add-music.sh song.mp3     # louder bed
#   INTRO_LUFS=-14 ./scripts/add-music.sh song.mp3     # louder over the intro
#   IN=out/narrated-wide.mp4 ./scripts/add-music.sh song.mp3
#
# Default output: out/<input name>-<song name>.mp4
set -euo pipefail
song=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
start=${2:-0}
cd "$(dirname "$0")/.."
name=$(basename "$song"); name=${name%.*}
slug=$(printf '%s' "$name" | tr -cs 'A-Za-z0-9' '-' | tr 'A-Z' 'a-z' | sed 's/^-*//; s/-*$//')
in=${IN:-out/plain-wide.mp4}
out=${3:-out/$(basename "${in%.*}")-$slug.mp4}
MUSIC_LUFS=${MUSIC_LUFS:--25}  # bed under the voice (the voice sits at -14)
INTRO_LUFS=${INTRO_LUFS:--17}  # over the intro, where only the narrator speaks

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
intro=0
[ -f out/intro-wide.mp4 ] && intro=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/intro-wide.mp4)

loudness() {  # integrated LUFS of the song from $1 for $2 seconds
  ffmpeg -nostats -ss "$1" -t "$2" -i "$song" -af ebur128=framelog=quiet -f null - 2>&1 |
    awk '/^ +I:/ { print $2; exit }'
}
# Level the part of the song we use to MUSIC_LUFS, and its opening (songs
# often start quietly) separately to INTRO_LUFS, at most 15 dB up.
gain=$(awk -v t="$MUSIC_LUFS" -v m="$(loudness "$start" "$dur")" 'BEGIN { print t - m }')
intro_gain=$gain
if awk -v i="$intro" 'BEGIN { exit !(i > 0) }'; then
  intro_gain=$(awk -v t="$INTRO_LUFS" -v m="$(loudness "$start" "$intro")" -v g="$gain" \
    'BEGIN { x = t - m; if (x > g + 15) x = g + 15; if (x < g) x = g; print x }')
fi
fade_out=$(awk -v d="$dur" 'BEGIN { print d - 3 }')

# Intro level, easing down to the bed over the intro's last second.
level="pow(10,($gain+($intro_gain-($gain))*clip(($intro-t)/1.0,0,1))/20)"
ffmpeg -loglevel error -y -i "$in" -ss "$start" -i "$song" -filter_complex "
  [1:a]atrim=0:$dur,asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,
    volume='$level':eval=frame,afade=t=in:d=1.2,afade=t=out:st=$fade_out:d=3[m];
  [0:a]asplit[voice][key];
  [m][key]sidechaincompress=threshold=0.02:ratio=4:attack=40:release=900[bed];
  [voice][bed]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.89:level=false[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -movflags +faststart "$out"
echo "$out (song from ${start}s, bed ${MUSIC_LUFS} LUFS)"
