#!/bin/bash
# The plain cut with the Japanese narrator and English subtitles:
# out/plain-wide.mp4 -> out/narrated-wide.mp4. Run ./scripts/plain-cut.sh first.
#
#   ./scripts/narrate.sh            new lines in narration-ja.json get voiced, old ones kept
#   FORCE=1 ./scripts/narrate.sh    re-voice every line
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f out/plain-wide.json ] || { echo "run ./scripts/plain-cut.sh first" >&2; exit 1; }
node scripts/elevenlabs.mjs narration-ja ${FORCE:+--force}
# Remotion only serves real files from public/, not symlinks.
mkdir -p public/cut
cp out/plain-wide.mp4 public/cut/plain-wide.mp4
ffmpeg -loglevel error -y -sseof -0.1 -i out/plain-wide.mp4 -update 1 -frames:v 1 public/cut/last.png
npx remotion render Narrated out/narrated-wide.mp4 --log=error
echo "out/narrated-wide.mp4 $(ffprobe -v error -show_entries format=duration -of csv=p=0 out/narrated-wide.mp4)s"
