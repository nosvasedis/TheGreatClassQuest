// Reading the app's own files in a test. A Windows checkout has \r\n line ends and GitHub has \n: a test that looked for
// "\n" in a file it had read itself passed in one place and failed in the other (seven update tests did, in December
// 2026). So every text read through here has \n, whatever the computer.
import fs, { readdirSync } from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const plain = (data) => (typeof data === 'string' ? data.replace(/\r\n/g, '\n') : data);

/** node:fs's own readFileSync, with \n line ends whenever it gives text. */
export const readFileSync = (file, options) => plain(fs.readFileSync(file, options));
/** The same for node:fs/promises. */
export const readFile = async (file, options) => plain(await fsp.readFile(file, options));
/** A file of the app by its path from the project's root. */
export const readSource = (file) => readFileSync(path.join(ROOT, file), 'utf8');

/** Every stylesheet under these folders (all of the app's own, when none is named): { file, css } without comments. */
const sheets = new Map();
export function stylesheets(...dirs) {
    return (dirs.length ? dirs : ['styles', 'features', 'mobile/styles']).flatMap((dir) => {
        if (!sheets.has(dir)) {
            sheets.set(dir, readdirSync(path.join(ROOT, dir), { recursive: true }).filter((f) => f.endsWith('.css'))
                .map((f) => `${dir}/${f.replaceAll('\\', '/')}`)
                .map((file) => ({ file, css: readSource(file).replace(/\/\*[\s\S]*?\*\//g, '') })));
        }
        return sheets.get(dir);
    });
}
