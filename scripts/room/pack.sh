#!/bin/zsh
# 구운 그림과 모형을 웹용으로 줄여 public/room에 넣는다. pack.sh <굽기 폴더> [pillow가 있는 파이썬]
set -e
D=${1:A}; PY=${2:-python3}; cd ${0:A:h}/../..
cat > $D/conv.py <<'P'
import bpy, sys, glob
s = bpy.context.scene
s.view_settings.view_transform = 'Standard'
s.render.image_settings.file_format = 'PNG'
for f in glob.glob(sys.argv[-1] + '/*.exr'):
    bpy.data.images.load(f).save_render(f[:-3] + 'png', scene=s)
P
blender -b --factory-startup -P $D/conv.py -- $D > $D/conv.log 2>&1
$PY - $D <<'P'
import sys
from PIL import Image
for n in ('room', 'body', 'head', 'car'):
    im = Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB')
    im.save(f'public/room/{n}.webp', quality=82, method=6)
    if n == 'room':
        im.resize((2048, 2048), Image.LANCZOS).save('public/room/room-s.webp', quality=82, method=6)
P
python3 scripts/room/slim.py $D/room.glb $D/room.bin
gzip -9nc $D/room.bin > public/room/room.bin.gz
ls -l public/room
