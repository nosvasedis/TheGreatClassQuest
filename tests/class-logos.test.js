import assert from 'node:assert/strict';
import test from 'node:test';

const ORIGINAL_CLASS_LOGOS = [
    '⭐', '🚀', '💡', '🏆', '📚', '🧭', '🧪', '🧠', '🧩', '🗺️',
    '🦁', '🐲', '🦄', '🤖', '👑', '💎', '🎨', '💻', '📈', '🌍',
    '🔭', '🦉', '🦊', '💥', '✨', '⚡', '🖋️', '📖', '🍎', '🥇',
    '🌲', '🌊', '🌋', '🍄', '💍', '🛡️', '⚔️', '🏹', '🔮', '💰',
    '⚙️', '🕰️', '🔬', '🔱', '⚓', '🔔', '🦖', '🦕', '🌈', '🌙',
    '☀️', '☁️', '🗝️', '🗻', '🌃', '🌆', '🏙️', '🏰', '🛸',
    '🪐', '🌌', '🧬', '🧙', '🧚', '🐢', '🦋', '🌵', '🍁', '🐚',
    '🌠', '👾', '📜', '⚗️', '🏺', '🧞', '🧜‍♀️', '🦅', '🐺', '⚛️',
    '🌱', '⏳', '🐼', '🐨', '🦡', '🦔', '🦚', '🪁', '🪀', '🧮', '🧲'
];

function stripVariantSelectors(value) {
    return [...String(value)].filter((char) => char.codePointAt(0) !== 0xFE0F).join('');
}

test('class logos are grouped, unique, and keep every original emblem', async () => {
    const {
        classLogoCategories,
        classLogos,
        filterClassLogoCatalog,
        isKnownClassLogo
    } = await import('../classLogos.js');

    assert.ok(Array.isArray(classLogoCategories));
    assert.ok(classLogoCategories.length >= 8);

    const seenIds = new Set();
    const seenEmojis = new Set();
    const seenNormalized = new Set();
    const flat = [];

    for (const category of classLogoCategories) {
        assert.equal(typeof category.id, 'string');
        assert.equal(typeof category.label, 'string');
        assert.equal(typeof category.icon, 'string');
        assert.ok(Array.isArray(category.items));
        assert.ok(category.items.length >= 8, `${category.id} should have a useful set of emblems`);
        assert.equal(seenIds.has(category.id), false, `duplicate category id: ${category.id}`);
        seenIds.add(category.id);

        for (const item of category.items) {
            assert.equal(typeof item.emoji, 'string');
            assert.ok(item.emoji.length > 0);
            assert.equal(typeof item.name, 'string');
            assert.ok(item.name.length > 1);
            assert.ok(Array.isArray(item.keywords));
            assert.equal(seenEmojis.has(item.emoji), false, `duplicate emblem: ${item.emoji}`);
            seenEmojis.add(item.emoji);
            const normalized = stripVariantSelectors(item.emoji);
            assert.equal(seenNormalized.has(normalized), false, `duplicate after normalizing ${item.emoji}`);
            seenNormalized.add(normalized);
            flat.push(item.emoji);
        }
    }

    assert.deepEqual(classLogos, flat);
    assert.ok(classLogos.length >= 240, `expected a much larger catalog, got ${classLogos.length}`);

    for (const logo of ORIGINAL_CLASS_LOGOS) {
        assert.equal(classLogos.includes(logo), true, `missing original emblem: ${logo}`);
        assert.equal(isKnownClassLogo(logo), true);
    }

    const dragons = filterClassLogoCatalog('dragon');
    const dragonEmojis = dragons.flatMap((category) => category.items.map((item) => item.emoji));
    assert.ok(dragonEmojis.includes('🐲'));
    assert.ok(dragonEmojis.includes('🐉'));

    const onlyCreatures = filterClassLogoCatalog('', 'creatures');
    assert.equal(onlyCreatures.length, 1);
    assert.equal(onlyCreatures[0].id, 'creatures');

    const empty = filterClassLogoCatalog('zzzz-no-such-emblem');
    assert.deepEqual(empty, []);
});

test('constants still expose the class logo catalog', async () => {
    const constants = await import('../constants.js');
    assert.ok(Array.isArray(constants.classLogos));
    assert.ok(constants.classLogos.length >= 240);
    assert.equal(typeof constants.filterClassLogoCatalog, 'function');
    assert.equal(typeof constants.isKnownClassLogo, 'function');
    assert.ok(Array.isArray(constants.classLogoCategories));
});
