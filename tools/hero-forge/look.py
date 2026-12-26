"""Composes heroes from the developed pictures, with the app's own colour formula. For judging, never for shipping."""
import sys, json, os
import numpy as np
from PIL import Image, ImageFilter
W, H = 1080, 1080
def lin(h): h = h.lstrip('#'); return np.array([(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)])
def layer(d, name, tint):
    im = np.asarray(Image.open(f'{d}/{name}.png').convert('RGBA'), np.float32) / 255; x, y, w, h = json.load(open(f'{d}/{name}.json')); L, M, F = im[:h], im[h:2 * h, :, :3], im[2 * h:, :, :3]
    t = [lin(c) for c in (list(tint) + ['#ffffff'] * 4)[:4]]; dd = np.clip(1 - M.sum(-1), 0, 1); dd[dd < .02] = 0; c = M[..., :1] * t[0] + M[..., 1:2] * t[1] + M[..., 2:] * t[2] + dd[..., None] * t[3]
    v = c * L[..., :3] ** 2 * 1.8 + F ** 2; top = v.max(-1, keepdims=True); v = np.clip(v * 1.06 / (1 + top * .16), 0, 1) ** (1 / 2.2); g = (v * [.3, .59, .11]).sum(-1, keepdims=True); v = np.clip(g + (v - g) * 1.12, 0, 1)
    return Image.fromarray((np.concatenate([v, L[..., 3:]], -1) * 255).astype(np.uint8)), (x, y)
def compose(d, stack, bg=None):
    """stack: (name, colours[, dict(shade=0..1, move=(x,y), cut=fn)])"""
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for it in stack:
        name, tint, o = (*it, {})[:3]
        if not os.path.exists(f'{d}/{name}.png'): print('missing', name); continue
        im, at = layer(d, name, tint); full = Image.new('RGBA', (W, H), (0, 0, 0, 0)); mv = o.get('move', (0, 0)); full.paste(im, (at[0] + mv[0], at[1] + mv[1]))
        if o.get('cut'): a = np.asarray(full).copy(); a[..., 3] = (a[..., 3] * o['cut'](W, H)).astype(np.uint8); full = Image.fromarray(a)
        s = o.get('shade', 0)
        if s:  # its soft shadow, only on what is already there
            sh = full.getchannel('A').filter(ImageFilter.GaussianBlur(11)); off = Image.new('L', (W, H), 0); off.paste(sh, (3, 13)); a = np.asarray(out).astype(np.float32); k = 1 - np.asarray(off, np.float32)[..., None] / 255 * s * np.array([.55, .75, .62]); a[..., :3] *= k; out = Image.fromarray(a.astype(np.uint8))
        out = Image.alpha_composite(out, full)
    if bg: b = Image.new('RGBA', (W, H), bg); out = Image.alpha_composite(b, out)
    return out
