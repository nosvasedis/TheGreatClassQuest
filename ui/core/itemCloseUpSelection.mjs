// Inventory snapshots recreate objects. Relics are shown as stacks, treasures are individual acquisitions.
function stable(value) {
    if (Array.isArray(value)) return value.map(stable);
    if (!value || typeof value !== 'object') return value;
    if (typeof value.toMillis === 'function') return value.toMillis();
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])]));
}
const keyOf = (item) => item ? JSON.stringify(stable(item)) : '';
export function itemSelection(inventory, satchel, index) {
    const stack = satchel.relics.find((r) => r.indices.includes(index));
    return stack ? { stack: stack.name } : { item: keyOf(inventory[index]) };
}
export function findSelection(selection, inventory, satchel) {
    if (selection.stack) return satchel.relics.find((r) => r.name === selection.stack)?.indices[0] ?? -1;
    return selection.item ? inventory.findIndex((item) => keyOf(item) === selection.item) : -1;
}
