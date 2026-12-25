// A contact sheet to judge the drawings: node tools/cursor-art/look.mjs <out.png> [rest|melt|pose|wait]
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { FORMS, form, melt, pose } from './shapes.mjs';
import { paint } from './render.mjs';

const [, , file = 'look.png', what = 'rest'] = process.argv;
const GROUNDS = ['#ffffff', '#f6e7c8', '#8fdcff', '#ffd45e', '#1c1650', '#6d4bd8'].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const names = Object.keys(FORMS);
let cells;
if (what === 'rest') cells = names.map(name => form(name, { sand: .45, tick: 1 }));
else if (what === 'melt') cells = [['default', 'pointer'], ['default', 'text'], ['default', 'quill'], ['pointer', 'grab'], ['grab', 'grabbing'], ['pointer', 'blocked'], ['default', 'wait'], ['seed', 'zoom-in']]
    .flatMap(([a, b]) => [0, .2, .4, .6, .8, 1].map(t => melt(form(a), form(b), t)));
else if (what === 'wait') cells = [0, .1, .25, .4, .6, .8, .95, 1].map((sand, tick) => form('wait', { sand, tick })).concat([25, 70, 115, 155].map(angle => form('wait', { sand: 1, angle })));
else cells = ['default', 'pointer', 'blocked'].flatMap(n => [pose(form(n), { size: .88, glow: 1.8 }), pose(form(n), { size: 1.05 }), pose(form(n), { tilt: 12 }), pose(form(n), { sheen: 12 })]);

const BIG = 128, SMALL = 32, cols = 6, cw = BIG + 8, ch = BIG + SMALL * 2 + 16;
const rows = Math.ceil(cells.length / cols), W = cols * cw, H = rows * ch, img = Buffer.alloc(W * H * 3, 255);
const put = (rgba, px, ox, oy, ground) => { for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    const s = (y * px + x) * 4, a = rgba[s + 3] / 255, o = ((oy + y) * W + ox + x) * 3, back = ground(x, y);
    for (let k = 0; k < 3; k++) img[o + k] = rgba[s + k] * a + back[k] * (1 - a);
} };
cells.forEach((cell, i) => {
    const ox = i % cols * cw, oy = Math.floor(i / cols) * ch;
    put(paint(cell, BIG, 2), BIG, ox, oy, x => GROUNDS[x < 64 ? 0 : 4]);
    const small = paint(cell, SMALL);
    GROUNDS.forEach((ground, k) => put(small, SMALL, ox + k * SMALL, oy + BIG, () => ground));
});
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
const head = Buffer.alloc(13); head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
