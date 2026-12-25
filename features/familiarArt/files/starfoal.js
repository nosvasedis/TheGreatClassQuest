// The addresses of this species' pictures (tools/familiar-art/render.mjs makes them).
export default import.meta.glob(['../../../assets/familiars/starfoal*.webp', '../../../assets/familiars/starfoal.json'], { eager: true, query: '?url&no-inline', import: 'default' });
