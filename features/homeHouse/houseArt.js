// features/homeHouse/houseArt.js: the addresses of the painted rooms, doors and floors (tools/home-art/rooms.py).
const art = import.meta.glob('../../assets/home-house/*.avif', { eager: true, query: '?url&no-inline', import: 'default' });
export const houseFile = (name) => art[`../../assets/home-house/${name}.avif`] || '';
const ready = new Map();
/** The picture, unpacked and ready to show; the same one again next time. */
export function housePicture(src) {
    if (!ready.has(src)) { const img = new Image(); img.alt = ''; img.draggable = false; img.decoding = 'sync'; img.src = src; ready.set(src, img.decode().then(() => img, (error) => { ready.delete(src); throw error; })); }
    return ready.get(src).then((img) => { const copy = img.cloneNode(); copy.decoding = 'sync'; return copy; });
}
/** Brought near for later, without unpacking it. */
export const fetchPicture = (src) => { if (!src) return; const img = new Image(); img.fetchPriority = 'low'; img.src = src; };
