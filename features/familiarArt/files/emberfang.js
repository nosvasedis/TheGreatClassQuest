// The addresses of this species' pictures (tools/familiar-art/render.mjs makes them).
export default import.meta.glob(['../../../assets/familiars/emberfang*.webp', '../../../assets/familiars/emberfang.json'], { eager: true, query: '?url&no-inline', import: 'default' });
