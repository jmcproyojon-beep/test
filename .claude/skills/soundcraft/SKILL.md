---
name: soundcraft
description: Mix, master and render audio with SoundCraft, an open-source DAW written in Rust, from the command line with no window. Use it to mix a voiceover with music and SFX, run EQ, compression, de-essing and reverb, bounce to WAV/FLAC at a target loudness (-14 LUFS for reels), render a MIDI file to WAV, convert or inspect audio files, or take a screenshot of the DAW. Trigger words include SoundCraft, DAW, mix the voice, master the audio, bounce, stems, LUFS, MIDI to WAV, and মিক্স or অডিও মাস্টার.
---

# SoundCraft: a DAW you drive from the command line

SoundCraft (github.com/storytold/soundcraft, licence MIT OR Apache-2.0, pre-alpha) is a full
digital audio workstation: tracks, a mixer, 34 built-in plugins, MIDI and bouncing. Every action
in it is a command with an id and JSON parameters, so `soundcraft-cli` can do the whole job
without opening a window. Tested here on v0.21.0, commit 2ef1fb3.

## 1. Install (each new container)

The binaries are not committed to git; they take about 12 minutes to build.

```bash
B=$(bash .claude/skills/soundcraft/install.sh "$SCRATCH/soundcraft" | tail -1)   # bin folder
export SOUNDCRAFT_NO_PREFS=1          # no settings or log files written (for agent runs)
$B/soundcraft-cli --version           # soundcraft-cli 0.21.0 (linux x86_64)
```

This needs Rust 1.95 or newer and `libasound2-dev`; the script installs the ALSA headers itself.

## 2. Headless recipes (tested and working)

| Job | Command |
|---|---|
| Demo song to WAV, with edits | `soundcraft-cli run --demo --cmd 'mix.volume={"tracks":["Kick"],"db":-6}' --bounce mix.wav` |
| A script of steps | `soundcraft-cli script steps.txt --bounce out.wav --save out.scraft` (one `ID {json}` per line) |
| Reel audio at -14 LUFS | see `examples/reel-mix.txt`, which ends with `file.bounce_mix {"path":…,"target_lufs":-14,"true_peak_ceiling_db":-1.5}` |
| MIDI to WAV | `file.import_midi {"path":"song.mid"}` in a script, then `--bounce song.wav --start 0 --end <sec>` |
| File info | `soundcraft-cli info file.wav` (JSON) |
| Convert | `soundcraft-cli convert in.mp3 out.wav --rate 48000 --bit-depth 24 [--normalize]` (reads mp3, m4a, ogg, opus and mp4; writes wav, aiff and flac) |
| Stems | `file.bounce_stems {"dir":"stems/"}` |
| Overwrite an output | add `--replace`; without it an existing file is not overwritten |

**Workflow for a reel's audio:**
1. Make the voiceover (TTS) and pick the music.
2. Name the files `voice.wav` and `music.wav`.
3. Run `script examples/reel-mix.txt`. It sets up the chain: de-esser → compressor → EQ on the voice, music at -18 dB, and a bounce at -14 LUFS.
4. Lay the result on the video's audio track with ffmpeg.

Track names come from the file names, without the extension. The JSON result of every command
is printed, and the bounce reports `lufs`, `true_peak_db` and `gain_db`, so the result can be
checked. `--inspect` prints the whole session as JSON.

## 3. Commands and plugins

- `soundcraft-cli commands` lists all 601 commands. The groups are edit, view, track, mix, event, clip, midi, file, session, transport, automation and others.
- `soundcraft-cli describe <id>` gives a command's parameters. Read this first; don't guess them.
- Useful commands:
  - `track.new {kind, format, name, instrument}`
  - `track.rename`
  - `mix.volume {tracks, db}`
  - `mix.pan {tracks, pan:-1..1}`
  - `mix.mute`
  - `mix.insert {track, plugin, params}`
  - `clip.gain {clips, db}`
  - `file.import_audio {paths, at, track}`
  - `file.bounce_mix {path, format, bit_depth, sample_rate, start, end, normalize, target_lufs, true_peak_ceiling_db}`
- Plugins (`soundcraft-cli plugins`):
  - EQ: eq_1band, eq_7band, cleanq
  - Dynamics: compressor, expander_gate, de_esser, maximizer, channel_strip
  - Reverb: room_reverb, plate_reverb, ir_reverb
  - Modulation: mod_delay, chorus, flanger, phaser, auto_pan, ring_mod, freq_shifter
  - Harmonic: saturator, lofi, subharmonic, captured_amp
  - Pitch: pitch_shifter
  - Utility: time_shift, gain, trim, invert, dc_offset_removal, signal_generator, dither
  - Instruments: subtractive_synth, drum_synth, sampler

## 4. Known limits (from tests in this container)

- **Volume automation (ducking) did not work headless.** `automation.set_point` returned OK, but
  the bounce was the same level throughout. For ducking, keep using ffmpeg `sidechaincompress`,
  or set a fixed `mix.volume` on the music.
- **No audio device in a container.** `transport.play` and `transport.record` don't work here;
  render with `--bounce`.
- It is pre-alpha, so listen to the bounce and check it with `info` or loudnorm before delivery.

## 5. The window (GUI) and screenshots

```bash
xvfb-run -a -s "-screen 0 1600x1000x24" env LP_NUM_THREADS=2 \
  $B/soundcraft --demo --no-audio --no-update-check --control 7801 &
sleep 20; $B/soundcraft-cli app --port 7801 ui.screenshot '{"path":"/abs/out/shot.png"}'
```

This needs `libxkbcommon-x11-0` and the GL libraries; `install.sh` installs them. On the user's
own PC (Windows/macOS/Linux), `cargo run --release -p soundcraft -- --demo` opens the real
window. On Windows/macOS no ALSA is needed.

## 6. MCP (agents)

`soundcraft-cli mcp --automation-read-root DIR --automation-write-root DIR/out` is a headless MCP
server confined to those folders. Its tools are list_commands, execute, batch, inspect_session,
import_audio, bounce_mix, screenshot and others. To register it:
`claude mcp add soundcraft -- /abs/path/soundcraft-cli mcp --automation-read-root … --automation-write-root …`.
Always use the root flags, so its file access stays inside those folders.

## 7. Safety

- The repo is outside code: read anything before running it.
- Don't commit the binaries or `target/`; they are about 2 GB.
- SoundCraft is MIT OR Apache-2.0. The demo song's sounds are SoundCraft's own synths, so they are safe to use.
