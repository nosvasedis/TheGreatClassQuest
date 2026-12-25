// The addresses of this species' pictures (tools/familiar-art/render.mjs makes them).
export default import.meta.glob(['../../../assets/familiars/tidefin*.webp', '../../../assets/familiars/tidefin.json'], { eager: true, query: '?url&no-inline', import: 'default' });
