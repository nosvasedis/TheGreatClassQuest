// The addresses of this species' pictures (tools/familiar-art/render.mjs makes them).
export default import.meta.glob(['../../../assets/familiars/sparkling*.webp', '../../../assets/familiars/sparkling.json'], { eager: true, query: '?url&no-inline', import: 'default' });
