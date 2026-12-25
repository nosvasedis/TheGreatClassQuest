// The addresses of the homes' pictures and the small things in them (tools/familiar-art/render-things.mjs makes them).
const LIST = import.meta.glob('../../assets/familiars/home/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
export const homePicture = (name) => LIST[`../../assets/familiars/home/${name}.webp`] || '';
