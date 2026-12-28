#!/bin/bash
# mix first, then the picture in 8 parts, two at a time (each needs about 4 GB), then join
cd "$(dirname "$0")"; rm -f work/parts.ok; PART=audio python3 build.py > work/pa.log 2>&1
seq 0 7 | xargs -P 2 -I{} bash -c 'PART={}/8 python3 build.py > work/p{}.log 2>&1'
echo ok > work/parts.ok
