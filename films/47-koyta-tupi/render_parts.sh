#!/bin/bash
# Resumable full render: 9-second parts in out/parts, then joined with out/audio.wav into out/video.mp4.
cd "$(dirname "$0")"; mkdir -p out/parts; D=$(grep -oP 'FILM_DUR = \K[0-9.]+' cues.js); i=0
while (( $(echo "$i*9 < $D" | bc -l 2>/dev/null || python3 -c "print(int($i*9<$D))") )); do
  a=$((i*9)); b=$(python3 -c "print(min($a+9,$D))"); p=$(printf 'out/parts/%02d.mp4' $i)
  if [ ! -s $p ]; then node render.mjs --workers 4 --from $a --to $b > out/log.txt 2>&1 && ffmpeg -nostdin -loglevel error -y -i out/video.mp4 -an -c copy out/tmp.mp4 && mv out/tmp.mp4 $p; echo "$p $(date +%T)"; fi
  i=$((i+1)); done
ls out/parts/*.mp4 | sed "s|out/|file '|;s|$|'|" > out/list.txt
ffmpeg -nostdin -loglevel error -y -f concat -safe 0 -i out/list.txt -i out/audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k out/video.mp4 && echo joined
