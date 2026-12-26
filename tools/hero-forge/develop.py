"""Blender's python: turns the exposures into three-band pictures. develop.py <exrdir> <pngdir>"""
import sys, os, json, glob
import numpy as np, OpenImageIO as oi
src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True)
def read(p):
    f = oi.ImageInput.open(p); got, names, i = [], [], 0
    while f.seek_subimage(i, 0): s = f.spec(); got.append(np.asarray(f.read_image(i, 0, 0, s.nchannels, 'float')).reshape(s.height, s.width, s.nchannels)); names += s.channelnames; i += 1
    f.close(); return np.concatenate(got, -1), names
def chan(a, n, layer, c): return a[..., next(i for i, x in enumerate(n) if layer in x and x.endswith('.' + c))]
for p in glob.glob(src + '/*-l.exr'):
    k = os.path.basename(p)[:-6]; out = f'{dst}/{k}.png'
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(p): continue
    a, n = read(p); b, m = read(p[:-6] + '-f.exr'); al = np.clip(chan(a, n, 'Combined', 'A'), 0, 1); d = np.maximum(al, 1e-3)[..., None]
    light = np.stack([chan(a, n, 'Combined', c) for c in 'RGB'], -1) / d; fix = np.stack([chan(b, m, 'Combined', c) for c in 'RGB'], -1) / d; mk = np.stack([chan(a, n, 'mask', c) for c in 'RGB'], -1) / d
    light = np.sqrt(np.clip(light / 1.8, 0, 1)); fix = np.sqrt(np.clip(fix, 0, 1)); mk = np.clip(mk, 0, 1); one = np.ones(al.shape + (1,)); al = np.where(al < .012, 0, al)[..., None]
    img = np.concatenate([np.concatenate([light * (al > 0), al], -1), np.concatenate([mk * (al > 0), one], -1), np.concatenate([fix * (al > 0), one], -1)], 0); img = (img * 255 + .5).astype(np.uint8)
    o = oi.ImageOutput.create(out); o.open(out, oi.ImageSpec(img.shape[1], img.shape[0], 4, 'uint8')); o.write_image(img); o.close(); json.dump(json.load(open(f'{src}/{k}.json')), open(f'{dst}/{k}.json', 'w'))
