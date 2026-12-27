import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), 'utf8');

test('guilds are for life: a sorted student is never sorted again', () => {
    const modal = read('ui/modals/student.js');
    assert.match(modal, /quickGuildBtn\.classList\.toggle\('hidden', officeMode \|\| guildHouse\.assigned\)/);
    assert.match(read('ui/modals/sortingQuiz.js'), /Guilds are for life/);
    assert.match(read('ui/modals/sortingCeremony.js'), /if \(student\?\.guildId && getGuildById\(student\.guildId\)\) return;/);
    assert.match(read('db/actions/guilds.js'), /if \(existing\?\.guildId && GUILD_IDS\.includes\(existing\.guildId\)\) return;/);
});
