// features/livingPage/pictureFiles.js: the address of every sculpted picture in assets/pages/ (needs Vite). Light: no painter, no heroes.
const art = import.meta.glob('../../assets/pages/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
export const pageFile = (name) => art[`../../assets/pages/${name}.webp`] || '';
