#!/bin/bash
# join the four picture parts with the mix
set -e; cd "$(dirname "$0")"; O=output/Rubel_Kon_Kaje_Kon_AI.mp4
N=${1:-4}; [ -f work/parts.txt ] || for k in $(seq 0 $((N-1))); do echo "file 'part_${k}of$N.mp4'"; done > work/parts.txt
ffmpeg -v error -y -f concat -safe 0 -i work/parts.txt -i work/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -movflags +faststart $O; ls -la $O
