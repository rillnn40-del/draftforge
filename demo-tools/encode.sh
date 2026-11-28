#!/bin/bash
set -e
cd /workspace/work/df-rec
V=$(python3 -c "import json;print(json.load(open('timeline.json'))['video'])")
READY=$(python3 -c "import json;t=json.load(open('timeline.json'))['timeline'];print(max(0,[e for e in t if e['event']=='ready'][0]['t']-0.4))")
END=$(python3 -c "import json;t=json.load(open('timeline.json'))['timeline'];print(t[-1]['t'])")
DUR=$(python3 -c "print(round($END-$READY,2))")
echo "trim $READY +$DUR"
# calm generated ambient pad: A major chord sines with slow tremolo, low-passed, quiet, faded
ffmpeg -v error -y -f lavfi -i "sine=f=110:d=$DUR" -f lavfi -i "sine=f=164.81:d=$DUR" -f lavfi -i "sine=f=220:d=$DUR" -f lavfi -i "sine=f=277.18:d=$DUR" \
  -filter_complex "[0]volume=0.5[a];[1]volume=0.35,tremolo=f=0.15:d=0.5[b];[2]volume=0.3,tremolo=f=0.11:d=0.6[c];[3]volume=0.18,tremolo=f=0.1:d=0.7[d];[a][b][c][d]amix=inputs=4:normalize=0,lowpass=f=900,volume=0.6,afade=t=in:d=3,afade=t=out:st=$(python3 -c "print($DUR-4)"):d=4,aformat=channel_layouts=stereo" \
  -c:a pcm_s16le pad.wav
ffmpeg -v error -stats -y -ss $READY -i "$V" -i pad.wav -t $DUR -map 0:v -map 1:a \
  -vf "fps=25,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -profile:v high \
  -c:a aac -b:a 128k -shortest -movflags +faststart /workspace/work/cloud9-draftforge/demo.mp4
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height -of default=nw=1 /workspace/work/cloud9-draftforge/demo.mp4
