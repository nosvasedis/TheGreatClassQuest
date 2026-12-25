import assert from 'node:assert/strict';
import test from 'node:test';
import * as recipe from '../functions/avatarForgeRecipe.mjs';
import { classIconSvg } from '../ui/classIcons/index.mjs';
import { forgeIcon, forgePackEmoji } from '../ui/forgeIcons.mjs';

test('every Avatar Forge choice has one of our own drawings', () => {
    const pools = ['CREATURES', 'ACCESSORIES', 'MOODS', 'STYLES', 'BACKDROPS', 'FRAMINGS'];
    for (const pool of pools) {
        for (const option of recipe[`FORGE_${pool}`]) {
            const emoji = forgePackEmoji(option);
            if (emoji) assert.ok(classIconSvg(emoji), `${pool}: ${option.value} (${emoji})`);
            assert.match(forgeIcon(option, (e) => classIconSvg(e)), /^<svg/, option.value);
        }
    }
});
