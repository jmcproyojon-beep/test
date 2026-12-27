#!/usr/bin/env python3
"""Cut footage to the beats of a track. Replaces the script printed in automation/beat-sync.md, which cut with
`-c copy` (cuts then snap to keyframes, not beats) and dropped the time before the first beat.

  python beat_sync.py --music track.mp3 --video a.mp4 [b.mp4 ...] --output out.mp4 [--every 2] [--size 1080x1920]
                      [--start 0] [--end 30] [--velocity] [--dry-run]

Cut points are rounded to frames from the start of the song, so rounding never adds up. Clips are used in turn and loop.
"""
import argparse, json, os, subprocess, tempfile


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", path], capture_output=True, text=True, check=True)
    return float(json.loads(r.stdout)["format"]["duration"])


def find_beats(path):
    import librosa, numpy as np
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "22050", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    y = np.frombuffer(pcm, np.float32)
    tempo, frames = librosa.beat.beat_track(y=y, sr=22050)
    return float(np.atleast_1d(tempo)[0]), librosa.frames_to_time(frames, sr=22050).tolist()


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--video", nargs="+", required=True); p.add_argument("--music", required=True); p.add_argument("--output", default="beat_synced.mp4")
    p.add_argument("--every", type=int, default=1, help="cut on every Nth beat"); p.add_argument("--fps", type=int, default=30); p.add_argument("--size", default="1920x1080")
    p.add_argument("--start", type=float, default=0); p.add_argument("--end", type=float); p.add_argument("--crf", type=int, default=18)
    p.add_argument("--velocity", action="store_true", help="alternate fast and slow shots"); p.add_argument("--dry-run", action="store_true")
    a = p.parse_args(); W, H = a.size.split("x"); end = min(a.end or 1e9, duration(a.music))
    tempo, beats = find_beats(a.music); beats = [b for b in beats if a.start < b < end][::a.every]
    cuts = [0] + [round((b - a.start) * a.fps) for b in beats] + [round((end - a.start) * a.fps)]
    cuts = sorted(set(cuts)); print(f"{tempo:.1f} BPM, {len(cuts) - 1} shots"); print("cuts (s):", [round(c / a.fps, 3) for c in cuts])
    if a.dry_run: return
    length = {v: duration(v) for v in a.video}; pos = dict.fromkeys(a.video, 0.0)
    with tempfile.TemporaryDirectory() as d:
        for i, (c0, c1) in enumerate(zip(cuts, cuts[1:])):
            v = a.video[i % len(a.video)]; n = c1 - c0; speed = (1.5 if i % 2 == 0 else 0.6) if a.velocity else 1.0; need = n / a.fps * speed
            if pos[v] + need > length[v]: pos[v] = 0.0
            f = f"setpts=(PTS-STARTPTS)/{speed},fps={a.fps},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,tpad=stop=-1:stop_mode=clone,format=yuv420p"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{pos[v]:.3f}", "-t", f"{need + .2:.3f}", "-i", v, "-an", "-vf", f, "-frames:v", str(n), "-c:v", "libx264", "-preset", "fast", "-crf", str(a.crf), f"{d}/{i:04d}.mp4"], check=True)
            pos[v] += need
        open(f"{d}/l.txt", "w").write("".join(f"file '{i:04d}.mp4'\n" for i in range(len(cuts) - 1)))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{d}/l.txt", "-ss", str(a.start), "-i", a.music, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-t", f"{cuts[-1] / a.fps:.3f}", "-movflags", "+faststart", a.output], check=True)
    print("wrote", a.output)


if __name__ == "__main__": main()
