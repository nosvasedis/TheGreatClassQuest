// The addresses of this species' pictures (tools/familiar-art/render.mjs makes them).
export default import.meta.glob(['../../../assets/familiars/thornback*.webp', '../../../assets/familiars/thornback.json'], { eager: true, query: '?url&no-inline', import: 'default' });
