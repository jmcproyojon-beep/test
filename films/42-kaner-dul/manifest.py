# Writes assets/media/manifest.js: the photos present in assets/media and the clip frame sets in assets/clips.
import os, json
img = {os.path.splitext(f)[0]: f for f in sorted(os.listdir('assets/media')) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))}
clips = {}
for k in sorted(os.listdir('assets/clips')):
    n = len([f for f in os.listdir(f'assets/clips/{k}') if f.endswith('.jpg')]); clips[k] = {'n': n, 'fps': 30, 'dur': n / 30}
open('assets/media/manifest.js', 'w').write('window.MEDIA = ' + json.dumps({'images': img, 'clips': clips}) + ';\n')
print(len(img), 'images,', len(clips), 'clips')
