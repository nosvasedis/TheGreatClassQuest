import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { createStubLookup, pathKey } from '../tools/previewStubs.mjs';
import ceremonyConfig from '../previews/ceremony-preview.vite.mjs';
import lessonConfig from '../previews/lesson-change-preview.vite.mjs';

test('a stand-in is found however the path is spelled', () => {
    const lookup = createStubLookup([{ file: 'C:\\gcq\\db\\queries.js', id: 'stub' }]);
    assert.equal(lookup('C:/gcq/db/queries.js'), 'stub');
    assert.equal(lookup('C:\\gcq\\db\\queries.js'), 'stub');
    assert.equal(lookup('c:/gcq/db/queries.js?v=12'), 'stub');
    assert.equal(lookup('C:/gcq/queries.js'), null);
    assert.equal(pathKey('/home/gcq/api.js?t=1'), '/home/gcq/api.js');
});

for (const [name, config, expected] of [
    ['ceremony', ceremonyConfig, {
        '../firebase.js': '\0pv:firebase.js', '../api.js': '\0pv:api.js',
        '../firebaseAppCheck.js': '\0pv:firebaseAppCheck.js', '../db/queries.js': '\0pv-own:db/queries.js'
    }],
    ['lesson change', lessonConfig, {
        '../firebase.js': '\0pv-own:firebase.js', '../api.js': '\0pv:api.js',
        '../utils/adminRuntime.js': '\0pv-own:utils/adminRuntime.js'
    }]
]) {
    test(`Vite really serves the stand-ins with the ${name} preview config`, async () => {
        const root = fileURLToPath(new URL('..', import.meta.url));
        const server = await createServer({
            ...config, root, configFile: false, logLevel: 'silent',
            server: { middlewareMode: true, ws: false, watch: null },
            optimizeDeps: { noDiscovery: true, include: [] }
        });
        try {
            const importer = pathKey(fileURLToPath(new URL('../features/familiars.js', import.meta.url)));
            for (const [source, id] of Object.entries(expected)) {
                assert.equal((await server.pluginContainer.resolveId(source, importer))?.id, id, source);
            }
            // The stand-in itself still reaches the real file, not itself.
            const real = await server.pluginContainer.resolveId(pathKey(`${root}/firebase.js`), '\0pv:firebase.js');
            assert.match(real.id, /[^:]\/firebase\.js$/);
            const page = await server.transformIndexHtml('/x-preview.html', '<html><head></head><body></body></html>');
            assert.match(page, /Content-Security-Policy[^>]*connect-src/);
        } finally {
            await server.close();
        }
    });
}
