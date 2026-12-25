// The addresses of this species' pictures (tools/familiar-art/render.mjs makes them).
export default import.meta.glob(['../../../assets/familiars/gemshell*.webp', '../../../assets/familiars/gemshell.json'], { eager: true, query: '?url&no-inline', import: 'default' });
