#!/bin/bash
# nearest-neighbour upscale (x4 = 1080p, x8 = 4K) + the untouched song. Usage: ./encode.sh [1080|4k|promo]
cd "$(dirname "$0")"; mkdir -p output/final; FR=${FR:-frames}; A=assets/audio/hoile_hoib.mp3
C="-c:v libx264 -pix_fmt yuv420p -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
V(){ echo "scale=iw*$1:ih*$1:flags=neighbor:out_color_matrix=bt709:out_range=tv"; }
case $1 in
1080) ffmpeg -v error -y -framerate 30 -i output/$FR/%05d.png -i $A -vf "$(V 4)" $C -preset slow -crf ${CRF:-17} -tune animation -c:a aac -b:a 320k -ar 48000 -t 122.4 output/final/Hoile_Hoib_Life_Is_A_Game_1080p.mp4;;
4k) ffmpeg -v error -y -framerate 30 -i output/$FR/%05d.png -i $A -vf "$(V 8)" $C -preset ${PRE:-medium} -crf ${CRF:-21} -x264-params no-deblock=1:aq-mode=0:no-psy=1:keyint=300 -c:a aac -b:a 320k -ar 48000 -t 122.4 output/final/Hoile_Hoib_Life_Is_A_Game_Official_4K.mp4;;
promo) ffmpeg -v error -y -framerate 30 -i output/promo/%05d.png -ss 85.1 -i assets/audio/song.wav -vf "$(V 4)" $C -preset slow -crf 17 -tune animation -af "afade=in:d=0.05,afade=out:st=29.75:d=0.25" -c:a aac -b:a 320k -ar 48000 -t 30 output/final/Hoile_Hoib_Promo_Reel_30s.mp4;;
esac
