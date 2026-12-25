// The addresses of this species' pictures (tools/familiar-art/render.mjs makes them).
export default import.meta.glob(['../../../assets/familiars/frostpaw*.webp', '../../../assets/familiars/frostpaw.json'], { eager: true, query: '?url&no-inline', import: 'default' });
