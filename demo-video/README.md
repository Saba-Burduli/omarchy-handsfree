# Demo video

The Omarchy Hands-Free demo, recorded for real and edited with [Remotion](https://remotion.dev).
Every action on screen is the plugin reacting to voice audio. The scripts only
play clips into a virtual mic and record the screen; nothing is triggered directly.

## 1. Voice clips

`commands.txt` lists the commands in order (`NN|words|extra hold seconds`).
Record each one as `voice/NN.wav` (`voice/01.wav`, `voice/02.wav`, ...).
`scripts/record-voice.sh` does this on a Mac: it shows each line, records until
you press Enter, trims the silence and plays it back.
Until those exist, `scripts/placeholder-voice.sh` makes test clips with macOS `say`
in `voice/placeholder/`.

Or generate them with ElevenLabs (key in `~/.config/elevenlabs.env` as
`ELEVENLABS_API_KEY=...`). The same script makes the narrator lines from
`narration.json`, the sound effects and a music bed (a looped sound-effects
track on the free plan, since the Music API needs a paid one):

```bash
node scripts/elevenlabs.mjs commands    # voice/NN.wav (Sarah)
node scripts/elevenlabs.mjs narration   # public/vo/*.mp3 (Liam), durations in src/vo.json
node scripts/elevenlabs.mjs sfx         # public/sfx/*.mp3
node scripts/elevenlabs.mjs music       # music.mp3
```

## 2. Record a take

On the Omarchy machine:

```bash
./record.sh            # every clip
./record.sh 04 07      # just these, for a quick test
```

From a Mac running Try Omarchy (SSH on port 2222), this copies the folder over,
records there, and brings the take back:

```bash
./remote-take.sh
```

`record.sh` makes a PipeWire null sink + virtual source, points handsfree at it
(`input_device = "pulse:hf_demo_mic"`), restarts handsfree with
`HANDSFREE_DEMO_LOG` on, records the screen with gpu-screen-recorder at native
resolution and 60 fps (the voice is the video's audio track), plays each clip,
waits for the command log to report the result, then restores the config,
audio and theme. Takes land in `takes/<timestamp>/`; misheard clips are flagged.

## 3. Edit

```bash
node scripts/prep.mjs          # newest take -> public/take/, src/take.json
npx remotion studio            # preview
npx remotion render Wide out/demo-wide.mp4
npx remotion render Vertical out/demo-vertical.mp4
```

`src/config.ts` picks the hook, clip order, montage clips, sections (chip +
narrator line), intro cards timed to the narration, and the outro text. Zooms come only from the command log: the camera springs onto the
window handsfree reported after each command, capped at 1:1 source pixels so
it stays sharp. Put a track at `music.mp3` and re-run prep to add music; cuts
snap to its beats.

For the recording alone, with only the waits between commands cut out (no
zooms, captions, narrator or music), skip Remotion:

```bash
./scripts/plain-cut.sh         # newest take -> out/plain-wide.mp4
```

To open it with the intro, render the intro first. It has two shots:
`src/Manga.tsx`, the winged climber walking up a snowy slope with a speech
bubble holding the plugin name and manga sound effects around it, then
`src/Intro.tsx`, the desktop floating tilted in 3D in the snow while a
terminal types the title, swinging flat into the recording. The manga shot
needs `public/intro/climb-plate.png` (the scene with the climber painted out),
`climb-char.png` (the climber on alpha) and `bubble.png`; they are made from
artwork that is not in the repo. The desktop shot is built from the cut's first frame, so make the cut once,
then again:

```bash
./scripts/plain-cut.sh && mkdir -p public/intro
ffmpeg -y -i out/plain-wide.mp4 -frames:v 1 public/intro/desktop.png
npx remotion render Intro out/intro-wide.mp4 --muted
./scripts/plain-cut.sh         # intro + recording; INTRO=0 leaves it out
```

To put a song under it (up front over the intro, then low and ducked under
your voice), pass the file and where in the song to start:

```bash
./scripts/add-music.sh ~/Music/song.mp3 2    # -> out/plain-wide-song.mp4
```
